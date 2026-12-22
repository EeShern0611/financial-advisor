"""Apply what-if changes (dotted paths into the Profile) and return a new validated Profile."""
from pydantic import ValidationError

from app.models import Profile
from app.scoring import net_income


def _step(node, key: str):
    """Resolve one path segment on a dict or list; a missing key or bad index is a ValueError."""
    if isinstance(node, dict) and key in node:
        return key
    if isinstance(node, list) and key.isdigit() and int(key) < len(node):
        return int(key)
    raise ValueError(f"unknown path segment {key!r}")


def apply_changes(profile: Profile, changes: dict[str, float | bool]) -> Profile:
    data = profile.model_dump()
    for path, value in changes.items():
        *parents, last = path.split(".")
        node = data
        for key in parents:
            node = node[_step(node, key)]
        node[_step(node, last)] = value
    try:
        old, new = net_income(profile), data["income"]["net_monthly"] + data["income"]["side_monthly"]
        # hold the savings RATE constant when income moves, unless the caller set the saving itself
        if "savings.monthly_saving" not in changes and old > 0:
            data["savings"]["monthly_saving"] = min(10_000_000.0, data["savings"]["monthly_saving"] * (new / old))
        return Profile.model_validate(data)
    except ValidationError as e:
        raise ValueError(f"invalid profile: {e.errors()[0]['loc']} {e.errors()[0]['msg']}") from e
    except (TypeError, OverflowError) as e:  # a non-numeric or astronomically large value in an income field
        raise ValueError("invalid value in changes") from e

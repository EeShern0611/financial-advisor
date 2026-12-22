"""Ranked "what to do next": try each candidate change, keep those that lower the danger score."""
from pydantic import BaseModel

from app.changes import apply_changes
from app.models import Profile
from app.rules import Rules
from app.scoring import OVERRIDE_MIN_TOTAL, monthly_spending, net_income, score

TRIM_FRACTION = 0.2
SAVING_STEP = 100.0
INCOME_STEP = 300.0
BOOL_ACTIONS = {  # code: (dotted path, effort)
    "start_medical_cover": ("protection.has_medical", 2),  # premiums and contributions cost money every month
    "start_accident_cover": ("protection.has_accident", 2),
    "join_epf": ("tax_epf.epf_contributing", 2),
    "file_tax": ("tax_epf.tax_filed", 1),
}
NEEDS_INCOME = {"join_epf", "file_tax", "claim_reliefs"}  # meaningless without income


class Action(BaseModel):
    code: str
    params: dict[str, float | str]
    delta: float
    score_after: float
    effort: int
    # RM per month the monthly shortfall falls by; set only when the 51 floor hides every score change
    shortfall_reduction: float | None = None


def _try(p: Profile, changes: dict) -> Profile | None:
    """apply_changes, or None when the change is invalid for this profile (e.g. pushes a field past its cap)."""
    try:
        return apply_changes(p, changes)
    except ValueError:
        return None


def _candidates(p: Profile):
    """Yield (code, effort, params, changed profile or None)."""
    for cat, v in p.expenses.model_dump().items():
        if v > 0:
            to = round(v * (1 - TRIM_FRACTION), 2)
            yield (f"trim_{cat}", 2, {"category": cat, "from": v, "to": to, "amount": round(v - to, 2)},
                   _try(p, {f"expenses.{cat}": to}))
    s = p.savings.monthly_saving
    yield ("raise_saving", 2, {"from": s, "to": s + SAVING_STEP, "amount": SAVING_STEP},
           _try(p, {"savings.monthly_saving": s + SAVING_STEP}))
    side = p.income.side_monthly
    yield ("boost_income", 3, {"from": side, "to": side + INCOME_STEP, "amount": INCOME_STEP},
           _try(p, {"income.side_monthly": side + INCOME_STEP}))
    for code, (path, effort) in BOOL_ACTIONS.items():
        yield code, effort, {}, None if code in NEEDS_INCOME and net_income(p) <= 0 else _try(p, {path: True})
    missed = {f"debts.{i}.missed_payments": 0 for i, d in enumerate(p.debts) if d.missed_payments}
    yield ("catch_up_missed_payments", 2, {"count": float(sum(d.missed_payments for d in p.debts))},
           _try(p, missed) if missed else None)  # no missed payments: nothing to do
    # list append is not a dotted-path change, so copy the two models by hand
    t = p.tax_epf
    yield ("claim_reliefs", 1, {"relief": "individual"},
           None if net_income(p) <= 0 or len(t.reliefs_claimed) >= 20
           else p.model_copy(update={"tax_epf": t.model_copy(update={"reliefs_claimed": [*t.reliefs_claimed, "individual"]})}))


def _shortfall(p: Profile) -> float:
    return max(0.0, monthly_spending(p) - net_income(p))


def rank_actions(p: Profile, rules: Rules, limit: int = 5) -> list[Action]:
    before = score(p, rules).total
    # negative cash flow with the total sitting on the floor: every real fix shows a 0 change, so rank by RM instead
    floor = _shortfall(p) > 0 and before <= OVERRIDE_MIN_TOTAL
    actions = []
    for code, effort, params, changed in _candidates(p):
        if changed is None:
            continue
        after = score(changed, rules).total
        delta = round(before - after, 1)  # totals are 1 dp; round away float dust
        cut = round(_shortfall(p) - _shortfall(changed), 2) if floor else None
        if delta > 0 or (cut and cut > 0):
            actions.append(Action(code=code, params=params, delta=delta, score_after=after, effort=effort,
                                  shortfall_reduction=cut))
    if floor:
        actions.sort(key=lambda a: (-a.shortfall_reduction / a.effort, a.code))
    else:
        actions.sort(key=lambda a: (-a.delta / a.effort, a.code))
    return actions[:limit]

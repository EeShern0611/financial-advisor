import json
from pathlib import Path

from pydantic import BaseModel


class Threshold(BaseModel):
    safe: float
    critical: float
    source_url: str
    as_of: str
    verified: bool


class Rules(BaseModel):
    weights: dict[str, float]
    thresholds: dict[str, Threshold]


DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "rules.json"


def load_rules(path: str | Path | None = None) -> Rules:
    return Rules.model_validate(json.loads(Path(path or DEFAULT_PATH).read_text(encoding="utf-8")))

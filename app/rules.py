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


def load_rules(path: str | Path = "data/rules.json") -> Rules:
    return Rules.model_validate(json.loads(Path(path).read_text(encoding="utf-8")))

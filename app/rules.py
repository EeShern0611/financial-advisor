import json
from pathlib import Path

from pydantic import BaseModel, Field, model_validator


class Threshold(BaseModel):
    safe: float
    critical: float
    source_url: str
    as_of: str
    verified: bool


class Rules(BaseModel):
    weights: dict[str, float]
    weights_disclaimer: str = ""
    weights_notes: dict[str, str] = Field(default_factory=dict)  # why each weight; documentation only
    thresholds: dict[str, Threshold]

    @model_validator(mode="after")
    def _weights_sum_to_100(self):
        if any(w < 0 for w in self.weights.values()) or abs(sum(self.weights.values()) - 100) > 1e-9:
            raise ValueError("weights must be non-negative and sum to 100")
        return self


DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "rules.json"


def load_rules(path: str | Path | None = None) -> Rules:
    return Rules.model_validate(json.loads(Path(path or DEFAULT_PATH).read_text(encoding="utf-8")))

"""web/answers.js quotes a few engine rules in its built-in answers; keep them equal to the engine."""
import json
import re
from pathlib import Path

from app import scoring

ROOT = Path(__file__).resolve().parent.parent


def test_answers_js_rules_match_engine():
    js = (ROOT / "web" / "answers.js").read_text(encoding="utf-8")
    rules = json.loads((ROOT / "data" / "rules.json").read_text(encoding="utf-8"))
    weights = dict(re.findall(r"(\w+): (\d+)", re.search(r"weights: \{([^}]*)\}", js).group(1)))
    assert {k: int(v) for k, v in weights.items()} == rules["weights"]
    num = lambda name: float(re.search(rf"\b{name}: ([\d.]+)", js).group(1))  # noqa: E731
    assert num("floor") == scoring.OVERRIDE_MIN_TOTAL
    assert num("highRate") == scoring.HIGH_INTEREST_RATE
    assert num("emergencySafe") == rules["thresholds"]["emergency_months"]["safe"]
    assert num("debtSafe") == rules["thresholds"]["debt_to_income"]["safe"]

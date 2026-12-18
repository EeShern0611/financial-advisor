import json
import os

import pytest
from pydantic import ValidationError

from app.models import Profile
from app.rules import DEFAULT_PATH, Rules, load_rules

WEIGHT_KEYS = {"cashflow", "debt", "emergency", "savings_rate", "protection", "tax_epf"}
THRESHOLD_KEYS = {"cashflow_ratio", "debt_to_income", "emergency_months", "savings_rate"}


def _profile(**over):
    p = {
        "about": {"city": "KL", "months_since_graduation": 6, "living": "rent", "dependants": 0},
        "income": {"net_monthly": 3500, "side_monthly": 0},
        "expenses": {k: 0 for k in
                     ["rent", "food", "transport", "phone_internet", "subscriptions", "family_support", "other"]},
        "debts": [],
        "savings": {"liquid": 0, "monthly_saving": 0},
        "tax_epf": {"epf_contributing": True, "tax_filed": False, "reliefs_claimed": []},
        "protection": {"has_medical": False, "has_accident": False},
    }
    p.update(over)
    return p


def test_weights_sum_to_100():
    r = load_rules()
    assert set(r.weights) == WEIGHT_KEYS
    assert sum(r.weights.values()) == pytest.approx(100)


def test_weights_are_the_reviewed_values():
    # revised 2026-12-18: protection 10 -> 15, tax/EPF 10 -> 5 (see README "Why these weights")
    assert load_rules().weights == {"cashflow": 25, "debt": 25, "emergency": 20,
                                    "protection": 15, "savings_rate": 10, "tax_epf": 5}


def _rules_dict(**weights):
    d = json.loads(DEFAULT_PATH.read_text(encoding="utf-8"))
    d["weights"].update(weights)
    return d


@pytest.mark.parametrize("bad", [{"tax_epf": 10}, {"protection": 14.5}, {"debt": 0}])
def test_weights_that_do_not_sum_to_100_are_rejected(bad):
    with pytest.raises(ValidationError, match="sum to 100"):
        Rules.model_validate(_rules_dict(**bad))


def test_negative_weight_is_rejected():
    with pytest.raises(ValidationError):
        Rules.model_validate(_rules_dict(tax_epf=-5, protection=25))


def test_weights_notes_are_documented_for_every_weight():
    r = load_rules()
    assert set(r.weights_notes) == set(r.weights)
    assert all(n.strip() for n in r.weights_notes.values())


def test_every_threshold_has_source_and_date():
    r = load_rules()
    assert set(r.thresholds) == THRESHOLD_KEYS
    for name, t in r.thresholds.items():
        assert t.source_url, name
        assert t.as_of, name


def test_profile_accepts_valid_and_rejects_negative_income():
    assert Profile(**_profile()).goals == []
    with pytest.raises(ValidationError):
        Profile(**_profile(income={"net_monthly": -1, "side_monthly": 0}))


@pytest.mark.skipif(os.environ.get("STRICT_RULES") != "1", reason="set STRICT_RULES=1 to enforce")
def test_all_rules_verified():
    assert all(t.verified for t in load_rules().thresholds.values())


def test_load_rules_works_from_other_cwd(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    assert load_rules().weights

import os

import pytest
from pydantic import ValidationError

from app.models import Profile
from app.rules import load_rules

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

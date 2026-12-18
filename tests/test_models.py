import copy

import pytest
from pydantic import ValidationError

from app.actions import rank_actions
from app.models import Profile
from app.rules import load_rules
from tests.test_scoring import PERSONAS

BASE = PERSONAS[0]["profile"]


def with_(**edits):
    d = copy.deepcopy(BASE)
    for path, v in edits.items():
        *parents, last = path.split("__")
        node = d
        for k in parents:
            node = node[k]
        node[last] = v
    return d


@pytest.mark.parametrize("edits", [
    {"about__city": "x" * 101},
    {"tax_epf__reliefs_claimed": ["r"] * 21},
    {"tax_epf__reliefs_claimed": ["x" * 101]},
    {"goals": ["g"] * 21},
    {"goals": ["x" * 101]},
    {"debts": [BASE["debts"][0]] * 21},
])
def test_length_limits_reject(edits):
    with pytest.raises(ValidationError):
        Profile.model_validate(with_(**edits))


def test_length_limits_accept_boundary():
    Profile.model_validate(with_(about__city="x" * 100, goals=["x" * 100] * 20, tax_epf__reliefs_claimed=["r"] * 20))


def test_rank_actions_skips_candidates_that_fail_validation():
    # side_monthly at the cap: boost_income would exceed it and must be skipped, not raise
    p = Profile.model_validate(with_(income__side_monthly=10_000_000))
    codes = [a.code for a in rank_actions(p, load_rules())]
    assert "boost_income" not in codes


@pytest.mark.parametrize("key,limit", [("about__months_since_graduation", 600), ("about__dependants", 20)])
def test_about_upper_bounds(key, limit):
    Profile.model_validate(with_(**{key: limit}))
    with pytest.raises(ValidationError):
        Profile.model_validate(with_(**{key: limit + 1}))


# --- I1: every numeric field has an upper bound; a huge int is a 422, never a 500 ---------------------------
import json  # noqa: E402

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

NUMERIC_PATHS = (["about.months_since_graduation", "about.dependants", "income.net_monthly", "income.side_monthly",
                  "savings.liquid", "savings.monthly_saving"]
                 + [f"expenses.{k}" for k in BASE["expenses"]]
                 + [f"debts.0.{k}" for k in ("balance", "monthly_payment", "annual_rate", "missed_payments")])
CRISIS = next(x["profile"] for x in PERSONAS if x["name"] == "crisis")
HUGE = 10**400


def huge_profile(path):
    d = copy.deepcopy(CRISIS)
    *parents, last = path.split(".")
    node = d
    for k in parents:
        node = node[int(k) if k.isdigit() else k]
    node[last] = HUGE
    return d


@pytest.mark.parametrize("endpoint,extra", [
    ("/api/evaluate", None), ("/api/whatif", {"changes": {}}),
    ("/api/explain", {"lang": "en"}), ("/api/ask", {"lang": "en", "question": "hi"})])
@pytest.mark.parametrize("path", NUMERIC_PATHS)
def test_huge_int_in_any_numeric_field_is_422(path, endpoint, extra):
    p = huge_profile(path)
    body = p if extra is None else {"profile": p, **extra}
    r = TestClient(app).post(endpoint, content=json.dumps(body), headers={"Content-Type": "application/json"})
    assert r.status_code == 422, (path, endpoint, r.status_code)


def test_missed_payments_upper_bound():
    d = copy.deepcopy(CRISIS)
    d["debts"][0]["missed_payments"] = 600
    Profile.model_validate(d)
    d["debts"][0]["missed_payments"] = 601
    with pytest.raises(ValidationError):
        Profile.model_validate(d)


def test_huge_whatif_change_value_is_422():
    r = TestClient(app).post("/api/whatif", content=json.dumps({"profile": CRISIS, "changes": {"income.net_monthly": HUGE}}),
                             headers={"Content-Type": "application/json"})
    assert r.status_code == 422

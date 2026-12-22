import copy
import json
import logging
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app

PERSONAS = json.loads((Path(__file__).resolve().parent.parent / "data" / "personas.json").read_text(encoding="utf-8"))
BY_NAME = {p["name"]: p for p in PERSONAS}
client = TestClient(app)


def profile(name="stable"):
    return copy.deepcopy(BY_NAME[name]["profile"])


def whatif(changes, name="stable"):
    return client.post("/api/whatif", json={"profile": profile(name), "changes": changes})


def test_health(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    assert client.get("/api/health").json() == {"status": "ok", "ai_enabled": False}


def test_health_works_from_another_cwd(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    assert TestClient(app).get("/api/health").status_code == 200
    assert TestClient(app).get("/api/personas").status_code == 200


def test_personas_shape():
    r = client.get("/api/personas")
    assert r.status_code == 200
    assert [p["name"] for p in r.json()] == [p["name"] for p in PERSONAS]
    for p in r.json():
        assert set(p) == {"name", "profile"}


@pytest.mark.parametrize("p", PERSONAS, ids=lambda p: p["name"])
def test_evaluate_each_persona_in_expected_band(p):
    r = client.post("/api/evaluate", json=p["profile"])
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"score", "actions"}
    assert body["score"]["band"] in p["expected_bands"]
    assert 0 <= body["score"]["total"] <= 100


def test_evaluate_near_cap_profile_is_fine():
    p = profile()
    p["income"]["side_monthly"] = 9_999_999
    assert client.post("/api/evaluate", json=p).status_code == 200


def test_evaluate_rejects_negative_income():
    p = profile()
    p["income"]["net_monthly"] = -1
    assert client.post("/api/evaluate", json=p).status_code == 422


def test_evaluate_rejects_huge_income():
    p = profile()
    p["income"]["net_monthly"] = 1e12
    assert client.post("/api/evaluate", json=p).status_code == 422


def test_evaluate_rejects_string_for_number():
    p = profile()
    p["income"]["net_monthly"] = "lots"
    assert client.post("/api/evaluate", json=p).status_code == 422


def test_evaluate_rejects_missing_section():
    p = profile()
    del p["savings"]
    assert client.post("/api/evaluate", json=p).status_code == 422


def test_whatif_more_saving_lowers_total():
    base = client.post("/api/evaluate", json=profile("stretched")).json()["score"]["total"]
    r = whatif({"savings.monthly_saving": profile("stretched")["savings"]["monthly_saving"] + 500}, "stretched")
    assert r.status_code == 200
    assert r.json()["score"]["total"] < base
    assert set(r.json()) == {"score", "actions"}


def test_whatif_on_debt_index_works():
    r = whatif({"debts.0.monthly_payment": 400})
    assert r.status_code == 200


def test_whatif_accepts_json_integers_and_bools():
    assert whatif({"income.net_monthly": 3500, "protection.has_medical": True}).status_code == 200


@pytest.mark.parametrize("name", ["stable", "stretched"])
def test_whatif_more_income_does_not_raise_total(name):
    p = profile(name)
    base = client.post("/api/evaluate", json=p).json()["score"]["total"]
    r = whatif({"income.net_monthly": p["income"]["net_monthly"] + 1000}, name)
    assert r.status_code == 200
    assert r.json()["score"]["total"] <= base


@pytest.mark.parametrize("path", ["nope.field", "income.nope", "debts.99.balance", "", "debts.x", "income", "debts.0"])
def test_whatif_bad_path_is_422(path):
    assert whatif({path: 1}).status_code == 422


@pytest.mark.parametrize("changes", [{"income.net_monthly": 0}, {"expenses.rent": 10_000_000}, {"income.net_monthly": 10_000_000}])
def test_whatif_extremes_stay_in_range(changes):
    r = whatif(changes, "crisis")
    assert r.status_code == 200
    assert 0 <= r.json()["score"]["total"] <= 100


@pytest.mark.parametrize("path", ["income.net_monthly", "income.side_monthly", "expenses.rent"])
@pytest.mark.parametrize("big", [10**310, 10**400, -(10**400)], ids=["e310", "e400", "neg_e400"])
def test_whatif_huge_integer_is_422(path, big):
    assert whatif({path: big}).status_code == 422


@pytest.mark.parametrize("value", ["500", None, [1], {"a": 1}])
def test_whatif_rejects_non_numeric_values(value):
    assert whatif({"income.net_monthly": value}).status_code == 422


def test_whatif_rejects_non_finite_number():
    raw = '{"profile": %s, "changes": {"income.net_monthly": NaN}}' % json.dumps(profile())
    r = client.post("/api/whatif", content=raw, headers={"Content-Type": "application/json"})
    assert r.status_code == 422


def test_whatif_rejects_too_many_keys():
    assert whatif({f"expenses.rent{i}": 1 for i in range(21)}).status_code == 422


def test_whatif_rejects_missing_changes():
    assert client.post("/api/whatif", json={"profile": profile()}).status_code == 422


def test_root_serves_index_html():
    r = client.get("/")
    assert r.status_code == 200
    assert "<html" in r.text.lower()


def test_request_values_are_never_logged(caplog):
    marker = "ZZ-PRIVATE-MARKER-123"
    p = profile()
    p["about"]["city"] = marker
    with caplog.at_level(logging.DEBUG):
        assert client.post("/api/evaluate", json=p).status_code == 200
        p["income"]["net_monthly"] = -1
        assert client.post("/api/evaluate", json=p).status_code == 422
        assert client.post("/api/whatif", json={"profile": p, "changes": {"bad.path": 1}}).status_code == 422
    assert all(marker not in r.getMessage() for r in caplog.records)

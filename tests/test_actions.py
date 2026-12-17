import pytest

from app.actions import rank_actions
from app.changes import apply_changes
from app.models import Profile
from app.scoring import score
from tests.test_scoring import PERSONAS, RULES, debt, make

PROFILES = [make(spend=2800, income=3000, debts=[debt(400)], medical=False, epf=False, filed=False, reliefs=())] + [
    Profile.model_validate(x["profile"]) for x in PERSONAS]
IDS = ["bare"] + [x["name"] for x in PERSONAS]


def persona(name):
    return PROFILES[IDS.index(name)]


def changes_for(action, p):
    """Independent re-statement of what each action does, derived from its params."""
    a = action.params
    if action.code.startswith("trim_"):
        return {f"expenses.{a['category']}": a["to"]}
    if action.code == "raise_saving":
        return {"savings.monthly_saving": a["to"]}
    if action.code == "boost_income":
        return {"income.side_monthly": a["to"]}
    if action.code == "catch_up_missed_payments":
        return {f"debts.{i}.missed_payments": 0 for i, d in enumerate(p.debts) if d.missed_payments}
    return {"start_medical_cover": {"protection.has_medical": True},
            "start_accident_cover": {"protection.has_accident": True},
            "join_epf": {"tax_epf.epf_contributing": True},
            "file_tax": {"tax_epf.tax_filed": True}}[action.code]


@pytest.mark.parametrize("p", PROFILES, ids=IDS)
def test_delta_matches_recompute(p):
    before = score(p, RULES).total
    for a in rank_actions(p, RULES, limit=99):
        if a.code == "claim_reliefs":
            q = p.model_copy(update={"tax_epf": p.tax_epf.model_copy(update={"reliefs_claimed": [*p.tax_epf.reliefs_claimed, "individual"]})})
        else:
            q = apply_changes(p, changes_for(a, p))
        assert score(q, RULES).total == a.score_after
        assert a.delta == pytest.approx(before - a.score_after)


@pytest.mark.parametrize("p", PROFILES, ids=IDS)
def test_input_not_mutated(p):
    before = p.model_dump()
    rank_actions(p, RULES)
    assert p.model_dump() == before


@pytest.mark.parametrize("p", PROFILES, ids=IDS)
def test_sorted_by_delta_per_effort(p):
    acts = rank_actions(p, RULES, limit=99)
    keys = [(-a.delta / a.effort, a.code) for a in acts]
    assert keys == sorted(keys)


@pytest.mark.parametrize("p", PROFILES, ids=IDS)
def test_no_nonpositive_delta(p):
    assert all(a.delta > 0 for a in rank_actions(p, RULES, limit=99))


def test_limit():
    p = persona("crisis")
    assert len(rank_actions(p, RULES, limit=2)) == 2
    assert len(rank_actions(p, RULES)) <= 5
    assert rank_actions(p, RULES, limit=99)[:2] == rank_actions(p, RULES, limit=2)


def test_crisis_persona_has_actions():
    assert rank_actions(persona("crisis"), RULES)


def test_stable_persona_may_have_few_or_no_actions():
    assert isinstance(rank_actions(persona("stable"), RULES), list)


def test_candidate_shapes():
    codes = {a.code: a for a in rank_actions(persona("bare"), RULES, limit=99)}
    assert {"start_medical_cover", "join_epf", "file_tax", "claim_reliefs", "trim_rent"} <= set(codes)
    assert codes["trim_rent"].params == {"category": "rent", "from": 2800.0, "to": 2240.0, "amount": 560.0}
    assert codes["trim_rent"].effort == 2 and codes["join_epf"].effort == 1
    assert "trim_food" not in codes  # zero-spend categories have nothing to trim


def test_boost_income_scales_saving_honestly():
    p = make(income=3000, saving=300, spend=2900)
    a = next(a for a in rank_actions(p, RULES, limit=99) if a.code == "boost_income")
    assert a.params == {"from": 0.0, "to": 300.0, "amount": 300.0} and a.effort == 3
    q = apply_changes(p, {"income.side_monthly": 300.0})
    assert q.savings.monthly_saving / (q.income.net_monthly + q.income.side_monthly) == pytest.approx(0.1)
    assert score(q, RULES).total == a.score_after


HEALTHY = dict(income=6000, spend=1500, liquid=20000, saving=1500)


def test_catch_up_missed_payments():
    p = make(debts=[debt(200, missed=1), debt(100, missed=2), debt(50)], **HEALTHY)
    before = score(p, RULES).total
    a = next(a for a in rank_actions(p, RULES, limit=99) if a.code == "catch_up_missed_payments")
    assert a.params == {"count": 3.0} and a.effort == 2 and a.delta > 0 and a.score_after < before
    q = apply_changes(p, {"debts.0.missed_payments": 0, "debts.1.missed_payments": 0})
    assert score(q, RULES).total == a.score_after


def test_catch_up_dropped_without_missed_payments():
    p = make(debts=[debt(200)], **HEALTHY)
    assert "catch_up_missed_payments" not in {a.code for a in rank_actions(p, RULES, limit=99)}


def test_catch_up_with_negative_cash_flow_stays_consistent():
    p = make(income=2000, spend=2500, debts=[debt(300, missed=1)], liquid=500)
    before = score(p, RULES).total
    for a in rank_actions(p, RULES, limit=99):
        assert a.delta > 0 and a.delta == pytest.approx(before - a.score_after)
        if a.code == "catch_up_missed_payments":
            assert score(apply_changes(p, changes_for(a, p)), RULES).total == a.score_after


@pytest.mark.parametrize("medical,accident", [(True, True), (True, False), (False, True), (False, False)])
def test_protection_metrics_and_accident_action(medical, accident):
    p = make(medical=medical, accident=accident, **HEALTHY)
    res = score(p, RULES)
    pr = next((x for x in res.problems if x.code == "protection"), None)
    if medical and accident:
        assert pr is None
    else:
        assert pr.metrics["has_medical"] == float(medical) and pr.metrics["has_accident"] == float(accident)
    codes = {a.code: a for a in rank_actions(p, RULES, limit=99)}
    assert ("start_accident_cover" in codes) == (not accident)
    assert ("start_medical_cover" in codes) == (not medical)
    if not accident:
        a = codes["start_accident_cover"]
        assert a.effort == 1 and a.delta > 0
        assert score(apply_changes(p, {"protection.has_accident": True}), RULES).total == a.score_after

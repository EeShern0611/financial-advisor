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
    return {"start_medical_cover": {"protection.has_medical": True},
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

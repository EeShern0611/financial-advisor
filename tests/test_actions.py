import pytest

from app.actions import rank_actions
from app.changes import apply_changes
from app.models import Profile
from app.scoring import monthly_spending, net_income, score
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
    assert codes["trim_rent"].effort == 2 and codes["join_epf"].effort == 2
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
        assert a.effort == 2 and a.delta > 0
        assert score(apply_changes(p, {"protection.has_accident": True}), RULES).total == a.score_after


# --- C1: negative cash flow with the 51 floor active -----------------------

def floored(**kw):
    """Income 3000, rent 2500 plus a card payment: spending 4030, everything else healthy; total sits on the floor."""
    return make(income=3000, spend=2500, debts=[debt(1530)], liquid=60000, saving=1000, **kw)


def test_floored_profile_gets_a_shortfall_plan():
    p = floored()
    res = score(p, RULES)
    assert res.total == 51.0 and monthly_spending(p) > net_income(p)
    acts = rank_actions(p, RULES, limit=99)
    assert acts and all(a.shortfall_reduction and a.shortfall_reduction > 0 for a in acts)
    assert all(a.delta == 0.0 and a.score_after == 51.0 for a in acts)  # engine truth: the floor hides the delta


def test_floored_plan_is_ranked_by_rm_per_effort():
    acts = rank_actions(floored(), RULES, limit=99)
    keys = [(-a.shortfall_reduction / a.effort, a.code) for a in acts]
    assert keys == sorted(keys)
    assert acts[0].code == "trim_rent" and acts[0].shortfall_reduction == pytest.approx(500)


def test_floored_shortfall_reduction_matches_recompute():
    p = floored()
    gap = monthly_spending(p) - net_income(p)
    for a in rank_actions(p, RULES, limit=99):
        q = (apply_changes(p, changes_for(a, p)))
        assert a.shortfall_reduction == pytest.approx(gap - max(0.0, monthly_spending(q) - net_income(q)))
        assert score(q, RULES).total == a.score_after  # delta consistency invariant still holds


def test_floored_with_missed_payment_too():
    p = make(income=3000, spend=2500, debts=[debt(1530, missed=1)], liquid=60000, saving=1000)
    acts = rank_actions(p, RULES, limit=99)
    assert acts and acts[0].shortfall_reduction > 0
    for a in acts:
        assert score(apply_changes(p, changes_for(a, p)), RULES).total == a.score_after


def test_no_shortfall_field_when_floor_not_active():
    for p in PROFILES:  # none of these sits on the floor
        assert all(a.shortfall_reduction is None for a in rank_actions(p, RULES, limit=99))
    healthy = make(**HEALTHY)
    assert all(a.shortfall_reduction is None for a in rank_actions(healthy, RULES, limit=99))


def test_floored_with_nothing_to_trim_only_offers_income():
    p = make(income=500, spend=0, debts=[debt(900)], liquid=60000, saving=1000)  # shortfall is all debt payments
    assert score(p, RULES).total == 51.0
    assert [a.code for a in rank_actions(p, RULES, limit=99)] == ["boost_income"]


# --- C2: no income, no employment/tax actions -------------------------------

NO_INCOME_CODES = {"join_epf", "file_tax", "claim_reliefs"}


def test_zero_income_has_no_employment_or_tax_actions():
    p = make(income=0, spend=500, epf=False, filed=False, reliefs=())
    assert not NO_INCOME_CODES & {a.code for a in rank_actions(p, RULES, limit=99)}


def test_positive_income_keeps_tax_actions():
    p = make(income=3000, spend=2000, epf=False, filed=False, reliefs=())
    assert NO_INCOME_CODES <= {a.code for a in rank_actions(p, RULES, limit=99)}


# --- I4: cover and EPF are not free ----------------------------------------

@pytest.mark.parametrize("code", ["start_medical_cover", "start_accident_cover", "join_epf"])
def test_cover_and_epf_cost_effort_two(code):
    p = make(epf=False, medical=False, accident=False, **HEALTHY)
    assert next(a for a in rank_actions(p, RULES, limit=99) if a.code == code).effort == 2


def test_stretched_top_action_is_accident_cover_with_revised_weights():
    # Revised 2026-12-18 (protection 15, tax_epf 5). Accident cover takes protection danger 40 -> 0:
    # 40 * 15/100 = 6.0 points at effort 2 (medium, premium not free) = 3.0/effort. The old top action,
    # file_tax, is now 30 * 5/100 = 1.5 points at effort 1 = 1.5/effort; trim_rent 4.4/2 = 2.2; boost_income 6.3/3 = 2.1.
    top = rank_actions(persona("stretched"), RULES)[0]
    assert (top.code, top.delta, top.effort) == ("start_accident_cover", 6.0, 2)


def test_claim_reliefs_skips_when_already_at_max_length():
    p = make(income=3000, spend=2000, reliefs=tuple(f"r{i}" for i in range(20)))
    assert "claim_reliefs" not in {a.code for a in rank_actions(p, RULES, limit=99)}

import copy
import json
import math
from pathlib import Path

import pytest

from app.models import Profile
from app.rules import load_rules
from app.scoring import linear_danger, monthly_spending, net_income, score

RULES = load_rules()
T = RULES.thresholds
SUBKEYS = {"cashflow", "debt", "emergency", "savings_rate", "protection", "tax_epf"}
PERSONAS = json.loads((Path(__file__).resolve().parent.parent / "data" / "personas.json").read_text(encoding="utf-8"))


def make(income=3000, side=0, spend=0, debts=(), liquid=0, saving=0,
         epf=True, filed=True, reliefs=("lifestyle",), medical=True, accident=True):
    """Profile with `spend` all in rent, so spending is exactly known."""
    return Profile.model_validate({
        "about": {"city": "KL", "months_since_graduation": 6, "living": "rent", "dependants": 0},
        "income": {"net_monthly": income, "side_monthly": side},
        "expenses": {"rent": spend, "food": 0, "transport": 0, "phone_internet": 0,
                     "subscriptions": 0, "family_support": 0, "other": 0},
        "debts": list(debts),
        "savings": {"liquid": liquid, "monthly_saving": saving},
        "tax_epf": {"epf_contributing": epf, "tax_filed": filed, "reliefs_claimed": list(reliefs)},
        "protection": {"has_medical": medical, "has_accident": accident},
    })


def debt(payment, rate=0.05, missed=0, kind="personal_loan"):
    return {"kind": kind, "balance": payment * 20, "monthly_payment": payment,
            "annual_rate": rate, "missed_payments": missed}


def sub(p, key):
    return score(p, RULES).subscores[key]


# --- linear_danger -------------------------------------------------------

def test_linear_danger_endpoints_and_clamp():
    assert linear_danger(0.3, 0.3, 0.6) == 0
    assert linear_danger(0.6, 0.3, 0.6) == 100
    assert linear_danger(0.45, 0.3, 0.6) == pytest.approx(50)
    assert linear_danger(0.0, 0.3, 0.6) == 0
    assert linear_danger(9, 0.3, 0.6) == 100


def test_linear_danger_safe_above_critical():
    assert linear_danger(6, 6, 0) == 0
    assert linear_danger(3, 6, 0) == pytest.approx(50)
    assert linear_danger(0, 6, 0) == 100
    assert linear_danger(-1, 6, 0) == 100


# --- helpers -------------------------------------------------------------

def test_spending_includes_debt_payments_and_net_includes_side():
    p = make(income=3000, side=500, spend=1000, debts=[debt(200), debt(100)])
    assert monthly_spending(p) == 1300
    assert net_income(p) == 3500


# --- exact sub-scores (headline cases at the current thresholds) ---------

def test_cashflow_exact():
    assert sub(make(income=3000, spend=2550), "cashflow") == 50.0


def test_debt_exact():
    # payments 1350 on 3000 -> dti 0.45, no rate >= 0.15, no missed payments
    assert sub(make(income=3000, debts=[debt(1350)]), "debt") == 50.0


def test_emergency_exact():
    assert sub(make(spend=2000, liquid=3000), "emergency") == 75.0


def test_savings_rate_exact():
    assert sub(make(income=3000, saving=300), "savings_rate") == 50.0


def test_no_debts_is_zero():
    assert sub(make(), "debt") == 0.0


# --- the same rules, computed from the loaded thresholds -----------------

def test_subscores_follow_loaded_thresholds():
    p = make(income=3000, spend=2400, debts=[debt(700)], liquid=5000, saving=150)
    s = score(p, RULES).subscores
    spending = 2400 + 700
    assert s["cashflow"] == pytest.approx(
        linear_danger(spending / 3000, T["cashflow_ratio"].safe, T["cashflow_ratio"].critical))
    assert s["debt"] == pytest.approx(
        linear_danger(700 / 3000, T["debt_to_income"].safe, T["debt_to_income"].critical))
    assert s["emergency"] == pytest.approx(
        linear_danger(5000 / spending, T["emergency_months"].safe, T["emergency_months"].critical))
    assert s["savings_rate"] == pytest.approx(
        linear_danger(150 / 3000, T["savings_rate"].safe, T["savings_rate"].critical))


def test_side_income_counts_as_income():
    assert sub(make(income=2000, side=1000, spend=2550), "cashflow") == 50.0


# --- debt penalties ------------------------------------------------------

def test_high_interest_adds_ten():
    base = sub(make(debts=[debt(900, rate=0.05)]), "debt")
    assert sub(make(debts=[debt(900, rate=0.15)]), "debt") == pytest.approx(base + 10)


def test_missed_payment_adds_thirty_and_caps_at_100():
    base = sub(make(debts=[debt(900)]), "debt")
    assert sub(make(debts=[debt(900, missed=1)]), "debt") == pytest.approx(base + 30)
    assert sub(make(debts=[debt(2500, rate=0.2, missed=3)]), "debt") == 100


# --- protection, tax/EPF -------------------------------------------------

@pytest.mark.parametrize("medical,accident,expected", [
    (True, True, 0), (True, False, 40), (False, True, 70), (False, False, 100)])
def test_protection(medical, accident, expected):
    assert sub(make(medical=medical, accident=accident), "protection") == expected


@pytest.mark.parametrize("epf,filed,reliefs,expected", [
    (True, True, ("x",), 0), (False, True, ("x",), 50), (True, False, ("x",), 30),
    (True, True, (), 20), (False, False, (), 100)])
def test_tax_epf(epf, filed, reliefs, expected):
    assert sub(make(epf=epf, filed=filed, reliefs=reliefs), "tax_epf") == expected


# --- edge cases ----------------------------------------------------------

def test_zero_spending_with_savings_is_safe_emergency():
    assert sub(make(spend=0, liquid=500), "emergency") == 0


def test_zero_income_no_crash():
    p = make(income=0, spend=1500, liquid=0)
    r = score(p, RULES)
    assert all(math.isfinite(v) for v in r.subscores.values())
    assert math.isfinite(r.total)
    assert r.band in ("High", "Critical")
    assert r.subscores["cashflow"] == 100
    assert r.subscores["savings_rate"] == 100


def test_zero_income_zero_numerators():
    r = score(make(income=0, spend=0), RULES)
    assert r.subscores["cashflow"] == 0
    assert r.subscores["debt"] == 0
    assert r.subscores["savings_rate"] == 100


def test_zero_income_positive_debt_payment():
    assert sub(make(income=0, debts=[debt(100)]), "debt") == 100


# --- overrides, bands, shape ---------------------------------------------

def test_negative_cashflow_forces_high():
    p = make(income=3000, spend=3100, liquid=100000, saving=1000)
    assert score(p, RULES).total >= 51


def test_missed_payment_forces_high():
    p = make(income=10000, spend=1000, debts=[debt(100, missed=1)], liquid=100000, saving=5000)
    r = score(p, RULES)
    assert r.total >= 51
    assert r.band in ("High", "Critical")


def test_healthy_profile_is_low():
    r = score(make(income=6000, spend=2500, liquid=20000, saving=1500), RULES)
    assert r.band == "Low"
    assert r.total == 0.0
    assert r.problems == []


def test_total_rounded_and_in_range():
    r = score(make(income=3000, spend=2200, liquid=1234, saving=77, medical=False), RULES)
    assert 0 <= r.total <= 100
    assert r.total == round(r.total, 1)
    assert set(r.subscores) == SUBKEYS


@pytest.mark.parametrize("total_profile,band", [
    (make(income=6000, spend=2500, liquid=20000, saving=1500), "Low"),
    (make(income=3000, spend=1000, liquid=1000, saving=0, medical=False, accident=False), "Moderate"),
])
def test_band_cutoffs(total_profile, band):
    assert score(total_profile, RULES).band == band


def test_problems_only_above_25_sorted_by_weighted_severity():
    p = make(income=3000, spend=2900, debts=[debt(400, missed=2)], medical=False, accident=False,
             epf=False, filed=False, reliefs=())
    r = score(p, RULES)
    assert r.problems
    assert [pr.code for pr in r.problems] == sorted(
        (k for k, v in r.subscores.items() if v > 25),
        key=lambda k: -r.subscores[k] * RULES.weights[k])
    sev = [pr.severity for pr in r.problems]
    assert sev == sorted(sev, reverse=True)
    for pr in r.problems:
        assert pr.section in {"income", "expenses", "debts", "savings", "tax_epf", "protection"}
        assert all(isinstance(v, float) for v in pr.metrics.values())


def test_problem_metrics_carry_real_numbers():
    p = make(income=3000, spend=2000, debts=[debt(1500, missed=1)], liquid=600)
    by = {pr.code: pr.metrics for pr in score(p, RULES).problems}
    assert by["cashflow"]["spending"] == 3500
    assert by["cashflow"]["income"] == 3000
    assert by["cashflow"]["shortfall"] == 500
    assert by["debt"]["payments"] == 1500
    assert by["debt"]["missed_payments"] == 1
    assert by["emergency"]["liquid"] == 600
    assert by["emergency"]["months_covered"] == pytest.approx(600 / 3500)


def test_deterministic():
    p = make(income=3000, spend=2800, debts=[debt(300, rate=0.18)], liquid=900, saving=50)
    first = score(p, RULES)
    for _ in range(100):
        assert score(p, RULES) == first


# --- monotonicity --------------------------------------------------------

def _with_income(p: Profile, new_net: float) -> Profile:
    """Change net income and scale monthly_saving so the savings rate stays the same."""
    d = copy.deepcopy(p.model_dump())
    old = net_income(p)
    d["income"]["net_monthly"] = new_net
    if old > 0:
        d["savings"]["monthly_saving"] *= net_income(Profile.model_validate(d)) / old
    return Profile.model_validate(d)


def _variants(p: Profile):
    """Each variant should be at least as good as p."""
    out = []
    for field, path in [("liquid", ("savings", "liquid")), ("saving", ("savings", "monthly_saving"))]:
        d = copy.deepcopy(p.model_dump())
        d[path[0]][path[1]] += 500
        out.append((field, Profile.model_validate(d)))
    # Income variant holds the savings RATE constant (monthly_saving scaled with income); see
    # test_income_up_with_fixed_saving_can_raise_total for why a fixed amount is not a fair comparison.
    if net_income(p) > 0:
        out.append(("income_const_rate", _with_income(p, p.income.net_monthly + 500)))
    d = copy.deepcopy(p.model_dump())
    for k in d["expenses"]:
        d["expenses"][k] = d["expenses"][k] * 0.8
    out.append(("expenses", Profile.model_validate(d)))
    return out


MONO_BASES = [
    make(income=3000, spend=2800, debts=[debt(300, rate=0.18, missed=1)], liquid=900, saving=50),
    make(income=3000, spend=3100, liquid=0, saving=0, medical=False),
    make(income=0, spend=500),
    make(income=4000, spend=1200, liquid=8000, saving=600),
] + [Profile.model_validate(x["profile"]) for x in PERSONAS]


@pytest.mark.parametrize("base", MONO_BASES)
def test_monotonic(base):
    t0 = score(base, RULES).total
    for name, better in _variants(base):
        assert score(better, RULES).total <= t0, name


# --- income vs savings rate ---------------------------------------------

def _persona(name):
    return Profile.model_validate(next(x for x in PERSONAS if x["name"] == name)["profile"])


@pytest.mark.parametrize("name", ["stable", "stretched", "crisis"])
def test_income_up_with_constant_savings_rate_never_raises_total(name):
    base = _persona(name)
    prev = score(base, RULES).total
    for step in range(1, 121):
        cur = score(_with_income(base, base.income.net_monthly + 100 * step), RULES).total
        assert cur <= prev, (name, step, prev, cur)
        prev = cur


def test_income_up_with_fixed_saving_can_raise_total():
    # Known behaviour: saving is an absolute amount, so with it fixed a higher income lowers the
    # savings rate (1000/4500 = 22% is safe, 1000/6000 = 17% is not) and the total can rise.
    # What-if / action code must scale monthly_saving with income (see _with_income).
    # Hand arithmetic (weights 25/25/20/10/15/5): stable has only protection danger 40 (medical, no accident):
    #   low  = 40 * 15/100 = 6.0
    #   high = 6.0 + savings danger (0.2 - 1000/6000) / 0.2 * 100 = 16.667 -> 16.667 * 10/100 = 1.667 -> 7.667 = 7.7
    base = _persona("stable").model_copy(deep=True)
    base.income.side_monthly = 0
    base.income.net_monthly = 4500
    raised = base.model_copy(deep=True)
    raised.income.net_monthly = 6000
    low, high = score(base, RULES), score(raised, RULES)
    assert (low.total, high.total) == (6.0, 7.7)
    assert low.subscores["savings_rate"] == 0 < high.subscores["savings_rate"]


# --- personas ------------------------------------------------------------

def test_persona_set():
    assert [x["name"] for x in PERSONAS] == ["stable", "stretched", "crisis"]


@pytest.mark.parametrize("persona", PERSONAS, ids=[x["name"] for x in PERSONAS])
def test_personas(persona):
    r = score(Profile.model_validate(persona["profile"]), RULES)
    assert r.band in persona["expected_bands"], (r.total, r.subscores)
    assert persona["expected_bands"] == {
        "stable": ["Low", "Moderate"], "stretched": ["High"], "crisis": ["Critical"]}[persona["name"]]


# --- I5: a high interest rate is listed as a problem even when the debt sub-score is under 25 ---------------

def test_persona_totals_with_revised_weights():
    # Weights 25/25/20/10/15/5 (cashflow/debt/emergency/savings/protection/tax_epf), revised 2026-12-18.
    # stable   : only protection (medical, no accident) = 40            -> 40*15/100                       = 6.0
    # stretched: spending 3320 / income 3500 = 0.9486 -> cashflow 82.857; debt 0 (ratio 12.9%) + 10 (18% card) = 10;
    #            emergency 1500/3320 = 0.452 months -> 92.47; savings 100/3500 = 2.9% -> 85.71; protection 40;
    #            tax_epf 30 (not filed) + 20 (no reliefs) = 50
    #            -> 20.714 + 2.5 + 18.494 + 8.571 + 6.0 + 2.5 = 58.78 -> 58.8
    # crisis   : cashflow 100, debt 40, emergency 99.55, savings 100, protection 100, tax_epf 100
    #            -> 25 + 10 + 19.909 + 10 + 15 + 5 = 84.909 -> 84.9 (protection +5 and tax_epf -5 cancel out)
    totals = {x["name"]: score(Profile.model_validate(x["profile"]), RULES).total for x in PERSONAS}
    assert totals == {"stable": 6.0, "stretched": 58.8, "crisis": 84.9}


def test_each_weight_scales_its_own_subscore():
    # protection danger 100 (no cover at all) alone is worth its full weight; tax_epf 100 is worth 5
    none = make(income=6000, spend=1500, liquid=20000, saving=1500, medical=False, accident=False)
    assert score(none, RULES).total == 15.0  # 100 * 15/100
    bare = make(income=6000, spend=1500, liquid=20000, saving=1500, epf=False, filed=False, reliefs=())
    assert score(bare, RULES).total == 5.0  # 100 * 5/100


def test_high_interest_debt_is_listed_below_the_problem_threshold():
    p = make(income=6000, spend=1500, debts=[debt(300, rate=0.18)], liquid=20000, saving=1500)
    r = score(p, RULES)
    assert r.subscores["debt"] == 10  # ratio is under the safe level: the 10 comes from the rate alone
    assert [x.code for x in r.problems] == ["debt"]
    assert r.problems[0].metrics["max_rate"] == 0.18


def test_low_rate_debt_below_threshold_is_not_listed():
    p = make(income=6000, spend=1500, debts=[debt(300, rate=0.05)], liquid=20000, saving=1500)
    assert score(p, RULES).problems == []


def test_stretched_persona_lists_the_card_debt():
    p = Profile.model_validate(next(x for x in PERSONAS if x["name"] == "stretched")["profile"])
    assert "debt" in [x.code for x in score(p, RULES).problems]


def uncovered_debt(payment, balance=5000, rate=0.11):
    return {"kind": "personal_loan", "balance": balance, "monthly_payment": payment,
            "annual_rate": rate, "missed_payments": 0}


def test_payment_below_monthly_interest_is_penalised_and_listed():
    # RM5000 at 11% adds about RM45.83 a month; paying RM12 means the debt grows
    p = make(income=6000, spend=1500, debts=[uncovered_debt(12)], liquid=20000, saving=1500)
    r = score(p, RULES)
    assert r.subscores["debt"] == pytest.approx(30)  # the ratio is ~0, so it is the penalty alone
    assert [x.code for x in r.problems] == ["debt"]
    assert r.problems[0].metrics["uncovered_debts"] == 1


def test_payment_equal_to_interest_is_not_penalised():
    interest = 5000 * 0.11 / 12
    p = make(income=6000, spend=1500, debts=[uncovered_debt(interest)], liquid=20000, saving=1500)
    r = score(p, RULES)
    assert r.problems == [] and r.subscores["debt"] < 1


def test_paid_off_or_zero_rate_debt_is_never_uncovered():
    p = make(income=6000, spend=1500, debts=[uncovered_debt(0, balance=0), uncovered_debt(0, rate=0.0)],
             liquid=20000, saving=1500)
    assert score(p, RULES).problems == []

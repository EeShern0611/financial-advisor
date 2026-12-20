"""Deterministic danger score: plain ratios -> sub-scores (0 safe .. 100 danger) -> weighted total."""
from typing import Literal

from pydantic import BaseModel

from app.models import Profile
from app.rules import Rules

HIGH_INTEREST_RATE = 0.15
HIGH_INTEREST_PENALTY = 10
MISSED_PAYMENT_PENALTY = 30
INTEREST_NOT_COVERED_PENALTY = 30  # a payment below the month's interest: the debt grows every month
PROTECTION_DANGER = {(True, True): 0, (True, False): 40, (False, True): 70, (False, False): 100}
NO_EPF_PENALTY = 50
TAX_NOT_FILED_PENALTY = 30
NO_RELIEFS_PENALTY = 20
OVERRIDE_MIN_TOTAL = 51  # negative cash flow or a missed payment forces at least "High"
PROBLEM_MIN_SUBSCORE = 25

# Which form section each sub-score belongs to.
SECTIONS = {"cashflow": "expenses", "debt": "debts", "emergency": "savings",
            "savings_rate": "savings", "protection": "protection", "tax_epf": "tax_epf"}

Band = Literal["Low", "Moderate", "High", "Critical"]


class Problem(BaseModel):
    code: str
    section: str
    severity: float  # weighted contribution to the total
    metrics: dict[str, float]


class ScoreResult(BaseModel):
    total: float
    band: Band
    subscores: dict[str, float]
    problems: list[Problem]


def linear_danger(value: float, safe: float, critical: float) -> float:
    """0 at `safe`, 100 at `critical`, linear in between and clamped. Works when safe > critical."""
    if safe == critical:
        return 0.0 if value <= safe else 100.0  # degenerate rule, avoid dividing by zero
    return round(min(100.0, max(0.0, (value - safe) / (critical - safe) * 100)), 9)  # round away float dust


def monthly_spending(p: Profile) -> float:
    return sum(p.expenses.model_dump().values()) + sum(d.monthly_payment for d in p.debts)


def net_income(p: Profile) -> float:
    return p.income.net_monthly + p.income.side_monthly


def _band(total: float) -> Band:
    return "Low" if total <= 25 else "Moderate" if total <= 50 else "High" if total <= 75 else "Critical"


def _ratio_danger(numerator: float, income: float, th) -> float:
    if income <= 0:
        return 100.0 if numerator > 0 else 0.0
    return linear_danger(numerator / income, th.safe, th.critical)


def interest_not_covered(d) -> bool:
    """True when a debt with a balance is paid less than the interest it adds each month."""
    return d.balance > 0 and d.monthly_payment < d.balance * d.annual_rate / 12


def score(p: Profile, rules: Rules) -> ScoreResult:
    th = rules.thresholds
    income, spending = net_income(p), monthly_spending(p)
    payments = sum(d.monthly_payment for d in p.debts)
    missed = sum(d.missed_payments for d in p.debts)
    max_rate = max((d.annual_rate for d in p.debts), default=0.0)
    uncovered = sum(1 for d in p.debts if interest_not_covered(d))
    liquid, saving = p.savings.liquid, p.savings.monthly_saving

    debt = 0.0
    if p.debts:
        debt = _ratio_danger(payments, income, th["debt_to_income"])
        debt += HIGH_INTEREST_PENALTY if max_rate >= HIGH_INTEREST_RATE else 0
        debt += MISSED_PAYMENT_PENALTY if missed else 0
        debt += INTEREST_NOT_COVERED_PENALTY if uncovered else 0
        debt = min(100.0, debt)

    months = liquid / spending if spending > 0 else 0.0
    t = p.tax_epf
    sub = {
        "cashflow": _ratio_danger(spending, income, th["cashflow_ratio"]),
        "debt": debt,
        "emergency": linear_danger(months, th["emergency_months"].safe, th["emergency_months"].critical)
        if spending > 0 else 0.0,
        # saving is an absolute amount: with it fixed, higher income LOWERS the rate and can raise this
        # sub-score. Callers modelling income changes (what-if, actions) must scale
        # savings.monthly_saving with income to hold the rate constant.
        # with no income there is no savings rate to speak of
        "savings_rate": 100.0 if income <= 0 else linear_danger(
            saving / income, th["savings_rate"].safe, th["savings_rate"].critical),
        "protection": float(PROTECTION_DANGER[(p.protection.has_medical, p.protection.has_accident)]),
        "tax_epf": float(min(100, (0 if t.epf_contributing else NO_EPF_PENALTY)
                             + (0 if t.tax_filed else TAX_NOT_FILED_PENALTY)
                             + (0 if t.reliefs_claimed else NO_RELIEFS_PENALTY))),
    }

    total_w = sum(rules.weights.values())
    weighted = {k: v * rules.weights[k] / total_w for k, v in sub.items()}
    total = sum(weighted.values())
    if income - spending < 0 or missed:
        total = max(total, OVERRIDE_MIN_TOTAL)
    total = round(min(100.0, max(0.0, total)), 1)

    metrics = {
        "cashflow": {"spending": spending, "income": income, "shortfall": max(0.0, spending - income),
                     "ratio": spending / income if income > 0 else 0.0},
        "debt": {"payments": payments, "income": income, "ratio": payments / income if income > 0 else 0.0,
                 "balance": sum(d.balance for d in p.debts), "max_rate": max_rate,
                 "missed_payments": float(missed), "uncovered_debts": float(uncovered)},
        "emergency": {"liquid": liquid, "spending": spending, "months_covered": months},
        "savings_rate": {"monthly_saving": saving, "income": income,
                         "rate": saving / income if income > 0 else 0.0},
        "protection": {"has_medical": float(p.protection.has_medical),
                       "has_accident": float(p.protection.has_accident)},
        "tax_epf": {"epf_contributing": float(t.epf_contributing), "tax_filed": float(t.tax_filed),
                    "reliefs_claimed": float(len(t.reliefs_claimed))},
    }
    problems = sorted(
        (Problem(code=k, section=SECTIONS[k], severity=weighted[k],
                 metrics={m: float(x) for m, x in metrics[k].items()})
         for k, v in sub.items()
         # an expensive debt is always worth naming, even when its share of the sub-score is small
         if v > PROBLEM_MIN_SUBSCORE or (k == "debt" and p.debts and (max_rate >= HIGH_INTEREST_RATE or uncovered))),
        key=lambda pr: -pr.severity)
    return ScoreResult(total=total, band=_band(total), subscores=sub, problems=problems)

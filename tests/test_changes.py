import pytest

from app.changes import apply_changes
from tests.test_scoring import make, debt


def test_simple_path():
    p = apply_changes(make(spend=1000), {"expenses.rent": 800.0})
    assert p.expenses.rent == 800.0


def test_bool_path():
    p = apply_changes(make(medical=False), {"protection.has_medical": True})
    assert p.protection.has_medical is True


def test_list_index():
    p = apply_changes(make(debts=[debt(200)]), {"debts.0.monthly_payment": 150.0})
    assert p.debts[0].monthly_payment == 150.0


@pytest.mark.parametrize("path", ["expenses.nope", "nope.rent", "debts.0.nope", "expenses.rent.x"])
def test_unknown_path(path):
    with pytest.raises(ValueError):
        apply_changes(make(debts=[debt(200)]), {path: 1.0})


@pytest.mark.parametrize("path", ["debts.3.monthly_payment", "debts.-5.monthly_payment", "debts.x.monthly_payment"])
def test_bad_index(path):
    with pytest.raises(ValueError):
        apply_changes(make(debts=[debt(200)]), {path: 1.0})


@pytest.mark.parametrize("value", [-1.0, 1e12])
def test_bound_violation(value):
    with pytest.raises(ValueError):
        apply_changes(make(), {"expenses.rent": value})


def test_input_not_mutated():
    p = make(spend=1000, debts=[debt(200)])
    before = p.model_dump()
    apply_changes(p, {"expenses.rent": 1.0, "debts.0.monthly_payment": 1.0, "income.net_monthly": 6000.0})
    assert p.model_dump() == before


def test_income_change_scales_saving():
    p = apply_changes(make(income=3000, side=0, saving=300), {"income.net_monthly": 4500.0})
    assert p.savings.monthly_saving == pytest.approx(450.0)
    p = apply_changes(make(income=3000, side=0, saving=300), {"income.side_monthly": 300.0})
    assert p.savings.monthly_saving == pytest.approx(330.0)


def test_explicit_saving_wins_over_scaling():
    p = apply_changes(make(income=3000, saving=300), {"income.net_monthly": 6000.0, "savings.monthly_saving": 50.0})
    assert p.savings.monthly_saving == 50.0


def test_zero_old_income_no_crash():
    p = apply_changes(make(income=0, side=0, saving=0), {"income.net_monthly": 2000.0})
    assert p.income.net_monthly == 2000.0 and p.savings.monthly_saving == 0


def test_non_numeric_value_is_value_error():
    with pytest.raises(ValueError):
        apply_changes(make(), {"income.net_monthly": "lots"})


def test_scaled_saving_clamped_at_money_cap():
    p = apply_changes(make(income=1000, saving=9_000_000), {"income.net_monthly": 5000.0})
    assert p.savings.monthly_saving == 10_000_000.0


@pytest.mark.parametrize("path", ["income.net_monthly", "income.side_monthly"])
def test_huge_int_in_income_is_value_error(path):
    with pytest.raises(ValueError):
        apply_changes(make(spend=1000), {path: 10**400})

from datetime import date

import pytest

from fastapi.testclient import TestClient

from app.main import app
from app.payroll import _bracket_tax, calculate, load_payroll_rules

RULES = load_payroll_rules()
T26, T27 = date(2026, 12, 18), date(2027, 3, 1)


def test_epf_matches_kwsp_example_and_round_figure():
    assert calculate(6250, today=T26).epf_employee == 693      # KWSP page: RM6,250 -> RM693 (top of the RM100 band)
    assert calculate(3000, today=T26).epf_employee == 330
    assert calculate(3000, today=T26).epf_employer == 390      # 13% up to RM5,000


def test_epf_rounds_up_to_the_next_ringgit():
    assert calculate(3001, today=T26).epf_employee == 331  # 330.11 -> 331


def test_socso_is_capped_at_the_ceiling():
    top = calculate(6000, today=T26).socso
    assert top == pytest.approx(74.40)                          # PERKESO table top band: 29.75 + 44.65
    assert calculate(9000, today=T26).socso == top


def test_socso_before_lindung_24_jam_starts():
    assert calculate(3000, today=date(2026, 3, 1)).socso == pytest.approx(14.75)   # 0.5% of the 2,950 midpoint only


def test_eis_and_midpoint():
    assert calculate(3000, today=T26).eis == pytest.approx(5.90)
    assert calculate(8000, today=T26).eis == pytest.approx(11.90)


def test_pcb_is_zero_below_the_ten_ringgit_line_and_starts_near_3780():
    assert calculate(3700, today=T26).pcb == 0       # 7.70 a month, below RM10
    assert calculate(3780, today=T26).pcb == pytest.approx(10.10)
    assert calculate(3200, today=T26).pcb == 0       # rebate wipes the tax out


def test_pcb_without_epf_deductions():
    p = calculate(5000, deducts_epf=False, today=T26)
    assert (p.epf_employee, p.socso, p.eis) == (0, 0, 0)
    assert p.pcb == pytest.approx(134.20)             # (60,000 - 9,000) taxed, no EPF relief, /12, up to 5 sen
    assert p.take_home == pytest.approx(5000 - 134.20)


def test_year_switches_with_the_date_and_2027_is_lower_for_the_same_pay():
    a, b = calculate(6000, today=T26), calculate(6000, today=T27)
    assert (a.tax_year, b.tax_year) == (2026, 2027)
    assert b.pcb < a.pcb                               # RM12,000 individual relief in 2027


def test_take_home_adds_up_and_zero_is_safe():
    p = calculate(4500, today=T26)
    assert p.take_home == pytest.approx(p.gross - p.epf_employee - p.socso - p.eis - p.pcb)
    z = calculate(0, today=T26)
    assert z.take_home == 0 and z.pcb == 0


# LHDN Table 1 (category 1): tax = (P - M) x R + B, where B already includes the RM400 rebate up to RM35,000
TABLE1 = {
    "2026": [(5001, 20000, 5000, .01, -400), (20001, 35000, 20000, .03, -250), (35001, 50000, 35000, .06, 600),
             (50001, 70000, 50000, .11, 1500), (70001, 100000, 70000, .19, 3700), (100001, 400000, 100000, .25, 9400),
             (400001, 600000, 400000, .26, 84400), (600001, 2000000, 600000, .28, 136400), (2000001, 3000000, 2000000, .30, 528400)],
    "2027": [(5001, 20000, 5000, .01, -400), (20001, 35000, 20000, .03, -250), (35001, 50000, 35000, .06, 600),
             (50001, 70000, 50000, .11, 1500), (70001, 100000, 70000, .18, 3700), (100001, 150000, 100000, .24, 9100),
             (150001, 400000, 150000, .25, 21100), (400001, 600000, 400000, .26, 83600), (600001, 1000000, 600000, .28, 135600),
             (1000001, 2000000, 1000000, .30, 247600)],
}


@pytest.mark.parametrize("year", ["2026", "2027"])
def test_brackets_reproduce_lhdn_table_1(year):
    y = RULES["tax"]["years"][year]
    for lo, hi, m, r, b in TABLE1[year]:
        for p in (lo, (lo + hi) // 2, hi):
            tax = _bracket_tax(p, y["brackets"])
            if p <= y["rebate_limit"]:
                tax = max(tax - y["rebate"], 0)
            assert float(tax) == pytest.approx(max((p - m) * r + b, 0), abs=0.01), (year, p)


def test_payroll_endpoint():
    c = TestClient(app)
    r = c.post("/api/payroll", json={"gross_monthly": 3200, "deducts_epf": True})
    assert r.status_code == 200
    body = r.json()
    assert body["epf_employee"] == 352 and body["take_home"] == pytest.approx(
        3200 - body["epf_employee"] - body["socso"] - body["eis"] - body["pcb"])
    assert body["sources"] and all(s["url"].startswith("https://") for s in body["sources"])
    assert c.post("/api/payroll", json={"gross_monthly": -1}).status_code == 422
    assert c.post("/api/payroll", json={"gross_monthly": 10**12}).status_code == 422
    assert c.post("/api/payroll", json={"gross_monthly": "abc"}).status_code == 422


def test_thresholds_endpoint_matches_the_rules():
    th = TestClient(app).get("/api/thresholds").json()
    assert th["cashflow_ratio"] == {"safe": 0.7, "critical": 1.0}
    assert set(th) == {"cashflow_ratio", "debt_to_income", "emergency_months", "savings_rate"}

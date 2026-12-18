"""Gross monthly salary -> EPF, SOCSO, EIS, monthly tax (PCB) and take-home pay.

Plain deterministic code driven by data/payroll.json (every rate carries its official source).
Assumes a Malaysian resident employee under 60, single, no TP1 form claims, a flat salary and no bonus.
"""
import json
from datetime import date
from decimal import ROUND_CEILING, ROUND_DOWN, Decimal as D
from pathlib import Path

from pydantic import BaseModel

DEFAULT_PATH = Path(__file__).resolve().parent.parent / "data" / "payroll.json"
SEN5, RM1, SEN1 = D("0.05"), D("1"), D("0.01")


class Source(BaseModel):
    label: str
    url: str
    as_of: str
    verified: bool
    note: str = ""


class Payroll(BaseModel):
    gross: float
    epf_employee: float
    epf_employer: float
    socso: float
    eis: float
    pcb: float
    take_home: float
    tax_year: int
    sources: list[Source]


def load_payroll_rules(path: str | Path | None = None) -> dict:
    return json.loads(Path(path or DEFAULT_PATH).read_text(encoding="utf-8"))


def _ceil(x: D, step: D) -> D:
    return (x / step).to_integral_value(ROUND_CEILING) * step


def _band_midpoint(w: D, ceiling: int, band: int) -> D:
    # SOCSO and EIS charge on the middle of the RM100 wage band the wage falls in, up to the ceiling
    w = min(w, D(ceiling))
    if w <= 300:  # the tiny bands below RM300 are not modelled; the exact wage is used
        return w
    lo = _ceil(w, D(band)) - D(band)
    return lo + D(band) / 2


def _epf(w: D, r: dict) -> tuple[D, D]:
    base = w if w <= 5000 else _ceil(w, D(r["band_above_5000"]))
    employer_rate = r["employer_rate_up_to_threshold"] if w <= r["employer_threshold"] else r["employer_rate_above_threshold"]
    return _ceil(base * D(str(r["employee_rate"])), RM1), _ceil(base * D(str(employer_rate)), RM1)


def _non_employment_rate(rows: list[dict], on: date) -> D:
    rate = D(0)
    for row in sorted(rows, key=lambda x: x["from"]):
        if on >= date.fromisoformat(row["from"]):
            rate = D(str(row["rate"]))
    return rate


def _bracket_tax(p: D, brackets: list[dict]) -> D:
    tax, lower = D(0), D(0)
    for b in brackets:
        upper = D(b["up_to"]) if b["up_to"] is not None else None
        top = p if upper is None else min(p, upper)
        if top > lower:
            tax += (top - lower) * D(str(b["rate"]))
        if upper is None or p <= upper:
            break
        lower = upper
    return tax


def _pcb(gross: D, epf: D, y: dict, minimum: int) -> D:
    k = min(epf * 12, D(y["epf_relief_cap"]))
    p = gross * 12 - k - D(y["individual_relief"])
    if p <= 0:
        return D(0)
    tax = _bracket_tax(p, y["brackets"])
    if p <= y["rebate_limit"]:
        tax = max(tax - y["rebate"], D(0))
    monthly = _ceil((tax / 12).quantize(SEN1, rounding=ROUND_DOWN), SEN5)  # the spec truncates, then rounds up to 5 sen
    return D(0) if monthly < minimum else monthly


def calculate(gross_monthly: float, deducts_epf: bool = True, rules: dict | None = None, today: date | None = None) -> Payroll:
    rules = rules or load_payroll_rules()
    today = today or date.today()
    w = D(str(gross_monthly))
    years = rules["tax"]["years"]
    year = max((int(k) for k in years if int(k) <= today.year), default=min(int(k) for k in years))
    y = years[str(year)]

    epf_e = epf_r = socso = eis = D(0)
    if deducts_epf and w > 0:
        epf_e, epf_r = _epf(w, rules["epf"])
        s, e = rules["socso"], rules["eis"]
        mid = _band_midpoint(w, s["ceiling"], s["band"])
        socso = _ceil(mid * D(str(s["invalidity_employee_rate"])), SEN5) + _ceil(
            mid * _non_employment_rate(s["non_employment_injury_employee_rate"], today), SEN5)
        eis = _ceil(_band_midpoint(w, e["ceiling"], e["band"]) * D(str(e["employee_rate"])), SEN5)
    pcb = _pcb(w, epf_e, y, rules["tax"]["min_monthly_deduction"]) if w > 0 else D(0)
    take_home = w - epf_e - socso - eis - pcb

    used = [rules["tax"]["years"][str(year)]["source"]]
    if deducts_epf:
        used = [rules["epf"]["source"], rules["socso"]["source"], rules["eis"]["source"]] + used
    return Payroll(gross=float(w), epf_employee=float(epf_e), epf_employer=float(epf_r), socso=float(socso), eis=float(eis),
                   pcb=float(pcb), take_home=float(take_home), tax_year=year, sources=[Source(**s) for s in used])

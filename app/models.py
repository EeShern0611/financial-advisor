from typing import Literal

from pydantic import BaseModel, Field

Money = Field(ge=0, le=10_000_000)


class About(BaseModel):
    city: str
    months_since_graduation: int = Field(ge=0)
    living: Literal["family", "rent", "own"]
    dependants: int = Field(ge=0)


class Income(BaseModel):
    net_monthly: float = Money
    side_monthly: float = Money


class Expenses(BaseModel):
    rent: float = Money
    food: float = Money
    transport: float = Money
    phone_internet: float = Money
    subscriptions: float = Money
    family_support: float = Money
    other: float = Money


class Debt(BaseModel):
    kind: Literal["ptptn", "credit_card", "bnpl", "personal_loan", "car_loan", "other"]
    balance: float = Money
    monthly_payment: float = Money
    annual_rate: float = Field(ge=0, le=1)
    missed_payments: int = Field(ge=0)


class Savings(BaseModel):
    liquid: float = Money
    monthly_saving: float = Money


class TaxEpf(BaseModel):
    epf_contributing: bool
    tax_filed: bool
    reliefs_claimed: list[str]


class Protection(BaseModel):
    has_medical: bool
    has_accident: bool


class Profile(BaseModel):
    about: About
    income: Income
    expenses: Expenses
    debts: list[Debt]
    savings: Savings
    tax_epf: TaxEpf
    protection: Protection
    goals: list[str] = []

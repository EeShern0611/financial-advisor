# Run:  uvicorn app.main:app --reload --no-access-log   (from the project root; then open http://127.0.0.1:8000)
# Privacy: this module never logs request bodies or field values, and adds no request-logging middleware.
import json
import os
from pathlib import Path
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, StrictBool, StrictFloat, StrictInt, StringConstraints

from app import ai
from app.actions import Action, rank_actions
from app.ai import Explanation, explain
from app.ask import Answer, ask
from app.changes import apply_changes
from app.models import Profile
from app.payroll import Payroll, calculate, load_payroll_rules
from app.ratelimit import rate_limit
from app.rules import load_rules
from app.scoring import ScoreResult, score

ROOT = Path(__file__).resolve().parent.parent
RULES = load_rules()  # loaded once at startup
PAYROLL_RULES = load_payroll_rules()
PERSONAS = [{"name": p["name"], "profile": p["profile"]}
            for p in json.loads((ROOT / "data" / "personas.json").read_text(encoding="utf-8"))]

app = FastAPI(title="Grad Money Check")


@app.exception_handler(RequestValidationError)
def invalid_request(_: Request, exc: RequestValidationError):
    # drop the echoed `input`/`ctx`: it can hold private values or NaN, which cannot be serialised as JSON
    return JSONResponse({"detail": [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]}, 422)


class Evaluation(BaseModel):
    score: ScoreResult
    actions: list[Action]


BOUND = 10**12  # far above any valid field (max 10_000_000), so big ints/floats are rejected at the edge
Num = StrictBool | Annotated[StrictInt, Field(ge=-BOUND, le=BOUND)] | Annotated[StrictFloat, Field(ge=-BOUND, le=BOUND)]


class WhatIf(BaseModel):
    profile: Profile
    # strict: a JSON string/null is rejected, JSON ints and floats and bools are fine
    changes: Annotated[dict[str, Num], Field(max_length=20)]


class PayrollRequest(BaseModel):
    gross_monthly: float = Field(ge=0, le=10_000_000)
    deducts_epf: bool = True


class ExplainRequest(BaseModel):
    profile: Profile
    lang: Literal["en"] = "en"  # kept so older clients still work; English only


class AskRequest(BaseModel):
    profile: Profile
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    lang: Literal["en"] = "en"  # kept so older clients still work; English only


def evaluate(p: Profile) -> Evaluation:
    return Evaluation(score=score(p, RULES), actions=rank_actions(p, RULES))


@app.get("/api/health")
def health():
    return {"status": "ok", "ai_enabled": ai.is_enabled()}  # never the key


@app.get("/api/personas")
def personas() -> list[dict]:
    return PERSONAS


@app.get("/api/thresholds")
def thresholds() -> dict:
    # the app's own safe / critical lines, so the cat's words use the same numbers as the score
    return {k: {"safe": v.safe, "critical": v.critical} for k, v in RULES.thresholds.items()}


@app.post("/api/payroll")
def payroll(body: PayrollRequest) -> Payroll:
    return calculate(body.gross_monthly, body.deducts_epf, PAYROLL_RULES)


@app.post("/api/evaluate")
def evaluate_profile(p: Profile) -> Evaluation:
    return evaluate(p)


@app.post("/api/whatif")
def whatif(body: WhatIf) -> Evaluation:
    try:
        return evaluate(apply_changes(body.profile, body.changes))
    except ValueError as e:
        raise HTTPException(422, str(e)) from None


@app.post("/api/explain", dependencies=[Depends(rate_limit)])
def explain_profile(body: ExplainRequest) -> Explanation:
    ev = evaluate(body.profile)  # sync def: FastAPI runs it in a worker thread, so the model call can block
    return explain(body.profile, ev.score, ev.actions)


@app.post("/api/ask", dependencies=[Depends(rate_limit)])
def ask_question(body: AskRequest) -> Answer:
    return ask(body.profile, body.question)


# last, so it never shadows the API routes
if (ROOT / "web").is_dir():
    app.mount("/", StaticFiles(directory=ROOT / "web", html=True), name="web")

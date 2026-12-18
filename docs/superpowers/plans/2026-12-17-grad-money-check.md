# Grad Money Check Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Malaysian fresh-grad financial health check: multi-section form -> deterministic danger score (0–100) -> ranked problems and improvement actions with score deltas -> what-if sliders, explained by AI in EN / BM / 中文 with cited official sources.

**Architecture:** FastAPI backend with three plain-code engines (rules/score, actions, retrieval) and one AI layer (Claude, tool-calling) that only explains numbers the engines produce. Static single-page frontend served by the same app. No database; nothing stored.

**Tech Stack:** Python 3.11+, FastAPI, pydantic v2, pytest, `anthropic` SDK, vanilla HTML/JS.

**Spec:** `docs/superpowers/specs/2026-12-17-grad-money-check-design.md`

## Global Constraints
- Score is 0–100, **higher = more danger**. Bands: Low 0–25, Moderate 26–50, High 51–75, Critical 76–100.
- Weights: cash flow 25, debt 25, emergency fund 20, savings rate 10, protection 15, tax/EPF 5 (sum 100; revised 2026-12-18, originally protection 10, tax/EPF 10).
- Overrides: negative cash flow (spending > income) or any missed debt payment => total at least 51 (High).
- Same input must always give the same score (no randomness, no AI in the score).
- AI never produces a number the engine did not produce. Output languages: `en`, `ms`, `zh`.
- Disclaimer text shown with every result, exactly: `Estimate only, not financial or tax advice.` (translated for `ms`, `zh`).
- No storage of user data; request bodies are never logged. Demo personas are synthetic.
- Currency is RM. All thresholds live in `data/rules.json` with `source_url`, `as_of`, `verified`.
- Model id read from env `CLAUDE_MODEL`, default `claude-sonnet-5-5`; key from `ANTHROPIC_API_KEY`.

## Review Focus
1. Zero income with spending: no crash, no NaN/inf, band High or Critical (Task 2).
2. Empty debt list and no savings: sub-scores computed, no crash (Task 2).
3. Negative, absurdly large or wrong-typed inputs: HTTP 422, never 500 (Task 4).
4. Claude unavailable, no API key, or model invents a figure: page still shows score and template explanation (Task 7).
5. Improving an input (more income, savings, less spending) never raises the score; score always within 0–100 at what-if extremes (Tasks 2, 3).

## File Structure
```
Grad Money Check/
  data/rules.json  data/personas.json
  sources/*.md                 # hand-saved official text, front matter: url,title,as_of
  app/models.py rules.py scoring.py actions.py retrieval.py i18n.py ai.py main.py
  web/index.html app.js styles.css
  tests/test_*.py
  README.md  Dockerfile  requirements.txt
```

---

### Task 1: Scaffold, models, rules data

**Files:** Create `requirements.txt`, `app/models.py`, `app/rules.py`, `data/rules.json`, `tests/test_rules.py`.

**Interfaces:**
- Produces `app/models.py`: pydantic `Profile` with sections `about` (`city: str`, `months_since_graduation: int>=0`, `living: Literal["family","rent","own"]`, `dependants: int>=0`), `income` (`net_monthly: float>=0`, `side_monthly: float>=0`), `expenses` (`rent, food, transport, phone_internet, subscriptions, family_support, other`, all `float>=0`), `debts: list[Debt]` (`kind: Literal["ptptn","credit_card","bnpl","personal_loan","car_loan","other"]`, `balance>=0`, `monthly_payment>=0`, `annual_rate: 0..1`, `missed_payments: int>=0`), `savings` (`liquid>=0`, `monthly_saving>=0`), `tax_epf` (`epf_contributing: bool`, `tax_filed: bool`, `reliefs_claimed: list[str]`), `protection` (`has_medical: bool`, `has_accident: bool`), `goals: list[str]=[]`. Every float field has an upper bound `le=10_000_000`.
- Produces `app/rules.py`: `load_rules(path="data/rules.json") -> Rules` (pydantic), with `Rules.weights: dict[str,float]`, `Rules.thresholds: dict[str, Threshold]` where `Threshold(safe: float, critical: float, source_url: str, as_of: str, verified: bool)`.

**`data/rules.json` starting values (all `verified:false` until checked on Day 1):** cashflow ratio safe 0.7 / critical 1.0; debt_to_income safe 0.15 / critical 0.45; emergency_months safe 6 / critical 0; savings_rate safe 0.20 / critical 0.0.

- [ ] **Step 1:** Write `tests/test_rules.py`: `test_weights_sum_to_100`, `test_every_threshold_has_source_and_date`, `test_profile_rejects_negative_income` (pydantic `ValidationError`), `test_all_rules_verified` (skipped unless env `STRICT_RULES=1`; asserts every `verified` is true).
- [ ] **Step 2:** `git init`; run `pytest tests/test_rules.py -v` -> FAIL (modules missing).
- [ ] **Step 3:** Implement models, loader and `rules.json`. **Day-1 research:** open BNM, AKPK, KWSP, LHDN, PTPTN pages; for each threshold replace the placeholder with a sourced value (or keep and note it as a rule of thumb), set `source_url`, `as_of`, `verified:true`. Save the relevant official text into `sources/*.md` (feeds Task 6).
- [ ] **Step 4:** Run tests -> PASS (strict test passes only once research is done: `STRICT_RULES=1 pytest`).
- [ ] **Step 5:** Commit `feat: models and sourced rules data`.

### Task 2: Score engine

**Files:** Create `app/scoring.py`, `data/personas.json`, `tests/test_scoring.py`.

**Interfaces:**
- Consumes `Profile`, `Rules` (Task 1).
- Produces:
  - `linear_danger(value: float, safe: float, critical: float) -> float` (0 at safe, 100 at critical, linear, clamped; works when safe > critical).
  - `monthly_spending(p: Profile) -> float` = sum of expense fields + sum of debt `monthly_payment`; `net_income(p) -> float` = `net_monthly + side_monthly`.
  - `score(p: Profile, rules: Rules) -> ScoreResult` with `total: float` (rounded to 1 dp), `band: Literal["Low","Moderate","High","Critical"]`, `subscores: dict[str, float]` (keys `cashflow, debt, emergency, savings_rate, protection, tax_epf`), `problems: list[Problem]` (`code: str`, `section: str`, `severity: float`, `metrics: dict[str,float]`; only subscores > 25, sorted by weighted severity desc).
- Sub-score rules: cashflow = `linear_danger(spending/income)`; debt = `linear_danger(payments/income)` + 10 if any `annual_rate >= 0.15` + 30 if any missed payment, capped 100, and 0 when no debts; emergency = `linear_danger(liquid/spending months)` (spending 0 => safe); savings_rate = `linear_danger(monthly_saving/income)`; protection = 0 both covers, 40 medical only, 70 accident only, 100 neither; tax_epf = 50 if not EPF contributing + 30 if tax not filed + 20 if no reliefs claimed, cap 100. Income 0: any ratio with positive numerator = 100, zero numerator = 0.

- [ ] **Step 1:** Write tests with exact values: income 3000 / spending 2550 -> cashflow 50.0; debt payments 900 on 3000 -> debt 50.0; liquid 3000, spending 2000 -> emergency 75.0; saving 300 on 3000 -> savings_rate 50.0; no debts -> debt 0.0; `test_negative_cashflow_forces_high` (total >= 51); `test_missed_payment_forces_high`; `test_zero_income_no_crash` (finite, band in High/Critical); `test_deterministic` (100 calls equal); `test_monotonic` (more income, more liquid, more saving, less expenses never raise total); `test_personas` loads `data/personas.json` (3 synthetic personas: `stable`, `stretched`, `crisis`) and asserts bands Low-or-Moderate, High, Critical respectively.
- [ ] **Step 2:** Run -> FAIL.
- [ ] **Step 3:** Implement per the rules above; weights from `rules.weights`; overrides applied after the weighted sum; clamp total to 0–100. Create the three personas.
- [ ] **Step 4:** Run -> PASS.
- [ ] **Step 5:** Commit `feat: deterministic danger score engine`.

### Task 3: Action engine

**Files:** Create `app/actions.py`, `tests/test_actions.py`.

**Interfaces:**
- Consumes `score`, `Profile`, `Rules`.
- Produces `Action(code: str, params: dict, delta: float, score_after: float, effort: int)` and `rank_actions(p: Profile, rules: Rules, limit: int = 5) -> list[Action]`.
- Candidates (code, change, effort 1–3): `trim_<category>` (cut that expense 20%, effort 2, one per expense > 0), `raise_saving` (+RM100/month, 2), `boost_income` (+RM300 side income, 3), `start_medical_cover` (has_medical true, 1), `join_epf` (epf_contributing true, 1), `file_tax` (tax_filed true, 1), `claim_reliefs` (reliefs_claimed += ["individual"], 1). `delta = score_before - score_after`. Rank by `delta / effort` desc; drop actions with `delta <= 0`.

- [ ] **Step 1:** Tests: `test_delta_matches_recompute` (applying the action's change and re-scoring gives `score_after`); `test_input_not_mutated`; `test_sorted_by_delta_per_effort`; `test_no_nonpositive_delta`; `test_limit`; `test_crisis_persona_has_actions`.
- [ ] **Step 2:** Run -> FAIL. **Step 3:** Implement on a deep copy of the profile. **Step 4:** Run -> PASS. **Step 5:** Commit `feat: ranked improvement actions`.

### Task 4: API (evaluate, what-if, personas)

**Files:** Create `app/main.py`, `tests/test_api.py`.

**Interfaces:**
- Produces `app.main:app`. `GET /api/health` -> `{"status":"ok"}`. `GET /api/personas` -> list of `{name, profile}`. `POST /api/evaluate` (body `Profile`) -> `{score: ScoreResult, actions: list[Action]}`. `POST /api/whatif` (body `{profile: Profile, changes: dict[str, float|bool]}`; keys are dotted paths such as `income.net_monthly`) -> same shape; unknown path or invalid result -> 422. Static `web/` mounted at `/`. A middleware/handler must not log request bodies.

- [ ] **Step 1:** Tests with `TestClient`: health; evaluate `stable` persona 200 and band matches; negative income 422; `income.net_monthly = 1e12` 422; string where number expected 422; whatif `savings.monthly_saving` +500 lowers total; whatif unknown path 422; whatif at extremes keeps total within 0–100.
- [ ] **Step 2:** Run -> FAIL. **Step 3:** Implement; apply what-if on a copy then re-validate through `Profile`. **Step 4:** Run -> PASS. **Step 5:** Commit `feat: api endpoints`.

### Task 5: Frontend form, result screen, what-if

**Files:** Create `web/index.html`, `web/app.js`, `web/styles.css`.

**Interfaces:** Consumes the Task 4 endpoints. Language toggle (en/ms/zh) sends `lang` to explain/ask endpoints (Tasks 7–8) and translates UI labels from a `STRINGS` object in `app.js`.

- [ ] **Step 1:** Build the stepper: one screen per section (About, Income, Expenses, Debts with add/remove rows, Savings, Tax and EPF, Protection, Goals), progress bar, persona quick-fill buttons (from `/api/personas`) for demo.
- [ ] **Step 2:** Result screen: big score dial with band colour, six sub-score bars, problems list, ranked actions each showing `-N points`, disclaimer line, source links, what-if sliders (net income, each expense total, monthly saving, debt payment) calling `/api/whatif` with a debounce so the score updates live.
- [ ] **Step 3:** Verify with the preview browser: fill the `crisis` persona, confirm score and band render, move a slider and confirm the score changes, switch language and confirm labels change, check the console has no errors, take a screenshot at desktop and mobile width.
- [ ] **Step 4:** Commit `feat: web ui`.

### Task 6: Source retrieval

**Files:** Create `app/retrieval.py`, `tests/test_retrieval.py`; populate `sources/*.md` (from Task 1 research).

**Interfaces:** Produces `SourceChunk(text: str, url: str, title: str, as_of: str)` and `search_sources(query: str, k: int = 3) -> list[SourceChunk]`. Plain-Python BM25-style keyword scoring over paragraph chunks; no new dependency. Files without `url` front matter are rejected at load.

- [ ] **Step 1:** Tests: query "emergency fund months" returns a chunk with a non-empty `url`; query of nonsense returns `[]`; `k` respected; a file without `url` raises on load.
- [ ] **Step 2:** Run -> FAIL. **Step 3:** Implement. **Step 4:** Run -> PASS. **Step 5:** Commit `feat: cited source retrieval`.

### Task 7: AI explanation layer

**Files:** Create `app/i18n.py`, `app/ai.py`, `tests/test_ai.py`; modify `app/main.py`.

**Interfaces:**
- Consumes `ScoreResult`, `Action`, `search_sources`.
- Produces in `app/ai.py`:
  - `Explanation(summary: str, problems: list[ExplainedProblem], plan: list[ExplainedAction], disclaimer: str, source: Literal["ai","template"])` (`ExplainedProblem`: `code, text, citations: list[str]`; `ExplainedAction`: `code, text, delta: float`).
  - `validate_numbers(text: str, allowed: set[float], tol: float = 0.5) -> bool` — True only if every number in `text` is within `tol` of an allowed value.
  - `template_explanation(result, actions, lang) -> Explanation` using `i18n.TEXT[lang][code]`; `explain(profile, result, actions, lang, client=None) -> Explanation`.
- `POST /api/explain` (body `{profile, lang}`) -> `Explanation`.
- Behaviour: Claude is given the engine output and the `search_sources` tool; its text is checked with `validate_numbers` against numbers derived from `result`/`actions`; on a failed check retry once, then fall back to the template; any client error or missing API key goes straight to the template (`source="template"`).

- [ ] **Step 1:** Tests with a fake client: `test_validate_numbers_accepts_engine_numbers`, `test_validate_numbers_rejects_invented`, `test_fallback_on_client_error`, `test_fallback_when_no_api_key`, `test_retry_then_template_on_invented_number` (fake returns an invented figure twice -> `source=="template"`), `test_zh_template_contains_chinese`, `test_ms_template_differs_from_en`, `test_disclaimer_exact_in_en`.
- [ ] **Step 2:** Run -> FAIL. **Step 3:** Implement; write all template strings for every problem/action code in `en`, `ms`, `zh`. **Step 4:** Run -> PASS. **Step 5:** Commit `feat: validated ai explanations with template fallback`.

### Task 8: Follow-up questions

**Files:** Modify `app/ai.py`, `app/main.py`, `web/app.js`; Test `tests/test_ask.py`.

**Interfaces:** `ask(profile, question: str, lang, client=None) -> Answer(text: str, citations: list[str])`; `POST /api/ask`. Claude tools: `get_score()`, `what_if(changes)`, `search_sources(query)`, all backed by the engines. No key/client error -> a fixed message in the chosen language, status 200.

- [ ] **Step 1:** Tests with a fake client that calls `what_if` once then answers: the tool result equals the engine's output; question over 500 chars -> 422; no key -> fixed message.
- [ ] **Step 2:** Run -> FAIL. **Step 3:** Implement the tool loop (max 4 tool calls) and a small "Ask about your result" box on the result screen. **Step 4:** Run -> PASS; check in browser. **Step 5:** Commit `feat: grounded follow-up questions`.

### Task 9: Docs, deploy, submission

**Files:** Create `README.md`, `Dockerfile`; add architecture diagram (Mermaid in README) and screenshots.

- [ ] **Step 1:** README: problem and users, how the score works (weights, thresholds with sources), how AI is used and why numbers cannot be invented, architecture diagram, run and test commands, disclaimer, privacy note, what was built in the hackathon.
- [ ] **Step 2:** `Dockerfile` running `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; deploy to a free host (Render suggested); set `ANTHROPIC_API_KEY` as a secret.
- [ ] **Step 3:** Verify: `curl https://<deployed>/api/health` returns `{"status":"ok"}`; run the full demo on the deployed URL; `STRICT_RULES=1 pytest -q` passes.
- [ ] **Step 4:** Make the repo public (or share with `team@forgehacks.dev`); record the 3-minute video following the outline in the spec; upload to YouTube/Vimeo; write the submission text (problem, AI approach, impact); select the Open Innovation track.
- [ ] **Step 5:** Commit `docs: readme and deploy`.

# Grad Money Check

**A 2-minute check that tells a Malaysian fresh grad how close their money is to trouble, what is causing it, and what to fix first.**

> Estimate only, not financial or tax advice.

Built for the ForgeHacks hackathon, Open Innovation track.

Live demo: _add URL after deploy_

[![The lobby: a glass card on a white-grey sky, with the tongue-out cat peeking over it](docs/screenshots/1-lobby.png)](docs/screenshots/1-lobby.png)
[![Try an example pops the three demo personas out of its pill](docs/screenshots/6-lobby-popout.png)](docs/screenshots/6-lobby-popout.png)

[![One question in one glass cloud; the cat has popped out with a speech bubble and a few emoji](docs/screenshots/4-question-cat.png)](docs/screenshots/4-question-cat.png)

[![Danger score ring and the top three problems on the glass sky](docs/screenshots/2-result-en.png)](docs/screenshots/2-result-en.png)
[![See what's driving it opened: plain-words explanation and the six sub-scores](docs/screenshots/8-result-popout.png)](docs/screenshots/8-result-popout.png)

[![What-if card: income, rent and transport changed, score drops from 59 to 40](docs/screenshots/3-whatif.png)](docs/screenshots/3-whatif.png)

[![Ask card with a question typed in (shown when a key is set)](docs/screenshots/5-ask.png)](docs/screenshots/5-ask.png)

[![Result on a 375 px phone screen](docs/screenshots/7-result-mobile.png)](docs/screenshots/7-result-mobile.png)

[![The same question cloud with reduced transparency and motion: solid, static](docs/screenshots/9-fallback.png)](docs/screenshots/9-fallback.png)

In order: the lobby, the "Try an example" pop-out, a question cloud with the cat's reaction (the answer here is a RM850 food bill), the result for the "Stretched grad" example (score 59 = 58.8, High; the other two examples score 6.0 Low and 84.9 Critical), the "See what's driving it" pop-out, the what-if sliders (income RM 3,800, rent RM 700, transport RM 300 take the same example from 58.8 to 39.9, shown as 59 and 40), the Ask card, the result on a 375 px phone, and the solid fallback you get when the device asks for reduced transparency and motion. Click an image for the full file.

The screenshots come from the real app running locally, in the full Liquid Glass look (a browser with no reduced-transparency or reduced-motion setting), except the last one. They were taken with **no** `ANTHROPIC_API_KEY`, so the explanation text is the built-in template. The Ask screenshot was taken with a placeholder key so the Ask card is visible (it is hidden when no key is set); nothing was sent to Claude and no real key was used. The cat pictures were supplied by the owner and their licence is not verified (see Credits).

## The problem and who it is for

Fresh graduates in Malaysia start work with PTPTN repayments, credit cards or buy-now-pay-later, thin savings, and little idea whether their numbers are normal or dangerous. EPF, tax reliefs and medical cover are easy to ignore in the first one or two years of work.

Grad Money Check is for **Malaysian fresh graduates in their first 1 to 2 years of work**. They answer about 22 short questions, one at a time (about you, income, expenses, debts, savings, tax and EPF, protection, goals; each extra debt adds a few more), and get:

- one **danger score from 0 to 100** (higher is worse) with a band,
- a **score for each area**, so they see where it comes from,
- the **problems, worst first**, in plain language,
- a **ranked plan**, each action showing how many points it would take off the score,
- a **what-if** view and an **Ask** box. The app is **English only**.

## How it works

The score is plain, deterministic code. The same answers always give the same score. There is no AI in the scoring.

### Income calculator and guided expenses

- **Income:** the user can enter their gross monthly salary. `POST /api/payroll` (`app/payroll.py`, rates in `data/payroll.json`) works out EPF, SOCSO, EIS and the monthly tax deduction (PCB) and returns take-home pay, which feeds the score. They can also type their take-home pay directly. Each rate carries its official source and a `verified` flag. It assumes a Malaysian resident under 60, single, no TP1 claims, a flat salary and no bonus, so a real payslip can differ a little. The tax year follows today's date (2026, then 2027 from 1 January 2027).
- **Monthly expenses:** food, transport, phone and internet, and subscriptions can be worked out from simple questions (for example Grab rides per week and the usual fare). Everything is the user's own numbers; the app only converts weeks to months. Every area can also be typed as a total.
- **Not verified from an official page:** the exact KWSP wage-band steps up to RM5,000 (the exact 11% is used, off by up to about RM2), and the EIS rounding (assumed to follow the SOCSO table).

### Scoring model

Each area gets a danger sub-score from 0 (safe) to 100 (danger). The total is the weighted average:

| Sub-score | Weight | What it measures |
|---|---|---|
| Cash flow | 25 | Monthly spending (expenses plus debt payments) as a share of take-home income |
| Debt | 25 | Debt payments as a share of income; +10 if the highest interest rate is 15% or more; +30 if any payment was missed; +30 if any payment is below that debt's monthly interest, so the balance grows (capped at 100) |
| Emergency fund | 20 | Months of spending covered by liquid savings |
| Savings rate | 10 | Monthly saving as a share of income |
| Protection | 15 | Medical and accident cover (both 0, medical only 40, accident only 70, neither 100) |
| Tax and EPF | 5 | Not contributing to EPF +50, tax not filed +30, no reliefs claimed +20 |

Where a rule has a `safe` and a `critical` value, danger is 0 at `safe`, 100 at `critical`, and linear in between.

**Income base:** every ratio uses **take-home (net) pay plus side income**, not gross pay, because that is the money a graduate can actually spend. This matches PIDM's DSR definition (monthly debt commitments over net income after EPF, SOCSO and PCB tax). The debt ratio is debt payments / net income; the cash-flow ratio is (expenses + debt payments) / net income; the savings rate is monthly saving / net income.

### Why these weights

The weights (25 / 25 / 20 / 10 / 15 / 5, sum 100) follow five rules. They were revised on 2026-12-18 (protection 10 to 15, tax and EPF 10 to 5).

1. **A faster route to crisis gets a bigger weight.** FICO, the most widely used weighted credit score, gives payment history 35% and amounts owed 30% (65% together; source: myFICO and Experian). So cash flow and debt get 25 each, 50 of 100. The override stays: a missed payment or negative cash flow lifts the total to at least 51.
2. **Buffer capacity is the second line of defence.** The US CFPB lists the "capacity to absorb a financial shock" as a core element of financial well-being, so the emergency fund gets 20. The 6-month threshold comes from PIDM (see the thresholds table below). An older 3 to 6 months target in our early design notes came from a news article quoting AKPK; it is **not** from akpk.org.my, and the app does not use it.
3. **No double counting.** Savings rate and cash flow both come from income minus spending, so the savings rate stays low at 10.
4. **Rare but severe shocks matter.** The Financial Health Network's FinHealth Score includes insurance adequacy, and has no tax-relief indicator. An uninsured fresh graduate can lose all savings in one hospital stay, so protection gets 15.
5. **Optimisation is not survival.** EPF is mostly paid automatically by the employer, and unclaimed tax reliefs lose money but do not cause a crisis, so tax and EPF get 5.

Weights are our reasoned starting point based on FICO, CFPB and FinHealth priorities, not an official standard; adjustable in data/rules.json.

We did not find a specific CFPB or FinHealth figure to quote, so no numbers are attributed to them. The `weights` must sum to 100: `load_rules()` rejects a file that does not. The reasons are also kept next to the numbers in `data/rules.json` (`weights_notes`).

**Bands:** Low 0 to 25, Moderate 26 to 50, High 51 to 75, Critical 76 to 100.

**Overrides:** if spending is above income (negative cash flow) or any debt payment was missed, the total is raised to at least **51** (High), however good the other areas look.

**Ranked plan:** the action engine tries each candidate change on a copy of the profile (trim a spending category by 20%, save RM100 more a month, earn RM300 more, start medical or accident cover, join EPF, file tax, catch up missed payments, claim reliefs), re-runs the score engine, and keeps the ones that lower the score. They are ranked by points saved per unit of effort, and the top 5 are shown. The "points" are computed by the engine, never written by AI. Medical cover, accident cover and joining EPF count as medium effort because they add a monthly cost (premiums and contributions are not modelled). Employment and tax actions are skipped when there is no income.

**When spending is above income** the total is stuck at 51 whatever you change, so every action would show 0 points. In that case the plan keeps the actions that cut the monthly shortfall (spending minus income) and ranks them by RM per month saved per unit of effort. Each row says how many RM a month it takes off the shortfall; the engine's own score change (0) is not hidden or overstated.

### Thresholds and where they come from

All thresholds are in [`data/rules.json`](data/rules.json), each with a source URL, an "as of" date (2026-12-17) and a `verified` flag. **Two of the four are not verified, and the table says so.**

| Rule | Safe | Critical | Source | Verified |
|---|---|---|---|---|
| Cash flow (spending / income) | 70% | 100% | none: [internal rule of thumb](data/rules.json), no official source found | **No** |
| Debt to income (debt payments / income) | 30% | 60% | [PIDM: What is Debt Service Ratio](https://www.pidm.gov.my/finlit/income-creation/what-is-debt-service-ratio) (advisable DSR 30 to 40%, banks generally accept below 60%) | Yes |
| Emergency fund (months of spending) | 6 | 0 | [PIDM: How to start an emergency fund](https://www.pidm.gov.my/finlit/protect-your-finances/how-to-start-an-emergency-fund) (6 months of expenses) | Yes |
| Savings rate (saving / income) | 20% | 0% | listed against the same PIDM page, but that page does not state 20%, so the 20% is our own **rule of thumb** | **No** |

What was **not** reachable or confirmed while building:

- The **BNM, AKPK and KWSP** websites returned HTTP 403 to our fetches, so nothing is cited from them directly.
- The **EPF contribution rates** in `sources/` come from a secondary government page (MIDA, rates effective 1 January 2020), not from KWSP.
- The **AKPK** source is a Ministry of Finance press citation. It has **no eligibility terms** for AKPK's debt programme.
- The "critical" end of each range (for example 100% of income, 0 months) is our modelling choice, not a quoted figure.

The other source notes (LHDN tax reliefs YA 2025, PTPTN repayment) are in [`sources/`](sources/) and are used for the cited explanations. These are paraphrased summaries with the URL and date in each file.

### How AI is used

AI is **optional**. Without a key the app is fully usable. With `ANTHROPIC_API_KEY` set, Claude (default model `claude-sonnet-5-5`, change with `CLAUDE_MODEL`) is used for:

1. **Reasoning over the numeric profile** to write the plain-language summary, the problem explanations and the plan wording, in English.
2. **Tool calling.** For the explanation, Claude can call a `search_sources` tool over the official-source excerpts (a small keyword index over `sources/*.md`). For the **Ask** card it has three read-only tools: `get_score` (the engine's result), `what_if` (re-scores the profile with changes) and `search_sources`. In Ask, the sources it actually searched are returned as citations. In the explanation, citations are fixed per problem type in the code (`CITE_QUERIES` in `app/ai.py`), not chosen by the model.
3. **A number validator.** Every number in the model's text must match, within 0.5, a value the engine produced, a value from the user's own answers, or a value from the rules. In Ask only, numbers from this request's tool results are also allowed. Unknown problem or action codes are rejected too. A failed answer gets **one retry** with the reason; after that the app uses the **template** text.
4. **Template fallback.** No key, an API error or timeout (12 seconds per call with no automatic retry, 60 seconds overall, at most 8 AI calls at once; a request that finds all 8 slots busy gets the template immediately), or invalid output twice: the app returns the built-in template text (English) (the Ask card shows a fixed "I can't answer that right now" message instead, and is hidden when the server has no key). The result screen shows whether the text came from AI or from the template.

**AI never computes the score, the sub-scores, the problems or the point changes.** Those always come from the engine. AI only words them.

**Honest note:** a real Claude API key was not available during development. The live Claude path (`app/ai.py`, `app/ask.py`) was tested **only with fake clients** in the test suite, and has never been run against the real API. Run one live check before relying on it (see Run locally).

## Architecture

```mermaid
flowchart TD
    B["Browser: lobby, one-question clouds, result, what-if, ask. English"] -->|"POST /api/evaluate, /api/whatif, /api/explain, /api/ask"| API["FastAPI: app/main.py"]
    API --> S["Score engine: scoring.py + data/rules.json"]
    API --> A["Action engine: actions.py"]
    API --> W["What-if: changes.py apply_changes"]
    A -->|"apply_changes, then re-score"| W
    W -->|"re-score"| S
    API --> AI["AI layer: ai.py and ask.py"]
    AI -->|"tool: get_score"| S
    AI -->|"tool: what_if"| W
    AI -->|"tool: search_sources"| R["Retrieval: retrieval.py over sources/*.md"]
    AI -->|"optional, needs ANTHROPIC_API_KEY"| C["Claude API"]
    C -->|"draft text"| V{"Number validator"}
    V -->|"valid"| OUT["Result screen: score, problems, plan, what-if, ask"]
    V -->|"invalid twice"| T["Template text: i18n.py"]
    AI -->|"no key or error"| T
    T --> OUT
    S --> OUT
```

Backend: Python and FastAPI. Frontend: plain HTML, CSS and JavaScript in `web/` (no build step), served by the same app.

## Features

- **A calm lobby and one question per cloud.** Press Start and a glass cloud flows slowly out of a circle at the edge of the sky and drifts to the middle. One short question sits inside it, with one big answer control, a round Next arrow and a small Back. About 22 questions, more if you list several debts. The circle is the progress ring. Extra help (the pay calculator, the expense helper) pops out of a pill only when you ask for it, so at most a few things are on screen at a time.
- **A cat on every cloud.** After each answer a small 2D cat pops out of the cloud's upper right corner, takes a pose that fits the answer (cheering, shouting, shocked, eating a cookie, tongue out, asleep if you wait), says a few words in a speech bubble, and now and then a few emoji float up. The poses and lines are fixed rules, not AI. Enter skips the little show.
- 22 questions with validation, a danger score from 0 to 100 with band, a ring gauge, and a bar for each area. Three demo personas (stable, stretched, in crisis) are one tap away in the lobby under "Try an example".
- Problems ranked worst first; each comes with a concrete action in the plan. The result shows the score and the top three problems first; "See what's driving it", "What to do first", "Try what-ifs" and "Ask a question" pop open the rest.
- Ranked plan with the score change of every action, computed by the engine.
- What-if sliders (income, saving, each expense, each debt payment) that re-score instantly. Nothing is saved.
- Ask about your result: follow-up questions answered from your numbers and the official sources, with citations. Needs an API key; without one the card is hidden.
- Liquid Glass look: a white-grey sky, frosted translucent glass and blue accents, light only. The only motion is the cloud flowing in, drifting off and the cat popping out; nothing runs when you are idle or the tab is hidden. See Visual effects below for what happens when your device asks for less transparency or motion.
- Keyboard and screen-reader friendly: Enter and Back work everywhere, Esc closes pop-outs, the progress ring and every question are announced, high-contrast, forced-colors and print are handled, and it works from 320 px wide up.
- English only. There is no Malay or Chinese version.
- Cited sources from PIDM, LHDN, PTPTN, MIDA and the Ministry of Finance.
- Rate limiting on the two AI endpoints.
- Disclaimer on every screen: "Estimate only, not financial or tax advice."

### Visual effects

The glass look needs `backdrop-filter` (all current browsers). It follows your system settings: **reduced transparency** gives a solid, static sky and solid white panels, **reduced motion** replaces every movement with a short fade, and **increased contrast** and **forced colors** drop the sky and use plain high-contrast panels with strong borders. On Windows, turning off *Settings > Personalization > Colors > Transparency effects* or *Accessibility > Visual effects > Animation effects* switches the browser to these solid static fallbacks, so the app can look flatter than in the screenshots (`docs/screenshots/9-fallback.png` shows it). Idle, the page runs no JavaScript and its animations pause while the tab is hidden.

## Credits

- **Cat pictures:** the seven 2D cat images in `web/cats/` were supplied by the project owner, collected from Pinterest. The original artists are unknown and **the licence has not been verified**. Confirm permission or replace them before publishing the repository or the demo video (see `web/cats/SOURCE.md`). The cats are only displayed, never redrawn or altered beyond cropping, a transparent background and one removed speech bubble.
- Everything else, including the cloud shapes, glass styling and the speech lines, was written for this project.

## Privacy

- **Nothing is stored.** No accounts, no database. Answers are processed in memory for the request and discarded.
- Request bodies and field values are never logged by the app. It adds no request logging. The only thing it logs is a WARNING with the exception **class name** (for example `APITimeoutError`) when an AI call fails, never a message, prompt, body, key or IP.
- **Disclosure:** when `ANTHROPIC_API_KEY` is set, the **numeric profile facts** (income, expenses, debts, savings, yes/no flags, living situation, number of dependants, months since graduation) and, for the Ask card, **the user's question**, are sent to the Anthropic API to generate the explanation or answer. **Free-text fields** (city, goals, relief names) are never sent. The UI asks users not to type personal details in the question box.
- With no key set, nothing leaves the server.

## Limitations and honest notes

- It gives **estimates only**, not financial, tax or investment advice, and does not replace a licensed adviser.
- Two thresholds (cash flow ratio, savings rate) are **unverified rules of thumb**, and several official sites could not be read (see above).
- **What-if assumption:** when you change income, the monthly saving is scaled by the same proportion so your savings *rate* stays the same, unless you move the saving slider yourself. This is a modelling choice.
- **Rate limit:** the AI endpoints allow 20 requests per minute per client IP (`429` with `Retry-After: 60`), kept in memory per process. Behind a reverse proxy the app sees the proxy's address, so all users share one budget unless you set `TRUST_PROXY=1`, which keys on the first hop of `X-Forwarded-For` (up to 45 characters; falls back to the socket address if the header is missing). Set it **only** when a proxy you control sets that header itself, otherwise anyone can pick their own key. Several workers each keep their own count; a real deployment should use a shared store.
- **Goals and dependants are collected but do not change the score or the plan.** The number of dependants is passed to the AI as a fact for wording only; goals, city and relief names never reach the AI.
- `/docs` and `/openapi.json` (the FastAPI API docs) are public by design.
- The **request body size limit** is left to the hosting proxy; the app only caps field values and list lengths.
- Sources are **YA2025 tax reliefs** and **2020 EPF rates**; check the official pages for the current year.
- The **number validator is strict.** A correct AI answer that rounds or restates a number differently is rejected, and the app falls back to the template. That is deliberate: we prefer a plain correct text to a fluent wrong one.
- The live Claude path has not been exercised with a real key (see "How AI is used").
- The app is **English only**: the interface, the template text and the AI answers are all in English. The `lang` field of `/api/explain` and `/api/ask` is optional and accepts only `"en"` (anything else is a 422).
- Sources are paraphrased and dated 2026-12-17. Rates, reliefs and rules change; check the linked official page.

## Run locally

Python 3.13.

```bash
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --no-access-log
```

`--no-access-log` keeps client IPs out of the server log. Open <http://127.0.0.1:8000>. Health check: `GET /api/health` returns `{"status":"ok","ai_enabled":false}` (`ai_enabled` is true when an API key is set; the key itself is never returned).

Environment variables (both optional):

| Variable | Default | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | unset | Turns on the Claude explanation and Ask answers. Without it the app uses templates. |
| `CLAUDE_MODEL` | `claude-sonnet-5-5` | Model used for both AI features. |
| `TRUST_PROXY` | unset | Set to `1` behind a reverse proxy that sets `X-Forwarded-For` itself, so the rate limit keys on the real client instead of the proxy address. Leave unset otherwise. |

To check the live AI path once, set the key, open a demo persona, and confirm the result shows the explanation as AI-written, then ask a question.

## Run tests

```bash
pytest -q
```

The suite covers the score engine (golden profiles, determinism), the action engine, what-if changes, retrieval, the AI layer and Ask (with fake clients), the rate limiter and the API.

`STRICT_RULES=1 pytest -q` (PowerShell: `$env:STRICT_RULES=1; pytest -q`) additionally requires **every** threshold in `data/rules.json` to be `verified: true`. It **fails today** by design, until the two unverified thresholds have an official source.

## Deploy

A [`Dockerfile`](Dockerfile) is included (Python 3.13 slim, runs as a non-root user). It listens on `$PORT` (default 8000).

```bash
docker build -t grad-money-check .
docker run -p 8000:8000 -e ANTHROPIC_API_KEY=... grad-money-check
```

On a host such as Render, create a Docker web service from this repo, set `ANTHROPIC_API_KEY` as a **secret** environment variable (optional), and let the host provide `PORT`. Behind the host's proxy, also set `TRUST_PROXY=1` (see Limitations). The container starts uvicorn with `--no-access-log`, so client IPs are not written to the log.

## What was built during the hackathon

Everything in this repository was built from scratch during the hackathon week: the score engine and its tests, the action engine, the what-if logic, the source retrieval, the AI layer and number validator, the Ask feature, the rate limiter, the web UI, the demo personas, the Dockerfile and these docs. No part of it is prior work.

---

*Estimate only, not financial or tax advice.*

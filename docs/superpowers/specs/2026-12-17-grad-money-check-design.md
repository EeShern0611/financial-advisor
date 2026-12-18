# Grad Money Check — Design (working title)

Hackathon: ForgeHacks, **Open Innovation** track. Build window: ~1 week. Country: **Malaysia**. Target users: fresh graduates in their first 1–2 years of work.

## Intent
Fresh grads rarely know how risky their finances really are. Grad Money Check is a multi-section form. The grad fills in each section, the app calculates their position, and then shows: **a financial danger score, what the problems are, and how to improve** — with a live "what if I change X" view so they can watch the score drop as they fix things.

**Why it can win:** a universal, local problem (Malaysian grads, PTPTN, EPF, tax); an explainable score people grasp at a glance; AI that does real work (reasoning over the whole profile, personalised plan, cited explanations) while the numbers stay deterministic and testable.

## Goals
- Guided form with sections: (1) About you (city, graduation date, living situation, dependants), (2) Income, (3) Monthly expenses, (4) Debts (PTPTN, credit card, BNPL, personal/car loan: balance, monthly payment, rate, any missed payments), (5) Savings and emergency fund, (6) Tax and EPF, (7) Insurance and protection, (8) Goals (optional). More sections can be added; each section is a self-contained module (fields, sub-score, advice rules).
- Result screen: overall danger score 0–100 (higher = more danger) with band (Low 0–25, Moderate 26–50, High 51–75, Critical 76–100), sub-scores per section, problems ranked worst-first, ranked improvement actions each showing the score change it would bring.
- What-if view: change income, expenses, debt payment, savings and see score and plan update instantly.
- Output language toggle: English, Bahasa Malaysia, 中文 (Malaysian audience; cheap with LLM explanations).
- Every threshold and advice cites a Malaysian source (BNM, AKPK, LHDN, KWSP, PERKESO, PTPTN).
- Public demo link, GitHub repo with README and architecture diagram, 3-minute video.

## Non-goals
- No investment or stock advice. No tax filing. No bank linking. No stored user data (answers are processed in memory; stated plainly in the UI).
- Not a replacement for a licensed adviser; the app says so.

## Anti-goals (failure even if it "works")
- Same answers giving different scores (score must be deterministic).
- Advice or numbers with no source, or AI inventing figures.
- A chatbot that looks like a thin wrapper.
- Frightening users with no path forward: every problem must come with a concrete action.

## Constraints
- 1 week; team size unknown (see open items).
- Judging: impact, technical depth and AI use, innovation, completeness/polish, presentation. Incomplete submissions (no video or code) are ineligible.

## Approaches considered
| | Idea | Verdict |
|---|---|---|
| **A (chosen)** | Rule-based sub-scores from standard ratios, weighted into one score; AI explains and plans from the computed numbers | Consistent, explainable, testable; AI still adds real value |
| B | AI reads the form and outputs the score directly | Inconsistent, hard to defend |
| C | Train a model to predict a score | No data; not feasible in a week |

*Earlier offer-letter-reading idea dropped at Shawn's request.*

## Design

```
Form sections (client)  ->  API (FastAPI)
   -> Score engine (plain code, tested): ratios -> sub-scores -> weighted total
   -> Action engine: library of candidate actions; re-runs the score engine for each
      to get its score change; ranks by impact vs effort
   -> AI layer (Claude): turns numbers + ranked actions into plain-language problems and
      a personalised plan; answers follow-up questions via tools (score engine, what-if)
      grounded in cited official sources; writes in EN / BM / 中文
   -> Result screen + what-if controls
```

### Score engine (starting design; weights/thresholds tunable and sourced)
| Sub-score | Main inputs | Example rule of thumb (verify on Day 1) |
|---|---|---|
| Cash flow | spending vs net income | spend > income = high danger |
| Debt | monthly repayments / income, interest rates, missed payments | high debt-to-income, high-interest cards, any missed payment |
| Emergency fund | liquid savings / monthly spending | 3–6 months target |
| Savings rate | monthly saving / income | roughly 10–20% target |
| Protection | medical/accident cover, dependants | no cover = danger |
| Tax and EPF | contributing to EPF, reliefs unclaimed | missed reliefs, unfiled tax |

Initial weights (tunable): cash flow 25, debt 25, emergency fund 20, savings rate 10, protection 15, tax/EPF 5 (revised 2026-12-18; originally protection 10, tax/EPF 10; reasons in README "Why these weights"). **Override rules:** negative cash flow or missed debt payments force a minimum band of High. All thresholds live in one versioned data file with source URL and "as of" date. Rules of thumb above are not facts until verified against BNM/AKPK/LHDN/KWSP/PTPTN sources.

### Action engine
Candidate actions: trim a spending category, redirect money to emergency fund, pay highest-interest debt first, consolidate or negotiate repayment (AKPK), claim specific tax reliefs, start basic medical cover, increase income. Each is applied to a copy of the profile, the score engine is re-run, and the delta is shown. AI never invents the delta.

### AI use (what makes it more than a wrapper)
1. Reasoning over the whole profile: spots combinations (e.g. low emergency fund + credit card debt) and prioritises.
2. Tool-calling: the model calls the score and what-if engines; numbers always come from code.
3. Retrieval over official Malaysian pages with citations.
4. Personalised plan and multi-language output.
5. Guardrail: output validated so every figure shown matches the engine; otherwise it is regenerated.

### Stack (my call)
Python + FastAPI, single-page HTML/JS frontend, Claude API, free-tier hosting for the demo link.

## Testing
Golden test cases for the score engine (known profiles -> expected score and band), unit tests per rule, a check that identical input gives identical score, 5+ synthetic personas for the demo (never real people's data).

## Week plan
| Days | Work |
|---|---|
| 1 | Verify Malaysian thresholds/sources; define data file; form section schemas |
| 2–3 | Score engine + tests; action engine |
| 3–4 | Form UI, result screen, what-if view |
| 5 | AI layer: explanations, plan, retrieval with citations, language toggle |
| 6 | Polish, deploy, README, architecture diagram, personas |
| 7 | 3-minute video, submission text, buffer |

## Demo video outline (3 min)
Problem (grad unsure if they are OK) -> fill the form quickly (persona) -> danger score reveals -> top problems -> improvement plan with score deltas -> what-if slider drops the score -> language switch -> impact and who it helps.

## Left to the builder
Visual design and layout, exact weights after source review, copywriting tone, retrieval method, hosting, handling edge cases (self-employed/freelance, no income yet, supporting family).

## Open items for Shawn
1. Team size and who codes what.
2. Claude API key/budget for the demo.
3. Any extra sections beyond the eight listed.

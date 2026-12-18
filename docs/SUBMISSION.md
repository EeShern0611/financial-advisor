# Submission drafts (for the owner to paste into the hackathon form)

Everything below describes only what the code does today. Edit the wording freely, but do not add claims the app cannot back up.

## Project title

Grad Money Check

## Track

Open Innovation

## Short description (2 to 3 sentences)

Grad Money Check tells a Malaysian fresh graduate how close their money is to trouble. They fill in a short form and get a 0 to 100 danger score, the problems behind it, and a ranked plan showing how many points each fix would save, in English, Bahasa Malaysia or 中文. The score is plain, tested code; AI only explains the numbers and answers follow-up questions, and any figure it writes must match one from the engine, the user's own answers or the rules (and, in Ask, the tool results), or the app falls back to template text.

## Written description

### 1. Problem statement and target users

Fresh graduates in Malaysia start work with PTPTN repayments, credit cards or buy-now-pay-later, thin savings and little sense of whether their numbers are normal or dangerous. Things like EPF, tax reliefs and medical cover are easy to ignore in the first one or two years of work, and most money tools assume you already know what to ask.

Our target users are **Malaysian fresh graduates in their first 1 to 2 years of work**. They are not finance experts, so the app shows one score they can read at a glance, where it comes from, and the next step to take, rather than a pile of ratios.

### 2. Technical approach and how AI is used

The score is deterministic Python (FastAPI). Plain ratios (cash flow, debt payments to income, emergency fund in months, savings rate, cover, EPF and tax) become six sub-scores, weighted 25/25/20/10/10/10 into one 0 to 100 score. Bands are Low, Moderate, High and Critical, and negative cash flow or a missed payment forces at least High. Every threshold lives in one data file with a source URL, a date and a `verified` flag. Two thresholds are unverified rules of thumb and the README says so. An action engine tries each candidate fix on a copy of the profile, re-runs the score engine and ranks fixes by points saved per unit of effort. The same code powers the what-if sliders.

AI is optional and never computes numbers. When an Anthropic API key is set, Claude:

- reasons over the numeric profile to write the plain-language summary, the problem explanations and the plan wording in English, Bahasa Malaysia and Chinese;
- uses tools: a search over cited official Malaysian sources (PIDM, LHDN, PTPTN, MIDA, Ministry of Finance), and, for the Ask feature, the score engine and the what-if engine;
- is checked by a number validator: every figure in its text must match a value the engine, the user's answers, the rules or the tool results produced, and unknown codes are rejected. It gets one retry, then the app falls back to built-in template text.

Honest note: a real Claude API key was not available during development, so the live Claude path was tested only with fake clients. The template path is what we demoed.

### 3. How it creates real-world impact

A grad who sees "Critical, 85" with the three biggest causes and a first action (for example catching up on a missed payment, which is worth 7.5 points in our demo persona) knows what to do this week rather than feeling vaguely worried. The what-if sliders let them see that cutting a subscription or raising their saving rate moves the score, which makes the plan feel doable. Because the explanations are in Bahasa Malaysia and Chinese as well as English, it reaches more Malaysian graduates. Nothing is stored and there are no accounts, so there is little reason not to try it. It also points people to official sources, such as PIDM for emergency funds and DSR, instead of replacing them. It is an estimate, not financial or tax advice, and says so on every screen.

### 4. What was built during the hackathon

Everything in the repository was built from scratch during the hackathon week: the score engine and golden tests, the action engine, the what-if logic, source retrieval, the AI layer with its number validator and template fallback, the Ask feature, the rate limiter, the web app in three languages with demo personas, the Dockerfile, and the documentation. No prior work is included.

## 3-minute demo video: shot list

Use the "Grad in crisis" demo persona for the main run. The 3 minutes total 180 seconds.

| Time | What is on screen | What to say (gist) |
|---|---|---|
| 0:00 to 0:20 | Title card, then a plain screen or the empty form | "You just graduated. PTPTN, a credit card, rent. Are you actually OK? Most of us don't know." Name the app and who it is for. |
| 0:20 to 0:40 | The form, step 1 of 8; click the **Grad in crisis** persona chip | "Eight short sections, or try a demo persona. No accounts, nothing stored." Show the privacy line. |
| 0:40 to 1:00 | Result screen loads: the dial fills to 85, band "Critical danger", the six sub-score bars | "A danger score from 0 to 100, higher is worse. Plain code, not AI, so the same answers always give the same score." |
| 1:00 to 1:25 | Scroll to **What is hurting your score**: cash flow, emergency fund, debt (missed payments) | "It says what is wrong in plain words, worst first, with the source for the numbers (PIDM)." |
| 1:25 to 1:55 | The **plan** list with the "-6 points", "-5 points", "-7.5 points" badges | "Every problem comes with an action, and the points each one would save are computed by the engine, not guessed by AI." |
| 1:55 to 2:15 | **What if...?** card; drag take-home pay up, cut subscriptions and the other spending, raise saving; show the what-if score dropping from 85 to the mid 60s | "Move a slider and watch the score fall. Nothing is saved." Mention the savings-rate scaling note. |
| 2:15 to 2:30 | Click **中文** (and briefly BM) | "Same result in Chinese and Bahasa Malaysia, for Malaysian grads." |
| 2:30 to 2:45 | **Ask about your result**: type "What if I cut my food spending?" and submit | Say how it works: Claude uses the score and what-if tools and cited sources, and a number checker rejects any invented figure. The Ask card is hidden when no API key is set, so record this part with `ANTHROPIC_API_KEY` set (or cut this beat and extend the what-if beat). |
| 2:45 to 3:00 | Back to the dial, then the closing card with the repo and live URL | "Built this week. It will not fix your finances, but it tells you where to start. Estimate only, not financial advice." |

Tips: record at 1280 wide, keep the browser zoomed so text is readable, and do a dry run first so the what-if drag and the language switch fit the timing.

## Before you submit: checklist for the owner

- [ ] **Deploy** the app (Render or similar, from the `Dockerfile`) and open the live URL. `GET /api/health` must return `{"status":"ok"}`. Run the full demo on it.
- [ ] **Docker was not built here** (no Docker on the dev machine). Run `docker build` once before relying on it.
- [ ] Set `ANTHROPIC_API_KEY` as a **secret** on the host, then run **one live check**: open a persona, confirm the explanation says it was AI-written (not the template line), and ask a question. The live Claude path has never run against the real API. If it falls back to the template, the validator may be rejecting the output; that is safe but worth knowing before you record.
- [ ] Remember the rate limit: 20 AI requests per minute per IP, and behind a host proxy all visitors share that budget. Avoid several judges and your own recording hitting it at once.
- [ ] Replace the `Live demo: _add URL after deploy_` line near the top of the README with the live URL.
- [ ] **Repository:** push to a **public** GitHub repo, or share it privately with `team@forgehacks.dev`. These are your decisions; nothing has been pushed.
- [ ] Decide on a **LICENSE** and add the file (none is included).
- [ ] **Record** the 3-minute video from the shot list and upload it to YouTube or Vimeo; check the link works while logged out.
- [ ] **Verify the README renders** on GitHub: the Mermaid diagram, the screenshot links in `docs/screenshots/`, and the tables.
- [ ] Get a **native-speaker review** of the Malay and Chinese wording.
- [ ] **Verify the thresholds:** find an official source for the cash flow ratio and the 20% savings rate, update `data/rules.json`, set `verified` to true, and run `STRICT_RULES=1 pytest -q` (it fails until then). Try again for the BNM, AKPK and KWSP pages that returned 403, and replace the secondary MIDA source for EPF rates if you can.
- [ ] Re-read this file and the README once more so every claim is still true, then **submit** with the Open Innovation track selected.

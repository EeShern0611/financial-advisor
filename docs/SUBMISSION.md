# Submission drafts (for the owner to paste into the hackathon form)

Everything below describes only what the code does today. Edit the wording freely, but do not add claims the app cannot back up.

## Project title

Grad Money Check

## Track

Open Innovation

## Short description (2 to 3 sentences)

Grad Money Check tells a Malaysian fresh graduate how close their money is to trouble. They answer a few short questions, one cloud at a time, and get a 0 to 100 danger score, the problems behind it, and a ranked plan showing how many points each fix would save. The score is plain, tested code; AI only explains the numbers and answers follow-up questions, and any figure it writes must match one from the engine, the user's own answers or the rules (and, in Ask, the tool results), or the app falls back to template text.

## Written description

### 1. Problem statement and target users

Fresh graduates in Malaysia start work with PTPTN repayments, credit cards or buy-now-pay-later, thin savings and little sense of whether their numbers are normal or dangerous. Things like EPF, tax reliefs and medical cover are easy to ignore in the first one or two years of work, and most money tools assume you already know what to ask.

Our target users are **Malaysian fresh graduates in their first 1 to 2 years of work**. They are not finance experts, so the app shows one score they can read at a glance, where it comes from, and the next step to take, rather than a pile of ratios.

### 2. Technical approach and how AI is used

The score is deterministic Python (FastAPI). Plain ratios (cash flow, debt payments to income, emergency fund in months, savings rate, cover, EPF and tax) become six sub-scores, weighted 25/25/20/10/15/5 into one 0 to 100 score. Bands are Low, Moderate, High and Critical, and negative cash flow or a missed payment forces at least High. Every threshold lives in one data file with a source URL, a date and a `verified` flag. Two thresholds are unverified rules of thumb and the README says so. An action engine tries each candidate fix on a copy of the profile, re-runs the score engine and ranks fixes by points saved per unit of effort. The same code powers the what-if sliders.

AI is optional and never computes numbers. When an Anthropic API key is set, Claude:

- reasons over the numeric profile to write the plain-language summary, the problem explanations and the plan wording in English;
- uses tools: a search over cited official Malaysian sources (PIDM, LHDN, PTPTN, MIDA, Ministry of Finance), and, for the Ask feature, the score engine and the what-if engine;
- is checked by a number validator: every figure in its text must match a value the engine, the user's answers, the rules or the tool results produced, and unknown codes are rejected. It gets one retry, then the app falls back to built-in template text.

Honest note: a real Claude API key was not available during development, so the live Claude path was tested only with fake clients. The template path is what we demoed.

### 3. How it creates real-world impact

A grad who sees "Critical, 85" with the three biggest causes and a first action (for example starting basic medical cover, worth 9 points in our demo persona, or catching up on a missed payment, worth 7.5) knows what to do this week rather than feeling vaguely worried. The what-if sliders let them see that cutting a subscription or raising their saving rate moves the score, which makes the plan feel doable. Nothing is stored and there are no accounts, so there is little reason not to try it. It also points people to official sources, such as PIDM for emergency funds and DSR, instead of replacing them. It is an estimate, not financial or tax advice, and says so on every screen.

### 4. What was built during the hackathon

Everything in the repository was built from scratch during the hackathon week: the score engine and golden tests, the action engine, the what-if logic, source retrieval, the AI layer with its number validator and template fallback, the Ask feature, the rate limiter, the web app with demo personas, the Dockerfile, and the documentation. No prior work is included.

## 3-minute demo video: shot list

Use the lobby, a few real questions, then the "Grad in crisis" demo persona for the result. The 3 minutes total 180 seconds.

| Time | What is on screen | What to say (gist) |
|---|---|---|
| 0:00 to 0:15 | Title card, then the **lobby**: glass card, the cat peeking over it | "You just graduated. PTPTN, a credit card, rent. Are you actually OK? Most of us don't know." Name the app and who it is for. |
| 0:15 to 0:30 | Click **How it works** (it pops out), close it, then press **Start** | "Short questions, one at a time. No accounts, nothing stored." Show the privacy line. |
| 0:30 to 1:05 | A cloud flows out of the circle with the first question; type an answer and press Enter; the **cat pops out** with a line (and emoji if you are lucky); the next cloud flows in. Do three or four questions: city, living situation, then the salary question with its take-home pop-out | "One question per cloud. The cat reacts to what you type. If you only know your salary before deductions, the app works out your take-home." Keep Enter-only, it is fast. |
| 1:05 to 1:15 | Back to the lobby (reload), **Try an example**, pick **Grad in crisis** | "To save time, here is a demo person." |
| 1:15 to 1:40 | Result: the ring fills to 85, band "Critical danger", the puddle cat, the top three problems | "A danger score from 0 to 100, higher is worse. Plain code, not AI, so the same answers always give the same score. It says what is wrong in plain words, worst first." |
| 1:40 to 2:00 | Click **See what's driving it** (six sub-scores, with the PIDM source) then **What to do first** (points badges such as "-9 points") | "Every problem comes with an action, and the points each one would save are computed by the engine, not guessed by AI." |
| 2:00 to 2:30 | **Try what-ifs**; drag take-home pay up, cut spending, raise saving; the capsule shows the score dropping from 85 to the mid 60s | "Move a slider and watch the score fall. Nothing is saved." Mention the savings-rate scaling note. |
| 2:30 to 2:50 | **Ask a question**: type "What if I cut my food spending?" and submit | Say how it works: Claude uses the score and what-if tools and cited sources, and a number checker rejects any invented figure. The Ask pill is hidden when no API key is set, so record this part with `ANTHROPIC_API_KEY` set (or cut this beat and extend the what-if beat). |
| 2:50 to 3:00 | Back to the score card, then the closing card with the repo and live URL | "Built this week. It will not fix your finances, but it tells you where to start. Estimate only, not financial advice." |

Tips: record at 1280 wide, keep the browser zoomed so text is readable, and do a dry run first so the cloud animations, the what-if drag and the Ask answer fit the timing. If your PC has Windows *Transparency effects* or *Animation effects* turned off the app shows its solid, static fallback; turn both on (Settings > Personalization > Colors, and Accessibility > Visual effects) before recording to get the glass and the cloud motion.

## Before you submit: checklist for the owner

- [ ] **Cat pictures: confirm permission or replace them.** The seven 2D cats in `web/cats/` were supplied by the project owner from Pinterest; the original artists are unknown and the licence is not verified (`web/cats/SOURCE.md`). Do not publish the repository or the demo video until you have permission from the artists or have swapped in images you own or that are licensed for this use.
- [ ] **Deploy** the app (Render or similar, from the `Dockerfile`) and open the live URL. `GET /api/health` must return `{"status":"ok"}`. Run the full demo on it.
- [ ] **Docker was not built here** (no Docker on the dev machine). Run `docker build` once before relying on it.
- [ ] Set `ANTHROPIC_API_KEY` as a **secret** on the host, then run **one live check**: open a persona, confirm the explanation says it was AI-written (not the template line), and ask a question. The live Claude path has never run against the real API. If it falls back to the template, the validator may be rejecting the output; that is safe but worth knowing before you record.
- [ ] Remember the rate limit: 20 AI requests per minute per IP, and behind a host proxy all visitors share that budget. Avoid several judges and your own recording hitting it at once.
- [ ] Replace the `Live demo: _add URL after deploy_` line near the top of the README with the live URL.
- [ ] **Repository:** push to a **public** GitHub repo, or share it privately with `team@forgehacks.dev`. These are your decisions; nothing has been pushed.
- [ ] Decide on a **LICENSE** and add the file (none is included).
- [ ] **Record** the 3-minute video from the shot list and upload it to YouTube or Vimeo; check the link works while logged out.
- [ ] **Verify the README renders** on GitHub: the Mermaid diagram, the screenshot links in `docs/screenshots/` (9 files, each under 400 KB), and the tables.
- [ ] **Verify the thresholds:** find an official source for the cash flow ratio and the 20% savings rate, update `data/rules.json`, set `verified` to true, and run `STRICT_RULES=1 pytest -q` (it fails until then). Try again for the BNM, AKPK and KWSP pages that returned 403, and replace the secondary MIDA source for EPF rates if you can.
- [ ] Re-read this file and the README once more so every claim is still true, then **submit** with the Open Innovation track selected.

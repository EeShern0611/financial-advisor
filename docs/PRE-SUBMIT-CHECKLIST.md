# Pre-submit checklist (ForgeHacks)

## A. Claude can check these automatically
- [ ] `pytest -q -W error` passes (376 passed, 1 skipped) and `node --check web/*.js` is clean
- [ ] No secrets in the repo or its git history (search for `sk-`, `ANTHROPIC_API_KEY=`, `.env`, tokens)
- [ ] `.gitignore` covers `.venv`, `.env`, `.superpowers`, `.worktrees`, scratch files
- [ ] A fresh clone follows the README steps and the app starts and shows a score
- [ ] Docker image builds and `/api/health` answers (not yet verified)
- [ ] Every asset in `web/` has a licence or an "original work" note (click sound, cat art)
- [ ] App works with NO API key (saved-answer chat shows on the result page)

## B. Only you can do these
- [ ] Commit author e-mail: public commits show it. Switch to your GitHub no-reply address first, or accept that it is public
- [ ] Merge `build` into `main`, push to a **public** GitHub repo
- [ ] Add a `LICENSE` file
- [ ] Confirm the click sound licence (file `denielcz ... 463065`, believed to be Pixabay)
- [ ] Retake `docs/screenshots` (they show the old design) and update the README visuals
- [ ] README: what it is, how to run, no-key mode, AI role (explains engine numbers, never changes the score), disclaimer, credits
- [ ] Windows "Animation effects" and "Transparency effects" ON before recording
- [ ] Record the demo video, 3 minutes or less, public link: form, score, problems, actions, what-if sliders, ask chat
- [ ] Written description pasted from `docs/SUBMISSION.md`, track = Open Innovation
- [ ] Open the repo and video links in a logged-out browser; both must load
- [ ] Submit before the deadline (check the exact time and time zone on the ForgeHacks page)

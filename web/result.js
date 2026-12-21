'use strict';
// ---------- result ----------
// Result-screen text kept next to the code that uses it (core.js holds the shared strings).
Object.assign(STRINGS, {
  'r.edit': 'Edit answers', 'r.driversTitle': "What's driving your score", 'r.planTitle': 'What to do first',
  'r.planSub': 'Best value first. Open a step to see what it changes.', 'r.wiTitle': 'Try it yourself',
  'r.showMore': 'Show {n} more', 'r.showLess': 'Show fewer', 'r.calm': 'No danger found in: {list}.',
  'r.moreSliders': 'More to adjust', 'r.startOver': 'Start over', 'r.from': 'Your score would go from {a} to {b}.',
  'r.catLow': 'Looking steady. Keep it up!', 'r.catMod': 'A few things need care.',
  'r.catHigh': "Under pressure. Let's fix it.", 'r.catCrit': 'Serious, but fixable. Start small.',
  'r.catBetter': 'That cuts {n} points of danger.', 'r.catWorse': 'That adds {n} points of danger.'
});

// the drawn cat that sits on the score card (cat.js): cheer = Low, cookie = Moderate, angry = High, puddle = Critical
const CAT_LINE = { Low: 'r.catLow', Moderate: 'r.catMod', High: 'r.catHigh', Critical: 'r.catCrit' };
const motionOK = () => matchMedia('(prefers-reduced-motion: no-preference)').matches;

function setResultCat(band, line, fresh) {
  const box = $('r-cat-img'), look = CatArt.forBand(band), changed = box.dataset.pose !== look;
  const bonk = fresh && (band === 'High' || band === 'Critical'); // a bad new result: the bat bonks the cat, once
  box.hidden = false;
  mountCat(box, look);
  $('r-say').textContent = line;
  fitResultCat();
  if (changed && motionOK()) box.animate([{ transform: 'translateY(22px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  if (bonk) CatArt.bonk(box, look);
}
const fitResultCat = () => { if (!$('result-view').hidden) CatArt.fitOnEdge($('r-cat-img'), $('dial-card')); }; // feet on the hero's top edge
addEventListener('resize', fitResultCat);

function renderResult(fresh = false) {
  $('dial-card').classList.remove('loading');
  if (fresh) { $('more-wrap').open = false; openActs.clear(); }
  $('wi-reset').hidden = !Object.keys(wi).length;
  const sc = current.score;
  const glyph = (BANDS[sc.band] || BANDS.Moderate)[2];
  $('result-view').dataset.band = sc.band;
  const C = 2 * Math.PI * 84;
  const arc = $('arc');
  arc.style.strokeDasharray = C + 'px';
  if (fresh) { // a new result: the ring starts empty and fills
    arc.style.transition = 'none'; arc.style.strokeDashoffset = C + 'px'; void arc.getBoundingClientRect(); arc.style.transition = '';
    if (motionOK()) $('score').animate([{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }
  arc.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(100, sc.total)) / 100) + 'px';
  $('score').textContent = String(Math.round(sc.total));
  const bandLabel = t('band.' + sc.band);
  $('band').replaceChildren(bandIcon(glyph), bandLabel);
  $('band-mean').textContent = t('bandMean.' + sc.band);
  const scoreText = t('scoreOf', { n: Math.round(sc.total), b: bandLabel });
  $('score-live').textContent = scoreText;
  const dial = $('dial'); // the ring is one meter: name, value and band as text, never colour alone
  dial.setAttribute('aria-label', scoreText); dial.setAttribute('aria-valuetext', scoreText);
  dial.setAttribute('aria-valuenow', String(Math.round(sc.total * 10) / 10));
  const delta = $('delta');
  delta.hidden = current === base;
  if (current !== base) delta.textContent = t('was', { n: Math.round(base.score.total) });

  // the cat sums up the result, or the what-if change
  let line = t(CAT_LINE[sc.band] || 'r.catMod');
  if (current !== base) {
    const d = Math.round((base.score.total - sc.total) * 10) / 10;
    if (d > 0) line = t('r.catBetter', { n: d });
    else if (d < 0) line = t('r.catWorse', { n: -d });
  }
  setResultCat(sc.band, line, fresh);

  const ex = current === base ? explain : null; // the explain text describes the real answers, not a what-if
  // drivers: ranked problems, each with its area score as a number, a band word and a bar (never colour alone);
  // areas with some danger but no problem entry follow, areas at 0 are named in one calm line, so all six stay visible
  const row = (code, text) => {
    const v = Math.round(sc.subscores[code] ?? 0), b = bandOf(v);
    return h('li', { class: 'drv' },
      h('div', { class: 'drv-head' },
        h('span', { class: 'row-title', text: t('sub.' + code) }),
        h('span', { class: 'sub-val b-' + b }, bandIcon(BANDS[b][2]), h('span', { text: t('bandShort.' + b) }), h('strong', { text: String(v) }))),
      h('div', { class: 'meter b-' + b, 'aria-hidden': 'true' }, h('i', { style: `--v:${v / 100}` })),
      text ? h('p', { class: 'row-text', text }) : null);
  };
  const listed = new Set(sc.problems.map((p) => p.code));
  const rows = [
    ...sc.problems.map((p) => row(p.code, ex?.problems?.find((x) => x.code === p.code)?.text || problemText(p))),
    ...SUBS.filter((k) => !listed.has(k) && Math.round(sc.subscores[k] ?? 0) > 0).map((k) => row(k, null))];
  const calm = SUBS.filter((k) => !listed.has(k) && Math.round(sc.subscores[k] ?? 0) === 0).map((k) => t('sub.' + k));
  // the three biggest show; the rest wait behind one disclosure row
  $('problems').replaceChildren(...(rows.length ? rows.slice(0, 3) : [h('li', { class: 'empty', text: t('noProblems') })]));
  $('problems-more').replaceChildren(...rows.slice(3));
  $('more-wrap').hidden = rows.length <= 3;
  $('more-label').textContent = $('more-wrap').open ? t('r.showLess') : t('r.showMore', { n: rows.length - 3 });
  $('calm').hidden = !calm.length;
  $('calm').textContent = t('r.calm', { list: calm.join(', ') });

  // plan: one row per step with its score change; the detail opens in place (state kept across what-if re-renders)
  const acts = current.actions.map((a) => {
    const ai = ex?.plan?.find((x) => x.code === a.code)?.text;
    const key = 'a.' + a.code + (a.params?.count != null && STRINGS['a.' + a.code + '_n'] ? '_n' : '');
    // the 51 floor can hide every score change: then the action is shown by the RM it takes off the monthly shortfall
    const cut = a.delta <= 0 && a.shortfall_reduction > 0 ? fmt(a.shortfall_reduction) : null;
    const d = h('details', { class: 'act', 'data-code': a.code, open: openActs.has(a.code) },
      h('summary', { class: 'act-head' },
        h('span', { class: 'act-text', text: ai || t(key, a.params) }),
        h('span', { class: 'pts', text: cut ? t('shortfallPill', { n: cut }) : t('points', { n: Math.round(a.delta * 10) / 10 }) }),
        chev()),
      h('div', { class: 'act-meta' },
        cut ? h('p', { text: t('shortfallLine', { n: cut }) }) : null,
        h('p', { text: t('after', { n: Math.round(a.score_after) }) + ' · ' + t('effort', { e: t('effort.' + a.effort) }) })));
    return h('li', null, d);
  });
  // Empty plan: either nothing to fix, or the score is floored (e.g. missed payments) so no single change helps.
  $('actions').replaceChildren(...(acts.length ? acts : [h('li', { class: 'empty', text: t(sc.total <= 25 ? 'noActionsLow' : 'noActionsHigh') })]));

  // when rounding hides a small change, show one decimal so the sliders do not look dead
  const fine = current !== base && sc.total !== base.score.total && Math.round(sc.total) === Math.round(base.score.total);
  const shown = (n) => (fine ? n.toFixed(1) : String(Math.round(n)));
  $('wi-mini').replaceChildren(
    h('strong', { class: 'b-' + sc.band, text: t('miniWi', { n: shown(sc.total), b: t('bandShort.' + sc.band) }) }),
    h('span', { text: t('miniReal', { n: shown(base.score.total) }) }));
}

function problemText(p) {
  let k = 'p.' + p.code;
  const m = p.metrics || {};
  if (p.code === 'protection' && 'has_medical' in m && 'has_accident' in m && (m.has_medical || m.has_accident)) {
    k += m.has_medical ? '.medical_only' : '.accident_only'; // both covered: not a problem; neither: generic text
  }
  // debt listed only for its rate (server rule: max_rate >= 15%, ratio under the 30% safe level, nothing missed)
  if (p.code === 'debt' && m.income > 0 && m.missed_payments === 0 && m.max_rate >= 0.15 && m.ratio <= 0.3) k += '.rate_only';
  const s = t(k, { rate: Math.round((m.max_rate || 0) * 100) + '%' });
  return s === k ? p.code : s;
}

// ---------- disclosure rows (native <details>): no pills, the detail opens in place ----------
const openActs = new Set(); // plan steps the person opened, kept while what-if re-renders the list
function chev() {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 12 12'); s.setAttribute('class', 'chev'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  p.setAttribute('d', 'M2.5 4.5L6 8l3.5-3.5'); s.append(p);
  return s;
}
$('actions').addEventListener('toggle', (e) => {
  const d = e.target, c = d.dataset?.code;
  if (c) (d.open ? openActs.add(c) : openActs.delete(c));
}, true); // toggle does not bubble
$('more-wrap').addEventListener('toggle', () => {
  $('more-label').textContent = $('more-wrap').open ? t('r.showLess') : t('r.showMore', { n: $('problems-more').children.length });
});

$('start-over').addEventListener('click', startOver); // blank answers, back to the lobby

let wiErrKey = null;
function setWiError(key) {
  wiErrKey = key;
  $('wi-error').hidden = !key;
  $('wi-error').textContent = key ? t(key) : '';
}

function renderExplain() {
  const box = $('explain');
  box.hidden = !explain;
  if (!explain) { $('explain-summary').textContent = ''; $('explain-source').textContent = ''; $('explain-cites').replaceChildren(); return; }
  $('explain-summary').textContent = explain.summary || '';
  $('explain-source').textContent = explain.source === 'ai' ? t('ai') : t('tpl');
  const urls = [...new Set([...(explain.problems || []), ...(explain.plan || [])].flatMap((x) => x.citations || []))]
    .filter((u) => /^https?:\/\//i.test(u));
  $('explain-cites').replaceChildren(...urls.map((u) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener', text: u.replace(/^https?:\/\/(www\.)?/, '') }))));
}

async function loadExplain() {
  const seq = ++explainSeq;
  let d = null;
  try { d = await api('/api/explain', { profile }); } catch { /* no explain card: the short texts show */ }
  if (seq !== explainSeq) return; // a newer answer set was requested meanwhile
  explain = d;
  if (current) { renderResult(); renderExplain(); }
}

// ---------- what-if ----------
function wiDefs() {
  const defs = [{ p: 'income.net_monthly', label: t('wi.net'), min: 5000 }];
  EXPENSES.forEach((k) => defs.push({ p: 'expenses.' + k, label: t('f.expenses.' + k), min: 1000 }));
  defs.push({ p: 'savings.monthly_saving', label: t('wi.saving'), min: 1000 });
  profile.debts.forEach((d, i) => defs.push({ p: `debts.${i}.monthly_payment`, label: t('wi.debt', { k: t('o.' + d.kind) }), min: 500 }));
  return defs;
}

// only the two big levers show at first; "More to adjust" pops the rest open
let wiMore = false;
function renderWhatIf() {
  const rows = wiDefs().map((d) => {
    const orig = get(profile, d.p) || 0;
    const val = wi[d.p] ?? orig;
    const max = Math.ceil(Math.max(orig * 2, d.min) / 100) * 100;
    const id = 'wi-' + d.p.replace(/\./g, '-');
    // output is a live region by default; the slider already speaks its aria-valuetext, so keep the readout quiet
    const out = h('output', { for: id, text: fmt(val), 'aria-live': 'off' });
    const input = h('input', { id, type: 'range', min: 0, max, step: 10, value: val, 'data-p': d.p, 'aria-valuetext': fmt(val),
      style: `--f:${val / max}` });
    return [d.p, h('div', { class: 'wi' + (d.p in wi ? ' changed' : '') }, h('div', { class: 'wi-row' }, h('label', { for: id, text: d.label }), out), input)];
  });
  const main = rows.filter(([p]) => p === 'income.net_monthly' || p === 'savings.monthly_saving').map((r) => r[1]);
  const rest = rows.filter(([p]) => p !== 'income.net_monthly' && p !== 'savings.monthly_saving').map((r) => r[1]);
  const restBox = h('div', { class: 'wi-rest', id: 'wi-rest', hidden: !wiMore }, rest);
  const btn = h('button', { type: 'button', class: 'r-disclose wi-more', 'aria-expanded': String(wiMore), 'aria-controls': 'wi-rest' },
    h('span', { text: t('r.moreSliders') }), chev());
  $('wi-list').replaceChildren(...main, btn, restBox);
}

$('wi-list').addEventListener('click', (e) => {
  const b = e.target.closest('.wi-more');
  if (!b) return;
  wiMore = !wiMore;
  b.setAttribute('aria-expanded', String(wiMore));
  $('wi-rest').hidden = !wiMore;
});

$('wi-list').addEventListener('input', (e) => {
  const el = e.target, p = el.dataset.p;
  if (!p) return;
  const v = Number(el.value);
  el.setAttribute('aria-valuetext', fmt(v));
  el.closest('.wi').querySelector('output').textContent = fmt(v);
  el.style.setProperty('--f', v / Number(el.max)); // drives the filled part of the track
  if (v === (get(profile, p) || 0)) delete wi[p]; else wi[p] = v;
  el.closest('.wi').classList.toggle('changed', p in wi);
  clearTimeout(wiTimer);
  $('dial-card').classList.add('loading');
  wiTimer = setTimeout(runWhatIf, 250);
});

async function runWhatIf() {
  const seq = ++wiSeq;
  if (!Object.keys(wi).length) { current = base; setWiError(null); renderResult(); return; }
  try {
    const r = await api('/api/whatif', { profile, changes: wi });
    if (seq !== wiSeq) return; // a newer slider move superseded this one
    current = r;
    setWiError(null);
    renderResult();
  } catch (err) {
    if (seq !== wiSeq) return;
    $('dial-card').classList.remove('loading');
    setWiError(err.status === 422 ? 'errInvalid' : 'errServer');
  }
}

$('wi-reset').addEventListener('click', () => {
  wi = {}; wiSeq++; clearTimeout(wiTimer);
  current = base; setWiError(null); renderResult(); renderWhatIf();
  $('wi-list').querySelector('input').focus(); // the Reset button just hid itself
});

applyStatic();

// ---------- ask about your result ----------
function setAskError(key) {
  askErrKey = key;
  $('ask-error').hidden = !key;
  $('ask-error').textContent = key ? t(key) : '';
}

function clearAnswer() {
  askSeq++; askBusy = false;  // abandon any in-flight ask
  $('ask-btn').disabled = false; $('ask-btn').textContent = t('askBtn'); $('ask-btn').removeAttribute('aria-busy');
  $('ask-answer').removeAttribute('aria-busy');
  $('ask-text').textContent = '';
  $('ask-cites').replaceChildren();
  clearOffline();
}

function resetAsk() {
  clearAnswer();
  $('ask-q').value = '';
  $('ask-count').textContent = '0/500'; $('ask-count').classList.remove('near');
  setAskError(null);
  showStarters();
}

$('ask-q').addEventListener('input', () => {
  const q = $('ask-q').value;
  $('ask-count').textContent = q.length + '/500';
  $('ask-count').classList.toggle('near', q.length >= 450);
  if ((askErrKey === 'askEmpty' || askErrKey === 'askLong') && q.trim() && q.trim().length <= 500) setAskError(null);
  showStarters();
});

// ---------- built-in answers (no AI key, or /api/ask failed): pre-written, filled with this person's numbers ----------
const chip = (q) => h('button', { type: 'button', class: 'ask-chip', 'data-q': q, text: q });
function showStarters() {
  const box = $('ask-sugg'), on = !askAvailable && !!base && !$('ask-q').value;
  box.hidden = !on;
  if (on) box.replaceChildren(h('span', { class: 'ask-try', text: t('askTry') }), ...Answers.suggestions(profile, base).map(chip));
}
function clearOffline() {
  $('ask-status').hidden = true; $('ask-status').firstChild.textContent = '';
  $('ask-note').hidden = true; $('ask-more').replaceChildren();
  $('ask-answer').classList.remove('offline');
}
// a chip fills the box and asks it (ignored while an answer is on its way)
$('ask-card').addEventListener('click', (e) => {
  const b = e.target.closest('.ask-chip');
  if (!b || askBusy) return;
  $('ask-q').value = b.dataset.q;
  $('ask-q').dispatchEvent(new Event('input'));
  $('ask-form').requestSubmit();
});
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function answerOffline(question, seq) {
  const st = $('ask-status');
  for (const k of ['askStep1', 'askStep2']) { // a short "working" state, about 1.8-2.8 s in all
    st.hidden = false; st.firstChild.textContent = t(k);
    await pause(900 + Math.random() * 500);
    if (seq !== askSeq) return;
  }
  st.hidden = true; st.firstChild.textContent = '';
  const a = Answers.reply(question, profile, base, current !== base); // the real answers, never the what-if state
  $('ask-answer').classList.add('offline');
  $('ask-text').textContent = a.text;
  $('ask-cites').replaceChildren(...a.used.map((u) => h('li', { text: u })));
  $('ask-cites').setAttribute('aria-label', t('askUsed'));
  $('ask-more').replaceChildren(...(a.chips || []).map(chip));
  $('ask-note').textContent = t('askOffline'); $('ask-note').hidden = false;
}

$('ask-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (askBusy) return;
  const question = $('ask-q').value.trim();
  setAskError(null);
  if (!question) { setAskError('askEmpty'); $('ask-q').focus(); return; }
  if (question.length > 500) { setAskError('askLong'); $('ask-q').focus(); return; }
  askBusy = true;
  const seq = ++askSeq;
  const btn = $('ask-btn');
  const refocus = document.activeElement === btn || !!document.activeElement?.closest('#ask-more, #ask-sugg');
  btn.disabled = true; btn.textContent = t(askAvailable ? 'askBusy' : 'askWorking'); btn.setAttribute('aria-busy', 'true');
  $('ask-text').textContent = ''; $('ask-cites').replaceChildren(); $('ask-cites').removeAttribute('aria-label'); clearOffline();
  $('ask-answer').setAttribute('aria-busy', 'true');
  try {
    if (!askAvailable) { await answerOffline(question, seq); return; }
    // the real profile, never the what-if state
    const d = await api('/api/ask', { profile, question });
    if (seq !== askSeq) return;
    $('ask-text').textContent = d.text || '';
    const urls = [...new Set(d.citations || [])].filter((u) => /^https?:\/\//i.test(u));
    $('ask-cites').replaceChildren(...urls.map((u) => h('li', null,
      h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u.replace(/^https?:\/\/(www\.)?/, '') }))));
  } catch (err) {
    if (seq !== askSeq) return;
    if (err.status === 404 || err.status === 405) askAvailable = false; // older server without /api/ask: built-in answers from now on
    $('ask-answer').setAttribute('aria-busy', 'true');
    await answerOffline(question, seq); // any failure: a built-in answer, clearly labelled
  } finally {
    if (seq === askSeq) {  // a stale request must not touch the state of a newer one
      askBusy = false;
      btn.disabled = false; btn.textContent = t('askBtn'); btn.removeAttribute('aria-busy');
      $('ask-answer').removeAttribute('aria-busy');
      if (refocus && (document.activeElement === document.body || !document.activeElement)) btn.focus(); // the pressed control was disabled or replaced
    }
  }
});

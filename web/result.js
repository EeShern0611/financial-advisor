'use strict';
// ---------- result ----------
// Result-screen text kept next to the code that uses it (core.js holds the shared strings).
Object.assign(STRINGS, {
  'r.pillDrivers': "See what's driving it", 'r.pillPlan': 'What to do first', 'r.pillWi': 'Try what-ifs', 'r.pillAsk': 'Ask a question',
  'r.more': 'Also on your list', 'r.moreSliders': 'More to adjust', 'r.startOver': 'Start over',
  'r.catLow': 'Looking steady. Keep it up!', 'r.catMod': 'A few things need care.',
  'r.catHigh': "Under pressure. Let's fix it.", 'r.catCrit': 'Serious, but fixable. Start small.',
  'r.catBetter': 'That cuts {n} points of danger.', 'r.catWorse': 'That adds {n} points of danger.'
});

// the cat that sits on the score card: cheer = Low, cookie = Moderate, angry = High, puddle = Critical
const CAT_BY_BAND = { Low: 'cat-cheer', Moderate: 'cat-cookie', High: 'cat-angry', Critical: 'cat-puddle' };
const catFor = (band) => 'cats/' + (CAT_BY_BAND[band] || 'cat-cookie') + '.png';
const CAT_LINE = { Low: 'r.catLow', Moderate: 'r.catMod', High: 'r.catHigh', Critical: 'r.catCrit' };
const motionOK = () => matchMedia('(prefers-reduced-motion: no-preference)').matches;

function setResultCat(band, line) {
  const img = $('r-cat-img'), src = catFor(band);
  if (img.getAttribute('src') !== src) {
    img.hidden = true; // stays hidden until the bitmap loads, so a missing file leaves no broken-image box
    img.onload = () => { img.hidden = false; if (motionOK()) img.animate([{ transform: 'translateY(22px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' }); };
    img.onerror = () => { img.hidden = true; };
    img.src = src;
  }
  $('r-say').textContent = line;
}

function renderResult(fresh = false) {
  $('dial-card').classList.remove('loading');
  $('ask-card').hidden = !askAvailable;
  if (fresh) closeAllPops();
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

  $('subs').replaceChildren(...SUBS.map((k) => {
    const v = Math.round(sc.subscores[k] ?? 0);
    const b = bandOf(v);
    return h('li', { class: 'sub' },
      h('span', { class: 'sub-label', text: t('sub.' + k) }),
      h('span', { class: 'sub-val b-' + b }, bandIcon(BANDS[b][2]), h('strong', { text: String(v) }), h('span', { class: 'sub-band', text: t('bandShort.' + b) })),
      h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `--v:${v / 100}` })));
  }));

  // the cat sums up the result, or the what-if change
  let line = t(CAT_LINE[sc.band] || 'r.catMod');
  if (current !== base) {
    const d = Math.round((base.score.total - sc.total) * 10) / 10;
    if (d > 0) line = t('r.catBetter', { n: d });
    else if (d < 0) line = t('r.catWorse', { n: -d });
  }
  setResultCat(sc.band, line);

  const ex = current === base ? explain : null; // the explain text describes the real answers, not a what-if
  const probs = sc.problems.map((p) => {
    const ai = ex?.problems?.find((x) => x.code === p.code)?.text;
    return h('li', null, h('span', { class: 'row-title', text: t('sub.' + p.code) }), h('span', { class: 'row-text', text: ai || problemText(p) }));
  });
  // only the three biggest show on the score card; the rest wait behind "See what's driving it"
  $('problems').replaceChildren(...(probs.length ? probs.slice(0, 3) : [h('li', { class: 'empty', text: t('noProblems') })]));
  $('problems-more').replaceChildren(...probs.slice(3));
  $('more-wrap').hidden = probs.length <= 3;

  const acts = current.actions.map((a) => {
    const ai = ex?.plan?.find((x) => x.code === a.code)?.text;
    const key = 'a.' + a.code + (a.params?.count != null && STRINGS['a.' + a.code + '_n'] ? '_n' : '');
    // the 51 floor can hide every score change: then the action is shown by the RM it takes off the monthly shortfall
    const cut = a.delta <= 0 && a.shortfall_reduction > 0 ? fmt(a.shortfall_reduction) : null;
    const text = ai || t(key, a.params) + (cut ? t('sentSep') + t('shortfallLine', { n: cut }) : '');
    return h('li', null,
      h('div', { class: 'act-head' }, h('span', { class: 'act-text', text }),
        h('span', { class: 'pts', text: cut ? t('shortfallPill', { n: cut }) : t('points', { n: Math.round(a.delta * 10) / 10 }) })),
      h('div', { class: 'act-meta', text: t('after', { n: Math.round(a.score_after) }) + ' · ' + t('effort', { e: t('effort.' + a.effort) }) }));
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

// ---------- pop-out sections: the detail opens from a pill with a spring pop ----------
const POPS = { 'pill-drivers': 'pop-drivers', 'pill-plan': 'pop-plan', 'pill-wi': 'whatif-card', 'pill-ask': 'ask-card' };
const pillOf = (popId) => $(Object.keys(POPS).find((k) => POPS[k] === popId));

function closePop(popId, instant) {
  const el = $(popId);
  if (!el.classList.contains('open')) return;
  pillOf(popId).setAttribute('aria-expanded', 'false');
  const tok = el._tok = (el._tok || 0) + 1;
  if (instant || !motionOK()) { el.classList.remove('open', 'out'); return; }
  el.classList.add('out'); // short fade-out; the timer (not animationend) guarantees no stuck half-state
  setTimeout(() => { if (el._tok === tok) el.classList.remove('open', 'out'); }, 180);
}
function closeAllPops() { Object.values(POPS).forEach((id) => closePop(id, true)); }
function openPop(popId) {
  Object.values(POPS).forEach((id) => { if (id !== popId) closePop(id, true); });
  const el = $(popId), pill = pillOf(popId);
  el._tok = (el._tok || 0) + 1;
  el.classList.remove('out');
  el.classList.add('open');
  pill.setAttribute('aria-expanded', 'true');
  const pr = pill.getBoundingClientRect(), er = el.getBoundingClientRect();
  el.style.setProperty('--ox', Math.max(0, Math.min(er.width, pr.left + pr.width / 2 - er.left)) + 'px'); // the pop grows from its pill
  const over = er.bottom - innerHeight;
  if (over > 0) scrollBy({ top: Math.min(over + 24, Math.max(0, er.top - 88)), behavior: motionOK() ? 'smooth' : 'auto' });
}
document.querySelector('.r-pills').addEventListener('click', (e) => {
  const pill = e.target.closest('.r-pill');
  if (!pill) return;
  const id = POPS[pill.id];
  if ($(id).classList.contains('open') && !$(id).classList.contains('out')) closePop(id); else openPop(id);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || $('result-view').hidden) return;
  const id = Object.values(POPS).find((p) => $(p).classList.contains('open'));
  if (!id) return;
  const inside = $(id).contains(document.activeElement);
  closePop(id);
  if (inside) pillOf(id).focus();
});
document.addEventListener('pointerdown', (e) => { // pointerdown, so a click on something that re-renders still counts as inside
  if ($('result-view').hidden || e.target.closest('.pop, .r-pills')) return;
  closeAllPops();
});
// no AI key: core.js hides #ask-card, so its pill goes too
new MutationObserver(() => { $('pill-ask').hidden = $('ask-card').hidden; }).observe($('ask-card'), { attributes: true, attributeFilter: ['hidden'] });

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
  const btn = h('button', { type: 'button', class: 'r-pill wi-more', 'aria-expanded': String(wiMore), 'aria-controls': 'wi-rest' },
    h('span', { text: t('r.moreSliders') }), $('pill-drivers').querySelector('.chev').cloneNode(true));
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
}

function resetAsk() {
  clearAnswer();
  $('ask-q').value = '';
  $('ask-count').textContent = '0/500'; $('ask-count').classList.remove('near');
  setAskError(null);
}

$('ask-q').addEventListener('input', () => {
  const q = $('ask-q').value;
  $('ask-count').textContent = q.length + '/500';
  $('ask-count').classList.toggle('near', q.length >= 450);
  if ((askErrKey === 'askEmpty' || askErrKey === 'askLong') && q.trim() && q.trim().length <= 500) setAskError(null);
});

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
  btn.disabled = true; btn.textContent = t('askBusy'); btn.setAttribute('aria-busy', 'true');
  $('ask-text').textContent = ''; $('ask-cites').replaceChildren();
  $('ask-answer').setAttribute('aria-busy', 'true');
  try {
    // the real profile, never the what-if state
    const d = await api('/api/ask', { profile, question });
    if (seq !== askSeq) return;
    $('ask-text').textContent = d.text || '';
    const urls = [...new Set(d.citations || [])].filter((u) => /^https?:\/\//i.test(u));
    $('ask-cites').replaceChildren(...urls.map((u) => h('li', null,
      h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u.replace(/^https?:\/\/(www\.)?/, '') }))));
  } catch (err) {
    if (seq !== askSeq) return;
    if (err.status === 404 || err.status === 405) { askAvailable = false; $('ask-card').hidden = true; }  // older server without /api/ask
    else setAskError(err.status === 429 ? 'askLimit' : 'askErr');
  } finally {
    if (seq === askSeq) {  // a stale request must not touch the state of a newer one
      askBusy = false;
      btn.disabled = false; btn.textContent = t('askBtn'); btn.removeAttribute('aria-busy');
      $('ask-answer').removeAttribute('aria-busy');
    }
  }
});

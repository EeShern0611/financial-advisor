'use strict';
// Grad Money Check frontend. Plain JS, no storage, nothing logged.

const STRINGS = {
  skip: 'Skip to content', title: 'Grad Money Check',
  subtitle: 'How safe is your money in your first years of work?',
  privacy: 'Nothing is stored. Your answers are only used to work out your score.',
  demo: 'Just looking? Try an example:',
  'persona.stable': 'Stable grad', 'persona.stretched': 'Stretched grad', 'persona.crisis': 'Grad in crisis',
  stepOf: 'Step {n} of {m}', back: 'Back', next: 'Next', calc: 'See my score', busy: 'Working...',
  'step.about': 'About you', 'step.income': 'Income', 'step.expenses': 'Monthly expenses', 'step.debts': 'Debts',
  'step.savings': 'Savings', 'step.tax': 'Tax and EPF', 'step.protection': 'Protection', 'step.goals': 'Goals (optional)',
  rm: 'RM', perMonth: 'per month',
  'f.about.city': 'City', 'f.about.months_since_graduation': 'Months since graduation',
  'f.about.living': 'Where do you live?', 'f.about.dependants': 'People who depend on you',
  'o.family': 'With family', 'o.rent': 'Renting', 'o.own': 'Own home',
  'f.income.net_monthly': 'Take-home pay (after EPF and tax)', 'f.income.side_monthly': 'Side income',
  'f.expenses.rent': 'Rent or housing', 'f.expenses.food': 'Food', 'f.expenses.transport': 'Transport',
  'f.expenses.phone_internet': 'Phone and internet', 'f.expenses.subscriptions': 'Subscriptions',
  'f.expenses.family_support': 'Money to family', 'f.expenses.other': 'Everything else',
  'debt.title': 'Debt {n}', 'debt.none': 'No debts added. Skip this step if you have none.', 'debt.add': 'Add a debt', 'debt.remove': 'Remove',
  'o.ptptn': 'PTPTN', 'o.credit_card': 'Credit card', 'o.bnpl': 'Buy now pay later', 'o.personal_loan': 'Personal loan',
  'o.car_loan': 'Car loan', 'o.other': 'Other',
  'f.debt.kind': 'Type', 'f.debt.balance': 'Amount still owed', 'f.debt.monthly_payment': 'Monthly payment',
  'f.debt.annual_rate': 'Interest rate per year (%)', 'f.debt.missed_payments': 'Payments missed',
  'f.savings.liquid': 'Cash you can reach now (savings, e-wallet)', 'f.savings.monthly_saving': 'Saved each month',
  'f.tax_epf.epf_contributing': 'I am contributing to EPF', 'f.tax_epf.tax_filed': 'I have filed my income tax',
  'f.tax_epf.reliefs_claimed': 'Tax reliefs I have claimed',
  'o.lifestyle': 'Lifestyle', 'o.medical': 'Medical', 'o.education': 'Education fees', 'o.parents': 'Parents', 'o.epf_insurance': 'EPF and life insurance',
  'f.protection.has_medical': 'I have medical cover', 'f.protection.has_accident': 'I have accident cover',
  'f.goals': 'What do you want to work towards?',
  'o.emergency_fund': 'Build an emergency fund', 'o.clear_debt': 'Clear my debts', 'o.buy_home': 'Buy a home',
  'o.further_study': 'Study further', 'o.travel': 'Travel', 'o.support_family': 'Support my family',
  resultTitle: 'Your result', edit: 'Edit my answers', scoreHint: 'Higher means more danger.',
  subscores: 'Where the score comes from', summary: 'In plain words',
  problems: 'What is hurting your score', actions: 'Your plan, best value first',
  noActionsLow: 'Nothing urgent to fix right now. Keep your habits going.',
  noActionsHigh: 'No single quick change lowers your score right now. Start with the problems listed above.',
  'a.catch_up_missed_payments': 'Catch up on your missed payments', 'a.catch_up_missed_payments_n': 'Catch up on your {count} missed payment(s)',
  'a.start_accident_cover': 'Get basic accident cover (adds a monthly premium)',
  'p.protection.medical_only': 'You have medical cover but no accident cover, so an accident could still wipe out your savings.',
  'p.protection.accident_only': 'You have accident cover but no medical cover, so a hospital bill could still wipe out your savings.',
  whatifNote: 'Changing income also changes how much you save, in the same share, so your savings rate stays the same.',
  miniWi: 'What-if score {n} ({b})', miniReal: 'Your real score {n}',
  'bandShort.Low': 'Low', 'bandShort.Moderate': 'Moderate', 'bandShort.High': 'High', 'bandShort.Critical': 'Critical',
  'bandMean.Low': 'Nothing looks urgent right now. Check again if your income or spending changes.',
  'bandMean.Moderate': 'Some areas need attention before they turn into bigger problems.',
  'bandMean.High': 'Your money is under real pressure. Your plan below lists the biggest wins first.',
  'bandMean.Critical': 'Your money is under serious strain. Start with the first steps in your plan below.',
  outOf: 'out of 100', noProblems: 'Nothing is hurting your score right now.',
  subsHint: 'Each bar shows how much danger comes from that area, out of 100. A longer bar means more danger.',
  whatif: 'What if...?', whatifHint: 'Move a slider to see how the score would change. Nothing is saved.', reset: 'Reset',
  sources: 'Official sources:', cites: 'Sources',
  'band.Low': 'Low danger', 'band.Moderate': 'Moderate danger', 'band.High': 'High danger', 'band.Critical': 'Critical danger',
  scoreOf: 'Danger score {n} out of 100, {b}', was: 'What-if score. Your real score is {n}.',
  'sub.cashflow': 'Monthly cash flow', 'sub.debt': 'Debt load', 'sub.emergency': 'Emergency fund',
  'sub.savings_rate': 'Savings rate', 'sub.protection': 'Protection', 'sub.tax_epf': 'Tax and EPF',
  'p.cashflow': 'You spend as much as, or more than, you earn each month.',
  'p.debt': 'Debt repayments take too big a share of your income, or payments have been missed.',
  'p.emergency': 'Your emergency fund covers too few months of spending.',
  'p.savings_rate': 'You are saving too small a share of your income.',
  'p.protection': 'You have no medical or accident cover, so one bad event could wipe out your savings.',
  'p.tax_epf': 'Your EPF, tax filing or tax reliefs need attention.',
  'a.trim_rent': 'Cut your rent or housing cost', 'a.trim_food': 'Cut your food spending',
  'a.trim_transport': 'Cut your transport cost', 'a.trim_phone_internet': 'Switch to a cheaper phone or internet plan',
  'a.trim_subscriptions': 'Cancel subscriptions you rarely use', 'a.trim_family_support': 'Agree a smaller monthly amount for family',
  'a.trim_other': 'Cut your other spending', 'a.raise_saving': 'Save more each month',
  'a.boost_income': 'Raise your income (side work, raise, better job)', 'a.start_medical_cover': 'Get basic medical cover (adds a monthly premium)',
  'a.join_epf': 'Start contributing to EPF (adds a monthly contribution)',
  'a.file_tax': 'If your yearly income is above the filing threshold, file your income tax return', 'a.claim_reliefs': 'Claim the tax reliefs you qualify for',
  shortfallPill: 'Shortfall -{n}', shortfallLine: 'This cuts your monthly shortfall by {n}.', sentSep: '. ',
  'p.debt.rate_only': 'One of your debts charges {rate} interest. Repay your most expensive debt first before saving more.',
  'unit.months': 'months', 'unit.payments': 'payments',
  errField: 'Please check “{f}” (step {n}).', errStep: 'Please check step {n}: {s}.',
  points: '-{n} points', after: 'Score after: {n}', effort: 'Effort: {e}', 'effort.1': 'low', 'effort.2': 'medium', 'effort.3': 'high',
  'wi.net': 'Take-home pay', 'wi.saving': 'Saved each month', 'wi.debt': 'Payment: {k}',
  'ai': 'Written by AI from your numbers and official sources.', 'tpl': 'Generated from your numbers and official sources.',
  errServer: 'Could not get your score. Check your connection and try again.',
  errInvalid: 'Some answers look invalid. Please go back and check them.',
  askTitle: 'Ask about your result', askLabel: 'Your question',
  askHint: 'Ask about your score, your plan or a "what if". Answers use only your numbers and official sources. Please do not type personal details.',
  askPh: 'e.g. What if I cut my food spending?', askBtn: 'Ask', askBusy: 'Thinking...',
  askEmpty: 'Type a question first.', askLong: 'Please keep your question under 500 characters.',
  askErr: 'Could not get an answer. Check your connection and try again.',
  askLimit: 'Too many questions, wait a minute and try again.',
  disclaimer: 'Estimate only, not financial or tax advice.'
};

// colours are CSS tokens (see styles.css) so the bands follow light, dark and increased contrast
const BANDS = {
  Low: ['var(--band-low)', 'var(--band-low-text)', 'M5 12.5l4.5 4.5L19 7'], Moderate: ['var(--band-mod)', 'var(--band-mod-text)', 'M12 6v8M12 18v.01'],
  High: ['var(--band-high)', 'var(--band-high-text)', 'M12 4L2.5 20h19zM12 10v4M12 17v.01'], Critical: ['var(--band-crit)', 'var(--band-crit-text)', 'M6 6l12 12M18 6L6 18']
};
// band icons are drawn shapes (check, bar, triangle, cross) so the band never relies on colour alone
const bandIcon = (d) => {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  p.setAttribute('d', d); s.append(p);
  return s;
};
const EXPENSES = ['rent', 'food', 'transport', 'phone_internet', 'subscriptions', 'family_support', 'other'];
const DEBT_KINDS = ['ptptn', 'credit_card', 'bnpl', 'personal_loan', 'car_loan', 'other'];
const RELIEFS = ['lifestyle', 'medical', 'education', 'parents', 'epf_insurance'];
const GOALS = ['emergency_fund', 'clear_debt', 'buy_home', 'further_study', 'travel', 'support_family'];
const SUBS = ['cashflow', 'debt', 'emergency', 'savings_rate', 'protection', 'tax_epf'];

const MAX_MONEY = 10000000; // same cap as the server
const money = (p) => ({ p, type: 'money' });
const STEPS = [
  { id: 'about', fields: [{ p: 'about.city', type: 'text' }, { p: 'about.months_since_graduation', type: 'int', max: 600, unit: 'months' },
    { p: 'about.living', type: 'select', opts: ['family', 'rent', 'own'] }, { p: 'about.dependants', type: 'int', max: 20 }] },
  { id: 'income', fields: [money('income.net_monthly'), money('income.side_monthly')] },
  { id: 'expenses', fields: EXPENSES.map((k) => money('expenses.' + k)) },
  { id: 'debts', custom: 'debts' },
  { id: 'savings', fields: [money('savings.liquid'), money('savings.monthly_saving')] },
  { id: 'tax', fields: [{ p: 'tax_epf.epf_contributing', type: 'bool' }, { p: 'tax_epf.tax_filed', type: 'bool' },
    { p: 'tax_epf.reliefs_claimed', type: 'multi', opts: RELIEFS }] },
  { id: 'protection', fields: [{ p: 'protection.has_medical', type: 'bool' }, { p: 'protection.has_accident', type: 'bool' }] },
  { id: 'goals', fields: [{ p: 'goals', type: 'multi', opts: GOALS }] }
];

const blankProfile = () => ({
  about: { city: 'Kuala Lumpur', months_since_graduation: 6, living: 'rent', dependants: 0 },
  income: { net_monthly: 0, side_monthly: 0 },
  expenses: Object.fromEntries(EXPENSES.map((k) => [k, 0])),
  debts: [],
  savings: { liquid: 0, monthly_saving: 0 },
  tax_epf: { epf_contributing: false, tax_filed: false, reliefs_claimed: [] },
  protection: { has_medical: false, has_accident: false },
  goals: []
});

let step = 0;
let profile = blankProfile();
let base = null;      // result for the real profile
let current = null;   // result currently shown (base or what-if)
let explain = null;   // last /api/explain payload or null
let wi = {};          // what-if slider values by dotted path
let wiTimer = 0;
let wiSeq = 0;
let askErrKey = null; // text key of the visible ask error
let askBusy = false;
let askSeq = 0; // bumped on every new ask and every new result, so a late reply for an old one is dropped
let submitSeq = 0; // same idea for evaluate and explain: only the latest request may update the screen
let explainSeq = 0;
let askAvailable = true; // false when the server has no AI key

const $ = (id) => document.getElementById(id);
const t = (k, vars) => {
  let s = STRINGS[k] ?? k;
  for (const v in vars || {}) s = s.replace('{' + v + '}', vars[v]);
  return s;
};
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'text') e.textContent = attrs[k];
    else if (attrs[k] === true) e.setAttribute(k, '');
    else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
  }
  for (const c of kids.flat()) if (c != null) e.append(c);
  return e;
};
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'); const l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
const fmt = (n) => 'RM ' + Math.round(n).toLocaleString('en-MY');
const bandOf = (n) => (n <= 25 ? 'Low' : n <= 50 ? 'Moderate' : n <= 75 ? 'High' : 'Critical');

async function api(path, body) {
  const r = await fetch(path, body === undefined ? undefined
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) {
    const e = new Error('http'); e.status = r.status;
    if (r.status === 422) e.detail = await r.json().then((j) => j.detail, () => null);
    throw e;
  }
  return r.json();
}

// ---------- static text ----------
function applyStatic() {
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  document.title = t('title');
  $('foot-disclaimer').textContent = t('disclaimer');
  $('disclaimer').textContent = t('disclaimer');
  setWiError(wiErrKey);
  setAskError(askErrKey);
  $('ask-q').placeholder = t('askPh');
  renderPersonas();
  renderStep();
  if (current) { renderResult(); renderWhatIf(); renderExplain(); }
}

// ---------- personas ----------
let personas = [];
function renderPersonas() {
  const box = $('personas');
  $('demo').hidden = !personas.length;
  box.replaceChildren(...personas.map((p) =>
    h('button', { type: 'button', class: 'chip', 'data-name': p.name, text: t('persona.' + p.name) })));
}
$('personas').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-name]');
  if (!b) return;
  const p = personas.find((x) => x.name === b.dataset.name);
  if (!p) return;
  profile = structuredClone(p.profile);
  step = STEPS.length - 1;
  renderStep();
  submitProfile();
});
// No AI key on the server: the Ask card could only ever say "unavailable", so hide it for good.
api('/api/health').then((d) => { if (d?.ai_enabled === false) { askAvailable = false; $('ask-card').hidden = true; } })
  .catch(() => { /* unknown: leave the card visible */ });
api('/api/personas').then((d) => { personas = Array.isArray(d) ? d : []; renderPersonas(); }).catch(() => { /* demo buttons simply stay hidden */ });

// ---------- form ----------
function fieldEl(f, path, idPrefix) {
  const id = idPrefix + path.replace(/\./g, '-');
  const label = t('f.' + (f.key || path));
  const val = get(profile, path);
  if (f.type === 'bool') {
    return h('label', { class: 'check' }, h('input', { type: 'checkbox', role: 'switch', 'data-p': path, 'data-t': 'bool', checked: !!val }), h('span', { text: label }));
  }
  if (f.type === 'multi') {
    return h('fieldset', { class: 'group' }, h('legend', { text: label }),
      h('div', { class: 'checks' }, f.opts.map((o) =>
        h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-p': path, 'data-t': 'multi', value: o, checked: val.includes(o) }), h('span', { text: t('o.' + o) })))));
  }
  let input;
  if (f.type === 'select' && f.opts.length <= 4) { // few options: a segmented control (radios share the select's data-p, so the data flow is unchanged)
    return h('fieldset', { class: 'field seg-field' }, h('legend', { text: label }),
      h('div', { class: 'seg' }, f.opts.map((o) => h('label', null,
        h('input', { type: 'radio', name: id, 'data-p': path, 'data-t': 'text', value: o, checked: o === val }), h('span', { text: t('o.' + o) })))));
  }
  if (f.type === 'select') {
    input = h('select', { id, 'data-p': path, 'data-t': 'text' }, f.opts.map((o) => h('option', { value: o, selected: o === val, text: t('o.' + o) })));
  } else if (f.type === 'text') {
    input = h('input', { id, type: 'text', 'data-p': path, 'data-t': 'text', value: val, list: 'cities', autocomplete: 'off', maxlength: 60 });
  } else {
    const rate = f.type === 'rate';
    const shown = rate ? Math.round(val * 10000) / 100 : val;
    input = h('input', { id, type: 'number', inputmode: f.type === 'int' ? 'numeric' : 'decimal', min: 0, max: rate ? 100 : f.type === 'money' ? MAX_MONEY : f.max,
      step: f.type === 'int' ? 1 : rate ? 0.1 : 'any', 'data-p': path, 'data-t': f.type, value: shown ? String(shown) : '', placeholder: '0' });
    if (f.type === 'money') input = h('span', { class: 'money' }, h('span', { class: 'rm', 'aria-hidden': 'true', text: t('rm') }), input);
    if (f.unit) {
      input.setAttribute('aria-describedby', id + '-unit');
      input = h('span', { class: 'money unit-after' }, input, h('span', { class: 'rm unit', id: id + '-unit', text: t('unit.' + f.unit) }));
    }
  }
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), input);
}

function renderDebts() {
  const rows = profile.debts.map((d, i) => {
    const pre = 'debts.' + i + '.';
    const fs = [{ p: pre + 'kind', key: 'debt.kind', type: 'select', opts: DEBT_KINDS },
      { p: pre + 'balance', key: 'debt.balance', type: 'money' }, { p: pre + 'monthly_payment', key: 'debt.monthly_payment', type: 'money' },
      { p: pre + 'annual_rate', key: 'debt.annual_rate', type: 'rate' }, { p: pre + 'missed_payments', key: 'debt.missed_payments', type: 'int', max: 600, unit: 'payments' }];
    return h('fieldset', { class: 'debt' }, h('legend', { text: t('debt.title', { n: i + 1 }) }),
      h('div', { class: 'fields' }, fs.map((f) => fieldEl(f, f.p, 'f-'))),
      h('button', { type: 'button', class: 'btn secondary small', 'data-remove': i, text: t('debt.remove') }));
  });
  return h('div', null, profile.debts.length ? rows : h('p', { class: 'muted', text: t('debt.none') }),
    h('button', { type: 'button', class: 'btn secondary', 'data-add': '1', text: t('debt.add') }));
}

function renderStep() {
  const s = STEPS[step];
  $('step-title').textContent = t('step.' + s.id);
  $('form-view').dataset.step = step;
  $('step-label').textContent = t('stepOf', { n: step + 1, m: STEPS.length });
  const pb = $('progress-bar');
  pb.setAttribute('aria-valuenow', step + 1);
  pb.firstElementChild.style.width = ((step + 1) / STEPS.length * 100) + '%';
  $('step').replaceChildren(s.custom ? renderDebts() : h('div', { class: 'fields' }, s.fields.map((f) => fieldEl(f, f.p, 'f-'))));
  $('back').hidden = step === 0;
  $('next').textContent = step === STEPS.length - 1 ? t('calc') : t('next');
  $('form-error').hidden = true;
}

const form = $('form');
form.addEventListener('input', (e) => {
  const el = e.target, p = el.dataset.p;
  if (!p) return;
  const ty = el.dataset.t;
  if (ty === 'bool') set(profile, p, el.checked);
  else if (ty === 'multi') {
    const list = get(profile, p);
    const i = list.indexOf(el.value);
    if (el.checked && i < 0) list.push(el.value);
    if (!el.checked && i >= 0) list.splice(i, 1);
  } else if (ty === 'text') set(profile, p, el.value);
  else {
    let n = Math.min(Number(el.max) || Infinity, Math.max(0, Number(el.value) || 0));
    if (ty === 'int') n = Math.floor(n);
    if (el.value !== '' && Number.isFinite(Number(el.value)) && Number(el.value) !== n) el.value = String(n); // show the clamped value
    set(profile, p, ty === 'rate' ? n / 100 : n);
  }
});
form.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('add' in b.dataset) {
    profile.debts.push({ kind: 'ptptn', balance: 0, monthly_payment: 0, annual_rate: 0, missed_payments: 0 });
    renderStep();
    $('step').querySelector('.debt:last-of-type select')?.focus();
  } else if ('remove' in b.dataset) {
    profile.debts.splice(Number(b.dataset.remove), 1);
    renderStep();
    $('step').querySelector('[data-add]').focus();
  }
});
$('back').addEventListener('click', () => { step = Math.max(0, step - 1); renderStep(); $('step-title').focus(); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (step < STEPS.length - 1) { step++; renderStep(); $('step-title').focus(); }
  else submitProfile();
});

// Friendly 422 message: name the field and step from the first error location, e.g. ["body","income","net_monthly"].
function invalidMessage(detail) {
  const loc = (Array.isArray(detail) && detail[0]?.loc || []).filter((x) => x !== 'body');
  const sec = loc[0] === 'tax_epf' ? 'tax' : loc[0];
  const i = STEPS.findIndex((s) => s.id === sec);
  if (i < 0) return t('errInvalid');
  const field = loc[0] === 'debts' ? 'f.debt.' + loc[2] : 'f.' + loc.slice(0, 2).join('.');
  const label = t(field);
  return label !== field ? t('errField', { f: label, n: i + 1 }) : t('errStep', { n: i + 1, s: t('step.' + STEPS[i].id) });
}

async function submitProfile() {
  const btn = $('next');
  const seq = ++submitSeq;
  explainSeq++; // anything still in flight belongs to the previous answers
  btn.disabled = true; btn.textContent = t('busy');
  let result;
  try {
    result = await api('/api/evaluate', profile);
  } catch (err) {
    if (seq !== submitSeq) return;
    const msg = err.status === 422 ? invalidMessage(err.detail) : t('errServer');
    $('form-error').textContent = msg; $('form-error').hidden = false;
    btn.disabled = false; btn.textContent = t('calc');
    return;
  }
  if (seq !== submitSeq) return; // a newer submission superseded this one
  base = result;
  btn.disabled = false; btn.textContent = t('calc');
  wi = {}; current = base; explain = null;
  resetAsk();
  $('form-view').hidden = true; $('result-view').hidden = false;
  setWiError(null);
  renderResult(); renderWhatIf(); renderExplain();
  $('result-title').focus();
  window.scrollTo(0, 0);
  loadExplain();
}

$('edit').addEventListener('click', () => {
  $('result-view').hidden = true; $('form-view').hidden = false;
  step = 0; renderStep(); $('step-title').focus(); window.scrollTo(0, 0);
});

// ---------- result ----------
function renderResult() {
  $('dial-card').classList.remove('loading');
  $('ask-card').hidden = !askAvailable;
  const sc = current.score;
  const [ring, text, glyph] = BANDS[sc.band] || BANDS.Moderate;
  const card = $('dial-card');
  card.style.setProperty('--band', ring);
  card.style.setProperty('--band-text', text);
  const C = 2 * Math.PI * 84;
  const arc = $('arc');
  arc.style.strokeDasharray = C + 'px';
  arc.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(100, sc.total)) / 100) + 'px';
  $('score').textContent = Math.round(sc.total);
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
    const [c, ct] = BANDS[b];
    return h('li', { class: 'sub' },
      h('span', { class: 'sub-label', text: t('sub.' + k) }),
      h('span', { class: 'sub-val' }, h('strong', { text: String(v) }), h('span', { class: 'sub-band', style: `color:${ct}`, text: t('bandShort.' + b) })),
      h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${v}%;background:${c}` })));
  }));

  const ex = current === base ? explain : null; // the explain text describes the real answers, not a what-if
  const probs = sc.problems.map((p) => {
    const ai = ex?.problems?.find((x) => x.code === p.code)?.text;
    return h('li', null, h('span', { class: 'row-title', text: t('sub.' + p.code) }), h('span', { class: 'row-text', text: ai || problemText(p) }));
  });
  $('problems').replaceChildren(...(probs.length ? probs : [h('li', { class: 'empty', text: t('noProblems') })]));

  const acts = current.actions.map((a) => {
    const ai = ex?.plan?.find((x) => x.code === a.code)?.text;
    const key = 'a.' + a.code + (a.params?.count != null && STRINGS['a.' + a.code + '_n'] ? '_n' : '');
    // the 51 floor can hide every score change: then the action is shown by the RM it takes off the monthly shortfall
    const cut = a.delta <= 0 && a.shortfall_reduction > 0 ? fmt(a.shortfall_reduction) : null;
    const text = ai || t(key, a.params) + (cut ? t('sentSep') + t('shortfallLine', { n: cut }) : '');
    return h('li', null,
      h('div', { class: 'act-head' }, h('span', { class: 'act-text', text }),
        h('span', { class: 'pts', text: cut ? t('shortfallPill', { n: cut }) : t('points', { n: Math.round(a.delta * 10) / 10 }) })),
      h('div', { class: 'act-meta muted small', text: t('after', { n: Math.round(a.score_after) }) + ' · ' + t('effort', { e: t('effort.' + a.effort) }) }));
  });
  // Empty plan: either nothing to fix, or the score is floored (e.g. missed payments) so no single change helps.
  $('actions').replaceChildren(...(acts.length ? acts : [h('li', { class: 'empty', text: t(sc.total <= 25 ? 'noActionsLow' : 'noActionsHigh') })]));

  // when rounding hides a small change, show one decimal so the sliders do not look dead
  const fine = current !== base && sc.total !== base.score.total && Math.round(sc.total) === Math.round(base.score.total);
  const shown = (n) => (fine ? n.toFixed(1) : String(Math.round(n)));
  $('wi-mini').replaceChildren(
    h('strong', { style: `color:${text}`, text: t('miniWi', { n: shown(sc.total), b: t('bandShort.' + sc.band) }) }),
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

function renderWhatIf() {
  $('wi-list').replaceChildren(...wiDefs().map((d) => {
    const orig = get(profile, d.p) || 0;
    const val = wi[d.p] ?? orig;
    const max = Math.ceil(Math.max(orig * 2, d.min) / 100) * 100;
    const id = 'wi-' + d.p.replace(/\./g, '-');
    // output is a live region by default; the slider already speaks its aria-valuetext, so keep the readout quiet
    const out = h('output', { for: id, text: fmt(val), 'aria-live': 'off' });
    const input = h('input', { id, type: 'range', min: 0, max, step: 10, value: val, 'data-p': d.p, 'aria-valuetext': fmt(val),
      style: `--f:${val / max}` });
    return h('div', { class: 'wi' + (d.p in wi ? ' changed' : '') }, h('div', { class: 'sub-row' }, h('label', { for: id, text: d.label }), out), input);
  }));
}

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

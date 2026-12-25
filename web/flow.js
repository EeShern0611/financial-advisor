'use strict';
// ---------- lobby + question clouds: one question per glass cloud, the cat reacts to each answer ----------
// Uses the globals from core.js (profile, step, t, h, get, set, fmt, api, ...). Hands off to result.js through submitProfile().

Object.assign(STRINGS, {
  start: 'Start', tryEx: 'Try an example', howTitle: 'How it works',
  'how.1': 'Answer short questions, one at a time.',
  'how.2': 'Get a danger score from 0 to 100.',
  'how.3': 'See a plan with the biggest wins first.',
  qOf: '{n} of {m}', progress: 'Question {n} of {m}', yes: 'Yes', no: 'No', less: 'Less', more: 'More', done: 'Done',
  'q.city': 'Which city do you live in?', 'city.other': 'Other (type it)', 'city.type': 'Type your town or city',
  'q.months': 'How many months since you graduated?',
  'q.living': 'Where do you live right now?',
  'q.dependants': 'How many people depend on you for money?',
  'q.gross': 'What is your monthly salary before deductions?',
  'q.net': 'How much lands in your account each month?',
  'q.side': 'Any side income each month?',
  'q.exp.rent': 'How much do you pay for rent or housing monthly?',
  'q.exp.rentFree': 'Do you pay anything for housing each month?',
  'q.exp.food': 'How much do you spend on food each month?',
  'q.exp.transport': 'How much does getting around cost you monthly?',
  'q.exp.phone_internet': 'What do phone and internet cost you monthly?',
  'q.exp.subscriptions': 'How much goes to subscriptions each month?',
  'q.exp.family_support': 'How much do you give your family each month?',
  'q.exp.other': 'Everything else you spend in a month?',
  'q.debts': 'Do you owe money anywhere?',
  'q.debt.kind': 'Debt {n}: what kind is it?',
  'q.debt.balance': 'Debt {n}: how much is still owed?',
  'q.debt.rate': 'Debt {n}: what is the yearly interest rate?',
  'q.debt.payment': 'Debt {n}: how much do you pay monthly?',
  'q.debt.missed': 'Debt {n}: how many payments have you missed?',
  'q.debt.more': 'Do you have another debt?',
  'q.liquid': 'How much cash can you reach right now?',
  'q.saving': 'How much do you save each month?',
  'q.epf': 'Are you contributing to EPF?',
  'q.filed': 'Have you filed your income tax?',
  'q.reliefs': 'Which tax reliefs have you claimed?',
  'q.medical': 'Do you have medical cover?',
  'q.accident': 'Do you have accident cover?',
  'q.goals': 'What do you want to work towards?',
  'hint.liquid': 'Savings and e-wallets you can use today.',
  'hint.pick': 'Pick any that apply, or none.',
  'x.helpPill': 'Not sure? Help me work it out',
  'inc.takeHome': 'Take-home {n} a month', 'inc.details': 'See the breakdown',
  'inc.onlyNet': 'I only know my take-home', 'inc.fromGross': 'Work it out from my salary',
  'jump.about': 'About', 'jump.income': 'Income', 'jump.expenses': 'Expenses', 'jump.debts': 'Debts',
  'jump.savings': 'Savings', 'jump.tax': 'Tax & EPF', 'jump.protection': 'Protection', 'jump.goals': 'Goals',
  'jump.update': 'Update result'
});

let editingFromResult = false;
let epfTouched = false;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const newDebt = () => ({ kind: 'ptptn', balance: 0, monthly_payment: 0, annual_rate: 0, missed_payments: 0 });

// ---------- the question list, generated from the profile (debts add their own clouds) ----------
function buildQs() {
  const debtQs = profile.debts.flatMap((d, i) => [
    { sec: 'debts', kind: 'choice', p: `debts.${i}.kind`, opts: DEBT_KINDS, q: 'q.debt.kind', n: i },
    { sec: 'debts', kind: 'money', p: `debts.${i}.balance`, q: 'q.debt.balance', n: i },
    { sec: 'debts', kind: 'rate', p: `debts.${i}.annual_rate`, q: 'q.debt.rate', n: i },
    { sec: 'debts', kind: 'money', p: `debts.${i}.monthly_payment`, q: 'q.debt.payment', n: i },
    { sec: 'debts', kind: 'count', p: `debts.${i}.missed_payments`, max: 600, unit: 'payments', q: 'q.debt.missed', n: i },
    { sec: 'debts', kind: 'more', q: 'q.debt.more', n: i }]);
  return [
    { sec: 'about', kind: 'text', p: 'about.city', q: 'q.city' },
    { sec: 'about', kind: 'count', p: 'about.months_since_graduation', max: 600, unit: 'months', q: 'q.months' },
    { sec: 'about', kind: 'choice', p: 'about.living', opts: ['family', 'rent', 'own'], q: 'q.living' },
    { sec: 'about', kind: 'count', p: 'about.dependants', max: 20, q: 'q.dependants' },
    { sec: 'income', kind: 'income' },
    { sec: 'income', kind: 'money', p: 'income.side_monthly', q: 'q.side' },
    ...EXPENSES.map((k) => ({ sec: 'expenses', kind: 'expense', cat: k, p: 'expenses.' + k })),
    { sec: 'debts', kind: 'gate', q: 'q.debts' },
    ...debtQs,
    { sec: 'savings', kind: 'money', p: 'savings.liquid', q: 'q.liquid', hint: 'hint.liquid' },
    { sec: 'savings', kind: 'money', p: 'savings.monthly_saving', q: 'q.saving' },
    { sec: 'tax', kind: 'bool', p: 'tax_epf.epf_contributing', q: 'q.epf' },
    { sec: 'tax', kind: 'bool', p: 'tax_epf.tax_filed', q: 'q.filed' },
    { sec: 'tax', kind: 'multi', p: 'tax_epf.reliefs_claimed', opts: RELIEFS, q: 'q.reliefs', hint: 'hint.pick' },
    { sec: 'protection', kind: 'bool', p: 'protection.has_medical', q: 'q.medical' },
    { sec: 'protection', kind: 'bool', p: 'protection.has_accident', q: 'q.accident' },
    { sec: 'goals', kind: 'multi', p: 'goals', opts: GOALS, q: 'q.goals', hint: 'hint.pick' }
  ];
}
let qs = buildQs();
const qText = (q) => {
  if (q.kind === 'income') return t(inc.mode === 'gross' ? 'q.gross' : 'q.net');
  if (q.kind === 'expense') return t(q.cat === 'rent' && profile.about.living !== 'rent' ? 'q.exp.rentFree' : 'q.exp.' + q.cat);
  return t(q.q, { n: (q.n ?? 0) + 1 });
};

// ---------- guided monthly expenses ----------
// Every guided answer is the person's own number; the app only does the arithmetic (weeks to months).
const WEEKS = 52 / 12; // weeks in an average month
const GUIDE = {
  food: [{ k: 'meals_out_week', type: 'int', max: 21 }, { k: 'meal_cost', type: 'money' }, { k: 'groceries_week', type: 'money' }],
  transport: [{ k: 'petrol_week', type: 'money', when: 'car' }, { k: 'toll_parking_month', type: 'money', when: 'car' }, { k: 'car_upkeep_month', type: 'money', when: 'car' },
    { k: 'bike_petrol_week', type: 'money', when: 'bike' },
    { k: 'grab_rides_week', type: 'int', max: 100, when: 'grab' }, { k: 'grab_fare', type: 'money', when: 'grab' },
    { k: 'public_days_week', type: 'int', max: 7, when: 'public' }, { k: 'public_fare_day', type: 'money', when: 'public' }],
  phone_internet: [{ k: 'phone_plan', type: 'money' }, { k: 'home_internet', type: 'money' }],
  subscriptions: [{ k: 'streaming', type: 'money' }, { k: 'music', type: 'money' }, { k: 'gym', type: 'money' }, { k: 'other_subs', type: 'money' }]
};
const TRANSPORT_MODES = ['car', 'bike', 'grab', 'public'];
const ui = { exp: {} }; // screen state only; the profile holds the result
const expState = (cat) => (ui.exp[cat] ??= { mode: 'direct', a: {}, direct: profile.expenses[cat] || 0 });
function guideTotal(cat, a) {
  const n = (k) => Math.max(0, Number(a[k]) || 0);
  if (cat === 'food') return (n('meals_out_week') * n('meal_cost') + n('groceries_week')) * WEEKS;
  if (cat === 'phone_internet') return n('phone_plan') + n('home_internet');
  if (cat === 'subscriptions') return n('streaming') + n('music') + n('gym') + n('other_subs');
  let s = 0; // transport: only the modes that are ticked count
  if (a.car) s += n('petrol_week') * WEEKS + n('toll_parking_month') + n('car_upkeep_month');
  if (a.bike) s += n('bike_petrol_week') * WEEKS;
  if (a.grab) s += n('grab_rides_week') * n('grab_fare') * WEEKS;
  if (a.public) s += n('public_days_week') * n('public_fare_day') * WEEKS;
  return s;
}
function applyExp(cat) {
  const s = expState(cat);
  profile.expenses[cat] = Math.min(MAX_MONEY, Math.round(s.mode === 'help' ? guideTotal(cat, s.a) : s.direct));
}
function expFromProfile() { // demo personas and edits bring known amounts, so every category starts as "I know the amount"
  ui.exp = {};
  for (const k of EXPENSES) ui.exp[k] = { mode: 'direct', a: {}, direct: profile.expenses[k] };
}
function readNumber(el) { // same clamping as the plain fields: never negative, capped, whole numbers for counts
  let n = Math.min(Number(el.max) || Infinity, Math.max(0, Number(el.value) || 0));
  if (el.dataset.t === 'int') n = Math.floor(n);
  if (el.value !== '' && Number.isFinite(Number(el.value)) && Number(el.value) !== n) el.value = String(n); // show the clamped value
  return n;
}

// ---------- income: gross salary to take-home pay ----------
// The server does the maths (EPF, SOCSO, EIS, monthly tax) from sourced rates; this screen only asks and shows.
const inc = { mode: 'gross', gross: 0, deducts: true, res: null, failed: false, seq: 0, timer: 0 };
function incFromProfile() { // a demo persona brings a known take-home figure
  inc.mode = 'direct'; inc.res = null; inc.failed = false; inc.gross = 0; inc.deducts = true; inc.seq++;
  epfTouched = false;
}
const sen = (n) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); // payslip amounts keep their sen
function payrollRows(res) {
  const row = (key, amount, cls) => h('tr', { class: cls }, h('th', { scope: 'row', text: t('inc.row.' + key) }), h('td', { text: (amount < 0 ? '- ' : '') + sen(Math.abs(amount)) }));
  return h('table', { class: 'payroll' }, h('tbody', null,
    row('gross', res.gross), row('epf', -res.epf_employee), row('socso', -res.socso), row('eis', -res.eis),
    row('pcb', -res.pcb), row('net', res.take_home, 'net')));
}
function renderPayroll() {
  const cap = $('takehome');
  if (cap) { // the take-home figure pops out under the salary once it is known
    cap.hidden = !inc.res && !inc.failed;
    cap.classList.toggle('error', inc.failed);
    $('takehome-text').textContent = inc.failed ? t('inc.err') : inc.res ? t('inc.takeHome', { n: sen(inc.res.take_home) }) : '';
    $('takehome-more').hidden = !inc.res;
  }
  const box = $('payroll');
  if (!box) return;
  const kids = [];
  if (inc.failed) kids.push(h('p', { class: 'error', text: t('inc.err') }));
  else if (!inc.res) kids.push(h('p', { class: 'muted', text: t('inc.zero') }));
  else {
    const r = inc.res;
    kids.push(payrollRows(r));
    if (!inc.deducts) kids.push(h('p', { class: 'muted small', text: t('inc.none') }));
    else if (r.epf_employer > 0) kids.push(h('p', { class: 'muted small', text: t('inc.employer', { n: fmt(r.epf_employer) }) }));
    kids.push(h('p', { class: 'muted small', text: t('inc.assume') }));
    if (r.sources?.length) {
      kids.push(h('p', { class: 'muted small' }, t('inc.src') + ' ',
        r.sources.flatMap((s, i) => [i ? ', ' : null, h('a', { href: s.url, target: '_blank', rel: 'noopener', text: s.label })])));
    }
  }
  box.replaceChildren(...kids);
}
async function runPayroll() {
  const mine = ++inc.seq;
  if (!(inc.gross > 0)) { inc.res = null; inc.failed = false; profile.income.net_monthly = 0; renderPayroll(); return; }
  try {
    const res = await api('/api/payroll', { gross_monthly: inc.gross, deducts_epf: inc.deducts });
    if (mine !== inc.seq) return; // a newer answer is already on its way
    inc.res = res; inc.failed = false;
    profile.income.net_monthly = res.take_home;
    if (!epfTouched) set(profile, 'tax_epf.epf_contributing', inc.deducts); // auto-sync until user explicitly answers the EPF step
  } catch { if (mine !== inc.seq) return; inc.failed = true; inc.res = null; }
  renderPayroll();
}

// ---------- controls inside the cloud ----------
const ICON = { plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', arrow: 'M5 12h13M13 6l6 6-6 6', chev: 'M6 9l6 6 6-6' };
const icon = (d) => { const s = bandIcon(d); s.setAttribute('class', 'i'); return s; };
const labelled = { 'aria-labelledby': 'step-title' };
function numInput(type, path, value, extra) {
  const rate = type === 'rate';
  const shown = rate ? Math.round(value * 10000) / 100 : value;
  return h('input', { id: 'q-in', type: 'number', inputmode: type === 'int' ? 'numeric' : 'decimal', min: 0,
    max: rate ? 100 : type === 'money' ? MAX_MONEY : extra?.max, step: type === 'int' ? 1 : rate ? 0.1 : 'any',
    'data-p': path, 'data-t': type, value: shown ? String(shown) : '', placeholder: '0', ...labelled, ...extra?.attrs });
}
const moneyBox = (input) => h('span', { class: 'field money' }, h('span', { class: 'affix', 'aria-hidden': 'true', text: t('rm') }), input);
function guideInput(id, attr, f, value) {
  const input = h('input', { id, type: 'number', min: 0, max: f.type === 'int' ? f.max : MAX_MONEY, step: f.type === 'int' ? 1 : 'any',
    inputmode: f.type === 'int' ? 'numeric' : 'decimal', 'data-t': f.type, ...attr, value: value ? String(value) : '', placeholder: '0' });
  return f.type === 'money' ? moneyBox(input) : h('span', { class: 'field' }, input);
}
const pill = (attrs, text) => h('button', { type: 'button', class: 'pill', ...attrs }, text);
const pop = (id, label, kids) => h('div', { id, popover: 'auto', class: 'popout glass strong', role: 'dialog', 'aria-label': label }, kids);

function renderHelp(cat) { // the mini calculator inside the "Help me work it out" pop-out
  const s = expState(cat), guide = GUIDE[cat], kids = [];
  if (cat === 'transport') {
    kids.push(h('fieldset', { class: 'chips' }, h('legend', { text: t('x.modes') }), TRANSPORT_MODES.map((m) =>
      h('label', { class: 'chip' }, h('input', { type: 'checkbox', 'data-g': 'transport.' + m, checked: !!s.a[m] }), h('span', { text: t('x.mode.' + m) })))));
  }
  kids.push(h('div', { class: 'guide' }, guide.filter((f) => !f.when || s.a[f.when]).map((f) => {
    const id = 'x-' + cat + '-' + f.k;
    return h('div', { class: 'grow' }, h('label', { for: id, text: t('x.' + f.k) }), guideInput(id, { 'data-g': cat + '.' + f.k }, f, s.a[f.k]));
  })));
  if (cat === 'transport' && s.a.car) kids.push(h('p', { class: 'muted small', text: t('x.carNote') }));
  kids.push(h('p', { class: 'total', id: 'x-total', 'aria-live': 'polite', text: t('x.total', { n: fmt(profile.expenses[cat]) }) }),
    h('button', { type: 'button', class: 'btn', popovertarget: 'help-pop', popovertargetaction: 'hide', text: t('done') }));
  return kids;
}

function renderControl(q) {
  const v = q.p ? get(profile, q.p) : null;
  const choices = (opts, cur, label) => h('div', { class: 'choices' + (opts.length > 4 ? ' many' : ''), role: 'group', ...labelled },
    opts.map((o) => h('button', { type: 'button', class: 'choice', 'data-choice': o, 'aria-pressed': String(o === cur), text: label(o) })));
  switch (q.kind) {
    case 'text':
    { // a drop-down of every state's main cities, plus "Other" to type any other town
      const known = CITIES.some(([, cs]) => cs.includes(v));
      return [h('span', { class: 'field select' },
        h('select', { id: 'q-in', 'data-t': 'city', ...labelled },
          CITIES.map(([state, cs]) => h('optgroup', { label: state }, cs.map((c) => h('option', { value: c, selected: c === v, text: c })))),
          h('option', { value: '__other', selected: !known, text: t('city.other') }))),
      h('span', { class: 'field', id: 'city-other', hidden: known },
        h('input', { id: 'city-in', type: 'text', 'data-p': q.p, 'data-t': 'text', value: known ? '' : v, autocomplete: 'off', maxlength: 60, placeholder: t('city.type'), 'aria-label': t('city.type') }))];
    }
    case 'money': return [moneyBox(numInput('money', q.p, v))];
    case 'rate': return [h('span', { class: 'field' }, numInput('rate', q.p, v), h('span', { class: 'affix', 'aria-hidden': 'true', text: '%' }))];
    case 'count': {
      const unit = q.unit ? h('span', { class: 'affix', id: 'q-unit', text: t('unit.' + q.unit) }) : null;
      return [h('span', { class: 'stepper' },
        h('button', { type: 'button', class: 'step-btn', 'data-stepby': '-1', 'aria-label': t('less') }, icon(ICON.minus)),
        h('span', { class: 'field' }, numInput('int', q.p, v, { max: q.max, attrs: unit ? { 'aria-describedby': 'q-unit' } : null }), unit),
        h('button', { type: 'button', class: 'step-btn', 'data-stepby': '1', 'aria-label': t('more') }, icon(ICON.plus)))];
    }
    case 'choice': return [choices(q.opts, v, (o) => t('o.' + o))];
    case 'bool': return [choices(['yes', 'no'], v ? 'yes' : 'no', t)];
    case 'gate': return [choices(['yes', 'no'], profile.debts.length ? 'yes' : 'no', t)];
    case 'more': return [choices(['yes', 'no'], q.n < profile.debts.length - 1 ? 'yes' : 'no', t)];
    case 'multi':
      return [h('div', { class: 'chips', role: 'group', ...labelled }, q.opts.map((o) =>
        h('label', { class: 'chip' }, h('input', { type: 'checkbox', 'data-p': q.p, 'data-t': 'multi', value: o, checked: v.includes(o) }), h('span', { text: t('o.' + o) }))))];
    case 'income': {
      if (inc.mode === 'direct') return [moneyBox(numInput('money', 'income.net_monthly', profile.income.net_monthly)), pill({ 'data-imode': 'gross' }, t('inc.fromGross'))];
      return [moneyBox(numInput('money', null, inc.gross, { attrs: { 'data-ig': 'gross', 'data-p': null } })),
        h('p', { class: 'capsule', id: 'takehome', 'aria-live': 'polite', hidden: true },
          h('span', { id: 'takehome-text' }),
          h('button', { type: 'button', class: 'link', id: 'takehome-more', popovertarget: 'pay-pop', text: t('inc.details') })),
        pill({ 'data-imode': 'direct' }, t('inc.onlyNet')),
        pop('pay-pop', t('inc.details'), [
          h('label', { class: 'switch' }, h('input', { type: 'checkbox', role: 'switch', 'data-ig': 'deducts', checked: inc.deducts }), h('span', { text: t('inc.deducts') })),
          h('div', { id: 'payroll', class: 'payroll-box' })])];
    }
    case 'expense': {
      const s = expState(q.cat), kids = [moneyBox(numInput('money', null, s.mode === 'help' ? profile.expenses[q.cat] : s.direct, { attrs: { 'data-gx': q.cat, 'data-p': null } }))];
      if (q.cat === 'rent') kids.push(h('p', { class: 'hint', text: t('x.rentHint') }));
      if (GUIDE[q.cat]) kids.push(pill({ popovertarget: 'help-pop' }, t('x.helpPill')), pop('help-pop', t('x.help'), renderHelp(q.cat)));
      return kids;
    }
  }
  return [];
}

// ---------- section quick-jump bar (shown when editing from result) ----------
const JUMP_SECS = ['about', 'income', 'expenses', 'debts', 'savings', 'tax', 'protection', 'goals'];
function renderSecJump() {
  const nav = $('sec-jump');
  if (!nav) return;
  nav.hidden = !editingFromResult;
  if (!editingFromResult) return;
  const curSec = qs[step]?.sec;
  const pills = JUMP_SECS.map((sec) => {
    const idx = qs.findIndex((q) => q.sec === sec);
    if (idx < 0) return null;
    return h('button', {
      type: 'button', class: 'sec-pill', 'data-jump': String(idx),
      'aria-current': sec === curSec ? 'step' : null,
      text: t('jump.' + sec)
    });
  }).filter(Boolean);
  pills.push(h('button', { type: 'button', class: 'sec-pill done-btn', 'data-jump': 'submit', text: t('jump.update') }));
  nav.replaceChildren(...pills);
}
$('sec-jump')?.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-jump]');
  if (!b || busy) return;
  if (b.dataset.jump === 'submit') { submitProfile(); return; }
  const target = Number(b.dataset.jump);
  if (!Number.isFinite(target) || target === step) return;
  clearTimeout(beat); beat = 0;
  const dir = target > step ? 1 : -1;
  stopMotion(); driftOff(dir); catRest();
  step = target; renderStep(); flowIn(dir, 220); focusQ(); idle();
});

// ---------- render one cloud (no motion; transitions call this) ----------
function renderStep() {
  qs = buildQs();
  step = Math.max(0, Math.min(step, qs.length - 1));
  const q = qs[step], n = step + 1, m = qs.length;
  $('q-eyebrow').textContent = t('step.' + q.sec) + ' · ' + t('qOf', { n, m });
  $('step-title').textContent = qText(q);
  const kids = renderControl(q);
  if (q.hint) kids.push(h('p', { class: 'hint', text: t(q.hint) }));
  $('step').replaceChildren(...kids);
  $('step').dataset.kind = q.kind;
  if (q.kind === 'income') renderPayroll();
  const last = step === m - 1;
  $('next').classList.toggle('wide', last);
  $('next-label').textContent = last ? t('calc') : '';
  $('next').setAttribute('aria-label', last ? t('calc') : t('next'));
  $('form-error').hidden = true;
  // the portal is the progress ring: it fills clockwise as questions are answered
  const portal = $('portal');
  portal.setAttribute('aria-valuemax', m); portal.setAttribute('aria-valuenow', n);
  portal.setAttribute('aria-label', t('progress', { n, m }));
  portal.style.setProperty('--p', step / m);
  renderSecJump();
  setCat(CatArt.forQuestion(q)); fitCat();
}
function focusQ() {
  const s = $('step');
  (s.querySelector('[aria-pressed="true"]') || $('q-in') || s.querySelector('input, button') || $('step-title')).focus({ preventScroll: true });
}

// ---------- motion: the cloud flows out of the portal, drifts off when answered ----------
let anims = [];
// fill 'backwards' by default: a finished animation leaves no trace; exits pass fill 'both' and are cancelled when the view changes
const run = (el, frames, opts) => { const a = el.animate(frames, { fill: 'backwards', ...opts }); anims.push(a); return a; };
const unrun = (...els) => els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
function stopMotion() { // quick navigation: jump every running animation to its end, never leave half states
  for (const a of anims) a.finish();
  anims = [];
  document.querySelectorAll('.cloud-wrap.ghost').forEach((g) => g.remove());
  closePops();
}
function layers(wrap) { return wrap.querySelectorAll('.cloud, .cloud-shadow, .perch'); }
function flowIn(dir = 1, delay = 0) {
  const wrap = $('cloud-wrap');
  unrun(wrap, ...layers(wrap));
  if (reduced()) { layers(wrap).forEach((l) => run(l, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay, easing: 'ease-out' })); return; }
  const p = $('portal').getBoundingClientRect(), c = wrap.getBoundingClientRect();
  const from = dir > 0
    ? `translate(${p.left + p.width / 2 - (c.left + c.width / 2)}px, ${p.top + p.height / 2 - (c.top + c.height / 2)}px) scale(.15)`
    : 'translate(18vw, 0) scale(.94)';
  run(wrap, [{ transform: from }, { transform: 'translate(0, -6px) scale(1.015) rotate(-.6deg)', offset: .72 },
    { transform: 'translate(0, 2px) scale(.997) rotate(.25deg)', offset: .88 }, { transform: 'none' }],
  { duration: dir > 0 ? 1400 : 900, delay, easing: 'cubic-bezier(.2, .8, .25, 1)' });
  layers(wrap).forEach((l) => run(l, [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 1 }], { duration: dir > 0 ? 1400 : 900, delay }));
}
function driftOff(dir = 1) { // a frozen copy of the leaving cloud floats away while the live one is re-filled
  const wrap = $('cloud-wrap');
  if ($('form-view').hidden) return;
  const g = wrap.cloneNode(true);
  g.classList.add('ghost'); g.inert = true; g.setAttribute('aria-hidden', 'true');
  g.querySelectorAll('[popover]').forEach((e) => e.remove());
  g.querySelector('#step-title')?.classList.add('step-title'); g.querySelector('#step')?.classList.add('step-body'); // keep their styling once the ids are stripped
  g.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  g.removeAttribute('id');
  const bob = g.querySelector('.cloud-bob'); // freeze the bob where it is, so the copy does not jump
  bob.style.transform = getComputedStyle(wrap.querySelector('.cloud-bob')).transform; bob.style.animation = 'none';
  const gc = g.querySelector('.cat'); if (gc) gc.style.transform = getComputedStyle($('cat')).transform; // the cat leaves in the pose it reacted with
  wrap.after(g);
  if (reduced()) { // reduced motion: no travel, just a soft crossfade
    const f = run(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'both' });
    f.finished.then(() => g.remove(), () => g.remove());
    return;
  }
  const p = $('portal').getBoundingClientRect(), c = wrap.getBoundingClientRect();
  const to = dir > 0 ? 'translate(55vw, -3vh) scale(.9)'
    : `translate(${p.left + p.width / 2 - (c.left + c.width / 2)}px, ${p.top + p.height / 2 - (c.top + c.height / 2)}px) scale(.15)`;
  const a = run(g, [{ transform: 'none' }, { transform: to }], { duration: 1100, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'both' });
  g.querySelectorAll('.cloud, .cloud-shadow, .perch').forEach((l) => run(l, [{ opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 1100, easing: 'ease-in-out', fill: 'both' }));
  a.finished.then(() => g.remove(), () => g.remove());
}
// iOS-style press: squash on touch, spring back with an overshoot on release (quick taps and the keyboard get the same bounce)
const PRESSABLE = '.btn, .pill, .choice, .step-btn, label.chip span, .link';
let held = null;
const bounce = (el, from = 1) => el.animate(
  [{ transform: `scale(${from})` }, { transform: 'scale(1.08)', offset: .4 }, { transform: 'scale(.985)', offset: .72 }, { transform: 'scale(1)' }],
  { duration: 520, easing: 'ease-out' });
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.(PRESSABLE);
  if (!el || el.disabled || reduced()) return;
  held?.a.cancel();
  held = { el, a: el.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }], { duration: 130, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'forwards' }) };
}, true);
['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, () => {
  if (!held) return;
  const { el, a } = held; held = null;
  const s = new DOMMatrix(getComputedStyle(el).transform).a || 1;
  a.cancel(); bounce(el, s);
}, true));
document.addEventListener('click', (e) => { // keyboard activation (Enter / Space) has no pointer events
  const el = e.target.closest?.(PRESSABLE);
  if (el && e.detail === 0 && !reduced()) bounce(el);
}, true);

function go(dir) {
  stopMotion();
  driftOff(dir); // clone first, so the old cloud leaves with the cat's reaction still on it
  catRest();
  step += dir;
  renderStep();
  flowIn(dir, 380); // the old cloud is already drifting away when the new one starts to flow out
  focusQ();
  idle();
}

// ---------- the cat: pops out after each answer ----------
let TH = null;
api('/api/thresholds').then((j) => { TH = j; }, () => {});
const sumOf = (o) => Object.values(o).reduce((a, b) => a + (Number(b) || 0), 0);
function mood(q) { // [pose, lines key, placeholder values] from the person's own numbers and the app's thresholds (data/rules.json); null = nothing honest to say
  const pay = profile.income.net_monthly + profile.income.side_monthly;
  const spend = sumOf(profile.expenses), debtPay = profile.debts.reduce((a, d) => a + (Number(d.monthly_payment) || 0), 0);
  const v = q.p ? get(profile, q.p) : null, d = profile.debts[q.n];
  switch (q.kind === 'expense' ? 'expense' : q.p?.replace(/^debts\.\d+\./, 'debt.') || q.kind) {
    case 'about.city': return ['tongue', 'c.hello'];
    case 'about.months_since_graduation': return v <= 12 ? ['cheer', 'c.fresh'] : ['tongue', 'c.gotIt'];
    case 'about.living': return { family: ['cheer', 'c.family'], rent: ['cookie', 'c.rent'], own: ['shock', 'c.own'] }[v] || null;
    case 'about.dependants': return v === 0 ? ['tongue', 'c.solo'] : v >= 3 ? ['shock', 'c.manyCarer'] : ['cookie', 'c.carer'];
    case 'income': return !(profile.income.net_monthly > 0 || (inc.mode === 'gross' && inc.gross > 0)) ? ['cookie', 'c.noPay'] : profile.income.net_monthly >= 10000 ? ['shock', 'c.bigPay'] : ['cheer', 'c.payday'];
    case 'income.side_monthly': return v > 0 ? ['cheer', 'c.side'] : ['tongue', 'c.noSide'];
    case 'expense': {
      const amt = profile.expenses[q.cat];
      if (!(amt > 0)) return ['tongue', 'c.expZero'];
      if (!(pay > 0) || !TH) return ['cookie', 'c.noted'];
      const r = spend / pay; // spending so far against pay
      if (r >= TH.cashflow_ratio.critical) return ['angry', 'c.expOver'];
      if (r >= TH.cashflow_ratio.safe) return ['angry', 'c.expTight'];
      if (amt / pay >= 0.4) return ['shock', 'c.expBig'];
      return ['cookie', 'c.expOk'];
    }
    case 'gate': return profile.debts.length ? ['cookie', 'c.debtYes'] : ['cheer', 'c.debtNone'];
    case 'debt.kind': return v === 'ptptn' ? ['tongue', 'c.ptptn'] : ['cookie', 'c.noted'];
    case 'debt.balance': return v >= 50000 ? ['shock', 'c.bigBal'] : ['cookie', 'c.gotIt'];
    case 'debt.annual_rate': { // honest remarks only: 11% is never "low"
      const bal = Number(d?.balance) || 0, yearly = bal > 0 ? bal * v : null;
      if (v >= 0.15) return ['angry', 'c.rateHigh', { interest: yearly }];
      if (v >= 0.08) return ['shock', 'c.rateMid', { interest: yearly }];
      return ['ptptn', 'car_loan'].includes(d?.kind) ? ['cheer', 'c.rateCheap'] : null;
    }
    case 'debt.monthly_payment': {
      const B = Number(d?.balance) || 0, P = Number(d?.monthly_payment) || 0, rt = Number(d?.annual_rate) || 0;
      if (!(B > 0)) return ['tongue', 'c.noted'];
      if (!(P > 0)) return ['angry', 'c.payZero'];
      const mi = B * rt / 12; // interest added every month
      if (P <= mi) return ['angry', 'c.payBelowInterest', { pay: P, interest: mi }]; // the balance never shrinks
      const n = rt === 0 ? B / P : -Math.log(1 - (rt / 12) * B / P) / Math.log(1 + rt / 12); // months to clear
      if (n > 120 && d.kind !== 'ptptn') return ['shock', 'c.payTiny', { pay: P, years: Math.round(n / 12) }];
      if (pay > 0 && TH) {
        const r = debtPay / pay;
        if (r >= TH.debt_to_income.critical) return ['angry', 'c.debtBad'];
        if (r >= TH.debt_to_income.safe) return ['shock', 'c.debtTight'];
      }
      return n <= 60 ? ['cheer', 'c.debtOk'] : ['tongue', 'c.noted'];
    }
    case 'debt.missed_payments': return v > 0 ? ['angry', 'c.missed'] : ['cheer', 'c.neverMissed'];
    case 'more': return q.n < profile.debts.length - 1 ? ['cookie', 'c.moreDebt'] : ['tongue', 'c.allDebts'];
    case 'savings.liquid': {
      if (!(v > 0)) return ['angry', 'c.noCash'];
      return TH && spend > 0 && v / spend >= TH.emergency_months.safe ? ['cheer', 'c.cushion'] : ['cookie', 'c.someCash'];
    }
    case 'savings.monthly_saving': {
      if (!(v > 0)) return ['angry', 'c.saveNone'];
      return TH && pay > 0 && v / pay >= TH.savings_rate.safe ? ['cheer', 'c.saveGood'] : ['tongue', 'c.saveSome'];
    }
    case 'tax_epf.epf_contributing': return v ? ['cheer', 'c.epfYes'] : ['angry', 'c.epfNo'];
    case 'tax_epf.tax_filed': return v ? ['cheer', 'c.filedYes'] : ['shock', 'c.filedNo'];
    case 'tax_epf.reliefs_claimed': return v.length ? ['cheer', 'c.reliefs'] : ['tongue', 'c.noReliefs'];
    case 'protection.has_medical': return v ? ['cheer', 'c.covered'] : ['angry', 'c.noMedical'];
    case 'protection.has_accident': return v ? ['cheer', 'c.covered'] : ['angry', 'c.noAccident'];
    case 'goals': return ['cheer', 'c.goals'];
  }
  return d ? ['cookie', 'c.noted'] : ['tongue', 'c.gotIt'];
}
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
// ---------- the cat: always there, but reacts to about one answer in three (surprising ones first) ----------
const lines = (key) => (typeof LINES === 'undefined' ? null : LINES[key]) || [];
const fill = (str, vars = {}) => { // null when a {placeholder} has no value
  let ok = true;
  const out = str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null || Number.isNaN(vars[k]) ? (ok = false, m) : k === 'years' ? vars[k] : fmt(vars[k])));
  return ok ? out : null;
};
const lineText = (key) => fill(lines(key)[0] || '') ?? ''; // a fixed line, like the "working out" one
const catMem = new Map(); // question key -> 0 no reaction yet, 1 calm reaction, 2 surprised reaction
const usedLines = new Set(); // the cat never says the same thing twice in one run
const resetCat = () => { catMem.clear(); usedLines.clear(); };
const qKey = (q) => q.p || q.kind + ':' + (q.n ?? '');
function pickLine(key, vars, start) { // first variant not said yet, rotating by hash
  const vs = lines(key);
  for (let i = 0; i < vs.length; i++) {
    const text = fill(vs[(start + i) % vs.length], vars);
    if (text && !usedLines.has(text)) return text;
  }
  return null;
}
function decide(q) { // {pose, text, hv} or null (no reaction)
  const key = qKey(q), before = catMem.get(key);
  if (before > 0) return null; // already reacted to this question: Back then Next stays quiet
  const others = [...catMem].filter(([k]) => k !== key).map(([, v]) => v);
  const rate = others.filter(Boolean).length / (others.length + 1); // reacted so far over answered, counting this one
  catMem.set(key, 0); // seen, so far without a reaction
  const m = mood(q);
  if (!m) return null;
  const [pose, lineKey, vars] = m, surprising = pose === 'shock' || pose === 'angry';
  const hv = hash(qText(q) + '|' + JSON.stringify(q.p ? get(profile, q.p) : q.kind === 'expense' ? profile.expenses[q.cat] : profile.debts.length));
  const last = others.slice(-2), streak = last.length === 2 && last.every((v) => v > 0) && (!surprising || last.includes(1));
  if (streak || !(surprising ? rate <= 0.4 : hv % 3 === 0 && rate <= 1 / 3)) return null;
  const text = pickLine(lineKey, vars, hv);
  if (!text) return null; // every variant used (or no lines): stay silent rather than repeat
  usedLines.add(text); catMem.set(key, surprising ? 2 : 1);
  return { pose, text, hv };
}
let catAnim = [], sayTimer = 0, idleTimer = 0;
// the drawn cat (cat.js): one idle look per question, a reaction look when it reacts; it sits on the cloud's top edge
const setCat = (look) => mountCat($('cat'), look);
const fitCat = () => { if (!$('form-view').hidden) CatArt.fitPerch($('cat').closest('.cloud-bob')); };
function say(text) {
  clearTimeout(sayTimer);
  $('cat-say').textContent = text;
  $('cat-bubble').classList.toggle('on', !!text);
  if (text) CatArt.placeBubble($('cat').closest('.cloud-bob'));
}
function catRest() { // back to the question's own look, bubble and marks gone
  catAnim.forEach((a) => a.cancel()); catAnim = [];
  say('');
  $('cat-fx').replaceChildren();
  setCat(CatArt.forQuestion(qs[step]));
}
function react(q) { // true when the cat reacted
  const r = decide(q);
  if (!r) { catRest(); return false; }
  setCat(CatArt.forReaction(r.pose));
  say(r.text);
  catAnim.forEach((a) => a.cancel()); catAnim = [];
  if (!reduced()) { // a hop that lands back on the cloud with a little squash; the shadow shrinks while it is in the air
    const t = { duration: 760, easing: 'ease-out' };
    catAnim = [$('cat').animate([{ transform: 'none' }, { transform: 'translateY(-22%) scale(1.04)', offset: .38, easing: 'cubic-bezier(.4, 0, .7, 1)' },
      { transform: 'scale(1.09, .88)', offset: .66 }, { transform: 'scale(.97, 1.03)', offset: .84 }, { transform: 'none' }], t),
    $('cat').previousElementSibling.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: .4, offset: .38 },
      { transform: 'scale(1.12, 1)', opacity: 1, offset: .66 }, { transform: 'none', opacity: 1 }], t)];
  }
  // a few drawn marks, each in its own fixed slot beside the head (never emoji), chosen from the answer itself
  $('cat-fx').replaceChildren(...CatArt.fxMarks(r.pose, r.hv, 3 + ((r.hv >>> 3) % 2)).map((m, i) =>
    h('span', { style: `--i:${i};--sx:${CatArt.SLOTS[i][0]};--sy:${CatArt.SLOTS[i][1]}` }, CatArt.markSvg(m))));
  return true;
}
function idle() { // no answer for 20 s: the cat falls asleep; any key or tap wakes it
  clearTimeout(idleTimer);
  if ($('cat').dataset.pose === 'sleep') setCat(CatArt.forQuestion(qs[step]));
  if (!$('form-view').hidden) idleTimer = setTimeout(() => { if (!beat && !busy) { say(''); setCat('sleep'); } }, 20000);
}
['keydown', 'pointerdown', 'input'].forEach((ev) => document.addEventListener(ev, () => { if (!$('form-view').hidden) idle(); }, true));

// ---------- answering ----------
let beat = 0, busy = false;
function next() {
  if (busy) return;
  if (beat) { clearTimeout(beat); beat = 0; advance(); return; } // Next or Enter again skips the cat's moment
  closePops();
  if (document.activeElement?.tagName === 'SELECT') document.activeElement.blur(); // never carry an open list into the next question
  const q = qs[step];
  const reacted = react(q);
  beat = setTimeout(() => { beat = 0; advance(); }, reacted ? 1500 : 280); // the cat's moment; no reaction, quick advance
}
function advance() {
  qs = buildQs();
  if (step >= qs.length - 1) { setCat('cookie'); say(lineText('c.working')); submitProfile(); return; }
  go(1);
}
function back() {
  if (busy) return;
  clearTimeout(beat); beat = 0;
  if (step > 0) return go(-1);
  closePops(); stopMotion(); catRest(); clearTimeout(idleTimer); unrun($('lobby-card'), $('cloud-wrap'));
  showOnly('lobby'); fitLobbyCat(); $('start').focus(); // from question 1 to the lobby; answers are kept
}

const form = $('form');
form.addEventListener('input', (e) => {
  const el = e.target, p = el.dataset.p;
  if (el.dataset.t === 'city') { // the city drop-down
    const other = el.value === '__other';
    $('city-other').hidden = !other;
    if (other) { $('city-in').focus(); const cur = $('city-in').value.trim(); if (cur) set(profile, 'about.city', cur); }
    else set(profile, 'about.city', el.value);
    return;
  }
  if (el.dataset.g) { // guided expense answer: the total fills the main amount as you go
    const [cat, k] = el.dataset.g.split('.'), s = expState(cat);
    s.mode = 'help';
    if (el.type === 'checkbox') {
      s.a[k] = el.checked; applyExp(cat);
      $('help-pop').replaceChildren(...renderHelp(cat));
      $('help-pop').querySelector('[data-g="' + el.dataset.g + '"]')?.focus();
    } else { s.a[k] = readNumber(el); applyExp(cat); }
    $('x-total').textContent = t('x.total', { n: fmt(profile.expenses[cat]) });
    $('q-in').value = profile.expenses[cat] ? String(profile.expenses[cat]) : '';
    return;
  }
  if (el.dataset.ig) { // gross salary answers
    if (el.dataset.ig === 'deducts') { inc.deducts = el.checked; set(profile, 'tax_epf.epf_contributing', el.checked); }
    else inc.gross = readNumber(el);
    clearTimeout(inc.timer); inc.timer = setTimeout(runPayroll, 250);
    return;
  }
  if (el.dataset.gx) { const s = expState(el.dataset.gx); s.mode = 'direct'; s.direct = readNumber(el); applyExp(el.dataset.gx); return; }
  if (!p) return;
  const ty = el.dataset.t;
  if (ty === 'bool') set(profile, p, el.checked);
  else if (ty === 'multi') {
    const list = get(profile, p);
    const i = list.indexOf(el.value);
    if (el.checked && i < 0) list.push(el.value);
    if (!el.checked && i >= 0) list.splice(i, 1);
  } else if (ty === 'text') set(profile, p, el.value.trim() || 'Other');
  else {
    let n = Math.min(Number(el.max) || Infinity, Math.max(0, Number(el.value) || 0));
    if (ty === 'int') n = Math.floor(n);
    if (el.value !== '' && Number.isFinite(Number(el.value)) && Number(el.value) !== n) el.value = String(n); // show the clamped value
    set(profile, p, ty === 'rate' ? n / 100 : n);
  }
});
form.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || busy) return;
  const q = qs[step];
  if ('stepby' in b.dataset) {
    const el = $('q-in');
    el.value = String(Math.max(0, (Number(el.value) || 0) + Number(b.dataset.stepby)));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if ('imode' in b.dataset) {
    inc.mode = b.dataset.imode;
    if (inc.mode === 'gross') runPayroll(); else inc.seq++; // direct: the typed take-home stays as it is
    renderStep();
    $('step').querySelector('[data-imode]')?.focus();
    return;
  }
  if ('choice' in b.dataset) {
    const v = b.dataset.choice;
    if (beat && b.getAttribute('aria-pressed') === 'true') { clearTimeout(beat); beat = 0; advance(); return; } // same choice again: skip the cat's moment
    if (q.kind === 'choice') set(profile, q.p, v);
    else if (q.kind === 'bool') {
      set(profile, q.p, v === 'yes');
      if (q.p === 'tax_epf.epf_contributing') epfTouched = true;
    }
    else if (q.kind === 'gate') { if (v === 'no') profile.debts = []; else if (!profile.debts.length) profile.debts.push(newDebt()); }
    else if (q.kind === 'more') { if (v === 'no') profile.debts.splice(q.n + 1); else if (q.n === profile.debts.length - 1) profile.debts.push(newDebt()); }
    b.parentElement.querySelectorAll('[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (beat) { clearTimeout(beat); beat = 0; } // changed their mind mid-reaction: react to the new choice
    next();
  }
});
$('back').addEventListener('click', back);
form.addEventListener('submit', (e) => { e.preventDefault(); next(); });

// ---------- pop-outs (native popover: Escape and outside click close them) ----------
function closePops() { document.querySelectorAll(':popover-open').forEach((p) => p.hidePopover()); }
function placePop(p) {
  const btn = document.querySelector(`[popovertarget="${p.id}"]:not([popovertargetaction="hide"])`);
  if (!btn) return;
  const b = btn.getBoundingClientRect(), m = 12;
  const w = p.offsetWidth, h0 = p.offsetHeight;
  const left = Math.min(Math.max(m, b.left + b.width / 2 - w / 2), innerWidth - w - m);
  const spaceBelow = innerHeight - b.bottom - 10 - m;
  const spaceAbove = b.top - 10 - m;
  // Prefer placing below the pill so lobby popouts never cover the card headline ("Grad Money Check").
  const goBelow = spaceBelow >= h0 || spaceBelow >= 170 || spaceBelow >= spaceAbove;
  const top = goBelow
    ? Math.min(b.bottom + 10, Math.max(m, innerHeight - Math.min(h0, Math.max(120, spaceBelow)) - m))
    : Math.max(m, b.top - 10 - h0);
  const availH = goBelow ? Math.max(120, innerHeight - top - m) : Math.max(120, b.top - 10 - m);
  p.style.left = left + 'px';
  p.style.top = top + 'px';
  p.style.maxHeight = Math.min(innerHeight - m * 2, availH) + 'px';
  p.style.transformOrigin = `${b.left + b.width / 2 - left}px ${goBelow ? 0 : h0}px`;
}
document.addEventListener('toggle', (e) => {
  const p = e.target;
  if (!p.matches?.('[popover]')) return;
  const btn = document.querySelector(`[popovertarget="${p.id}"]:not([popovertargetaction="hide"])`);
  btn?.setAttribute('aria-expanded', String(e.newState === 'open'));
  if (e.newState === 'open') placePop(p);
}, true);
addEventListener('resize', () => document.querySelectorAll(':popover-open').forEach(placePop));

// ---------- lobby -> questions -> result ----------
function showOnly(id) { for (const v of ['lobby', 'form-view', 'result-view']) $(v).hidden = v !== id; }
function startFlow() {
  editingFromResult = false;
  resetCat();
  stopMotion(); catRest();
  const go2 = () => { unrun($('lobby-card')); showOnly('form-view'); step = 0; renderStep(); flowIn(1, reduced() ? 0 : 380); focusQ(); idle(); };
  if (reduced() || document.hidden) return go2(); // hidden tabs run no frames, so the fade would never finish
  run($('lobby-card'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96) translateY(8px)' }], { duration: 260, easing: 'ease-in', fill: 'both' })
    .finished.then(go2, go2);
}
$('start').addEventListener('click', startFlow);
const fitLobbyCat = () => { if (!$('lobby').hidden) CatArt.fitOnEdge($('lobby-cat'), $('lobby-card').querySelector('.lobby-card')); };
mountCat($('lobby-cat'), 'peek'); fitLobbyCat();
addEventListener('resize', fitLobbyCat); document.fonts?.ready.then(fitLobbyCat);

function syncUi() { // answers may have changed in the result view or come from a demo: amounts become "I know the amount"
  for (const k of EXPENSES) { const s = ui.exp[k]; if (!s || (s.mode === 'help' ? Math.round(guideTotal(k, s.a)) : s.direct) !== profile.expenses[k]) ui.exp[k] = { mode: 'direct', a: {}, direct: profile.expenses[k] }; }
  if (!(profile.income.net_monthly > 0)) { Object.assign(inc, { mode: 'gross', gross: 0, res: null, failed: false }); inc.seq++; } // fresh start
  else if (inc.mode === 'gross' && (inc.res?.take_home ?? 0) !== profile.income.net_monthly) incFromProfile();
}
function editAnswers() { // from the result back to the cloud with section quick-jump
  editingFromResult = true;
  syncUi();
  stopMotion(); catRest();
  showOnly('form-view');
  step = 0; renderStep(); flowIn(1, 200); focusQ(); idle(); window.scrollTo(0, 0);
}
function startOver() { // a clean profile and the lobby
  editingFromResult = false; epfTouched = false;
  profile = blankProfile(); ui.exp = {}; Object.assign(inc, { mode: 'gross', gross: 0, deducts: true, res: null, failed: false }); inc.seq++;
  submitSeq++; explainSeq++; base = current = explain = null; // drop anything still in flight
  resetCat(); stopMotion(); catRest(); clearTimeout(idleTimer); unrun($('lobby-card'), $('cloud-wrap'));
  showOnly('lobby'); step = 0; renderStep(); fitLobbyCat();
  $('start').focus(); window.scrollTo(0, 0);
}
$('edit')?.addEventListener('click', editAnswers);

// Friendly 422 message: name the field and its question from the first error location, e.g. ["body","income","net_monthly"].
function invalidMessage(detail) {
  const loc = (Array.isArray(detail) && detail[0]?.loc || []).filter((x) => x !== 'body');
  const path = loc.slice(0, loc[0] === 'debts' ? 3 : 2).join('.');
  const i = qs.findIndex((q) => q.p === path || (q.kind === 'income' && loc[0] === 'income' && loc[1] === 'net_monthly'));
  const j = i >= 0 ? i : qs.findIndex((q) => q.sec === (loc[0] === 'tax_epf' ? 'tax' : loc[0]));
  if (j < 0) return t('errInvalid');
  const field = loc[0] === 'debts' ? 'f.debt.' + loc[2] : 'f.' + loc.slice(0, 2).join('.');
  const label = t(field);
  return label !== field ? t('errField', { f: label, n: j + 1 }) : t('errStep', { n: j + 1, s: t('step.' + qs[j].sec) });
}

function setBusy(on) {
  busy = on;
  const btn = $('next');
  btn.disabled = on;
  btn.setAttribute('aria-busy', String(on));
  $('next-label').textContent = on ? t('busy') : step === qs.length - 1 ? t('calc') : '';
}
async function submitProfile() {
  // Drop untouched zero-value placeholder debts before scoring so no RM0 dummy debt slider appears.
  profile.debts = profile.debts.filter((d) => d.balance > 0 || d.monthly_payment > 0 || d.missed_payments > 0);
  if (!profile.about.city || !profile.about.city.trim()) profile.about.city = 'Other';
  const fromLobby = $('form-view').hidden;
  const seq = ++submitSeq;
  explainSeq++; // anything still in flight belongs to the previous answers
  setBusy(true);
  $('lobby-error').hidden = true;
  let result;
  try {
    result = await api('/api/evaluate', profile);
  } catch (err) {
    if (seq !== submitSeq) return;
    setBusy(false);
    const msg = err.status === 422 ? invalidMessage(err.detail) : t('errServer');
    const box = $(fromLobby ? 'lobby-error' : 'form-error');
    box.textContent = msg; box.hidden = false;
    if (!fromLobby) { setCat('shock'); say(''); }
    return;
  }
  if (seq !== submitSeq) return; // a newer submission superseded this one
  base = result;
  setBusy(false);
  wi = {}; current = base; explain = null;
  resetAsk();
  closePops(); clearTimeout(idleTimer);
  if (!reduced() && !document.hidden) { // the last cloud (or the lobby card) drifts off before the result arrives (hidden tabs run no frames)
    const leaving = fromLobby ? $('lobby-card') : $('cloud-wrap');
    stopMotion();
    await run(leaving, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: fromLobby ? 'scale(.96)' : 'translate(40vw, -4vh) scale(.9)' }],
      { duration: fromLobby ? 260 : 800, easing: 'cubic-bezier(.5, 0, .75, .4)', fill: 'both' }).finished.catch(() => {});
    if (seq !== submitSeq) return;
  }
  stopMotion();
  unrun($('cloud-wrap'), $('lobby-card'));
  catRest();
  showOnly('result-view');
  setWiError(null);
  renderResult(true); renderWhatIf(); renderExplain();
  $('result-title').focus();
  window.scrollTo(0, 0);
  loadExplain();
}

// every looping animation rests while the tab is hidden
// The phone cloud stretches with its question, and its bumps stretch too: keep the text below the bumps
// by making the top and bottom padding a share of the final height (the content height does not depend on them).
const narrow = matchMedia('(max-width: 600px)');
function fitCloud() {
  const f = $('form'), s = f.style;
  if (!narrow.matches || CSS.supports('-webkit-mask-box-image', 'none')) { s.paddingTop = s.paddingBottom = ''; return; }
  const top = $('q-eyebrow'), nav = f.querySelector('.nav');
  const c = nav.offsetTop + nav.offsetHeight - top.offsetTop, H = Math.max(f.offsetWidth * 1.1, c / (1 - .34 - .1));
  s.paddingTop = Math.round(H * .34) + 'px'; s.paddingBottom = Math.round(H * .1) + 'px';
}
new ResizeObserver(() => { fitCloud(); fitCat(); }).observe($('form'));
addEventListener('resize', fitCat);
document.fonts?.ready.then(fitCat);
narrow.addEventListener('change', fitCloud);
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('paused', document.hidden));

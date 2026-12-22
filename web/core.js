'use strict';
// Grad Money Check frontend. Plain JS, no storage, nothing logged.

const STRINGS = {
  skip: 'Skip to content', title: 'Grad Money Check',
  subtitle: 'How safe is your money in your first years of work?',
  privacy: 'Nothing is stored. Your answers are only used to work out your score.',
  demo: 'Just looking? Try an example:',
  'persona.stable': 'Stable grad', 'persona.stretched': 'Stretched grad', 'persona.crisis': 'Grad in crisis',
  back: 'Back', next: 'Next', calc: 'See my score', busy: 'Working...',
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
  'o.further_study': 'Study further', 'o.travel': 'Travel', 'o.support_family': 'Support my family', 'o.retire': 'Retire comfortably',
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
  whatif: 'What if...?', whatifHint: 'Move a slider or flip a switch to see how the score would change. Nothing is saved.', reset: 'Reset',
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
  askStep1: 'Personalising your information', askStep2: 'Checking your numbers', askWorking: 'Working...',
  askOffline: 'Built-in answer written from your numbers. Live AI is off in this version.',
  askTry: 'Try asking', askUsed: 'From your result',
  'inc.deducts': 'My employer deducts EPF, SOCSO and EIS from my pay',
  'inc.row.gross': 'Salary before deductions', 'inc.row.epf': 'EPF (your share)', 'inc.row.socso': 'SOCSO', 'inc.row.eis': 'EIS',
  'inc.row.pcb': 'Monthly tax (PCB, estimate)', 'inc.row.net': 'Take-home pay',
  'inc.employer': 'Your employer also pays {n} a month into your EPF, on top of your salary.',
  'inc.assume': 'Assumes you are a Malaysian resident, single, with no bonus or other tax-free income. Your payslip may differ a little.',
  'inc.err': 'Could not work out your take-home pay. Check your connection, or choose "I only know my take-home".',
  'inc.src': 'Rates from:', 'inc.none': 'No EPF, SOCSO or EIS is taken off, so only income tax is estimated.', 'inc.zero': 'Enter your salary to see the breakdown.',
  'x.help': 'Help me work it out', 'x.total': 'About {n} a month',
  'x.rentHint': 'Include electricity, water and internet if you pay them.',
  'x.modes': 'How do you get around? Tick all that apply.',
  'x.mode.car': 'My own car', 'x.mode.bike': 'Motorbike', 'x.mode.grab': 'Grab or e-hailing', 'x.mode.public': 'LRT, MRT, bus or train',
  'x.carNote': 'Car loan repayments go under Debts, not here.',
  'x.petrol_week': 'Car petrol per week', 'x.toll_parking_month': 'Toll and parking per month', 'x.car_upkeep_month': 'Insurance, road tax and servicing per month (average)',
  'x.bike_petrol_week': 'Motorbike petrol per week', 'x.grab_rides_week': 'Grab rides per week', 'x.grab_fare': 'Average fare per ride',
  'x.public_days_week': 'Days per week you use public transport', 'x.public_fare_day': 'Cost per day, both ways',
  'x.meals_out_week': 'Meals you eat out or order in, per week', 'x.meal_cost': 'Average cost of one meal', 'x.groceries_week': 'Groceries for cooking at home, per week',
  'x.phone_plan': 'Mobile plan per month', 'x.home_internet': 'Home internet per month (your share)',
  'x.streaming': 'Video streaming', 'x.music': 'Music and apps', 'x.gym': 'Gym or sports', 'x.other_subs': 'Other subscriptions',
  disclaimer: 'Estimate only, not financial or tax advice.'
};

// band colours are CSS tokens (see tokens.css), so the bands follow the contrast settings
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
const GOALS = ['emergency_fund', 'clear_debt', 'buy_home', 'further_study', 'travel', 'support_family', 'retire'];
const SUBS = ['cashflow', 'debt', 'emergency', 'savings_rate', 'protection', 'tax_epf'];

const MAX_MONEY = 10000000; // same cap as the server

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

let step = 0; // index of the question cloud on screen (flow.js)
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
let askAvailable = true; // false when the server has no AI key: built-in answers are used

// where people live: every state and federal territory, grouped (the city is only shown back to the person, it never changes the score)
const CITIES = [
  ['Kuala Lumpur', ['Kuala Lumpur']], ['Putrajaya', ['Putrajaya']], ['Labuan', ['Labuan']],
  ['Selangor', ['Shah Alam', 'Petaling Jaya', 'Subang Jaya', 'Klang', 'Kajang', 'Puchong', 'Cyberjaya', 'Ampang', 'Rawang', 'Seri Kembangan', 'Bangi']],
  ['Johor', ['Johor Bahru', 'Iskandar Puteri', 'Skudai', 'Kulai', 'Batu Pahat', 'Muar', 'Kluang', 'Segamat', 'Pontian']],
  ['Penang', ['George Town', 'Bayan Lepas', 'Butterworth', 'Bukit Mertajam', 'Seberang Jaya', 'Batu Kawan']],
  ['Perak', ['Ipoh', 'Taiping', 'Teluk Intan', 'Sitiawan', 'Kampar', 'Lumut']],
  ['Negeri Sembilan', ['Seremban', 'Nilai', 'Port Dickson']],
  ['Melaka', ['Melaka City', 'Ayer Keroh', 'Alor Gajah']],
  ['Pahang', ['Kuantan', 'Temerloh', 'Bentong', 'Cameron Highlands']],
  ['Terengganu', ['Kuala Terengganu', 'Kemaman', 'Dungun']],
  ['Kelantan', ['Kota Bharu', 'Pasir Mas', 'Gua Musang']],
  ['Kedah', ['Alor Setar', 'Sungai Petani', 'Kulim', 'Langkawi']],
  ['Perlis', ['Kangar']],
  ['Sabah', ['Kota Kinabalu', 'Sandakan', 'Tawau', 'Lahad Datu', 'Keningau']],
  ['Sarawak', ['Kuching', 'Miri', 'Sibu', 'Bintulu', 'Sri Aman']]
];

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
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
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
  expFromProfile();
  incFromProfile();
  step = 0;
  submitProfile();
});
// No AI key on the server: the Ask card answers with the built-in answers (answers.js) instead.
api('/api/health').then((d) => { if (d?.ai_enabled === false) { askAvailable = false; showStarters(); } })
  .catch(() => { /* unknown: leave the card visible */ });
api('/api/personas').then((d) => { personas = Array.isArray(d) ? d : []; renderPersonas(); }).catch(() => { /* demo buttons simply stay hidden */ });


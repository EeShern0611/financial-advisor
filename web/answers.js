'use strict';
// Built-in answers for "Ask about your result" when live AI is off (no API key on the server).
// Hand-written answers, filled in the browser with the person's own numbers from the result on screen.
// No network, no storage, nothing logged. Never names a product, bank, insurer or fund; never promises an outcome.
// Only engine rules are quoted (data/rules.json, app/scoring.py); tests/test_answers_rules.py keeps RULES in step.
window.Answers = (() => {
  const RULES = {
    weights: { cashflow: 25, debt: 25, emergency: 20, protection: 15, savings_rate: 10, tax_epf: 5 },
    floor: 51,             // scoring.OVERRIDE_MIN_TOTAL
    emergencySafe: 6,      // thresholds.emergency_months.safe (PIDM, verified)
    debtSafe: 0.3,         // thresholds.debt_to_income.safe (PIDM, verified)
    highRate: 0.15         // scoring.HIGH_INTEREST_RATE
  };

  // ---------- text matching: lowercase, no punctuation, synonyms, plural stems, small typos ----------
  const SYN = {
    u: 'you', ur: 'your', r: 'are', y: 'why', wat: 'what', wut: 'what', wht: 'what', hw: 'how', abt: 'about', im: 'i am',
    pls: 'please', plz: 'please', thx: 'thanks', ty: 'thanks', tq: 'thanks', thank: 'thanks', tks: 'thanks',
    hi: 'hello', hey: 'hello', helo: 'hello', hii: 'hello', yo: 'hello', hai: 'hello',
    cc: 'credit card', kwsp: 'epf', lhdn: 'tax', hasil: 'tax', pcb: 'tax', perkeso: 'socso', takaful: 'insurance', insurans: 'insurance',
    salary: 'income', gaji: 'income', wage: 'income', paycheck: 'income', netflix: 'subscription', spotify: 'subscription',
    grab: 'transport', petrol: 'transport', makan: 'food', hse: 'house', mths: 'month', mth: 'month', mo: 'month', yr: 'year',
    rn: 'right now', bc: 'because', cuz: 'because', abit: 'a bit'
  };
  const stem = (w) => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y'
    : /(x|ch|sh|ss)es$/.test(w) ? w.slice(0, -2)
      : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  function norm(q) {
    const words = String(q).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
    const toks = words.flatMap((w) => (SYN[w] ?? w).split(' ')).map(stem);
    return { toks, str: ' ' + toks.join(' ') + ' ' };
  }
  function lev(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  // typos: 1 edit for words of 5+ letters, 2 for 8+, first letter must match; 4-letter words only a swapped pair ("hgih").
  // A word that is itself a keyword is never read as a typo of another one ("score" is not "store").
  const KNOWN = new Set();
  const near = (tok, kw) => {
    if (tok === kw) return true;
    if (KNOWN.has(tok) || tok[0] !== kw[0]) return false;
    if (kw.length === 4) return tok.length === 4 && [...tok].sort().join('') === [...kw].sort().join('') && [...tok].filter((c, i) => c !== kw[i]).length === 2;
    if (kw.length < 5 || tok.length < 4) return false;
    const d = kw.length >= 8 ? 2 : 1;
    return Math.abs(tok.length - kw.length) <= d && lev(tok, kw) <= d;
  };
  function hits(n, kw) {
    let s = 0;
    for (const [k, w] of kw) {
      if (k.includes(' ') ? n.str.includes(' ' + k + ' ') : n.toks.some((tk) => near(tk, k))) s += w;
    }
    return s;
  }
  const kws = (o) => Object.entries(o).map(([k, w]) => { const s = norm(k).toks.join(' '); if (!s.includes(' ')) KNOWN.add(s); return [s, w]; });

  // ---------- the person's numbers ----------
  const r1 = (n) => Math.round(n * 10) / 10;
  const pct = (x) => Math.round(x * 100) + '%';
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  function facts(p, res, whatIf) {
    const sc = res.score, inc = p.income.net_monthly + p.income.side_monthly;
    const exp = EXPENSES.map((k) => [k, p.expenses[k] || 0]);
    const expTotal = sum(exp.map((e) => e[1])), debtPay = sum(p.debts.map((d) => d.monthly_payment));
    const spending = expTotal + debtPay, missed = sum(p.debts.map((d) => d.missed_payments));
    const f = {
      p, sc, whatIf, total: Math.round(sc.total), band: sc.band, bandLabel: t('band.' + sc.band),
      income: inc, net: p.income.net_monthly, side: p.income.side_monthly, exp, expTotal, debtPay, spending,
      left: inc - spending, saving: p.savings.monthly_saving, liquid: p.savings.liquid,
      months: spending > 0 ? p.savings.liquid / spending : 0, rate: inc > 0 ? p.savings.monthly_saving / inc : 0,
      missed, actions: res.actions, problems: sc.problems
    };
    f.floored = f.left < 0 || missed > 0;
    f.sub = (k) => Math.round(sc.subscores[k] ?? 0);
    f.adds = (k) => r1((sc.subscores[k] ?? 0) * RULES.weights[k] / 100); // that part's share of the total, as the page's problem severity
    f.act = (code) => res.actions.find((a) => a.code === code);
    return f;
  }
  const stepText = (a) => t('a.' + a.code + (a.params?.count != null && STRINGS['a.' + a.code + '_n'] ? '_n' : ''), a.params);
  const ptsText = (a) => (a.delta <= 0 && a.shortfall_reduction > 0
    ? 'cuts your monthly shortfall by ' + fmt(a.shortfall_reduction)
    : 'takes your score from ' + Math.round(a.score_after + a.delta) + ' to ' + Math.round(a.score_after) + ' (' + r1(a.delta) + ' points less danger)');
  const subLine = (f, k) => t('sub.' + k) + ': ' + f.sub(k) + ' of 100';
  const partLine = (f, k) => t('sub.' + k).toLowerCase() + ' part scores ' + f.sub(k) + ' of 100';
  const monthsText = (m) => (m < 0.1 ? 'about ' + Math.round(m * 30) + ' day' + (Math.round(m * 30) === 1 ? '' : 's') : 'about ' + r1(m) + ' month' + (r1(m) === 1 ? '' : 's'));
  const yn = (b, y, n) => (b ? y : n);
  const actLine = (f, code, lead) => {
    const a = f.act(code);
    return a ? (lead || 'In your plan:') + ' "' + stepText(a) + '" ' + ptsText(a) + '.' : '';
  };
  const lines = (...xs) => xs.filter(Boolean).join('\n\n');

  // ---------- which plan step a question is about ----------
  const LEVERS = [
    ['catch_up_missed_payments', /\b(missed|miss|catch|late|overdue|arrear)\b/],
    ['claim_reliefs', /\b(relief|reliefs)\b/],
    ['file_tax', /\b(tax|file|filing)\b/],
    ['join_epf', /\b(epf)\b/],
    ['start_medical_cover', /\b(medical|hospital|health)\b/],
    ['start_accident_cover', /\b(accident)\b/],
    ['trim_rent', /\b(rent|housing|room|landlord)\b/],
    ['trim_food', /\b(food|eat|eating|meal|grocery|lunch|dinner)\b/],
    ['trim_transport', /\b(transport|car|toll|parking|motorbike|bike|bus)\b/],
    ['trim_phone_internet', /\b(phone|internet|wifi|mobile)\b/],
    ['trim_subscriptions', /\b(subscription|streaming|gym)\b/],
    ['trim_family_support', /\b(family|parent|mum|mom|dad)\b/],
    ['boost_income', /\b(income|raise|side|earn|promotion|job|part time)\b/],
    ['raise_saving', /\b(save|saving)\b/],
    ['trim_other', /\b(other|shopping|entertainment)\b/]
  ];
  const leverOf = (n) => LEVERS.find(([, re]) => re.test(n.str))?.[0];
  const SLIDER = { raise_saving: () => t('wi.saving'), boost_income: () => t('wi.net') };

  // ---------- intents (order breaks ties: specific first) ----------
  const I = [];
  const add = (id, kw, reply) => I.push({ id, kw: kws(kw), reply });

  add('privacy', { stored: 4, store: 4, storing: 4, data: 3, privacy: 4, private: 3, log: 3, logged: 4, cookie: 4, track: 3, tracking: 3, 'who can see': 4, sell: 2, share: 2, record: 2, saved: 2, delete: 2 }, (f) => ({
    text: lines('No. Nothing is stored. Your answers are only used to work out your score, and nothing is logged.',
      'This answer was put together inside your browser from the result already on your screen. Your question was not sent anywhere.',
      'Refresh or close the page and everything is gone.'),
    used: []
  }));

  add('advice', { advice: 4, advise: 4, adviser: 4, advisor: 4, 'financial advice': 4, trust: 2, accurate: 3, reliable: 3, legit: 3, real: 1, official: 2, guarantee: 3 }, () => ({
    text: lines('No. Estimate only, not financial or tax advice.',
      'The score comes from fixed rules applied to the numbers you typed in. It cannot see your full situation, and it cannot promise any result.',
      'For a big decision, speak to a licensed financial adviser. AKPK, which is listed under the official sources below, offers financial counselling.'),
    used: []
  }));

  add('invest', { invest: 4, investing: 4, investment: 4, stock: 4, share: 2, crypto: 4, bitcoin: 4, 'unit trust': 4, asb: 4, gold: 3, etf: 4, 'where to put': 3, 'fixed deposit': 3, bond: 3 }, (f) => {
    const hi = f.p.debts.filter((d) => d.annual_rate >= RULES.highRate);
    return {
      text: lines('I cannot recommend any investment, fund, stock or product, and this app does not rate them.',
        'What your own numbers say about the basics first: your emergency fund covers ' + monthsText(f.months) + ' of spending (this app counts ' + RULES.emergencySafe + ' months as fully safe), and ' +
        (hi.length ? 'you have debt charging ' + Math.round(Math.max(...hi.map((d) => d.annual_rate)) * 100) + '% a year.' : 'none of your debts is a high-interest one.') +
        ' Each month ' + (f.left >= 0 ? fmt(f.left) + ' is left after spending and debt payments.' : 'you are ' + fmt(-f.left) + ' short.'),
        'For investment choices, speak to a licensed adviser.'),
      used: ['sub:emergency', 'sub:debt', 'sub:cashflow']
    };
  });

  add('afford', { afford: 4, buy: 2, buying: 2, car: 2, house: 2, home: 2, property: 2, condo: 2, mortgage: 4, 'take a loan': 4, 'new loan': 4, 'car loan': 3, 'housing loan': 4, 'personal loan': 3, motorbike: 2, phone: 1, iphone: 2, laptop: 2, wedding: 2 }, (f, n) => {
    const what = /\b(car|motorbike)\b/.test(n.str) ? 'a vehicle' : /\b(house|home|property|condo|mortgage|housing)\b/.test(n.str) ? 'a home' : 'it';
    const room = Math.max(0, RULES.debtSafe * f.income - f.debtPay);
    return {
      text: lines('This app cannot say yes or no to buying ' + what + ', and it does not compare loans or lenders. Here is what your numbers show.',
        f.left > 0 ? 'After spending and debt payments you have ' + fmt(f.left) + ' left each month' + (f.saving ? ', and you save ' + fmt(f.saving) + ' of it' : '') + '. Any new monthly payment would come out of that.'
          : 'You already spend ' + (f.left < 0 ? fmt(-f.left) + ' more than you earn' : 'everything you earn') + ' each month, so a new payment would make the gap bigger and hold your score at ' + RULES.floor + ' or more.',
        'Your debt payments are ' + fmt(f.debtPay) + ', which is ' + pct(f.income > 0 ? f.debtPay / f.income : 0) + ' of your income. This app counts up to ' + pct(RULES.debtSafe) + ' as safe (PIDM debt service ratio), ' +
          (room > 0 ? 'so a new payment above about ' + fmt(room) + ' a month would push you past that.' : 'and you are already at or above it.'),
        'Any loan payment must at least cover the interest it adds each month, or the balance keeps growing. The score adds danger for that.',
        'Your emergency fund covers ' + monthsText(f.months) + ' of spending.'),
      used: ['sub:cashflow', 'sub:debt', 'sub:emergency']
    };
  });

  add('action', { 'what if': 3, 'if i': 2, drop: 2, points: 2, point: 2, 'how much': 1, lower: 1, reduce: 1, cut: 2, cancel: 2, stop: 1, 'score go': 2, change: 1, 'go down': 2, decrease: 2, 'more than': 1 }, (f, n) => {
    const code = leverOf(n);
    const a = code && f.act(code);
    if (a) {
      const from = a.params?.from != null && a.params?.to != null ? ' (from ' + fmt(a.params.from) + ' to ' + fmt(a.params.to) + ' a month)' : '';
      return {
        text: lines('"' + stepText(a) + '"' + from + ' ' + ptsText(a) + '. Effort: ' + t('effort.' + a.effort) + '.',
          'That number is for this step on its own. Steps do not simply add up, so check a mix with the "Try it yourself" sliders.'),
        used: ['act:' + a.code]
      };
    }
    if (code) {
      const done = { start_medical_cover: f.p.protection.has_medical, start_accident_cover: f.p.protection.has_accident, join_epf: f.p.tax_epf.epf_contributing, file_tax: f.p.tax_epf.tax_filed, claim_reliefs: f.p.tax_epf.reliefs_claimed.length > 0, catch_up_missed_payments: f.missed === 0 }[code];
      const cat = code.startsWith('trim_') ? code.slice(5) : null;
      const slider = cat ? t('f.expenses.' + cat) : SLIDER[code]?.();
      return {
        text: lines(done ? 'You already have that covered, so it is not a step in your plan.' : 'That change is not one of the steps in your plan, so there is no worked-out number for it here.',
          slider ? 'You can test it yourself: in "Try it yourself", move the "' + slider + '" slider' + (cat ? ' (under "' + t('r.moreSliders') + '")' : '') + ' and the score updates right away.' : ''),
        used: []
      };
    }
    return planList(f, 'Here is how much each step in your plan lowers your score:');
  });

  function planList(f, lead) {
    if (!f.actions.length) return { text: t(f.sc.total <= 25 ? 'noActionsLow' : 'noActionsHigh'), used: [] };
    return {
      text: lines(lead, f.actions.map((a, i) => (i + 1) + '. "' + stepText(a) + '" ' + ptsText(a) + '.').join('\n'),
        'Each number is for that step on its own. Together the change can be smaller or bigger.'),
      used: f.actions.map((a) => 'act:' + a.code)
    };
  }

  add('improve', { improve: 3, better: 2, '3 month': 3, 'three month': 3, '90 day': 3, quarter: 2, 'lower my score': 3, 'reduce my score': 3, 'get to low': 4, fix: 2, 'improve my score': 2, 'get better': 2, faster: 1 }, (f) => {
    if (!f.actions.length) return { text: t(f.sc.total <= 25 ? 'noActionsLow' : 'noActionsHigh'), used: [] };
    const top = f.actions.slice(0, 3);
    return {
      text: lines('A simple 3-month order, using the steps in your own plan:',
        top.map((a, i) => 'Month ' + (i + 1) + ': "' + stepText(a) + '" ' + ptsText(a) + '.').join('\n'),
        'Each number is for that step on its own, so the total change can differ. Nothing here is guaranteed: come back and check again with your new numbers.'),
      used: top.map((a) => 'act:' + a.code)
    };
  });

  add('missed', { missed: 4, miss: 3, late: 3, overdue: 4, arrear: 4, 'behind on': 4, 'catch up': 3 }, (f) => ({
    text: f.missed
      ? lines('You have ' + f.missed + ' missed payment' + (f.missed === 1 ? '' : 's') + ' across your debts: ' + f.p.debts.filter((d) => d.missed_payments).map((d) => t('o.' + d.kind) + ' ' + d.missed_payments).join(', ') + '.',
        'Any missed payment adds danger to your debt part and holds your total at ' + RULES.floor + ' or more, whatever the other parts say.',
        actLine(f, 'catch_up_missed_payments'))
      : 'You have no missed payments, so this rule does not touch your score. Any missed payment would hold the total at ' + RULES.floor + ' or more.',
    used: ['sub:debt', 'act:catch_up_missed_payments']
  }));

  add('debtorder', { avalanche: 4, snowball: 4, 'which debt': 4, 'pay first': 3, 'pay off first': 3, 'which loan': 4, order: 1, prioritise: 2, prioritize: 2 }, (f) => {
    if (!f.p.debts.length) return { text: 'You told us you have no debts, so there is nothing to order.', used: [] };
    const byRate = [...f.p.debts].sort((a, b) => b.annual_rate - a.annual_rate), bySize = [...f.p.debts].sort((a, b) => a.balance - b.balance);
    const nm = (d) => t('o.' + d.kind) + ' (' + fmt(d.balance) + ' at ' + r1(d.annual_rate * 100) + '%)';
    return {
      text: lines('Keep paying at least the minimum on every debt first, so nothing is missed.',
        'Avalanche: put any extra on the highest interest rate first. For you: ' + byRate.map(nm).join(', then ') + '. This usually costs the least interest.',
        f.p.debts.length > 1 ? 'Snowball: put any extra on the smallest balance first. For you: ' + bySize.map(nm).join(', then ') + '. This costs more interest but clears a debt sooner, which some people find easier to stick with.' : '',
        actLine(f, 'catch_up_missed_payments', 'You also have missed payments; in your plan:')),
      used: ['sub:debt']
    };
  });

  add('debt', { debt: 3, owe: 3, loan: 2, repay: 3, repayment: 3, interest: 3, ptptn: 3, 'credit card': 3, bnpl: 3, 'buy now pay later': 3, 'pay off': 3, 'how long': 2, installment: 2, instalment: 2, borrow: 2 }, (f) => {
    if (!f.p.debts.length) return { text: 'You told us you have no debts, so your ' + t('sub.debt') + ' part is 0 of 100.', used: ['sub:debt'] };
    const each = f.p.debts.map((d) => {
      const r = d.annual_rate / 12, int = d.balance * r;
      let time;
      if (d.balance <= 0) time = 'already cleared';
      else if (d.monthly_payment <= 0) time = 'no payment, so it never clears';
      else if (d.monthly_payment <= int) time = 'the payment does not cover the ' + fmt(int) + ' monthly interest, so this balance grows';
      else {
        const m = Math.ceil(r > 0 ? -Math.log(1 - r * d.balance / d.monthly_payment) / Math.log(1 + r) : d.balance / d.monthly_payment);
        time = 'cleared in about ' + m + ' months' + (m >= 24 ? ' (' + r1(m / 12) + ' years)' : '') + (int >= 1 ? ', paying about ' + fmt(int) + ' interest this month' : '');
      }
      return '- ' + t('o.' + d.kind) + ': ' + fmt(d.balance) + ' owed, ' + fmt(d.monthly_payment) + ' a month at ' + r1(d.annual_rate * 100) + '% a year' + (d.missed_payments ? ', ' + d.missed_payments + ' missed' : '') + '. At this pace: ' + time + '.';
    });
    const ratio = f.income > 0 ? f.debtPay / f.income : 0, hi = f.p.debts.some((d) => d.annual_rate >= RULES.highRate);
    return {
      text: lines('Your debts (time estimates assume the rate and payment stay the same):', each.join('\n'),
        'Together you pay ' + fmt(f.debtPay) + ' a month, ' + pct(ratio) + ' of your income. This app counts up to ' + pct(RULES.debtSafe) + ' as safe (PIDM debt service ratio). Your ' + partLine(f, 'debt') + '.',
        hi ? 'At least one debt charges ' + pct(RULES.highRate) + ' a year or more. Paying extra on the highest rate first (the "avalanche" way) usually saves the most interest.' : '',
        actLine(f, 'catch_up_missed_payments')),
      used: ['sub:debt', 'act:catch_up_missed_payments']
    };
  });

  add('emergency', { emergency: 3, 'emergency fund': 1, 'rainy day': 4, buffer: 3, cushion: 3, 'how many month': 3, 'lose my job': 4, 'job loss': 4, retrench: 4, 'lost my job': 4, fund: 1, 'how much should i have': 2 }, (f) => {
    const target = RULES.emergencySafe * f.spending, gap = Math.max(0, target - f.liquid);
    return {
      text: lines('You have ' + fmt(f.liquid) + ' you can reach now. You spend ' + fmt(f.spending) + ' a month (including debt payments), so that covers ' + monthsText(f.months) + '.',
        'This app counts ' + RULES.emergencySafe + ' months of spending as fully safe (PIDM guide). For you that is about ' + fmt(target) + (gap ? ', so you are ' + fmt(gap) + ' short.' : ', and you are already there.'),
        gap ? (f.saving > 0 ? 'At your current ' + fmt(f.saving) + ' a month, closing the gap would take about ' + Math.ceil(gap / f.saving) + ' months. Even one month of spending (' + fmt(f.spending) + ') is a useful first target.' : 'You are not saving anything each month right now, so the gap is not closing. Even a small fixed amount each month starts it.') : '',
        'Your ' + partLine(f, 'emergency') + '.'),
      used: ['sub:emergency', 'act:raise_saving']
    };
  });

  add('savings', { 'savings rate': 4, save: 2, saving: 2, 'how much should i save': 3, 'save more': 3, percent: 1, 'put aside': 3, 'set aside': 3 }, (f) => ({
    text: lines('You save ' + fmt(f.saving) + ' a month, which is ' + pct(f.rate) + ' of your ' + fmt(f.income) + ' income. Your ' + partLine(f, 'savings_rate') + '; a bigger share saved means a lower number.',
      f.left < f.saving ? 'Note: after spending and debt payments you have ' + (f.left >= 0 ? 'only ' + fmt(f.left) : 'nothing (you are ' + fmt(-f.left) + ' short)') + ' left, so saving ' + fmt(f.saving) + ' is not fully covered by income.' : 'After spending and debt payments you have ' + fmt(f.left) + ' left, so there is room for the ' + fmt(f.saving) + ' you save.',
      actLine(f, 'raise_saving')),
    used: ['sub:savings_rate', 'act:raise_saving']
  }));

  add('epf', { epf: 4, socso: 4, eis: 3, contribution: 2, contribute: 2, 'employer contribution': 3 }, (f, n) => ({
    text: lines('You told us you ' + yn(f.p.tax_epf.epf_contributing, 'are', 'are not') + ' contributing to EPF. In this score, EPF sits inside the ' + t('sub.tax_epf') + ' part, which has the smallest weight (' + RULES.weights.tax_epf + ' of 100). Your ' + partLine(f, 'tax_epf') + '.',
      actLine(f, 'join_epf'),
      /\b(socso|eis)\b/.test(n.str) ? 'The score does not look at SOCSO or EIS. PERKESO, listed under the official sources below, explains them.' : '',
      'This answer does not quote any contribution rate. If you used "Help me work it out" on the income step, those EPF, SOCSO and EIS lines came from the official rates; KWSP is listed under the official sources below.'),
    used: ['sub:tax_epf', 'act:join_epf']
  }));

  add('tax', { tax: 4, relief: 3, filing: 3, file: 2, 'e filing': 4, 'income tax': 4, refund: 2, borang: 3 }, (f) => {
    const rel = f.p.tax_epf.reliefs_claimed;
    return {
      text: lines('You told us you ' + yn(f.p.tax_epf.tax_filed, 'have', 'have not') + ' filed your income tax and have claimed ' + (rel.length ? rel.length + ' relief' + (rel.length === 1 ? '' : 's') + ' (' + rel.map((r) => t('o.' + r)).join(', ') + ')' : 'no reliefs') + '. Your ' + partLine(f, 'tax_epf') + ', out of a part weighted ' + RULES.weights.tax_epf + ' of 100.',
        actLine(f, 'file_tax'), actLine(f, 'claim_reliefs'),
        'Who must file, the income threshold and which reliefs you qualify for are set by LHDN; this app does not quote them. LHDN is listed under the official sources below.'),
      used: ['sub:tax_epf', 'act:file_tax', 'act:claim_reliefs']
    };
  });

  add('insurance', { insurance: 4, insure: 4, medical: 3, accident: 3, cover: 2, coverage: 3, hospital: 3, protection: 3, 'medical card': 4, protect: 2 }, (f) => {
    const m = f.p.protection.has_medical, a = f.p.protection.has_accident;
    return {
      text: lines('You told us you ' + yn(m, 'have', 'do not have') + ' medical cover and ' + yn(a, 'have', 'do not have') + ' accident cover. Your ' + partLine(f, 'protection') + ' (weight ' + RULES.weights.protection + ' of 100).',
        m && a ? 'With both, this part adds nothing to your danger.' : 'Without cover, one hospital bill or accident could wipe out your savings, which is why this part counts.',
        actLine(f, 'start_medical_cover'), actLine(f, 'start_accident_cover'),
        'Cover adds a monthly premium. This app does not recommend any insurer or plan.'),
      used: ['sub:protection', 'act:start_medical_cover', 'act:start_accident_cover']
    };
  });

  add('rent', { rent: 4, renting: 4, housing: 3, room: 2, landlord: 3, 'move out': 3, 'live with': 2, roommate: 3, 'move back': 3 }, (f) => {
    const rent = f.p.expenses.rent || 0, rank = [...f.exp].sort((x, y) => y[1] - x[1]).findIndex((e) => e[0] === 'rent') + 1;
    return {
      text: rent
        ? lines('Your rent or housing cost is ' + fmt(rent) + ' a month, ' + pct(f.income > 0 ? rent / f.income : 0) + ' of your ' + fmt(f.income) + ' income' + (rank === 1 ? ', your biggest expense.' : '.'),
          actLine(f, 'trim_rent') || 'Cutting rent is not one of the steps in your plan. You can test it with the "' + t('f.expenses.rent') + '" slider under "' + t('r.moreSliders') + '".',
          'Your ' + partLine(f, 'cashflow') + '.')
        : 'You put ' + fmt(0) + ' for rent or housing (' + t('o.' + f.p.about.living).toLowerCase() + '), so rent is not adding to your spending.',
      used: ['sub:cashflow', 'act:trim_rent']
    };
  });

  add('family', { family: 3, parent: 3, 'send home': 4, dependant: 3, dependent: 3, mum: 2, mom: 2, dad: 2, sibling: 2 }, (f) => ({
    text: lines('You send ' + fmt(f.p.expenses.family_support || 0) + ' a month to family' + (f.p.about.dependants ? ' and have ' + f.p.about.dependants + ' ' + (f.p.about.dependants === 1 ? 'person' : 'people') + ' depending on you' : '') + '. That is ' + pct(f.income > 0 ? (f.p.expenses.family_support || 0) / f.income : 0) + ' of your income.',
      actLine(f, 'trim_family_support') || 'It is not one of the steps in your plan. You can see its effect with the "' + t('f.expenses.family_support') + '" slider under "' + t('r.moreSliders') + '".'),
    used: ['sub:cashflow', 'act:trim_family_support']
  }));

  add('income', { income: 3, 'earn more': 4, 'side hustle': 4, 'side income': 4, 'part time': 3, raise: 2, promotion: 2, 'more money': 3, freelance: 3 }, (f) => ({
    text: lines('Your take-home pay is ' + fmt(f.net) + (f.side ? ' plus ' + fmt(f.side) + ' side income' : '') + ', ' + fmt(f.income) + ' a month in total.',
      actLine(f, 'boost_income'),
      'You can test any income with the "' + t('wi.net') + '" slider. Changing income also changes your saving in the same share, so your savings rate stays the same.'),
    used: ['sub:cashflow', 'act:boost_income']
  }));

  add('expenses', { breakdown: 3, categories: 3, category: 3, 'biggest expense': 4, 'where does my money go': 4, 'where my money go': 4, 'spend the most': 4, 'spend most': 4, expense: 2, expenses: 2 }, (f) => {
    const top = [...f.exp].filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]);
    return {
      text: lines('Your monthly expenses, biggest first (share of your ' + fmt(f.income) + ' income):',
        top.map(([k, v]) => '- ' + t('f.expenses.' + k) + ': ' + fmt(v) + ' (' + pct(f.income > 0 ? v / f.income : 0) + ')').join('\n') + (f.debtPay ? '\n- Debt payments: ' + fmt(f.debtPay) + ' (' + pct(f.income > 0 ? f.debtPay / f.income : 0) + ')' : ''),
        'In total ' + fmt(f.spending) + ' a month.'),
      used: ['sub:cashflow']
    };
  });

  add('cashflow', { 'cash flow': 4, cashflow: 4, overspend: 3, overspending: 4, spending: 2, spend: 2, budget: 2, 'left over': 3, 'money left': 3, 'end of month': 3, broke: 3, 'too much': 2, 'live within': 3, short: 1, income: 1 }, (f) => ({
    text: lines('Each month you take home ' + fmt(f.income) + (f.side ? ' (' + fmt(f.net) + ' pay + ' + fmt(f.side) + ' side income)' : '') + ' and spend ' + fmt(f.spending) + ': ' + fmt(f.expTotal) + ' on expenses and ' + fmt(f.debtPay) + ' on debt payments.',
      f.left < 0 ? 'That is ' + fmt(-f.left) + ' more than you earn, every month. The gap has to come from savings or borrowing, and it holds your score at ' + RULES.floor + ' or more.'
        : 'That leaves ' + fmt(f.left) + (f.saving ? ', and you save ' + fmt(f.saving) + ' of it, so ' + (f.left - f.saving >= 0 ? fmt(f.left - f.saving) + ' is unplanned.' : 'your saving is ' + fmt(f.saving - f.left) + ' more than what is left.') : '.'),
      'Spending takes ' + pct(f.income > 0 ? f.spending / f.income : 1) + ' of your income. Your ' + partLine(f, 'cashflow') + ' (weight ' + RULES.weights.cashflow + ' of 100).',
      (() => { const a = f.actions.find((x) => x.code.startsWith('trim_')); return a ? actLine(f, a.code, 'Best spending step in your plan:') : ''; })()),
    used: ['sub:cashflow']
  }));

  add('whatif', { slider: 4, 'try it yourself': 4, 'try it': 3, 'what if score': 4, 'what if work': 4, 'what if mean': 4, reset: 2, 'more to adjust': 4, 'real score': 3 }, (f) => ({
    text: lines('"Try it yourself" lets you move ' + t('wi.net') + ' and ' + t('wi.saving') + '. "' + t('r.moreSliders') + '" opens one slider per expense and per debt payment.',
      'The score updates as you move them. Your real score stays shown next to the what-if score, nothing is saved, and Reset puts everything back.',
      t('whatifNote'),
      f.whatIf ? 'Right now you have moved some sliders. Answers here always use your real answers, where your score is ' + f.total + '.' : ''),
    used: []
  }));

  add('howcalc', { calculate: 4, calculated: 4, calculation: 4, formula: 4, weight: 4, weighting: 4, computed: 4, method: 3, algorithm: 3, 'work out': 2, 'how does the score': 3, 'how is the score': 3, 'how do you': 1, part: 1, made: 1 }, (f) => ({
    text: lines('Your score is made of six parts. Each part scores 0 (safe) to 100 (danger), then they are weighted: ' +
      SUBS.slice().sort((a, b) => RULES.weights[b] - RULES.weights[a]).map((k) => t('sub.' + k) + ' ' + RULES.weights[k]).join(', ') + ' (out of 100).',
      'Spending more than you earn, or any missed payment, holds the total at ' + RULES.floor + ' or more.',
      'Your parts:\n' + SUBS.map((k) => '- ' + subLine(f, k) + ', adds ' + f.adds(k) + ' points').join('\n'),
      'Total: ' + f.total + ' out of 100, ' + f.bandLabel + '.'),
    used: SUBS.map((k) => 'sub:' + k)
  }));

  add('compare', { normal: 3, average: 3, compare: 3, compared: 3, 'other grad': 4, peer: 3, 'most people': 3, typical: 3, 'everyone else': 3 }, () => ({
    text: lines('This app has no data on other graduates, so it cannot compare you with them.',
      'It only compares your own numbers against fixed rules, the same rules for everyone.'),
    used: []
  }));

  add('goals', { goal: 4, goals: 4, target: 2, milestone: 4, 'house deposit': 4, 'buy home': 3, travel: 3, 'study further': 4 }, (f) => {
    const gs = (f.p.goals || []).filter(Boolean);
    if (!gs.length) {
      return {
        text: lines('You did not pick any specific goals in the check.',
          'Your numbers right now: ' + (f.left >= 0 ? fmt(f.left) + ' left each month' : fmt(-f.left) + ' monthly shortfall') + ', saving ' + fmt(f.saving) + ' a month, with ' + monthsText(f.months) + ' of emergency cover.',
          'You can add goals any time under "Edit answers".'),
        used: ['sub:cashflow', 'sub:savings_rate']
      };
    }
    const names = gs.map((g) => (STRINGS['o.' + g] ? t('o.' + g) : g)).join(', ');
    return {
      text: lines('Your listed goals: ' + names + '.',
        f.left < 0 ? 'Right now you are ' + fmt(-f.left) + ' short each month, so closing that gap comes before funding goals.'
          : 'You have ' + fmt(f.left) + ' left after spending and save ' + fmt(f.saving) + ' a month (' + fmt(f.saving * 12) + ' a year).',
        'Your emergency fund covers ' + monthsText(f.months) + ' of spending (6 months is the safe target).'),
      used: ['sub:cashflow', 'sub:savings_rate', 'sub:emergency']
    };
  });

  add('retire', { retire: 4, retirement: 4, pension: 3, 'old age': 3, 'financial freedom': 3, 'retire early': 4 }, (f) => ({
    text: lines('This score is about your first years of work, not retirement, so it cannot tell you if you are on track to retire.',
      'What it does check: you ' + yn(f.p.tax_epf.epf_contributing, 'are', 'are not') + ' contributing to EPF' + (f.p.goals.includes('retire') ? ', and you picked "' + t('o.retire') + '" as a goal' : '') + '.',
      actLine(f, 'join_epf'),
      'For retirement planning, speak to a licensed adviser; KWSP is listed under the official sources below.'),
    used: ['sub:tax_epf', 'act:join_epf']
  }));

  add('problem', { problem: 3, biggest: 2, worst: 3, hurting: 3, wrong: 3, weakest: 3, issue: 2, main: 1, 'biggest problem': 2, concern: 2, weakness: 3 }, (f) => {
    const p = f.problems[0];
    if (!p) return { text: t('noProblems') + ' Your score is ' + f.total + ' out of 100, ' + f.bandLabel + '.', used: SUBS.map((k) => 'sub:' + k) };
    const more = f.problems.slice(1, 3).map((x) => t('sub.' + x.code) + ' (adds ' + r1(x.severity) + ')');
    return {
      text: lines('Your biggest problem is ' + t('sub.' + p.code) + ': it scores ' + f.sub(p.code) + ' of 100 and adds ' + r1(p.severity) + ' points to your total of ' + f.total + '.',
        typeof problemText === 'function' ? problemText(p) : '',
        more.length ? 'Next: ' + more.join(', ') + '.' : ''),
      used: ['sub:' + p.code, ...f.problems.slice(1, 3).map((x) => 'sub:' + x.code)]
    };
  });

  add('first', { first: 3, start: 2, priority: 3, prioritise: 3, prioritize: 3, begin: 2, 'should i do': 3, 'what to do': 3, 'next step': 3, 'where to start': 3, 'do now': 3, recommend: 2, suggestion: 2, plan: 2, step: 1 }, (f) => {
    const [a, b] = f.actions;
    if (!a) return { text: t(f.sc.total <= 25 ? 'noActionsLow' : 'noActionsHigh'), used: f.problems.slice(0, 1).map((p) => 'sub:' + p.code) };
    return {
      text: lines('Start with "' + stepText(a) + '". It ' + ptsText(a) + '. Effort: ' + t('effort.' + a.effort) + '.',
        b ? 'Then "' + stepText(b) + '", which ' + ptsText(b) + '.' : '',
        'Your plan lists the best value first. Each number is for that step on its own.'),
      used: [a, b].filter(Boolean).map((x) => 'act:' + x.code)
    };
  });

  add('band', { band: 3, mean: 2, meaning: 2, 'score mean': 3, danger: 2, level: 2, critical: 2, moderate: 2, 'high danger': 3, 'low danger': 3, bad: 1, good: 1, ok: 1, okay: 1 }, (f) => {
    const lower = { Low: null, Moderate: 25, High: 50, Critical: 75 }[f.band];
    return {
      text: lines('Your score is ' + f.total + ' out of 100: ' + f.bandLabel + '. ' + t('bandMean.' + f.band),
        'The bands are 0 to 25 Low, 26 to 50 Moderate, 51 to 75 High and 76 to 100 Critical. Higher means more danger.',
        lower != null ? 'You are ' + r1(f.sc.total - lower) + ' points above the next safer band.' : 'You are already in the safest band.'),
      used: []
    };
  });

  add('why', { why: 2, 'why is my score': 2, 'my score': 2, score: 1, high: 1, low: 1, number: 1, 'so high': 1, 'so low': 1 }, (f) => {
    const parts = f.problems.slice(0, 3);
    const sumParts = r1(SUBS.reduce((s, k) => s + (f.sc.subscores[k] ?? 0) * RULES.weights[k] / 100, 0));
    return {
      text: lines('Your danger score is ' + f.total + ' out of 100, ' + f.bandLabel + '. It is the sum of six weighted parts.',
        parts.length ? 'The biggest parts:\n' + parts.map((p) => '- ' + t('sub.' + p.code) + ' adds ' + r1(p.severity) + ' points (that part scores ' + f.sub(p.code) + ' of 100)').join('\n') : t('noProblems'),
        f.floored ? 'Because ' + (f.left < 0 ? 'you spend more than you earn' : 'you have missed payments') + ', the total is held at ' + RULES.floor + ' or more' + (sumParts < RULES.floor ? '; your parts alone add up to ' + sumParts + '.' : '.') : '',
        f.actions[0] ? 'Your best first step: "' + stepText(f.actions[0]) + '", which ' + ptsText(f.actions[0]) + '.' : ''),
      used: [...parts.map((p) => 'sub:' + p.code), ...f.actions.slice(0, 1).map((a) => 'act:' + a.code)]
    };
  });

  add('help', { help: 3, 'what can you': 4, 'what can i ask': 4, 'what do you do': 4, 'how does this work': 3, 'who are you': 4, 'what are you': 4, bot: 2, ai: 2, chatgpt: 3, claude: 3 }, () => ({
    text: 'I answer questions about your result with pre-written answers filled in with your own numbers. Live AI is off in this version. You can ask about your score, your plan, cash flow, debt, your emergency fund, savings, protection, tax and EPF, or the what-if sliders.',
    used: [], chips: true
  }));

  add('thanks', { thanks: 3, appreciate: 3, helpful: 2, great: 1, cool: 1, nice: 1, awesome: 1 }, () => ({
    text: 'You are welcome. Ask another question any time, or try the "Try it yourself" sliders.', used: []
  }));

  add('greet', { hello: 3, morning: 2, afternoon: 2, evening: 2, 'good day': 2 }, () => ({
    text: 'Hello! Ask me anything about your result, for example:', used: [], chips: true
  }));

  // ---------- public ----------
  function match(question) {
    const n = norm(question);
    let best = null, bestScore = 0;
    for (const it of I) {
      let s = hits(n, it.kw);
      if (it.id === 'action' && s >= 2 && leverOf(n)) s += 2; // "score change if I raise my income" is about the step, not the topic
      if (s > bestScore) { best = it; bestScore = s; }
    }
    return bestScore >= 3 ? { intent: best, n } : { intent: null, n };
  }
  function suggestions(f, many) {
    const q = ['Why is my score ' + f.total + '?', 'What should I do first?', 'How long would my emergency fund last?', 'Is my data stored?'];
    return many ? [...q, 'How is the score calculated?', 'Can I afford a car loan?'] : q;
  }
  function reply(question, profile, result, whatIf) {
    const f = facts(profile, result, whatIf);
    const { intent, n } = match(question);
    if (!intent) {
      return { intent: 'unknown', used: [], chips: suggestions(f, true),
        text: 'I can answer questions about your score, your plan, cash flow, debt, your emergency fund, savings, protection, tax and EPF, and the what-if sliders. Try one of these:' };
    }
    const a = intent.reply(f, n);
    // only list plan steps that really are in this person's plan
    const used = [...new Set(a.used)].filter((u) => !u.startsWith('act:') || f.act(u.slice(4)));
    return { intent: intent.id, text: a.text, chips: a.chips ? suggestions(f, false) : null,
      used: used.map((u) => (u.startsWith('sub:') ? subLine(f, u.slice(4))
        : (() => { const x = f.act(u.slice(4)); return 'Plan step: ' + stepText(x) + ' (' + (x.delta <= 0 && x.shortfall_reduction > 0 ? t('shortfallPill', { n: fmt(x.shortfall_reduction) }) : t('points', { n: r1(x.delta) })) + ')'; })())) };
  }
  return { reply, match: (q) => match(q).intent?.id ?? 'unknown', suggestions: (profile, result) => suggestions(facts(profile, result, false), false), RULES };
})();

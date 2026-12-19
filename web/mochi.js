'use strict';
// Mochi the cat and the shared motion helpers. No storage, nothing logged, nothing sent anywhere.
// The cats are original flat 2D sticker drawings (static SVG strings below, no dynamic data in markup).
// Moods the page can pass: idle, coin (typing a money amount), happy, worry; also accepted: think, celebrate, shock, sleepy.
// Mochi only reacts to the person's own numbers. All art is aria-hidden; the words live in the bubble (a live region).

const Mochi = (() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const el = {};
  const MOODS = ['idle', 'happy', 'worry', 'coin', 'think', 'celebrate', 'shock', 'sleepy'];
  const SLEEP_MS = 20000, PEEK_MS = 1100;
  let timer = 0, peekTimer = 0, sleepTimer = 0, moodNow = 'idle', cur = '', buddyKey = '';
  let peeking = false, asleep = false, lastActive = performance.now();

  /* ---------- art: small helpers ---------- */
  // colours are CSS variables (cat.css) so the same drawing works for the orange tabby and the black cat, light and dark
  const LN = 'stroke="var(--cat-line)" stroke-linejoin="round" stroke-linecap="round"';
  const O = `${LN} stroke-width="4.5"`; // thick sticker outline
  const T = `${LN} stroke-width="2.6"`; // thin detail line
  const at = (x, y, inner, s = 1) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${inner}</g>`;
  const pad = (s = 1) => `<g transform="scale(${s})"><ellipse cy="1.6" rx="3.8" ry="3.2" fill="var(--cat-pink)"/><circle cx="-4.6" cy="-2.6" r="1.6" fill="var(--cat-pink)"/><circle cy="-4.8" r="1.6" fill="var(--cat-pink)"/><circle cx="4.6" cy="-2.6" r="1.6" fill="var(--cat-pink)"/></g>`;
  // a limb: dark outline stroke with the fill stroke on top (no filled shape needed)
  const tube = (d, fill, w = 11) => `<path d="${d}" fill="none" stroke="var(--cat-line)" stroke-width="${w + 4.5}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round"/>`;
  // symbols (?, !, Z) are drawn shapes, not text: white core, dark outline
  const mark = (d) => `<path d="${d}" fill="none" stroke="var(--cat-line)" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="var(--cat-line)"/><circle cx="${x}" cy="${y}" r="3.2" fill="#fff"/>`;
  const heart = (x, y, s, cls = '') => `<g class="fx ${cls}">${at(x, y, `<path d="M0 7C-11 0-8-8-3.8-8 -1.6-8 0-6.4 0-4.6 0-6.4 1.6-8 3.8-8 8-8 11 0 0 7Z" fill="#ff7b93" stroke="var(--cat-line)" stroke-width="2.2" stroke-linejoin="round"/>`, s)}</g>`;
  const spark = (x, y, s, cls = '') => `<g class="fx ${cls}">${at(x, y, `<path d="M0-8L2.4-2.4 8 0 2.4 2.4 0 8-2.4 2.4-8 0-2.4-2.4Z" fill="var(--coin)" stroke="var(--cat-line)" stroke-width="2" stroke-linejoin="round"/>`, s)}</g>`;
  const bit = (x, y, w, fill, cls) => `<g class="fx ${cls}">${at(x, y, `<rect x="${-w / 2}" y="-2.8" width="${w}" height="5.6" rx="1.8" fill="${fill}" stroke="var(--cat-line)" stroke-width="1.6"/>`)}</g>`;
  const zee = (x, y, s, cls) => `<g class="fx ${cls}">${at(x, y, mark('M0 0h8l-8 9h8'), s)}</g>`;

  const eyeDot = (x, y, big) => `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${big ? 4.7 : 3.9}" ry="${big ? 5.7 : 4.8}" fill="var(--cat-line)"/><circle cx="${x - 1.4}" cy="${y - 1.9}" r="1.5" fill="#fff"/></g>`;
  const eyesDot = (dx = 0, dy = 0, big = false) => `<g class="eyes">${eyeDot(60 + dx, 67 + dy, big)}${eyeDot(100 + dx, 67 + dy, big)}</g>`;
  const eyesJoy = '<g class="eyes" fill="none" stroke="var(--cat-line)" stroke-width="4" stroke-linecap="round"><path d="M52 69q8-11 16 0"/><path d="M92 69q8-11 16 0"/></g>';
  const eyesSleep = '<g class="eyes" fill="none" stroke="var(--cat-line)" stroke-width="4" stroke-linecap="round"><path d="M52 66q8 8 16 0"/><path d="M92 66q8 8 16 0"/></g>';
  const eyesCoin = ['60', '100'].map((x) => `<g class="coin"><circle cx="${x}" cy="67" r="10.5" fill="var(--coin)" stroke="var(--cat-line)" stroke-width="3"/><circle cx="${x}" cy="67" r="5.8" fill="none" stroke="var(--coin-edge)" stroke-width="1.9"/><path d="M${x - 6} 62l3-3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`).join('');
  const eyesWide = ['60', '100'].map((x) => `<circle cx="${x}" cy="67" r="8.2" fill="#fff" ${T}/><circle cx="${x}" cy="68" r="2.7" fill="var(--cat-line)"/>`).join('');
  const mouthIdle = `<path d="M80 76.2v2.4M80 78.6q-5 4.6-10.4 1.2M80 78.6q5 4.6 10.4 1.2" fill="none" ${T}/>`;
  const mouthOpen = `<path d="M80 76.2v2.4" fill="none" ${T}/><path d="M69 79q11 15 22 0Z" fill="var(--cat-mouth)"/><path d="M75 85.4q5-4.6 10 0q-5 3.4-10 0Z" fill="var(--cat-pink)"/><path d="M69 79q11 15 22 0Z" fill="none" ${T}/>`;
  const mouthWorry = `<path d="M80 76.2v1.6M70 87q5-5.4 10 0t10 0" fill="none" ${T}/>`;
  const mouthHmm = `<path d="M80 76.2v1.6M73 85q3.5-3 7 0t7 0" fill="none" ${T}/>`;
  const mouthSleep = `<path d="M80 76.2v1.4M75.5 80.4q4.5 4 9 0" fill="none" ${T}/>`;
  const mouthO = `<path d="M80 76.2v1.6" fill="none" ${T}/><ellipse cx="80" cy="85" rx="4.8" ry="6.2" fill="var(--cat-mouth)" ${T}/>`;
  const browsWorry = `<path d="M49 56l15-6M111 56l-15-6" fill="none" stroke="var(--cat-line)" stroke-width="3.4" stroke-linecap="round"/>`;
  const browsShock = `<path d="M48 52q10-7 20-2M112 52q-10-7-20-2" fill="none" stroke="var(--cat-line)" stroke-width="3.4" stroke-linecap="round"/>`;
  const sweat = `<g class="sweat"><path d="M134 42q-8 11 0 16q8-5 0-16Z" fill="#bfe8ff" ${T}/><path d="M131 52q0 3 2.4 4.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`;

  const ear = (flip) => {
    const m = (x) => (flip ? 160 - x : x);
    return `<g class="ear ${flip ? 'r' : 'l'}"><path d="M${m(34)} 56Q${m(32)} 26 ${m(42)} 15Q${m(46)} 12 ${m(51)} 15Q${m(67)} 24 ${m(76)} 40Z" fill="var(--cf)" ${O}/><path d="M${m(43)} 44Q${m(42)} 30 ${m(45)} 23Q${m(54)} 26 ${m(62)} 37Z" fill="var(--cat-pink)"/></g>`;
  };
  // the round chibi head with its tabby marks; `face` is the pose-specific eyes + mouth
  const head = (face, extra = '') => `<g class="head"><g class="hb">${ear(0)}${ear(1)}<ellipse cx="80" cy="66" rx="46" ry="38" fill="var(--cf)" ${O}/>`
    + '<path d="M80 30v9M69 32l2 8M91 32l-2 8M36 59l9 2M35 69l9 0M124 59l-9 2M125 69l-9 0" fill="none" stroke="var(--cs)" stroke-width="3.8" stroke-linecap="round"/>'
    + '<ellipse cx="80" cy="81" rx="19" ry="12" fill="var(--cw)"/><ellipse cx="45" cy="79" rx="8" ry="4.6" fill="var(--cat-blush)"/><ellipse cx="115" cy="79" rx="8" ry="4.6" fill="var(--cat-blush)"/>'
    + `<path d="M76.6 72h6.8l-3.4 4.2Z" fill="var(--cat-pink)" ${LN} stroke-width="2"/>${face}${extra}</g></g>`;
  const tail = `<g class="tail">${tube('M56 142C26 144 16 118 32 98', 'var(--cf)', 10)}<path d="M22 124l9 3M26 110l9 2" stroke="var(--cs)" stroke-width="3.4" stroke-linecap="round" fill="none"/></g>`;
  const paw = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="7.8" ry="6.4" fill="var(--cw)" ${O}/>`;
  const armDown = (x) => tube(`M${x} 114V136`, 'var(--cf)', 11) + paw(x, 141);
  const armsDown = armDown(62) + armDown(98);
  const body = (arms = armsDown) => '<g class="body"><path d="M52 143C50 115 62 98 80 98s30 17 28 45c0 8-12 12-28 12s-28-4-28-12Z" fill="var(--cf)" ' + O + '/>'
    + '<ellipse cx="80" cy="131" rx="14" ry="17" fill="var(--cw)"/><path d="M53 120l8 2M52 130l8 1M107 120l-8 2M108 130l-8 1" stroke="var(--cs)" stroke-width="3.4" stroke-linecap="round" fill="none"/>'
    + `<ellipse cx="53" cy="150" rx="11.5" ry="6.5" fill="var(--cw)" ${O}/><ellipse cx="107" cy="150" rx="11.5" ry="6.5" fill="var(--cw)" ${O}/>${arms}</g>`;
  const fist = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8.6" ry="8" fill="var(--cw)" ${O}/>${at(x, y, pad(0.72))}`;
  const shadow = '<ellipse class="gs" cx="80" cy="157" rx="42" ry="4" fill="var(--cat-shadow)"/>';

  // the pose library: each pose is the whole sitting cat (160 x 160), built from the pieces above
  const POSES = {
    idle: () => shadow + tail + body() + head(eyesDot() + mouthIdle),
    happy: () => shadow + tail + body(`${armDown(62)}<g class="wave">${tube('M98 118Q120 116 124 92', 'var(--cf)', 11)}${fist(124, 87)}</g>`) + head(eyesJoy + mouthOpen),
    worry: () => shadow + tail + body() + head(eyesDot(0, 1, true) + browsWorry + mouthWorry + sweat),
    coin: () => shadow + tail + body(`${armDown(62)}<g class="tap">${tube('M98 116Q112 122 114 136', 'var(--cf)', 11)}${paw(114, 141)}</g>`)
      + head(eyesCoin + mouthOpen) + spark(20, 40, 0.95, 's1') + spark(144, 34, 0.8, 's2') + spark(30, 104, 0.6, 's3'),
    think: () => shadow + tail + body() + head(eyesDot(-3, -3) + `<path d="M91 54q9-5 17-2" fill="none" stroke="var(--cat-line)" stroke-width="3.4" stroke-linecap="round"/>` + mouthHmm)
      + `<g class="chin">${tube('M104 128Q113 110 92 100', 'var(--cf)', 11)}<ellipse cx="90" cy="100" rx="9" ry="7.6" fill="var(--cw)" ${O}/></g>`
      + `<g class="fx q">${at(130, 6, mark('M0 9q0-9 9-9t9 8q0 6-9 9v3') + dot(9, 28), 0.9)}</g>`,
    celebrate: () => shadow + tail
      + body(`<g class="arm l">${tube('M64 116Q34 118 26 90', 'var(--cf)', 11)}${fist(26, 83)}</g><g class="arm r">${tube('M96 116Q126 118 134 90', 'var(--cf)', 11)}${fist(134, 83)}</g>`)
      + head(eyesJoy + mouthOpen)
      + heart(14, 44, 0.9, 'h1') + heart(148, 52, 0.8, 'h2') + heart(128, 12, 0.7, 'h3')
      + bit(36, 12, 12, '#7cc7ff', 'b1') + bit(70, 6, 11, 'var(--coin)', 'b2') + bit(100, 10, 11, '#8be0b0', 'b3') + bit(146, 22, 11, '#ff9fb1', 'b4'),
    shock: () => shadow + tail + body() + head(eyesWide + browsShock + mouthO)
      + `<g class="fx bang">${at(138, 8, mark('M0 0v14') + dot(0, 26), 0.95)}</g>`,
    sleepy: () => shadow + tail + body() + head(eyesSleep + mouthSleep) + zee(136, 38, 0.8, 'z1') + zee(146, 20, 1, 'z2'),
    // peek: only head and paws over a ledge (the edge of the card); shown briefly when the question changes
    peek: () => `<g class="rise"><g class="head"><g class="hb" transform="translate(0 14)">${ear(0)}${ear(1)}<ellipse cx="80" cy="66" rx="46" ry="38" fill="var(--cf)" ${O}/>`
      + '<path d="M80 30v9M69 32l2 8M91 32l-2 8M36 59l9 2M124 59l-9 2" fill="none" stroke="var(--cs)" stroke-width="3.8" stroke-linecap="round"/>'
      + `<ellipse cx="80" cy="81" rx="19" ry="12" fill="var(--cw)"/><path d="M76.6 72h6.8l-3.4 4.2Z" fill="var(--cat-pink)" ${LN} stroke-width="2"/>${eyesDot(4, 2)}${mouthIdle}</g></g>`
      + `<rect x="8" y="104" width="144" height="52" rx="14" fill="var(--cat-ledge)" ${O}/><path d="M22 112h30" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`
      + `<ellipse cx="56" cy="104" rx="13" ry="7.5" fill="var(--cw)" ${O}/><ellipse cx="104" cy="104" rx="13" ry="7.5" fill="var(--cw)" ${O}/><path d="M52 102v4M58 102v4M100 102v4M106 102v4" stroke="var(--cat-line)" stroke-width="2" stroke-linecap="round"/></g>`
  };

  // the small black cat: decorative only, never speaks. It rests on the top edge of the result card.
  const bEye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="5.8" fill="#ffd966" ${LN} stroke-width="2"/><ellipse cx="${x}" cy="${y + 0.5}" rx="1.9" ry="4.2" fill="var(--cat-line)"/><circle cx="${x - 1.6}" cy="${y - 2}" r="1.3" fill="#fff"/>`;
  const bEar = (flip) => { const m = (x) => (flip ? 120 - x : x); return `<g class="ear ${flip ? 'r' : 'l'}"><path d="M${m(26)} 52Q${m(24)} 20 ${m(33)} 8Q${m(37)} 5 ${m(42)} 8Q${m(55)} 16 ${m(62)} 34Z" fill="var(--cf)" ${O}/><path d="M${m(34)} 40Q${m(33)} 26 ${m(36)} 18Q${m(45)} 22 ${m(51)} 32Z" fill="var(--cat-pink)"/></g>`; };
  const BUDDY = {
    peek: (wide) => `<svg viewBox="0 0 120 64" class="k2 b-peek" aria-hidden="true" focusable="false"><g class="bhead">${bEar(0)}${bEar(1)}<ellipse cx="60" cy="58" rx="38" ry="32" fill="var(--cf)" ${O}/>`
      + (wide ? `<circle cx="45" cy="52" r="7.4" fill="#ffd966" ${T}/><circle cx="75" cy="52" r="7.4" fill="#ffd966" ${T}/><circle cx="46" cy="54" r="2.6" fill="var(--cat-line)"/><circle cx="74" cy="54" r="2.6" fill="var(--cat-line)"/>`
        : `<g class="eye">${bEye(45, 52)}</g><g class="eye">${bEye(75, 52)}</g>`)
      + `<path d="M56.6 61h6.8L60 65Z" fill="var(--cat-pink)"/><ellipse cx="33" cy="62" rx="6" ry="3.4" fill="var(--cat-blush)"/><ellipse cx="87" cy="62" rx="6" ry="3.4" fill="var(--cat-blush)"/></g>`
      + `<ellipse cx="34" cy="62" rx="11" ry="7" fill="var(--cf)" ${O}/><ellipse cx="86" cy="62" rx="11" ry="7" fill="var(--cf)" ${O}/><path d="M31 61v3M37 61v3M83 61v3M89 61v3" stroke="var(--cat-pink)" stroke-width="2" stroke-linecap="round"/>`
      + (wide ? `<path d="M110 20q-5 7 0 10q5-3 0-10Z" fill="#bfe8ff" ${T}/>` : '') + '</svg>',
    nap: () => `<svg viewBox="0 0 120 70" class="k2 b-nap" aria-hidden="true" focusable="false"><g class="loaf"><path d="M6 76C4 44 28 30 60 30S116 44 114 76Z" fill="var(--cf)" ${O}/>`
      + `<path d="M104 70C100 54 84 54 70 58" fill="none" stroke="var(--cat-line)" stroke-width="14.5" stroke-linecap="round"/><path d="M104 70C100 54 84 54 70 58" fill="none" stroke="var(--cf)" stroke-width="10" stroke-linecap="round"/></g>`
      + `<g class="bhead"><g transform="scale(.62) translate(10 14)">${bEar(0)}${bEar(1)}</g><ellipse cx="40" cy="50" rx="25" ry="19" fill="var(--cf)" ${O}/><path d="M28 50q5 5 10 0M47 50q5 5 10 0" fill="none" stroke="var(--cat-eyeclosed)" stroke-width="2.8" stroke-linecap="round"/><path d="M40.5 56h5.4l-2.7 3.2Z" fill="var(--cat-pink)"/></g>`
      + `${zee(88, 14, 0.7, 'z1')}${zee(100, 4, 0.9, 'z2')}</svg>`
  };

  /* ---------- DOM ---------- */
  const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" aria-hidden="true" focusable="false"';
  const cache = {};
  function node(key, markup) {
    if (!cache[key]) cache[key] = document.importNode(new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement, true);
    return cache[key].cloneNode(true);
  }
  const catNode = (name) => node('c:' + name, `${SVG_OPEN} class="k1 p-${name}"><g class="all">${POSES[name]()}</g></svg>`);
  const buddyNode = (name) => node('b:' + name, (name === 'nap' ? BUDDY.nap() : BUDDY.peek(name === 'peek-wide')).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

  function resultBand() {
    const rv = document.getElementById('result-view');
    if (!rv || rv.hidden) return null;
    const v = parseFloat(document.getElementById('dial')?.getAttribute('aria-valuenow'));
    return Number.isNaN(v) ? null : v <= 25 ? 'Low' : v <= 50 ? 'Moderate' : v <= 75 ? 'High' : 'Critical';
  }
  function poseOf(band) {
    if (peeking) return 'peek';
    let m = moodNow;
    if (m === 'happy' && band === 'Low') m = 'celebrate';
    else if (m === 'worry' && band === 'Critical') m = 'shock';
    if (asleep && (m === 'idle' || m === 'happy')) m = 'sleepy';
    return m;
  }
  function render() {
    if (!el.cat) return;
    const band = resultBand();
    const p = poseOf(band);
    if (p !== cur) { cur = p; el.cat.dataset.pose = p; el.cat.replaceChildren(catNode(p)); }
    renderBuddy(band);
  }
  // the black cat on the result card: asleep on Low, peeking on High, wide-eyed on Critical, absent otherwise
  function renderBuddy(band) {
    if (!el.buddy) return;
    const key = { Low: 'nap', High: 'peek', Critical: 'peek-wide' }[band] || '';
    if (key === buddyKey) return;
    buddyKey = key;
    el.buddy.replaceChildren(...(key ? [buddyNode(key)] : []));
    el.buddy.hidden = !key;
  }

  /* ---------- behaviour ---------- */
  function init() {
    el.root = document.getElementById('mochi');
    if (!el.root) return;
    el.cat = el.root.querySelector('.cat');
    el.say = document.getElementById('mochi-say');
    const card = document.getElementById('dial-card');
    if (card) { // decorative second cat, inside the result card so it travels with it
      el.buddy = document.createElement('div');
      el.buddy.className = 'buddy'; el.buddy.hidden = true; el.buddy.setAttribute('aria-hidden', 'true');
      card.append(el.buddy);
    }
    el.root.dataset.mood = 'idle';
    render();
    document.addEventListener('focusin', (e) => { look(e.target); wake(); });
    // activity only stamps a time; one timer checks it, so nothing runs while the page sits still
    ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, wake, { passive: true }));
    addEventListener('pointermove', () => { lastActive = performance.now(); }, { passive: true });
    document.addEventListener('visibilitychange', () => el.root.classList.toggle('paused', document.hidden));
    sleepTimer = setTimeout(checkSleep, SLEEP_MS);
  }
  function wake() {
    lastActive = performance.now();
    if (asleep) { asleep = false; render(); }
  }
  function checkSleep() {
    const idle = performance.now() - lastActive;
    if (idle >= SLEEP_MS) { if (!asleep && !document.hidden) { asleep = true; render(); } sleepTimer = setTimeout(checkSleep, SLEEP_MS); }
    else sleepTimer = setTimeout(checkSleep, SLEEP_MS - idle);
  }

  // the head turns a few pixels toward whatever the person is filling in
  function look(target) {
    if (!el.cat || !target || !target.getBoundingClientRect || !target.closest('#form')) return;
    const c = el.cat.getBoundingClientRect(), r = target.getBoundingClientRect();
    const dx = r.left + r.width / 2 - (c.left + c.width / 2), dy = r.top + r.height / 2 - (c.top + c.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    el.cat.style.setProperty('--lx', (dx / d * 3).toFixed(1) + 'px');
    el.cat.style.setProperty('--ly', (Math.min(1, dy / 240) * 2.5).toFixed(1) + 'px');
  }

  // mood only: used while typing, the words stay as they were
  function mood(m) {
    if (!el.root) return;
    moodNow = MOODS.includes(m) ? m : 'idle';
    el.root.dataset.mood = moodNow;
    render();
  }

  // mood plus words; the bubble pops only when the words really change
  function say(m, text) {
    if (!el.root) return;
    mood(m);
    if (text != null && text !== el.say.textContent) {
      el.say.textContent = text;
      el.say.classList.remove('pop'); void el.say.offsetWidth; el.say.classList.add('pop');
    }
  }

  // while a money amount is being typed the eyes turn into coins; when typing stops, settle() decides the reaction
  function typing(target, settle, delay = 800) {
    look(target);
    mood('coin');
    clearTimeout(timer);
    timer = setTimeout(settle, delay);
  }
  function later(fn, delay = 0) { clearTimeout(timer); timer = setTimeout(fn, delay); }

  // numbers count up with the same duration and easing as everything else on the page
  function count(node, to, format = (n) => String(Math.round(n)), dur = 600) {
    if (!node) return;
    const from = Number(node._v ?? 0);
    node._v = to;
    cancelAnimationFrame(node._raf);
    if (reduce.matches || from === to) { node.textContent = format(to); return; }
    const t0 = performance.now();
    const ease = (x) => 1 - Math.pow(1 - x, 4);
    const tick = (now) => {
      const x = Math.min(1, (now - t0) / dur);
      node.textContent = format(from + (to - from) * ease(x));
      if (x < 1) node._raf = requestAnimationFrame(tick);
    };
    node._raf = requestAnimationFrame(tick);
  }

  // replay a CSS entrance animation on an element (step changes); Mochi peeks over the card edge for a moment
  function enter(node, dir = 1) {
    if (!node || reduce.matches) return;
    node.style.setProperty('--dir', dir);
    node.classList.remove('enter'); void node.offsetWidth; node.classList.add('enter');
    peeking = true; render();
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => { peeking = false; render(); }, PEEK_MS);
  }

  // art for the pose sheet / tests: a fresh SVG node of one pose or of the black cat ('nap', 'peek', 'peek-wide')
  const art = (name) => (POSES[name] ? catNode(name) : buddyNode(name.replace('buddy:', '')));

  return { init, say, mood, typing, later, look, count, enter, reduce, art, poses: Object.keys(POSES) };
})();

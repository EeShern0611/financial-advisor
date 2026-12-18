'use strict';
// Mochi the cat and the shared motion helpers. No storage, nothing logged, nothing sent anywhere.
// Moods: idle, coin (typing a money amount), happy, worry. Mochi only reacts to the person's own numbers.

const Mochi = (() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const el = {};
  let timer = 0;

  const svg = `
<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <g class="tail"><path d="M88 104c22-4 30-22 20-34" fill="none" stroke="var(--cat-dark)" stroke-width="9" stroke-linecap="round"/></g>
  <g class="body">
    <ellipse cx="60" cy="100" rx="31" ry="21" fill="var(--cat-fur)"/>
    <ellipse cx="60" cy="106" rx="19" ry="13" fill="var(--cat-belly)"/>
    <ellipse cx="45" cy="117" rx="9" ry="5" fill="var(--cat-belly)"/><ellipse cx="75" cy="117" rx="9" ry="5" fill="var(--cat-belly)"/>
  </g>
  <g class="head">
    <g class="ears">
      <path class="ear l" d="M30 46L33 14L58 33Z" fill="var(--cat-fur)" stroke="var(--cat-dark)" stroke-width="2" stroke-linejoin="round"/>
      <path class="ear r" d="M90 46L87 14L62 33Z" fill="var(--cat-fur)" stroke="var(--cat-dark)" stroke-width="2" stroke-linejoin="round"/>
      <path class="ear-in l" d="M36 38L37 23L50 32Z" fill="var(--cat-pink)"/>
      <path class="ear-in r" d="M84 38L83 23L70 32Z" fill="var(--cat-pink)"/>
    </g>
    <ellipse cx="60" cy="58" rx="33" ry="28" fill="var(--cat-fur)" stroke="var(--cat-dark)" stroke-width="2"/>
    <path d="M60 31v9M52 33l2 8M68 33l-2 8" stroke="var(--cat-dark)" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="40" cy="66" rx="6" ry="4" fill="var(--cat-pink)" opacity=".55"/><ellipse cx="80" cy="66" rx="6" ry="4" fill="var(--cat-pink)" opacity=".55"/>
    <g class="face">
      <g class="eyes">
        <g class="e-normal">
          <g class="eye"><ellipse cx="46" cy="56" rx="5" ry="6" fill="var(--cat-ink)"/><circle cx="44.5" cy="53.8" r="1.8" fill="#fff"/></g>
          <g class="eye"><ellipse cx="74" cy="56" rx="5" ry="6" fill="var(--cat-ink)"/><circle cx="72.5" cy="53.8" r="1.8" fill="#fff"/></g>
        </g>
        <g class="e-coin">
          <g class="coin"><circle cx="45" cy="56" r="9.5" fill="var(--coin)" stroke="var(--coin-edge)" stroke-width="2"/><circle cx="45" cy="56" r="6" fill="none" stroke="var(--coin-edge)" stroke-width="1.2"/><path d="M45 51.5v9M42.5 53.6c0-1.6 5-1.6 5 0s-5 1.8-5 3.6 5 1.6 5 0" fill="none" stroke="var(--coin-edge)" stroke-width="1.3" stroke-linecap="round"/><path class="shine" d="M39 50l4-3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/></g>
          <g class="coin c2"><circle cx="75" cy="56" r="9.5" fill="var(--coin)" stroke="var(--coin-edge)" stroke-width="2"/><circle cx="75" cy="56" r="6" fill="none" stroke="var(--coin-edge)" stroke-width="1.2"/><path d="M75 51.5v9M72.5 53.6c0-1.6 5-1.6 5 0s-5 1.8-5 3.6 5 1.6 5 0" fill="none" stroke="var(--coin-edge)" stroke-width="1.3" stroke-linecap="round"/><path class="shine" d="M69 50l4-3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/></g>
        </g>
        <g class="e-happy" fill="none" stroke="var(--cat-ink)" stroke-width="3" stroke-linecap="round"><path d="M40 58q6-8 12 0"/><path d="M68 58q6-8 12 0"/></g>
      </g>
      <path class="brows" d="M38 51l12-5M82 51l-12-5" stroke="var(--cat-ink)" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M56.5 65h7l-3.5 4.2Z" fill="var(--cat-pink)" stroke="var(--cat-dark)" stroke-width="1" stroke-linejoin="round"/>
      <path class="m-smile" d="M52 71q4 5 8 0q4 5 8 0" fill="none" stroke="var(--cat-ink)" stroke-width="2.2" stroke-linecap="round"/>
      <path class="m-open" d="M53 71q7 11 14 0Z" fill="var(--cat-ink)"/>
      <path class="m-worry" d="M52 76q4-5 8 0q4-5 8 0" fill="none" stroke="var(--cat-ink)" stroke-width="2.2" stroke-linecap="round"/>
      <g stroke="var(--cat-dark)" stroke-width="1.6" stroke-linecap="round" opacity=".7"><path d="M30 64l-14-3M30 69l-14 3M90 64l14-3M90 69l14 3"/></g>
    </g>
    <path class="sweat" d="M96 36q-6 9 0 12q6-3 0-12Z" fill="#8fd3ff" stroke="#4aa3d8" stroke-width="1.2"/>
  </g>
</svg>`;

  function init() {
    el.root = document.getElementById('mochi');
    if (!el.root) return;
    el.cat = el.root.querySelector('.cat');
    el.say = document.getElementById('mochi-say');
    el.cat.innerHTML = svg;
    el.root.dataset.mood = 'idle';
    document.addEventListener('focusin', (e) => look(e.target));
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
  function mood(m) { if (el.root) el.root.dataset.mood = m; }

  // mood plus words; the bubble pops only when the words really change
  function say(m, text) {
    if (!el.root) return;
    el.root.dataset.mood = m;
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

  // replay a CSS entrance animation on an element (step changes)
  function enter(node, dir = 1) {
    if (!node || reduce.matches) return;
    node.style.setProperty('--dir', dir);
    node.classList.remove('enter'); void node.offsetWidth; node.classList.add('enter');
  }

  return { init, say, mood, typing, later, look, count, enter, reduce };
})();

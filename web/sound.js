'use strict';
// ---------- Sfx: every sound is synthesised here with the Web Audio API (no files, no network, nothing stored or logged) ----------
// Click family: soft glass ticks. Cat family: meows, trills, purrs and growls built from a pulse-like voice + two vocal-tract (bandpass) filters.
// The AudioContext only exists after the first user gesture. Everything goes: voice -> bus -> master (quiet) -> compressor (limiter).
(() => {
const AC = window.AudioContext || window.webkitAudioContext;
const MASTER = 0.22, CAT_DELAY = 0.12, CAT_GAP = 1500, CLICK_GAP = 45;
let ctx = null, chain = null, on = true;
let lastClick = -1e9, lastCat = -1e9;
const stats = { on: true, played: {}, cat: {}, muted: 0, dropped: 0, log: [] };

const rnd = (a = 0.04) => 1 + (Math.random() * 2 - 1) * a; // +-4 % by default, so no two ticks are identical
const sweep = (p, v, t, d, m = 1) => { p.setValueAtTime(v[0] * m, t); for (let i = 1; i < v.length; i++) p.linearRampToValueAtTime(v[i] * m, t + d * i / (v.length - 1)); };

// ---------- building blocks ----------
const noiseBufs = new WeakMap();
function noiseBuf(c) {
  if (!noiseBufs.has(c)) {
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBufs.set(c, b);
  }
  return noiseBufs.get(c);
}
function env(c, t, a, pk, d, hold = 0) { // attack a, hold, then an exponential fade of length d
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(pk, t + a);
  if (hold) g.gain.setValueAtTime(pk, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
  return g;
}
function tone(c, o, t, type, f0, f1, a, d, pk, hold = 0) { // one oscillator gliding f0 -> f1
  const os = c.createOscillator(), g = env(c, t, a, pk, d, hold), end = t + a + hold + d;
  os.type = type; os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(f1, end);
  os.connect(g).connect(o); os.start(t); os.stop(end + 0.02);
}
function hiss(c, o, t, a, d, pk, type, f, q, f1) { // filtered noise burst, optionally sweeping f -> f1
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = env(c, t, a, pk, d), end = t + a + d;
  s.buffer = noiseBuf(c); s.loop = true;
  b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
  if (f1) b.frequency.exponentialRampToValueAtTime(f1, end);
  s.connect(b).connect(g).connect(o); s.start(t, Math.random() * 0.5); s.stop(end + 0.02);
}
// a cat voice: sawtooth through two bandpass "formants" (F1 steady, F2 sweeps), vibrato fading in, a little breath noise on top
function meow(c, o, t, x) {
  const m = rnd(0.05), d = x.dur, f = x.f * m, a = x.att ?? 0.05, m2 = rnd(0.03);
  const out = env(c, t, a, x.pk, d * 0.55, d * 0.35 - a);
  out.connect(o);
  const src = c.createOscillator(); src.type = x.type || 'sawtooth'; sweep(src.frequency, x.p, t, d, f);
  const lfo = c.createOscillator(), ld = c.createGain();
  lfo.frequency.value = x.vib ?? 5.5; ld.gain.setValueAtTime(0, t); ld.gain.linearRampToValueAtTime(f * (x.vd ?? 0.025), t + d * 0.5);
  lfo.connect(ld).connect(src.frequency);
  [[x.f1, 5, 1.7], [x.f2, 7, 1.3]].forEach(([arr, q, gv]) => {
    const b = c.createBiquadFilter(), g = c.createGain();
    b.type = 'bandpass'; b.Q.value = q; sweep(b.frequency, arr, t, d, m2); g.gain.value = gv;
    src.connect(b).connect(g).connect(out);
  });
  const nz = c.createBufferSource(), nb = c.createBiquadFilter(), ng = c.createGain();
  nz.buffer = noiseBuf(c); nz.loop = true; nb.type = 'bandpass'; nb.Q.value = 3; sweep(nb.frequency, x.f2, t, d, m2); ng.gain.value = x.breath ?? 0.25;
  nz.connect(nb).connect(ng).connect(out);
  [src, lfo].forEach((n) => { n.start(t); n.stop(t + d + 0.05); }); nz.start(t, Math.random() * 0.5); nz.stop(t + d + 0.05);
  return d;
}
// purr / growl: a low pulse train (amplitude modulated at the purr rate) through a lowpass
function rumble(c, o, t, x) {
  const src = c.createOscillator(), lp = c.createBiquadFilter(), am = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
  const out = env(c, t, x.att, x.pk, x.dur - x.att, x.hold ?? 0);
  src.type = 'sawtooth'; sweep(src.frequency, x.p, t, x.dur, x.f);
  lp.type = 'lowpass'; lp.frequency.value = x.lp; lp.Q.value = x.q ?? 1.5;
  am.gain.value = 0.5; lfo.frequency.value = x.rate; depth.gain.value = 0.5; lfo.connect(depth).connect(am.gain);
  src.connect(lp).connect(am).connect(out).connect(o);
  [src, lfo].forEach((n) => { n.start(t); n.stop(t + x.dur + 0.05); });
  return x.dur;
}

// ---------- the sounds. Each takes (ctx, output, start time) and returns its length in seconds ----------
const V = {
  // click family
  click(c, o, t) { const p = rnd(); hiss(c, o, t, 0.002, 0.03, 0.55, 'bandpass', 3200 * p, 1.3); tone(c, o, t, 'sine', 1500 * p, 1150 * p, 0.003, 0.05, 0.4); return 0.08; },
  next(c, o, t) { const p = rnd(); hiss(c, o, t, 0.002, 0.03, 0.5, 'bandpass', 4400 * p, 1.3); tone(c, o, t, 'sine', 1700 * p, 2500 * p, 0.003, 0.07, 0.4); tone(c, o, t + 0.012, 'sine', 3400 * p, 4600 * p, 0.003, 0.05, 0.1); return 0.1; },
  back(c, o, t) { const p = rnd(); hiss(c, o, t, 0.002, 0.03, 0.5, 'bandpass', 2300 * p, 1.2); tone(c, o, t, 'sine', 1200 * p, 760 * p, 0.003, 0.07, 0.42); return 0.1; },
  toggle(c, o, t) { const p = rnd(); tone(c, o, t, 'triangle', 820 * p, 1250 * p, 0.003, 0.05, 0.45); tone(c, o, t + 0.035, 'sine', 1650 * p, 1650 * p, 0.003, 0.04, 0.22); hiss(c, o, t, 0.002, 0.02, 0.25, 'bandpass', 3000 * p, 1.2); return 0.1; },
  error(c, o, t) { const p = rnd(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(o);
    tone(c, lp, t, 'triangle', 392 * p, 380 * p, 0.01, 0.1, 0.4); tone(c, lp, t + 0.13, 'triangle', 294 * p, 280 * p, 0.01, 0.16, 0.4); return 0.32; },
  // cat family
  cheer(c, o, t) { // "mrrp": two rising rolled chirps, then a soft purr
    const roll = (at, f, up, d) => { const g = c.createGain(), l = c.createOscillator(), ld = c.createGain(); g.gain.value = 0.55; l.frequency.value = 26; ld.gain.value = 0.45; l.connect(ld).connect(g.gain);
      g.connect(o); meow(c, g, at, { f, dur: d, pk: 0.9, p: [0.85, 1, up], f1: [650, 800, 900], f2: [1200, 1900, 2300], att: 0.03, vib: 6, vd: 0.015, breath: 0.1 }); l.start(at); l.stop(at + d + 0.1); };
    roll(t, 520, 1.45, 0.2); roll(t + 0.22, 600, 1.55, 0.16);
    rumble(c, o, t + 0.34, { f: 95, p: [1, 1.05, 0.95], dur: 0.6, att: 0.12, pk: 0.5, lp: 380, rate: 25 }); return 0.95; },
  angry(c, o, t) { // low growl with a hiss on top
    rumble(c, o, t, { f: 82, p: [1, 0.9, 0.8], dur: 0.7, att: 0.08, hold: 0.25, pk: 1.1, lp: 650, q: 3, rate: 34 });
    hiss(c, o, t + 0.02, 0.1, 0.45, 0.4, 'highpass', 3800, 0.7); return 0.75; },
  shock(c, o, t) { // quick gasp, then a squeak
    hiss(c, o, t, 0.03, 0.06, 0.3, 'bandpass', 2400, 1.5, 3600);
    meow(c, o, t + 0.05, { f: 1200, dur: 0.17, pk: 0.8, p: [0.9, 1.35, 1.75, 1.45], f1: [1500, 1800, 2200, 2000], f2: [2800, 3300, 3700, 3300], att: 0.015, vib: 9, vd: 0.02, breath: 0.15, type: 'square' }); return 0.24; },
  cookie(c, o, t) { // crunch crunch, then a content "mm"
    [0, 0.07, 0.15].forEach((d, i) => hiss(c, o, t + d, 0.002, 0.025, 0.7 - i * 0.12, 'bandpass', (1800 + i * 500) * rnd(0.1), 1.4));
    rumble(c, o, t + 0.3, { f: 230, p: [1, 1.12, 1.02], dur: 0.42, att: 0.06, pk: 0.8, lp: 900, q: 4, rate: 6 }); return 0.75; },
  tongue(c, o, t) { // a wet little "blep" pop
    tone(c, o, t, 'sine', 380, 980, 0.004, 0.06, 0.7); hiss(c, o, t, 0.002, 0.025, 0.35, 'bandpass', 1300, 2.5);
    tone(c, o, t + 0.07, 'sine', 700, 330, 0.004, 0.07, 0.35); return 0.17; },
  sleep(c, o, t) { // one slow breath in and out with a faint purr under it
    hiss(c, o, t, 0.7, 0.8, 0.22, 'lowpass', 520, 0.8, 380);
    rumble(c, o, t + 0.2, { f: 70, p: [1, 1], dur: 1.5, att: 0.5, pk: 0.14, lp: 240, rate: 22 }); return 1.8; },
  puddle(c, o, t) { // a sad, falling meow
    return meow(c, o, t, { f: 480, dur: 0.95, pk: 0.9, p: [1.05, 1.3, 1.0, 0.7, 0.55], f1: [800, 760, 700, 620, 560], f2: [2100, 1900, 1500, 1200, 950], att: 0.09, vib: 5.5, vd: 0.04, breath: 0.2 }); },
  peek(c, o, t) { // a small curious "mew"
    return meow(c, o, t, { f: 760, dur: 0.3, pk: 0.8, p: [0.9, 1.25, 1.1, 0.95], f1: [800, 950, 900, 820], f2: [1900, 2800, 2500, 2100], att: 0.04, vib: 6.5, vd: 0.02, breath: 0.12 }); },
  bonk(c, o, t) { // cartoon bat on the head: a wooden "tok", a low thump, then a small wobbly rising "boing"
    const p = rnd();
    hiss(c, o, t, 0.001, 0.035, 0.8, 'bandpass', 1900 * p, 4); tone(c, o, t, 'triangle', 1100 * p, 760 * p, 0.002, 0.05, 0.5);
    tone(c, o, t, 'sine', 170, 52, 0.003, 0.2, 0.9);
    const b = t + 0.09, os = c.createOscillator(), g = env(c, b, 0.02, 0.35, 0.32), lfo = c.createOscillator(), ld = c.createGain();
    os.type = 'sine'; os.frequency.setValueAtTime(260 * p, b); os.frequency.exponentialRampToValueAtTime(620 * p, b + 0.36);
    lfo.frequency.value = 16; ld.gain.value = 40; lfo.connect(ld).connect(os.frequency);
    os.connect(g).connect(o); [os, lfo].forEach((n) => { n.start(b); n.stop(b + 0.4); }); return 0.5; }
};
// loudness balance per sound (measured with _render): ticks sit around 0.13 peak, cat voices 0.15-0.3, the sleep breath stays near 0.06
const TRIM = { click: 2.6, next: 2.6, back: 2.6, toggle: 2.3, error: 1, cheer: 1, angry: 0.52, shock: 0.55, cookie: 0.7, tongue: 1.4, sleep: 1, puddle: 0.8, peek: 0.75, bonk: 1.4 };
const voice = (c, bus, name, t) => { const g = c.createGain(); g.gain.value = TRIM[name]; g.connect(bus); return V[name](c, g, t); };
const CATS = ['cheer', 'angry', 'shock', 'cookie', 'tongue', 'sleep', 'puddle', 'peek', 'bonk'];

// ---------- the output chain ----------
function makeChain(c) {
  const master = c.createGain(), lim = c.createDynamicsCompressor();
  master.gain.value = MASTER;
  lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.12;
  master.connect(lim).connect(c.destination);
  return { master, bus: null, fresh() { if (!this.bus) { this.bus = c.createGain(); this.bus.connect(master); } return this.bus; } };
}
function ensure() { // lazily, from a user gesture
  if (!AC) return null;
  if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); chain = makeChain(ctx); }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
}
function silence() { // mute: drop everything that is playing right now, instantly
  if (!chain || !chain.bus) return;
  const b = chain.bus; chain.bus = null;
  b.gain.cancelScheduledValues(0); b.gain.value = 0; b.disconnect();
}

// ---------- public API ----------
function fire(name, delay = 0) {
  if (!on) { stats.muted++; return false; }
  const c = ensure();
  if (!c) return false;
  voice(c, chain.fresh(), name, c.currentTime + delay);
  stats.played[name] = (stats.played[name] || 0) + 1;
  if (stats.log.length < 300) stats.log.push(name);
  return true;
}
function play(name) { // click family; rate-limited so a mashed button stays a soft patter, not a buzz
  if (!V[name] || CATS.includes(name)) return false;
  const now = performance.now();
  if (now - lastClick < CLICK_GAP) { stats.dropped++; return false; }
  lastClick = now;
  return fire(name);
}
function cat(name) { // cat family; only after the click that caused it, and never two within 1.5 s
  if (!on || !CATS.includes(name) || !ctx) return false; // no gesture yet = no context = stay silent
  const now = performance.now();
  if (now - lastCat < CAT_GAP) { stats.dropped++; return false; }
  lastCat = now;
  stats.cat[name] = (stats.cat[name] || 0) + 1;
  return fire(name, CAT_DELAY);
}
function setOn(v) {
  on = !!v; stats.on = on;
  if (!on) silence(); else ensure();
  const b = document.getElementById('sound-toggle');
  if (b) b.setAttribute('aria-pressed', String(on));
  if (on) fire('toggle');
}

// ---------- hooks: one delegated listener for every control ----------
const kind = (el) => {
  if (el.id === 'next' || el.id === 'start') return 'next';
  if (el.id === 'back' || el.id === 'edit') return 'back';
  if (el.matches('[aria-pressed], .choice, label.chip, summary, input[type=checkbox], input[type=radio]')) return 'toggle';
  return 'click';
};
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('button, [role=button], summary, label.chip, input[type=checkbox], input[type=radio]');
  if (!el || el.disabled || el.closest('#sound-toggle')) return;
  ensure(); play(kind(el));
}, true);
document.addEventListener('change', (e) => { if (e.target.matches?.('select')) { ensure(); play('toggle'); } }, true);
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, ensure, { capture: true, passive: true, once: true }));
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {}); else if (on) ctx.resume().catch(() => {});
});
document.getElementById('sound-toggle')?.addEventListener('click', () => setOn(!on));

// ---------- offline test hook: renders one sound into a buffer and measures it (touches nothing live) ----------
async function render(name) {
  const sr = 44100, c = new OfflineAudioContext(1, sr * 3, sr), ch = makeChain(c);
  const dur = voice(c, ch.fresh(), name, 0), buf = await c.startRendering(), d = buf.getChannelData(0);
  let peak = 0, sum = 0, bad = 0, last = 0;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (!Number.isFinite(a)) { bad++; continue; } if (a > peak) peak = a; sum += a * a; }
  for (let i = d.length - 1; i >= 0; i--) if (Math.abs(d[i]) > peak * 0.02) { last = i; break; }
  const n = Math.min(d.length, Math.ceil((dur + 0.1) * sr));
  let s2 = 0; for (let i = 0; i < n; i++) s2 += d[i] * d[i];
  return { name, nan: bad, peak, rms: Math.sqrt(s2 / n), dur, audible: last / sr };
}

window.Sfx = { play, cat, setOn, stats, get on() { return on; }, names: [...Object.keys(V)], _render: render };
})();

'use strict';
// ---------- Sfx: the app's only sound is one button click (sfx/click.mp3, supplied by the project owner) ----------
// The AudioContext only exists after the first user gesture. The file is fetched and decoded once; every click plays a fresh
// BufferSource so rapid clicks overlap cleanly: source -> master -> compressor (limiter). Nothing is stored or logged.
(() => {
const AC = window.AudioContext || window.webkitAudioContext;
const MASTER = 0.6, CLICK_GAP = 45, SRC = 'sfx/click.mp3';
let ctx = null, master = null, buf = null, loading = null, on = true, lastClick = -1e9;
const getRaw = () => fetch(SRC).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); });
let raw = getRaw().catch(() => null); // fetched at page load (no gesture needed), decoded after the first gesture
const stats = { on: true, played: 0, muted: 0, dropped: 0, loaded: false };

function ensure() { // lazily, from a user gesture
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = MASTER;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.12;
    master.connect(lim).connect(ctx.destination);
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
  if (!buf && !loading) {
    loading = (raw || (raw = getRaw().catch(() => null))).then((a) => ctx.decodeAudioData(a)).then((b) => { buf = b; stats.loaded = true; })
      .catch(() => { loading = raw = null; }); // stay silent; the next click retries
  }
  return ctx;
}

function click() { // rate-limited so a label click and its inner input click count once
  if (!on) { stats.muted++; return false; }
  const c = ensure(), now = performance.now();
  if (!c) return false;
  if (!buf) { loading?.then(() => buf && click()); return false; } // first click can beat the decode: play it as soon as it is ready
  if (now - lastClick < CLICK_GAP) { stats.dropped++; return false; }
  lastClick = now;
  const s = c.createBufferSource();
  s.buffer = buf; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * 0.03;
  s.connect(master); s.start();
  stats.played++;
  return true;
}
function setOn(v) {
  on = !!v; stats.on = on;
  if (on) ensure();
  const b = document.getElementById('sound-toggle');
  if (b) b.setAttribute('aria-pressed', String(on));
  if (on) click();
}

// ---------- hooks: one delegated listener for every control ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('button, [role=button], summary, label.chip, input[type=checkbox], input[type=radio]');
  if (!el || el.disabled || el.closest('#sound-toggle')) return;
  click();
}, true);
document.addEventListener('change', (e) => { if (e.target.matches?.('select')) click(); }, true);
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, ensure, { capture: true, passive: true, once: true }));
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {}); else if (on) ctx.resume().catch(() => {});
});
document.getElementById('sound-toggle')?.addEventListener('click', () => setOn(!on));

window.Sfx = { setOn, stats, get on() { return on; } };
})();

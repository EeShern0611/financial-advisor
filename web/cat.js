'use strict';
// ---------- CatArt: an original cute cat in soft colour, built from parts (pose, eyes, mouth, cheeks, marks, prop) ----------
// Drawn for this project: a cream ginger-tabby blob with a thin warm outline and a tiny dark face.
// Every look shares one 120 x 120 box with the feet on the same line (y 114),
// so where the cat sits never depends on the look. fit*() put it physically on the cloud / card edge.
(() => {
const INK = '#3d302b', OUT = '#a27f6e', CREAM = '#fffaf2', GINGER = '#f4b46c', TINT = '#f6e6d4', PINK = '#f7a6b7', SVGNS = 'http://www.w3.org/2000/svg';
const LINE = 2.8; // the body outline, in 120-box units (about 1 px at phone size)
const FOOT = (114 + LINE / 2) / 120; // lowest outline pixel, as a share of the cat's height
const OVERLAP = 0.08; // the feet sink this share of the cat's height into the surface it sits on

// a hidden svg to measure cloud outlines in (outside every cloud, so cloned clouds keep working)
const defs = document.createElementNS(SVGNS, 'svg');
defs.setAttribute('aria-hidden', 'true'); defs.setAttribute('focusable', 'false');
defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
document.body.prepend(defs);

const p = (d, a = '') => `<path d="${d}" ${a}/>`;
const at = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
const dot = (x, y, r, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
const tube = (d, w = 10, fill = CREAM) => p(d, `stroke-width="${w}"`) + p(d, `stroke="${fill}" stroke-width="${w - 4.6}"`); // an outlined limb
const oval = (x, y, rx, ry, fill = CREAM, sw = 2.4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke-width="${sw}"/>`;
const hatch = (s) => `<g fill="${TINT}" stroke="none">${s}</g>`; // soft shading, flat colour
const thin = (s) => s.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+(w * 0.7).toFixed(2)}"`); // props and marks: lighter lines
// pink inner ear, from the ear tip; s mirrors it for the right ear
const ear = (x, y, s) => p(`M${x} ${y + 4}L${x + 9.5 * s} ${y + 11.5}L${x - 1.2 * s} ${y + 14}Z`, `fill="${PINK}" stroke="none"`);

// ---------- poses: silhouette + where the face, head and holding paws are ----------
const SIT = 'M24 74C20 60 24 48 33 43L35 29Q36 24 40 27L52 38C57 36 63 36 68 38L80 27Q84 24 85 29L87 43C96 48 100 60 96 74C94 80 91 83 88 85C95 93 97 104 95 114L25 114C23 104 25 93 32 85C29 83 26 80 24 74Z';
const sitParts = {
  d: SIT, face: [60, 64, 13], head: [24, 96, 26], stripes: [60, 41], ears: [37.5, 27, 82.5, 27],
  behind: tube('M92 109C105 112 112 101 108 92C106 88 102 88 101 91', 10, GINGER),
  front: p('M44 114C44 108 54 108 54 114M66 114C66 108 76 108 76 114', 'stroke-width="2.4"'),
  shade: hatch('<ellipse cx="60" cy="110" rx="24" ry="4.2"/>' + p('M36 84C46 92 74 92 84 84C74 88.5 46 88.5 36 84Z')),
  hold: [60, 98]
};
const POSES = {
  sit: sitParts,
  cheer: { ...sitParts, arms: tube('M34 88C27 80 21 70 18 61', 9.5) + tube('M86 88C93 80 99 70 102 61', 9.5), poms: true },
  jump: { ...sitParts, dy: -5, feet: oval(46, 110.6, 7.2, 3.4) + oval(74, 110.6, 7.2, 3.4),
    arms: tube('M31 89C22 86 15 79 11 70', 9.5) + tube('M89 89C98 86 105 79 109 70', 9.5) },
  lie: {
    d: 'M28 86C24 74 28 64 36 59L38 45Q39 40 43 43L54 53C58 52 62 52 66 53L77 43Q81 40 82 45L84 59C92 64 96 74 92 86C102 90 110 100 110 108C110 112 108 114 104 114L16 114C12 114 10 112 10 108C10 100 18 90 28 86Z',
    face: [60, 74, 12], head: [28, 92, 40], stripes: [60, 55], ears: [40, 43, 80, 43],
    behind: tube('M104 101C113 96 114 87 109 83', 9.5, GINGER),
    front: p('M18 114V110M24 114V110M96 114V110M102 114V110', 'stroke-width="2.2"'),
    shade: hatch('<ellipse cx="60" cy="110.5" rx="34" ry="3.6"/>' + p('M40 93C50 99 70 99 80 93C70 96.5 50 96.5 40 93Z'))
  },
  sleep: {
    d: 'M16 108C10 94 16 80 29 74L31 60Q32 55 36 58L46 67C50 66 54 66 58 67L67 58Q71 55 72 60L74 72C86 68 100 72 106 86C111 98 108 112 98 114L22 114C19 114 17 112 16 108Z',
    face: [44, 90, 9], head: [14, 74, 55], stripes: [44, 70], oneWhisker: true, ears: [33.5, 58, 69.5, 58],
    behind: tube('M100 112C108 112 112 106 110 100', 9.5, GINGER),
    front: p('M101 112C92 104.5 74 104 61 110.5', 'stroke-width="2.4"'),
    shade: hatch('<ellipse cx="66" cy="110.5" rx="30" ry="3.4"/>')
  },
  puddle: {
    under: p('M7 107.5C7 100 30 98 60 98C92 98 113 100 113 107.5C113 113.6 98 114 60 114C22 114 7 113.6 7 107.5Z', 'fill="#bfe3fa" stroke="#8cc8ec" stroke-width="2"')
      + p('M18 104Q30 101.5 42 102', 'stroke="#fff" stroke-width="2.4"'),
    d: 'M22 106C18 100 24 96 32 95C31 86 34 78 41 74L43 63Q44 59 48 62L56 69C60 68 64 68 68 69L76 62Q80 59 81 63L83 74C90 78 93 86 92 95C100 96 106 100 102 106C96 110 30 110 22 106Z',
    face: [62, 86, 11], head: [34, 92, 59], stripes: [62, 72], ears: [45.5, 61, 78.5, 61]
  },
  peek: {
    d: 'M24 92C20 78 24 66 33 61L35 47Q36 42 40 45L52 56C57 54 63 54 68 56L80 45Q84 42 85 47L87 61C96 66 100 78 96 92C93 102 80 106 60 106C40 106 27 102 24 92Z',
    face: [60, 82, 13], head: [24, 96, 44], stripes: [60, 59], ears: [37.5, 45, 82.5, 45],
    front: oval(40, 109.4, 9.5, 4.7) + oval(80, 109.4, 9.5, 4.7) + p('M38 114V111.5M42 114V111.5M78 114V111.5M82 114V111.5', 'stroke-width="1.8"')
  }
};

// ---------- faces ----------
const EYES = { // s: 1 = left eye, -1 = right eye (mirrors the slanted ones)
  dots: () => dot(0, 0, 3.4),
  happy: () => p('M-4.2 2.2Q0 -4.4 4.2 2.2', 'stroke-width="3.2"'),
  wide: () => '<circle r="5.4" fill="#fff" stroke-width="2.6"/>' + dot(0.6, 0.6, 2.7) + dot(1.6, -0.6, 0.9, '#fff'),
  angry: (s) => dot(0, 0, 3.2) + p(`M${-6 * s} -8.5L${4 * s} -4.5`, 'stroke-width="3"'),
  squeeze: (s) => p(`M${-4 * s} -4.2L${3.6 * s} 0L${-4 * s} 4.2`, 'stroke-width="3.2"'),
  sleepy: () => p('M-4.6 -.6Q0 3.8 4.6 -.6', 'stroke-width="3"'),
  sparkle: () => dot(0, 0, 4.3) + dot(-1.4, -1.5, 1.5, '#fff') + dot(1.6, 1.4, 0.8, '#fff'),
  spiral: () => p('M0 0a1.2 1.2 0 1 1 1.4 1.2a2.6 2.6 0 1 1 -3.6 -3a4 4 0 1 1 -1 5.6', 'stroke-width="1.9"'),
  side: () => dot(2.2, 1, 3.1) + p('M-4.6 -3.4H4.6', 'stroke-width="2.6"')
};
const W_MOUTH = 'M-6 -1Q-3 3.4 0 -.6Q3 3.4 6 -1';
const MOUTHS = {
  w: () => p(W_MOUTH, 'stroke-width="3"'),
  tongue: () => p('M-3.4 1.2Q-3.6 9.4 0 9.4Q3.6 9.4 3.4 1.2Z', `fill="${PINK}" stroke-width="2.6"`) + p(W_MOUTH, 'stroke-width="3"'),
  o: () => `<ellipse cy="1.8" rx="2.7" ry="3.3" fill="${INK}" stroke="none"/>`,
  flat: () => p('M-4 1.4H4', 'stroke-width="3"'),
  frown: () => p('M-5 3.4Q0 -1.6 5 3.4', 'stroke-width="3"'),
  yell: () => p('M-6.5 -2.5H6.5L8.5 11Q0 14 -8.5 11Z', `fill="${PINK}" stroke-width="3"`),
  open: () => p('M-6.2 -1.2H6.2Q6.2 8.6 0 8.6Q-6.2 8.6 -6.2 -1.2Z', `fill="${PINK}" stroke-width="3"`),
  wavy: () => p('M-7 1.5Q-5.2 -1 -3.5 1.5T0 1.5T3.5 1.5T7 1.5', 'stroke-width="2.6"')
};

// ---------- marks: flat coloured shapes, centred on 0 0, about 15 units across (no dark ink) ----------
const RED = '#ef5d63', GOLD = '#ffd04a', GOLD_D = '#eaa92a', BLUE = '#79a6de';
const MARKS = {
  vein: p('M-6.5 -2Q-2 -2 -2 -6.5M2 -6.5Q2 -2 6.5 -2M6.5 2Q2 2 2 6.5M-2 6.5Q-2 2 -6.5 2', `stroke="${RED}" stroke-width="3.6"`),
  sweat: p('M0 -7.5C3 -2.5 5.2 .6 5.2 3A5.2 5.2 0 0 1 -5.2 3C-5.2 .6 -3 -2.5 0 -7.5Z', 'fill="#8fcaf7" stroke="none"') + '<ellipse cx="-1.8" cy="2.6" rx="1.3" ry="2" fill="#fff" stroke="none"/>',
  heart: p('M0 6.5C-8.5 .5 -8.5 -6.5 -4 -6.5C-2 -6.5 -.6 -5.2 0 -3.4C.6 -5.2 2 -6.5 4 -6.5C8.5 -6.5 8.5 .5 0 6.5Z', 'fill="#ff8aa8" stroke="none"'),
  sparkle: p('M0 -7.5Q1 -1 7.5 0Q1 1 0 7.5Q-1 1 -7.5 0Q-1 -1 0 -7.5Z', `fill="${GOLD}" stroke="${GOLD_D}" stroke-width="1.2"`),
  star: p('M0 -7.5L2.2 -2.4L7.4 -2.3L3.4 1.1L4.7 6.3L0 3.4L-4.7 6.3L-3.4 1.1L-7.4 -2.3L-2.2 -2.4Z', `fill="${GOLD}" stroke="${GOLD_D}" stroke-width="1.2"`),
  glint: p('M0 -7Q.8 -.8 7 0Q.8 .8 0 7Q-.8 .8 -7 0Q-.8 -.8 0 -7Z', `fill="#fff3b0" stroke="${GOLD_D}" stroke-width="1.2"`) + dot(5.5, -5.5, 1.5, GOLD),
  zzz: p('M-7.5 -7.5H-1.5L-7.5 -1.5H-1.5M1.5 .5H7L1.5 6H7', `stroke="${BLUE}" stroke-width="2.8"`),
  excl: p('M0 -7.5V1.8', `stroke="${RED}" stroke-width="3.6"`) + dot(0, 6.2, 2.1, RED),
  question: p('M-3.6 -4.2Q-3.6 -8.2 0 -8.2Q4 -8.2 4 -4.6Q4 -1.8 0 -.4V2', `stroke="${BLUE}" stroke-width="3"`) + dot(0, 6.4, 1.9, BLUE),
  note: p('M-2.5 4.5V-6.5L5.5 -8.5V2.5', 'stroke="#a58be0" stroke-width="2.4"') + '<ellipse cx="-4.6" cy="4.8" rx="2.8" ry="2.2" fill="#a58be0" stroke="none"/><ellipse cx="3.4" cy="2.8" rx="2.8" ry="2.2" fill="#a58be0" stroke="none"/>',
  lines: p('M-6.5 -2L-2.5 1.5M0 -7V-1.5M6.5 -2L2.5 1.5', `stroke="${RED}" stroke-width="2.8"`),
  puff: p('M-7 4A3.2 3.2 0 0 1 -5 -1.6A4 4 0 0 1 2.6 -3.4A3.4 3.4 0 0 1 7 4Z', 'fill="#e9eef6" stroke="#b9c4d6" stroke-width="1.4"'),
  zap: p('M1.5 -7.5L-4.5 1H.8L-1.5 7.5L4.8 -1.2H-.4Z', `fill="${GOLD}" stroke="${GOLD_D}" stroke-width="1.2"`),
  crumb: '<circle cx="-3.6" cy="2.4" r="2.5" fill="#e2b06c" stroke="none"/><circle cx="3.4" cy="-2.6" r="2.1" fill="#e2b06c" stroke="none"/><circle cx="2.6" cy="5" r="1.6" fill="#d39a52" stroke="none"/>'
};

// ---------- props: held in front of the belly (paws over the sides) or worn ----------
const pom = (x, y, fill, edge) => {
  let d = '';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 8 : 12.5; d += (i ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1); }
  return p(d + 'Z', `fill="${fill}" stroke="${edge}" stroke-width="1.8"`) + p(`M${x - 5} ${y - 2}L${x + 3} ${y + 4}M${x - 2} ${y + 5}L${x + 5} ${y - 4}`, `stroke="${edge}" stroke-width="1.5"`);
};
const PROPS = {
  cookie: '<circle r="11.5" fill="#e2b06c" stroke-width="2.8"/>' + [[-4, -4], [3.5, -5], [4.5, 3], [-3.5, 4.5], [0, -.3]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="1.5" fill="#6b4226" stroke="none"/>`).join(''),
  coin: '<circle r="11.5" fill="#ffd24d" stroke-width="2.8"/><circle r="7.4" stroke="#c48a12" stroke-width="1.6"/>' + p('M-2.6 3.8V-3.8H.8Q3.2 -3.8 3.2 -1.5Q3.2 .8 .8 .8H-2.6M.6 .8L3.2 3.8', 'stroke="#a8740a" stroke-width="1.7"'),
  piggy: p('M-6 -8.6L-3.2 -14L.2 -9.6', 'fill="#f9b9c9" stroke-width="2.4"') + p('M-8 8.4V13M6 8.4V13', 'stroke-width="3"')
    + '<ellipse rx="14" ry="10.5" fill="#f9b9c9" stroke-width="2.8"/><ellipse cx="13.6" cy="1" rx="3.2" ry="3.9" fill="#f7a3b7" stroke-width="2.2"/>'
    + dot(6, -3, 1.5) + p('M-4.5 -7.6H2.5', 'stroke-width="2"'),
  calc: '<rect x="-10" y="-13" width="20" height="26" rx="3.5" fill="#e8edf5" stroke-width="2.8"/><rect x="-6.5" y="-9.5" width="13" height="6" rx="1" fill="#bfe3c9" stroke-width="1.6"/>'
    + [1, 5.5, 10].flatMap((y) => [-5, 0, 5].map((x) => dot(x, y, 1.35))).join(''),
  bag: p('M3 -6Q6 -15 12 -13Q9 -7 3 -6Z', 'fill="#6cc07a" stroke-width="2"') + p('M-11 -6H11L12.5 13H-12.5Z', 'fill="#a8dcb8" stroke-width="2.8"')
    + p('M-5 -6Q-5 -13.5 0 -13.5Q5 -13.5 5 -6', 'stroke-width="2.4"'),
  house: p('M-11 -3V13H11V-3', 'fill="#ffe7b3" stroke-width="2.8"') + p('M-15 -1L0 -14L15 -1Z', 'fill="#f08c6a" stroke-width="2.6"')
    + '<rect x="-3" y="4" width="6" height="9" fill="#b5835a" stroke-width="1.8"/>',
  scroll: p('M-11 -12H8Q12 -12 12 -8V12H-7Q-11 12 -11 8Z', 'fill="#fff6dc" stroke-width="2.6"') + p('M-6 -6H7M-6 -1H7M-6 4H3', 'stroke="#a9a08a" stroke-width="1.8"')
    + p('M-11 8Q-11 4 -7 4Q-4 4 -4 8Q-4 12 -7 12', 'stroke-width="2.2"'),
  pin: p('M0 14C-8 4 -10.5 0 -10.5 -3.5A10.5 10.5 0 0 1 10.5 -3.5C10.5 0 8 4 0 14Z', 'fill="#ff6b6b" stroke-width="2.8"') + '<circle cy="-3.5" r="3.8" fill="#fff" stroke-width="2"/>',
  heart: `<g transform="scale(1.55)">${MARKS.heart}</g>`,
  card: '<rect x="-14" y="-9.5" width="28" height="19" rx="3" fill="#7cc4ff" stroke-width="2.8"/>' + p('M-14 -4.5H14', 'stroke-width="3.6"')
    + '<rect x="-10" y="1" width="6" height="4.5" rx="1" fill="#ffd24d" stroke-width="1.4"/>',
  phone: '<rect x="-8.5" y="-14" width="17" height="28" rx="3.5" fill="#fff" stroke-width="2.8"/><rect x="-5.5" y="-10" width="11" height="17" rx="1" fill="#cfe6ff" stroke-width="1.6"/>' + p('M-2 10.5H2', 'stroke-width="2"'),
  car: p('M-14.5 5V-.5Q-14.5 -4 -10.5 -4L-6.5 -10.5H6.5L10.5 -4Q14.5 -4 14.5 -.5V5Z', 'fill="#ff9f5a" stroke-width="2.6"')
    + p('M-4.5 -8.4H4.5L7 -4.4H-7Z', 'fill="#cfe6ff" stroke-width="1.6"') + oval(-8, 6, 3.6, 3.6, '#fff', 2.4) + oval(8, 6, 3.6, 3.6, '#fff', 2.4)
};
const WORN = { // drawn on the body, placed from the pose's face / head
  cap: (P) => at(P.face[0], P.head[2] + 8, p('M-11 -1V6Q0 11 11 6V-1', 'fill="#34343c" stroke-width="2.6"') + p('M-21 -4L0 -12L21 -4L0 4Z', 'fill="#44444f" stroke-width="2.6"')
    + p('M0 -4Q12 -3 14 4V9', 'stroke="#f2c230" stroke-width="2"') + dot(14, 10.5, 2.2, '#f2c230')),
  medal: (P) => at(P.face[0], P.face[1] + 24, p('M-8 -10L0 2L8 -10', 'stroke="#3b82f6" stroke-width="3.4"') + '<circle cy="7.5" r="7" fill="#ffd24d" stroke-width="2.4"/>'
    + `<g transform="translate(0 7.5) scale(.5)">${MARKS.star}</g>`),
  bandage: (P) => at(P.head[0] + 16, P.head[2] + 19, '<g transform="rotate(-35)"><rect x="-11.5" y="-4.4" width="23" height="8.8" rx="4.4" fill="#f5d7b5" stroke-width="2.2"/>'
    + '<rect x="-3.6" y="-4.4" width="7.2" height="8.8" fill="#e9bf94" stroke="none"/>' + dot(-7, -1, 0.8, '#b88c62') + dot(7, 1, 0.8, '#b88c62') + '</g>'),
  umbrella: () => p('M104 102V12', 'stroke-width="3"') + p('M104 102Q104 108 99 108', 'stroke-width="3"')
    + `<g transform="rotate(8 84 14)">${p('M54 22Q58 1 84 -1Q110 1 114 22Q107 17 99 22Q92 16 84 22Q76 16 69 22Q61 17 54 22Z', 'fill="#7cc4ff" stroke-width="2.8"')}</g>`
    + oval(102.5, 92, 5.6, 4.6)
};

// ---------- looks: named presets (idle per question, reactions, result bands) ----------
const LOOKS = {
  hello: { eyes: 'dots', mouth: 'w' },
  peek: { pose: 'peek', eyes: 'dots', mouth: 'w' },
  tongue: { pose: 'lie', eyes: 'dots', mouth: 'tongue' },
  cheer: { pose: 'cheer', eyes: 'happy', mouth: 'open' },
  angry: { eyes: 'squeeze', mouth: 'yell' },
  shock: { pose: 'jump', eyes: 'wide', mouth: 'o' },
  cookie: { eyes: 'happy', mouth: 'w', prop: 'cookie' },
  sleep: { pose: 'sleep', eyes: 'sleepy', mouth: 'w', marks: ['zzz'] },
  puddle: { pose: 'puddle', eyes: 'spiral', mouth: 'wavy', marks: ['sweat'] },
  city: { eyes: 'dots', mouth: 'w', prop: 'pin' },
  grad: { eyes: 'happy', mouth: 'w', prop: 'cap' },
  home: { eyes: 'dots', mouth: 'w', prop: 'house' },
  family: { eyes: 'happy', mouth: 'w', prop: 'heart' },
  coin: { eyes: 'sparkle', mouth: 'w', prop: 'coin' },
  bonus: { eyes: 'happy', mouth: 'open', prop: 'coin', marks: ['glint'] },
  shop: { eyes: 'side', mouth: 'w', prop: 'bag' },
  basket: { eyes: 'dots', mouth: 'o', prop: 'bag' },
  commute: { eyes: 'dots', mouth: 'w', prop: 'car' },
  phone: { eyes: 'side', mouth: 'o', prop: 'phone' },
  card: { eyes: 'side', mouth: 'flat', prop: 'card', marks: ['sweat'] },
  think: { eyes: 'side', mouth: 'flat', prop: 'calc', marks: ['question'] },
  worry: { eyes: 'dots', mouth: 'frown', prop: 'calc', marks: ['sweat'] },
  sums: { eyes: 'side', mouth: 'o', prop: 'calc' },
  payday: { eyes: 'dots', mouth: 'flat', prop: 'coin', marks: ['sweat'] },
  missed: { eyes: 'wide', mouth: 'o', prop: 'scroll', marks: ['excl'] },
  piggy: { eyes: 'happy', mouth: 'w', prop: 'piggy' },
  saver: { eyes: 'sparkle', mouth: 'w', prop: 'piggy', marks: ['heart'] },
  epf: { eyes: 'happy', mouth: 'w', prop: 'coin', marks: ['heart'] },
  tax: { eyes: 'dots', mouth: 'o', prop: 'scroll' },
  reliefs: { eyes: 'side', mouth: 'flat', prop: 'scroll', marks: ['question'] },
  medical: { eyes: 'dots', mouth: 'flat', prop: 'bandage' },
  umbrella: { eyes: 'dots', mouth: 'w', prop: 'umbrella' },
  goal: { eyes: 'sparkle', mouth: 'open', prop: 'medal', marks: ['star'] }
};
const BY_QUESTION = {
  'about.city': 'city', 'about.months_since_graduation': 'grad', 'about.living': 'home', 'about.dependants': 'family',
  income: 'coin', 'income.side_monthly': 'bonus',
  'exp.rent': 'home', 'exp.food': 'shop', 'exp.transport': 'commute', 'exp.phone_internet': 'phone',
  'exp.subscriptions': 'card', 'exp.family_support': 'family', 'exp.other': 'basket',
  gate: 'think', 'debt.kind': 'card', 'debt.balance': 'worry', 'debt.annual_rate': 'sums', 'debt.monthly_payment': 'payday',
  'debt.missed_payments': 'missed', more: 'think',
  'savings.liquid': 'piggy', 'savings.monthly_saving': 'saver',
  'tax_epf.epf_contributing': 'epf', 'tax_epf.tax_filed': 'tax', 'tax_epf.reliefs_claimed': 'reliefs',
  'protection.has_medical': 'medical', 'protection.has_accident': 'umbrella', goals: 'goal'
};
const BY_BAND = { Low: 'cheer', Moderate: 'cookie', High: 'angry', Critical: 'puddle' };
// reaction effects: drawn marks that pop beside the cat (never Unicode emoji)
const FX = { cheer: ['sparkle', 'note', 'heart', 'star'], angry: ['vein', 'zap', 'puff', 'excl'], shock: ['excl', 'sweat', 'lines', 'question'],
  cookie: ['heart', 'crumb', 'sparkle', 'note'], tongue: ['note', 'sparkle', 'heart', 'glint'] };
// fixed slots beside the head, as [x from the cat's centre, y from its top] in cat heights; mirrored with the side
const SLOTS = [[0.15, -0.17], [0.4, 0.09], [0.64, 0.3], [0.7, 0.54]];

const resolve = (o) => {
  const base = typeof o === 'string' ? { look: o } : { ...o };
  const look = LOOKS[base.look] ? base.look : 'hello';
  return { pose: 'sit', cheeks: true, marks: [], ...LOOKS[look], ...base, look };
};

function draw(o) {
  const P = POSES[o.pose] || POSES.sit, [fx, fy, fw] = P.face, [hl, hr, ht] = P.head;
  const eye = EYES[o.eyes] || EYES.dots, mouth = MOUTHS[o.mouth] || MOUTHS.w;
  const whisk = `M${hl - 12} ${fy - 2}L${hl - 4} ${fy}M${hl - 12} ${fy + 6}L${hl - 4} ${fy + 5}`
    + (P.oneWhisker ? '' : `M${hr + 12} ${fy - 2}L${hr + 4} ${fy}M${hr + 12} ${fy + 6}L${hr + 4} ${fy + 5}`);
  const [sx, sy] = P.stripes, [elx, ely, erx, ery] = P.ears;
  const face = `<g class="cat-face" stroke="${INK}">`
    + (o.cheeks ? `<ellipse cx="${fx - fw - 8}" cy="${fy + 7}" rx="5.4" ry="3.4" fill="${PINK}" opacity=".8" stroke="none"/><ellipse cx="${fx + fw + 8}" cy="${fy + 7}" rx="5.4" ry="3.4" fill="${PINK}" opacity=".8" stroke="none"/>` : '')
    + at(fx - fw, fy, eye(1)) + at(fx + fw, fy, eye(-1)) + at(fx, fy + 6, mouth()) + '</g>';
  const prop = o.prop && thin(WORN[o.prop] ? WORN[o.prop](P)
    : PROPS[o.prop] && P.hold ? at(P.hold[0], P.hold[1] - 1, `<g transform="scale(1.12)">${PROPS[o.prop]}</g>`) + oval(P.hold[0] - 13, P.hold[1] + 2, 5.6, 4.6, CREAM, 3.4) + oval(P.hold[0] + 13, P.hold[1] + 2, 5.6, 4.6, CREAM, 3.4) : '');
  const spots = { tr: [hr - 4, ht - 4], tl: [hl + 4, ht - 4], r: [hr + 8, fy - 22], l: [hl - 8, fy - 22] };
  const marks = o.marks.map((m, i) => { const [x, y] = spots[['tr', 'tl', 'r', 'l'][i % 4]]; return MARKS[m] ? at(x, y, MARKS[m]) : ''; }).join('');
  const body = (P.behind || '') + p(P.d, `fill="${CREAM}"`)
    + (P.shade || '') + ear(elx, ely, 1) + ear(erx, ery, -1)
    + p(`M${sx - 5} ${sy}l1 6M${sx} ${sy - 1}v7M${sx + 5} ${sy}l-1 6`, `stroke="${GINGER}" stroke-width="3.6"`)
    + p(P.d, `fill="none"`) + p(whisk, 'stroke-width="1.8"') + (P.front || '') + face + (P.arms || '')
    + (P.poms ? pom(15, 54, '#ffd95a', '#e3a93a') + pom(105, 54, '#ffb3cc', '#e588a6') : '') + prop;
  return (P.under || '') + (P.feet || '') + (P.dy ? `<g transform="translate(0 ${P.dy})">${body}</g>` : body) + (marks && `<g class="cat-marks">${marks}</g>`);
}

function render(opts) {
  const o = resolve(opts || {}), svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('class', 'cat-svg');
  svg.setAttribute('focusable', 'false');
  if (o.label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.label); } else svg.setAttribute('aria-hidden', 'true');
  svg.dataset.look = o.look;
  svg.innerHTML = `<g stroke="${OUT}" stroke-width="${LINE}" stroke-linecap="round" stroke-linejoin="round" fill="none">${draw(o)}</g>`;
  return svg;
}
// swap the cat in a container with a quick 120 ms crossfade (nothing happens when the look is the same)
function mount(el, opts) {
  if (!el) return;
  const o = resolve(opts || {}), key = JSON.stringify(o);
  if (el.dataset.look === key) return;
  el.dataset.look = key; el.dataset.pose = o.look;
  const old = [...el.querySelectorAll(':scope > svg')], svg = render(o);
  el.append(svg);
  if (!old.length) return;
  const done = () => old.forEach((s) => s.remove());
  if (document.hidden || !el.isConnected) return done();
  old.forEach((s) => s.classList.add('cat-old'));
  svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
  Promise.all(old.map((s) => s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).finished)).then(done, done);
}
function forQuestion(q) {
  if (!q) return 'hello';
  const key = q.kind === 'expense' ? 'exp.' + q.cat : q.p ? q.p.replace(/^debts\.\d+\./, 'debt.') : q.kind;
  return BY_QUESTION[key] || 'hello';
}
const forReaction = (pose) => (LOOKS[pose] ? pose : 'hello');
const forBand = (band) => BY_BAND[band] || 'cookie';
function fxMarks(pose, hv, n) { // n different marks for a reaction, chosen from the answer's hash
  const pool = FX[pose] || FX.tongue;
  return Array.from({ length: Math.min(n, pool.length, SLOTS.length) }, (_, i) => pool[(hv + i) % pool.length]);
}
function markSvg(name) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '-10 -10 20 20'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<g stroke="${OUT}" stroke-linecap="round" stroke-linejoin="round" fill="none">${MARKS[name] || ''}</g>`;
  return svg;
}

// ---------- the top edge of the surface the cat sits on ----------
// A profile is the outline's top y for every whole x of its source drawing.
const profiles = new Map();
function profileOf(d, sw, sh) {
  const k = d + '|' + sw;
  if (profiles.has(k)) return profiles.get(k);
  const path = document.createElementNS(SVGNS, 'path');
  path.setAttribute('d', d); defs.append(path);
  const len = path.getTotalLength(), N = 1200, pts = [];
  for (let i = 0; i <= N; i++) pts.push(path.getPointAtLength((len * i) / N));
  path.remove();
  const top = new Float64Array(Math.ceil(sw) + 1).fill(Infinity);
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[i + 1], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x);
    for (let x = Math.max(0, Math.ceil(x0)); x <= Math.min(sw, Math.floor(x1)); x++) {
      const y = x1 === x0 ? Math.min(a.y, b.y) : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      if (y < top[x]) top[x] = y;
    }
  }
  const prof = { top, sw, sh };
  profiles.set(k, prof);
  return prof;
}
const topAt = (prof, sx) => { const x = Math.max(0, Math.min(prof.sw, Math.round(sx))); return prof.top[x]; };
const num = (s, dflt) => { const n = parseFloat(s); return Number.isFinite(n) ? n : dflt; };
const rasters = new Map();
// edge(x) -> y in the element's own px (no transforms), for the shape the cloud really uses
function edgeOf(el) {
  const cs = getComputedStyle(el), W = el.offsetWidth, H = el.offsetHeight;
  const nine = cs.getPropertyValue('-webkit-mask-box-image-source');
  if (nine && nine !== 'none') { // phones: a 9-slice cloud, the corners keep their size and the middle stretches
    const svgText = decodeURIComponent((nine.match(/url\("?data:image\/svg\+xml,(.*?)"?\)$/) || [])[1] || '');
    const doc = new DOMParser().parseFromString(svgText.replace(/\\"/g, '"'), 'image/svg+xml');
    const pth = doc.querySelector('path'), vb = (doc.documentElement.getAttribute('viewBox') || '0 0 300 300').split(/[\s,]+/).map(Number);
    if (pth) {
      const prof = profileOf(pth.getAttribute('d'), vb[2], vb[3]);
      const s = num(cs.getPropertyValue('-webkit-mask-box-image-slice'), 100);
      const b = num(cs.getPropertyValue('-webkit-mask-box-image-width'), s);
      // slices count image pixels: an SVG with only a viewBox gets the default 300x150 image size, its art fitted inside (meet)
      const root = doc.documentElement, IW = parseFloat(root.getAttribute('width')) || 300, IH = parseFloat(root.getAttribute('height')) || 150;
      const m = Math.min(IW / vb[2], IH / vb[3]), ox = (IW - vb[2] * m) / 2, oy = (IH - vb[3] * m) / 2;
      return (x) => {
        const ix = x < b ? (x * s) / b : x > W - b ? IW - s + ((x - (W - b)) * s) / b : s + ((x - b) * (IW - 2 * s)) / Math.max(1, W - 2 * b);
        return ((topAt(prof, (ix - ox) / m) * m + oy) * b) / s;
      };
    }
  }
  const clip = (cs.clipPath || '').match(/url\("?#([^")]+)"?\)/);
  const cp = clip && document.getElementById(clip[1]);
  if (cp) { // a clip-path cloud in objectBoundingBox units: the path is scaled to the element's box
    let shape = cp.querySelector('path, use'), sx = 1, sy = 1;
    if (shape?.tagName === 'use') {
      const m = shape.transform.baseVal.consolidate()?.matrix;
      if (m) { sx = m.a; sy = m.d; }
      shape = document.querySelector(shape.getAttribute('href'));
    }
    if (shape?.getAttribute('d')) {
      const prof = profileOf(shape.getAttribute('d'), 1 / sx, 1 / sy);
      return (x) => (topAt(prof, (x / W) * prof.sw) / prof.sh) * H;
    }
  }
  const img = (cs.maskImage || cs.webkitMaskImage || '').match(/url\("?([^")]+)"?\)/);
  if (img) { // an image-shaped cloud (mask-size 100% 100%): read its alpha once the image has loaded
    const r = rasters.get(img[1]);
    if (r?.data) return (x) => { const cx = Math.max(0, Math.min(r.w - 1, Math.round((x / W) * r.w))); return (r.cols[cx] / r.h) * H; };
    if (!r) {
      const im = new Image(), entry = {}; rasters.set(img[1], entry);
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = 400; c.height = Math.max(1, Math.round((400 * im.naturalHeight) / im.naturalWidth) || 400);
        const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
        const a = g.getImageData(0, 0, c.width, c.height).data, cols = new Float64Array(c.width).fill(c.height);
        for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) if (a[(y * c.width + x) * 4 + 3] > 127) { cols[x] = y; break; }
        Object.assign(entry, { data: true, cols, w: c.width, h: c.height });
        document.querySelectorAll('.cloud-bob').forEach((b) => fitPerch(b));
      };
      im.src = img[1];
    }
  }
  return () => 0; // a plain box: its top edge
}

// ---------- put the question cat on its cloud ----------
// Sets --cat-l / --cat-t / --cat-s (px, relative to .cloud-bob) and --fx-side, read by cat.css.
const layoutPos = (el, stop) => { let x = 0, y = 0; for (let e = el; e && e !== stop; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
function fitPerch(bob) {
  const cloud = bob?.querySelector('.cloud'), perch = bob?.querySelector('.perch:not(.front)');
  if (!cloud || !perch || !cloud.offsetWidth) return;
  bob.style.removeProperty('--cat-s'); // measure the designed size (--cat-size), not last fit's
  const W = cloud.offsetWidth, S0 = perch.offsetWidth || 80, edge = edgeOf(cloud);
  let S = S0;
  // the bump tops (lowest y) that leave room for the whole cat, then the one nearest the preferred spot
  const lo = Math.ceil(S * 0.6), hi = Math.floor(W - S * 0.6), step = 2, ys = [];
  for (let x = lo; x <= hi; x += step) ys.push([x, edge(x)]);
  const win = Math.max(4, Math.round((W * 0.05) / step)), bumps = ys.filter(([, y], i) => ys.slice(Math.max(0, i - win), i + win + 1).every(([, v]) => v >= y - 0.01));
  const pref = W * (W < 520 ? 0.5 : 0.7), cands = bumps.length ? bumps : ys;
  let [cx] = cands.reduce((best, c) => (Math.abs(c[0] - pref) < Math.abs(best[0] - pref) ? c : best), cands[0] || [W * 0.7, 0]);
  if (bumps.length) { // centre on the bump's flat top when it is a plateau
    const apex = edge(cx), flat = ys.filter(([x, y]) => Math.abs(x - cx) < W * 0.12 && y <= apex + 0.5).map(([x]) => x);
    if (flat.length) cx = (Math.min(...flat) + Math.max(...flat)) / 2;
  }
  // sink until the outermost foot still touches where the bump curves away (feet and tail span about ±42% of the width);
  // on a tight dome (phones) that would bury the feet, so the cat gets a little smaller instead (down to 80%)
  const apexY = edge(cx), need = () => { let low = apexY; for (let dx = -0.42 * S; dx <= 0.42 * S; dx += 1) low = Math.max(low, edge(cx + dx)); return low - apexY + 1.5; };
  while (need() > 0.11 * S && S > S0 * 0.8) S *= 0.96;
  S = Math.round(S * 10) / 10;
  const overlap = Math.max(0.07 * S, Math.min(0.115 * S, Math.max(OVERLAP * S, need())));
  const [ox, oy] = layoutPos(cloud, bob);
  const left = ox + cx - S / 2, top = oy + apexY + overlap - FOOT * S;
  bob.style.setProperty('--cat-l', left.toFixed(1) + 'px');
  bob.style.setProperty('--cat-t', top.toFixed(1) + 'px');
  bob.style.setProperty('--cat-s', S + 'px');
  // marks go on the side with room, the bubble on the other
  const stage = bob.closest('.cloud-stage') || bob.parentElement, [bx] = layoutPos(bob, stage), sr = stage.getBoundingClientRect();
  const vx = sr.left + bx + left, vw = document.documentElement.clientWidth;
  const roomR = vw - (vx + S), roomL = vx;
  const side = roomR >= S * 0.32 + 6 && (roomL >= roomR || roomL < 120) ? 1 : -1;
  bob.style.setProperty('--fx-side', side);
  bob.dataset.fxSide = side > 0 ? 'right' : 'left';
  bob.style.setProperty('--bub-max', Math.max(110, Math.min(240, (side > 0 ? roomL : roomR) + S * 0.06 - 10)) + 'px');
  placeBubble(bob);
}
// keep the bubble inside the page: it grows upward from beside the head and is pushed down if it would leave the top
function placeBubble(bob) {
  const b = bob?.querySelector('.bubble');
  if (!b) return;
  bob.style.setProperty('--bub-dy', '0px');
  const stage = bob.closest('.cloud-stage') || bob.parentElement, [, by] = layoutPos(bob, stage);
  const S = num(bob.style.getPropertyValue('--cat-s'), 80), t = num(bob.style.getPropertyValue('--cat-t'), 0);
  const topDoc = stage.getBoundingClientRect().top + scrollY + by + t + S * 0.42 - b.offsetHeight;
  if (topDoc < 8) bob.style.setProperty('--bub-dy', (8 - topDoc).toFixed(1) + 'px');
}
// a cat in a box whose bottom should rest on a straight top edge (lobby card, result hero): returns the px nudge
// (layout positions, so running transforms and the nudge itself never skew the measurement)
const docTop = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
const docLeft = (el) => { let x = 0; for (let e = el; e; e = e.offsetParent) x += e.offsetLeft; return x; };
function fitOnEdge(host, surface) {
  if (!host || !surface || !host.offsetHeight) return 0;
  // keep the feet off the rounded corners (a corner drops under 1 px only in its outer quarter): nudge inward with a margin
  host.style.marginLeft = host.style.marginRight = '';
  const cs = getComputedStyle(surface), hs = getComputedStyle(host), S = host.offsetHeight, hl = docLeft(host), sl = docLeft(surface);
  const overR = hl + 0.94 * S - (sl + surface.offsetWidth - 0.75 * (parseFloat(cs.borderTopRightRadius) || 0));
  const overL = sl + 0.75 * (parseFloat(cs.borderTopLeftRadius) || 0) - (hl + 0.06 * S);
  if (overR > 0) host.style.marginRight = (parseFloat(hs.marginRight) || 0) + overR + 'px';
  else if (overL > 0) host.style.marginLeft = (parseFloat(hs.marginLeft) || 0) + overL + 'px';
  const dy = docTop(surface) + OVERLAP * S - (docTop(host) + FOOT * S);
  host.style.translate = '0 ' + dy.toFixed(1) + 'px';
  return dy;
}

// ---------- bonk: a cartoon bat taps the cat on the head (result screen, High / Critical), about 1.4 s, then the cat settles ----------
// Bat drawn pointing up from its grip end at 0 0, 82 units long. Everything is transform / opacity inside the cat's own box.
const BAT = p('M-2.6 2V-30C-2.6 -40 -7.5 -48 -7.5 -60V-76Q-7.5 -82 0 -82Q7.5 -82 7.5 -76V-60C7.5 -48 2.6 -40 2.6 -30V2Z', 'fill="#e9b97e" stroke="#b07a45" stroke-width="1.6"')
  + p('M3.6 -48C5.6 -54 5.4 -66 5.4 -74', 'stroke="#f7d9ad" stroke-width="1.8"') + '<rect x="-3" y="-12" width="6" height="12" rx="1.4" fill="#e8636b" stroke="none"/>'
  + '<ellipse cy="3" rx="5" ry="2.6" fill="#d9a26a" stroke="#b07a45" stroke-width="1.4"/>';
const PIVOT = [116, 72]; // the grip end, beside the head and well above the surface it sits on
function bonk(el, look, sound) { // sound() is called 120 ms before the hit (Sfx.cat plays after a 120 ms delay)
  if (!el || el.hidden) return;
  el._bonk?.(); // a newer result replaces an older swing
  const P = POSES[resolve(look).pose] || POSES.sit, hx = P.stripes[0], hy = P.stripes[1] - 6;
  const dx = hx - PIVOT[0], dy = hy - PIVOT[1], k = Math.hypot(dx, dy) / 82, hit = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const lay = document.createElement('div');
  lay.className = 'cat-bat'; lay.setAttribute('aria-hidden', 'true');
  lay.innerHTML = `<svg viewBox="0 0 120 120" focusable="false"><g class="bat" stroke-linecap="round" stroke-linejoin="round">${BAT}</g>`
    + [0, 1, 2].map(() => `<g class="bat-star">${MARKS.star}</g>`).join('') + '</svg>';
  el.append(lay);
  const bat = lay.querySelector('.bat'), stars = [...lay.querySelectorAll('.bat-star')], anims = [], timers = [];
  const orbit = (i, f) => { const a = f * Math.PI * 2 + (i * Math.PI * 2) / 3, z = Math.sin(a); return `translate(${(hx + 17 * Math.cos(a)).toFixed(1)}px, ${(hy - 3 + 5 * z).toFixed(1)}px) scale(${(0.62 + 0.2 * z).toFixed(2)})`; };
  const finish = () => { el._bonk = null; anims.forEach((a) => a.cancel()); timers.forEach(clearTimeout); lay.remove(); };
  el._bonk = finish;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const dazed = { look, eyes: 'spiral', mouth: 'wavy' };
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) { // still: no swing, just the dazed face and stars, then settle
    bat.remove(); stars.forEach((s, i) => { s.style.transform = orbit(i, 0.08); });
    mount(el, dazed); sound?.();
    later(1400, () => { finish(); mount(el, look); });
    return;
  }
  const T = 1400, swing = (a, o = 1) => ({ transform: `translate(${PIVOT[0]}px, ${PIVOT[1]}px) rotate(${a}deg) scale(${k.toFixed(3)})`, opacity: o });
  anims.push(bat.animate([
    { offset: 0, ...swing(hit + 70, 0) }, { offset: 0.2, ...swing(hit + 62) }, { offset: 0.36, ...swing(hit + 78), easing: 'cubic-bezier(.6, 0, 1, .7)' },
    { offset: 0.43, ...swing(hit) }, { offset: 0.5, ...swing(hit + 9) }, { offset: 0.62, ...swing(hit + 4) },
    { offset: 0.82, ...swing(hit + 70, 0.9) }, { offset: 1, ...swing(hit + 80, 0) }], { duration: T, fill: 'both' }));
  stars.forEach((s, i) => anims.push(s.animate(Array.from({ length: 13 }, (_, j) => ({ transform: orbit(i, j / 12),
    opacity: j === 0 ? 0 : j > 9 ? 1 - (j - 9) / 3 : 1 })), { duration: T * 0.55, delay: T * 0.44, fill: 'both' })));
  later(T * 0.43, () => { // impact: squash, a little shake, then the dazed face
    const cat = el.querySelector(':scope > svg:not(.cat-old)');
    if (cat) cat.style.transformOrigin = '50% 96%';
    cat && anims.push(cat.animate([{ transform: 'none' }, { transform: 'translateY(2%) scale(1.14, .76)', offset: 0.18 }, { transform: 'translateX(-4%) scale(.95, 1.06)', offset: 0.36 },
      { transform: 'translateX(3.5%)', offset: 0.52 }, { transform: 'translateX(-2%)', offset: 0.68 }, { transform: 'translateX(1%)', offset: 0.84 }, { transform: 'none' }],
    { duration: 380, easing: 'ease-out' }));
  });
  later(T * 0.43 - 120, () => sound?.());
  later(T * 0.43 + 300, () => mount(el, dazed));
  later(T, () => { finish(); mount(el, look); });
}

window.CatArt = { render, mount, bonk, forQuestion, forReaction, forBand, fxMarks, markSvg, fitPerch, placeBubble, fitOnEdge, edgeOf,
  LOOKS, SLOTS, FOOT, OVERLAP, looks: () => Object.keys(LOOKS) };
window.mountCat = mount;
})();

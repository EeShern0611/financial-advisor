/* Live sky: a full-screen WebGL fragment shader (layered domain-warped fbm clouds, sun, sky gradient) with a 600 s day cycle.
   Cycle fraction f (0..1), 600 s per loop, so every 0.1 = 60 s:
     0.00 sun on the left horizon (sunrise: pink/gold)   0.00-0.08 sunrise
     0.08-0.56 day (sun arcs over the top; noon at 0.32)  0.56-0.64 sunset on the right (orange/magenta)
     0.64-0.74 dusk twilight   0.74-0.90 night (deep navy, twinkling stars, moon with halo; midnight at 0.82)
     0.90-1.00 dawn twilight, back to 0.00 (every colour, sun and moon position is continuous across the loop point)
   Live mode starts at f = START (just after sunrise) and only advances while the sky is visible, so it never jumps.
   ?skyt=0.25 freezes f; ?skyt=auto (or none) is live. window.Sky = { setTime(f), auto(), time(), stats() }.
   Writes --sky-day (0 night .. 1 day) on <html> about once a second, and the class sky-dark while --sky-day < 0.45.
   Nothing is stored or logged.
   Owner media: if web/sky/ holds sky.webm or sky.mp4 (video) and/or sky.webp or sky.jpg (photo; also the video poster),
   and .sky-bg has the data-sky-media attribute, that file is shown instead of the shader and colour-graded by the
   same cycle (see web/sky/README.txt). Without the attribute no request is made; with it, the only requests
   made are same-origin HEAD probes for those four names. */
(() => {
  const CYCLE = 600, DAY = 0.64, START = 0.07, STILL = 0.22; // STILL = the daytime look used for reduced motion
  const root = document.documentElement;
  const bg = document.querySelector('.sky-bg');
  const canvas = bg && bg.querySelector('.sky-gl');
  if (!canvas) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = new URLSearchParams(location.search).get('skyt');
  let frozen = q && q !== 'auto' && isFinite(+q) ? ((+q % 1) + 1) % 1 : null;
  let clock = 0;            // seconds of visible, unpaused running
  let f = START;
  const cost = { n: 0, ms: 0 };

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uRes; uniform float uT, uStars;
uniform vec2 uSunPos, uLightPos, uMoonPos; uniform float uMoon;
uniform vec3 uZen, uHor, uSun, uLit, uShade;
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x), u.y); }
const mat2 R = mat2(1.6,1.2,-1.2,1.6); // rotate + scale x2 each octave: hides the lattice, no tiling
float fbm(vec2 p, int n){ float s=0., a=.5; for(int i=0;i<6;i++){ if(i>=n) break; s+=a*noise(p); p=R*p+vec2(3.1,1.7); a*=.5; } return s; }
// one cumulus layer: rgb colour, a = coverage
vec4 cumulus(vec2 p, float thr, vec2 L, float sunNear, float seed){
  vec2 w = vec2(fbm(p*.55+seed, 3), fbm(p*.55+seed+7.3, 3));
  p += (w-.5)*.9;                        // domain warp: billows instead of blobs
  float n  = fbm(p, 6);
  float m  = fbm(p, 3);                  // lighting uses the broad shape only, so the shading is smooth, not mottled
  float m2 = fbm(p + L*.07, 3);          // a small step toward the sun
  float a = smoothstep(thr, thr+.06, n);
  float lit = clamp(.6 + (m-m2)*7. + (n-m-.06)*3.5, 0., 1.); // faces toward the sun are bright, the far side falls into shade
  float core = smoothstep(thr+.02, thr+.22, n);    // thick middles are greyer
  vec3 c = mix(uShade, uLit, lit);
  c = mix(c, uShade, core*(1.-lit)*.4);
  float rim = a*(1.-smoothstep(thr, thr+.05, n));  // thin edges glow when the sun is close behind
  c = mix(c, uSun, clamp(rim*sunNear*1.4, 0., .8));
  return vec4(c, a);
}
void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  float asp = uRes.x/uRes.y;
  vec2 q = vec2(uv.x*asp, uv.y);
  // sky gradient: horizon haze at the bottom to zenith blue at the top
  vec3 col = mix(uHor, uZen, pow(clamp(uv.y,0.,1.), .62));
  vec2 ds = q - uSunPos;
  float d = length(ds);
  float sunNear = exp(-length(q - uLightPos)*2.2);   // the light is the sun by day, the moon at night
  col = mix(col, uSun, clamp(exp(-d*3.)*.45 + exp(-d*11.)*.55, 0., 1.));
  col = mix(col, uSun, .5*exp(-abs(ds.x)*1.2)*exp(-max(uv.y,0.)*3.)*smoothstep(-.6,.05,uSunPos.y)*(1.-smoothstep(.2,.6,uSunPos.y))); // horizon glow under a low sun
  vec3 disc = mix(uSun, vec3(1.), .6);
  col = mix(col, disc, smoothstep(.036,.02,d));   // disc
  // soft stars at night, each twinkling slowly on its own phase (gentle, never flashing)
  vec2 sc = floor(q*140.);
  float st = step(.9965, hash(sc))*smoothstep(.35,.0,length(fract(q*140.)-.5))*uStars*smoothstep(.25,.7,uv.y);
  col += st*.7*(.65 + .35*sin(uT*(.8 + hash(sc+3.)) + hash(sc+7.)*60.));
  // moon: soft halo, pale disc with faint shading
  vec2 dm = q - uMoonPos; float md = length(dm);
  col = mix(col, vec3(.70,.77,.93), clamp((exp(-md*9.)*.35 + exp(-md*2.6)*.12)*uMoon, 0., 1.));
  vec3 mc = vec3(.94,.95,.98) - .07*fbm(dm*60.+2., 3) - .05*smoothstep(0.,.03,length(dm+vec2(.008,-.006)));
  col = mix(col, mc, smoothstep(.03,.025,md)*uMoon);
  vec2 L = normalize(mix(vec2(0.,1.), normalize(uLightPos - q + 1e-4), .65));
  // high cirrus: long thin streaks, drifting slowest
  vec2 cp = vec2(q.x*.9 - q.y*.35, q.y*7.) + vec2(uT*.0025, 0.);
  cp.x += fbm(cp*vec2(.5,.3)+11., 3)*1.6;
  float ci = smoothstep(.56, .86, fbm(cp*vec2(1.4,.55), 5))*smoothstep(.38,.8,uv.y)*.55;
  col = mix(col, mix(uLit, uSun, .25), ci);
  // far scattered cumulus (smaller, slower) then the big near banks along the bottom (bigger, faster): parallax
  float tops = (noise(vec2(q.x*1.3 + uT*.004, 5.)) - .5)*.34;   // a ragged skyline for the banks, never a straight edge
  vec4 c2 = cumulus(q*vec2(3.2,4.4) + vec2(uT*.010, 0.), mix(.56,.78,smoothstep(.1,.75,uv.y)), L, sunNear, 21.);
  col = mix(col, mix(c2.rgb, uHor, .2), c2.a*.9);
  vec4 c1 = cumulus(q*vec2(1.5,2.3) + vec2(uT*.016, 0.), mix(.36,.82,smoothstep(.0,.62,uv.y + tops)), L, sunNear, 3.);
  col = mix(col, c1.rgb, c1.a*(1.-.55*exp(-d*7.))*(1.-.45*exp(-md*8.)*uMoon));      // thin out right in front of the sun so it shines through
  col = mix(col, uSun, clamp(exp(-d*4.5)*.4 + exp(-d*24.)*.5, 0., 1.)); // forward-scattered glow over the clouds
  col = mix(col, disc, smoothstep(.034,.018,d)*.85);
  col = mix(col, vec3(.80,.85,.97), clamp((exp(-md*12.)*.3 + smoothstep(.03,.02,md)*.5)*uMoon, 0., 1.)); // moonlight through thin cloud
  col += (hash(gl_FragCoord.xy)-.5)/170.;  // dither: no banding
  gl_FragColor = vec4(col, 1.);
}`;

  // palettes, sRGB 0..1
  const P = {
    dayZen: [.12, .40, .80], dayHor: [.74, .86, .96], dayLit: [1, 1, 1], dayShade: [.66, .74, .86], daySun: [1, .97, .9],
    nightZen: [.122, .176, .361], nightHor: [.22, .30, .50], nightLit: [.50, .56, .74], nightShade: [.17, .22, .40], nightSun: [.6, .66, .84],
    // warm light, morning vs evening
    amZen: [.36, .48, .78], amHor: [1, .74, .52], amLit: [1, .86, .70], amShade: [.62, .52, .64], amSun: [1, .84, .56],
    pmZen: [.30, .30, .62], pmHor: [1, .54, .30], pmLit: [1, .66, .40], pmShade: [.54, .38, .54], pmSun: [1, .58, .28],
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // sun elevation e (-0.6..0.9, 0 = horizon) and screen x progress for fraction f
  function sun(f) {
    if (f < DAY) { const p = f / DAY; return { p, e: Math.sin(Math.PI * p) * 0.95 - 0.05 }; }
    const k = (f - DAY) / (1 - DAY); return { p: 1 - k, e: -0.05 - 0.55 * Math.sin(Math.PI * k) };
  }
  // moon: rises on the left as the night arc starts (f = DAY), highest at midnight (f = 0.82), sets on the right at f = 1.
  // w = how much the clouds are lit by it; 0 at both ends of the night so the light direction never jumps.
  function moon(f, asp, day) {
    const k = f < DAY ? 0 : (f - DAY) / (1 - DAY), me = f < DAY ? -1 : Math.sin(Math.PI * k) * 0.85 - 0.05;
    const moonPos = [0.06 + (asp - 0.12) * k, me * 0.95];
    const w = sstep(-0.05, 0.15, me) * (1 - day);
    return { moonPos, moonA: w, w };
  }
  function state(f, asp) {
    const { p, e } = sun(f);
    const day = sstep(-0.15, 0.3, e);
    const warm = Math.exp(-(((e - 0.04) / 0.15) ** 2));
    const pm = f > DAY / 2 && f < (DAY + 1) / 2 ? 'pm' : 'am'; // switches only at noon / midnight, where warm is ~0
    const pick = (k) => mix(mix(P['night' + k], P['day' + k], day), P[pm + k], warm * (k === 'Zen' ? 0.55 : 0.95));
    return { day, warm, sunPos: [0.06 + (asp - 0.12) * p, e * 1.25 - 0.03], zen: pick('Zen'), hor: pick('Hor'),
      lit: pick('Lit'), shade: pick('Shade'), sunC: pick('Sun'), stars: 1 - sstep(-0.3, -0.12, e), ...moon(f, asp, day) };
  }

  let gl, prog, U = {}, raf = 0, last = 0, lastCss = 0, fps = 30, onScreen = true, lost = false, media = null;

  function fallback() { bg.classList.add('sky-fallback'); gl = null; }
  function init() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl) return fallback();
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (!gl.isContextLost()) return fallback(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['uRes', 'uT', 'uStars', 'uSunPos', 'uMoonPos', 'uMoon', 'uLightPos', 'uZen', 'uHor', 'uSun', 'uLit', 'uShade']) U[k] = gl.getUniformLocation(prog, k);
    resize();
  }
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1;
    const s = Math.min(0.5 * dpr, Math.sqrt((960 * 540) / (w * h))); // ~half resolution, capped at 960x540 worth of pixels
    canvas.width = Math.max(1, Math.round(w * s)); canvas.height = Math.max(1, Math.round(h * s));
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }

  // ---- optional owner media (web/sky/sky.webm|mp4, sky.webp|jpg): colour-graded by the same cycle ----
  const rgba = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.min(1, v) * 255)).join(',')},${a})`;
  function grade(s) {
    const { el, tint, dusk, glow } = media, w = s.warm;
    el.style.filter = `brightness(${(0.5 + 0.5 * s.day).toFixed(3)}) saturate(${(1 + 0.35 * w - 0.25 * (1 - s.day)).toFixed(3)})`;
    // multiply: white (no change) in full day, gold/pink or orange/magenta while the sun is low
    tint.style.background = `linear-gradient(${rgba(mix([1, 1, 1], s.zen, w * 0.45))}, ${rgba(mix([1, 1, 1], s.hor, w))})`;
    // twilight/night: the shader's own deep-blue sky laid over the darkened picture
    dusk.style.background = `linear-gradient(${rgba(s.zen)}, ${rgba(s.hor)})`;
    dusk.style.opacity = ((1 - s.day) * 0.8).toFixed(3);
    const x = (s.sunPos[0] / (innerWidth / innerHeight)) * 100, y = (1 - s.sunPos[1]) * 100;
    glow.style.background = `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, ${rgba(s.sunC, 0.85)}, ${rgba(s.sunC, 0)} 45%)`;
    glow.style.opacity = Math.min(1, w * 0.85 + s.day * 0.2).toFixed(3);
  }
  const awake = () => !reduce && !document.hidden && !root.classList.contains('paused');
  function syncVideo() {
    const v = media && media.el.tagName === 'VIDEO' ? media.el : null;
    if (v) awake() ? v.play().catch(() => {}) : v.pause();
  }
  function useMedia(vid, img) {
    const wrap = document.createElement('div'); wrap.className = 'sky-media';
    const layer = (c) => { const i = document.createElement('i'); i.className = c; return i; };
    let el;
    if (vid) {
      el = document.createElement('video');
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.disablePictureInPicture = true;
      el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
      if (img) { el.poster = img; const pre = new Image(); pre.onload = () => show(); pre.src = img; } // poster shows while the video loads
      el.addEventListener('loadeddata', () => show(), { once: true });
      el.addEventListener('error', () => { wrap.remove(); media = null; bg.classList.remove('sky-has-media'); if (img) useMedia(null, img); }, { once: true });
      el.src = vid;
    } else {
      el = layer('sky-photo');
      const pre = new Image();
      pre.onload = () => { el.style.backgroundImage = `url("${img}")`; show(); };
      pre.onerror = () => { wrap.remove(); media = null; };
      pre.src = img;
    }
    el.classList.add('sky-media-el');
    media = { wrap, el, tint: layer('sky-tint'), dusk: layer('sky-dusk'), glow: layer('sky-glow') };
    wrap.append(el, media.tint, media.dusk, media.glow);
    bg.append(wrap);
    function show() { wrap.classList.add('on'); bg.classList.add('sky-has-media'); fps = 4; lastCss = 0; draw(); syncVideo(); kick(); }
  }
  async function probe(name) {
    try { const r = await fetch('sky/' + name, { method: 'HEAD', cache: 'no-store' });
      return r.ok && !/text\/html/.test(r.headers.get('content-type') || '') ? 'sky/' + name : null; } catch { return null; }
  }
  // opt-in (data-sky-media on .sky-bg): each missing file is a 404 line in the console, so the default page makes no probes
  if (bg.hasAttribute('data-sky-media')) Promise.all(['sky.webm', 'sky.mp4', 'sky.webp', 'sky.jpg'].map(probe)).then(([webm, mp4, webp, jpg]) => {
    if (webm || mp4 || webp || jpg) useMedia(webm || mp4, webp || jpg);
  });

  function draw() {
    const t0 = performance.now();
    const live = media && bg.classList.contains('sky-has-media');
    if (!live && (!gl || lost)) return;
    const W = canvas.width, H = canvas.height, s = state(f, live ? innerWidth / innerHeight : W / H);
    if (live) grade(s);
    else {
      gl.uniform2f(U.uRes, W, H);
      gl.uniform1f(U.uT, reduce ? 0 : clock + 400); // +400: start mid-drift, not at the noise origin
      gl.uniform1f(U.uStars, s.stars);
      gl.uniform2f(U.uSunPos, s.sunPos[0], s.sunPos[1]);
      gl.uniform2fv(U.uMoonPos, s.moonPos); gl.uniform1f(U.uMoon, s.moonA);
      gl.uniform2fv(U.uLightPos, mix(s.sunPos, s.moonPos, s.w));
      gl.uniform3fv(U.uZen, s.zen); gl.uniform3fv(U.uHor, s.hor); gl.uniform3fv(U.uSun, s.sunC);
      gl.uniform3fv(U.uLit, s.lit); gl.uniform3fv(U.uShade, s.shade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    cost.n++; cost.ms += performance.now() - t0;
    if (t0 - lastCss > 1000) {
      lastCss = t0; root.style.setProperty('--sky-day', s.day.toFixed(3));
      root.classList.toggle('sky-dark', s.day < 0.45); // dark sky: text sitting on bare sky should switch to light ink
    }
  }
  const running = () => awake() && onScreen && (media ? bg.classList.contains('sky-has-media') : gl && !lost);
  function frame(now) {
    raf = 0;
    if (!running()) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    if (last && now - last < 1000 / fps - 2) return;
    clock += last ? Math.min((now - last) / 1000, 1) : 0;
    last = now;
    f = frozen !== null ? frozen : (START + clock / CYCLE) % 1;
    // big glass panels re-blur whatever is behind them every frame; the drift is ~3 px/s, so 12 fps looks the same there.
    // With owner media only the colour grade changes (slowly), so 4 updates a second are plenty.
    if (now - lastCss > 1000 && !media) fps = document.querySelector('#form-view:not([hidden]), #result-view:not([hidden])') ? 12 : 30;
    draw();
  }
  const kick = () => { syncVideo(); if (!raf && running()) raf = requestAnimationFrame(frame); };

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }, false);
  canvas.addEventListener('webglcontextrestored', () => { lost = false; U = {}; init(); kick(); }, false);
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', kick);
  new MutationObserver(kick).observe(root, { attributes: true, attributeFilter: ['class'] });
  if ('IntersectionObserver' in window) new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; kick(); }).observe(bg);

  if (reduce && frozen === null) f = STILL;
  else if (frozen !== null) f = frozen;
  init();
  kick();

  window.Sky = {
    setTime(x) { frozen = ((+x % 1) + 1) % 1; f = frozen; lastCss = 0; draw(); },
    auto() { if (frozen !== null) { clock = ((frozen - START + 1) % 1) * CYCLE; frozen = null; } kick(); },
    time: () => f,
    stats: () => ({ frames: cost.n, avgMainThreadMs: cost.n ? +(cost.ms / cost.n).toFixed(3) : 0, size: [canvas.width, canvas.height], webgl: !!gl,
      media: media && bg.classList.contains('sky-has-media') ? media.el.tagName.toLowerCase() : null }),
  };
})();

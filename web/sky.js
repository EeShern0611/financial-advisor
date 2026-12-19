/* sky.js: the frosted-glass cloud sky behind the page.
   Builds the cloud layer once, lets CSS keyframes drift it, and reacts to the form: Sky.step(dir) when a question
   step changes (dir 1 forward, -1 back) and a gentle mood on the result screen. No per-frame JS loop: clouds
   are CSS transform animations, step reactions are CSS transitions plus a few short Web Animations.
   Chromium-only enhancement: backdrop-filter url(#sky-lens) (lens refraction); other browsers get blur + saturate. */
const Sky = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  // cloud silhouettes: unions of rounded blobs, in viewBox units (see viewBox sizes below)
  const SHAPES = {
    a: { w: 400, h: 170, d: 'M363.5 105.4C365.4 109.2 367.5 113.2 368.6 117.2C369.7 121.2 370.3 125.3 370.1 129.3C369.9 133.3 369.1 137.3 367.5 141.0C365.9 144.7 363.8 148.4 360.7 151.5C357.5 154.6 354.3 157.8 348.8 159.6C343.3 161.3 334.5 161.7 327.5 162.2C320.5 162.6 312.9 162.2 306.7 162.2C300.6 162.1 295.5 162.1 290.7 162.1C285.9 162.1 281.9 162.1 278.0 162.1C274.1 162.1 270.8 162.1 267.5 162.1C264.3 162.1 261.4 162.1 258.7 162.1C255.9 162.1 253.4 162.1 251.0 162.1C248.6 162.1 246.4 162.1 244.3 162.1C242.1 162.0 240.1 162.0 238.2 162.0C236.3 162.0 234.5 162.0 232.7 162.0C230.9 162.0 229.3 162.0 227.6 162.0C226.0 162.0 224.4 162.0 222.9 162.0C221.3 162.0 219.9 162.0 218.4 162.0C216.9 162.0 215.5 162.0 214.1 162.0C212.7 162.0 211.3 162.0 210.0 162.0C208.6 162.0 207.3 162.0 205.9 162.0C204.6 162.0 203.3 162.0 202.0 162.0C200.7 162.0 199.3 162.0 198.0 162.0C196.7 162.0 195.4 162.0 194.0 162.0C192.7 162.0 191.4 162.0 190.0 162.0C188.7 162.0 187.3 162.0 185.9 162.0C184.5 162.0 183.1 162.0 181.6 162.0C180.1 162.0 178.7 162.0 177.1 162.0C175.6 162.0 174.0 162.0 172.4 162.0C170.8 162.0 169.1 162.0 167.3 162.0C165.6 162.0 163.7 162.0 161.8 162.0C159.9 162.0 157.9 162.0 155.8 162.0C153.6 162.0 151.4 162.0 149.0 162.0C146.6 162.0 144.1 162.0 141.4 162.0C138.6 162.0 135.7 162.1 132.5 162.1C129.2 162.1 125.8 162.1 121.9 162.1C118.0 162.1 113.9 162.2 109.2 162.2C104.4 162.2 99.4 162.1 93.4 162.1C87.3 162.1 79.8 162.4 72.8 162.0C65.8 161.6 56.9 161.3 51.3 159.5C45.7 157.8 42.5 154.5 39.4 151.5C36.3 148.4 34.1 144.7 32.6 141.0C31.0 137.3 30.2 133.3 30.0 129.3C29.9 125.3 30.3 121.1 31.8 117.2C33.2 113.2 35.2 109.1 38.5 105.4C41.8 101.7 48.3 98.3 51.6 95.0C54.9 91.7 56.5 88.6 58.2 85.5C59.9 82.3 60.2 79.0 61.5 76.0C62.8 72.9 64.3 69.9 66.2 67.0C68.0 64.2 70.1 61.5 72.5 59.0C74.9 56.5 77.5 54.2 80.5 52.2C83.4 50.2 86.6 48.4 90.1 47.0C93.6 45.5 97.3 44.4 101.3 43.7C105.2 43.0 110.0 43.1 113.6 42.7C117.3 42.2 120.6 41.9 123.0 40.8C125.4 39.6 126.4 37.6 127.9 35.8C129.5 34.0 130.7 32.0 132.2 30.1C133.7 28.3 135.3 26.4 137.0 24.7C138.6 23.0 140.4 21.3 142.2 19.7C144.1 18.2 146.0 16.7 148.0 15.3C150.0 14.0 152.1 12.7 154.3 11.6C156.4 10.5 158.6 9.5 160.9 8.6C163.1 7.7 165.5 6.9 167.8 6.3C170.1 5.7 172.5 5.1 174.9 4.8C177.3 4.4 179.7 4.2 182.1 4.1C184.5 4.0 187.0 4.0 189.4 4.1C191.8 4.3 194.1 4.6 196.5 5.0C198.8 5.4 201.2 6.0 203.4 6.6C205.7 7.3 208.0 8.1 210.1 9.0C212.3 9.9 214.4 10.9 216.5 12.0C218.5 13.1 220.5 14.3 222.4 15.6C224.3 16.9 226.1 18.3 227.8 19.7C229.6 21.2 231.2 22.7 232.8 24.2C234.4 25.7 235.8 27.4 237.4 28.6C239.0 29.9 240.5 31.3 242.4 31.9C244.3 32.6 246.6 32.7 249.0 32.7C251.5 32.7 254.5 32.2 257.3 32.1C260.1 32.0 263.1 31.9 266.0 32.1C268.9 32.3 271.7 32.8 274.5 33.4C277.3 34.1 280.1 34.9 282.7 36.0C285.4 37.0 288.0 38.3 290.4 39.7C292.8 41.2 295.2 42.8 297.4 44.6C299.6 46.3 301.6 48.3 303.5 50.3C305.5 52.4 307.1 54.7 309.0 56.9C310.8 59.1 311.6 61.7 314.7 63.6C317.8 65.6 323.1 66.9 327.5 68.8C332.0 70.8 337.4 72.8 341.3 75.4C345.1 77.9 347.9 81.1 350.6 84.2C353.2 87.4 355.0 90.9 357.2 94.4C359.3 97.9 361.5 101.6 363.5 105.4Z' },
    b: { w: 300, h: 190, d: 'M282.1 117.8C283.2 120.9 285.3 124.1 286.9 127.4C288.5 130.7 290.5 134.2 291.5 137.7C292.5 141.2 293.1 144.8 293.0 148.2C293.0 151.6 292.4 155.1 291.4 158.3C290.4 161.6 288.8 164.8 286.8 167.6C284.8 170.4 282.3 173.1 279.2 175.3C276.1 177.5 272.7 179.6 268.3 180.7C263.9 181.8 257.8 181.8 252.8 182.0C247.8 182.3 242.8 182.1 238.5 182.1C234.1 182.1 230.3 182.1 226.6 182.1C223.0 182.1 219.7 182.1 216.5 182.1C213.4 182.1 210.6 182.1 207.8 182.0C205.1 182.0 202.6 182.0 200.2 182.0C197.8 182.0 195.5 182.0 193.3 182.0C191.1 182.0 189.1 182.0 187.1 182.0C185.1 182.0 183.2 182.0 181.3 182.0C179.5 182.0 177.7 182.0 175.9 182.0C174.2 182.0 172.5 182.0 170.9 182.0C169.2 182.0 167.6 182.0 166.0 182.0C164.4 182.0 162.9 182.0 161.3 182.0C159.8 182.0 158.3 182.0 156.7 182.0C155.2 182.0 153.7 182.0 152.2 182.0C150.7 182.0 149.3 182.0 147.8 182.0C146.3 182.0 144.8 182.0 143.3 182.0C141.7 182.0 140.2 182.0 138.7 182.0C137.1 182.0 135.6 182.0 134.0 182.0C132.4 182.0 130.8 182.0 129.1 182.0C127.5 182.0 125.8 182.0 124.0 182.0C122.3 182.1 120.5 182.1 118.6 182.1C116.8 182.1 114.9 182.1 112.9 182.1C110.9 182.1 108.8 182.1 106.6 182.2C104.4 182.2 102.1 182.2 99.7 182.2C97.3 182.2 94.7 182.2 92.0 182.2C89.3 182.2 86.5 182.2 83.4 182.2C80.3 182.1 76.8 182.3 73.4 182.1C70.0 181.9 66.1 181.8 62.9 181.1C59.7 180.3 56.9 179.1 54.3 177.6C51.7 176.2 49.3 174.4 47.3 172.4C45.3 170.5 43.5 168.2 42.0 165.9C40.6 163.5 39.4 161.0 38.6 158.4C37.7 155.8 37.2 153.0 37.0 150.2C36.7 147.4 36.9 144.6 37.3 141.8C37.7 138.9 38.5 136.1 39.3 133.4C40.1 130.6 41.3 127.9 42.0 125.4C42.8 122.8 43.3 120.3 43.8 117.8C44.4 115.3 44.7 112.9 45.2 110.5C45.7 108.1 46.3 105.7 47.1 103.3C47.8 101.0 48.7 98.7 49.8 96.5C50.9 94.3 52.1 92.2 53.5 90.1C54.8 88.1 56.4 86.1 58.0 84.3C59.7 82.5 61.5 80.8 63.4 79.2C65.3 77.7 67.4 76.3 69.5 75.0C71.6 73.7 73.8 72.6 76.1 71.6C78.3 70.6 80.7 69.8 82.8 69.0C84.9 68.1 87.1 67.5 88.7 66.4C90.4 65.3 91.6 64.0 92.7 62.5C93.8 60.9 94.6 59.1 95.5 57.2C96.4 55.4 97.2 53.4 98.2 51.4C99.1 49.5 100.2 47.5 101.3 45.6C102.5 43.7 103.7 41.8 105.0 39.9C106.4 38.1 107.9 36.3 109.4 34.6C111.0 32.8 112.6 31.2 114.4 29.6C116.1 28.0 118.0 26.5 119.9 25.1C121.8 23.7 123.8 22.4 125.9 21.2C128.0 20.0 130.2 18.8 132.4 17.9C134.6 16.9 136.9 16.0 139.2 15.3C141.6 14.5 143.9 13.9 146.4 13.4C148.8 12.9 151.2 12.5 153.7 12.3C156.1 12.1 158.6 12.0 161.1 12.0C163.6 12.1 166.1 12.2 168.6 12.5C171.0 12.9 173.5 13.3 175.9 13.9C178.3 14.5 180.7 15.2 183.1 16.0C185.4 16.9 187.7 17.9 189.9 18.9C192.2 20.0 194.3 21.3 196.4 22.6C198.5 23.9 200.6 25.4 202.5 26.9C204.4 28.4 206.3 30.1 208.0 31.8C209.7 33.5 211.4 35.4 212.9 37.3C214.5 39.1 215.9 41.1 217.2 43.1C218.6 45.1 219.8 47.2 221.1 49.2C222.3 51.1 223.3 53.3 225.0 54.9C226.7 56.5 228.6 57.7 231.2 58.8C233.8 59.9 237.3 60.3 240.4 61.3C243.5 62.3 246.8 63.4 249.8 64.7C252.7 66.1 255.6 67.8 258.2 69.6C260.8 71.5 263.2 73.6 265.3 75.8C267.5 78.1 269.5 80.5 271.2 83.0C272.9 85.6 274.4 88.3 275.6 91.1C276.9 93.9 277.8 96.8 278.6 99.7C279.4 102.7 279.8 105.7 280.3 108.7C280.9 111.7 281.0 114.7 282.1 117.8Z' },
    c: { w: 240, h: 120, d: 'M224.9 74.4C225.3 76.8 225.6 79.3 225.7 81.8C225.8 84.3 225.9 86.8 225.7 89.3C225.5 91.7 225.2 94.2 224.5 96.6C223.9 99.0 223.1 101.4 221.9 103.6C220.7 105.8 219.2 108.0 217.4 109.9C215.6 111.7 213.5 113.5 211.0 114.9C208.4 116.3 205.5 117.4 202.1 118.0C198.7 118.7 194.2 118.5 190.6 118.5C187.0 118.6 183.7 118.5 180.6 118.4C177.6 118.4 174.9 118.4 172.4 118.3C169.8 118.3 167.6 118.3 165.5 118.3C163.3 118.3 161.4 118.3 159.5 118.3C157.7 118.3 156.0 118.3 154.3 118.3C152.7 118.3 151.1 118.3 149.6 118.3C148.1 118.3 146.7 118.3 145.3 118.3C144.0 118.3 142.7 118.3 141.4 118.3C140.1 118.3 138.9 118.2 137.7 118.2C136.5 118.2 135.4 118.2 134.2 118.2C133.1 118.2 132.0 118.2 130.9 118.2C129.8 118.1 128.8 118.1 127.7 118.1C126.7 118.1 125.6 118.1 124.6 118.1C123.6 118.1 122.5 118.1 121.5 118.1C120.5 118.1 119.5 118.1 118.5 118.1C117.5 118.1 116.4 118.1 115.4 118.1C114.4 118.1 113.3 118.1 112.3 118.1C111.2 118.2 110.2 118.2 109.1 118.2C108.0 118.2 106.9 118.3 105.7 118.3C104.6 118.3 103.4 118.4 102.2 118.4C101.0 118.5 99.8 118.5 98.4 118.6C97.1 118.7 95.8 118.7 94.4 118.8C92.9 118.9 91.5 118.9 89.9 119.0C88.4 119.1 86.7 119.1 85.0 119.2C83.3 119.2 81.5 119.3 79.6 119.3C77.7 119.2 75.8 119.2 73.7 119.1C71.6 119.1 69.4 119.0 67.0 118.9C64.6 118.8 62.2 118.6 59.3 118.5C56.5 118.4 53.4 118.3 50.0 118.2C46.5 118.1 41.8 118.4 38.4 117.8C35.0 117.2 32.0 116.1 29.4 114.7C26.8 113.4 24.8 111.6 23.0 109.7C21.2 107.8 19.8 105.7 18.7 103.5C17.6 101.2 16.8 98.8 16.4 96.4C16.0 94.0 15.9 91.5 16.2 89.0C16.5 86.5 17.1 84.0 18.2 81.5C19.3 79.1 20.8 76.6 22.7 74.4C24.6 72.2 27.6 70.1 29.7 68.1C31.7 66.1 33.7 64.3 35.0 62.5C36.3 60.6 36.7 58.7 37.6 56.9C38.4 55.0 39.1 53.2 40.0 51.5C40.9 49.7 41.8 48.0 42.9 46.3C43.9 44.7 45.1 43.1 46.4 41.6C47.6 40.1 49.0 38.7 50.4 37.4C51.9 36.1 53.4 34.9 55.0 33.8C56.6 32.7 58.3 31.7 60.0 30.8C61.7 29.9 63.5 29.2 65.3 28.5C67.1 27.9 69.0 27.4 70.9 27.0C72.7 26.6 74.6 26.3 76.5 26.1C78.4 26.0 80.3 26.0 82.2 26.0C84.1 26.1 86.0 26.4 87.8 26.7C89.6 27.0 91.4 27.4 93.1 27.9C94.9 28.4 96.5 29.0 98.1 29.4C99.6 29.9 101.0 30.4 102.3 30.5C103.5 30.7 104.6 30.6 105.7 30.3C106.7 29.9 107.6 29.2 108.5 28.5C109.5 27.7 110.4 26.7 111.4 25.7C112.4 24.7 113.4 23.6 114.6 22.6C115.7 21.5 116.8 20.5 118.1 19.5C119.3 18.5 120.6 17.5 122.0 16.5C123.4 15.6 124.8 14.7 126.4 13.9C127.9 13.1 129.4 12.4 131.1 11.7C132.7 11.1 134.3 10.5 136.1 10.0C137.8 9.5 139.5 9.1 141.3 8.8C143.1 8.4 144.9 8.2 146.8 8.1C148.6 8.0 150.5 8.0 152.4 8.1C154.2 8.1 156.1 8.3 158.0 8.6C159.8 8.9 161.7 9.3 163.5 9.9C165.4 10.4 167.2 11.0 169.0 11.7C170.7 12.5 172.5 13.3 174.2 14.2C175.9 15.2 177.5 16.2 179.1 17.3C180.7 18.5 182.2 19.7 183.6 21.0C185.1 22.3 186.5 23.7 187.8 25.2C189.1 26.6 190.3 28.2 191.5 29.7C192.7 31.3 193.7 33.0 194.9 34.6C196.1 36.2 197.1 37.8 198.6 39.4C200.2 40.9 202.0 42.3 204.0 43.8C206.0 45.3 208.4 46.8 210.4 48.5C212.5 50.2 214.4 52.0 216.1 54.0C217.7 55.9 219.2 58.1 220.4 60.3C221.6 62.5 222.5 64.8 223.3 67.2C224.0 69.5 224.5 72.0 224.9 74.4Z' },
  };
  // shape, width (css), top, depth (parallax), seconds per crossing, start offset, static x (reduced motion), near = frosted backdrop
  const CLOUDS = [
    ['a', 'clamp(300px, 52vw, 720px)', '3%', 1, 260, -70, '8vw', true],
    ['b', 'clamp(220px, 36vw, 500px)', '50%', .8, 330, -210, '58vw', true],
    ['c', 'clamp(170px, 26vw, 360px)', '27%', .9, 240, -150, '66vw', false],
    ['a', 'clamp(200px, 32vw, 460px)', '72%', .45, 420, -300, '-4vw', false],
    ['b', 'clamp(140px, 22vw, 320px)', '12%', .35, 470, -100, '40vw', false],
    ['c', 'clamp(120px, 17vw, 240px)', '42%', .25, 560, -380, '22vw', false],
    ['a', 'clamp(160px, 26vw, 380px)', '86%', .3, 500, -40, '70vw', false],
  ];
  const el = (tag, attrs, ...kids) => {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    n.append(...kids);
    return n;
  };
  const div = (cls) => { const n = document.createElement('div'); n.className = cls; return n; };
  const motionOK = () => matchMedia('(prefers-reduced-motion: no-preference)').matches;

  let sky, ready = false, gx = 0, gzTimer = 0, sweepEl, sweeps = 0, inited = false;

  function defs() {
    const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', style: 'position:absolute' });
    const d = el('defs', {});
    const stop = (o, cls) => el('stop', { offset: o, class: cls });
    d.append(
      el('linearGradient', { id: 'sky-fill', x1: 0, y1: 0, x2: .8, y2: 1 }, stop(0, 'cf1'), stop(1, 'cf2')),
      el('linearGradient', { id: 'sky-rim', x1: 0, y1: 0, x2: 1, y2: 1 }, stop(0, 'cr1'), stop(.32, 'cr2'), stop(.62, 'cr3'), stop(1, 'cr4')),
      el('filter', { id: 'sky-blur', x: '-20%', y: '-20%', width: '140%', height: '140%' }, el('feGaussianBlur', { stdDeviation: 7 })));
    // lens: edges of the glass bend what is behind them (displacement map: red = x push, green = y push, strongest at the rim)
    const map = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' preserveAspectRatio='none'><defs>" +
      "<linearGradient id='h'><stop offset='0' stop-color='rgb(255,0,0)'/><stop offset='.16' stop-color='rgb(128,0,0)'/><stop offset='.84' stop-color='rgb(128,0,0)'/><stop offset='1' stop-color='rgb(0,0,0)'/></linearGradient>" +
      "<linearGradient id='v' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='rgb(0,255,0)'/><stop offset='.22' stop-color='rgb(0,128,0)'/><stop offset='.78' stop-color='rgb(0,128,0)'/><stop offset='1' stop-color='rgb(0,0,0)'/></linearGradient></defs>" +
      "<rect width='100' height='100'/><rect width='100' height='100' fill='url(#h)'/><rect width='100' height='100' fill='url(#v)' style='mix-blend-mode:screen'/></svg>");
    d.append(el('filter', { id: 'sky-lens', x: 0, y: 0, width: 1, height: 1, 'color-interpolation-filters': 'sRGB' },
      el('feImage', { href: map, x: 0, y: 0, width: '100%', height: '100%', preserveAspectRatio: 'none', result: 'm' }),
      el('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: 42, xChannelSelector: 'R', yChannelSelector: 'G' })));
    for (const k in SHAPES) {
      const s = SHAPES[k];
      d.append(el('path', { id: 'sky-p-' + k, d: s.d }),
        el('clipPath', { id: 'sky-cp-' + k, clipPathUnits: 'objectBoundingBox' }, el('path', { d: s.d, transform: `scale(${1 / s.w} ${1 / s.h})` })),
        el('clipPath', { id: 'sky-in-' + k }, el('use', { href: '#sky-p-' + k })));
    }
    svg.append(d);
    return svg;
  }

  function cloud([k, w, top, depth, dur, delay, sx, near], extra = '') {
    const s = SHAPES[k], c = div('cloud' + extra), g = div('cg' + (near ? ' near' : ''));
    c.style.cssText = `--w:${w};--y:${top};--ar:${s.w} / ${s.h};--dur:${dur}s;--delay:${delay}s;--sx:${sx}`;
    c.style.setProperty('--d', depth);
    if (near) { const b = div('cbd'); b.style.clipPath = `url(#sky-cp-${k})`; g.append(b); }
    g.append(el('svg', { class: 'crim', viewBox: `0 0 ${s.w} ${s.h}`, 'aria-hidden': 'true', focusable: 'false' },
      el('use', { href: '#sky-p-' + k, class: 'c-body' }),
      el('g', { 'clip-path': `url(#sky-in-${k})` }, el('use', { href: '#sky-p-' + k, class: 'c-glow', filter: 'url(#sky-blur)' })),
      el('use', { href: '#sky-p-' + k, class: 'c-rim' })));
    c.append(g);
    return c;
  }

  // reduced motion: no travel at all, only a very slow opacity cross-fade of the clouds (2.4 s) so progress still feels alive
  function fade() {
    for (const c of sky.querySelectorAll('.cloud:not(.sweep)')) {
      c._f?.cancel();
      c._f = c.animate([{ opacity: 1 }, { opacity: .45, offset: .4 }, { opacity: 1 }], { duration: 2400, easing: 'ease-in-out' });
    }
  }

  // a cloud glides the way the person is travelling; each squashes and stretches a little, like liquid
  function step(dir = 1) {
    if (!inited) init();
    if (!ready) { ready = true; return; } // the first render is the page loading, not a step
    if (!motionOK()) { fade(); return; }
    dir = dir < 0 ? -1 : 1;
    const lim = Math.min(innerWidth * .2, 220);
    gx = Math.max(-lim, Math.min(lim, gx - dir * 130));
    sky.style.setProperty('--gx', gx + 'px');
    sky.style.setProperty('--gz', 1 + dir * .05);
    clearTimeout(gzTimer);
    gzTimer = setTimeout(() => sky.style.setProperty('--gz', 1), 420);
    for (const g of sky.querySelectorAll('.cg')) {
      const d = +g.parentNode.style.getPropertyValue('--d');
      g._a?.cancel();
      g._a = g.animate([
        { transform: 'none' },
        { transform: `scale(${1 + .08 * d}, ${1 - .07 * d}) skewX(${-dir * 4 * d}deg)`, offset: .3 },
        { transform: `scale(${1 - .025 * d}, ${1 + .03 * d})`, offset: .62 },
        { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.3, .6, .4, 1)' });
    }
    sweepEl._a?.cancel();
    sweepEl.style.setProperty('--y', (8 + (sweeps++ * 29) % 58) + '%');
    const W = innerWidth, w = sweepEl.offsetWidth, a = W + 20, b = -w - 20;
    sweepEl._a = sweepEl.animate([{ transform: `translate3d(${dir > 0 ? a : b}px,0,0)` }, { transform: `translate3d(${dir > 0 ? b : a}px,0,0)` }],
      { duration: 1700, easing: 'cubic-bezier(.45, .05, .35, 1)' });
  }

  // result screen: a quiet change of weather, never the only signal (the score and band are text)
  function mood() {
    const rv = document.getElementById('result-view'), dial = document.getElementById('dial');
    const set = () => {
      const n = parseFloat(dial.getAttribute('aria-valuenow'));
      sky.dataset.mood = rv.hidden || isNaN(n) ? '' : n <= 25 ? 'low' : n <= 50 ? 'mod' : n <= 75 ? 'high' : 'crit';
    };
    const mo = new MutationObserver(set);
    mo.observe(rv, { attributes: true, attributeFilter: ['hidden'] });
    mo.observe(dial, { attributes: true, attributeFilter: ['aria-valuenow'] });
    set();
  }

  // specular light on the glass edges follows the pointer (only with a fine pointer and motion allowed)
  function light() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const root = document.documentElement;
    let raf = 0, x = .5, y = .5, last = 0;
    addEventListener('pointermove', (e) => {
      x = e.clientX / innerWidth; y = e.clientY / innerHeight;
      if (raf || !motionOK()) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const t = Math.round((x - .5) * 36 + (y - .5) * 12);
        if (t !== last) { last = t; root.style.setProperty('--tilt', t + 'deg'); }
      });
    }, { passive: true });
  }

  function init() {
    if (inited) return;
    inited = true;
    sky = document.getElementById('sky');
    if (!sky) return;
    sky.append(defs(), div('sky-lift'), div('sky-dim'), ...CLOUDS.map((c) => cloud(c)));
    sweepEl = cloud(['a', 'clamp(260px, 40vw, 560px)', '20%', .9, 0, 0, '120vw', true], ' sweep');
    sky.append(sweepEl);
    if (CSS.supports('(backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))') &&
        (navigator.userAgentData?.brands || []).some((b) => b.brand === 'Chromium')) document.documentElement.classList.add('lens');
    document.addEventListener('visibilitychange', () => sky.classList.toggle('paused', document.hidden));
    mood();
    light();
  }

  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();
  return { init, step };
})();

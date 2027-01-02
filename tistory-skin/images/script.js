(() => {
const BGM = new URL('bgm.mp3', document.currentScript.src).href;   // 브금: 이 파일과 같은 곳(파일업로드)에 올린 bgm.mp3
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const go = u => { if (!window.skinBgm?.go(u)) location.href = u; };   // 노래가 켜져 있으면 끊기지 않게 창 안에 연다 (맨 아래 '브금')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover:none)').matches;   // 손가락으로 쓰는 화면. 누른 자리에 새로 뜬 것이 가리킨 것처럼 열리지 않게 한다

/* ── 장식 도안 ─────────────────────────────
   곡률이 서서히 조여드는 선(클로소이드)을 그리고 좌우로 뒤집습니다.
   [x, y, 시작 각도, 길이, 처음 도는 각, 끝에서 감기는 각, 감김 속도, 굵기, 끝점 크기, 깊이]
   깊이: 선이 뻗을수록 앞(+)이나 뒤(-)로 휘어, 돌렸을 때 입체로 보입니다. */
const LINES = [
  [0, -24, -6, 900, -150, -1500, 2.6, 8.6, 12, 210], [0, 24, 6, 980, 150, 1450, 2.6, 8.6, 12, 210],
  [0, -190, -58, 760, -46, 1500, 3, 6.4, 10, -150], [0, 200, 58, 820, 46, -1500, 3, 6.4, 10, -150],
  [0, 0, -14, 820, -60, 860, 1.7, 6.4, 11, -90],
  [0, -400, -88, 250, 120, 560, 1.6, 3.6, 7, 130], [0, 420, 88, 250, -120, -560, 1.6, 3.6, 7, 130],
];
const STEPS = 120;
const PATHS = LINES.flatMap(([x0, y0, h, L, a, b, p, W, R, D]) => {
  const pts = []; let x = x0, y = y0, t = h * Math.PI / 180;
  for (let i = 0; i <= STEPS; i++) {
    const s = i / STEPS;
    pts.push([x, y, D * Math.sin(s * Math.PI / 2) ** 1.5, 1.1 + W * Math.sin(Math.PI * Math.min(1, s ** .8)) ** 1.6]);
    t += (a + b * s ** p) * Math.PI / 180 / STEPS; x += Math.cos(t) * L / STEPS; y += Math.sin(t) * L / STEPS;
  }
  return [1, -1].map(m => ({ R, pts: pts.map(([x, y, z, w]) => [x * m, y, z, w]) }));
});
const EYE = 3000;
const project = ([x, y, z], yaw, pitch) => {
  const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = z * Math.cos(yaw) - x * Math.sin(yaw);
  const Y = y * Math.cos(pitch) - Z * Math.sin(pitch), k = EYE / (EYE - (Z * Math.cos(pitch) + y * Math.sin(pitch)));
  return [X * k, Y * k, k];
};
function ornament(svg, { grow = 1, yaw = 0, pitch = 0, bold = 1 } = {}) {
  let out = '';
  PATHS.forEach(({ pts, R }, i) => {
    const g = Math.max(0, Math.min(1, grow * 1.5 - (i >> 1) * .07)), n = Math.max(2, Math.round(STEPS * g)), q = pts.slice(0, n + 1).map(v => project(v, yaw, pitch)), l = [], r = [];
    q.forEach(([x, y, k], j) => {
      const A = q[Math.max(0, j - 1)], B = q[Math.min(n, j + 1)], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, w = pts[j][3] * bold * k;
      l.push(`${(x - dy / d * w).toFixed(1)} ${(y + dx / d * w).toFixed(1)}`); r.push(`${(x + dy / d * w).toFixed(1)} ${(y - dx / d * w).toFixed(1)}`);
    });
    const e = q[n];
    out += `<path d="M${l.join('L')}L${r.reverse().join('L')}Z"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="${(R * bold * e[2] * Math.min(1, g * 1.4)).toFixed(1)}"/>`;
  });
  svg.setAttribute('viewBox', '-620 -620 1240 1240'); svg.innerHTML = out;
}
window.ornament = ornament;
$$('svg[data-ornament]').forEach(s => ornament(s, { bold: s.dataset.ornament === 'seal' ? 2.1 : 1 }));

/* ── 하프톤 ─────────────────────────────
   글자를 보이지 않는 캔버스에 그려 농도를 읽고, 45도로 엇갈린 망점으로 다시 찍습니다. */
const soft = v => (v = Math.max(0, Math.min(1, v)), v * v * (3 - 2 * v)), dotColor = () => getComputedStyle(document.documentElement).getPropertyValue('--dot');
const mask = (w, h, q, draw) => {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q);
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(q, q); draw(g);
  const px = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
  return (x, y, r) => { let sum = 0; for (const [a, b] of [[0, 0], [-r, 0], [r, 0], [0, -r], [0, r]]) { const X = Math.round((x + a) * q), Y = Math.round((y + b) * q); if (X >= 0 && Y >= 0 && X < W && Y < H) sum += px[(Y * W + X) * 4 + 3]; } return sum / 1275; };
};
const stamp = (c, w, h, cell, tone, tint = dotColor()) => {
  const dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = h * dpr;
  const k = c.getContext('2d'); k.scale(dpr, dpr); k.fillStyle = tint; k.beginPath();
  for (let r = 0, y = 0; y < h + cell; r++, y = r * cell / 2) for (let x = r % 2 ? cell / 2 : 0; x < w + cell; x += cell) {
    const R = cell * .5 * Math.sqrt(tone(x, y)); if (R > .15) { k.moveTo(x + R, y); k.arc(x, y, R, 0, 7); }
  }
  k.fill();
};
// 점을 찍은 판을 그림 파일로 굳힌다. 글꼴이 늦게 와 다시 그리면 마지막 판만 쓴다. 판을 그대로 두면 탭이 떠오르는 동안 매번 다시 칠하느라 끊긴다
const plate = cls => Object.assign(new Image(), { className: cls, alt: '' });
const bake = (img, ...how) => { const c = document.createElement('canvas'), turn = img.turn = (img.turn || 0) + 1; stamp(c, ...how); c.toBlob(b => { if (!b || img.turn !== turn) return; const old = img.src; img.src = URL.createObjectURL(b); if (old) URL.revokeObjectURL(old); }); };
const inkFont = (size, el) => `${size}px ${getComputedStyle(el).fontFamily}`, ruler = document.createElement('canvas').getContext('2d');
const fontReady = el => document.fonts?.load(inkFont(40, el).split(',')[0], el.textContent).catch(() => {}) || Promise.resolve();
// 배경에 크게 깔리는 블로그 이름은 두 줄로 나눈다: "/" 로 직접 나눈 곳 → 아래 낱말 앞 → 가운데에 가까운 띄어쓰기
const BREAK_BEFORE = ['lovers'];
const twoLines = t => {
  if (t.includes('/')) return t.split('/').map(v => v.trim()).filter(Boolean);
  const cut = BREAK_BEFORE.map(b => t.toLowerCase().lastIndexOf(b)).find(i => i > 0) ?? [...t.matchAll(/\s+/g)].map(m => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0];
  return cut ? [t.slice(0, cut).trim(), t.slice(cut).trim()] : [t];
};
// 줄마다 자리를 잰다. 첫 줄은 왼쪽, 마지막 줄은 오른쪽 끝에 맞춰 엇갈린다
const setLines = (lines, size, el, slide = 1, lead = .74) => {
  ruler.font = inkFont(size, el); const ms = lines.map(t => ruler.measureText(t)), ws = ms.map(m => m.actualBoundingBoxLeft + m.actualBoundingBoxRight), n = lines.length - 1, w = Math.max(...ws) * (n ? 1.08 : 1), up = ms[0].actualBoundingBoxAscent;
  const h = up + n * size * lead + ms[n].actualBoundingBoxDescent;
  // 가운데를 기준으로 기울였을 때 글씨가 가장 아래로 내려오는 거리
  const low = a => Math.max(...ms.map((m, i) => { const x = (n ? (w - ws[i]) * i / n * slide : 0) - w / 2, y = up + i * size * lead + m.actualBoundingBoxDescent - h / 2; return Math.max(x * Math.sin(a), (x + ws[i]) * Math.sin(a)) + y * Math.cos(a); }));
  return { w, h, low, draw: (g, x, y) => { g.font = inkFont(size, el); lines.forEach((t, i) => g.fillText(t, x + ms[i].actualBoundingBoxLeft + (n ? (w - ws[i]) * i / n * slide : 0), y + up + i * size * lead)); } };
};
// 안쪽 화면의 큰 필기체: 글자 자리는 그대로 두고 그 위에 망점을 찍는다
const halftone = el => {
  if (el.matches('.ghost')) {
    const lines = el.lines ||= twoLines(el.textContent.trim()), W = innerWidth, wide = W > 760, one = setLines(lines, 100, el), size = Math.min(W * (wide ? .31 : .62), W * (wide ? .92 : 1.04) / one.w * 100), b = setLines(lines, size, el), cell = Math.max(3.6, Math.min(8, size / 52)), pad = cell * 2, w = Math.ceil(b.w + pad * 2), h = Math.ceil(b.h + pad * 2);
    if (!(b.w > 0 && b.h > 0)) return;
    const c = $('canvas', el) || document.createElement('canvas'), ink = mask(w, h, 1, g => b.draw(g, pad, pad)); el.replaceChildren(c); el.classList.add('dotted');
    stamp(c, w, h, cell, (x, y) => ink(x, y, cell * .16) ** .75 * .62); c.style.cssText = `position:static;display:block;width:${w}px;height:${h}px`; return;
  }
  el.style.fontSize = ''; const css = getComputedStyle(el), text = el.textContent.trim(), side = el.closest('.verso');
  let size = parseFloat(css.fontSize), m; const measure = () => { ruler.font = inkFont(size, el); m = ruler.measureText(text); };
  measure(); const room = side ? side.clientWidth - 34 - parseFloat(css.paddingLeft) : 0;
  if (room > 0 && m.actualBoundingBoxRight > room) { size *= room / m.actualBoundingBoxRight; el.style.fontSize = size + 'px'; measure(); }   // 긴 이름은 왼쪽 면 안에 들어오게
  const cell = Math.max(3.6, Math.min(8, size / 52)), pad = cell * 2;
  const l = m.actualBoundingBoxLeft + pad, t = m.actualBoundingBoxAscent + pad, w = Math.ceil(l + m.actualBoundingBoxRight + pad), h = Math.ceil(t + m.actualBoundingBoxDescent + pad);
  if (!text || !(w > 0 && h > 0)) return;
  let c = $('canvas', el); if (!c) { c = document.createElement('canvas'); el.append(c); el.classList.add('dotted'); }
  const ink = mask(w, h, 1, g => { g.font = inkFont(size, el); g.fillText(text, l, t); });
  stamp(c, w, h, cell, (x, y) => ink(x, y, cell * .16) ** .75 * .62);
  const base = (size - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
  if (el.closest('.verso') && css.position === 'absolute') el.style.bottom = Math.max(0, base + m.actualBoundingBoxDescent - size) + 16 + 'px';   // 글꼴마다 다른 아래 꼬리가 잘리지 않게
  c.style.cssText = `width:${w}px;height:${h}px;left:${parseFloat(css.paddingLeft) - l}px;top:${parseFloat(css.paddingTop) + base - t}px`;
};

/* 홈과 링크 화면의 배경: 아래층은 가장자리로 갈수록 굵어지는 옅은 망점, 위층은 필기체를 찍은 망점 */
const haze = (w, h) => (x, y) => { const u = x / w - .5, v = y / h - .5; return .1 * soft(Math.hypot(u * 1.5, v * 1.35) * 1.3 - .38 + .16 * Math.sin(u * 5 - v * 6)); };
const backdrop = (root, word) => {
  const tones = ['shade', 'word'].map(n => plate('tone ' + n)), lines = twoLines(word.textContent.trim());
  root.prepend(...tones);
  const print = () => {
    const w = root.clientWidth, h = root.clientHeight, wide = w > 760, cell = wide ? 9 : 6.5, tilt = parseFloat(getComputedStyle(word).rotate) || 0; if (!w || !h) return;
    // 글꼴마다 폭이 달라서, 이름이 화면을 살짝 넘치도록 크기를 맞춘다
    const flat = Math.abs(tilt) < 30, unit = setLines(lines, 100, word), many = lines.length > 1, fit = (flat ? w * (many ? wide ? 1.28 : 1.5 : 1.16) : h * (many ? .92 : 1.06)) / unit.w * 100;
    const size = many ? Math.min(w * (wide ? .52 : .95), fit, (flat ? h * 1.3 : w * 1.5) / unit.h * 100) : Math.max(w * .2, Math.min(w * (wide ? .52 : .95), fit)), b = setLines(lines, size, word, flat ? wide ? 1 : .72 : .12);
    const mid = !many ? h * .5 : wide ? Math.max(h * .5, h * .95 - b.low(tilt * Math.PI / 180)) : h * .57;   // 두 줄 이름의 높이: PC는 바닥에서 5% 띄우고, 휴대폰은 .57 지점
    const ink = mask(w, h, .5, g => { g.translate(w / 2, mid); g.rotate(tilt * Math.PI / 180); b.draw(g, -b.w / 2, -b.h / 2); });
    bake(tones[0], w, h, cell, haze(w, h));
    const dot = wide ? 11.5 : 7.5;   // 필기체 망점의 굵기: 클수록 글자가 흐려진다
    bake(tones[1], w, h, dot, (x, y) => ink(x, y, dot * .42) ** .8 * .5);
    root.ink = ink; root.dispatchEvent(new Event('inked'));      // 필기체가 깔린 자리를 다른 곳에서도 볼 수 있게
  };
  let later = 0; print(); fontReady(word).then(print);
  addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => fontReady(word).then(print), 120); });
};

/* 이름에 커서를 올리면 필기체로 BIG배 커진다(style.css 의 --big). 그때 글씨가 차지하는 폭을 미리 재서 선이 글자를 뚫지 않게 한다 */
const swash = el => {
  const cs = getComputedStyle(el), big = parseFloat(cs.getPropertyValue('--big')) || 1; ruler.font = `400 ${parseFloat(cs.fontSize)}px ${cs.getPropertyValue('--script')}`;
  const m = ruler.measureText(el.textContent); return { w: m.width, big, l: m.actualBoundingBoxLeft * big, r: m.actualBoundingBoxRight * big };
};
const swashReady = el => document.fonts?.load('40px ' + getComputedStyle(el).getPropertyValue('--script').split(',')[0], el.textContent).catch(() => {}) || Promise.resolve();

// 필기체는 이름마다 같은 배율(--big)로 커진다. 숫자만 있는 이름은 숫자 모양이 또렷한 필기체를 쓰고, 한글 이름은 필기체가 없으니 조금만 커진다
$$('.linkset b').forEach(b => {
  const t = b.textContent, big = parseFloat(getComputedStyle(b).getPropertyValue('--big')) || 1; if (/[a-z]/i.test(t)) return;
  const number = /\d/.test(t) && !/\p{L}/u.test(t); if (number) b.style.setProperty('--script', '"Pinyon Script",cursive');
  b.style.setProperty('--big', number ? big * .86 : 1.3);
});

// 자판이 떠 있을 때 로고를 누르면 자판이 닫히며 로고가 손가락 밑에서 밀려나 첫 번째 터치가 사라진다. 손을 떼는 순간 바로 이동시킨다
$$('.seal').forEach(a => a.addEventListener('touchend', e => {
  const f = document.activeElement, t = e.changedTouches[0], r = a.getBoundingClientRect();
  if (!a.href || !f?.matches('input,textarea,[contenteditable]') || t.clientX < r.left || t.clientX > r.right || t.clientY < r.top || t.clientY > r.bottom) return;
  e.preventDefault(); f.blur(); go(a.href);
}));

const body = document.body, home = body.id === 'tt-body-index';

/* ── 홈: 관이 열려 평면도가 되는 메뉴 ─────────────────
   첫 화면은 십자가가 박힌 관. 누르면 관의 테두리가 벽으로 펼쳐지고 십자가는 로고가 놓인 방이 된다.
   방 번호는 핀 번호(1~8)와 같고, 이름과 주소는 스킨 편집의 '버튼'에서 바꾼다. 오른쪽 위 버튼은 평면과 입체를 오간다.
   입체는 끌어서 돌리고 눕히며, 휠이나 두 손가락으로 확대한다(방향키로도 돌아간다). 평면으로 돌아가면 처음 각도로 되돌린다.
   좌표는 도면 안의 단위(가로 640, 세로 520). b 방, lab·up 평면·입체일 때 이름이 놓이는 자리, way 입구에서 방까지 가는 길, from 입구에서 떠나는 자리 */
if (home && $('.plan')) {
  const ROOMS = [
    { b: [0, 330, 190, 520], lab: [16, 354], up: [95, 410], way: [[300, 422], [95, 422]] },
    { b: [0, 150, 150, 330], lab: [16, 174], up: [75, 226], way: [[300, 422], [170, 422], [170, 238], [75, 238]] },
    { b: [190, 90, 450, 360], lab: [206, 114], from: 320, way: [[320, 420], [320, 346]] },
    { b: [150, 0, 310, 90], lab: [166, 24], up: [230, 50], way: [[300, 422], [170, 422], [170, 64], [230, 64]] },
    { b: [310, 0, 450, 90], lab: [326, 24], up: [380, 50], way: [[300, 345], [420, 345], [420, 116], [380, 116], [380, 64]] },
    { b: [450, 0, 640, 200], lab: [466, 24], up: [545, 90], way: [[300, 345], [420, 345], [420, 142], [545, 142], [545, 100]] },
    { b: [450, 200, 640, 360], lab: [466, 224], up: [545, 276], way: [[300, 345], [420, 345], [420, 282], [545, 282]] },
    { b: [190, 360, 640, 520], lab: [206, 384], up: [450, 440], way: [[300, 440], [415, 440]] },
  ];
  const HALL = 2, LOGO = [320, 222.2], WIDE = 168, CLEAR = [320, 225, 93];   // 로고가 놓인 방, 로고 자리와 폭(그림의 가운데가 방 한가운데에 오는 자리), 둘레를 비우는 원
  const OUTER = 'M264 520V529H-9V141H141V-9|M336 520V529H649V-9H141|M264 520H0V150H150V0|M336 520H640V0H150', INNER = 'M150 150V212|M150 256V330|M0 330H150|M190 90V130|M190 180V396|M190 448V520|M190 90H360|M404 90H450|M310 0V90|M450 0V120|M450 164V262|M450 306V360|M450 200H640|M190 360H276|M340 360H640';
  const DOORS = [[150, 212, 44, 90, 1, 1], [150, 90, 40, 0, -1, 3], [360, 90, 44, 0, -1, 4], [450, 120, 44, 90, -1, 5], [450, 262, 44, 90, -1, 6], [190, 396, 52, 90, 1, 0]];   // x, y, 폭, 각도, 열리는 쪽, 방
  const HULL = [[100, 0], [360, 0], [460, 230], [350, 860], [110, 860], [0, 230]], RIM = [[112, 18], [348, 18], [440, 231], [334, 842], [126, 842], [20, 231]], GREY = '#a9abb3', PALE = '#c2c4cb';

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (v, a, b) => clamp((v - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, io = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 4;
  const f = v => (+v).toFixed(2), rad = d => d * Math.PI / 180, line = P => 'M' + P.map(p => p.map(f).join(' ')).join('L');
  // cubic-bezier(.3,1.4,.4,1): 탭 위 로고(.seal)가 도는 것과 같은 곡선
  const swing = x => { if (x <= 0 || x >= 1) return clamp(x); let a = 0, b = 1, u = x; const B = (p, q) => 3 * (1 - u) ** 2 * u * p + 3 * (1 - u) * u * u * q + u ** 3; for (let i = 0; i < 18; i++) { u = (a + b) / 2; B(.3, .4) < x ? a = u : b = u; } return B(1.4, 1); };
  const el = (tag, at, par) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); par.append(e); return e; };
  // 값이 그대로면 건드리지 않는다: 바뀐 선만 다시 그려져 가볍다
  const set = (e, k, v) => { const was = e.was ||= {}; if (was[k] !== v) { was[k] = v; e.setAttribute(k, v); } }, thick = (e, v) => { if (e.sw !== v) e.style.strokeWidth = e.sw = v; };
  const put = (e, v) => set(e, 'transform', v), op = (e, v) => set(e, 'opacity', f(clamp(v))), seen = (e, v) => { v = !!v; if (e.vis !== v) { e.vis = v; e.style.display = v ? '' : 'none'; } };
  const inked = (g, o, key = JSON.stringify(o)) => { if (g.key !== key) { g.key = key; ornament(g, o); } };

  const root = $('.home'), plan = $('.plan', root), art = $('svg', plan), halo = $('.halo', root), lid = $('.enter', root), dim = $('.dim', root), cube = $('svg', dim);
  const pins = []; $$('.pin', root).forEach(a => pins[parseInt(a.textContent) - 1] = a);
  const opened = () => !['', '#', '#home'].includes(location.hash), covered = () => document.hidden || !!$('.panel:target') || document.documentElement.classList.contains('paned');
  /* p 관이 열린 정도, q 고른 방으로 넘어가는 정도, d3 입체가 된 정도, hv 방마다 가리킨 정도, near 닫힌 관을 가리킨 정도 */
  let spot = null, p = 0, q = 0, d3 = 0, near = 0, mx = 0, my = 0, clock = 0, dt = 0, hv = ROOMS.map(() => 0), want = opened(), want3 = false, pick = -1, hot = -1, over = -1, keyed = -1, close = false, tip = 0, lean = 0, tx = 0, ty = 0, last = -1e9, moved = 0, down = null, raf = 0, prev = 0, draw = null, drawn = '', ready = false, busy = false, veil = 0, gone = false, seal = [0, 0, 1], map = [1, 0, 0], INK = '#000';
  /* 입체를 보는 눈: yaw 돌린 각도, tilt 세운 각도, vy·vt 놓은 뒤 미끄러지는 속도, z·x·y 확대와 옮긴 거리(대문자는 가려는 값), free 손으로 돌리기 시작한 정도 */
  const eye = { yaw: 0, tilt: 0, vy: 0, vt: 0, z: 1, x: 0, y: 0, Z: 1, X: 0, Y: 0, free: 0 }, fingers = new Map(), HIGH = 86, NEAR = 2.8, FAR = .7; let rest = 34, lean0 = -36, wide = true, LOW = 20, center = [0, 0], swung = 0;
  const bound = () => { eye.tilt = clamp(eye.tilt, LOW - rest, HIGH - rest); eye.Z = clamp(eye.Z, FAR, NEAR); const m = Math.max(0, eye.Z - 1) * (wide ? 340 : 130); eye.X = clamp(eye.X, -m, m); eye.Y = clamp(eye.Y, -m, m); root.classList.toggle('near', eye.Z > 1.2); };
  // 화면의 한 점을 붙잡은 채 확대한다
  const scale = (k, [x, y]) => { const was = eye.Z; eye.Z = clamp(was * k, FAR, NEAR); const g = 1 - eye.Z / was; eye.X += (x - center[0] - eye.X) * g; eye.Y += (y - center[1] - eye.Y) * g; bound(); };
  const onPlan = (x, y) => { const h = root.getBoundingClientRect(); return [(x - h.left - map[1]) / map[0], (y - h.top - map[2]) / map[0]]; };

  /* 십자가 무늬: 방마다 모양이 다르고, 가리키면 검정과 회색이 번갈아 차오른다. PAPER 에 적은 방에는 평소에도 옅게 깔린다.
     비워 둘 자리는 십자가를 빼지 않고 그 위를 종이색으로 덮어서 둘레가 매끈하다 */
  const PAPER = [7], spin = (x, y, i) => [[x, y], [-y, x], [-x, -y], [y, -x]][i], four = q => [0, 1, 2, 3].map(q).join(''), arm = P => four(i => line(P.map(p => spin(...p, i))) + 'Z'), bead = (x, y, r) => `M${x - r} ${y}Q${x - r} ${y - r} ${x} ${y - r}Q${x + r} ${y - r} ${x + r} ${y}Q${x + r} ${y + r} ${x} ${y + r}Q${x - r} ${y + r} ${x - r} ${y}Z`;
  const PATTEE = 'M0 0' + four(i => { const [x, y] = spin(0, -1, i), p = (u, v) => f(x * u - y * v) + ' ' + f(y * u + x * v); return `L${p(1.3, -1.3)}L${p(10, -4.2)}Q${p(9.2, 0)} ${p(10, 4.2)}L${p(1.3, 1.3)}`; }) + 'Z';
  const MOTIF = [PATTEE,                                                                                                            // 끝이 벌어진 십자가
    arm([[-.7, 0], [-.7, -7.2], [.7, -7.2], [.7, 0]]) + four(i => [[0, -9.8], [-2, -7], [2, -7]].map(p => bead(...spin(...p, i), 1.7)).join('')),   // 세 잎
    PATTEE,
    arm([[0, -3], [-2.7, -6.6], [0, -10.5], [2.7, -6.6]]) + bead(0, 0, 1.3),                                                         // 마름모 넷
    arm([[0, 0], [-4.2, -10], [0, -7], [4.2, -10]]),                                                                                 // 몰타
    'M0 -11.5Q1.2 -1.2 11.5 0Q1.2 1.2 0 11.5Q-1.2 1.2 -11.5 0Q-1.2 -1.2 0 -11.5Z',                                                   // 별빛
    arm([[0, 0], [-3.4, -10], [3.4, -10]]),                                                                                          // 쐐기
    'M-.65 -10.3L.65 -10.3L.65 -4.25L6.2 -4.25L6.2 -2.95L.65 -2.95L.65 12.7L-.65 12.7L-.65 -2.95L-6.2 -2.95L-6.2 -4.25L-.65 -4.25Z'].map(d => [...d.matchAll(/([MLQZ])([^MLQZ]*)/g)].map(([, c, n]) => [c, (n.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number)]));                                                // 아래가 긴 십자가
  const two = v => Math.round(v * 100) / 100;
  const sew = (i, v, size, gap, big) => {
    const { b: [x0, y0, x1, y1], way } = ROOMS[i], [fx, fy] = way.at(-1), w = x1 - x0, h = y1 - y0, D = Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => Math.hypot(x - fx, y - fy))), nx = Math.max(2, Math.round(w / gap) * 2), ny = Math.max(2, Math.round(h / gap) * 2); let d = '';
    for (let k = 1; k < ny; k++) for (let j = 1 + k % 2; j < nx; j += 2) { const x = x0 + j * w / nx, y = y0 + k * h / ny, u = size * (1 + 3.6 * big) * seg(v * 1.25 - Math.hypot(x - fx, y - fy) / D, 0, .25) / 10; if (u < .01) continue; for (const [c, n] of MOTIF[i]) { d += c; for (let e = 0; e < n.length; e += 2) d += two(x + n[e] * u) + ' ' + two(y + n[e + 1] * u) + ' '; } }
    return d;
  };

  const build = () => {
    const W = plan.clientWidth, H = plan.clientHeight; if (!W || !H) return;
    const pc = W > 640 && W > H * .95, [vx, vy, vw, vh] = pc ? [0, 60, 1440, 800] : [0, 70, 390, 690], k = Math.min(W / vw, H / vh), r = plan.getBoundingClientRect(), h = root.getBoundingClientRect(), ox = r.left - h.left + (W - vw * k) / 2 - vx * k, oy = r.top - h.top + (H - vh * k) / 2 - vy * k;
    map = [k, ox, oy]; INK = getComputedStyle(root).getPropertyValue('--ink').trim() || '#0b0b0c'; art.setAttribute('viewBox', [vx, vy, vw, vh].join(' ')); art.replaceChildren();
    const s = Math.min(root.clientWidth * .92, root.clientHeight * .8); halo.style.width = halo.style.height = s + 'px'; stamp(halo, s, s, s / 70, () => .3, '#d3d4d9');
    const V = pc ? { k: 1.04, x: 720, y: 448, k3: .94, y3: 446, h: 50, dx: -36, size: 16.5, gap: 21, motif: 6.2, turn: -36, lie: .56 } : { k: .555, x: 195, y: 410, k3: .45, y3: 404, h: 26, dx: -13, size: 14, gap: 30, motif: 9, turn: -24, lie: .66 }, box = pc ? { k: .6, x: 720, y: 456 } : { k: .5, x: 195, y: 412 };
    lid.style.cssText = `left:${ox + (box.x - 230 * box.k) * k}px;top:${oy + (box.y - 430 * box.k) * k}px;width:${460 * box.k * k}px;height:${860 * box.k * k}px`;
    wide = pc; LOW = pc ? 20 : 28; lean0 = V.turn; rest = Math.asin(V.lie) * 180 / Math.PI; center = [V.x + V.dx, V.y3]; bound(); draw = make(pc, V, box); drawn = '';
  };

  const make = (pc, V, box) => {
    /* 관의 꼭짓점마다 옮겨 갈 벽의 자리. 왼쪽 어깨는 접혀서 집의 꺾인 모서리가 된다 */
    const fold = P => [...P, [0, 1].map(i => (P[5][i] + P[0][i]) / 2)], wall = d => [[150 - d, -d], [640 + d, -d], [640 + d, 200], [640 + d, 520 + d], [-d, 520 + d], [-d, 150 - d], [150 - d, 150 - d]];
    const latin = (up, side, low, w, e) => [[-w, -w], [-e, -up], [e, -up], [w, -w], [side, -e], [side, e], [w, w], [e, low], [-e, low], [-w, w], [-side, e], [-side, -e]].map(([a, b]) => [230 + a, 262 + b]);
    const A = v => [box.x + (v[0] - 230) * box.k, box.y + (v[1] - 430) * box.k], B = v => [V.x + (v[0] - 320) * V.k, V.y + (v[1] - 260) * V.k];
    const room = [[190, 170], [190, 90], [450, 90], [450, 170], [450, 173], [450, 215], [450, 270], [450, 360], [190, 360], [190, 270], [190, 215], [190, 173]];
    const casing = [[fold(HULL), wall(9), pc ? 2.2 : 2], [fold(RIM), wall(0), pc ? .9 : .8], [latin(172, 128, 456, 15, 28), room, pc ? .9 : .8]].map(([a, b, w]) => ({ a: a.map(A), b: b.map(B), w, e: el('path', { class: 'l' }, art) })), body = el('path', { class: 'k' }, art), y1 = A([0, 262])[1], y2 = B(LOGO)[1];

    const zoom = el('g', {}, art), floor = el('g', {}, zoom);
    ROOMS.forEach(({ b: [x, y, X, Y] }, i) => pins[i] && el('rect', { class: 'hit', 'data-i': i, x, y, width: X - x, height: Y - y }, floor));
    // 십자가 무늬(옅은 벽지, 차오르는 무늬, 들어갈 때 방을 채우는 색)와 그 위를 비우는 종이색
    const cloth = ROOMS.map(({ b: [x, y, X, Y] }, i) => { const at = { x, y, width: X - x, height: Y - y }; el('rect', at, el('clipPath', { id: 'room' + i }, floor)); return { pale: PAPER.includes(i) && el('path', { fill: PALE }, floor), ink: el('path', { fill: i % 2 ? GREY : INK }, floor), flood: el('rect', { ...at, fill: i % 2 ? GREY : INK }, floor) }; });
    const veils = ROOMS.map(() => el('path', { class: 'veil' }, floor)), road = el('path', { class: 'veil road' }, floor), ring = el('circle', { class: 'blank' }, floor), yard = el('circle', { class: 'blank', cx: CLEAR[0], cy: CLEAR[1], r: CLEAR[2] }, floor);
    const weave = (e, o, v, ...rest) => { const on = o > .003 && v > .005; seen(e, on); if (!on) return; op(e, o); const key = [v.toFixed(3), ...rest.map(n => n.toFixed(3))].join(); if (e.key !== key) { e.key = key; e.setAttribute('d', sew(+e.room, v, ...rest)); } };
    cloth.forEach((c, i) => [c.pale, c.ink].forEach(e => e && (e.room = i)));
    const doors = DOORS.map(d => ({ d, arc: el('path', { class: 'g' }, floor), leaf: el('path', { class: 'l' }, floor) })), trace = el('path', { class: 'l' }, floor), me = el('g', { class: 'me' }, floor), RING = pc ? 12.5 : 18, GAP = pc ? 7 : 11; trace.style.strokeWidth = pc ? 1.2 : 1.1;
    el('circle', { class: 'l', r: RING }, me); el('path', { class: 'k', d: line(latin(.6, .44, .76, .05, .1).map(([x, y]) => [(x - 230) * RING, (y - 262.08) * RING])) + 'Z' }, me);   // 길 끝의 동그라미: 관과 같은 십자가가 든다
    const logo = el('g', { class: 'k' }, floor), shell = el('g', {}, zoom);
    const split = (d, outer) => d.split('|').flatMap(s => { const r = []; let x = 0, y = 0; for (const [, c, n] of s.matchAll(/([MHV])([^MHV]*)/g)) { const v = n.trim().split(' ').map(Number), a = [x, y]; if (c === 'M') { [x, y] = v; continue; } c === 'H' ? x = v[0] : y = v[0]; r.push({ q: [a, [x, y]], outer }); } return r; });
    const walls = [...split(OUTER, true), ...split(INNER)].map(o => ({ ...o, e: el('path', { class: 'wall' }, shell) })); let stacked = '';
    // 보는 각도에서 뒤에 있는 벽부터 쌓는다. 화면에서 가로로 겹치는 벽끼리만 겹친 자리의 깊이를 견준다
    const stack = a => {
      const c = Math.cos(a), s = Math.sin(a), W = walls.map(o => o.q.map(([x, y]) => [x * c - y * s, x * s + y * c]).sort((a, b) => a[0] - b[0])), depth = ([a, b], u) => a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]), out = [], done = new Set();
      const behind = (A, B) => { const l = Math.max(A[0][0], B[0][0]), r = Math.min(A[1][0], B[1][0]); return r - l > .001 && depth(A, (l + r) / 2) < depth(B, (l + r) / 2) - .001; };
      const visit = i => { if (done.has(i)) return; done.add(i); W.forEach((w, j) => j !== i && behind(w, W[i]) && visit(j)); out.push(i); }; W.forEach((_, i) => visit(i));
      const key = out.join(); if (key !== stacked) { stacked = key; shell.append(...out.map(i => walls[i].e)); }
    };
    const flying = el('g', { class: 'k' }, art);   // 십자가에서 태어날 때와 탭으로 날아갈 때의 로고
    const ways = ROOMS.map(r => { const P = [[r.from || 300, 566], ...r.way]; let T = 0; return { P, L: P.map((v, j) => j ? T += Math.hypot(v[0] - P[j - 1][0], v[1] - P[j - 1][1]) : 0) }; });
    const names = ROOMS.map((_, i) => { const plate = el('path', { class: 'plate', 'data-i': i }, zoom), e = el('text', { 'text-anchor': 'middle', 'font-size': V.size }, zoom); e.textContent = pins[i]?.lastElementChild.textContent || ''; return { e, plate, w: e.textContent ? e.getComputedTextLength() : 0 }; });
    let to = 7, walk = 0;

    return () => {
      const t = io(d3), on = seg(p, .54, 1), aim = pick >= 0 ? pick : hot, fly = pick === HALL && q > 0 && !still, n = near * (1 - seg(p, 0, .2)), late = seg(on, .55, .85);

      // 관
      casing.forEach(({ a, b, w, e }, i) => {
        const cross = i === 2, show = p < (cross ? .78 : .56) && t < .3; seen(e, show); if (!show) return;
        set(e, 'd', line(a.map((v, j) => { const d = cross ? 0 : Math.abs(j / a.length - .5) * .16, u = (cross ? io(seg(p, .06, .5)) : io(seg(p, .02 + d, .44 + d))) + n * .025; return [mix(v[0], b[j][0], u), mix(v[1], b[j][1], u)]; })) + 'Z');
        thick(e, f(mix(w, pc ? 1.3 : 1.1, seg(p, 0, .5)))); if (cross) op(e, 1 - seg(p, .6, .78));
      });
      seen(body, p < .3); const rise = io(seg(p, .06, .5));
      if (p < .3) { const z = 1 - io(seg(p, 0, .26)); set(body, 'd', line(latin(172 * mix(.2, .93, z), 128 * mix(.2, .9, z), 456 * mix(.1, .97, z), 7 * z, 15 * z).map(A).map(([x, y]) => [x, y + (y2 - y1) * rise])) + 'Z'); }
      const born = p > .2 && p < .9 && t < .3; seen(flying, born || fly);
      if (born) { inked(flying, { grow: io(seg(p, .2, .56)), bold: 1.35 }); put(flying, `translate(${box.x} ${f(mix(y1, y2, rise))}) scale(${WIDE * V.k / 1240})`); op(flying, 1 - t * 4); }

      // 도면을 놓는 자리. t 가 0 이면 평면, 1 이면 벽이 선 입체
      seen(zoom, on > 0); if (!on) return;
      const shy = 1 - eye.free, a = rad((V.turn + eye.yaw + mx * 12 * shy + (still ? 0 : Math.sin(clock * .4) * 1.6 * shy)) * t), rise3 = rad(clamp(rest + eye.tilt + my * 4 * shy, LOW, HIGH)), lie = mix(1, Math.sin(rise3), t), Z = mix(1, eye.z, t), K = mix(V.k, V.k3, t) * Z, c = Math.cos(a) * K, s = Math.sin(a) * K, h = t * V.h * Z * Math.cos(rise3) / Math.cos(rad(rest)), X = V.x + (V.dx * Math.cos(rad(eye.yaw)) + eye.x) * t, Y = mix(V.y, V.y3, t) + h * .5 + eye.y * t; if (t) stack(a);
      const m = [c, s * lie, -s, c * lie, X - 320 * c + 260 * s, Y - 320 * s * lie - 260 * c * lie], at = ([x, y], z = 0) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5] - z], T = (v, z) => at(v, z).map(f).join(' ');
      let zz = 1, zx = 0, zy = 0; const big = fly ? 0 : q;
      if (big) { const b = ROOMS[pick].b, k = io(seg(big, .03, 1)), [x, y] = at(pick === HALL ? LOGO : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); zz = mix(1, 4.4 / Z, k); zx = mix(x, pc ? 720 : 195, k) - x * zz; zy = mix(y, pc ? 460 : 415, k) - y * zz; }
      const hush = fly ? 1 - seg(q, .02, .34) : 1; put(zoom, `translate(${f(zx)} ${f(zy)}) scale(${zz.toFixed(5)})`); op(zoom, hush); put(floor, `matrix(${m.map(v => v.toFixed(5))})`);

      // 입구에서 방까지 가는 길
      if (still) { if (aim >= 0) to = aim; walk = aim >= 0 ? 1 : 0; } else if (aim >= 0 && aim !== to) { walk = Math.max(0, walk - dt * 4.5); if (!walk) to = aim; } else walk = clamp(walk + (pick >= 0 ? 2.2 : aim >= 0 ? 1.1 : -1.5) * dt);
      const { P, L } = ways[to], far = L.at(-1) * io(walk), trod = [P[0]]; for (let j = 1; j < P.length; j++) { if (far >= L[j]) { trod.push(P[j]); continue; } const u = (far - L[j - 1]) / (L[j] - L[j - 1]); trod.push([mix(P[j - 1][0], P[j][0], u), mix(P[j - 1][1], P[j][1], u)]); break; }
      const go = late * (pick === HALL && q > 0 ? 1 - seg(q, .02, .16) : 1), shut = pick >= 0 && pick !== HALL && !still ? 1 - io(seg(q, .5, .76)) : 1;   // 방에 다 들어서면 동그라미와 길이 먼저 닫히고, 그 뒤에 탭이 망점으로 열린다
      set(trace, 'd', line(trod)); put(me, `translate(${trod.at(-1).map(f)}) scale(${shut.toFixed(3)})`); op(me, shut < .01 ? 0 : go); op(trace, go * seg(shut, .3, .9));

      // 십자가 무늬와 비워 둘 자리
      const way = (pc ? 4.5 : 3.6) / K, lane = pick === HALL ? 1 - seg(q, .02, .2) : shut;
      cloth.forEach(({ pale, ink, flood }, i) => {
        const v = hv[i], grown = i === pick ? big : 0, { lab: [x, y] } = ROOMS[i], w = names[i].w / 2 / K, g = v < .01 ? 1 - t : (1 - io(seg(grown, .05, .55))) * (1 - t), tall = V.size * .84 / K * g, half = Math.max(.01, (w + 9 / K) * g - tall), held = w && tall > .05 && (v > .01 || pale);
        if (pale) weave(pale, pins[i] && v < .995 ? late * (1 - v) * (1 - seg(big, .05, .5)) : 0, 1.25, mix(.7, 1, v) * V.motif, V.gap, 0);
        weave(ink, v < .01 || grown > .76 ? 0 : pale ? seg(v, 0, .4) : 1, v, V.motif, V.gap, grown); set(ink, 'clip-path', grown ? `url(#room${i})` : 'none'); seen(flood, grown > .36); op(flood, seg(grown, .36, .75));
        seen(veils[i], held); if (held) { set(veils[i], 'd', `M${f(x + w - half)} ${f(y)}H${f(x + w + half)}`); thick(veils[i], f(tall * 2)); }
      });
      const shown = go > .02 && lane > .01; seen(road, shown); seen(ring, shown); seen(yard, hv[HALL] > .01);
      if (shown) { set(road, 'd', line(trod)); thick(road, f(way * lane * 2)); const [x, y] = trod.at(-1); set(ring, 'cx', f(x)); set(ring, 'cy', f(y)); set(ring, 'r', f((RING + GAP) * lane)); }
      // 이름. 입체에서는 벽 위에 떠서 읽히도록 뒤에 종이색 판을 대고, 로고가 놓인 방의 이름은 늘 로고 너머에 둔다
      names.forEach(({ e, plate, w }, i) => {
        const r = ROOMS[i], up = r.up || [LOGO[0] - Math.sin(a) * 106, LOGO[1] - Math.cos(a) * 106], [x, y] = at([mix(r.lab[0] + w / 2 / K, up[0], t), mix(r.lab[1], up[1], t)], h * (i === HALL ? .06 + hv[i] * .2 : mix(.72, 1.2, hv[i]))), n = seg(on, .55 + i * .03, .7 + i * .03) * (i === pick ? 1 - q * 3 : 1), W = w / 2 + 4, H = V.size * .56;
        set(e, 'x', f(x)); set(e, 'y', f(y + V.size * .34)); op(e, n); set(plate, 'd', w ? `M${f(x - W)} ${f(y - H)}H${f(x + W)}V${f(y + H)}H${f(x - W)}Z` : ''); op(plate, n * seg(t, .5, 1));
      });

      // 벽과 문. 입체에서 방을 가리키거나 고르면 벽이 유리처럼 맑아져 안쪽의 동그라미가 가려지지 않는다
      if (h > .3) { const v = f((1 - io(seg(big, .02, .4))) * (1 - .5 * Math.max(...hv))); if (shell.clear !== v) shell.style.setProperty('--clear', shell.clear = v); }
      walls.forEach((o, i) => { const n = o.outer ? 1 : io(seg(on, .12 + i * .004, .5 + i * .004)), [a, b] = o.q, e = [mix(a[0], b[0], n), mix(a[1], b[1], n)]; thick(o.e, f(mix(o.outer ? pc ? 1.3 : 1.1 : pc ? 1.25 : 1.1, pc ? 1.3 : 1.1, t))); set(o.e, 'd', n < .01 ? '' : `M${T(a)}L${T(e)}` + (h > .3 ? `L${T(e, h)}L${T(a, h)}Z` : '')); });
      doors.forEach(({ d: [x, y, w, a, side, r], arc, leaf }) => { const e = rad(a + side * 90 * mix(.28, 1, hv[r]) * late), s = rad(a), q = `${f(x + w * Math.cos(e))} ${f(y + w * Math.sin(e))}`; set(leaf, 'd', `M${x} ${y}L${q}`); set(arc, 'd', `M${f(x + w * Math.cos(s))} ${f(y + w * Math.sin(s))}A${w} ${w} 0 0 ${side > 0 ? 1 : 0} ${q}`); const o = late * clamp(1 - t * 2) * (r === pick ? 1 - seg(big, 0, .33) : 1); op(leaf, o); op(arc, o); });

      // 로고: 평소에는 가만히 있다가, 로고가 놓인 방을 고르면 반 바퀴 돌며 탭 위 로고 자리로 올라간다
      inked(logo, { grow: still ? 1 : out(seg(on, .3, .75)), bold: 1.35 }); put(logo, `translate(${LOGO}) scale(${WIDE / 1240})`); op(logo, fly ? 0 : seg(on, .3, .5));
      if (fly) { const u = io(seg(q, .1, 1)), v = io(seg(q, 0, .4)), [x, y] = at(LOGO), w = mix(WIDE * K, seal[2], u) / 1240, M = m.slice(0, 4).map((z, i) => (mix(z / K, i % 3 ? 0 : 1, v) * w).toFixed(5)); inked(flying, { bold: mix(1.35, 2.1, u) }); put(flying, `matrix(${M} ${f(mix(x, seal[0], u))} ${f(mix(y, seal[1], u))}) rotate(${f(180 * swing(seg(q, 0, .96)))})`); op(flying, 1); }
      busy = aim >= 0 ? aim !== to || walk < 1 : walk > 0;
      return fly || still || to === pick && walk === 1 && hv[pick] > .98;   // 길이 방에 닿은 뒤에 탭을 연다
    };
  };

  /* 평면·입체 버튼: 누르면 바뀔 모습을 작은 십자 도면으로 보여 준다 */
  const sides = ['b', 'v', 't'].map(c => el('path', { class: c }, cube)), PLUS = [[-3, -11], [3, -11], [3, -5], [9, -5], [9, 1], [3, 1], [3, 12], [-3, 12], [-3, 1], [-9, 1], [-9, -5], [-3, -5]];
  const glyph = () => { const t = 1 - io(d3), a = rad(-36 * t + lean * (t > .5 ? -28 : 0)), h = 6.5 * t, z = mix(.94, 1.16, t) * (1 + lean * .08), P = PLUS.map(([x, y]) => [(x * Math.cos(a) - y * Math.sin(a)) * z, (x * Math.sin(a) + y * Math.cos(a)) * z * mix(1, .56, t) + h / 2]), at = d => line(P.map(([x, y]) => [x, y - d])) + 'Z'; sides[0].setAttribute('d', h > .2 ? at(0) : ''); sides[1].setAttribute('d', h > .2 ? P.map(([x, y]) => `M${f(x)} ${f(y)}V${f(y - h)}`).join('') : ''); sides[2].setAttribute('d', at(h)); };
  const facet = v => { want3 = v; dim.setAttribute('aria-pressed', v); root.classList.toggle('solid', v); eye.vy = eye.vt = 0; if (!v) { const a = lean0 + eye.yaw; eye.yaw = a - Math.round(a / 360) * 360 - lean0; } wake(); };   // 평면으로 갈 때는 가까운 쪽으로 돌아서 눕는다

  /* 고른 방으로 들어간다. 확대가 끝나기 조금 전부터 종이색 망점이 화면을 덮고(.veiled), 탭은 그 위로 떠오른다 */
  const reset = () => { pick = over = keyed = -1; q = veil = 0; gone = false; root.classList.remove('leaving', 'veiled'); last = performance.now(); wake(); };
  const choose = i => {
    if (pick >= 0 || !want || p < .7 || !pins[i]) return; const h = root.getBoundingClientRect(), [k, x, y] = map; seal = [(innerWidth / 2 - h.left - x) / k, (40 - h.top - y) / k, 46 / k];   // 40, 46: .seal 의 가운데 높이와 로고 폭
    eye.vy = eye.vt = 0; pick = i; q = still ? 1 : 0; root.classList.add('leaving'); wake();
  };
  const inPage = u => u.hash && u.pathname + u.search === location.pathname + location.search;
  const arrive = () => {
    const u = new URL(pins[pick].href, location.href); if (!inPage(u)) { gone = true; go(u.href); return; }
    location.hash = u.hash; if (!$('.panel:target')) reset();
  };

  const frame = now => {
    raf = 0; dt = Math.min(.05, Math.max(0, now - prev) / 1000); prev = now; if (!draw) return; if (pick < 0) clock += dt;
    const e = still ? 1 : 1 - Math.exp(-dt * 9), ease = (v, to) => Math.abs(to - v) < .002 ? to : v + (to - v) * e;
    p = still ? +want : clamp(p + (want ? dt / 2.4 : -dt / .7)); near = ease(near, +(close && !want && !p));
    // 가만히 두면 방을 하나씩 비춰 준다
    hot = over >= 0 ? over : keyed; if (hot < 0 && !still && p === 1 && pick < 0 && now - last > 2600) hot = Math.floor((now - last - 2600) / 1700) % 8; if (p < .75 || !pins[hot]) hot = -1;
    hv = hv.map((v, i) => ease(v, +((pick >= 0 ? pick : hot) === i)));
    if (pick < 0 && !fingers.size && (eye.vy || eye.vt)) { eye.yaw += eye.vy * dt; eye.tilt += eye.vt * dt; bound(); const slow = still ? 0 : Math.exp(-dt * 3); eye.vy = Math.abs(eye.vy) < 1 ? 0 : eye.vy * slow; eye.vt = Math.abs(eye.vt) < 1 ? 0 : eye.vt * slow; }
    for (const [a, b] of [['z', 'Z'], ['x', 'X'], ['y', 'Y']]) eye[a] = ease(eye[a], eye[b]); eye.free = ease(eye.free, +(eye.yaw || eye.tilt || eye.Z !== 1 ? 1 : 0)); if (!d3 && !want3) Object.assign(eye, { yaw: 0, tilt: 0, vy: 0, vt: 0, z: 1, x: 0, y: 0, Z: 1, X: 0, Y: 0, free: 0 }), root.classList.remove('near');
    if (pick < 0) { mx = ease(mx, tx); my = ease(my, ty); d3 = still ? +want3 : clamp(d3 + (want3 && want ? dt : -dt) / .9); }
    const moving = pick >= 0 && q < 1; if (moving) q = clamp(q + dt / (pick === HALL ? 1.3 : 1.25));
    lean = ease(lean, tip);
    // 바뀐 것이 없으면 다시 그리지 않는다
    const state = [p, q, near, d3, pick, hot, lean, ...hv, ...(d3 ? [mx, my, clock, ...Object.values(eye)] : [])].join(); if (busy || state !== drawn) { drawn = state; glyph(); ready = draw(); }
    if (pick >= 0 && ready) {
      if (pick === HALL || still) { if (q === 1) { arrive(); return; } }
      else if (!veil) { if (q > .76) { veil = now; root.classList.add('veiled'); } }
      else if (now - veil > (inPage(new URL(pins[pick].href, location.href)) ? 330 : 260)) { arrive(); return; }   // 다른 화면은 불러오는 동안 점이 마저 덮는다
    }
    if (want || p || near !== +close) wake();
  };
  const wake = () => { if (!raf && !covered() && !gone) { if (performance.now() - prev > 100) prev = performance.now(); raf = requestAnimationFrame(frame); } };
  const gate = () => { const was = want; want = opened(); root.classList.toggle('open', want); if (!want && want3) facet(false); if (!$('.panel:target')) reset(); else if (!was) p = 1; };

  // 다른 화면에서 메뉴로 돌아왔을 때는 관을 건너뛰고 벽부터 그린다
  root.classList.toggle('open', want); if (want) p = still || $('.panel:target') ? 1 : .54; build(); gate();
  addEventListener('hashchange', gate); addEventListener('popstate', () => setTimeout(() => covered() || reset())); addEventListener('pageshow', e => e.persisted && reset()); addEventListener('visibilitychange', wake);
  let size = ''; new ResizeObserver(() => { const s = plan.clientWidth + ' ' + plan.clientHeight; if (s !== size) { size = s; build(); wake(); } }).observe(plan); document.fonts?.ready.then(() => { build(); wake(); });

  // 누른 방: 휴대폰 브라우저는 손끝을 근처의 누를 만한 곳으로 옮겨 판단하므로, 처음 닿은 자리로 직접 찾는다
  const roomFrom = ([x, y]) => roomAt({ target: document.elementFromPoint(x, y) });
  const roomAt = e => { const g = e.target?.closest?.('.hit,.plate'); return g ? +g.dataset.i : -1; }, stir = () => { last = performance.now(); wake(); };
  addEventListener('pointermove', e => {
    if (covered()) return; tx = clamp(e.clientX / innerWidth * 2 - 1, -1); ty = clamp(e.clientY / innerHeight * 2 - 1, -1); if (down) moved = Math.max(moved, Math.hypot(e.clientX - down[0], e.clientY - down[1]));
    if (e.pointerType === 'mouse' && !e.buttons && fingers.delete(e.pointerId)) root.classList.remove('turning');
    const was = fingers.get(e.pointerId); if (was && want3 && pick < 0) { turn(e, was); return; }
    if (pick < 0 && want) over = e.pointerType !== 'touch' ? roomAt(e) : moved > 8 ? roomFrom([e.clientX, e.clientY]) : over; stir();
  });
  // 한 손가락(마우스)은 돌리고 눕히기, 두 손가락은 확대와 옮기기
  const turn = (e, was) => {
    const now = [e.clientX, e.clientY], dx = now[0] - was[0], dy = now[1] - was[1], other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]; fingers.set(e.pointerId, now);
    if (other) { const mid = onPlan((now[0] + other[0]) / 2, (now[1] + other[1]) / 2); moved = 99; eye.X += dx / 2 / map[0]; eye.Y += dy / 2 / map[0]; scale(Math.hypot(now[0] - other[0], now[1] - other[1]) / (Math.hypot(was[0] - other[0], was[1] - other[1]) || 1), mid); eye.z = eye.Z; eye.x = eye.X; eye.y = eye.Y; eye.vy = eye.vt = 0; }
    else if (moved > 8) { const k = wide ? .32 : .55, gap = Math.max(8, e.timeStamp - swung) / 1000, y = eye.tilt; if (!root.classList.contains('turning')) { root.classList.add('turning'); try { art.setPointerCapture(e.pointerId); } catch { /* 이미 손을 뗀 경우 */ } } over = -1; eye.yaw -= dx * k; eye.tilt += dy * k * .8; bound(); eye.vy = mix(eye.vy, -dx * k / gap, .4); eye.vt = mix(eye.vt, (eye.tilt - y) / gap, .4); }
    swung = e.timeStamp; stir();
  };
  art.addEventListener('pointerdown', e => { if (e.button) return; if (!fingers.size) { spot = down = [e.clientX, e.clientY]; moved = 0; } fingers.set(e.pointerId, [e.clientX, e.clientY]); eye.vy = eye.vt = 0; swung = e.timeStamp; stir(); });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (!fingers.delete(e.pointerId)) return; if (e.timeStamp - swung > 70) eye.vy = eye.vt = 0; if (!fingers.size) { down = null; root.classList.remove('turning'); } if (e.pointerType === 'touch' && pick < 0) over = -1; stir(); }));
  plan.addEventListener('wheel', e => { if (!want3 || pick >= 0) return; e.preventDefault(); scale(Math.exp(-e.deltaY * (e.deltaMode ? 16 : 1) * (e.ctrlKey ? .01 : .0016)), onPlan(e.clientX, e.clientY)); stir(); }, { passive: false });
  addEventListener('keydown', e => { const d = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (!d || !want3 || covered() || pick >= 0) return; e.preventDefault(); if (still) { eye.yaw += d[0] / 6; eye.tilt += d[1] / 6; bound(); } else { eye.vy = clamp(eye.vy + d[0], -240, 240); eye.vt = clamp(eye.vt + d[1], -120, 120); } stir(); });
  document.documentElement.addEventListener('pointerleave', () => { if (pick < 0) over = -1; });
  const press = (e, i) => { if (i < 0 || moved > 8) return; if (e.metaKey || e.ctrlKey) open(pins[i].href); else choose(i); };
  art.addEventListener('click', e => { press(e, touch && spot ? roomFrom(spot) : roomAt(e)); spot = null; });
  pins.forEach((a, i) => { a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { keyed = i; stir(); } }); a.addEventListener('blur', () => keyed = -1); a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); choose(i); }); });
  const tease = v => () => { close = v; wake(); }; lid.addEventListener('pointerenter', e => e.pointerType === 'mouse' && tease(true)()); lid.addEventListener('focus', () => lid.matches(':focus-visible') && tease(true)()); ['pointerleave', 'blur', 'click'].forEach(t => lid.addEventListener(t, tease(false)));
  dim.addEventListener('click', () => { if (pick < 0) { last = performance.now(); facet(!want3); } }); dim.addEventListener('pointerenter', e => tip = +(e.pointerType === 'mouse')); dim.addEventListener('pointerleave', () => tip = 0);
  $('h1 a', root).addEventListener('click', e => { if (location.pathname !== '/') return; e.preventDefault(); if (opened()) location.hash = ''; });

  // 패널
  const focus = () => location.hash === '#search' && matchMedia('(hover:hover)').matches && $('#q')?.focus({ preventScroll: true });   // 손가락으로 쓰는 화면에서는 칸을 누를 때만 자판을 띄운다
  focus(); addEventListener('hashchange', focus);
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('.panel:target')) location.hash = 'menu'; else if (pick >= 0) reset(); else if (want) location.hash = ''; });
}

/* ── 서치: 끈에 매달린 펀칭 태그 ─────────────────────
   흰 종이에 구멍을 촘촘히 뚫고 로고 자리만 비워 둔다. 커서가 스치거나 화면을 누르거나 글자를 치면 흔들린다.
   크기는 h, 자리는 X·Y 에서, 끈과 구멍의 색은 style.css 의 .search{--thread} 에서 바꾼다. */
const lookup = home && $('.search');
if (lookup) {
  const flat = document.createElement('canvas'), tag = document.createElement('canvas'), REST = 8; flat.className = 'cord'; tag.className = 'punch'; [flat, tag].forEach(c => c.setAttribute('aria-hidden', 'true')); lookup.prepend(flat, tag);
  let seed = 4, tint = '', angle = REST, speed = 0, busy = false; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sized = (c, w, h) => { const d = Math.min(3, devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(d, d); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = tint; return g; };
  const emblem = new Path2D(), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ornament(svg, { bold: 2.9 });
  $$('path', svg).forEach(v => emblem.addPath(new Path2D(v.getAttribute('d')))); $$('circle', svg).forEach(v => { const [x, y, r] = ['cx', 'cy', 'r'].map(n => +v.getAttribute(n)); emblem.moveTo(x + r, y); emblem.arc(x, y, r, 0, 7); });

  // 점들을 부드럽게 이은 뒤, 여러 올을 꼬아 실로 그린다
  const strand = (g, P, k) => {
    const q = []; P.slice(0, -1).forEach((b, i) => { const a = P[i - 1] || b, c = P[i + 1], d = P[i + 2] || c, n = Math.max(4, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2)); for (let j = 0; j < n; j++) { const t = j / n; q.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); } }); q.push(P[P.length - 1]);
    let len = 0; const L = q.map((p, i) => i ? len += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), nor = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; });
    for (let s = 0; s < 6; s++) {
      const turn = s * 1.05 + rnd() * .5, wave = (10.5 + rnd() * 2.1) * k, wide = (1.5 + rnd() * .9) * k; g.lineWidth = (1 + rnd() * .35) * k; g.beginPath();
      q.forEach(([x, y], i) => { const d = wide * (.55 + .6 * Math.sin(L[i] / (62 * k) + 1) ** 2) * Math.sin(L[i] / wave + turn); g.lineTo(x + nor[i][0] * d, y + nor[i][1] * d); }); g.stroke();
    }
    g.lineWidth = .45 * k; g.globalAlpha = .4;
    for (let i = 0; i < len / 13; i++) { const j = Math.floor(rnd() * (q.length - 1)), [x, y] = q[j], [a, b] = nor[j], l = (3 + rnd() * 5) * k * (rnd() < .5 ? 1 : -1), f = Math.abs(l) * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + a * l, y + b * l, x + a * l + b * f, y + b * l - a * f); g.stroke(); }
    g.globalAlpha = 1;
  };
  const pose = () => { tag.style.rotate = angle.toFixed(3) + 'deg'; };
  const draw = () => {
    const W = lookup.clientWidth, H = lookup.clientHeight, wide = W > 760; if (!W || !H) return; tint = getComputedStyle(lookup).getPropertyValue('--thread').trim() || '#55565c';
    const h = wide ? Math.min(H * .43, 420) : Math.min(H * .275, 205), w = h * .64, X = W * (wide ? .25 : .4), Y = H * (wide ? .38 : .54), k = wide ? .92 : .7, top = wide ? -8 : 124, eye = h * .024, ey = h * .062;
    let g = sized(flat, W, H); const L = Y - top, b = Math.min(L * .4, W * .2), t = Math.min(L * .0125, wide ? 4 : 2.1); seed = 5;
    strand(g, [[X - .8, Y], [X - b * .3, Y - L * .16], [X - b * .82, Y - L * .33], [X - b * 1.02, Y - L * .52], [X - b * .8, Y - L * .7], [X - b * .28, Y - L * .84], [X + b * .1, Y - L]], k);
    strand(g, [[.8, 0], [6, -11], [3, -22], [6, -32], [17, -37], [29, -34], [37, -39], [38, -49], [30, -55], [22, -51], [23, -45], [27, -45]].map(([x, y]) => [X + x * t, Y + y * t]), k);
    const m = 8, cell = w / 31, r = cell * .31, nx = Math.floor(w / cell - 2.6), ny = Math.floor(h / cell - 2.6), ink = mask(w, h, 1, c => { c.translate(w / 2, h * .55); c.scale(w / 1240, w / 1240); c.fill(emblem); });
    g = sized(tag, w + m * 2, h + m * 2); g.translate(m, m); g.save(); g.fillStyle = getComputedStyle(lookup).backgroundColor; g.fillRect(0, 0, w, h); g.restore(); g.lineWidth = 1; g.strokeRect(.5, .5, w - 1, h - 1); seed = 4; g.beginPath();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (w - nx * cell) / 2 + i * cell, y = (h - ny * cell) / 2 + j * cell; if (Math.hypot(x - w / 2, y - ey) > eye * 2.8 && ink(x, y, cell * .3) < .22 && rnd() < soft((y - h * .02) / (h * .15)) * .985) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } }
    g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(w / 2, ey, eye, 0, 7); g.fill(); g.restore(); g.beginPath(); g.arc(w / 2, ey, eye, 0, 7); g.stroke();
    g.lineWidth = 1.5 * k; const y2 = ey - eye * .2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(w / 2 + i * 1.7 * k, -5 * k); g.quadraticCurveTo(w / 2 + i * 2.1 * k, y2 / 2, w / 2 + i * 1.1 * k, y2); g.stroke(); }
    for (let i = 0; i < 4; i++) { const y = (i * 1.8 - 3) * k; g.beginPath(); g.moveTo(w / 2 - 7 * k, y); g.quadraticCurveTo(w / 2, y - 3 * k, w / 2 + 7 * k, y + .6 * k); g.stroke(); }
    tag.style.left = X - w / 2 - m + 'px'; tag.style.top = Y - m + 'px'; tag.style.transformOrigin = `${w / 2 + m}px ${m}px`; pose();
  };
  const step = () => {
    speed = Math.max(-2, Math.min(2, speed)) + (REST - angle) * .012; speed *= .975; angle += speed * .5;
    if (location.hash !== '#search' || Math.abs(speed) + Math.abs(REST - angle) < .01) { busy = false; speed = 0; angle = REST; pose(); return; }
    pose(); requestAnimationFrame(step);
  };
  const push = v => { if (still) return; speed += v; if (!busy) { busy = true; requestAnimationFrame(step); } };
  let last = null, size = [0, 0], later = 0;
  lookup.addEventListener('pointermove', e => { const r = tag.getBoundingClientRect(); if (last !== null && e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top && e.clientY < r.bottom) push((last - e.clientX) * .035); last = e.clientX; });
  lookup.addEventListener('pointerdown', e => { if (e.target.closest('a,button,input')) return; const r = tag.getBoundingClientRect(); push(e.clientX > (r.left + r.right) / 2 ? 2 : -2); });
  $('#q')?.addEventListener('input', () => push(rnd() < .5 ? .7 : -.7));
  const open = () => setTimeout(() => location.hash === '#search' && push(-1.2), 420);   // 탭이 다 떠오른 뒤에 흔들린다
  const fit = () => { const W = lookup.clientWidth, H = lookup.clientHeight; if (W === size[0] && matchMedia('(hover:none)').matches && H < size[1]) return; size = [W, H]; bake(shade, W, H, W > 760 ? 9 : 6.5, haze(W, H)); draw(); };   // 자판이 올라와 화면이 낮아질 때는 다시 그리지 않는다
  const shade = plate('tone shade'); lookup.prepend(shade);
  fit(); open(); addEventListener('hashchange', open); addEventListener('resize', () => { clearTimeout(later); later = setTimeout(fit, 120); });
}

/* ── 글: 구분선 ─────────────────────
   어떤 모양의 구분선을 골라도 작은 로고로 바꾼다 */
$$('.post .body hr').forEach(e => {
  const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mark.setAttribute('class', 'divide'); mark.setAttribute('role', 'separator'); ornament(mark, { bold: 1.9 }); e.replaceWith(mark);
});

/* ── 글: 링크 카드, 사진 슬라이드 ───────────────────── */
$$('.post .body .og-image').forEach(e => {
  const src = getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)/)?.[1], blank = () => e.classList.add('blank');
  if (!src || src === location.href) return blank();
  const test = new Image(); test.onerror = blank; test.src = src;
});
// 한 줄에 유튜브 주소만 적혀 있으면 제목과 그림을 받아 와 링크 카드로 바꾼다. 받아 오지 못하면 글자 링크로 둔다
$$('.post .body p').forEach(async line => {
  const text = line.textContent.replace(/[\u200b\u00a0]/g, ' ').trim(), id = text.match(/^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|live\/))([\w-]{11})(?![\w-])\S*$/)?.[1];
  if (!id || $('img,iframe,video', line)) return;
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)); if (!r.ok) return;
    const { title, thumbnail_url: low } = await r.json(); if (!title) return;
    const card = document.createElement('figure'), a = document.createElement('a'), pic = document.createElement('div'), box = document.createElement('div'), test = new Image();
    card.dataset.keType = 'opengraph'; a.href = /^http/.test(text) ? text : 'https://' + text; a.target = '_blank'; a.rel = 'noopener'; pic.className = 'og-image'; box.className = 'og-text';
    [['og-title', title], ['og-host', 'youtube.com']].forEach(([c, t]) => { const e = document.createElement('p'); e.className = c; e.textContent = t; box.append(e); });
    // 큰 그림이 없는 영상은 작은 그림으로, 그것도 없으면 글자만
    const list = [`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, low].filter(Boolean), next = () => { const u = list.shift(); if (u) test.src = u; else pic.classList.add('blank'); };
    test.onload = () => { if (test.naturalWidth > 120) pic.style.backgroundImage = `url("${test.src}")`; else next(); }; test.onerror = next; next();
    a.append(pic, box); card.append(a); if (!line.previousElementSibling) card.style.marginTop = 0; line.replaceWith(card);
  } catch { /* 인터넷이 막힌 경우 */ }
});
$$('.post .body .imageslideblock').forEach(f => {
  const box = $('.image-container', f), shots = $$('.image-wrap', f), first = shots.length && $('img', shots[0]); if (!box || !first) return;
  const bar = document.createElement('div'), no = document.createElement('span'), nav = document.createElement('div');
  const fit = (w, h) => w > 0 && h > 0 && f.style.setProperty('--ar', w + '/' + h), real = () => fit(first.naturalWidth, first.naturalHeight);
  fit(+first.dataset.originWidth || +first.getAttribute('width'), +first.dataset.originHeight || +first.getAttribute('height'));
  if (first.complete) real(); first.addEventListener('load', real);
  let at = Math.max(0, shots.findIndex(e => e.classList.contains('selected')));
  const show = i => { at = (i + shots.length) % shots.length; shots.forEach((e, n) => e.classList.toggle('selected', n === at)); no.textContent = `(${at + 1}/${shots.length})`; };
  ['prev', 'next'].forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => show(at + (k ? 1 : -1)); nav.append(b); });
  bar.className = 'turn'; bar.append(no); if (shots.length > 1) bar.append(nav); box.after(bar); show(at);
  box.addEventListener('click', e => { if (e.target.closest('.image-wrap')) { e.preventDefault(); e.stopPropagation(); show(at + 1); } }, true);
  let x = 0; box.addEventListener('touchstart', e => x = e.touches[0].clientX, { passive: true });
  box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 40) show(at + (d < 0 ? 1 : -1)); });
});

/* ── 글: 표 ────────────────────────────
   첫 줄을 모두 굵게 썼거나 제목 칸(th)일 때만 항목 줄(.head)로 보고 밑줄을 긋는다. 항목 줄이 없는 두 칸짜리 표는 .kv */
$$('.post .body table').forEach(t => {
  if (t.closest('.another_category')) return;
  const bold = c => {
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n, any = false;
    while (n = w.nextNode()) if (n.data.trim()) { any = true; if (!n.parentElement.closest('b,strong,th')) return false; }
    return any;
  };
  const rows = [...t.rows], top = rows[0] ? [...rows[0].cells].filter(c => c.textContent.trim()) : [], head = rows.length > 1 && top.length > 0 && top.every(bold);
  t.classList.toggle('head', head); t.classList.toggle('kv', !head && rows.length > 0 && rows.every(r => r.cells.length === 2));
});

/* ── 글: 공감, 공유, 더보기 ─────────────────────
   글 끝의 로고를 티스토리 공감 줄로 옮겨 버튼으로 쓴다. 공감 여부와 숫자는 티스토리가 바꾸는 대로 따라간다 */
const cheer = $('.post .container_postbtn'), stampMark = $('.post .end');
if (cheer && stampMark) {
  cheer.classList.add('cheer'); cheer.prepend(stampMark);
  const sync = () => {
    cheer.classList.toggle('ready', !!$('.btn_post.uoc-icon', cheer)); cheer.classList.toggle('liked', !!$('.like_on', cheer));
    cheer.classList.toggle('none', !/\d/.test($('.txt_like', cheer)?.textContent || ''));   // 0이면 숫자 대신 '공감' 이 온다
  };
  sync(); const row = $('.postbtn_like', cheer);
  if (row) new MutationObserver(sync).observe(row, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
}

/* ── 글: 댓글 날짜 ─────────────────────
   댓글은 티스토리가 나중에 그려 넣으므로, 그릴 때마다 날짜를 12.20 처럼 줄여 옆에 적어 둔다 */
$('.guest .recto')?.classList.add('comments');   // 방명록도 글의 댓글과 같은 모양으로 적는다
const notes = $('.post .comments, .guest .comments');
if (notes) {
  const shorten = () => $$('.tt_date', notes).forEach(e => {
    const m = e.textContent.match(/\d{4}\D+(\d{1,2})\D+(\d{1,2})/), day = m ? m[1].padStart(2, '0') + '.' + m[2].padStart(2, '0') : '';
    if (day && e.dataset.day !== day) { e.dataset.day = day; e.title = e.textContent; }
  });
  shorten(); new MutationObserver(shorten).observe(notes, { subtree: true, childList: true, characterData: true });
}

/* ── 글: 같은 카테고리의 다른 글 ─────────────────────
   제목을 빗금으로 이어 한 문단으로 쓴다. 티스토리가 본문 끝에 넣는 표가 있으면 날짜까지 가져오고, 두 번 나오지 않게 표는 지운다 */
const others = $('.post .another_category'), mates = $('.post .related'), after = $('.post .pn');
if (after && (others || mates)) {
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const table = others ? $$('tr', others).map(tr => { const a = $('a', tr), n = parseInt($('span', tr)?.textContent.replace(/\D/g, '')) || 0; return a && { href: a.href, title: a.textContent.trim(), n, date: $('td', tr)?.textContent.trim() || '' }; }).filter(Boolean) : [];
  const rows = table.length ? table : mates ? $$('li a', mates).map(a => ({ href: a.href, title: a.textContent.trim(), n: 0, date: '' })) : [];
  if (rows.length) {
    const box = make('section', 'related'), head = make('h2'), from = others && $('h4 a, h3 a, .title a', others), run = make('p', 'run');
    if (from) { const a = make('a', '', from.textContent.trim()); a.href = from.href; head.append(a); } else head.textContent = $('h2', mates || box)?.textContent || 'More';
    rows.forEach((r, i) => {
      if (i) run.append(' ', make('i', '', '/'), ' ');
      const a = make('a'), day = (r.date.replace(/^\d{4}\D+/, '').replace(/\s/g, '').replace(/\.$/, '') + (r.n ? ` (${r.n})` : '')).trim();
      a.href = r.href; a.append(make('span', '', r.title)); if (day) a.append(make('sup', '', day)); run.append(a);
    });
    box.append(head, run); mates?.remove(); after.after(box); if (table.length) others.remove();
  }
}

/* ── 아카이브: 재킷에서 반쯤 나온 레코드 ─────────────────────
   "Archive" 카테고리의 글을 읽어 문단 하나를 문장 하나로 싣는다. 재킷에는 한 줄로 줄여 적고,
   커서를 올리거나 누르면 문장 길이만큼 긴 띠가 펼쳐진다. */
// Archive 로 쓰는 카테고리인지 이름으로 알아본다 (Archive 또는 아카이브. 상위/하위 로 적혀도 된다)
const isArchive = t => /^(archive|아카이브)$/i.test(t.split('/').pop().replace(/[^\p{L}]/gu, ''));
const isPair = t => /^(pair|페어)$/i.test(t.split('/').pop().replace(/[^\p{L}]/gu, ''));      // 방명록 옆에 싣는 소개서
// 같은 블로그의 다른 화면을 읽어 온다. 비공개 글은 로그인한 주인에게만 읽힌다
const get = async u => { const r = await fetch(u, { credentials: 'same-origin' }); if (!r.ok) throw r.status; return new DOMParser().parseFromString(await r.text(), 'text/html'); };
// 다른 탭이나 앱에서 글을 고치고 돌아오면 다시 읽는다
const onReturn = f => { let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 2500) { left = 0; f(); } }); addEventListener('pageshow', e => { if (e.persisted) f(); }); };
const vault = home && $('.archive');
if (vault) {
  const disc = $('.disc', vault), tracks = $('.tracks', vault), band = $('.band', vault), side = $('.side', vault), flip = $('.flip', vault);
  const shelf = $$('.cross .tt_category a').find(a => isArchive(([...a.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()) || a).textContent))?.href || vault.dataset.from;
  // 도안은 위아래 길이가 달라 중심이 21.8 만큼 내려가 있다. 그만큼 올려 원의 한가운데에 맞춘다
  const middle = (svg, bold) => { ornament(svg, { bold }); svg.setAttribute('viewBox', '-620 -598.2 1240 1240'); };
  middle($('svg', disc), 1.4); middle($('.foot svg', vault), 2); backdrop(vault, $('.ghost', vault));

  $('canvas', disc)?.replaceWith(plate('grooves'));   // 예전 skin.html 과도 맞게
  let cut = 0;
  const press = () => {
    const D = disc.clientWidth, r = D / 2, c = $('.grooves', disc); if (!D || D === cut) return; cut = D;   // 크기가 그대로면 다시 그리지 않는다
    bake(c, D, D, innerWidth > 760 ? 8 : 5.5, (x, y) => {
      const X = x - r, Y = y - r, d = Math.hypot(X, Y) / r, a = Math.atan2(Y, X); if (d > .97 || d < .38) return 0;
      return (.6 + .4 * Math.cos(d * 84)) * (.16 + .84 * Math.abs(Math.sin(a + .75)) ** 2.4) * .95 * soft((.97 - d) / .05) * soft((d - .38) / .05);
    }, '#a9abb2');
  };

  const text = el => { const c = el.cloneNode(true); $$('script,style', c).forEach(e => e.remove()); $$('br', c).forEach(e => e.replaceWith('\n')); return c.textContent.replace(/[\u00a0\u200b\ufeff]/g, ' ').split('\n').map(v => v.trim()).join('\n').trim(); };
  // "문장 - 출처" 처럼 끝에 줄표를 달면 출처로 떼어 적는다
  const line = t => { const m = t.match(/^([\s\S]*\S)\s+[-–—]\s+([^\n]{1,40})$/); return m ? { t: m[1], by: m[2] } : { t, by: '' }; };
  const BLOCK = 'p,li,blockquote,h1,h2,h3,h4,h5,h6,pre';
  const read = body => {
    const root = $('.contents_style', body) || body, ps = $$(BLOCK, root).filter(e => !$(BLOCK, e) && !e.closest('.container_postbtn,.another_category,figure'));
    return (ps.length ? ps.map(text) : text(root).split('\n')).filter(Boolean).map(line);
  };
  const load = async () => {
    const said = $('.said', vault); if (said.children.length) return read(said);
    const urls = new Set(), bodies = [];
    for (let n = 1; n <= 5; n++) {
      const doc = await get(shelf + (shelf.includes('?') ? '&' : '?') + 'page=' + n).catch(e => { if (n > 1 || e === 404) return null; throw e; }); if (!doc || doc.body.id !== 'tt-body-category') break;
      const had = urls.size, rows = $$('main .row', doc); rows.forEach(a => urls.add(a.getAttribute('href')));
      if (!rows.length && n === 1) bodies.push(...$$('.post .body', doc)); if (urls.size === had) break;
    }
    const docs = await Promise.all([...urls].slice(0, 40).map(u => get(u).catch(() => null)));
    return [...bodies, ...docs.flatMap(d => d ? $$('.post .body', d) : [])].flatMap(read);
  };

  let all = null, page = 0, per = 0, held = null;
  const close = () => { held = null; band.hidden = true; band.classList.remove('held'); $('.on', tracks)?.classList.remove('on'); };
  const open = (b, s) => {
    close(); b.classList.add('on'); band.replaceChildren(Object.assign(document.createElement('p'), { textContent: s.t }));
    if (s.by) band.append(Object.assign(document.createElement('small'), { textContent: s.by }));
    band.hidden = false; band.scrollTop = 0;
    // 재킷을 벗어나지 않고, 줄이 있던 자리에서 첫 줄이 그대로 겹치며 아래로 펼쳐진다
    const r = $('span', b).getBoundingClientRect(), k = band.parentElement.querySelector('.jacket').getBoundingClientRect(), css = getComputedStyle(band), pad = parseFloat(css.paddingLeft) + 1, lead = parseFloat(css.paddingTop) + 1 + parseFloat(getComputedStyle(band.firstChild).lineHeight) / 2, edge = 8;
    band.style.maxWidth = k.right - edge - ($('span', tracks).getBoundingClientRect().left - pad) + 'px';
    const w = band.offsetWidth, h = band.offsetHeight, low = (innerWidth > 760 ? Math.min(k.bottom, innerHeight) : innerHeight) - edge;
    band.style.left = Math.max(k.left + edge, Math.min(r.left - pad, k.right - edge - w)) + 'px'; band.style.top = Math.max(edge, Math.min(r.top + r.height / 2 - lead, low - h)) + 'px';
  };
  const print = () => {
    if (!all) return; close();
    const wide = innerWidth > 760, most = wide ? Math.max(3, Math.floor(tracks.clientHeight / 28)) * 2 : 16, pages = Math.ceil(all.length / most) || 1;
    if (per && per !== most) page = Math.floor(page * per / most); per = most; page %= pages;
    const now = all.slice(page * per, (page + 1) * per), cut = now.length > 5 ? Math.ceil(now.length / 2) : now.length, abc = i => String.fromCharCode(65 + (page * 2 + i) % 26);
    tracks.replaceChildren(...(all.length ? [now.slice(0, cut), now.slice(cut)] : []).filter(v => v.length).map((v, i) => {
      const ol = document.createElement('ol');
      v.forEach((s, j) => {
        const li = document.createElement('li'), b = document.createElement('button'), no = document.createElement('i'), t = document.createElement('span'); b.type = 'button'; no.textContent = abc(i) + (j + 1); t.textContent = s.t.replace(/\n+/g, ' '); b.append(no, t); li.append(b); ol.append(li);
        b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !touch && !held) open(b, s); }); b.addEventListener('pointerleave', () => { if (!held) close(); });
        b.addEventListener('focus', () => { if (b.matches(':focus-visible') && !held) open(b, s); }); b.addEventListener('blur', () => { if (!held) close(); });
        b.addEventListener('click', e => { e.stopPropagation(); if (held === b) return close(); open(b, s); held = b; band.classList.add('held'); });
      });
      return ol;
    }));
    tracks.classList.toggle('one', cut === now.length);
    if (!all.length) tracks.append(Object.assign(document.createElement('p'), { textContent: '아직 비어 있습니다.' }));
    side.textContent = all.length ? 'Side ' + abc(0) + (cut < now.length ? ', ' + abc(1) : '') : '';
    flip.replaceChildren(); if (pages > 1) { const b = document.createElement('button'); b.type = 'button'; b.textContent = `next ${page + 1}/${pages}`; b.onclick = () => { page = (page + 1) % pages; print(); }; flip.append(b); } else if (all.length) flip.textContent = 'Total ' + all.length;
  };
  // 들어올 때마다 다시 읽고, 달라진 게 있을 때만 새로 싣는다
  let busy = false, last = 0;
  const fresh = () => {
    if (busy || location.hash !== '#archive' || Date.now() - last < 2500) return; busy = true;
    load().then(v => { last = Date.now(); if (JSON.stringify(v) !== JSON.stringify(all)) { all = v; print(); } }, () => { if (!all) tracks.replaceChildren(Object.assign(document.createElement('p'), { textContent: '문장을 불러오지 못했습니다. 새로고침해 주세요.' })); }).finally(() => { busy = false; });
  };
  const enter = () => { close(); if (location.hash !== '#archive') return; press(); print(); fresh(); };
  press();
  enter(); addEventListener('hashchange', enter); onReturn(fresh); let later = 0, lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth <= 760 && innerWidth === lastW) return; lastW = innerWidth; clearTimeout(later); later = setTimeout(() => { if (location.hash === '#archive') { press(); print(); } }, 120); });   // 휴대폰 주소창이 접힐 때는 그대로 둔다
  band.addEventListener('click', () => { if (matchMedia('(hover:none)').matches) close(); });
  vault.addEventListener('scroll', close, { passive: true }); vault.addEventListener('click', e => { if (held && !band.contains(e.target)) { close(); if (e.target.closest('.disc')) e.preventDefault(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !band.hidden) { e.stopPropagation(); close(); } }, true);
}

/* ── 카테고리: 십자말풀이 ─────────────────────
   카테고리와 하위 카테고리 이름을 겹치는 글자끼리 엮습니다. 겹칠 글자가 없으면 가까운 빈자리에 놓습니다. */
const cross = $('.cross'), source = $('.cross .tt_category');
if (source) {
  const words = $$('.link_item, .link_sub_item', source).map(a => {
    const name = ([...a.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()) || a).textContent.trim();
    const top = a.classList.contains('link_sub_item') && a.closest('.sub_category_list')?.closest('li')?.querySelector('.link_item')?.firstChild.textContent.trim();
    return { name, href: a.href, note: top || $('.c_cnt', a)?.textContent.replace(/[()]/g, '') || '', cs: [...name.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '')] };
  }).filter(w => !isPair(w.name));                           // 소개서 글을 모으는 카테고리는 보이지 않게
  const grid = new Map(), key = (x, y) => x + ',' + y, get = (x, y) => grid.get(key(x, y)), done = [];
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const cellsOf = (w, x, y, v) => w.cs.map((c, i) => [x + (v ? 0 : i), y + (v ? i : 0), c]);
  const cost = (w, x, y, v) => {
    const X = x + (v ? 0 : w.cs.length - 1), Y = y + (v ? w.cs.length - 1 : 0);
    const W = Math.max(x1, X) - Math.min(x0, x) + 1, H = Math.max(y1, Y) - Math.min(y0, y) + 1;
    return Math.max(W, H * 1.15) * 3 + W * H * .05;
  };
  const fits = (w, x, y, v, apart) => {
    let hit = 0; const dx = v ? 0 : 1, dy = v ? 1 : 0, n = w.cs.length;
    if (get(x - dx, y - dy) || get(x + dx * n, y + dy * n)) return -1;
    for (const [cx, cy, c] of cellsOf(w, x, y, v)) {
      const g = get(cx, cy);
      if (g) { if (apart || g.c !== c || g.by.some(b => b.v === v)) return -1; hit++; }
      else if (get(cx + dy, cy + dx) || get(cx - dy, cy - dx)) return -1;
    }
    return hit;
  };
  const put = (w, x, y, v) => {
    Object.assign(w, { x, y, v }); done.push(w);
    for (const [cx, cy, c] of cellsOf(w, x, y, v)) { const g = get(cx, cy); if (g) g.by.push(w); else grid.set(key(cx, cy), { x: cx, y: cy, c, by: [w] }); }
    const xs = [...grid.values()].map(g => g.x), ys = [...grid.values()].map(g => g.y);
    x0 = Math.min(...xs); x1 = Math.max(...xs); y0 = Math.min(...ys); y1 = Math.max(...ys);
  };
  let wait = words.filter(w => w.cs.length > 1 && w.cs.length < 13).sort((a, b) => b.cs.length - a.cs.length).slice(0, 26);
  if (wait.length) put(wait.shift(), 0, 0, false);
  while (wait.length) {
    let best = null;
    for (const w of wait) for (const g of grid.values()) w.cs.forEach((c, i) => {
      if (c !== g.c) return;
      for (const v of [true, false]) { const x = g.x - (v ? 0 : i), y = g.y - (v ? i : 0), h = fits(w, x, y, v); if (h > 0) { const s = cost(w, x, y, v) - h * 4 - w.cs.length * .5; if (!best || s < best.s) best = { w, x, y, v, s }; } }
    });
    if (!best) { // 엮을 글자가 없는 낱말
      const w = wait[0];
      for (const v of [done.length % 2 === 1, done.length % 2 === 0]) for (let y = y0 - w.cs.length - 1; y <= y1 + 2; y++) for (let x = x0 - w.cs.length - 1; x <= x1 + 2; x++)
        if (fits(w, x, y, v, true) === 0) { const s = cost(w, x, y, v) + Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2) * .02 + (v === (done.length % 2 === 1) ? 0 : 1); if (!best || s < best.s) best = { w, x, y, v, s }; }
    }
    put(best.w, best.x, best.y, best.v); wait = wait.filter(w => w !== best.w);
  }
  let no = 0; const starts = new Map();
  [...done].sort((a, b) => a.y - b.y || a.x - b.x).forEach(w => { const k = key(w.x, w.y); if (!starts.has(k)) starts.set(k, ++no); w.no = starts.get(k); });

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const board = el('div', 'board'), clues = el('div', 'clues');
  board.style.setProperty('--c', x1 - x0 + 1); board.style.setProperty('--r', y1 - y0 + 1); board.setAttribute('aria-hidden', 'true');
  board.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 100C46 80 0 58 0 27 0 9 12 0 26 0 39 0 48 9 50 24 52 9 61 0 74 0 88 0 100 9 100 27 100 58 54 80 50 100Z"/></svg>';
  board.hidden = !done.length;
  const lit = w => { [...grid.values()].forEach(g => g.el.classList.toggle('on', !!w && g.by.includes(w))); words.forEach(o => o.el?.classList.toggle('on', o === w)); };
  const wire = (e, w) => { e.addEventListener('pointerenter', () => lit(w)); e.addEventListener('pointerleave', () => lit(null)); };
  grid.forEach((g, k) => {
    const c = g.el = el('span', '', g.c), w = g.by.find(b => b.x === g.x && b.y === g.y) || g.by[0];
    c.style.gridArea = `${g.y - y0 + 1}/${g.x - x0 + 1}`; if (starts.has(k)) c.dataset.no = starts.get(k);
    c.onclick = () => go(w.href); wire(c, w); board.append(c);
  });
  const col = (title, list) => {
    if (!list.length) return; const d = el('div'); d.append(el('h2', '', title));
    list.forEach(w => { const a = w.el = el('a'); a.href = w.href; a.append((w.no ? w.no + '. ' : '') + w.name); if (w.note) a.append(el('small', '', ` (${w.note})`)); wire(a, w); a.onfocus = () => lit(w); a.onblur = () => lit(null); d.append(a); });
    clues.append(d);
  };
  const by = v => done.filter(w => w.v === v).sort((a, b) => a.no - b.no);
  col('Down', by(true)); col('Across', by(false)); col('Etc.', words.filter(w => !done.includes(w)));
  source.remove(); cross.append(clues, board);
}

/* ── 링크 모음 ─────────────────────────────
   홈과 같은 문양에서 뻗은 선이 신경망처럼 엮인 점들로 이어진다. 점 하나가 링크 하나.
   PC는 점 아래에 이름이, 모바일은 홈처럼 점에 번호가 붙고 이름은 아래 목록에 놓인다. */
const set = $('.linkset');
if (set) {
  const seen = new Set(), same = a => a.getAttribute('href').trim().replace(/^https?:\/\/|\/$/g, '');
  $$('a', set).forEach(a => { const k = same(a); if (k.includes('[##_') || !$('b', a).textContent.trim() || k && seen.has(k)) a.remove(); else seen.add(k); });   // 두 곳에 똑같이 넣은 링크는 한 번만
  const page = set.parentElement, links = $$('a', set), bust = $('.bust', page), bustArt = $('svg', bust), touch = matchMedia('(hover:none)').matches;
  backdrop(page, $('.ghost', page));
  links.forEach((a, i) => {
    const raw = a.getAttribute('href').replace(/[\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff\ufffc]/g, '').trim(), note = $('small', a);   // 복사할 때 딸려 온 보이지 않는 글자는 뺀다
    if (raw !== a.getAttribute('href')) a.href = raw;
    if (raw && !/^([a-z][a-z\d+.-]*:|[/#])/i.test(raw)) a.href = 'https://' + raw;      // https:// 를 빠뜨려도 열리게
    if (/^[/#]/.test(raw)) a.removeAttribute('target');
    if (!note.textContent.trim() && /^https?:$/.test(a.protocol)) note.textContent = a.hostname.replace(/^www\./, '');
    a.dataset.n = i + 1;
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'net'); svg.setAttribute('aria-hidden', 'true'); set.prepend(svg);
  let TIPS = [];                  // 선이 뻗어 나오는 문양의 오른쪽 끝점
  let yaw = 0, pitch = 0, gy = 0, gp = 0, raf = 0, held = 0, t0 = 0, quiet = 0, S = 0, cx = 0, cy = 0, wide = true, first = [], leads = [];
  // 점 하나는 동그라미 안의 동그라미
  const rings = r => `<circle r="${r}"/><circle class="inner" r="${r * (wide ? .64 : .76)}"/>`;
  // 이름은 선과 다른 이름을 피해 동그라미의 위, 아래, 옆, 모서리 중 빈 쪽에 놓는다. 커서를 올려 필기체로 커졌을 때의 폭까지 따진다
  // [글자가 뻗는 쪽, 세로 자리, 동그라미의 어디에 맞추나, 값(클수록 덜 고른다)]
  const SIDES = [['', 1, 0, 0], ['l', 1, 1, 1], ['r', 1, -1, 1.5], ['l', 1, 2.4, 2], ['r', 1, -2.4, 2], ['l', 1, 4, 3], ['r', 1, -4, 3], ['r', 0, 1, 3], ['l', 0, -1, 4], ['', -1, 0, 6], ['l', -1, 1, 7], ['r', -1, -1, 7.5], ['l', -1, 2.4, 8], ['r', -1, -2.4, 8], ['r', 1, 0, 9], ['l', 1, 0, 9], ['r', -1, 0, 11], ['l', -1, 0, 11]].flatMap(v => [0, 12, 24].map(d => [...v, d]));
  const inside = (b, [x0, y0, x1, y1]) => {      // 선이 상자 안을 지나는 길이
    let a = 0, z = 1; const dx = x1 - x0, dy = y1 - y0;
    for (const [p, q] of [[-dx, x0 - b[0]], [dx, b[2] - x0], [-dy, y0 - b[1]], [dy, b[3] - y0]]) { if (!p) { if (q < 0) return 0; } else if (p < 0) a = Math.max(a, q / p); else z = Math.min(z, q / p); }
    return z > a ? (z - a) * Math.hypot(dx, dy) : 0;
  };
  const both = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const grow = (b, d) => [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
  const label = (nodes, lines, W, H) => {
    const size = links.map(a => {
      const b = $('b', a), t = $('small', a), f = parseFloat(getComputedStyle(b).fontSize), k = swash(b), lh = f * 1.15, m = ruler.measureText(b.textContent);
      const base = (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent - lh / 2;
      return { w: b.offsetWidth, lh, note: t.textContent.trim() ? t.offsetWidth : 0, kw: k.w * k.big, l: k.l, r: k.r, up: (m.actualBoundingBoxAscent - base) * k.big, down: (m.actualBoundingBoxDescent + base) * k.big };
    });
    const word = page.ink, cover = b => { if (!word) return 0; let v = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) v += word(b[0] + (b[2] - b[0]) * (i + .5) / 12, b[1] + (b[3] - b[1]) * (j + .5) / 5, 3); return v / 60; };
    const options = nodes.map((p, i) => SIDES.map(([al, sy, at, cost, far]) => {
      const z = size[i], w = Math.max(z.w, z.note), h = z.lh + (z.note ? 17 : 0), sx = al === 'r' ? 1 : al === 'l' ? -1 : 0, corner = sy && sx && !at;
      const x = !sy ? p.x + sx * (p.r + 10 + far) : corner ? p.x + sx * (p.r * .74 + 5 + far * .7) : p.x + at * p.r, y = p.y + sy * (corner ? p.r * .74 + 3 + far * .7 : p.r + 10 + far);
      const top = sy > 0 ? y : sy < 0 ? y - h : y - h / 2, x0 = sx > 0 ? x : sx < 0 ? x - w : x - w / 2, kw = z.l + z.r, kh = z.up + z.down;
      // 커진 필기체도 같은 모서리에서 뻗어 나가 동그라미를 덮지 않는다
      const kx = sx > 0 ? x : sx < 0 ? x - kw : x - kw / 2, ky = sy > 0 ? y - 2 : sy < 0 ? y + 2 - kh : y - kh / 2, box = [x0, top, x0 + w, top + h], ink = [kx, ky, kx + kw, ky + kh];
      const from = sx > 0 ? x : sx < 0 ? x - z.kw : x - z.kw / 2;
      return { side: `${sy > 0 ? 'b' : sy < 0 ? 'u' : ''} ${al}`, x, y, cost: cost + far * .35 + cover(box) * 60 + cover(ink) * 170, box, ink, hx: kx + z.l - from, hy: ky + z.up - top - z.lh / 2 };
    }));
    const price = (o, i, pick) => {
      const box = grow(o.box, 3), ink = grow(o.ink, 3); let c = o.cost;
      lines.forEach(([l, k]) => { const a = inside(box, l), b = inside(ink, l); c += k * ((a ? 60 + a * 3 : 0) + (b ? 25 + b : 0)); });
      nodes.forEach((q, j) => { const ring = [q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r]; if (j !== i) c += both(box, ring) + both(ink, ring) * .5; });
      pick.forEach((q, j) => { if (j !== i) c += both(box, q.box) + (both(ink, q.box) + both(box, q.ink)) * .15; });
      for (const b of [box, ink]) c += Math.max(0, 14 - b[0], b[2] - W + 14, 14 - b[1], b[3] - H + 14) * 20;
      return c;
    };
    let pick = options.map(o => o[0]);
    for (let turn = 0; turn < 5; turn++) pick = options.reduce((now, os, i) => { now[i] = os.reduce((a, b) => price(b, i, now) < price(a, i, now) ? b : a); return now; }, [...pick]);
    return pick;
  };
  // 링크 수마다 손으로 잡은 별자리. [가로, 세로, 크기] 와 잇는 순서이고, 여섯 개부터는 북두칠성처럼 꼬리 끝에 국자가 달린다
  const SKY = [,
    [[[.5, .5, 24]], ''],
    [[[.2, .28, 22], [.8, .76, 15]], '01'],
    [[[.08, .3, 16], [.46, .78, 23], [.92, .14, 13]], '01 12'],
    [[[.04, .62, 15], [.32, .1, 20], [.62, .88, 13], [.97, .28, 23]], '01 12 23'],
    [[[.02, .16, 19], [.23, .84, 13], [.5, .34, 23], [.74, 1, 14], [.98, .08, 16]], '01 12 23 34'],
    [[[.02, .34, 16], [.25, .06, 12], [.45, .36, 21], [.56, .84, 13], [.9, 1, 23], [.98, .42, 14]], '01 12 23 34 45 52'],
    [[[0, .1, 13], [.17, .4, 19], [.33, .08, 12], [.51, .42, 21], [.6, .96, 13], [.91, 1, 20], [.99, .36, 15]], '01 12 23 34 45 56 63'],
    [[[0, .74, 17], [.13, .2, 12], [.34, .5, 20], [.53, .02, 13], [.76, .24, 18], [1, 0, 12], [.86, .9, 21], [.5, 1, 13]], '01 12 23 34 45 46 67 72'],
    [[[0, .5, 14], [.14, 0, 18], [.31, .42, 12], [.5, .06, 20], [.73, .3, 13], [1, .02, 16], [.93, .74, 12], [.68, 1, 20], [.37, .92, 14]], '01 12 23 34 45 46 67 78 82'],
    [[[0, .3, 15], [.15, .02, 11], [.31, .4, 19], [.5, .04, 13], [.72, .3, 18], [.98, .04, 12], [.94, .68, 15], [.71, 1, 19], [.4, .9, 12], [.12, .98, 17]], '01 12 23 34 45 46 67 78 82 89'],
  ];
  // 열 개가 넘으면 별자리를 위아래로 여러 개 둔다. 둘째 줄마다 좌우를 뒤집는다
  const decks = n => Math.ceil(n / 9) || 1;
  const near = (a, b) => { const up = a.y < b.y ? a : b; return [(a.w + b.w) / 2 + 22 - Math.abs(a.x - b.x), a.r + b.r + up.h + 16 - Math.abs(a.y - b.y)]; };
  const constellate = (box, unit) => {
    const N = links.length, D = decks(N), W = box.x1 - box.x0, H = box.y1 - box.y0, tall = H / (D + (D - 1) * .34), nodes = [], edges = [];
    for (let d = 0, at = 0; d < D; d++) {
      const n = Math.floor(N / D) + (d < N % D), [pts, joins] = SKY[n], y0 = box.y0 + d * tall * 1.34;
      pts.forEach(([x, y, r], i) => {
        const a = links[at + i], note = $('small', a); r *= unit;
        nodes.push({ n: at + i + 1, x: box.x0 + (d % 2 ? 1 - x : x) * W, y: y0 + y * tall, r, w: wide ? Math.max(r * 2, $('b', a).offsetWidth, note.textContent.trim() ? note.offsetWidth : 0) : r * 2, h: wide ? 13 + a.offsetHeight : 0 });
      });
      joins.split(' ').filter(Boolean).forEach(e => edges.push([nodes[at + +e[0]], nodes[at + +e[1]]]));
      if (d) { let best, gap = 1e9; nodes.slice(0, at).forEach(a => nodes.slice(at).forEach(b => { const l = Math.hypot(a.x - b.x, a.y - b.y); if (l < gap) { gap = l; best = [a, b]; } })); edges.push(best); }
      at += n;
    }
    // PC 에서는 동그라미 아래에 이름이 붙으므로, 긴 이름이 부딪히면 조금씩 비켜 놓는다
    if (wide) for (let k = 0; k < 60; k++) {
      let hit = false;
      nodes.forEach((a, i) => { for (let j = 0; j < i; j++) {
        const b = nodes[j], [dx, dy] = near(a, b); if (dx <= 0 || dy <= 0) continue; hit = true;
        if (dx < dy) { const t = (a.x < b.x ? -1 : 1) * dx * .52; a.x += t; b.x -= t; } else { const t = (a.y < b.y ? -1 : 1) * dy * .52; a.y += t; b.y -= t; }
      } });
      nodes.forEach(p => { const m = Math.max(0, p.w / 2 - 70); p.x = Math.max(box.x0 + m, Math.min(box.x1 - m, p.x)); p.y = Math.max(box.y0, Math.min(box.y1, p.y)); });
      if (!hit) break;
    }
    nodes.forEach(p => { p.x = Math.round(p.x); p.y = Math.round(p.y); });
    return [nodes, edges];
  };
  const lay = () => {
    const W = set.clientWidth, R = Math.round, list = links.length * 31 + 14; if (!W) return; wide = W > 760; set.classList.toggle('few', links.length < 6);
    set.style.minHeight = wide ? '' : 74 + W * .44 + (decks(links.length) * 1.34 - .34) * 140 + 40 + list + 'px';   // 링크가 많으면 화면이 길어진다
    const H = set.clientHeight;
    const area = wide ? { x0: W * .51, x1: W * .9, y0: H * .13, y1: H * .81 } : { x0: 46, x1: W - 46, y0: 74 + W * .44, y1: H - list - 40 };
    if (!wide) { const spare = area.y1 - area.y0 - (decks(links.length) * 1.34 - .34) * 230; if (spare > 0) { area.y0 += spare * .5; area.y1 -= spare * .5; } }   // 긴 화면에서는 늘어지지 않게 가운데에 모은다
    S = wide ? Math.min(H * .64, W * .35) : W * .44; cx = wide ? W * .245 : W / 2; cy = wide ? H * .53 : 44 + S / 2;
    const [nodes, edges] = links.length ? constellate(area, wide ? Math.max(1, Math.min(1.55, H * .0017)) : 1) : [[], []];
    // 문양에서 나온 선은 왼쪽이 비어 있는 점으로만 간다
    first = [];
    [...nodes].sort((a, b) => a.x - b.x).forEach(a => {
      if (first.length < Math.min(3, Math.ceil(nodes.length / 2)) && !first.some(b => Math.abs(a.y - b.y) < 60) && !nodes.some(b => b.x < a.x && a.y > b.y - b.r - 12 && a.y < b.y + b.r + b.h + 8)) first.push(a);
    });
    first.sort((a, b) => a.y - b.y); TIPS = [[], [8], [4, 6], [4, 8, 6]][first.length];
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '<g>' + edges.map(([a, b]) => `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" data-a="${a.n}" data-b="${b.n}"/>`).join('') + '</g>'
      + (wide ? first.map(a => `<g class="lead"><path data-a="${a.n}"/><circle r="9"/><circle class="dot" r="4"/></g>`).join('') : '')
      + nodes.map(a => `<g class="node" data-n="${a.n}" transform="translate(${a.x} ${a.y})">${rings(a.r)}${wide ? `<circle class="dot" r="${a.r * .2}"/>` : `<text y="4.5">${a.n}</text>`}</g>`).join('');
    leads = $$('.lead', svg);
    links.forEach(a => { a.style.cssText = ''; a.classList.remove('b', 'u', 'l', 'r'); });
    if (wide && nodes.length) {
      // 문양이 돌면 선도 조금씩 움직이므로 좌우로 돌았을 때의 자리까지 비워둔다
      const lines = edges.map(([a, b]) => [[a.x, a.y, b.x, b.y], 1]);
      first.forEach((a, i) => [0, -.45, .45].forEach(t => { const v = route(a, i, t, 0); for (let n = 2; n < v.length; n += 2) lines.push([[v[n - 2], v[n - 1], v[n], v[n + 1]], t ? .4 : 1]); }));
      label(nodes, lines, W, H).forEach((o, i) => { links[i].style.cssText = `left:${o.x.toFixed(1)}px;top:${o.y.toFixed(1)}px;min-width:${o.box[2] - o.box[0]}px;--hx:${o.hx.toFixed(1)}px;--hy:${o.hy.toFixed(1)}px`; links[i].classList.add(...o.side.split(' ').filter(Boolean)); });
    }
    bust.style.cssText = `left:${cx - S / 2}px;top:${cy - S / 2}px;width:${S}px;height:${S}px`; draw();
  };
  // 문양 끝에서 동그라미까지 가는 선이 꺾이는 자리들
  const route = (a, i, yaw, pitch) => {
    const e = project(PATHS[TIPS[i]].pts.at(-1), yaw, pitch), x = cx + e[0] * S / 1240, y = cy + e[1] * S / 1240, end = a.x - a.r, k = Math.min(end - 12, x + Math.abs(a.y - y) + 26);
    return [x, y, Math.max(x, k - Math.abs(a.y - y)), y, k, a.y, end, a.y];
  };
  const draw = () => {
    ornament(bustArt, { yaw, pitch });
    leads.forEach((g, i) => {
      const [x, y, k0, , k, ly, end] = route(first[i], i, yaw, pitch), d = `M${x.toFixed(1)} ${y.toFixed(1)}H${k0.toFixed(1)}L${k.toFixed(1)} ${ly}H${end}`; g.children[0].setAttribute('d', d);
      [g.children[1], g.children[2]].forEach(c => { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
    });
  };
  const here = () => location.hash === '#link', frame = t => {
    if (touch && t - held > 1600) { gy = Math.sin((t - t0) / 1900) * .55; gp = Math.sin((t - t0) / 2700) * .1; }
    yaw += (gy - yaw) * .07; pitch += (gp - pitch) * .07; draw();
    raf = here() && !document.hidden && (touch || Math.abs(gy - yaw) + Math.abs(gp - pitch) > .002) ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (here() && !still && performance.now() > quiet) raf ||= requestAnimationFrame(frame); };
  lay(); addEventListener('resize', lay); page.addEventListener('inked', lay); document.fonts?.ready.then(lay); document.fonts?.addEventListener?.('loadingdone', lay); links.forEach(a => swashReady(a)); addEventListener('hashchange', () => { quiet = performance.now() + 520; if (here()) setTimeout(wake, 530); }); addEventListener('visibilitychange', wake); wake();
  addEventListener('pointermove', e => { if (!here()) return; held = performance.now(); gy = (e.clientX / innerWidth - .5) * 1.7; gp = (e.clientY / innerHeight - .5) * -.3; wake(); });
  // 점, 이름, 이어진 선이 함께 켜진다
  const light = i => {
    page.classList.toggle('dim', !!i);      // 가는 획이 망점에 먹히지 않게 배경 글자를 잠시 옅게
    $$('[data-n]', set).forEach(e => e.classList.toggle('on', +e.dataset.n === i));
    $$('[data-a]', svg).forEach(e => e.classList.toggle('on', !!i && (+e.dataset.a === i || +e.dataset.b === i)));
  };
  const which = e => light(+e.target.closest('[data-n]')?.dataset.n || 0);
  let off = 0; set.addEventListener('pointerover', e => { clearTimeout(off); which(e); }); set.addEventListener('pointerout', () => { clearTimeout(off); off = setTimeout(() => light(0), 70); });   // 동그라미에서 이름으로 건너갈 때 깜빡이지 않게 set.addEventListener('focusin', which); set.addEventListener('focusout', () => light(0));
  svg.addEventListener('click', e => { const g = e.target.closest('.node'); if (g) links[g.dataset.n - 1].click(); });
}

/* ── 필기체로 쓸 수 없는 글자(한글 등)는 큰 글씨에서 뺀다 ── */
$$('.script').forEach(e => { if (/[^\x00-\u024f]/.test(e.textContent)) e.remove(); });
const large = $$('.script, .profile .ghost'), press = () => large.forEach(e => e.isConnected && fontReady(e).then(() => halftone(e)));
press(); let pressing = 0; addEventListener('resize', () => { clearTimeout(pressing); pressing = setTimeout(press, 140); });

/* ── 방명록: 페어 소개서 ─────────────────────
   "Pair" 카테고리의 가장 새 글을 읽어 방명록 왼쪽(휴대폰은 위)에 한 사람씩 싣는다.
   한 사람: 사진 → 이름 줄(한글 / 영문 / 짧은 소개) → 소개글. 타원 액자 아래 필기체 이름, 그 아래 소개글이 줄글로 이어진다. 액자 둘레에는 망점이 동그랗게 번진다.
   "서사" 라고만 적은 줄부터는 두 사람의 이야기로, 액자 아래에 넓게 싣는다.
   문장 안의 [대괄호]는 번호가 붙은 각주로 내려가고, 두 번째 사진부터는 문장 안의 [사진] 자리에 차례로(또는 [사진2] 처럼 골라서) 작게 끼운다.
   [사진] 을 적지 않으면 소개글은 이름 뒤에, 서사는 두 사람의 이름 뒤에 끼운다
   글이 없거나 읽을 수 없으면 원래대로 Guest 글자가 나온다 */
const guest = $('.guest');
if (guest) (async () => {
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const pic = src => Object.assign(el('img'), { src, alt: '' }), BLOCK = 'p,li,blockquote,h1,h2,h3,h4,h5,h6,pre', TALE = /^(?:서사|story)$/i, first = t => t.split(/\s+/)[0];
  const text = e => { const c = e.cloneNode(true); $$('br', c).forEach(b => b.replaceWith('\n')); return c.textContent.replace(/[\u00a0\u200b\ufeff]/g, ' ').split('\n').map(v => v.trim()).filter(Boolean).join('\n'); };
  const read = root => {
    const all = []; let who = null;
    const next = () => { all.push(who = { pics: [], name: '', latin: '', info: '', lines: [] }); return who; };
    const put = t => {
      const cut = t.indexOf('\n'), top = (cut < 0 ? t : t.slice(0, cut)).split('/').map(v => v.trim()), tale = TALE.test(top[0]);
      if (!who || (tale && who.name)) next();
      if (!who.name) {                                       // 이름 뒤에 Shift+Enter 로 소개를 이어 써도 된다
        const rest = top.slice(1).filter(Boolean), latin = v => /^[A-Za-z\u00c0-\u024f .'’-]+$/.test(v);
        who.name = top[0]; who.tale = tale; who.latin = [...rest, top[0]].find(latin) || ''; who.info = rest.filter(v => tale || v !== who.latin).join(', '); t = cut < 0 ? '' : t.slice(cut + 1);
      }
      if (t) who.lines.push(t);
    };
    $$(`img,hr,${BLOCK}`, root).forEach(e => {
      if (e.closest('.container_postbtn,.another_category,figure[data-ke-type=opengraph],figcaption')) return;
      if (e.matches('hr')) { who = null; return; }
      if (e.matches('img')) { const src = e.getAttribute('src') || e.closest('[data-url]')?.dataset.url; if (src) (who && (who.tale || !who.name) ? who : next()).pics.push(src); return; }
      if ($(BLOCK, e)) return;
      const t = text(e); if (t) t.split(/\n(?=(?:서사|story) *(?:\n|\/|$))/i).forEach(put);
    });
    return all.filter(p => p.name || p.pics.length);
  };
  const draw = all => {
    let n = 0;
    const people = all.filter(p => !p.tale), tales = all.filter(p => p.tale);
    const calls = t => [t, /\s/.test(t) ? first(t) : /^[가-힣]{3}$/.test(t) ? t.slice(1) : t];      // 노아 벨 → 노아, 세 글자 한글 이름 → 이름만
    const write = p => {
      const words = el('div', 'words'), feet = el('ol', 'feet'), faces = people.map(v => v.pics[0]).filter(Boolean), mini = p.tale ? p.pics : p.pics.slice(1), spare = p.tale ? faces : p.pics.slice(0, 1);
      const marked = p.lines.some(t => /\[\s*(?:사진|photo)\s*\d*\s*\]/i.test(t)); let turn = 0;
      const wait = marked ? [] : p.tale ? people.filter(v => v.name && v.pics.length).map(v => ({ names: [v.name, v.latin].filter(Boolean).flatMap(calls), src: v.pics[0] })) : p.name && mini.length ? [{ names: [p.name], src: mini[turn++] }] : [];
      const say = (line, s) => {                             // 이름이 처음 나오는 곳 뒤에 작은 사진
        const hit = wait.flatMap(w => w.names.map(k => ({ w, k, at: s.indexOf(k) }))).filter(h => h.at >= 0).sort((a, b) => a.at - b.at || b.k.length - a.k.length)[0];
        if (!hit) { line.append(s); return; }
        const end = hit.at + hit.k.length; wait.splice(wait.indexOf(hit.w), 1); line.append(s.slice(0, end), pic(hit.w.src)); say(line, s.slice(end));
      };
      p.lines.forEach(t => {
        const line = el('p');
        t.split(/\s*\[([^[\]]+)\]/).forEach((s, k) => {
          const mark = k % 2 && s.trim().match(/^(?:사진|photo)\s*(\d*)$/i);
          if (mark) { const src = mark[1] ? mini[mark[1] - 1] : mini.length ? mini[turn++] : spare[turn++ % spare.length]; if (src) line.append(pic(src)); return; }
          if (k % 2) {                                       // 각주 번호가 혼자 다음 줄로 넘어가지 않게 앞 글자와 묶는다
            const last = line.lastChild, tail = last?.nodeType === 3 ? last.textContent.match(/\S{1,3}$/)?.[0] || '' : '';
            if (tail) last.textContent = last.textContent.slice(0, -tail.length);
            line.append(el('span', 'tie', tail, el('sup', '', String(++n)))); feet.append(el('li', '', el('span', '', String(n)), el('p', '', s.trim()))); return;
          }
          say(line, s);
        });
        words.append(line);
      });
      (p.tale ? [] : wait).concat(marked ? [] : mini.slice(turn).map(src => ({ src }))).forEach(w => words.lastChild?.append(pic(w.src)));   // 넣을 자리가 없던 사진은 끝에
      if (feet.children.length) words.append(feet);
      return words;
    };
    const fit = new ResizeObserver(list => list.forEach(({ target: t }) => {
      const w = t.clientWidth, h = t.clientHeight; if (!w || !h) return;
      if (t.matches('canvas')) {                             // 액자 둘레에서 바깥으로 갈수록 옅어지는 동그란 망점
        const f = t.parentElement, a = f.offsetWidth / 2 + 10, b = f.offsetHeight / 2 + 10, glow = Math.min(w / 2 - a, h / 2 - b);
        stamp(t, w, h, w > 230 ? 5 : 4.4, (x, y) => { const X = x - w / 2, Y = y - h / 2, r = Math.hypot(X, Y) || 1, k = Math.hypot(X / a, Y / b), d = r - r / k; return k < .88 ? 0 : Math.min(1, Math.max(0, 1 - d / glow)) ** 1.5 * .74; }); return;
      }
      const em = $('em', t); em.style.fontSize = ''; const size = parseFloat(getComputedStyle(em).fontSize); ruler.font = inkFont(size, em);
      const m = ruler.measureText(em.textContent), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = Math.min(1, w / wide); if (k < 1) em.style.fontSize = size * k + 'px';      // 긴 이름은 칸 너비에 맞춘다
      const over = v => Math.max(0, v * k + 4), l = over(m.actualBoundingBoxLeft), r = over(m.actualBoundingBoxRight - m.width);
      em.style.padding = `24px ${r}px 24px ${l}px`;             // 사파리는 글자 칸 밖으로 나간 장식을 잘라 버려서, 뻗은 만큼 칸을 넓힌다
      em.style.left = (m.width - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2 * k + (l - r) / -2 + 'px';      // 글자 칸이 아니라 장식까지 보이는 모양을 가운데에 둔다
    }));
    const card = p => {
      const box = el('section'), who = el('div', 'who'); box.append(who); if (p.pics.length) { const halo = el('canvas'); who.append(el('figure', '', halo, pic(p.pics[0]))); fit.observe(halo); }
      if (p.latin) { const em = el('em', '', first(p.latin)); who.append(em); fontReady(em).then(() => fit.observe(box)); } else if (p.name) who.append(el('b', '', p.name));
      const info = p.info || (p.latin && p.latin !== p.name ? p.name : ''); if (info) who.append(el('small', '', info));
      const text = write(p), feet = $('.feet', text); box.append(text); if (feet) box.append(feet);      // 각주는 따로 빼서 소개글 길이와 상관없이 옆 사람과 같은 높이에서 시작한다
      return box;
    };
    return [...(people.length ? [el('article', people.length > 1 ? '' : 'solo', el('div', 'cards', ...people.map(card)))] : []), ...tales.map(p => el('article', 'tale', p.info ? el('h2', '', p.info) : '', write(p)))];
  };
  const load = async () => {
    const sample = $('.sample', guest); if (sample) return read(sample);      // 미리보기 도구가 넣는 샘플
    const inner = async () => $$('.tt_category a', await get('/')).find(a => isPair(([...a.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()) || a).textContent))?.getAttribute('href');   // 다른 카테고리 아래에 만들었을 때
    for (const from of ['/category/Pair', '/category/' + encodeURIComponent('페어'), inner]) {
      const at = typeof from === 'string' ? from : await from().catch(() => null), shelf = at && await get(at).catch(() => null); if (!shelf || shelf.body.id !== 'tt-body-category') continue;
      const first = $('main .row', shelf)?.getAttribute('href'), post = first ? await get(first).catch(() => null) : shelf, text = post && $('.post .body', post); if (!text) continue;
      const all = read($('.contents_style', text) || text); if (all.length) return all;
    }
  };
  guest.classList.add('wait');
  let was = '';
  const put = all => { if (!all || JSON.stringify(all) === was) return; was = JSON.stringify(all); guest.classList.add('pair'); $('.verso', guest).replaceChildren(...[...$('.verso', guest).children].filter(e => e.tagName !== 'ARTICLE'), ...draw(all)); };
  put(await load().catch(() => null)); guest.classList.remove('wait');
  onReturn(async () => put(await load().catch(() => null)));
})();

/* ── 목록: 메신저 로그 미리보기 ─────────────────────
   사진이 없는 글에 메신저 로그(Chat log 에서 만든 HTML)가 있으면 그 앞부분을 줄여서 사진 대신 건다.
   말풍선이 잘리지 않게 말과 말 사이에서 끊는다.
   티스토리는 글을 고쳐도 예전 대표 이미지를 그대로 줄 때가 있어서, 그 사진이 글에 아직 있는지도 본다. */
const plain = u => { try { return decodeURIComponent(u.replace(/%(?![0-9a-f]{2})/gi, '%25')); } catch { return u; } };
// 사진 주소에서 그 사진만의 이름. 크기나 서명이 달라도 같은 사진이면 같다
const picId = u => { u = plain(u); return u.match(/\/dna?\/([\w-]+\/[\w-]+)/)?.[1] || u.match(/([\w-]{12,})(?:\.\w{3,4})?(?:[?#]|$)/)?.[1] || ''; };
// { chat } 로그, { src } 글 안의 첫 사진, { src: '' } 걸 것 없음, null 그대로 둔다
const lookAt = async (url, thumb) => {
  const doc = await get(url).catch(() => null), text = doc && $('.post .body', doc); if (!text) return null;
  // 사진을 바꾸거나 편집해도 티스토리는 원본 주소를 data-phocus 나 겉의 data-url 에 남겨 둔다. 그래서 눈에 보이는 사진(img)만 보고, 동영상 같은 다른 블록은 나머지 속성으로 본다
  if (thumb) {
    const id = picId(thumb), extra = e => !!e.closest('.container_postbtn,.another_category'), side = e => /^(IMG|SCRIPT|STYLE)$/.test(e.tagName) || !!$('img', e) || extra(e);
    const shown = id && ($$('img', text).some(m => !extra(m) && ['src', 'srcset'].some(k => plain(m.getAttribute(k) || '').includes(id))) || $$('*', text).some(e => !side(e) && [...e.attributes].some(a => a.name !== 'data-phocus' && plain(a.value).includes(id))));
    if (!id || shown) return null;
  }
  const at = $('[data-log], div[style*="484px"]', text); if (at) return { key: at.outerHTML, chat: await chatOf(at) };
  const src = thumb && $$('img', text).filter(m => !m.closest('.container_postbtn,.another_category,figure[data-ke-type=opengraph],figure[data-ke-type=emoticon]')).map(m => m.getAttribute('src')).find(Boolean) || ''; return { key: src, src };
};
const CHAT = 358, chatOf = async at => {   // 휴대폰 너비로 그린다
  const log = document.importNode(at, true); $$('script,style,link,iframe,object,form', log).forEach(e => e.remove());
  [log, ...$$('*', log)].forEach(e => [...e.attributes].forEach(a => { if (/^on|^id$|^tabindex$/i.test(a.name)) e.removeAttribute(a.name); }));
  $$('a', log).forEach(a => { const n = document.createElement('span'); n.style.cssText = a.style.cssText; n.append(...a.childNodes); a.replaceWith(n); });
  $$('img', log).forEach(m => { m.loading = 'eager'; m.alt = ''; });
  const desk = document.createElement('div'); desk.className = 'chat desk'; desk.inert = true; desk.append(log); body.append(desk);
  await Promise.race([Promise.all([document.fonts?.ready, ...$$('img', log).map(m => m.decode().catch(() => {}))]), new Promise(f => setTimeout(f, 3000))]);
  log.style.paddingBottom = '2px';
  const top = log.getBoundingClientRect().top, all = Math.ceil(log.getBoundingClientRect().height), most = 480; let h = all;
  if (all > most * 1.12) {
    const solid = $$('*', log).map(e => [e.getBoundingClientRect(), e.tagName === 'IMG']).filter(([b, m]) => b.height > 3 && b.width > 3 && (m || b.height < 280)).map(([b]) => [b.top - top - 3, b.bottom - top + 3]);
    for (h = most; h > most * .45 && solid.some(([a, z]) => a < h && z > h); h--);
    if (h <= most * .45) h = most;
  }
  desk.remove();
  return { r: CHAT / h, make() {
    const e = document.createElement('span'); e.className = 'chat'; e.inert = true; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--r', (CHAT / h).toFixed(4)); e.append(log.cloneNode(true));
    new ResizeObserver(() => e.clientWidth && e.style.setProperty('--s', e.clientWidth / CHAT)).observe(e); return e;
  } };
};

/* ── 목록 ───────────────────────────── */
const rowsOf = d => [...new Set($$('.row', d).map(r => [r.getAttribute('href'), $('.t', r)?.textContent.trim(), picId($('.im img', r)?.getAttribute('src') || '')].join('|')))].join('\n'), rowsWere = rowsOf(document);
// 티스토리 설정이 '목록 + 내용' 이면 같은 글이 목록 밖에도 한 번 더 나온다(.loose). 모두 목록 하나로 모으고 겹치는 글은 뺀다
const loose = $$('.row.loose');
if (loose.length && !home) {
  let l = $('.list');
  if (!l) {
    l = document.createElement('section'); l.className = 'list spread'; l.innerHTML = '<div class="verso"><h1></h1><figure class="plate" hidden><img alt=""></figure></div><div class="recto rows"></div>';
    $('h1', l).textContent = document.title; loose[0].before(l);
  }
  const rows = $('.rows', l), id = r => { try { return decodeURIComponent(new URL(r.href).pathname).replace(/^\/m(?=\/)|\/$/g, ''); } catch { return r.href; } }, seen = new Set($$('.row', rows).map(id));
  loose.forEach(r => { if (seen.has(id(r))) r.remove(); else { seen.add(id(r)); rows.append(r); } });
  if ($('.row', rows)) $('.empty', rows)?.remove();
}
const list = $('.list');
if (list) {
  // Archive 와 Pair 에 모아둔 글은 글 목록과 사진 목록에 섞지 않는다. 그 카테고리를 직접 열었을 때와 검색 결과에서는 그대로 보인다
  const kept = t => isArchive(t) || isPair(t);
  if (!/^tt-body-search$/.test(body.id) && !kept($('h1', list).textContent)) {
    const all = $$('.row', list), hide = all.filter(r => kept($('.m', r)?.textContent.replace(/^\s*,/, '').replace(/,[^,]*$/, '') || '')); hide.forEach(r => r.remove());
    if (hide.length && hide.length === all.length) $('.rows', list).insertAdjacentHTML('beforeend', '<p class="empty">아직 비어 있습니다.</p>');
  }
  // 사진은 자르지 않고 원본 비율대로 건다
  const ratio = (img, box) => { const set = () => img.naturalWidth && box.style.setProperty('--r', (img.naturalWidth / img.naturalHeight).toFixed(4)); if (img.complete) set(); img.addEventListener('load', set); };
  const rows = $('.rows', list), items = $$('.row', rows), plate = $('.plate', list);
  const face = $('.profile .plate > *');   // 사진이 없는 글에는 프로필 그림을 대신 건다 (사진 목록에서만 보인다)
  // 미리보기는 다 불러온 사진만 건다. 사진과 틀의 비율이 한 번에 바뀌고, 그사이 다른 줄로 옮겨 갔으면 걸지 않는다
  const shots = new Map(), shot = src => {
    if (!shots.has(src)) { const m = new Image(); m.alt = ''; m.src = src; shots.set(src, m.decode().then(() => m, () => { if (m.naturalWidth) return m; shots.delete(src); return null; })); }
    return shots.get(src);
  };
  // 글마다 한 번 읽어 본다. 사진이 없으면 메신저 로그를, 대표 이미지가 예전 것이면 지금 글에 있는 것을 건다
  const looks = new Map(), thumbs = new Map(items.map(r => [r, $('img', r)?.src || '']));
  const look = r => { if (!looks.has(r)) looks.set(r, lookAt(r.href, thumbs.get(r)).then(v => put(r, v), () => null)); return looks.get(r); };
  const own = r => $('.im > img:not(.stand)', r);
  const stand = r => { const c = face?.cloneNode(true), im = $('.im', r); if (c && im) { c.classList.add('stand'); im.replaceChildren(c); if (c.matches('img')) ratio(c, im); } else r.classList.add('bare'); };
  const frame = (r, src) => { const im = $('.im', r), m = Object.assign(new Image(), { alt: '', src }); im.replaceChildren(m); ratio(m, im); r.classList.remove('bare'); };
  // 읽은 결과를 그 줄에 반영한다
  const put = (r, v) => {
    const im = $('.im', r); if (!v || !im) return v;
    if (v.chat) { im.replaceChildren(v.chat.make()); im.style.setProperty('--r', v.chat.r.toFixed(4)); r.classList.remove('bare'); }
    else if (v.src) frame(r, v.src);
    else if (own(r) || $('.chat', im)) { im.replaceChildren(); im.style.removeProperty('--r'); stand(r); }
    return v;
  };
  let now = 0;
  const hang = (e, q) => { plate.style.setProperty('--r', q.toFixed(4)); plate.lastElementChild.replaceWith(e); plate.hidden = false; plate.classList.remove('none'); };
  let live = null;   // 지금 미리보기에 걸린 줄
  const show = r => {
    const turn = ++now, blank = () => { if (turn === now) plate.classList.add('none'); }, late = setTimeout(blank, 160); live = r;   // 금방 뜨는 사진은 깜빡이지 않고 바로 바뀐다
    const hold = () => { const im = own(r); if (im) shot(im.src).then(m => { if (own(r) !== im) return; clearTimeout(late); if (turn !== now) return; if (!m) return blank(); hang(m, m.naturalWidth / m.naturalHeight); }); };
    const had = own(r); hold();
    look(r).then(v => {
      if (own(r)) { if (own(r) !== had) hold(); return; }
      clearTimeout(late); if (turn !== now) return; if (!v?.chat) return blank(); hang(v.chat.make(), v.chat.r); list.classList.add('pic');
    });
  };
  items.forEach((r, i) => {
    r.dataset.no = i + 1;
    if ($('img', r)) ratio($('img', r), $('.im', r)); else stand(r);
    // 손가락으로 누를 때는 바꾸지 않는다. 그 사이 화면이 바뀌면 아이폰은 한 번 더 눌러야 글을 연다
    r.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && !touch) show(r); }); r.addEventListener('focus', () => { if (r.matches(':focus-visible')) show(r); });
  });
  const first = items.find(own); if (first) { list.classList.add('pic'); show(first); }
  // 커서를 대기 전에 나머지 사진도 하나씩 불러둔다
  const stock = async () => { for (const r of items) { if (list.dataset.view === 'photo') return; if (own(r)) await shot(own(r).src); const v = await look(r); if (own(r)) await shot(own(r).src); else if (v?.chat && plate.hidden) show(r); } };
  // 사진 목록: 로그가 있는 글은 프로필 그림 대신 로그를 건다. 읽는 동안은 비워 둔다
  let filled = false; const fill = async () => {
    if (filled) return; filled = true; const left = [...items].sort((a, b) => !!own(a) - !!own(b)); left.forEach(r => { if (!own(r)) r.classList.add('wait'); });
    const next = async () => { for (let r; (r = left.shift());) { await look(r); r.classList.remove('wait'); } };
    await Promise.all([next(), next(), next()]);
  };
  // 글을 고치고 돌아왔을 때: 목록이 달라졌으면 새로 열고, 글 내용만 달라졌으면 그 줄만 바꾼다
  onReturn(async () => {
    const d = await get(location.href).catch(() => null); if (!d) return; if (rowsOf(d) !== rowsWere) return location.reload();
    for (const [r, was] of [...looks]) {
      const a = await was, v = await lookAt(r.href, thumbs.get(r)).catch(() => a); if (v?.key === a?.key) continue;
      if (v) put(r, v); else if (thumbs.get(r)) frame(r, thumbs.get(r)); else continue;
      looks.set(r, Promise.resolve(v)); if (live === r && list.dataset.view !== 'photo') show(r);
    }
  });
  const view = v => {
    list.dataset.view = v; body.classList.toggle('strip', v === 'photo'); if (v === 'photo') fill();
    $$('.paging a[href]').forEach(a => { a.hash = v === 'photo' ? 'photo' : ''; });
  };
  const pick = () => view(location.hash === '#photo' || list.dataset.style === 'photo' && location.hash !== '#index' ? 'photo' : 'index');
  pick(); addEventListener('hashchange', pick);
  if (matchMedia('(hover:hover)').matches) { if (document.readyState === 'complete') stock(); else addEventListener('load', stock); }
  // 사진: 세로 휠로 옆으로 넘긴다
  rows.addEventListener('wheel', e => {
    if (list.dataset.view !== 'photo' || innerWidth <= 760 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); rows.scrollLeft += e.deltaY;
  }, { passive: false });
}

/* ── 브금 ───────────────────────────────────
   첫 화면의 그림을 눌러 들어오면 시작하고, Archive 의 판을 눌러 켜고 끈다. 한 번 끄면 그 창에서는 저절로 켜지지 않는다. 판 가운데 로고는 메뉴로 돌아간다.
   노래가 켜진 동안에는 다음 화면을 창(.pane) 안에 열어, 노래를 튼 이 화면이 닫히지 않게 한다. 그래서 탭을 옮겨도 끊기지 않는다.
   새로고침처럼 이 화면이 닫히는 경우에는 듣던 곳을 기억해 이어 튼다. bgm.mp3 가 없으면 판은 메뉴로 가는 버튼이 된다. */
{
  const disc = $('.archive .disc'), local = p => !/^\/(manage|auth|rss|sitemap|attachment)(\/|$)|\.\w{2,5}$/.test(p);
  let P = null; try { P = parent !== window && parent.skinBgm || null; } catch { /* 다른 사이트 안에 열린 경우 */ }
  const inside = !!P;

  if (!inside) {
    const song = new Audio(), LOUD = .6;
    const keep = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
    let on = keep('bgm') === 'on', fade = 0, vol = 0, gone = false;
    song.loop = true; song.preload = 'metadata'; song.volume = 0;
    // 아이폰은 소리 크기를 못 바꾸게 하므로, 크기는 따로 세고 끌 때는 반드시 멈춘다
    const ramp = to => { clearInterval(fade); fade = setInterval(() => { vol = Math.abs(to - vol) < .03 ? to : vol + Math.sign(to - vol) * .03; song.volume = vol; if (vol === to) { clearInterval(fade); if (!to) song.pause(); } }, 40); };
    const play = () => song.play().then(() => { wait(false); ramp(LOUD); }).catch(e => { if (on && e.name === 'NotAllowedError') wait(true); });
    const turn = v => { on = v; keep('bgm', v ? 'on' : 'off'); if (v) play(); else { wait(false); ramp(0); } };
    // 브라우저가 이어 트는 걸 막으면 화면을 처음 누를 때 이어 튼다
    const first = e => { if (!e.target.closest?.('.archive .disc')) play(); };
    const wait = v => ['click', 'keydown'].forEach(t => document[v ? 'addEventListener' : 'removeEventListener'](t, first, true));
    song.addEventListener('loadedmetadata', () => { const t = +keep('bgm-at'); if (t > 0 && t < song.duration) song.currentTime = t; }, { once: true });
    song.addEventListener('timeupdate', () => { if (!song.paused) keep('bgm-at', song.currentTime); });
    song.addEventListener('error', () => { gone = true; wait(false); disc?.setAttribute('aria-label', '메뉴로'); });
    // 다른 탭이나 앱으로 가 있는 동안은 멈춘다
    document.addEventListener('visibilitychange', () => { if (!on || gone) return; if (document.hidden) { clearInterval(fade); song.pause(); song.volume = vol = 0; } else play(); });

    // 창: 주소와 제목은 창 안의 화면을 따라가고, 뒤로 가기로 처음 화면까지 오면 닫힌다
    const root = document.documentElement, title = document.title, born = location.pathname + location.search;
    let pane = null, late = 0;
    try { if (history.state?.pane) history.replaceState(null, '', location.href); } catch { /* 새로고침하면 이 화면이 창 없이 열린다 */ }
    const close = () => { clearTimeout(late); if (!pane) return; pane.remove(); pane = null; root.classList.remove('paned'); document.title = title; };
    const open = url => {
      close(); const f = pane = document.createElement('iframe'); f.className = 'pane'; f.title = document.title; f.src = url;
      f.addEventListener('load', () => {
        let at = null; try { at = f.contentWindow.location.href && f.contentWindow.location; } catch { /* 창 안에 열 수 없는 화면 */ }
        if (!at) location.reload(); else if (!local(at.pathname)) location.href = at.href; else P.show(f.contentWindow);
      });
      late = setTimeout(() => location.reload(), 12000); document.body.append(f);
    };
    P = window.skinBgm = {
      get gone() { return gone; },
      flip: () => turn(!on || song.paused),
      start: () => { if (!gone && song.paused && keep('bgm') !== 'off') turn(true); },
      sync: w => { if (w !== pane?.contentWindow) return; try { history.replaceState({ pane: 1 }, '', w.location.href); } catch { /* 주소를 못 바꿔도 화면은 그대로 쓴다 */ } document.title = w.document.title; },
      show: w => { if (w !== pane?.contentWindow) return; clearTimeout(late); P.sync(w); if (root.classList.contains('paned')) return; root.classList.add('paned'); pane.focus({ preventScroll: true }); },
      leave: url => { location.href = url; },
      go: url => {
        let u; try { u = new URL(url, location.href); } catch { return false; }
        if (!on || gone || pane || u.origin !== location.origin || !local(u.pathname) || u.hash && u.pathname + u.search === location.pathname + location.search) return false;
        try { history.pushState({ pane: 1 }, '', u.href); } catch { return false; }
        open(u.href); return true;
      },
    };
    addEventListener('popstate', e => {
      if (e.state?.pane) { if (!pane) open(location.href); return; }
      if (location.pathname + location.search !== born) location.reload(); else close();
    });
    document.addEventListener('click', e => {
      const a = e.target.closest?.('a[href]');
      if (!(a instanceof HTMLAnchorElement) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target && a.target !== '_self' || a.hasAttribute('download') || a.hasAttribute('onclick')) return;
      if (P.go(a.href)) e.preventDefault();
    });
    // 검색은 링크가 아니라 스크립트로 넘어가므로 먼저 받아서 창에 연다
    const seek = e => { const q = $('#q'); if (q?.value.trim() && P.go('/search/' + encodeURIComponent(q.value))) { e.preventDefault(); e.stopImmediatePropagation(); q.blur(); } };
    $('#q')?.addEventListener('keypress', e => { if (e.key === 'Enter') seek(e); }, true); $('.search button')?.addEventListener('click', seek, true);
    song.src = BGM; if (on) play();
  } else {
    P.show(window); addEventListener('hashchange', () => P.sync(window));
    // 관리 화면이나 다른 사이트는 창 안이 아니라 전체 화면으로 연다
    document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a instanceof HTMLAnchorElement && !a.target && /^http/.test(a.protocol) && (a.origin !== location.origin || !local(a.pathname))) a.target = '_top'; }, true);
    window.navigation?.addEventListener('navigate', e => { const u = new URL(e.destination.url); if (/^http/.test(u.protocol) && u.origin !== location.origin && e.cancelable) { e.preventDefault(); P.leave(u.href); } });
  }

  if (home) $('.enter')?.addEventListener('click', () => P.start());
  if (disc) { disc.setAttribute('aria-label', P.gone ? '메뉴로' : '음악 켜고 끄기, 가운데 로고는 메뉴로'); disc.addEventListener('click', e => { const r = disc.getBoundingClientRect(), logo = e.detail && Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < r.width * .19; if (P.gone || logo) return; e.preventDefault(); if ($('.archive .band').hidden) P.flip(); }); }
}
})();

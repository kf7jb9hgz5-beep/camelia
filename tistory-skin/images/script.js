(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
const stamp = (c, w, h, cell, tone, color = dotColor()) => {
  const dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = h * dpr;
  const k = c.getContext('2d'); k.scale(dpr, dpr); k.fillStyle = color; k.beginPath();
  for (let r = 0, y = 0; y < h + cell; r++, y = r * cell / 2) for (let x = r % 2 ? cell / 2 : 0; x < w + cell; x += cell) {
    const R = cell * .5 * Math.sqrt(tone(x, y)); if (R > .15) { k.moveTo(x + R, y); k.arc(x, y, R, 0, 7); }
  }
  k.fill();
};
const inkFont = (size, el) => `${size}px ${getComputedStyle(el).fontFamily}`, ruler = document.createElement('canvas').getContext('2d');
const fontReady = el => document.fonts?.load(inkFont(40, el).split(',')[0], el.textContent).catch(() => {}) || Promise.resolve();
// 안쪽 화면의 큰 필기체: 글자 자리는 그대로 두고 그 위에 망점을 찍는다
const halftone = el => {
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
  if (el.closest('.linkpage')) el.style.margin = `${size / 2 - base - (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2}px 0 0 ${(m.width - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2}px`;   // 획이 뻗은 만큼 보정해 눈으로 보는 가운데에
  c.style.cssText = `width:${w}px;height:${h}px;left:${parseFloat(css.paddingLeft) - l}px;top:${parseFloat(css.paddingTop) + base - t}px`;
};

const body = document.body, home = body.id === 'tt-body-index';

/* ── 홈: 핀과 지시선 ───────────────────── */
if (home) {
  const root = $('.home'), stage = $('.stage'), wires = $('.wires'), pins = $$('.pin');
  const nums = p => { const v = (p.dataset.pos || '').split(',').map(Number); return v.length === 4 && v.every(isFinite) ? v : [50, 50, 120, 50]; };
  const art = $('.stage [data-ornament]'); let yaw = 0, pitch = 0, box = null;
  pins.forEach(() => wires.insertAdjacentHTML('beforeend', '<g><path class="halo"/><path/></g>'));
  // 도안의 끝점 위에 놓인 핀은 도안이 돌 때 끝점을 따라간다
  const ends = PATHS.map(p => p.pts.at(-1)), pct = v => 50 + v / 12.4;
  const at = p => {
    const [x, y] = nums(p), e = art && ends.find(e => Math.hypot(pct(e[0]) - x, pct(e[1]) - y) < 1.2); if (!e) return [x, y];
    const [X, Y] = project(e, yaw, pitch); return [pct(X), pct(Y)];
  };
  const measure = () => {
    const h = root.getBoundingClientRect(), s = stage.getBoundingClientRect();
    box = { x: s.left - h.left, y: s.top - h.top, s: s.width, w: h.width, wide: innerWidth > 760, lab: pins.map(p => p.lastElementChild.offsetWidth) };
  };
  const follow = () => pins.forEach((p, i) => {
    const [ox, , lx, ly] = nums(p), [x, y] = at(p), dot = p.firstElementChild, lab = p.lastElementChild;
    const px = box.x + box.s * x / 100, py = box.y + box.s * y / 100;
    dot.style.translate = `${px.toFixed(1)}px ${py.toFixed(1)}px`;
    if (!box.wide) return;
    const left = lx < ox, w = box.lab[i], m = 24, ey = box.y + box.s * ly / 100;
    let ex = box.x + box.s * lx / 100;
    ex = left ? Math.max(m + w + 10, ex) : Math.min(box.w - m - w - 10, ex);
    lab.style.translate = `${left ? ex - w - 10 : ex + 10}px ${ey}px`;
    lab.style.transformOrigin = left ? '0 50%' : '100% 50%';
    const k = px + (left ? -1 : 1) * Math.min(Math.abs(ey - py), Math.abs(ex - px) * .8), d = `M${px.toFixed(1)} ${py.toFixed(1)}L${k.toFixed(1)} ${ey}H${ex}`;
    [...wires.children[i].children].forEach(l => l.setAttribute('d', d));
  });
  const place = () => { measure(); follow(); };
  place(); addEventListener('resize', place); document.fonts?.ready.then(place);
  pins.forEach((p, i) => {
    const on = v => () => wires.children[i].classList.toggle('on', v);
    p.addEventListener('pointerenter', on(true)); p.addEventListener('pointerleave', on(false));
  });

  /* 배경: 아래층은 가장자리로 갈수록 굵어지는 옅은 망점, 위층은 필기체를 찍은 망점 */
  const tones = ['shade', 'word'].map(n => { const c = document.createElement('canvas'); c.className = 'tone ' + n; c.setAttribute('aria-hidden', 'true'); return c; });
  root.prepend(...tones);
  const word = $('.home > .ghost'), text = word.textContent.trim();
  const print = () => {
    const w = root.clientWidth, h = root.clientHeight, wide = w > 760, cell = wide ? 9 : 6.5;
    // 글꼴마다 폭이 달라서, 이름이 화면을 살짝 넘치도록 크기를 맞춘다
    ruler.font = inkFont(100, word); let m = ruler.measureText(text);
    const span = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 100 || 1, size = Math.max(w * .2, Math.min(w * (wide ? .52 : .95), (wide ? w * 1.16 : h * 1.06) / span));
    ruler.font = inkFont(size, word); m = ruler.measureText(text);
    const ink = mask(w, h, .5, g => {
      g.translate(w / 2, h / 2); g.rotate(parseFloat(getComputedStyle(word).rotate) * Math.PI / 180 || 0); g.font = inkFont(size, word);
      g.fillText(text, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
    stamp(tones[0], w, h, cell, (x, y) => { const u = x / w - .5, v = y / h - .5; return .1 * soft(Math.hypot(u * 1.5, v * 1.35) * 1.3 - .38 + .16 * Math.sin(u * 5 - v * 6)); });
    stamp(tones[1], w, h, cell * .78, (x, y) => ink(x, y, 2.8) ** .65 * .52);
  };
  let later = 0; print(); fontReady(word).then(print);
  addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => fontReady(word).then(print), 120); });

  // 첫 화면(그림만) ↔ 메뉴(핀이 펼쳐진 상태), 커서를 따라 도안이 돈다
  const opened = () => !['', '#', '#home'].includes(location.hash), touch = matchMedia('(hover:none)').matches;
  let was = opened(), t0 = performance.now(), gy = 0, gp = 0, raf = 0, held = 0;
  const frame = t => {
    const p = Math.min(1, (t - t0) / 2200);
    if (touch && t - held > 1600) { gy = Math.sin((t - t0) / 1900) * .55; gp = Math.sin((t - t0) / 2700) * .1; }  // 손을 대지 않으면 천천히 흔들린다
    yaw += (gy - yaw) * .07; pitch += (gp - pitch) * .07;
    ornament(art, { grow: 1 - (1 - p) ** 3, yaw, pitch }); follow();
    raf = !document.hidden && !$('.panel:target') && (touch || p < 1 || Math.abs(gy - yaw) + Math.abs(gp - pitch) > .002) ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (art && !still) raf ||= requestAnimationFrame(frame); };
  const gate = () => { root.classList.toggle('open', opened()); if (was !== opened()) { was = !was; t0 = performance.now(); } wake(); };
  gate(); addEventListener('hashchange', gate); addEventListener('visibilitychange', wake);
  addEventListener('pointermove', e => {
    if (!e.clientX && !e.clientY || location.hash === '#pins') return;
    held = performance.now(); gy = (e.clientX / innerWidth - .5) * 1.7; gp = (e.clientY / innerHeight - .5) * -.3; wake();
  });

  // 주소 뒤에 #pins 를 붙이면 핀을 끌어 위치값을 얻는 편집 모드
  const edit = () => {
    if (location.hash !== '#pins' || $('.readout')) return;
    const out = document.createElement('pre'); out.className = 'readout'; root.append(out); gy = gp = 0; wake(); root.classList.add('editing');
    const show = () => out.textContent = '핀과 이름을 끌어 놓고, 값을 스킨 편집의 "위치"에 붙여넣으세요\n\n' + pins.map(p => `${p.firstElementChild.textContent} ${p.lastElementChild.textContent}  ${p.dataset.pos}`).join('\n');
    show();
    pins.forEach(p => {
      p.draggable = false; p.addEventListener('click', e => e.preventDefault());
      [...p.children].forEach((el, j) => el.addEventListener('pointerdown', e => {
        e.preventDefault(); el.setPointerCapture(e.pointerId);
        const s = stage.getBoundingClientRect(), v = nums(p);
        el.onpointermove = m => {
          v[j * 2] = Math.round((m.clientX - s.left) / s.width * 100); v[j * 2 + 1] = Math.round((m.clientY - s.top) / s.height * 100);
          p.dataset.pos = v.join(','); place(); show();
        };
        el.onpointerup = () => el.onpointermove = null;
      }));
    });
  };
  edit(); addEventListener('hashchange', edit);

  // 패널
  const focus = () => location.hash === '#search' && $('#q')?.focus({ preventScroll: true });
  focus(); addEventListener('hashchange', focus);
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('.panel:target')) location.hash = 'menu'; });
}

/* ── 카테고리: 십자말풀이 ─────────────────────
   카테고리와 하위 카테고리 이름을 겹치는 글자끼리 엮습니다. 겹칠 글자가 없으면 가까운 빈자리에 놓습니다. */
const cross = $('.cross'), source = $('.cross .tt_category');
if (source) {
  const words = $$('.link_item, .link_sub_item', source).map(a => {
    const name = ([...a.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()) || a).textContent.trim();
    const top = a.classList.contains('link_sub_item') && a.closest('.sub_category_list')?.closest('li')?.querySelector('.link_item')?.firstChild.textContent.trim();
    return { name, href: a.href, note: top || $('.c_cnt', a)?.textContent.replace(/[()]/g, '') || '', cs: [...name.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '')] };
  });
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
    c.onclick = () => { location.href = w.href; }; wire(c, w); board.append(c);
  });
  const col = (title, list) => {
    if (!list.length) return; const d = el('div'); d.append(el('h2', '', title));
    list.forEach(w => { const a = w.el = el('a'); a.href = w.href; a.append((w.no ? w.no + '. ' : '') + w.name); if (w.note) a.append(el('small', '', ` (${w.note})`)); wire(a, w); a.onfocus = () => lit(w); a.onblur = () => lit(null); d.append(a); });
    clues.append(d);
  };
  const by = v => done.filter(w => w.v === v).sort((a, b) => a.no - b.no);
  col('Down', by(true)); col('Across', by(false)); col('Etc.', words.filter(w => !done.includes(w)));
  const all = $('.link_tit', source); if (all) { all.className = 'all'; cross.append(all); }
  source.remove(); cross.append(clues, board);
}

/* ── 링크 모음 ─────────────────────────────
   스킨 편집의 "링크 화면 > 모양"에 따라 다섯 가지로 놓인다: chain, sentence, sticker, strip, moon */
const set = $('.linkset');
if (set) {
  const page = set.parentElement, links = $$('a', set), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true'); set.prepend(svg);
  links.forEach(a => {
    const raw = a.getAttribute('href').trim(), note = $('small', a);
    if (raw && !/^([a-z][a-z\d+.-]*:|[/#])/i.test(raw)) a.href = 'https://' + raw;      // https:// 를 빠뜨려도 열리게
    if (/^[/#]/.test(raw)) a.removeAttribute('target');
    if (!note.textContent.trim() && /^https?:$/.test(a.protocol)) note.textContent = a.hostname.replace(/^www\./, '');
    a.draggable = false;
  });
  const fit = (b, min) => { const f = b.clientWidth / b.scrollWidth; if (f < 1) b.style.fontSize = Math.max(min, parseFloat(getComputedStyle(b).fontSize) * f) + 'px'; };

  /* 크기가 다른 원들을 화면 안에 서로 밀어내며 놓는다 */
  const pack = (w, h, top, fill, cap) => {
    const n = links.length, H = h - top - 24, size = [1, .74, .9, .66, .97, .72, .84, .64, .92, .7], unit = Math.min(cap, H * .42, w * .4, Math.sqrt(w * H * fill / Math.PI / size.slice(0, n).reduce((a, v) => a + v * v, 0)));
    const cols = Math.max(1, Math.round(Math.sqrt(n * w / H))), rows = Math.ceil(n / cols);
    const c = links.map((_, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols); return { r: unit * size[i % 10], x: w * (i % cols + .5) / inRow + (row % 2 ? 1 : -1) * w * .05, y: top + H * (row + .5) / rows + Math.sin(i * 2.4) * H * .1 }; });
    for (let k = 0; k < 400; k++) {
      c.forEach((p, i) => c.forEach((q, j) => { if (j <= i) return; const dx = q.x - p.x || .1, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, o = (p.r + q.r) * 1.04 - d; if (o > 0) { const f = o / d / 2; p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f; } }));
      c.forEach(p => { p.x = Math.max(p.r + 10, Math.min(w - p.r - 10, p.x)); p.y = Math.max(top + p.r, Math.min(h - 16 - p.r, p.y)); });
    }
    return c;
  };
  const seat = (a, { x, y, r }) => { a.style.cssText += `left:${x}px;top:${y}px;width:${r * 2}px;height:${r * 2}px`; };

  /* 2. 큰 글자 한 문단: 화면을 꽉 채우는 크기를 찾는다 */
  const sentence = () => {
    let lo = 18, hi = 420; const box = set.getBoundingClientRect(), probe = links.at(-1); if (!probe) return;
    for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; set.style.fontSize = m + 'px'; set.scrollHeight <= set.clientHeight + 1 && set.scrollWidth <= set.clientWidth && links.every(a => $('b', a).getBoundingClientRect().right <= box.right - 4) ? lo = m : hi = m; }
    set.style.fontSize = lo + 'px'; const last = probe.getBoundingClientRect().bottom - box.top; set.style.lineHeight = 1.02 * Math.max(1, Math.min(1.14, set.clientHeight / last));
  };

  /* 3. 스티커: 검정, 흰색, 망점 세 가지로 찍은 도형. 끌어서 옮길 수 있다 */
  const star = (n, inner, q = '') => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? inner : 50; return `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`; });
  const SHAPES = [
    ['M50 97C46 80 1 60 1 28 1 11 13 3 27 3 39 3 48 11 50 25 52 11 61 3 73 3 87 3 99 11 99 28 99 60 54 80 50 97Z', 43],
    ['M' + star(18, 42).join('L') + 'Z', 50], ['M1 50a49 34 0 1 0 98 0a49 34 0 1 0 -98 0Z', 50],
    ['M50 0C55 33 67 45 100 50 67 55 55 67 50 100 45 67 33 55 0 50 33 45 45 33 50 0Z', 50, 1.34], ['M12 99V44C12 18 28 1 50 1S88 18 88 44V99Z', 56],
    ['M1 50a49 49 0 1 0 98 0a49 49 0 1 0 -98 0Z', 50], ['M' + star(8, 36).join('L') + 'Z', 50, 1.12], ['M2 22H98V78H2Z', 50],
  ];
  const sticker = (w, h) => pack(w, h, 84, .5, 150).forEach((p, i) => {
    const a = links[i], [d, y, grow = 1] = SHAPES[i % 8], kind = ['ink', 'line', 'dots'][[0, 1, 0, 2, 1, 0, 1, 2, 0, 1][i % 10]];
    p.r *= grow; seat(a, p); a.className = kind; a.style.setProperty('--y', y + '%'); a.style.setProperty('--turn', [-9, 7, -5, 10, 4, -12, 8, -6, 5, -8][i % 10] + 'deg');
    a.insertAdjacentHTML('afterbegin', `<svg viewBox="-2 -2 104 104" aria-hidden="true"><defs><pattern id="d${i}" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.7" cy="1.7" r="1.02"/></pattern></defs><path d="${d}"${kind === 'dots' ? ` style="fill:url(#d${i})"` : ''}/></svg>`);
    $('b', a).style.fontSize = Math.max(12, Math.min(24, p.r / grow * .19)) + 'px'; fit($('b', a), 10);
  });
  let grab = null, front = 1;
  set.addEventListener('pointerdown', e => { const a = e.target.closest('a'); if (page.dataset.look !== 'sticker' || !a || e.button) return; grab = { a, x: e.clientX, y: e.clientY, l: parseFloat(a.style.left), t: parseFloat(a.style.top), far: false }; a.style.zIndex = ++front; });
  addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (Math.hypot(dx, dy) > 5) grab.far = true; if (grab.far) { grab.a.style.left = grab.l + dx + 'px'; grab.a.style.top = grab.t + dy + 'px'; } });
  let moved = false; ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { moved = !!grab?.far; grab = null; }));
  set.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } });   // 끌어 옮긴 뒤에는 링크가 열리지 않게

  /* 4. 계단 세로 띠 */
  const strip = (w, h) => {
    const n = links.length, H = set.clientHeight, one = set.clientWidth / n;
    links.forEach((a, i) => {
      const b = $('b', a); b.style.fontSize = Math.min(one * .6, 118) + 'px'; const len = b.offsetHeight, room = H - 36; if (len > room * .8) b.style.fontSize = parseFloat(b.style.fontSize) * room * .8 / len + 'px';
      b.style.top = 18 + (n > 1 ? i / (n - 1) : 0) * Math.max(0, room - b.offsetHeight) + 'px'; a.classList.toggle('low', i < n / 2);
    });
  };

  /* 5. 하프톤 달: 빛이 드는 방향이 저마다 다른 구 */
  const moon = (w, h) => pack(w, h, 84, .62, 205).forEach((p, i) => {
    const a = links[i], c = document.createElement('canvas'), D = Math.ceil(p.r * 2), t = i * 2.4 + .6, lx = Math.cos(t) * .42, ly = Math.sin(t) * .42, cell = Math.max(4.2, Math.min(8, p.r / 21));
    seat(a, p); a.prepend(c);
    stamp(c, D, D, cell, (x, y) => { const u = x / p.r - 1, v = y / p.r - 1, d = Math.hypot(u, v); return d > .985 ? 0 : .02 + .8 * soft((Math.hypot(u - lx, v - ly) - .62) * 1.25); }, getComputedStyle(set).color);
    $('b', a).style.fontSize = Math.max(12, Math.min(30, p.r * .17)) + 'px'; a.style.setProperty('--dx', lx * 62 + '%'); a.style.setProperty('--dy', ly * 62 + '%'); fit($('b', a), 10);
  });

  /* 1. 체인 목걸이: 긴 고리 하나가 링크 하나. 사이는 작은 고리로 채워 몇 개든 한 바퀴가 이어진다 */
  const chain = (w, h) => {
    const wide = w > 760, tall = wide ? 66 : 48, small = wide ? 26 : 19, wire = wide ? 7 : 5.5, over = wide ? 18 : 14, n = links.length;
    const top = 88 + tall / 2, end = h - (wide ? 34 : 22) - tall / 2, cx = w / 2, cy = (top + end) / 2, ry = Math.max(120, (end - top) / 2), rx = Math.min(w / 2 - (wide ? 90 : 36), ry * 1.75);
    // 길이를 잰 둥근 길. 위 가운데에서 시작해 시계 방향으로 돈다
    const N = 900, path = [[cx, cy - ry, 0]], e = 2 / 2.35;
    for (let i = 1; i <= N; i++) {
      const t = i / N * 2 * Math.PI - Math.PI / 2, c = Math.cos(t), s = Math.sin(t), p = path[i - 1], x = cx + rx * Math.sign(c) * Math.abs(c) ** e, y = cy + ry * Math.sign(s) * Math.abs(s) ** e;
      path.push([x, y, p[2] + Math.hypot(x - p[0], y - p[1])]);
    }
    const P = path[N][2], at = s => { s = (s % P + P) % P; let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; path[m][2] <= s ? a = m : b = m; } const f = (s - path[a][2]) / (path[b][2] - path[a][2] || 1); return [path[a][0] + (path[b][0] - path[a][0]) * f, path[a][1] + (path[b][1] - path[a][1]) * f]; };
    const slot = P / (n || 1), step = wide ? 46 : 33, L = n ? Math.min(wide ? 216 : 146, slot - step + over * 2) : over;
    const k = Math.max(1, Math.round((slot - L) / (step - over))), l = (slot - L + (k + 1) * over) / k, parts = [];
    let s = -L / 2;
    const add = (len, high, a) => { const p = at(s), q = at(s + len); parts.push({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, len: Math.hypot(q[0] - p[0], q[1] - p[1]), high, a, r: Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, s0: s, s1: s + len }); s += len - over; };
    for (let i = 0; i < (n || 1); i++) { if (n) add(L, tall, links[i]); for (let j = 0; j < k; j++) add(l, small); }
    const shape = (p, i, clip = '') => `<g style="--i:${i}"${clip}>${['ink', 'gap'].map(c => `<rect class="${c}" x="${(-p.len / 2).toFixed(1)}" y="${-p.high / 2}" width="${p.len.toFixed(1)}" height="${p.high}" rx="${Math.min(p.high, p.len) / 2}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.r.toFixed(2)})"/>`).join('')}</g>`;
    let out = parts.map((p, i) => shape(p, i)).join('');
    // 겹치는 두 자리 중 한쪽은 앞 고리가, 다른 쪽은 뒤 고리가 위로 오게 다시 그려 엮는다
    const half = (id, p, side) => { const [x, y] = at(p.s1 - over / 2), q = at(p.s1 - over / 2 + 1), r = Math.atan2(q[1] - y, q[0] - x) * 180 / Math.PI; return `<clipPath id="${id}"><rect x="${-over}" y="${side > 0 ? 0 : -tall}" width="${over * 2}" height="${tall}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)})"/></clipPath>`; };
    parts.forEach((p, i) => {
      out += half('k' + i, p, 1) + shape(p, i, ` clip-path="url(#k${i})"`);
      if (i === parts.length - 1 && i) out += half('kz', p, -1) + shape(parts[0], 0, ' clip-path="url(#kz)"');
    });
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.setProperty('--wire', wire); svg.innerHTML = out;
    parts.filter(p => p.a).forEach(({ a, x, y, len, high, r }) => {
      if (r > 90.5) r -= 180; if (r < -90.5) r += 180;
      a.style.cssText = `left:${x}px;top:${y}px;width:${len - wire - 2}px;height:${high - wire - 2}px;rotate:${r}deg`;
      const b = $('b', a); b.style.fontSize = ''; const f = b.clientWidth / b.scrollWidth; if (f < 1) b.style.fontSize = Math.max(11, parseFloat(getComputedStyle(b).fontSize) * f) + 'px';
    });
  };

  const LOOKS = { chain, sentence, sticker, strip, moon };
  const lay = () => {
    links.forEach(a => { a.removeAttribute('style'); a.removeAttribute('class'); $$('svg, canvas', a).forEach(e => e.remove()); [...a.children].forEach(e => e.removeAttribute('style')); });
    svg.innerHTML = ''; set.removeAttribute('style'); LOOKS[page.dataset.look] || (page.dataset.look = 'chain');
    const w = set.clientWidth, h = set.clientHeight; if (w && h && (links.length || page.dataset.look === 'chain')) LOOKS[page.dataset.look](w, h);
  };
  lay(); addEventListener('resize', lay); document.fonts?.ready.then(lay);
}

/* ── 필기체로 쓸 수 없는 글자(한글 등)는 큰 글씨에서 뺀다 ── */
$$('.script').forEach(e => { if (/[^\x00-\u024f]/.test(e.textContent)) e.remove(); });
const large = $$('.script, .profile .ghost'), press = () => large.forEach(e => e.isConnected && fontReady(e).then(() => halftone(e)));
press(); let pressing = 0; addEventListener('resize', () => { clearTimeout(pressing); pressing = setTimeout(press, 140); });

/* ── 목록 ───────────────────────────── */
const loose = $$('.row.loose');
if (loose.length && !$('.list') && !home) {
  const l = document.createElement('section'); l.className = 'list spread'; l.innerHTML = '<div class="verso"><h1></h1><figure class="plate" hidden><img alt=""></figure></div><div class="recto rows"></div>';
  $('h1', l).textContent = document.title; loose[0].before(l); $('.rows', l).append(...loose);
}
const list = $('.list');
if (list) {
  const rows = $('.rows', list), items = $$('.row', rows), plate = $('.plate', list), big = $('.plate img', list);
  const show = r => { const im = $('img', r); if (im) { big.src = im.src; plate.hidden = false; } plate.classList.toggle('none', !im); };
  items.forEach((r, i) => {
    r.dataset.no = i + 1; if (!$('img', r)) r.classList.add('bare');
    r.addEventListener('pointerenter', () => show(r)); r.addEventListener('focus', () => show(r));
  });
  const first = items.find(r => $('img', r)); if (first) show(first);
  const view = v => {
    list.dataset.view = v; body.classList.toggle('strip', v === 'photo');
    $$('[data-view]', list).forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    $$('.paging a[href]').forEach(a => { a.hash = v === 'photo' ? 'photo' : ''; });
  };
  const pick = () => view(location.hash === '#photo' || list.dataset.style === 'photo' && location.hash !== '#index' ? 'photo' : 'index');
  pick(); addEventListener('hashchange', pick);
  $$('button[data-view]', list).forEach(b => b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.view); view(b.dataset.view); });
  // 사진: 세로 휠로 옆으로 넘긴다
  rows.addEventListener('wheel', e => {
    if (list.dataset.view !== 'photo' || innerWidth <= 760 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); rows.scrollLeft += e.deltaY;
  }, { passive: false });
}
})();

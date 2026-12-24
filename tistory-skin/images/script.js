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
   스킨 편집의 "링크 화면 > 모양"에 따라 세 가지로 놓인다: plan(도면), paper(문구류), wire(회로도) */
const set = $('.linkset');
if (set) {
  const page = set.parentElement, links = $$('a', set), esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const owner = $('.mark')?.textContent.trim() || document.title, about = $('.corner.tr')?.textContent.trim() || '';
  links.forEach((a, i) => {
    const raw = a.getAttribute('href').trim(), note = $('small', a);
    if (raw && !/^([a-z][a-z\d+.-]*:|[/#])/i.test(raw)) a.href = 'https://' + raw;      // https:// 를 빠뜨려도 열리게
    if (/^[/#]/.test(raw)) a.removeAttribute('target');
    if (!note.textContent.trim() && /^https?:$/.test(a.protocol)) note.textContent = a.hostname.replace(/^www\./, '');
    a.dataset.n = i + 1;
  });
  const info = i => ({ name: $('b', links[i]).textContent.trim(), note: $('small', links[i]).textContent.trim() });
  const box = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
  // 그림 속 번호와 목록을 짝지어 함께 켜고, 번호를 눌러도 링크가 열리게 한다
  const light = i => { $$('[data-n]', set).forEach(e => e.classList.toggle('on', +e.dataset.n === i)); $$('[data-a]', set).forEach(e => e.classList.toggle('hot', !!i && (+e.dataset.a === i || +e.dataset.b === i))); };
  set.addEventListener('pointerover', e => light(+e.target.closest('[data-n]')?.dataset.n || 0)); set.addEventListener('pointerleave', () => light(0));
  set.addEventListener('focusin', e => light(+e.target.closest('[data-n]')?.dataset.n || 0));
  set.addEventListener('click', e => { const g = e.target.closest('g[data-n]'); if (g) links[g.dataset.n - 1].click(); });

  /* 1. 도면: 어긋나게 쌓인 전시 안내지. 번호가 곧 링크 */
  const WALLS = 'M260 10H510V370H410V352M410 326V312H496V370M428 341 496 312M428 341 496 370M428 330V352M260 10V312H346V326M346 352V370M166 370H510M260 82H434M470 82H510M366 10V62M260 10 314 82 366 10M166 112V370M166 200H186M192 214 232 190M240 200H260M118 280V112H166M166 82H216V140H260M0 112H92V280M92 240H20V370M36 347H70';
  const SPOTS = [[53, 337], [142, 226], [212, 226], [212, 330], [296, 262], [472, 262], [386, 184], [296, 118], [314, 40], [438, 46]];
  const plan = () => {
    const lines = [['ink', 7], ['pap', 5.9], ['ink', 4.8], ['pap', 3.7], ['ink', 2.6], ['pap', 1.5]], word = (x, y, parts) => parts.map(([c, w]) => `<text x="${x}" y="${y}" class="${c}" stroke-width="${w}">Link</text>`).join('');
    const sheet = box('sheet', `<p class="head"><b>Link</b><b>${esc(owner)}</b><b>1 – ${links.length}</b></p>
      <svg class="walls" viewBox="-2 0 516 412" aria-hidden="true"><path d="${WALLS}"/><path class="arrow" d="M124 97H156M150 93 158 97 150 101M142 372V338M138 344 142 336 146 344"/>
      <text x="192" y="52">프로필</text><text x="192" y="68">Profile</text><text x="142" y="391">입구</text><text x="142" y="407">Entrance</text>
      ${links.map((_, i) => `<g data-n="${i + 1}"><circle cx="${SPOTS[i][0]}" cy="${SPOTS[i][1]}" r="13"/><text x="${SPOTS[i][0]}" y="${SPOTS[i][1] + 4.6}">${i + 1}</text></g>`).join('')}</svg>
      <div class="lines"></div>
      <svg class="words" viewBox="0 0 560 150" aria-hidden="true">${word(38, 100, lines)}${word(330, 104, [['ink', 4.4], ['pap', 3]])}${word(188, 108, [['solid', 0]])}</svg>
      <p class="foot"><b>${esc(owner)}</b><b>Link</b></p>`);
    const stack = box('stack'); $('.lines', sheet).append(...links); stack.append(sheet); set.append(stack);
    // 뒤에 깔린 같은 안내지들
    [[-52, -212, .3], [-62, -184, -.5], [-24, -156, 1.1], [-30, -104, -1.2], [-10, -72, -.6], [6, -46, .2]].forEach(([x, y, r], i) => {
      const c = sheet.cloneNode(true); c.inert = true; c.setAttribute('aria-hidden', 'true'); c.classList.add('copy'); c.style.cssText = `--x:${x};--y:${y};--r:${r}deg;--i:${i}`; $$('[data-n]', c).forEach(e => e.removeAttribute('data-n')); stack.insertBefore(c, sheet);
    });
  };

  /* 2. 문구류: 검은 책상 위의 편지지, 명함, 포스터. 명세서 한 줄이 링크 하나 */
  const paper = () => {
    const now = new Date(), date = `${now.getFullYear()}. ${now.getMonth() + 1}. ${now.getDate()}`, o = esc(owner), d = esc(about), site = esc(location.hostname || 'tistory.com');
    const wide = s => `<p class="wide">${[...s].map(c => `<span>${c}</span>`).join('')}</p>`, plate = `<svg data-plate viewBox="0 0 10 10"></svg>`;
    const band = `<p class="hd"><span>${d}</span><span>(CONTACT)</span><span>${site}</span></p>${wide('LINK')}${wide('PAGE')}<p class="year"><b>${now.getFullYear()}</b><b>${o}</b></p>`;
    const letter = box('paper letter', `<p class="hd"><span>(ADDRESS)</span><span>${d}</span><span>${site}</span></p><h2>${o}</h2><p class="to"><span>FROM<br>${o}</span><span>TO<br>YOU</span></p><p class="date">${date}<br>(NO. ${String(links.length).padStart(4, '0')})</p><p class="th"><span>NAME</span><span>NOTE</span><span>NO.</span></p><div class="lines"></div><p class="sum"><span>TOTAL</span><span>${links.length}</span></p>`);
    $('.lines', letter).append(...links);
    const card = box('paper card', `<h2>${o}</h2><p class="site">${site}</p><p class="say">${d}</p>`);
    set.style.setProperty('--n', links.length); set.append(box('desk')); const desk = $('.desk', set);
    desk.append(box('paper poster', `<section>${band}<div class="shot">${plate}<span>${o}</span></div></section><section>${band}<div class="shot flip">${plate}<span>${site}</span></div></section>`), letter,
      box('paper name', `<p class="hd"><span>(NAME)</span><span>${o}</span></p><p class="hd"><span></span><span>${d}</span></p><p class="hd low"><span>(CONTACT)</span><span>${site}</span></p>`), card,
      box('paper slip', `<p class="hd"><span>(ADDRESS)</span><span>${d}</span><span>${site}</span></p>${'<p class="thank"><span>THANK</span><span>YOU</span><span>FOR</span><span>VISITING</span></p>'.repeat(3)}<p class="say">${d}</p>`));
    $$('[data-plate]', desk).forEach((s, i) => ornament(s, { yaw: i ? -.55 : .5, bold: 1.15 }));
    // 명세서의 줄에 올리면 명함이 그 이름으로 바뀐다
    const h = $('h2', card), p = $('.site', card), swap = i => { h.textContent = i < 0 ? owner : info(i).name; p.textContent = i < 0 ? location.hostname || 'tistory.com' : info(i).note; };
    links.forEach((a, i) => { a.onpointerenter = a.onfocus = () => swap(i); a.onpointerleave = a.onblur = () => swap(-1); });
  };

  /* 3. 회로도: 오래된 프로그램 창 속의 신경망. 노드 하나가 링크 하나 */
  const ROWS = [[], [1], [1, 1], [1, 1, 1], [1, 2, 1], [2, 1, 2], [2, 2, 2], [2, 3, 2], [3, 2, 3], [3, 3, 3], [3, 4, 3]];
  const wire = () => {
    set.append(box('bar', `<i></i><span>link</span><a href="#menu" aria-label="메뉴로">×</a>`), box('field'), box('status', `<span>STATUS : ${links.length} LINKS</span><i></i><time></time>`));
    const field = $('.field', set), W = field.clientWidth, H = field.clientHeight, wideW = W > 760, n = links.length, legend = n * 21;
    const r = wideW ? Math.min(38, H * .05) : 25, out = [], P = (d, c = '') => out.push(`<path d="${d}" class="${c}"/>`), T = (x, y, s, c = '') => out.push(`<text x="${Math.round(x)}" y="${Math.round(y)}" class="${c}">${esc(s)}</text>`), R = Math.round;
    const cols = ROWS[n], nodes = []; let k = 0;
    const A = wideW ? { x0: W * .5, x1: W * .7, y0: 74, y1: H - Math.max(150, legend * .55) } : { x0: 54, x1: W - 54, y0: H * .36, y1: H - legend - 84 };
    cols.forEach((c, i) => { const long = Math.max(...cols); for (let j = 0; j < c; j++) {
      const u = cols.length > 1 ? i / (cols.length - 1) : .5, v = long > 1 ? (j + (long - c) / 2) / (long - 1) : .5;
      nodes.push({ i: k++, c: i, x: R(wideW ? A.x0 + (A.x1 - A.x0) * u : A.x0 + (A.x1 - A.x0) * v), y: R(wideW ? A.y0 + (A.y1 - A.y0) * v : A.y0 + (A.y1 - A.y0) * u) });
    } });
    nodes.forEach(a => nodes.filter(b => b.c === a.c + 1).forEach(b => out.push(`<path d="M${a.x} ${a.y}L${b.x} ${b.y}" data-a="${a.i + 1}" data-b="${b.i + 1}"/>`)));
    // 왼쪽의 장식 도안: 머리에 꽂힌 선이 첫 줄의 노드로 이어진다
    const S = wideW ? Math.min(H * .78, W * .4) : Math.min(H * .29, W * .62), cx = R(wideW ? W * .215 : W * .5), cy = R(wideW ? H * .52 : H * .155), at = (x, y) => [R(cx + x * S / 1240), R(cy + y * S / 1240)];
    const first = nodes.filter(a => a.c === 0), tip = i => at(...project(PATHS[i].pts.at(-1), .28, 0)), jack = [4, 8, 6].map(tip);
    first.forEach((a, i) => {
      const [x, y] = jack[first.length === 1 ? 1 : i % 3]; if (wideW) { out.push(`<circle cx="${x}" cy="${y}" r="5" class="pap"/>`); const m = R(A.x0 - r - 34 - i * 12); P(`M${x + 5} ${y}H${m - 8}Q${m} ${y} ${m} ${y + Math.sign(a.y - y) * 8}V${a.y - Math.sign(a.y - y) * 8}Q${m} ${a.y} ${m + 8} ${a.y}H${a.x - r}`); }
    });
    if (wideW) {
      // 막대, 칩, 증폭 회로, 건반
      const bx = R(W * .375); [0, 1, 2, 3].forEach(i => out.push(`<rect x="${bx + i * 17}" y="${i % 2 ? 40 : 58}" width="6" height="${R(H * .2) + (i % 2 ? 18 : 0)}" class="pap"/>`)); T(bx + 28, H * .2 + 96, 'in');
      out.push(`<rect x="36" y="${R(H * .7)}" width="76" height="76" class="pap"/><rect x="53" y="${R(H * .7) + 17}" width="42" height="42" class="ink"/>`); for (let i = 0; i < 6; i++) P(`M${56 + i * 7} ${R(H * .7) + 11}V${R(H * .7) + 65}`); out.push(`<rect x="51" y="${R(H * .7) + 17}" width="46" height="42" class="ink"/>`); T(74, H * .7 + 42, 'LINK', 'rev'); T(74, H * .7 + 96, `${n} pins`); P(`M112 ${R(H * .7)}L${tip(7).join(' ')}`);
      if (first.length < 3) {
      const ax = R(W * .43), ay = R(H - 150); P(`M${ax} ${ay - 40}V${ay}L${ax - 6} ${ay + 4} ${ax + 6} ${ay + 11} ${ax - 6} ${ay + 18} ${ax + 6} ${ay + 25} ${ax} ${ay + 29}V${ay + 50}M${ax - 7} ${ay + 50}H${ax + 7}M${ax - 4} ${ay + 54}H${ax + 4}M${ax} ${ay + 14}H${ax + 46}`);
      out.push(`<rect x="${ax + 46}" y="${ay - 12}" width="28" height="70" class="pap"/>`); P(`M${ax + 50} ${ay + 2}V${ay + 22}L${ax + 68} ${ay + 12}ZM${ax + 50} ${ay + 32}V${ay + 52}L${ax + 68} ${ay + 42}ZM${ax + 60} ${ay - 12}V${ay - 34}M${ax + 53} ${ay - 34}H${ax + 67}M${ax + 60} ${ay + 58}V${ay + 74}M${ax + 53} ${ay + 74}H${ax + 67}M${ax + 57} ${ay + 78}H${ax + 63}M${ax + 74} ${ay + 12}H${ax + 104}M${ax + 74} ${ay + 42}H${ax + 104}`);
      out.push(`<rect x="${ax + 104}" y="${ay + 14}" width="7" height="26" class="pap"/>`); P(`M${ax + 104} ${ay + 12}V${ay + 14}M${ax + 104} ${ay + 40}V${ay + 42}M${ax + 111} ${ay + 16}L${ax + 124} ${ay + 6}V${ay + 48}L${ax + 111} ${ay + 38}`);
      }
      const kx = R(W * .875), kw = 62, ky = 44, kh = Math.max(190, H - legend - 130), keys = 21; out.push(`<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" class="pap"/><rect x="${kx + 7}" y="${ky + 6}" width="${kw - 12}" height="${kh - 12}"/>`);
      for (let i = 1; i < keys; i++) { const y = R(ky + 6 + (kh - 12) * i / keys); P(`M${kx + 7} ${y}H${kx + kw - 5}`); if (![0, 3, 7, 10, 14, 17].includes(i)) out.push(`<rect x="${kx + 7}" y="${y - 3}" width="26" height="6" class="ink"/>`); }
      nodes.filter(a => a.c === cols.length - 1).forEach((a, i, all) => { const m = R(A.x1 + r + 30 + i * 10), y = R(ky + kh * (i + .5) / all.length), s = Math.sign(y - a.y) * Math.min(8, Math.abs(y - a.y) / 2); P(`M${a.x + r} ${a.y}H${m - 8}Q${m} ${a.y} ${m} ${a.y + s}V${y - s}Q${m} ${y} ${m + 8} ${y}H${kx}`); });
      const by = H - 34; [0, 1].forEach(i => out.push(`<circle cx="${R(W * .3) + i * 40}" cy="${by}" r="12" class="pap"/><circle cx="${R(W * .3) + i * 40}" cy="${by}" r="7"/>`)); P(`M${R(W * .3) + 52} ${by}H${R(W * .66)}M${R(W * .66)} ${by - 10}V${by + 10}M${R(W * .56)} ${by}L${R(W * .56) + 26} ${by - 26}H${R(W * .66)}M${R(W * .66)} ${by - 36}V${by - 16}`);
    }
    nodes.forEach(a => out.push(`<g data-n="${a.i + 1}"><circle cx="${a.x}" cy="${a.y}" r="${r}" class="pap"/><circle cx="${a.x}" cy="${a.y}" r="${r - 4}"/><circle cx="${a.x}" cy="${a.y}" r="${R(r * .42)}"/><circle cx="${a.x}" cy="${a.y}" r="${R(r * .15)}" class="ink"/><text class="tag" x="${a.x}" y="${a.y + r + 16}">${esc(info(a.i).name)}</text></g>`));
    const svg = box('', `<svg class="scheme" viewBox="0 0 ${W} ${H}" aria-hidden="true">${out.join('')}</svg>`).firstChild, home = box('', `<a class="bust" href="#menu" tabindex="-1" aria-hidden="true" style="left:${cx - S / 2}px;top:${cy - S / 2}px;width:${S}px;height:${S}px"><svg></svg></a>`).firstChild;
    ornament(home.firstChild, { bold: 1.25, yaw: .28 });
    const title = box('ghost-word'), list = box('lines'); title.textContent = 'LINK'; list.append(...links); field.append(home, svg, title, list);
    clock();
  };
  const clock = () => { const t = $('.status time', set); if (t) { const d = new Date(), z = v => String(v).padStart(2, '0'); t.innerHTML = `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}<br>${d.getFullYear()}/${z(d.getMonth() + 1)}/${z(d.getDate())}`; } };
  setInterval(() => location.hash === '#link' && clock(), 1000);

  const LOOKS = { plan, paper, wire };
  const lay = () => {
    links.forEach(a => { a.onpointerenter = a.onpointerleave = a.onfocus = a.onblur = null; });
    if (!links.length) return; const look = LOOKS[page.dataset.look] ? page.dataset.look : page.dataset.look = 'wire';
    set.replaceChildren(); LOOKS[look]();
  };
  let last = ''; const again = () => { const now = page.dataset.look + innerWidth + (page.dataset.look === 'wire' ? innerHeight : ''); if (now !== last) { last = now; lay(); } };
  again(); addEventListener('resize', again);
  addEventListener('pointermove', e => { if (page.dataset.look === 'plan' && !still) set.style.setProperty('--p', (1.12 - e.clientY / innerHeight * .4).toFixed(3)); });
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

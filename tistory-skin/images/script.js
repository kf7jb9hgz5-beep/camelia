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

  /* 배경: 밝은 회색 하프톤. 아래층은 가장자리로 갈수록 굵어지는 망점, 위층은 필기체를 찍은 망점 */
  const tones = ['shade', 'word'].map(n => { const c = document.createElement('canvas'); c.className = 'tone ' + n; c.setAttribute('aria-hidden', 'true'); return c; });
  root.prepend(...tones);
  const word = $('.home > .ghost'), smooth = v => (v = Math.max(0, Math.min(1, v)), v * v * (3 - 2 * v));
  const print = () => {
    const w = root.clientWidth, h = root.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), cell = w > 760 ? 9 : 6.5, css = getComputedStyle(word), q = .5;
    // 필기체를 작게 그려 두고 농도를 읽는다
    const src = document.createElement('canvas'); src.width = Math.ceil(w * q); src.height = Math.ceil(h * q);
    const g = src.getContext('2d', { willReadFrequently: true });
    g.scale(q, q); g.translate(w / 2, h / 2); g.rotate(parseFloat(css.rotate) * Math.PI / 180 || 0);
    g.font = `${css.fontSize} ${css.fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word.textContent.trim(), 0, 0);
    const px = g.getImageData(0, 0, src.width, src.height).data;
    const ink = (x, y) => { let sum = 0; for (const [a, b] of [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]]) { const X = Math.round(x * q + a * .7), Y = Math.round(y * q + b * .7); if (X >= 0 && Y >= 0 && X < src.width && Y < src.height) sum += px[(Y * src.width + X) * 4 + 3]; } return sum / 1275; };
    const tone = [
      (x, y) => { const u = x / w - .5, v = y / h - .5; return .22 * smooth(Math.hypot(u * 1.5, v * 1.35) * 1.5 - .42 + .16 * Math.sin(u * 5 - v * 6)); },
      (x, y) => ink(x, y) * .5,
    ];
    tones.forEach((c, i) => {
      c.width = w * dpr; c.height = h * dpr; const k = c.getContext('2d'); k.scale(dpr, dpr); k.fillStyle = getComputedStyle(root).getPropertyValue('--dot'); k.beginPath();
      for (let r = 0, y = 0; y < h + cell; r++, y = r * cell / 2) for (let x = r % 2 ? cell / 2 : 0; x < w + cell; x += cell) {
        const R = cell * .5 * Math.sqrt(tone[i](x, y)); if (R > .15) { k.moveTo(x + R, y); k.arc(x, y, R, 0, 7); }
      }
      k.fill();
    });
  };
  let later = 0; print(); addEventListener('resize', () => { clearTimeout(later); later = setTimeout(print, 120); });
  document.fonts?.load(`40px "Monsieur La Doulaise"`, word.textContent).then(print, () => {});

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

/* ── 링크 모음: 주소 앞의 https:// 를 빠뜨려도 열리게, 설명이 없으면 사이트 이름을 보여준다 ── */
$$('.scatter a').forEach(a => {
  const raw = a.getAttribute('href').trim(), note = $('small', a);
  if (raw && !/^([a-z][a-z\d+.-]*:|[/#])/i.test(raw)) a.href = 'https://' + raw;
  if (/^[/#]/.test(raw)) a.removeAttribute('target');
  if (!note.textContent.trim() && /^https?:$/.test(a.protocol)) note.textContent = a.hostname.replace(/^www\./, '');
});

/* ── 필기체로 쓸 수 없는 글자(한글 등)는 큰 글씨에서 뺀다 ── */
$$('.script').forEach(e => { if (/[^\x00-\u024f]/.test(e.textContent)) e.remove(); });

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

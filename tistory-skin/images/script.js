(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);

/* ── 인체 도판 ─────────────────────────────
   몸을 1.5cm 간격의 수평 단면(타원)으로 썰어 아래부터 쌓아 올립니다. 단위는 cm. */
const mix = (rows, y) => {
  if (y < rows[0][0] || y > rows.at(-1)[0]) return null;
  let i = 1; while (rows[i][0] < y) i++;
  const p = rows[i - 1], q = rows[i], t = (y - p[0]) / (q[0] - p[0]), e = t * t * (3 - 2 * t);
  return p.slice(1).map((v, k) => v + (q[k + 1] - v) * e);
};
// [높이, 반폭, 반깊이, 중심x, 중심z]
const SHOE = [[0, 5.4, 13.5, 11, 5], [3, 5.6, 13, 11, 5], [7, 5, 8, 11, 1]];
const LEG = [[4, 10.6, 11.6, 11.6, 0], [26, 9, 10, 11, 0], [48, 8.2, 9, 10.2, .6], [70, 9, 10.4, 9.6, 0], [81, 9.2, 11.4, 9, -.6]];
const TORSO = [[80, 18.2, 12, 0, -.6], [90, 18.4, 12.6, 0, -.8], [103, 14.6, 10, 0, 0], [116, 15.6, 10.8, 0, .4], [127, 17.6, 11.6, 0, .4], [137, 18.6, 10.2, 0, -.4], [143, 15.4, 8.6, 0, -1], [147, 8.6, 7, 0, -1]];
const NECK = [[145, 6, 6.2, 0, -1], [157, 5.2, 5.6, 0, -.4]];
const FACE = [[153, 3, 3.6, 0, 4.4], [157, 5.8, 7, 0, 2.6], [163, 7.4, 9, 0, 1.6], [170, 7.6, 9.4, 0, 1]];
const HAIR = [[148, 10.8, 8, 0, -3], [156, 11, 9.6, 0, -2.4], [165, 10.8, 10.6, 0, -1.6], [170.5, 10.2, 11, 0, 0], [175, 7.8, 8.8, 0, -.4], [178.5, 2.6, 3, 0, -.6]];
const ARM = [[68, 1.4, 3, 28.6, 3], [73, 2.8, 4.8, 28.2, 2.6], [79, 2.6, 4.2, 27.4, 1.6], [84, 3.4, 3.8, 26.8, .8], [106, 4.8, 5, 24, -1.4], [126, 5.2, 5.8, 21.4, -1], [138, 5.4, 6.4, 18.8, -.6], [143, 3.2, 4.4, 16.4, -.8]];
const CUP = [[155, 1.4, 2.4, 11.8, 0], [158, 2.4, 4.6, 12.2, 0], [164, 2.4, 4.6, 12.2, 0], [167, 1.4, 2.4, 11.8, 0]];
const SLICES = [];
for (let y = 0; y <= 183; y += 1.5) {
  const add = (rows, black, mirror) => { const v = mix(rows, y); if (v) for (const m of mirror ? [1, -1] : [1]) SLICES.push([y, v[0], v[1], v[2] * m, v[3], black]); };
  add(SHOE, 1, 1); add(LEG, 0, 1); add(TORSO, 0); add(ARM, 0, 1); add(NECK, 0); add(HAIR, 1); add(FACE, 0); add(CUP, 0, 1);
  if (y >= 167) { const x = 12.4 * Math.sqrt(Math.max(0, 1 - ((y - 167) / 15) ** 2)); for (const m of [1, -1]) SLICES.push([y, 1.3, 2, x * m, 0, 0]); }
}
const css = v => v.startsWith('--') ? getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#000' : v;

function figure(cv, { yaw = -.42, tilt = .25, zoom = 1, look = 85, shift = 0, ink = '--ink', paper = '--paper', floor = true, wave = null, line = 1 } = {}) {
  const w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height, dpr = Math.min(2.5, devicePixelRatio || 1);
  if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'), k = Math.min(w, h) / 216 * zoom, K = css(ink), P = css(paper), st = Math.sin(tilt), ct = Math.cos(tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.translate(w / 2 + shift * k, h / 2 + look * k * ct);
  c.strokeStyle = K; c.lineCap = 'round';
  if (floor > .01) {
    c.globalAlpha = +floor;
    const ring = r => { c.beginPath(); c.ellipse(0, 0, r * k, r * k * st, 0, 0, 7); };
    c.lineWidth = 1; ring(98); c.stroke();
    c.lineWidth = 2.4; c.setLineDash([0, 9]); ring(78); c.stroke(); c.setLineDash([]);
    c.lineWidth = 1; c.beginPath();
    for (let i = 0; i <= 900; i++) { const a = i / 900 * Math.PI * 2, r = 54 + 1.8 * Math.abs(Math.sin(a * 24)); c.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k * st); }
    c.stroke(); c.globalAlpha = 1;
  }
  // 뒤에 있는 조각부터, 같은 높이에서는 먼 것부터 덮어 그린다
  const list = SLICES.map(([y, rx, rz, x, z, b]) => [y, rx, rz, x * cy + z * sy, -x * sy + z * cy, b]).sort((p, q) => p[0] - q[0] || p[4] - q[4]);
  c.lineWidth = line;
  for (const [y, rx, rz, x, z, b] of list) {
    // 회전한 타원을 화면에 눌러 투영
    c.beginPath();
    const ox = wave ? wave(y) : 0;
    c.save(); c.translate((x + ox) * k, (z * st - y * ct) * k); c.scale(1, st); c.rotate(-yaw); c.ellipse(0, 0, rx * k, rz * k, 0, 0, 7); c.restore();
    c.fillStyle = b ? K : P; c.fill(); c.strokeStyle = b ? P : K; c.stroke();
  }
}
window.figure = figure;
const kinds = { home: { floor: 0 }, bust: { ink: '--paper', paper: '--ink', floor: false, zoom: 3.1, look: 155, yaw: .62, tilt: .2, line: 1.3 } };
const draw = () => $$('canvas[data-figure]').forEach(c => figure(c, kinds[c.dataset.figure]));
draw(); addEventListener('resize', draw);

const body = document.body, home = body.id === 'tt-body-index';

/* ── 홈: 핀과 지시선 ───────────────────── */
if (home) {
  const root = $('.home'), stage = $('.stage'), wires = $('.wires'), pins = $$('.pin');
  const nums = p => { const v = (p.dataset.pos || '').split(',').map(Number); return v.length === 4 && v.every(isFinite) ? v : [50, 50, 120, 50]; };
  const place = () => {
    const h = root.getBoundingClientRect(), s = stage.getBoundingClientRect(), wide = innerWidth > 760; let d = '';
    for (const p of pins) {
      const [x, y, lx, ly] = nums(p), dot = p.firstElementChild, lab = p.lastElementChild;
      const px = s.left - h.left + s.width * x / 100, py = s.top - h.top + s.height * y / 100;
      dot.style.translate = `${px}px ${py}px`;
      if (!wide) continue;
      const left = lx < x, w = lab.offsetWidth, m = 24;
      let ex = s.left - h.left + s.width * lx / 100, ey = s.top - h.top + s.height * ly / 100;
      ex = left ? Math.max(m + w + 10, ex) : Math.min(h.width - m - w - 10, ex);
      lab.style.translate = `${left ? ex - w - 10 : ex + 10}px ${ey}px`;
      lab.style.transformOrigin = left ? '0 50%' : '100% 50%';
      const k = px + (left ? -1 : 1) * Math.min(Math.abs(ey - py), Math.abs(ex - px) * .8);
      const line = `M${px} ${py}L${k} ${ey}H${ex}`;
      d += `<g><path class="halo" d="${line}"/><path d="${line}"/></g>`;
    }
    wires.innerHTML = d;
  };
  place(); addEventListener('resize', place); document.fonts?.ready.then(place);
  pins.forEach((p, i) => {
    const on = v => () => wires.children[i]?.classList.toggle('on', v);
    p.addEventListener('pointerenter', on(true)); p.addEventListener('pointerleave', on(false));
  });

  // 첫 화면(그림만) ↔ 메뉴(핀이 펼쳐진 상태)
  const opened = () => !['', '#', '#home'].includes(location.hash);
  const gate = () => { root.classList.toggle('open', opened()); if (still) { kinds.home.floor = +opened(); draw(); } };
  gate(); addEventListener('hashchange', gate);

  // 등장: 흩어진 단면이 제자리로 모인다 / 포인터: 몸이 돌아본다 / 핀: 그 높이의 단면이 밀린다
  const cv = $('.stage canvas');
  if (cv && !still) {
    const n = rng(11), noise = Array.from({ length: 140 }, () => (n() - .5) * 2), base = -.42;
    let goal = base, yaw = base, raf = 0, t0 = performance.now(), jolt = 0, at = 0, ground = 0, spread = 170;
    const frame = t => {
      const p = Math.min(1, (t - t0) / 1700), open = (1 - p) ** 4;
      yaw += (goal - yaw) * .07; jolt *= .93;
      ground += (opened() - ground) * .06;
      figure(cv, { floor: ground, yaw: yaw + open * 2.4, wave: y => noise[Math.round(y / 1.5)] * (open * spread + jolt * Math.exp(-(((y - at) / 9) ** 2))) });
      raf = p < 1 || jolt > .15 || Math.abs(goal - yaw) > .002 || Math.abs(opened() - ground) > .005 ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => raf ||= requestAnimationFrame(frame);
    wake();
    addEventListener('pointermove', e => { if (!e.clientX && !e.clientY) return; goal = base + (e.clientX / innerWidth - .5) * 1.9; wake(); });
    pins.forEach(p => p.addEventListener('pointerenter', () => { at = (nums(p)[1] - 88.1) / -.449; jolt = 26; wake(); }));
    let was = opened();
    addEventListener('hashchange', () => { if (was !== opened()) { was = !was; t0 = performance.now(); spread = 60; } wake(); });
    $('.enter').addEventListener('pointerenter', () => { at = 118; jolt = 30; wake(); });
    addEventListener('resize', wake);
  }

  // 주소 뒤에 #pins 를 붙이면 핀을 끌어 위치값을 얻는 편집 모드
  const edit = () => {
    if (location.hash !== '#pins' || $('.readout')) return;
    const box = document.createElement('pre'); box.className = 'readout'; root.append(box); root.classList.add('editing');
    const show = () => box.textContent = '핀과 이름을 끌어 놓고, 값을 스킨 편집의 "위치"에 붙여넣으세요\n\n' + pins.map(p => `${p.firstElementChild.textContent} ${p.lastElementChild.textContent}  ${p.dataset.pos}`).join('\n');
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

// 안쪽 메뉴의 #profile 같은 주소는 홈의 패널로 보낸다
$$('.top a[href^="#"]').forEach(a => a.href = $('.top a').href + a.getAttribute('href'));

/* ── 목록 ───────────────────────────── */
const loose = $$('.row.loose');
if (loose.length && !$('.list') && !home) {
  const l = document.createElement('section'); l.className = 'list'; l.innerHTML = '<div class="rows"></div>';
  loose[0].before(l); l.firstChild.append(...loose);
}
const list = $('.list');
if (list) {
  const rows = $('.rows', list), items = $$('.row', rows);
  rows.style.setProperty('--n', items.length);
  items.forEach((r, i) => { r.style.setProperty('--i', i); r.dataset.no = i + 1; if (!$('img', r)) r.classList.add('bare'); });
  const view = v => {
    list.dataset.view = v;
    $$('[data-view]', list).forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    $$('.paging a[href]').forEach(a => { a.hash = v === 'photo' ? 'photo' : ''; });
  };
  const pick = () => view(location.hash === '#photo' || list.dataset.style === 'photo' && location.hash !== '#index' ? 'photo' : 'index');
  pick(); addEventListener('hashchange', pick);
  $$('button[data-view]', list).forEach(b => b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.view); view(b.dataset.view); });
  if (matchMedia('(hover:hover)').matches) {
    const peek = new Image(); peek.className = 'peek'; peek.alt = ''; document.body.append(peek);
    items.forEach((r, i) => {
      const im = $('img', r);
      r.addEventListener('pointerenter', () => { if (im && list.dataset.view === 'index') { peek.src = im.src; peek.style.rotate = `${(i * 37 % 11) - 5}deg`; peek.classList.add('on'); } });
      r.addEventListener('pointerleave', () => peek.classList.remove('on'));
      r.addEventListener('pointermove', e => { peek.style.left = Math.min(e.clientX, innerWidth - 340) + 'px'; peek.style.top = e.clientY + 'px'; });
    });
  }
}

/* ── 태그: 낱말 찾기 ───────────────────── */
const tags = $('.tags');
if (tags) {
  const links = $$('ul a', tags), r = rng(links.length * 31 + 5), cols = innerWidth > 760 ? 19 : 12, lim = innerWidth > 760 ? 17 : 18;
  const cells = Array.from({ length: cols * lim }, () => ({ ch: '', by: [] })), pool = [];
  links.forEach((a, n) => {
    const w = [...a.textContent.trim().toUpperCase().replace(/\s+/g, '')]; pool.push(...w);
    if (w.length > cols || w.length > lim) return;
    for (let t = 0; t < 240; t++) {
      const v = r() > .5, x = Math.floor(r() * (v ? cols : cols - w.length + 1)), y = Math.floor(r() * (v ? lim - w.length + 1 : lim));
      const at = w.map((_, i) => cells[v ? (y + i) * cols + x : y * cols + x + i]);
      if (at.every((c, i) => !c.ch || c.ch === w[i])) { at.forEach((c, i) => { c.ch = w[i]; c.by.push(n); }); break; }
    }
  });
  const grid = $('.grid', tags); grid.style.setProperty('--c', cols);
  const els = cells.map(c => { const e = document.createElement('span'); e.textContent = c.ch || pool[Math.floor(r() * pool.length)] || '·'; grid.append(e); return e; });
  const lit = n => els.forEach((e, i) => e.classList.toggle('on', n >= 0 && cells[i].by.includes(n)));
  links.forEach((a, n) => { a.onmouseenter = a.onfocus = () => lit(n); a.onmouseleave = a.onblur = () => lit(-1); });
  els.forEach((e, i) => { const n = cells[i].by[0]; if (n === undefined) return; e.onmouseenter = () => lit(n); e.onmouseleave = () => lit(-1); e.onclick = () => links[n].click(); });
}
})();

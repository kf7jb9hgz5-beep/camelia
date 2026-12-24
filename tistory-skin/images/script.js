(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 장식 도안 ─────────────────────────────
   곡률이 서서히 조여드는 선(클로소이드)을 그리고 좌우로 뒤집습니다.
   [x, y, 시작 각도, 길이, 처음 도는 각, 끝에서 감기는 각, 감김 속도, 굵기, 끝점 크기] */
const LINES = [
  [0, -24, -6, 900, -150, -1500, 2.6, 8.6, 12], [0, 24, 6, 980, 150, 1450, 2.6, 8.6, 12],
  [0, -190, -58, 760, -46, 1500, 3, 6.4, 10], [0, 200, 58, 820, 46, -1500, 3, 6.4, 10],
  [0, 0, -14, 820, -60, 860, 1.7, 6.4, 11],
  [0, -400, -88, 250, 120, 560, 1.6, 3.6, 7], [0, 420, 88, 250, -120, -560, 1.6, 3.6, 7],
];
function stroke([x, y, h, L, a, b, p, W, R], grow, wind, bold) {
  const n = 130, N = Math.max(2, Math.round(n * grow)), l = [], r = []; let t = h * Math.PI / 180;
  for (let i = 0; i <= N; i++) {
    const s = i / n, w = 1.1 * bold + W * bold * Math.sin(Math.PI * Math.min(1, s ** .8)) ** 1.6, nx = -Math.sin(t) * w, ny = Math.cos(t) * w;
    l.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`); r.push(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`);
    if (i < N) { t += (a + b * wind * s ** p) * Math.PI / 180 / n; x += Math.cos(t) * L / n; y += Math.sin(t) * L / n; }
  }
  return `<path d="M${l.join('L')}L${r.reverse().join('L')}Z"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(R * bold * Math.min(1, grow * 1.4)).toFixed(1)}"/>`;
}
function ornament(svg, { grow = 1, wind = 0, bold = 1 } = {}) {
  // wind: 포인터에 따라 위쪽 심장 모양만 감겼다 풀린다 (버튼이 놓인 끝점은 고정)
  const side = m => LINES.map((c, i) => stroke(c, Math.max(.001, Math.min(1, grow * 1.5 - i * .07)), i ? 1 : 1 + wind * m * .12, bold)).join('');
  svg.setAttribute('viewBox', '-620 -620 1240 1240');
  svg.innerHTML = `<g>${side(1)}</g><g transform="scale(-1 1)">${side(-1)}</g>`;
}
window.ornament = ornament;
$$('svg[data-ornament]').forEach(s => ornament(s, { bold: s.dataset.ornament === 'seal' ? 2.1 : 1 }));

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
  const art = $('.stage [data-ornament]'); let was = opened(), t0 = performance.now(), goal = 0, now = 0, raf = 0;
  const frame = t => {
    const p = Math.min(1, (t - t0) / 2200); now += (goal - now) * .08;
    ornament(art, { grow: 1 - (1 - p) ** 3, wind: now });
    raf = p < 1 || Math.abs(goal - now) > .004 ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (art && !still) raf ||= requestAnimationFrame(frame); };
  const gate = () => { root.classList.toggle('open', opened()); if (was !== opened()) { was = !was; t0 = performance.now(); } wake(); };
  gate(); addEventListener('hashchange', gate);
  addEventListener('pointermove', e => { if (!e.clientX && !e.clientY) return; goal = (e.clientX / innerWidth - .5) * 2; wake(); });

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

/* ── 카테고리: 자간을 끝까지 벌린 글자 ─────────── */
$$('.letters .link_tit, .letters .link_item, .letters .link_sub_item').forEach(a => {
  const n = [...a.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()); if (!n) return;
  const word = n.textContent.trim(), row = document.createElement('span'); row.className = 'word'; row.setAttribute('aria-hidden', 'true');
  row.append(...[...word].map(c => Object.assign(document.createElement('i'), { textContent: c === ' ' ? '\u00a0' : c })));
  a.setAttribute('aria-label', word); n.replaceWith(row);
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

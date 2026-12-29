// 대화 → 게시물에 넣을 HTML. 스타일은 모두 각 태그의 style에 직접 쓴다(<style>, 스크립트, 글꼴 파일이 필요 없게).
// 필기체와 선 장식은 SVG 배경으로 넣는다.
const LogDesign = (() => {
  const INK = '#0b0b0c', PAPER = '#fff', DOT = '#cbccd1';
  const SANS = "'Inter Tight','Pretendard Variable',Pretendard,'Apple SD Gothic Neo',sans-serif", MONO = "'Cutive Mono','Courier New',monospace";
  const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let font = null;

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const text = s => esc(s).replace(/\n/g, '<br>');
  const uri = svg => `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',').replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}')`;
  const svg = (w, h, inner, attr = '') => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' ${attr}>${inner}</svg>`;
  const el = (style, inner = '', tag = 'div', attr = '') => `<${tag}${attr ? ' ' + attr : ''} style="${style}">${inner}</${tag}>`;
  const blank = '&nbsp;';
  const pic = (w, h, image, more = '') => `display:block;flex:none;width:${w}px;height:${h}px;font-size:0;line-height:0;background:${image} center/contain no-repeat;${more}`;
  const small = `font:400 10px/1.3 ${MONO};letter-spacing:0;white-space:nowrap;color:#8b8d94;`;
  const dots = (g, r, c = '#d5d6db') => `radial-gradient(circle,${c} ${r}px,transparent ${r + .35}px) 0 0/${g}px ${g}px,radial-gradient(circle,${c} ${r}px,transparent ${r + .35}px) ${g / 2}px ${g / 2}px/${g}px ${g}px`;

  // ── 필기체: 글자를 윤곽선으로 바꾼다. 한글처럼 필기체에 없는 글자가 있으면 보통 글자로 쓴다
  const cache = {};
  const canScript = s => !!s && /^[\u0020-\u007e\u00c0-\u017f]+$/.test(s) && !/[A-Z]{2}|^[^A-Za-z]+$/.test(s); // DUX-4처럼 대문자가 이어지면 필기체가 엉켜서 보통 글자로
  function script(s, size, color = INK) {
    if (!canScript(s)) return el(`font:500 ${Math.round(size * .42)}px/1.5 ${SANS};letter-spacing:-.03em;color:${color};padding:${Math.round(size * .3)}px 0;`, esc(s) || blank);
    if (!font) return el(`font:400 ${size}px/1.4 Ballet,cursive;letter-spacing:0;color:${color};`, esc(s));
    const key = s + '|' + color;
    const g = cache[key] || (cache[key] = (() => {
      const U = 300, p = font.getPath(s, 0, 0, U, { kerning: true }), b = p.getBoundingBox();
      const top = Math.min(b.y1 - 4, -U * .9), x0 = Math.floor(b.x1 - 4), w = Math.ceil(b.x2 - x0 + 4), h = Math.ceil(Math.max(b.y2 + 4, U * .42) - top);
      let d = '', cx = 0, cy = 0; const n = (x, y) => { const X = Math.round(x - x0), Y = Math.round(y - top), t = [X - cx, Y - cy]; return [t, X, Y]; };
      const put = (c, ...a) => { d += c + a.flat().join(' ').replace(/ -/g, '-'); };
      p.commands.forEach(c => {
        if (c.type === 'Z') return void (d += 'z');
        const [e, X, Y] = n(c.x, c.y);
        if (c.type === 'M') { d += `M${X} ${Y}`; } else if (c.type === 'L') { if (e[0] || e[1]) put('l', e); }
        else if (c.type === 'Q') put('q', n(c.x1, c.y1)[0], e); else put('c', n(c.x1, c.y1)[0], n(c.x2, c.y2)[0], e);
        cx = X; cy = Y;
      });
      return { w: w / U, h: h / U, r: `${w}/${h}`, bg: uri(svg(w, h, `<path fill='${color}' d='${d}'/>`)) };
    })());
    return el(`display:inline-block;vertical-align:top;width:${Math.round(g.w * size)}px;max-width:100%;aspect-ratio:${g.r};font-size:0;line-height:0;background:${g.bg} center/contain no-repeat;`, blank, 'span', `role="img" aria-label="${esc(s)}"`);
  }

  // ── 인물 사진: 없으면 이름 첫 글자
  function oval(p, w, h, gap = 3, extra = '') {
    const inner = p.photo ? el(`display:block;width:100%;height:100%;border-radius:50%;font-size:0;background:url('${esc(p.photo)}') center/cover no-repeat;${p.gray ? 'filter:grayscale(1);' : ''}`, blank, 'span')
      : el(`display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:50%;background:${dots(4, .9, DOT)};`, el(`font:500 ${Math.max(10, Math.round(w * .3))}px/1 ${SANS};color:${INK};background:#fff;border-radius:50%;padding:.35em .45em;`, esc([...(p.show || '?')][0]), 'span'), 'span');
    return el(`display:block;flex:none;box-sizing:border-box;width:${w}px;height:${h}px;padding:${gap}px;border:1px solid ${INK};border-radius:50%;background:#fff;${extra}`, inner, 'span');
  }

  // ── 공통: 같은 사람이 이어서 한 말을 묶고, 시각은 마지막 말에만 보인다
  function groups(items, o) {
    const out = [];
    items.forEach((it, i) => {
      if (it.type === 'day') return out.push({ day: it, next: items.slice(i + 1).find(x => x.type === 'msg')?.time || '' });
      const g = out[out.length - 1], n = items[i + 1];
      const m = { ...it, stamp: o.time && it.time && !(n && n.type === 'msg' && n.who === it.who && n.time === it.time) ? it.time : '' };
      if (g && g.p && g.p.key === it.who) g.list.push(m); else out.push({ p: o.people[it.who], list: [m] });
    });
    return out;
  }
  const weekday = d => d && (d[0] ? WEEK[new Date(d[0], d[1] - 1, d[2]).getDay()] : d[3] != null ? WEEK[d[3]] : '');
  const dateNum = d => d && [d[0] || '', d[1], d[2]].filter(Boolean).join('. ');
  const label = (g, o) => { const w = weekday(g.day.date); return w ? w + (o.time && g.next ? ' ' + g.next : '') : g.day.date ? dateNum(g.day.date) : g.day.text; };
  const number = g => g.day.date ? dateNum(g.day.date) : g.day.text;
  const line = (s, pad) => el(`font:400 11px/1.5 ${MONO};letter-spacing:0;text-align:center;color:${INK};padding:${pad};`, esc(s) || blank);
  const photo = (m, style) => m.src ? `<img src="${esc(m.src)}" alt="" style="display:block;width:100%;height:auto;margin:0;${m.gray ? 'filter:grayscale(1);' : ''}${style}">`
    : el(`display:flex;align-items:center;justify-content:center;aspect-ratio:4/5;box-sizing:border-box;background:${dots(5, 1.2, DOT)};${style}`, el(`font:400 11px/1 ${MONO};background:#fff;padding:6px 9px;border-radius:12px;`, 'photo', 'span'));
  // 셋 이상이 말할 때만 왼쪽 사람 위에 이름을 단다
  const tag = (g, o, style = '') => o.crowd && !g.p.me ? el(`font:500 12px/1.4 ${SANS};padding:0 0 5px;${style}`, esc(g.p.show)) : '';
  const wrap = inner => `<div data-log="1" style="max-width:484px;margin:0 auto;padding:0 0 40px;box-sizing:border-box;font:400 15px/1.5 ${SANS};letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere;text-align:left;color:${INK};">${inner}</div>`;
  const icon = (w, inner, sw = 1.3) => el(pic(w, w, uri(svg(20, 20, inner, `fill='none' stroke='${INK}' stroke-width='${sw}'`))), blank, 'span');

  // 말풍선마다 정하는 것: cap 아래 작은 글씨, dash 점선, cut 줄 긋기. 미리보기에서는 눌러서 고칠 수 있게 번호를 단다
  const EDGE = m => `1px ${m.dash ? 'dashed' : 'solid'} ${INK}`;
  const fade = m => m.cut ? 'text-decoration:line-through;text-decoration-thickness:1px;color:#a3a5ad;' : '';
  const after = (m, me, pad = 0) => m.cap ? el(`max-width:290px;box-sizing:border-box;padding:4px ${pad}px 0;margin-${me ? 'left' : 'right'}:auto;font-size:11.5px;line-height:1.5;color:#9a9ca3;text-wrap:balance;text-align:${me ? 'right' : 'left'};`, text(m.cap)) : '';
  const at = m => m.i === undefined ? '' : `data-i="${m.i}" role="button" tabindex="0"`;

  const D = {};

  // ── 고리 말풍선 (시안 3)
  D.ring = (G, o) => {
    const halo = [[1, 88, 100], [1.6, 62, 78], [2.15, 30, 48]].map(([r, a, b]) => [`radial-gradient(closest-side,transparent ${a}%,#fff ${b}%)`, ['50% 50%', 'calc(50% + 2.5px) calc(50% + 2.5px)'].map(p => `radial-gradient(circle,${DOT} ${r}px,transparent ${r + .4}px) ${p}/5px 5px`).join()].join()).join();
    return G.map((g, gi) => {
      if (g.day) { const w = weekday(g.day.date) || g.day.text; return el(`text-align:center;padding:${gi ? 30 : 0}px 0 22px;`, canScript(w) ? script(w, 54) : line(w, '14px 0 6px')); }
      return el('margin:0 0 14px;', tag(g, o, 'padding-left:14px;') + g.list.map((m, i) => {
        const time = m.stamp ? el(small + 'flex:none;', m.stamp, 'span') : '';
        const ring = m.dash ? `border:${EDGE(m)};background:#fff;` : `border:1px solid ${INK};box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 5px ${INK};background:#fff;`;
        const round = o.round ? 'border-radius:50%;' : '';
        const b = m.photo ? el(`flex:none;box-sizing:border-box;width:176px;max-width:66%;border:1px solid ${INK};padding:8px;background:#fff;${round}`, photo(m, round), 'div', at(m))
          : el(`box-sizing:border-box;min-width:96px;max-width:68%;padding:${g.p.me && !m.dash ? '32px 42px' : '26px 38px'};text-align:center;border-radius:50%;font-weight:500;line-height:1.4;${fade(m)}${g.p.me && !m.dash ? `background:${halo},#fff;` : ring}`, text(m.text), 'div', at(m));
        return el(`display:flex;align-items:center;gap:8px;${g.p.me ? 'flex-direction:row-reverse;' : ''}${i ? 'margin-top:' + (g.list[i - 1].cap ? 12 : m.photo || g.list[i - 1].photo ? 6 : -7) + 'px;' : ''}`, b + time) + after(m, g.p.me, 14);
      }).join(''));
    }).join('');
  };

  // ── 큰 글자 (시안 4)
  D.type = (G, o) => {
    const L = o.list.filter(p => !p.me), R = o.list.filter(p => p.me);
    const head = el('display:flex;justify-content:space-between;gap:20px;padding:0 4px 10px;', el('', L.map(p => script(p.show, 38)).join(' ')) + el('text-align:right;', R.map(p => script(p.show, 38)).join(' ')));
    return head + G.map(g => {
      if (g.day) return line(number(g), '12px 0 24px');
      const t = m => m.stamp ? el(`font:400 9.5px/0 ${MONO};letter-spacing:0;margin-left:5px;color:${INK};vertical-align:1.35em;white-space:nowrap;`, m.stamp, 'span') : '';
      return el('margin:0 0 26px;', tag(g, o) + g.list.map((m, i) => m.photo
        ? el(`width:210px;max-width:70%;margin:${i ? 10 : 0}px 0 0 ${g.p.me ? 'auto' : '0'};`, photo(m, '') + (m.stamp ? el(small + `color:${INK};padding-top:5px;text-align:${g.p.me ? 'right' : 'left'};`, m.stamp) : ''), 'div', at(m)) + after(m, g.p.me)
        : el(`max-width:88%;margin:${i ? 5 : 0}px 0 0 ${g.p.me ? 'auto' : '0'};font-weight:500;font-size:clamp(23px,6.2vw,27px);line-height:1.18;letter-spacing:-.045em;text-wrap:balance;${g.p.me ? 'text-align:right;color:#a3a5ad;' : ''}`, (m.dash || m.cut ? el(`${m.dash ? `border-bottom:${EDGE(m)};` : ''}${fade(m)}`, text(m.text), 'span') : text(m.text)) + t(m), 'div', at(m)) + after(m, g.p.me) + (m.cap && g.list[i + 1] ? el('height:10px;font-size:0;', blank) : '')).join(''));
    }).join('');
  };

  // ── 넝쿨 꼬리 (시안 14)
  D.vine = (G, o) => {
    const other = o.list.filter(p => !p.me), curl = me => uri(svg(36, 27, `<g transform='${me ? 'translate(35 1) scale(-1 1)' : 'translate(1 1)'}'><path fill='none' stroke='${INK}' stroke-width='1.150' d='M33 0C31 12 24 20 14 20 7 20 3 16 3 11.500 3 7.500 6 5 9 5c2.800 0 4.700 2 4.700 4.300'/><circle fill='${INK}' cx='13' cy='10.500' r='1.900'/></g>`));
    const C = [curl(false), curl(true)];
    const head = el(`display:flex;justify-content:center;align-items:center;gap:22px;padding:0 0 16px;border-bottom:1px solid ${INK};`, other.slice(0, 4).map(p => oval(p, 40, 56, 4)).join('') + (other.length < 3 ? other.map(p => script(p.show, 36)).join('') : ''));
    const lastMe = [...G].reverse().find(g => g.p)?.p.me;
    return el('max-width:400px;margin:0 auto;', head + el('padding:22px 0 12px;', G.map(g => {
      if (g.day) return line(label(g, o), '4px 0 18px');
      const me = g.p.me, L = g.list, n = L.length;
      return el(`position:relative;margin:0 0 ${L[n - 1].cap ? 26 : 38}px;`, tag(g, o, 'padding-left:14px;') + L.map((m, i) => {
        const time = m.stamp ? el(small + 'flex:none;padding-bottom:4px;', m.stamp, 'span') : '';
        const b = m.photo ? el('flex:none;width:160px;max-width:66%;', photo(m, 'border-radius:19px;'), 'div', at(m))
          : el(`box-sizing:border-box;max-width:76%;padding:6px 14px;border:${EDGE(m)};${fade(m)}border-radius:19px;font-size:14px;line-height:1.5;background:${me && !m.dash ? dots(5, 1.25) + ',' : ''}#fff;${me ? 'font-weight:500;' : ''}`, text(m.text), 'div', at(m));
        return el(`display:flex;align-items:flex-end;gap:7px;margin:${i ? (L[i - 1].cap ? 12 : 5) : 0}px 0 0;${me ? 'flex-direction:row-reverse;' : ''}`, b + time) + after(m, me, 14);
      }).join('') + (L[n - 1].photo || L[n - 1].cap || L[n - 1].dash ? '' : el(pic(32, 24, C[+me], `position:absolute;top:calc(100% - 2px);${me ? 'right' : 'left'}:2px;`), blank, 'span')));
    }).join('') + (lastMe ? el(small + `text-align:right;margin-top:${G.length && G[G.length - 1].p?.me && G[G.length - 1].list.slice(-1)[0].cap ? -20 : -22}px;padding:0 44px 6px 0;`, 'Read') : ''))
      + el(`display:flex;align-items:center;gap:10px;padding:7px 10px 7px 16px;border:1px solid ${INK};border-radius:26px;`, icon(18, `<path d='M10 3v14M3 10h14'/>`) + el('flex:1;font-size:13.5px;line-height:1.45;color:#a3a5ad;', 'Message', 'span') + icon(27, `<circle cx='10' cy='10' r='9.300'/><path d='M10 14V6.500M6.800 9.500L10 6.300l3.200 3.200'/>`, .8)));
  };

  // ── 만화 말풍선 (시안 16)
  D.comic = (G, o) => {
    const tail = me => uri(svg(38, 34, `${me ? `<defs><pattern id='d' width='6' height='6' patternUnits='userSpaceOnUse'><path d='M0 0h6v6H0z' fill='#fff'/><g fill='#d5d6db'><circle cx='1.500' cy='1.500' r='1.650'/><circle cx='4.500' cy='4.500' r='1.650'/></g></pattern></defs>` : ''}<path fill='${me ? 'url(#d)' : '#fff'}' stroke='${INK}' stroke-width='1.100' d='${me ? 'M31 1C28 14 30 24 37 33 22 30 11 19 7 1' : 'M7 1C10 14 8 24 1 33 16 30 27 19 31 1'}'/>`));
    const T = [tail(false), tail(true)];
    return G.map(g => {
      if (g.day) return line(label(g, o), '8px 0 20px');
      const me = g.p.me, n = g.list.length;
      return el('margin:0 0 8px;', tag(g, o, 'padding-left:14px;') + g.list.map((m, i) => {
        const round = o.round ? 'border-radius:50%;' : '';
        const end = i === n - 1 || m.cap, side = `margin:0 0 ${m.cap ? 0 : end ? 34 : -11}px ${me ? 'auto' : '0'};`;
        if (m.photo) return el(`position:relative;z-index:1;box-sizing:border-box;width:200px;max-width:66%;padding:7px;border:1px solid ${INK};background:#fff;${round}margin:${i ? 6 : 0}px 0 ${i === n - 1 ? 26 : 6}px ${me ? 'auto' : '0'};`, photo(m, round), 'div', at(m)) + (m.cap ? el('margin-top:-22px;padding-bottom:16px;', after(m, me, 20)) : '');
        return el(`position:relative;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:fit-content;min-width:108px;min-height:94px;max-width:min(86%,320px);padding:24px 38px;text-align:center;font-weight:500;font-size:21px;line-height:1.24;letter-spacing:-.04em;border:${EDGE(m)};${fade(m)}border-radius:50%;background:${me && !m.dash ? dots(6, 1.5) + ',' : ''}#fff;text-wrap:balance;${side}`,
          el('display:block;', text(m.text), 'span') + (end && !m.cap && !m.dash ? el(pic(34, 30, T[+me], `position:absolute;top:calc(100% - 8px);${me ? 'right' : 'left'}:24%;`), blank, 'span') : ''), 'div', at(m)) + (m.cap ? after(m, me, 20) + el('height:18px;font-size:0;', blank) : '');
      }).join(''));
    }).join('');
  };

  // ── 옛날 메신저 창 (시안 17)
  D.window = (G, o) => {
    const other = o.list.filter(p => !p.me), mine = o.list.filter(p => p.me), B = `1px solid ${INK}`;
    const btn = f => el(`display:block;box-sizing:border-box;width:11px;height:11px;border:${B};border-radius:50%;font-size:0;${f ? `background:${INK};box-shadow:inset 0 0 0 1.5px #fff;` : ''}`, blank, 'span');
    const face = p => el('padding:4px 0;', el('width:82px;margin:0 auto;', oval(p, 72, 102, 5, `margin:5px;box-shadow:0 0 0 4px #fff,0 0 0 5px ${INK};`)) + el('padding:7px 5px 0;', script(p.show, 28)));
    const last = o.time ? [...G].reverse().find(g => g.p)?.list.slice(-1)[0].time : '';
    const col = 'flex:none;box-sizing:border-box;width:102px;';
    const sheet = G.map((g, i) => g.day ? el(`font:400 10.5px/1.5 ${MONO};letter-spacing:0;padding:${i ? 12 : 2}px 0 14px;${i ? `border-top:1px dotted ${INK};` : ''}`, esc(number(g)) || blank)
      : el('margin:0 0 14px;', el(small + 'font-size:10.5px;white-space:normal;', esc(g.p.show) + ' says' + (o.time && g.list[0].time ? ', ' + g.list[0].time : '')) + g.list.map(m => el(`padding-left:14px;font-size:14px;line-height:1.6;${g.p.me ? 'font-weight:600;' : ''}${fade(m)}`, m.photo ? el('width:150px;max-width:100%;margin:6px 0;', photo(m, '')) : m.dash ? el(`border-bottom:${EDGE(m)};`, text(m.text), 'span') : text(m.text), 'div', at(m)) + (m.cap ? el('padding:0 0 6px;margin-top:-3px;', after(m, false, 14)) : '')).join(''))).join('');
    return el(`border:${B};background:#fff;`,
      el(`display:flex;align-items:center;gap:7px;padding:8px 11px;border-bottom:${B};font-size:12.5px;font-weight:500;`, el('flex:1;', esc(other.map(p => p.show).join(', ')) + ', Conversation', 'span') + btn() + btn() + btn(1))
      + el(`display:flex;gap:18px;padding:5px 11px;border-bottom:${B};font-size:11.5px;`, ['File', 'Edit', 'Actions', 'Help'].map(x => `<span>${x}</span>`).join(''))
      + el('display:flex;', el(`flex:1;min-width:0;padding:14px 14px 22px;border-right:${B};`, sheet) + el(col + 'display:flex;flex-direction:column;justify-content:space-between;padding:14px 0 10px;text-align:center;', el('', other.map(face).join('')) + el('', mine.map(face).join(''))))
      + el(`display:flex;border-top:${B};min-height:58px;`, el(`flex:1;min-width:0;border-right:${B};padding:12px 14px;font-size:14px;line-height:1.5;`, el(`display:block;width:1px;height:17px;margin-top:2px;background:${INK};font-size:0;`, blank, 'span')) + el(col + 'display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:500;', 'Send'))
      + (last ? el(`border-top:${B};padding:6px 11px;font:400 10.5px/1.3 ${MONO};letter-spacing:0;`, 'Last message received at ' + last) : ''));
  };

  // ── 음성 메시지 (시안 21)
  D.voice = (G, o) => {
    const play = uri(svg(34, 34, `<circle cx='17' cy='17' r='16.400'/><circle cx='17' cy='17' r='12.500'/><path fill='${INK}' stroke='none' d='M14.200 11.800l8 5.200-8 5.200z'/>`, `fill='none' stroke='${INK}' stroke-width='1.100'`));
    const wave = (s, me) => {
      let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0;
      const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296), n = Math.min(40, 12 + [...s].length * 2), w = Math.round(n * 4.2 + 2);
      const d = Array.from({ length: n }, (_, i) => { const a = Math.max(1, Math.round((rnd() + rnd() * rnd() * 1.6) * 6.5 * (.35 + .65 * Math.sin((i + .5) / n * 3.14)))); return `M${(2 + i * 4.2).toFixed(1)} ${15 - a}v${2 * a}`; }).join('');
      return el(`display:block;flex:0 1 ${w}px;min-width:0;height:30px;font-size:0;background:${uri(svg(w, 30, `<path stroke='${me ? '#a6a8b0' : INK}' stroke-width='1.500' stroke-linecap='round' d='${d}'/>`))} ${me ? 'right' : 'left'} center/contain no-repeat;`, blank, 'span');
    };
    return G.map(g => {
      if (g.day) return line(label(g, o), '6px 0 18px');
      const me = g.p.me;
      return el('margin:0 0 26px;', el(`text-align:${me ? 'right' : 'left'};padding:0 12px 4px;`, script(g.p.show, 32)) + g.list.map((m, i) => {
        if (m.photo) return el(`width:170px;margin:${i ? 14 : 0}px ${me ? '45px 0 auto' : '0 0 45px'};`, photo(m, ''), 'div', at(m)) + after(m, me, 45);
        const len = Math.max(1, Math.round([...m.text].length / 3));
        return el(`margin:${i ? 14 : 0}px 0 0;`, el(`display:flex;align-items:center;gap:11px;${me ? 'flex-direction:row-reverse;' : ''}`, el(pic(34, 34, play) + (m.cut ? 'opacity:.4;' : ''), blank, 'span') + wave(m.text, me || m.cut) + el(small, `${Math.floor(len / 60)}:${String(len % 60).padStart(2, '0')}`, 'span'))
          + el(`max-width:80%;${me ? 'margin-left:auto;padding:3px 45px 0 0;text-align:right;' : 'padding:3px 0 0 45px;'}${fade(m)}`, m.dash ? el(`border-bottom:${EDGE(m)};`, text(m.text), 'span') : text(m.text)) + after(m, me, 45), 'div', at(m));
      }).join('') + (g.list[g.list.length - 1].stamp ? el(small + `padding:3px 45px 0;text-align:${me ? 'right' : 'left'};`, g.list[g.list.length - 1].stamp) : ''));
    }).join('');
  };

  return {
    setFont: f => { font = f; for (const k in cache) delete cache[k]; },
    // people: { 이름: { key, show, me, photo } }, items: parseLog 결과에 사진 src를 채운 것
    render(kind, items, opt) {
      const list = Object.values(opt.people).filter(p => items.some(i => i.who === p.key)).map(p => ({ ...p, gray: opt.gray }));
      const people = Object.fromEntries(list.map(p => [p.key, p]));
      const o = { ...opt, people, list, crowd: list.filter(p => !p.me).length > 1 };
      return wrap(D[kind](groups(items.map((x, i) => ({ ...x, gray: opt.gray, i: opt.edit ? i : undefined })), o), o));
    }
  };
})();

// 화면: 로그 읽기, 인물·사진, 미리보기, 코드 복사. 모든 일은 브라우저 안에서만 한다.
{
  const $ = s => document.querySelector(s), KEY = 'log-maker';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KINDS = [
    ['ring', '고리', '<ellipse cx="17" cy="17" rx="15" ry="9"/><ellipse cx="17" cy="17" rx="12" ry="6.500"/>'],
    ['type', '큰 글자', '<path d="M3 10h21M3 16h14" stroke-width="3"/><path d="M12 25h19" stroke="#a3a5ad" stroke-width="3"/>'],
    ['vine', '넝쿨', '<rect x="3" y="7" width="28" height="12" rx="6"/><path d="M14 19c-.6 4-3 6-5.500 6C6 25 5 23.500 5 22s1-2 2-2 1.500.7 1.500 1.400"/>'],
    ['comic', '만화', '<path d="M12 23.500C6 22 3 19 3 15.500 3 10.500 9 6.500 17 6.500s14 4 14 9-6 9-14 9c0 2-1.500 4-5 5 1-2 1.200-4 0-6z"/>'],
    ['window', '옛날 창', '<path d="M4 7h26v20H4zM4 12h26M22 12v15"/><circle cx="27" cy="9.500" r=".9"/><circle cx="24" cy="9.500" r=".9"/>'],
    ['voice', '음성', '<circle cx="8" cy="17" r="5.500"/><path d="M17 15v4M20 12v10M23 9v16M26 13v8M29 15.500v3"/>']];
  const SAMPLE = `[Mina | 23:41]
아직 안 자요?

[Karl | 23:42]
네

[Karl | 23:42]
잠이 안 와서요. 그쪽은요

[Mina | 23:44]
옥상이에요. 하늘 좀 봐요

[Mina | 23:44]
[사진]

[Karl | 23:51]
거기 춥지 않아요?

[Mina | 23:52 | 수정됨]
추워요. 그래서 전화 기다리는 중

[Karl | 00:03]
올라갈게요. 외투 두 벌 들고`;
  const OLD = /^# 2019\. 11\. 3\nMina 23:41: 아직 안 자요\?|^창문을 닫고도 한참을 서 있던 Mina가/; // 예전 예시
  const S = Object.assign({ raw: SAMPLE, kind: 'vine', people: {}, photos: {}, skip: [], names: [], edits: {}, time: true, gray: false, round: true, wide: 484 }, load());
  if (OLD.test(S.raw)) S.raw = SAMPLE;
  let items = [], shown = [], names = [], code = '', before = null, timer;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { try { localStorage.setItem(KEY, JSON.stringify({ ...S, photos: {} })); } catch {} } }

  // 사진은 줄여서 코드 안에 넣는다
  async function shrink(file, max, q) {
    const u = URL.createObjectURL(file), im = new Image();
    try {
      im.src = u; await im.decode();
      const k = Math.min(1, max / Math.min(im.naturalWidth, im.naturalHeight), max * 2.2 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q);
    } finally { URL.revokeObjectURL(u); }
  }
  const say = t => { $('#said').textContent = t; };
  const isUrl = u => /^https?:\/\/[^\s"'<>()]+$/.test(u);

  function read() {
    const found = parseLog(S.raw, { skip: S.skip, names: S.names }), seen = {}; items = [...found];
    $('#lost').textContent = found.dropped ? `이름이 없는 줄 ${found.dropped}개는 뺐어요.` : '';
    // 말풍선마다 고친 것은 내용으로 찾아 둔다. 로그를 조금 바꿔도 그대로 남게
    items.forEach(m => { if (m.type !== 'msg') return; const k = m.who + '|' + m.text; seen[k] = (seen[k] || 0) + 1; m.key = k + '|' + seen[k]; });
    names = [...new Set(items.filter(i => i.who).map(i => i.who))];
    names.forEach(n => { S.people[n] = S.people[n] || { show: n, photo: '', me: null }; });
    // 오른쪽(내 쪽)이 아무도 없으면 두 번째 사람을 오른쪽에 둔다
    if (names.length && !names.some(n => S.people[n].me)) { const free = names.filter(n => S.people[n].me === null); const pick = S.raw === SAMPLE ? 'Mina' : names.length > 1 && free.includes(names[1]) ? names[1] : names.length > 1 ? free[0] : null; if (pick) S.people[pick].me = true; }
    names.forEach(n => { S.people[n].me = !!S.people[n].me; });
  }

  function people() {
    $('#people').innerHTML = names.map((n, i) => { const p = S.people[n]; return `<div class="pp" data-i="${i}">
      <label class="face"><input type="file" accept="image/*" id="face-${i}" aria-label="${esc(n)} 사진"><i class="${p.photo ? 'on' : ''}">+</i></label>
      <div class="d"><input type="text" id="show-${i}" value="${esc(p.show)}" aria-label="${esc(n)} 보일 이름"><div class="st"><small>${p.show === n ? '' : esc(n)}</small>${p.photo ? '<button type="button" data-do="noface">사진 빼기</button>' : ''}${names.length > 1 ? '<button type="button" data-do="skip">이름 아님</button>' : ''}</div></div>
      <div class="side" role="group" aria-label="${esc(n)} 위치"><button type="button" data-do="left" aria-pressed="${!p.me}">왼쪽</button><button type="button" data-do="right" aria-pressed="${p.me}">오른쪽</button></div></div>`; }).join('');
    names.forEach((n, i) => { const p = S.people[n]; if (p.photo) $(`.pp[data-i="${i}"] i`).style.backgroundImage = `url("${p.photo}")`; });
  }
  const slots = () => items.filter(i => i.photo);
  function photos() {
    const L = slots(); $('#photoSec').hidden = !L.length;
    $('#photos').innerHTML = L.map((m, i) => `<div class="ph" data-i="${i}"><div class="t">${S.photos[i] || m.url ? '' : i + 1}</div><div class="d"><input type="url" id="url-${i}" placeholder="이미지 주소" value="${esc(/^http/.test(S.photos[i] || '') ? S.photos[i] : m.url)}" aria-label="사진 ${i + 1} 주소"><div class="a"><label>파일 고르기<input type="file" accept="image/*" id="file-${i}"></label>${S.photos[i] ? '<button type="button" data-do="nophoto">빼기</button>' : ''}</div></div></div>`).join('');
    L.forEach((m, i) => { const u = S.photos[i] || m.url; if (u) $(`.ph[data-i="${i}"] .t`).style.backgroundImage = `url("${u}")`; });
  }
  function kinds() {
    $('#kinds').innerHTML = KINDS.map(([k, n, g]) => `<button type="button" role="radio" data-k="${k}" aria-checked="${k === S.kind}"><i><svg viewBox="0 0 34 34" aria-hidden="true">${g}</svg></i>${n}</button>`).join('');
    $('#roundWrap').hidden = !['ring', 'comic'].includes(S.kind);
  }

  const paper = $('#paper').attachShadow({ mode: 'open' }); // 이 화면의 CSS가 섞이지 않게 따로 그린다
  function draw() {
    const any = names.length > 0; let n = 0;
    shown = items.map(m => { const e = S.edits[m.key] || {}, src = m.photo ? S.photos[n++] || m.url : ''; return { ...m, ...e, src }; }).filter(m => !m.off);
    const P = Object.fromEntries(names.map(k => [k, { ...S.people[k], key: k, show: S.people[k].show.trim() || k }])), opt = { people: P, time: S.time, gray: S.gray, round: S.round };
    code = any ? LogDesign.render(S.kind, shown, opt) : '';
    paper.innerHTML = any ? '<style>[data-i]{cursor:pointer;-webkit-tap-highlight-color:transparent}[data-i]:focus-visible{outline:1px solid #0b0b0c;outline-offset:3px}[data-i].now{outline:1px dashed #0b0b0c;outline-offset:5px}@media(hover:hover){[data-i]:hover{opacity:.62}}</style>' + LogDesign.render(S.kind, shown, { ...opt, edit: true }) : '';
$('#out').value = code; $('#copy').disabled = !any; $('#empty').hidden = any; $('#stage').hidden = !any;
    const kb = code.length / 1024; $('#size').textContent = any ? `말풍선 ${shown.filter(i => i.type === 'msg').length}개, ${kb < 1000 ? Math.ceil(kb) + 'KB' : (kb / 1024).toFixed(1) + 'MB'}` : '';
    $('#paper').style.maxWidth = S.wide + 'px';
    save();
  }
  const all = () => { if ($('#bubble').open) $('#bubble').close(); read(); people(); photos(); draw(); };

  $('#raw').addEventListener('input', e => { S.raw = e.target.value; say(''); clearTimeout(timer); timer = setTimeout(all, 180); });
  const setRaw = (v, keep) => { if (keep) before = { raw: S.raw, photos: S.photos }; S.raw = v; $('#raw').value = v; $('#undo').hidden = !before; say(''); all(); };
  $('#clear').onclick = () => { if (S.raw) { const old = S.photos; setRaw('', true); before.photos = old; S.photos = {}; all(); } };
  $('#sample').onclick = () => { setRaw(SAMPLE, true); };
  $('#undo').onclick = () => { const b = before; before = null; S.photos = b.photos; setRaw(b.raw); };

  $('#people').addEventListener('input', e => { if (e.target.type !== 'text') return; S.people[names[e.target.closest('.pp').dataset.i]].show = e.target.value; draw(); });
  $('#people').addEventListener('change', async e => { if (e.target.type !== 'file' || !e.target.files[0]) return; const n = names[e.target.closest('.pp').dataset.i];
    try { S.people[n].photo = await shrink(e.target.files[0], 220, .84); say(''); } catch { say('이 사진은 열 수 없어요. JPG나 PNG로 해보세요.'); } people(); draw(); });
  $('#people').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const n = names[b.closest('.pp').dataset.i], p = S.people[n], d = b.dataset.do;
    if (d === 'left' || d === 'right') { p.me = d === 'right'; if (names.length === 2) S.people[names.find(x => x !== n)].me = !p.me; }
    if (d === 'noface') p.photo = '';
    if (d === 'skip') { S.names = S.names.filter(x => x !== n); S.skip.push(n); return all(); }
    people(); draw(); });
  $('#photos').addEventListener('change', async e => { const i = e.target.closest('.ph').dataset.i;
    if (e.target.type === 'file') { if (!e.target.files[0]) return; try { S.photos[i] = await shrink(e.target.files[0], 640, .8); say(''); } catch { say('이 사진은 열 수 없어요. JPG나 PNG로 해보세요.'); } }
    else { const u = e.target.value.trim(); if (u && !isUrl(u)) return say('이미지 주소는 https://로 시작해야 해요.'); if (u) S.photos[i] = u; else delete S.photos[i]; say(''); }
    photos(); draw(); });
  $('#photos').addEventListener('click', e => { if (e.target.dataset.do !== 'nophoto') return; delete S.photos[e.target.closest('.ph').dataset.i]; photos(); draw(); });

  $('#kinds').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; S.kind = b.dataset.k; kinds(); $(`[data-k="${S.kind}"]`).focus({ preventScroll: true }); say(''); if ($('#bubble').open) $('#bubble').close(); draw(); });
  [['#optTime', 'time'], ['#optGray', 'gray'], ['#optRound', 'round']].forEach(([s, k]) => { $(s).checked = S[k]; $(s).onchange = e => { S[k] = e.target.checked; draw(); }; });
  const wide = () => document.querySelectorAll('.wide button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === S.wide));
  document.querySelectorAll('.wide button').forEach(b => { b.onclick = () => { S.wide = +b.dataset.w; wide(); draw(); }; });

  $('#copy').onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch { const t = $('#out'), d = t.closest('details'), was = d.open; d.open = true; t.focus({ preventScroll: true }); t.select(); try { ok = document.execCommand('copy'); } catch {} if (ok) d.open = was; }
    say(ok ? '복사했어요. 티스토리 글쓰기의 HTML 블럭에 붙여넣으세요.' : '복사가 막혀 있어요. 아래 코드 보기에서 직접 복사해 주세요.');
  };

  // 이름 추가: 적어 둔 이름은 뒤에 띄어 쓰기만 있어도 알아본다
  $('#nameForm').onsubmit = e => { e.preventDefault(); const n = $('#newName').value.trim(); if (!n) return; S.skip = S.skip.filter(x => x !== n); if (!S.names.includes(n)) S.names.push(n); $('#newName').value = ''; all(); say(names.includes(n) ? '' : `로그에서 ${n} 뒤에 붙은 대사를 찾지 못했어요. 이름을 로그에 적힌 그대로 적었는지 봐주세요.`); };

  // 말풍선 하나 고치기
  let at = -1; const box = $('#bubble'), cur = () => shown[at], put = (k, v) => { const m = cur(); S.edits[m.key] = { ...S.edits[m.key], [k]: v }; draw(); now(); };
  const now = () => { paper.querySelectorAll('.now').forEach(e => e.classList.remove('now')); if (box.open) paper.querySelector(`[data-i="${at}"]`)?.classList.add('now'); };
  const msgs = () => shown.map((m, i) => m.type === 'msg' ? i : -1).filter(i => i >= 0);
  function edit(i) {
    at = i; const m = cur(), L = msgs(), k = L.indexOf(i);
    $('#bWho').textContent = S.people[m.who].show; $('#bText').value = m.photo ? '' : m.text; $('#bText').hidden = m.photo; $('#bCap').value = m.cap || ''; $('#bDash').checked = !!m.dash; $('#bCut').checked = !!m.cut;
    $('#bPrev').disabled = k <= 0; $('#bNext').disabled = k >= L.length - 1; if (!box.open) box.show(); now();
    const e = paper.querySelector(`[data-i="${i}"]`), q = e.getBoundingClientRect(), h = innerHeight - box.offsetHeight; if (q.bottom > h - 20 || q.top < 70) scrollBy({ top: (q.top + q.bottom) / 2 - h / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  const hit = e => e.composedPath().find(x => x.dataset?.i);
  paper.addEventListener('click', e => { const b = hit(e); if (b) edit(+b.dataset.i); });
  paper.addEventListener('keydown', e => { const b = hit(e); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); edit(+b.dataset.i); $('#bCap').focus(); } });
  $('#bText').oninput = e => { if (e.target.value.trim()) put('text', e.target.value.trim()); };
  $('#bCap').oninput = e => put('cap', e.target.value.trim());
  $('#bDash').onchange = e => put('dash', e.target.checked); $('#bCut').onchange = e => put('cut', e.target.checked);
  $('#bChips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = $('#bCap').value === b.textContent ? '' : b.textContent; $('#bCap').value = v; put('cap', v); };
  $('#bPrev').onclick = () => { const L = msgs(); edit(L[L.indexOf(at) - 1]); }; $('#bNext').onclick = () => { const L = msgs(); edit(L[L.indexOf(at) + 1]); };
  $('#bOff').onclick = () => { put('off', true); shut(); $('#back').hidden = false; };
  const shut = () => { box.close(); now(); }; $('#bDone').onclick = shut;
  addEventListener('keydown', e => { if (e.key === 'Escape' && box.open) shut(); });
  $('#back').onclick = () => { Object.values(S.edits).forEach(e => delete e.off); $('#back').hidden = true; draw(); };
  $('#back').hidden = !Object.values(S.edits).some(e => e.off);

  // 발췌: 시작과 끝을 눌러 그 사이만 남긴다
  let from = null, to = null;
  const pick = () => { document.querySelectorAll('#pickList button').forEach((b, i) => { const a = Math.min(from ?? -1, to ?? from ?? -1), z = Math.max(from ?? -1, to ?? from ?? -1), on = from !== null && i >= a && i <= z; b.className = `${items[i].type === 'day' ? 'd' : ''}${on ? ' in' : ''}${on && (i === a || i === z) ? ' end' : ''}`; });
    $('#pickTitle').textContent = from === null ? '시작할 말을 누르세요' : to === null ? '끝낼 말을 누르세요' : `${Math.abs(to - from) + 1}줄을 골랐어요`; $('#pickOk').disabled = from === null; };
  $('#pick').onclick = () => { if (!items.length) return say('먼저 로그를 붙여넣으세요.'); from = to = null;
    $('#pickList').innerHTML = items.map(m => m.type === 'day' ? `<button type="button">${esc(m.text || (m.date || []).filter(Boolean).join('. ') || '구분')}</button>`  : `<button type="button"><b>${esc(S.people[m.who].show)}</b><span>${esc(m.text)}</span></button>`).join(''); pick(); $('#picker').showModal(); $('#pickList').scrollTop = 0; };
  $('#pickList').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = [...b.parentNode.children].indexOf(b); if (from === null || to !== null) { from = i; to = null; } else to = i; pick(); };
  $('#pickNo').onclick = () => $('#picker').close();
  $('#pickOk').onclick = () => {
    const a = Math.min(from, to ?? from), z = Math.max(from, to ?? from), L = S.raw.split(/\r?\n/), cut = items.slice(a, z + 1), out = L.slice(cut[0].line, cut[cut.length - 1].end + 1);
    // 앞에서 정해진 날짜와 이름이 잘려 나가면 다시 적어 준다
    const f = cut[0]; if (f.type === 'msg') { const again = parseLog(out.join('\n'), { skip: S.skip, names: S.names }).find(x => x.type === 'msg'); if (!again || again.who !== f.who || again.text !== f.text || again.time !== f.time) out.splice(0, f.end - f.line + 1, `[${f.who}${f.time ? ' | ' + f.time : ''}${f.time && f.cap ? ' | ' + f.cap : ''}]`, f.text);
      const d = items.slice(0, a).reverse().find(x => x.type === 'day' && x.date); if (d && !(cut.some(x => x.type === 'day') && !d.text && d.line === f.line)) out.unshift('# ' + (d.text || (d.date || []).filter(Boolean).join('. '))); }
    const skip = items.slice(0, a).filter(x => x.photo).length, old = S.photos, keep = {}; cut.filter(x => x.photo).forEach((x, i) => { if (old[skip + i]) keep[i] = old[skip + i]; });
    $('#picker').close(); before = { raw: S.raw, photos: old }; S.photos = keep; setRaw(out.join('\n'));
  };

  $('#raw').value = S.raw; kinds(); wide(); all();
  fetch('vendor/Ballet-Regular.ttf').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { LogDesign.setFont(opentype.parse(b)); draw(); }).catch(() => say('필기체를 불러오지 못했어요. 새로고침해 주세요.'));
}

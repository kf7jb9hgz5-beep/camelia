// AI 채팅 답변(RP 로그)에서 메신저 부분만 읽는다. 지문은 type:'prose'로 따로 둔다.
//   [이름 | 23:24] 다음 줄에 내용          이름: 내용 / 이름 23:41: 내용
//   [통화 기록] - [05:10] 이름 (수신) - 통화 시간: …   └ 설명
//   [미전송 메시지] - 수신인: 이름   - [06:22 입력] 내용
//   # 글자 또는 날짜만 있는 줄 → 구분, [사진] → 사진 자리
// 카카오톡 내보내기와 디스코드 복사도 읽는다.
// 결과 type: day(구분) msg(말, draft면 보내지 않은 말) call(통화) to(받는 사람) prose(지문)
const OWNER = '휴대폰 주인'; // 누가 썼는지 적혀 있지 않은 미전송 메시지의 임시 이름
const parseLog = (() => {
  const T = '(?:(오전|오후|AM|PM)\\s*)?(\\d{1,2}):(\\d{2})(?::\\d{2})?\\s*(AM|PM)?';
  const D = '(\\d{4})\\s*[년.\\-/]\\s*(\\d{1,2})\\s*[월.\\-/]\\s*(\\d{1,2})\\s*[일.]?';
  const DX = '(?:\\d{4}\\s*[년.\\-/]\\s*)?\\d{1,2}\\s*[월.\\-/]\\s*\\d{1,2}\\s*[일.]?(?:\\s*\\(?[일월화수목금토](?:요일)?\\)?)?\\s*,?\\s*';
  const SEP = '[|｜·•ㆍ/,@—–-]';
  const R = {
    pc: new RegExp(`^\\[(.+?)\\]\\s*\\[${T}\\]\\s?(.*)$`, 'i'),
    phone: new RegExp(`^${D}\\s*${T},\\s*(.+?)\\s:\\s?(.*)$`, 'i'),
    phoneDay: new RegExp(`^${D}\\s*${T}$`, 'i'),
    // [이름 | 23:24], [이름 | 23:24 | 읽음] / [23:24 | 이름]
    head: new RegExp(`^[\\[【(<]\\s*([^\\]】]+?)\\s*${SEP}\\s*(?:${DX})?${T}\\s*(?:${SEP}?\\s*([^\\]】]*?))?\\s*[\\]】)>]\\s*[:：]?\\s*(.*)$`, 'i'),
    headBack: new RegExp(`^[\\[【(<]\\s*(?:${DX})?${T}\\s*${SEP}\\s*([^\\]】]+?)\\s*[\\]】)>]\\s*[:：]?\\s*(.*)$`, 'i'),
    // [06:22 입력] 내용
    stamp: new RegExp(`^[\\[【(]\\s*(?:${DX})?${T}\\s*([^\\]】)]*?)\\s*[\\]】)]\\s*[:：]?\\s*(.*)$`, 'i'),
    alone: new RegExp(`^(.{1,24}?)\\s*(?:${SEP}\\s*)?[(\\[]?\\s*${T}\\s*[)\\]]?$`, 'i'),
    discord: new RegExp(`^(.{1,32}?)\\s*[—–]\\s*(?:오늘|어제|Today(?: at)?|Yesterday(?: at)?|${D})?,?\\s*${T}$`, 'i'),
    day: new RegExp(`^[-─—=\\s\\[]*${D}\\s*(?:[(,]?\\s*(?:[일월화수목금토](?:요일)?)\\s*\\)?)?[-─—=\\s\\]]*$`),
    shortDay: /^[-─—=\s[]*(\d{1,2})월\s*(\d{1,2})일\s*\(?([일월화수목금토])?(?:요일)?\)?[-─—=\s\]]*$/,
    front: new RegExp(`^[\\[(]?${T}[\\])]?\\s+([^:：|｜]{1,24}?)\\s*[:：|｜]\\s*(\\S.*)$`, 'i'),
    back: new RegExp(`^([^:：|｜\\[(]{1,24}?)\\s*[\\[(]?\\s*${T}[\\])]?\\s*[:：|｜]\\s*(\\S.*)$`, 'i'),
    plain: /^([^:：|｜]{1,24}?)\s*([:：|｜])\s*(\S.*)$/,
    title: /^[[【<]\s*([^\]】|｜:]{1,30}?)\s*[\]】>]$/,
    section: /통화|전화|메시지|메세지|문자|메신저|톡|채팅|기록|내역|알림|보관함|수신함|발신함|메일|음성|휴대폰|핸드폰|단말기/,
    draft: /미전송|미발송|임시\s*저장|임시\s*보관|보내지\s*(?:않|못)|전송\s*(?:안|실패|취소)|작성\s*중|draft|unsent/i,
    call: /통화|전화|call/i,
    to: /^(?:수신인|수신자|받는\s*사람|받는\s*이|To)\s*[:：.]\s*(.+)$/i,
    from: /^(?:발신인|발신자|보낸\s*사람|보내는\s*사람|작성자|From)\s*[:：.]\s*(.+)$/i,
    person: /^(.+?)\s*[(（](.+)[)）]\s*$/,
    sub: /^[└┗ㄴ↳⤷➥→]\s*(?:상세\s*내역|상세|내용|비고|메모)?\s*[:：]?\s*(.+)$/,
    photo: /^[[(<]?\s*(?:사진|이미지|photo|image)\s*\d*\s*장?\s*[\])>]?$/i,
    url: /^https?:\/\/\S+\.(?:jpe?g|png|gif|webp)(?:\?\S*)?$/i,
    system: /님(?:이|을) (?:들어왔|나갔|초대했|내보냈)|^저장한 날짜|카카오톡 대화$/
  };
  const clock = (a, h, m, b) => { h = +h; const p = (a || b || '').toUpperCase(); if (/오후|PM/.test(p) && h < 12) h += 12; if (/오전|AM/.test(p) && h === 12) h = 0; return String(h).padStart(2, '0') + ':' + m; };
  const named = n => n && !/[.?!…"“”「」]|https?$/.test(n) && !/^\d+$/.test(n) && !/^[-*#]/.test(n);
  const unquote = s => { const m = /^[“"「『](.*)[”"」』]$/s.exec(s.trim()); return m && !/[“”"「」]/.test(m[1]) ? m[1] : s; };
  // 마크다운 기호를 걷어낸다: 굵게, 기울임, 코드, 인용, 목록
  const clean = s => { let t = s.trim(); if (/^[-─—=*_]{3,}$/.test(t)) return '---';
    t = t.replace(/^(?:>\s*)+/, '').replace(/^[-*•‣▪]\s+/, '').replace(/(\*{1,3}|_{2,3}|~~|`+)(?=\S)(.*?\S)\1/g, '$2').replace(/^\*{1,3}|\*{1,3}$/g, '');
    return t.trim(); };
  const strip = n => n.replace(/^[\p{Extended_Pictographic}\ufe0f\s]+/u, '').trim();

  return (raw, skip = new Set()) => {
    const isName = n => named(n) && !skip.has(n.trim());
    const src = raw.replace(/[\u200e\u200f\ufeff\u202a-\u202e]/g, '').split(/\r?\n/), out = [];
    const kind = src.some(l => R.pc.test(l.trim())) ? 'pc' : src.some(l => R.phone.test(l.trim())) ? 'phone' : 'free';
    const lines = kind === 'free' ? src.map(clean) : src.map(l => l.trim());
    // [이름 | 시각]이나 [통화 기록] 같은 제목이 있으면 RP 로그로 보고, 나머지 글은 지문으로 뺀다
    const rp = kind === 'free' && lines.some(l => R.head.test(l) || R.headBack.test(l) || (R.title.test(l) && R.section.test(l)));
    const known = new Set(); if (rp) lines.forEach(l => { const m = R.head.exec(l); if (m) known.add(strip(m[1])); else { const b = R.headBack.exec(l); if (b) known.add(strip(b[5])); } });
    let last = null, today = '', open = false, gap = false, sec = '', style = '', ctx = [], to = '', from = '';
    const put = it => { out.push(it); return it; };
    const mark = m => { m.photo = R.photo.test(m.text) || R.url.test(m.text); m.url = R.url.test(m.text) ? m.text : ''; return m; };
    const day = (i, date, text) => { put({ type: 'day', date, text, line: i, end: i }); last = null; open = false; };
    const say = (i, who, time, text, state = '') => {
      const draft = sec === 'draft' || R.draft.test(state); let note = '';
      text = unquote(text.trim());
      if (draft) { const n = /^(.+?)\s*[(（]([^()（）]{6,})[)）]$/s.exec(text); if (n) { text = unquote(n[1]); note = n[2]; } }
      last = mark({ type: 'msg', who: strip(who), time, text, note, draft, label: draft ? state : '', line: i, end: i, ctx: draft ? ctx : [] });
      open = !text; if (text) put(last);
    };
    const prose = (i, s) => { const p = out[out.length - 1]; if (p && p.type === 'prose' && !gap) { p.text += '\n' + s; p.end = i; } else put({ type: 'prose', text: s, line: i, end: i }); last = null; };

    lines.forEach((s, i) => {
      let m;
      if (!s) { gap = true; return; }
      const fresh = gap; gap = false;
      const more = () => { last.text += (last.text ? '\n' : '') + s; last.end = i; mark(last); };
      if ((m = /^#+\s*(.*)$/.exec(s))) { const t = clean(m[1]), d = R.day.exec(t); if (R.section.test(t) && rp && !d) s = '[' + t.replace(/^[[【]|[\]】]$/g, '') + ']'; else return day(i, d ? [+d[1], +d[2], +d[3]] : null, t); }
      if ((m = R.day.exec(s))) { today = [+m[1], +m[2], +m[3]].join(); return day(i, [+m[1], +m[2], +m[3]], s.replace(/^[-─—=\s[]+|[-─—=\s\]]+$/g, '')); }
      if ((m = R.shortDay.exec(s))) return day(i, [0, +m[1], +m[2], m[3] ? '일월화수목금토'.indexOf(m[3]) : null], s.replace(/^[-─—=\s[]+|[-─—=\s\]]+$/g, ''));
      if (s === '---' || /^[-─—=*]{3,}$/.test(s)) { sec = ''; ctx = []; if (rp) { last = null; open = false; return; } return day(i, null, ''); }
      if (kind === 'pc') { if ((m = R.pc.exec(s))) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[6]); }
      else if (kind === 'phone') {
        const turn = d => { if (today !== d.join()) { today = d.join(); day(i, d, ''); } };
        if ((m = R.phoneDay.exec(s))) return turn(m.slice(1, 4).map(Number));
        if ((m = R.phone.exec(s))) { turn(m.slice(1, 4).map(Number)); return say(i, m[8], clock(m[4], m[5], m[6], m[7]), m[9]); }
      }
      if (kind !== 'free') { if (R.system.test(s) || !last) return; if (open) { open = false; last.text = s; last.end = i; mark(last); put(last); return; } return more(); }

      if (R.photo.test(s) || R.url.test(s)) { if (open) { open = false; more(); put(last); } else { const p = last || [...out].reverse().find(x => x.type === 'msg'); if (p) last = put(mark({ ...p, text: s, note: '', line: i, end: i })); } return; }
      if ((m = R.head.exec(s)) && named(strip(m[1])) && !skip.has(strip(m[1]))) { if (sec === 'call' || style === 'stamp') { sec = ''; ctx = []; } else style = 'head'; return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[7], m[6] || ''); }
      if ((m = R.headBack.exec(s)) && isName(strip(m[5]))) return say(i, m[5], clock(m[1], m[2], m[3], m[4]), m[6]);
      if (rp && (m = R.title.exec(s))) {
        if (R.section.test(m[1]) && !known.has(m[1])) { sec = R.draft.test(m[1]) ? 'draft' : R.call.test(m[1]) ? 'call' : 'list'; style = ''; ctx = [i]; to = from = ''; return day(i, null, m[1]); }
        if (isName(m[1])) return say(i, m[1], '', '');
      }
      if (sec) {
        if ((m = R.sub.exec(s)) && /^[└┗ㄴ↳⤷➥→]/.test(s)) { const p = out[out.length - 1]; if (p && p.type !== 'day') { p.note = (p.note ? p.note + '\n' : '') + m[1]; p.end = i; } return; }
        if ((m = R.to.exec(s))) { const p = R.person.exec(m[1]); to = strip(p ? p[1] : m[1]); ctx = [...ctx, i]; put({ type: 'to', who: to, note: p ? p[2] : '', line: i, end: i, ctx: ctx.slice(0, -1) }); last = null; return; }
        if ((m = R.from.exec(s))) { from = strip((R.person.exec(m[1]) || [, m[1]])[1]); ctx = [...ctx, i]; return; }
        if ((m = R.stamp.exec(s))) {
          const time = clock(m[1], m[2], m[3], m[4]), label = m[5].replace(new RegExp(`^${SEP}\\s*`), ''), rest = m[6]; style = 'stamp';
          if (sec === 'call') {
            const c = /^(.+?)\s*[(（]([^)）]+)[)）]\s*(?:[-–—:|,]\s*)?(.*)$/.exec(rest) || /^(.+?)()\s*[-–—:|,]\s+(.*)$/.exec(rest) || [, rest, '', ''];
            last = put({ type: 'call', who: strip(c[1]), time, way: c[2] || label, long: c[3].replace(/^(?:총\s*)?통화\s*시간\s*[:：]?\s*/, ''), note: '', line: i, end: i, ctx }); return;
          }
          const p = R.plain.exec(rest); if (p && (sec !== 'draft') && isName(p[1])) return say(i, p[1], time, p[3], label);
          return say(i, from || (sec === 'draft' ? OWNER : last?.who || OWNER), time, rest, label);
        }
        if (fresh && !open) { sec = ''; ctx = []; }
        else if (last || out[out.length - 1]?.type === 'to') { if (!last) return say(i, from || OWNER, '', s); if (open) { more(); open = false; put(last); return; } if (last.type === 'call') { last.note += (last.note ? '\n' : '') + s; last.end = i; return; } return more(); }
        else { return say(i, from || OWNER, '', s); }
      }
      if (open) { more(); last.text = unquote(last.text); open = false; put(last); return; }
      if (rp) {
        if ((m = R.plain.exec(s)) && /[:：]/.test(m[2]) && known.has(strip(m[1])) && isName(m[1]) && !/^[“"「]/.test(m[3])) return say(i, m[1], '', m[3]);
        if (last && !fresh) { if (!last.photo) return more(); last = put(mark({ ...last, text: s, note: '', line: i, end: i })); return; }
        return prose(i, s);
      }
      if ((m = R.discord.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[5], m[6], m[7], m[8]), '');
      if ((m = R.front.exec(s)) && isName(m[5])) return say(i, m[5], clock(m[1], m[2], m[3], m[4]), m[6]);
      if ((m = R.back.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[6]);
      if ((m = R.alone.exec(s)) && isName(m[1]) && lines[i + 1]) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), '');
      if ((m = R.plain.exec(s)) && isName(m[1]) && !m[3].startsWith('//')) return say(i, m[1], '', m[3]);
      // 이름 없는 줄: 바로 이어지면 같은 사람의 다음 말풍선, 빈 줄 뒤면 지문
      if (last && !fresh) { last = put(mark({ ...last, text: unquote(s), note: '', line: i, end: i })); return; }
      prose(i, s);
    });

    // 미전송 메시지를 쓴 사람: 받는 사람 말고 한 사람만 나오면 그 사람
    const all = [...new Set(out.filter(x => x.type === 'msg' && x.who !== OWNER).map(x => x.who))];
    out.forEach((x, i) => { if (x.who !== OWNER) return; const t = out.slice(0, i).reverse().find(y => y.type === 'to')?.who, rest = all.filter(n => n !== t); if (rest.length === 1) x.who = rest[0]; });
    // 뒤에서 '삭제'했다고 적힌 말은 지운 것으로 본다
    let gone = false; for (let i = out.length - 1; i >= 0; i--) { const x = out[i]; if (x.type === 'msg' && x.draft) { x.gone = gone; if (/삭제|지움|지우/.test(x.label)) gone = true; } else if (x.type !== 'prose') gone = false; }
    return out;
  };
})();

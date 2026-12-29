// 붙여넣은 로그에서 이름을 알아보고, 그 이름 뒤에 붙은 대사만 말풍선으로 만든다. 나머지 줄은 버린다.
//   [이름 | 23:24] 다음 줄에 내용      이름: 내용 / 이름 | 내용 / 이름 23:41: 내용
//   [06:22 수정] 내용 → 바로 앞사람의 말풍선, '수정'은 말풍선 아래 작은 글씨
//   # 글자 또는 날짜만 있는 줄 → 구분, [사진] → 사진 자리
// 카카오톡 내보내기와 디스코드 복사도 읽는다. names에 적은 이름은 '이름 내용'처럼 띄어 쓰기만 해도 알아본다.
// 결과: [{ type:'day', date, text } | { type:'msg', who, time, text, cap, photo, url }], 버린 줄 수는 .dropped
const NOBODY = '이름 없음';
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
    tag: /^[[【]\s*([^\]】|｜:]{1,24}?)\s*[\]】]\s*[:：]?\s*(\S.*)$/,
    title: /^[[【<]\s*([^\]】|｜:]{1,30}?)\s*[\]】>]$/,
    section: /통화|전화|메시지|메세지|문자|메신저|톡|채팅|기록|내역|알림|보관함|수신함|발신함|메일|음성|휴대폰|핸드폰|단말기/,
    call: /통화|전화|call/i,
    field: /^(?:수신인|수신자|받는\s*사람|발신인|발신자|보낸\s*사람|통화\s*시간|상세\s*내역|비고|장소|날짜|시간|위치)(?:\s*[:：].*)?$/, // 이름처럼 생겼지만 이름이 아닌 항목
    after: new RegExp(`^\\s*[(\\[|｜]?\\s*(?:${T}\\s*[)\\]]?)?\\s*([:：|｜])?\\s*(\\S.*)$`, 'i'),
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

  return (raw, { skip = [], names = [] } = {}) => {
    const no = new Set(skip), mine = names.filter(n => !no.has(n)).sort((a, b) => b.length - a.length);
    const isName = n => (n = strip(n), mine.includes(n) || (named(n) && !no.has(n) && !R.field.test(n)));
    const src = raw.replace(/[\u200e\u200f\ufeff\u202a-\u202e]/g, '').split(/\r?\n/), out = []; out.dropped = 0;
    const kind = src.some(l => R.pc.test(l.trim())) ? 'pc' : src.some(l => R.phone.test(l.trim())) ? 'phone' : 'free';
    const lines = kind === 'free' ? src.map(clean) : src.map(l => l.trim());
    const known = new Set(mine);
    lines.forEach(l => { const m = R.head.exec(l), b = !m && R.headBack.exec(l), n = m ? m[1] : b ? b[5] : ''; if (n && isName(n)) known.add(strip(n)); });
    const heads = known.size > mine.length; // [이름 | 시각]이 있는 로그에서는 처음 보는 '이름: ' 줄을 믿지 않는다
    let last = null, today = '', open = false, gap = false, off = false;
    const mark = m => { m.photo = R.photo.test(m.text) || R.url.test(m.text); m.url = R.url.test(m.text) ? m.text : ''; return m; };
    const day = (i, date, text) => { out.push({ type: 'day', date, text, line: i, end: i }); last = null; open = false; off = false; };
    const say = (i, who, time, text, cap = '') => {
      text = unquote(text.trim()); off = false;
      const n = cap && /^(.+?)\s*[(（]([^()（）]{6,})[)）]$/s.exec(text); if (n) { text = unquote(n[1]); cap += ', ' + n[2]; }
      last = mark({ type: 'msg', who: strip(who), time, text, cap, line: i, end: i });
      open = !text; if (text) out.push(last);
    };
    const more = (i, s) => { last.text = unquote(last.text + (last.text ? '\n' : '') + s); last.end = i; mark(last); if (open) { open = false; out.push(last); } };
    const drop = () => { out.dropped++; };

    lines.forEach((s, i) => {
      let m;
      if (!s) { gap = true; return; }
      const fresh = gap; gap = false;
      if ((m = /^#+\s*(.*)$/.exec(s))) { const t = clean(m[1]), d = R.day.exec(t); if (R.section.test(t)) { off = R.call.test(t); last = null; return drop(); } return day(i, d ? [+d[1], +d[2], +d[3]] : null, t); }
      if ((m = R.day.exec(s))) { today = [+m[1], +m[2], +m[3]].join(); return day(i, [+m[1], +m[2], +m[3]], s.replace(/^[-─—=\s[]+|[-─—=\s\]]+$/g, '')); }
      if ((m = R.shortDay.exec(s))) return day(i, [0, +m[1], +m[2], m[3] ? '일월화수목금토'.indexOf(m[3]) : null], s.replace(/^[-─—=\s[]+|[-─—=\s\]]+$/g, ''));
      if (/^[-─—=*]{3,}$/.test(s)) { last = null; open = false; return; }

      if (kind !== 'free') {
        const turn = d => { if (today !== d.join()) { today = d.join(); day(i, d, ''); } };
        if (kind === 'pc') { if ((m = R.pc.exec(s))) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[6]); }
        else {
          if ((m = R.phoneDay.exec(s))) return turn(m.slice(1, 4).map(Number));
          if ((m = R.phone.exec(s))) { turn(m.slice(1, 4).map(Number)); return say(i, m[8], clock(m[4], m[5], m[6], m[7]), m[9]); }
        }
        return R.system.test(s) || !last ? drop() : more(i, s);
      }

      if (R.photo.test(s) || R.url.test(s)) { const q = last || [...out].reverse().find(x => x.type === 'msg'); if (open) return more(i, s); if (!q) return drop(); last = mark({ ...q, text: s, cap: '', line: i, end: i }); out.push(last); return; }
      if ((m = R.head.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[7], /읽음|전송|전달/.test(m[6] || '') && !/미전송|실패|취소|재전송/.test(m[6]) ? '' : m[6] || '');
      if ((m = R.headBack.exec(s)) && isName(m[5])) return say(i, m[5], clock(m[1], m[2], m[3], m[4]), m[6]);
      // 직접 적어 둔 이름, 이미 나온 이름
      for (const n of known) {
        if (!s.startsWith(n) && !s.startsWith('[' + n + ']')) continue;
        const rest = s.startsWith('[') ? s.slice(n.length + 2) : s.slice(n.length);
        if (!rest.trim()) return say(i, n, '', '');
        if ((m = R.after.exec(rest)) && (m[5] || m[2] || s.startsWith('[') || (mine.includes(n) && /^\s/.test(rest)))) { if (/[|｜]/.test(m[5] || '') && heads && /^["“「]/.test(m[6])) break; return say(i, n, m[2] ? clock(m[1], m[2], m[3], m[4]) : '', m[6]); }
      }
      if ((m = R.title.exec(s))) { if (R.section.test(m[1])) { off = R.call.test(m[1]); last = null; open = false; return drop(); } if (isName(m[1])) return say(i, m[1], '', ''); }
      if (!heads && (m = R.tag.exec(s)) && isName(m[1]) && !R.section.test(m[1])) return say(i, m[1], '', m[2]);
      if (R.field.test(s) || /^[└┗ㄴ↳⤷➥→]/.test(s) || off) return drop();
      if ((m = R.stamp.exec(s)) && m[6]) { const q = R.plain.exec(m[6]), t = clock(m[1], m[2], m[3], m[4]); if (q && isName(q[1])) return say(i, q[1], t, q[3], m[5]); return say(i, [...out].reverse().find(x => x.type === 'msg')?.who || (known.size === 1 ? [...known][0] : NOBODY), t, m[6], m[5]); }
      if (open) return more(i, s);
      if (!heads) {
        if ((m = R.discord.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[5], m[6], m[7], m[8]), '');
        if ((m = R.front.exec(s)) && isName(m[5])) return say(i, m[5], clock(m[1], m[2], m[3], m[4]), m[6]);
        if ((m = R.back.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[6]);
        if ((m = R.alone.exec(s)) && isName(m[1]) && lines[i + 1]) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), '');
        if ((m = R.plain.exec(s)) && isName(m[1]) && !m[3].startsWith('//')) return say(i, m[1], '', m[3]);
      }
      // 이름 없는 줄: 바로 이어지면 같은 사람의 말, 빈 줄 뒤면 버린다
      if (!last || fresh) { last = null; return drop(); }
      if (heads && !last.photo) return more(i, s);
      last = mark({ ...last, text: unquote(s), cap: '', line: i, end: i }); out.push(last);
    });
    return out;
  };
})();

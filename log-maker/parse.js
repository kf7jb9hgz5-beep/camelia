// 붙여넣은 로그를 대화로 읽는다.
//   이름: 내용 / 이름 | “내용” / 이름 23:41: 내용 / 23:41 이름: 내용
//   카카오톡 내보내기(PC, 휴대폰), 디스코드 복사
//   # 글자  또는 날짜만 있는 줄 → 구분, [사진] → 사진 자리
// 결과: [{ type:'day', date, text, line } | { type:'msg', who, time, text, photo, line, end }]
const parseLog = (() => {
  const T = '(?:(오전|오후|AM|PM)\\s*)?(\\d{1,2}):(\\d{2})(?::\\d{2})?\\s*(AM|PM)?';
  const D = '(\\d{4})\\s*[년.\\-/]\\s*(\\d{1,2})\\s*[월.\\-/]\\s*(\\d{1,2})\\s*[일.]?';
  const R = {
    pc: new RegExp(`^\\[(.+?)\\]\\s*\\[${T}\\]\\s?(.*)$`, 'i'),
    phone: new RegExp(`^${D}\\s*${T},\\s*(.+?)\\s:\\s?(.*)$`, 'i'),
    phoneDay: new RegExp(`^${D}\\s*${T}$`, 'i'),
    discord: new RegExp(`^(.{1,32}?)\\s*[—–]\\s*(?:오늘|어제|Today(?: at)?|Yesterday(?: at)?|${D})?,?\\s*${T}$`, 'i'),
    day: new RegExp(`^[-─—=\\s]*${D}\\s*(?:[(,]?\\s*(?:[일월화수목금토](?:요일)?)\\s*\\)?)?[-─—=\\s]*$`),
    shortDay: /^[-─—=\s]*(\d{1,2})월\s*(\d{1,2})일\s*([일월화수목금토])?(?:요일)?[-─—=\s]*$/,
    front: new RegExp(`^[\\[(]?${T}[\\])]?\\s+([^:：|｜]{1,24}?)\\s*[:：|｜]\\s*(\\S.*)$`, 'i'),
    back: new RegExp(`^([^:：|｜\\[(]{1,24}?)\\s*[\\[(]?\\s*${T}[\\])]?\\s*[:：|｜]\\s*(\\S.*)$`, 'i'),
    plain: /^([^:：|｜]{1,24}?)\s*[:：|｜]\s*(\S.*)$/,
    photo: /^[[(<]?\s*(?:사진|이미지|photo|image)\s*\d*\s*장?\s*[\])>]?$/i,
    url: /^https?:\/\/\S+\.(?:jpe?g|png|gif|webp)(?:\?\S*)?$/i,
    system: /님(?:이|을) (?:들어왔|나갔|초대했|내보냈)|^저장한 날짜|카카오톡 대화$/
  };
  const clock = (a, h, m, b) => { h = +h; const p = (a || b || '').toUpperCase(); if (/오후|PM/.test(p) && h < 12) h += 12; if (/오전|AM/.test(p) && h === 12) h = 0; return String(h).padStart(2, '0') + ':' + m; };
  const named = n => n && !/[.?!…"“”「」]|https?$/.test(n) && !/^\d+$/.test(n) && !/^[-*#]/.test(n);
  const unquote = s => { const m = /^[“"「『](.*)[”"」』]$/s.exec(s.trim()); return m && !/[“”"「」]/.test(m[1]) ? m[1] : s; };

  return (raw, skip = new Set()) => {
    const isName = n => named(n) && !skip.has(n.trim());
    const lines = raw.replace(/[\u200e\u200f\ufeff\u202a-\u202e]/g, '').split(/\r?\n/), out = [];
    const kind = lines.some(l => R.pc.test(l.trim())) ? 'pc' : lines.some(l => R.phone.test(l.trim())) ? 'phone' : 'free';
    let last = null, today = '';
    const day = (line, date, text) => { out.push({ type: 'day', date, text, line, end: line }); last = null; };
    const say = (line, who, time, text, open) => {
      who = who.trim().replace(/^[*_~]+|[*_~]+$/g, ''); text = text.trim();
      last = { type: 'msg', who, time, text: unquote(text), line, end: line }; mark(last);
      if (text || !open) out.push(last);
    };
    const mark = m => { m.photo = R.photo.test(m.text) || R.url.test(m.text); m.url = R.url.test(m.text) ? m.text : ''; };
    lines.forEach((l, i) => {
      const s = l.trim(); let m;
      if (!s) return;
      if ((m = /^#+\s*(.*)$/.exec(s))) { const d = R.day.exec(m[1]) || 0; return day(i, d ? [+d[1], +d[2], +d[3]] : null, m[1]); }
      if ((m = R.day.exec(s))) { today = [+m[1], +m[2], +m[3]].join(); return day(i, [+m[1], +m[2], +m[3]], s.replace(/^[-─—=\s]+|[-─—=\s]+$/g, '')); }
      if ((m = R.shortDay.exec(s))) return day(i, [0, +m[1], +m[2], m[3] ? '일월화수목금토'.indexOf(m[3]) : null], s.replace(/^[-─—=\s]+|[-─—=\s]+$/g, ''));
      if (/^[-─—=*]{3,}$/.test(s)) return day(i, null, '');
      if (kind === 'pc') { if ((m = R.pc.exec(s))) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[6]); }
      else if (kind === 'phone') {
        if ((m = R.phoneDay.exec(s))) { const d = m.slice(1, 4).map(Number); if (today !== d.join()) { today = d.join(); day(i, d, ''); } return; }
        if ((m = R.phone.exec(s))) { const d = m.slice(1, 4).map(Number); if (today !== d.join()) { today = d.join(); day(i, d, ''); } return say(i, m[8], clock(m[4], m[5], m[6], m[7]), m[9]); }
      } else {
        if ((m = R.discord.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[5], m[6], m[7], m[8]), '', true);
        if ((m = R.front.exec(s)) && isName(m[5])) return say(i, m[5], clock(m[1], m[2], m[3], m[4]), m[6]);
        if ((m = R.back.exec(s)) && isName(m[1])) return say(i, m[1], clock(m[2], m[3], m[4], m[5]), m[6]);
        if ((m = R.plain.exec(s)) && isName(m[1]) && !m[2].startsWith('//')) return say(i, m[1], '', m[2]);
      }
      if (R.system.test(s) || !last) return;
      // 이름 없는 줄: 카카오톡이면 같은 말풍선의 줄바꿈, 아니면 같은 사람의 다음 말풍선
      if (kind !== 'free') { last.text += '\n' + s; last.end = i; mark(last); return; }
      if (!last.text) { last.text = unquote(s); last.end = i; mark(last); out.push(last); return; }
      last = { type: 'msg', who: last.who, time: last.time, text: unquote(s), line: i, end: i }; mark(last); out.push(last);
    });
    return out;
  };
})();

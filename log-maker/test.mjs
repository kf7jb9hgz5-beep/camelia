// parse.js가 로그를 제대로 읽는지 본다: node log-maker/test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const parse = new Function(readFileSync(new URL('parse.js', import.meta.url), 'utf8') + ';return parseLog')();
const brief = s => parse(s).map(x => [x.type, x.who, x.time, x.text ?? x.long].filter(v => v !== undefined && v !== '').join(' '));

assert.deepEqual(brief('지문이다.\n\n**[A-1 | 23:24]**\n안녕\n\n다시 지문.\n\n[B | 오후 11:30 | 읽음] 응\n[사진]\nA-1: 봐'),
  ['prose 지문이다.', 'msg A-1 23:24 안녕', 'prose 다시 지문.', 'msg B 23:30 응', 'msg B 23:30 [사진]', 'msg A-1 봐']);
const call = parse('[통화 기록]\n- [05:10] **B (수신)** - 통화 시간: **12분**\n  └ 상세 내역: 설명(괄호)임.\n\n[미전송 메시지]\n- 수신인: **B (단말기)**\n- [06:22 입력] 하나\n- [06:24 전체 삭제 후 재입력] 둘\n- [06:25 수정] 셋 (전송하지 않고 화면을 끔)\n\n지문');
assert.deepEqual(call.map(x => x.type), ['day', 'call', 'day', 'to', 'msg', 'msg', 'msg', 'prose']);
assert.deepEqual([call[1].who, call[1].way, call[1].long, call[1].note], ['B', '수신', '12분', '설명(괄호)임.']);
assert.deepEqual(call.slice(4, 7).map(x => [x.text, x.draft, x.gone]), [['하나', true, true], ['둘', true, false], ['셋', true, false]]);
assert.equal(call[6].note, '전송하지 않고 화면을 끔');
assert.deepEqual(brief('Mina 23:41: 안녕\n응\n\n그녀는 웃었다.\nKarl: 네'), ['msg Mina 23:41 안녕', 'msg Mina 23:41 응', 'prose 그녀는 웃었다.', 'msg Karl 네']);
assert.deepEqual(brief('[노아] [오후 11:41] 아직: 안 자?\n둘째\n[B] [오전 12:03] 사진'), ['msg 노아 23:41 아직: 안 자?\n둘째', 'msg B 00:03 사진']);
assert.deepEqual(brief('Noah — 오늘 오후 11:41\n안녕\n둘째'), ['msg Noah 23:41 안녕', 'msg Noah 23:41 둘째']);
console.log('ok');

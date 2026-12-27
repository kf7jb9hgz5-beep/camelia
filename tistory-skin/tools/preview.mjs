// 티스토리에 올리지 않고 스킨을 미리 보는 도구:  node tools/preview.mjs <출력 폴더> <샘플 이미지 폴더>
import fs from 'node:fs'; import path from 'node:path';
const [out, photos] = process.argv.slice(2), dir = path.resolve(import.meta.dirname, '..');
const skin = fs.readFileSync(dir + '/skin.html', 'utf8'), xml = fs.readFileSync(dir + '/index.xml', 'utf8');
const imgs = fs.readdirSync(photos).filter(f => f.endsWith('.jpg')).sort();
fs.mkdirSync(out + '/images', { recursive: true });
imgs.forEach(f => fs.copyFileSync(`${photos}/${f}`, `${out}/images/${f}`));
fs.copyFileSync(dir + '/style.css', out + '/style.css'); fs.copyFileSync(dir + '/images/script.js', out + '/images/script.js');

const vars = {};
for (const m of xml.matchAll(/<name>([\w-]+)<\/name>\s*<label>[\s\S]*?<default><!\[CDATA\[(.*?)\]\]><\/default>/g)) vars[m[1]] = m[2];
Object.assign(vars, { 'profile-text': '종이와 화면 사이에서 글자를 놓습니다.<br>편집, 아이덴티티, 전시 그래픽을 하고 남는 시간에는 활자를 모읍니다.<br><br>여기는 끝난 작업보다 끝나지 않은 작업이 더 많은 곳입니다.', email: 'hello@example.com', 'link1-label': 'Instagram', 'link1-url': '#profile' });
[['Instagram', 'www.instagram.com'], ['Behance', 'https://www.behance.net'], ['Are.na', 'https://www.are.na', '모아둔 이미지'], ['작업 의뢰', '#profile', '메일로 받습니다'], ['Playlist', 'https://open.spotify.com'], ['친구의 블로그', 'https://www.tistory.com'], ['Shop', 'https://example.com', '엽서와 포스터']].forEach(([a, b, c = ''], i) => Object.assign(vars, { [`l${i + 1}-label`]: a, [`l${i + 1}-url`]: b, [`l${i + 1}-note`]: c }));
const T = ['Coffee, black', '종이 샘플 열두 장', '여백은 비어 있지 않다', 'Launch sequence', '벽돌의 간격', '글자 사이의 거리', '전시 도면 다시 그리기', 'Full moon', '고양이는 정면을 본다', '접힌 포스터'];
const C = ['Work', 'Photo', 'Note', 'Work', 'Photo', 'Note', 'Work', 'Photo', 'Photo', 'Note'];
const posts = T.map((t, i) => ({ t, c: C[i], d: `2026.${String(12 - i).padStart(2, '0')}.${String(27 - i * 2).padStart(2, '0')}`, im: i === 5 ? '' : `images/${imgs[i % imgs.length]}` }));
const tags = '타이포그래피 편집디자인 여백 종이 POSTER GRID 전시 도면 활자 SERIF 필름 아이덴티티 리소 INK 제본 흑백 자간 SPREAD 재단선 도록 엽서'.split(' ');
const guests = [['하나', '너무 예뻐서 한참 구경하다 가요.', '2026. 12. 25. 14:03', 1], ['noname', '노래 제목 알려 주실 수 있나요? 판이 계속 돌아가는 걸 보고 있었더니 어느새 밤이 됐네요.', '2026. 12. 24. 23:41', 0], ['417', 'merry christmas', '2026. 12. 24. 02:17', 0], ['지나가던 사람', '잘 보고 갑니다.', '2026. 12. 20. 19:08', 2]];
const guestbook = `<div data-tistory-react-app="Comment"><div class="tt-comment-cont"><div class="tt-box-total"><span class="tt_txt_g">댓글</span> <span class="tt_num_g">${guests.length}</span></div><div class="tt-area-reply"><ul class="tt-list-reply">${guests.map(([n, t, d, c]) => `<li class="tt-item-reply rp_general"><div class="tt-wrap-cmt"><div class="tt-box-thumb"><a href="#"><span class="tt-thumbnail"></span></a></div><div class="tt-box-content"><div class="tt-box-meta"><a href="#" class="tt-link-user">${n}</a></div><div class="tt-wrap-desc"><p class="tt_desc">${t}</p></div><div class="tt-wrap-info"><span class="tt_date">${d}</span><span class="tt-wrap-link-comment"><a href="#" class="tt-link-comment"><span class="tt_txt_g">답글</span> <span class="tt_num_g">${c || ''}</span></a></span></div></div></div></li>`).join('')}</ul></div><form style="margin: 0px;"><div class="tt-area-write"><div class="tt-box-thumb"><span class="tt-thumbnail"></span></div><div class="tt_wrap_write"><div class="tt-box-account"><input type="text" title="이름" placeholder="이름"><input type="password" title="비밀번호" placeholder="비밀번호"></div><div class="tt-box-textarea"><div class="tt-inner-g"><div contenteditable="true" placeholder="내용을 입력하세요." class="tt-cmt"></div></div></div><div class="tt-box-write"><label class="tt-xe-label"><input type="checkbox"> <span class="tt-xe-label-text">비밀글</span></label><button type="button" class="tt-btn_register">등록</button></div></div></div></form></div></div>`;
const cat = `<ul class="tt_category"><li class=""><a href="list.html" class="link_tit">분류 전체보기<span class="c_cnt">(48)</span></a><ul class="category_list">${[['Work', 14, ['Identity', 'Editorial', 'Exhibition']], ['Photo', 12, []], ['전시 기록', 9, ['서울', '도쿄']], ['Type specimen', 6, []], ['Note', 5, ['읽은 것', '본 것']], ['Archive', 2, []]].map(([n, c, s]) => `<li class=""><a href="${n === 'Photo' ? 'photo' : 'list'}.html" class="link_item">${n} <span class="c_cnt">(${c})</span></a>${s.length ? `<ul class="sub_category_list">${s.map(x => `<li class=""><a href="list.html" class="link_sub_item">${x}</a></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></li></ul>`;
const body = `<p data-ke-size="size16">커피를 한 잔 내리고 식을 때까지 책상을 치웠다. 치우는 순서는 늘 같다. 종이, 자, 연필, 그리고 어제의 시안. 마지막에 남는 것은 잔 하나와 잔이 만든 그림자다.</p>
<p data-ke-size="size16">요즘은 무엇을 더할지보다 무엇을 두지 않을지를 먼저 적는다. 화면에서 가장 오래 고친 부분은 결국 아무것도 놓지 않은 자리였다. 글과 종이 가장자리 사이, 그 거리를 정하는 데 사흘이 걸렸다.</p>
<figure class="imageblock alignCenter"><span><img src="images/${imgs[0]}" alt=""></span><figcaption>도판 1. 책상 위, 오전</figcaption></figure>
<blockquote data-ke-style="style1">비어 있는 곳부터 먼저 그렸다.</blockquote>
<h3 data-ke-size="size23">인쇄</h3>
<p data-ke-size="size16">한 가지 먹으로만 찍었다. 종이의 흰색이 두 번째 잉크 역할을 한다. 그 위에 아주 옅은 연보라를 한 번 더 지나가게 했는데, 가까이에서는 거의 보이지 않고 멀어질수록 드러난다.</p>`;

const SAID = ['너는 꼭 비 오는 날에만 전화하더라. - 메모', '좋아하는 건 숨겨도 티가 나.', '끝난 게 아니라 조용해진 거야.', '밤에 쓴 말은 아침에 지우기로 했다. 그래서 내 서랍에는 아침을 넘긴 문장이 몇 개 없다. - 일기', '가지 마, 는 너무 늦게 배운 말이었다.', '우리 둘 다 거짓말을 잘 못했지.<br>그래서 아무 말도 안 하는 쪽을 골랐고,<br>그게 제일 큰 거짓말이 됐다. - 대사', '돌아보면 지는 거라고 했잖아.', '이름을 부르면 사라질 것 같아서.', '다음에도 모르는 척해줘. - 대사', '그날 이후로 창문을 열어두고 잔다.', '오늘은 아무도 안 찾아줬으면.', '잘 지내냐는 말은 반칙이야.', '한 번만 더 거짓말해봐. 이번에는 끝까지 속아줄 테니까. - 대사', '겨울에는 손부터 그리워진다.', '나만 아는 계절이 하나 있다.', '미안하다는 말 대신 불을 껐다.', '넌 늘 문 앞에서 제일 오래 서 있더라.', '잊었다는 말을 세 번이나 했다.'];
const pick = (s, k, on) => s.replace(new RegExp(`<${k}>([\\s\\S]*?)</${k}>`, 'g'), (_, x) => on ? (typeof on === 'function' ? on(x) : x) : '');
const fill = (s, o) => s.replace(/\[##_([\w-]+?)_##\]/g, (m, k) => k in o ? o[k] : m);
function render(id, o) {
  let s = skin.replace(/<\/?s_t3>/g, '');
  for (const k in vars) { s = pick(s, 's_if_var_' + k, vars[k] && vars[k] !== 'false'); s = pick(s, 's_not_var_' + k, !vars[k] || vars[k] === 'false'); s = s.replaceAll(`[##_var_${k}_##]`, vars[k]); }
  s = s.replace('<div class="said" hidden></div>', `<div class="said" hidden>${SAID.map(t => `<p>${t}</p>`).join('')}</div>`);
  s = pick(s, 's_search', true);
  s = pick(s, 's_link_rep', r => [['Instagram', 'https://www.instagram.com'], ['Behance', 'https://www.behance.net']].map(([a, b]) => fill(r, { link_site: a, link_url: b })).join(''));
  s = pick(s, 's_list', o.list && (x => fill(pick(pick(x, 's_list_empty', false), 's_list_rep', r => o.list.map(p => fill(pick(r, 's_list_rep_thumbnail', !!p.im), { list_rep_link: 'post.html', list_rep_thumbnail_url: p.im, list_rep_title_text: p.t, list_rep_category: p.c, list_rep_regdate: p.d })).join('')), { list_conform: o.name, list_count: o.list.length, list_style: o.style || 'index' })));
  s = pick(s, 's_article_protected', false); s = pick(s, 's_notice_rep', false); s = pick(s, 's_page_rep', false);
  s = pick(s, 's_article_rep', o.post && (x => { x = pick(x, 's_index_article_rep', false); x = pick(x, 's_ad_div', false); x = pick(x, 's_article_related_rep', r => posts.slice(1, 5).map(p => fill(r, { article_related_rep_link: 'post.html', article_related_rep_title: p.t })).join(''));
    for (const k of ['s_permalink_article_rep', 's_tag_label', 's_article_prev', 's_article_next', 's_article_related']) x = pick(x, k, true);
    return fill(x, { article_rep_title: T[0], article_rep_simple_date: '2026. 12. 24.', article_rep_category: 'Work', article_rep_category_link: 'list.html', tag_label_rep: tags.slice(0, 4).map(t => `<a href="list.html" rel="tag">${t}</a>`).join(', '), article_rep_desc: body + `<div class="another_category"><h4>'<a href="list.html">Work</a>' 카테고리의 다른 글</h4><table><tbody>${[1, 2, 4, 5].map((n, i) => `<tr><th><a href="post.html">${T[n]}</a>&nbsp;&nbsp;<span>(${i === 1 ? 3 : 0})</span></th><td>2026.12.${22 - i * 3}</td></tr>`).join('')}</tbody></table></div>`, article_prev_link: 'post.html', article_prev_title: T[2], article_next_link: 'post.html', article_next_title: T[1], comment_group: '<p>댓글 자리 (티스토리에서 표시됩니다)</p>' }); }));
  s = pick(s, 's_tag', o.tags && (x => pick(x, 's_tag_rep', r => tags.map((t, i) => fill(r, { tag_link: 'list.html', tag_name: t, tag_class: 'cloud' + (i % 5 + 1) })).join(''))));
  s = pick(s, 's_guest', o.guest); s = pick(s, 's_paging', !!o.list && (x => pick(x, 's_paging_rep', r => [1, 2, 3].map(n => fill(r, { paging_rep_link: 'href="#"', paging_rep_link_num: n === 1 ? '<span class="selected">1</span>' : n })).join(''))));
  s = fill(s, { title: 'Your Name', page_title: 'Your Name', desc: '그래픽 디자이너의 작업과 기록', blogger: 'Your Name', body_id: id, rss_url: '#', count_total: '12,048', count_today: '37', category_list: cat, search_name: 'search', search_text: '', search_onclick_submit: "location.href='list.html'", guestbook_group: guestbook, prev_page: '', next_page: 'href="#"', no_more_prev: 'no-more-prev', no_more_next: '' });
  return s.replaceAll('"/category#photo"', '"photo.html"').replaceAll('"/category"', '"list.html"').replaceAll('"/tag"', '"tag.html"').replaceAll('"/guestbook"', '"guest.html"').replaceAll('"/#', '"index.html#').replaceAll('href="/"', 'href="index.html"');
}
const W = (n, s) => { const left = s.match(/\[##.*?##\]|<\/?s_[\w-]+/g); if (left) console.error(n, 'unresolved:', [...new Set(left)]); fs.writeFileSync(`${out}/${n}.html`, s); };
W('index', render('tt-body-index', {})); W('list', render('tt-body-category', { list: posts, name: 'Index' }));
W('photo', render('tt-body-category', { list: posts.map((p, i) => [1, 4, 5].includes(i) ? { ...p, im: '' } : p), name: 'Photo', style: 'photo' })); W('post', render('tt-body-page', { post: 1 }));
W('tag', render('tt-body-tag', { tags: 1 })); W('guest', render('tt-body-guestbook', { guest: 1 }));

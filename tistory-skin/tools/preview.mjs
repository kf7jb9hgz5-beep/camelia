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
const cat = `<ul class="tt_category"><li class=""><a href="list.html" class="link_tit">분류 전체보기<span class="c_cnt">(48)</span></a><ul class="category_list">${[['Work', 14, ['Identity', 'Editorial', 'Exhibition']], ['Photo', 12, []], ['전시 기록', 9, ['서울', '도쿄']], ['Type specimen', 6, []], ['Note', 5, ['읽은 것', '본 것']], ['Archive', 2, []]].map(([n, c, s]) => `<li class=""><a href="${n === 'Photo' ? 'photo' : 'list'}.html" class="link_item">${n} <span class="c_cnt">(${c})</span></a>${s.length ? `<ul class="sub_category_list">${s.map(x => `<li class=""><a href="list.html" class="link_sub_item">${x}</a></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></li></ul>`;
const body = `<p data-ke-size="size16">커피를 한 잔 내리고 식을 때까지 책상을 치웠다. 치우는 순서는 늘 같다. 종이, 자, 연필, 그리고 어제의 시안. 마지막에 남는 것은 잔 하나와 잔이 만든 그림자다.</p>
<p data-ke-size="size16">요즘은 무엇을 더할지보다 무엇을 두지 않을지를 먼저 적는다. 화면에서 가장 오래 고친 부분은 결국 아무것도 놓지 않은 자리였다. 글과 종이 가장자리 사이, 그 거리를 정하는 데 사흘이 걸렸다.</p>
<figure class="imageblock alignCenter"><span><img src="images/${imgs[0]}" alt=""></span><figcaption>도판 1. 책상 위, 오전</figcaption></figure>
<blockquote data-ke-style="style1">비어 있는 곳부터 먼저 그렸다.</blockquote>
<h3 data-ke-size="size23">인쇄</h3>
<p data-ke-size="size16">한 가지 먹으로만 찍었다. 종이의 흰색이 두 번째 잉크 역할을 한다. 그 위에 아주 옅은 연보라를 한 번 더 지나가게 했는데, 가까이에서는 거의 보이지 않고 멀어질수록 드러난다.</p>`;

const pick = (s, k, on) => s.replace(new RegExp(`<${k}>([\\s\\S]*?)</${k}>`, 'g'), (_, x) => on ? (typeof on === 'function' ? on(x) : x) : '');
const fill = (s, o) => s.replace(/\[##_([\w-]+?)_##\]/g, (m, k) => k in o ? o[k] : m);
function render(id, o) {
  let s = skin.replace(/<\/?s_t3>/g, '');
  for (const k in vars) { s = pick(s, 's_if_var_' + k, vars[k] && vars[k] !== 'false'); s = pick(s, 's_not_var_' + k, !vars[k] || vars[k] === 'false'); s = s.replaceAll(`[##_var_${k}_##]`, vars[k]); }
  s = pick(s, 's_search', true);
  s = pick(s, 's_list', o.list && (x => fill(pick(pick(x, 's_list_empty', false), 's_list_rep', r => o.list.map(p => fill(pick(r, 's_list_rep_thumbnail', !!p.im), { list_rep_link: 'post.html', list_rep_thumbnail_url: p.im, list_rep_title_text: p.t, list_rep_category: p.c, list_rep_regdate: p.d })).join('')), { list_conform: o.name, list_count: o.list.length, list_style: o.style || 'index' })));
  s = pick(s, 's_article_protected', false); s = pick(s, 's_notice_rep', false); s = pick(s, 's_page_rep', false);
  s = pick(s, 's_article_rep', o.post && (x => { x = pick(x, 's_index_article_rep', false); x = pick(x, 's_ad_div', false); x = pick(x, 's_article_related_rep', r => posts.slice(1, 5).map(p => fill(r, { article_related_rep_link: 'post.html', article_related_rep_title: p.t })).join(''));
    for (const k of ['s_permalink_article_rep', 's_tag_label', 's_article_prev', 's_article_next', 's_article_related']) x = pick(x, k, true);
    return fill(x, { article_rep_title: T[0], article_rep_simple_date: '2026. 12. 24.', article_rep_category: 'Work', article_rep_category_link: 'list.html', tag_label_rep: tags.slice(0, 4).map(t => `<a href="list.html" rel="tag">${t}</a>`).join(', '), article_rep_desc: body, article_prev_link: 'post.html', article_prev_title: T[2], article_next_link: 'post.html', article_next_title: T[1], comment_group: '<p>댓글 자리 (티스토리에서 표시됩니다)</p>' }); }));
  s = pick(s, 's_tag', o.tags && (x => pick(x, 's_tag_rep', r => tags.map((t, i) => fill(r, { tag_link: 'list.html', tag_name: t, tag_class: 'cloud' + (i % 5 + 1) })).join(''))));
  s = pick(s, 's_guest', o.guest); s = pick(s, 's_paging', !!o.list && (x => pick(x, 's_paging_rep', r => [1, 2, 3].map(n => fill(r, { paging_rep_link: 'href="#"', paging_rep_link_num: n === 1 ? '<span class="selected">1</span>' : n })).join(''))));
  s = fill(s, { title: 'Your Name', page_title: 'Your Name', desc: '그래픽 디자이너의 작업과 기록', blogger: 'Your Name', body_id: id, rss_url: '#', count_total: '12,048', count_today: '37', category_list: cat, search_name: 'search', search_text: '', search_onclick_submit: "location.href='list.html'", guestbook_group: '<div data-tistory-react-app="Comment"><p>방명록 자리 (티스토리에서 표시됩니다)</p></div>', prev_page: '', next_page: 'href="#"', no_more_prev: 'no-more-prev', no_more_next: '' });
  return s.replaceAll('"/category#photo"', '"photo.html"').replaceAll('"/category"', '"list.html"').replaceAll('"/tag"', '"tag.html"').replaceAll('"/guestbook"', '"guest.html"').replaceAll('"/#', '"index.html#').replaceAll('href="/"', 'href="index.html"');
}
// 미리보기에만 붙는 필기체 시안 고르기 (스킨에는 들어가지 않는다)
const fonts = JSON.parse(xml.match(/<name>script-font<\/name>[\s\S]*?<option><!\[CDATA\[(.*?)\]\]>/)[1]);
const picker = `<style>.trial{position:fixed;z-index:99;right:0;top:61%;translate:0 -50%;font:12px/1 "Inter Tight",sans-serif;background:#fff;border:1px solid;border-right:0}.trial button{display:block;width:26px;height:28px;border:0;background:none;color:#0b0b0c;font:inherit;cursor:pointer;padding:0}.trial [aria-pressed=true]{background:#0b0b0c;color:#fff}.trial output{position:absolute;right:34px;top:50%;translate:0 -50%;white-space:nowrap;background:#0b0b0c;color:#fff;padding:7px 10px;opacity:0;transition:opacity .4s;pointer-events:none}.trial.say output{opacity:1}@media(max-width:760px){.trial{top:52%}.trial button{width:30px;height:34px}.trial button:not([aria-pressed=true]){display:none}}</style>
<div class="trial" role="group" aria-label="필기체 시안"><output></output>${fonts.map((f, i) => `<button type="button" data-font="${f.value}" title="${f.label}">${i + 1}</button>`).join('')}</div>
<script>(() => { const box = document.querySelector('.trial'), all = [...box.querySelectorAll('button')], out = box.querySelector('output'); let t;
const set = (b, say) => { document.documentElement.style.setProperty('--script', '"' + b.dataset.font + '","Pretendard Variable",cursive'); all.forEach(o => o.setAttribute('aria-pressed', o === b)); try { sessionStorage.font = b.dataset.font } catch {} dispatchEvent(new Event('resize')); if (say) { out.textContent = b.title; box.classList.add('say'); clearTimeout(t); t = setTimeout(() => box.classList.remove('say'), 1800); } };
let was = new URLSearchParams(location.search).get('font'); try { was ||= sessionStorage.font } catch {} set(all.find(b => b.dataset.font === was) || all[0]); all.forEach((b, i) => b.onclick = () => set(innerWidth > 760 ? b : all[(i + 1) % all.length], true)); })()</script>`;
const W = (n, s) => { s = s.replace(/<\/body>/i, () => picker + '\n</body>'); const left = s.match(/\[##.*?##\]|<\/?s_[\w-]+/g); if (left) console.error(n, 'unresolved:', [...new Set(left)]); fs.writeFileSync(`${out}/${n}.html`, s); };
W('index', render('tt-body-index', {})); W('list', render('tt-body-category', { list: posts, name: 'Index' }));
W('photo', render('tt-body-category', { list: posts.filter(p => p.im), name: 'Photo', style: 'photo' })); W('post', render('tt-body-page', { post: 1 }));
W('tag', render('tt-body-tag', { tags: 1 })); W('guest', render('tt-body-guestbook', { guest: 1 }));

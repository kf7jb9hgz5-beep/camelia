(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var text = function (el) { return el ? el.textContent.trim() : ''; };
  var make = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  var narrow = window.matchMedia('(max-width: 800px)');
  var isHome = document.body.id === 'tt-body-index';
  var list = $('#list');

  // 목록이 두 벌로 나오는 설정이면 한 벌만 남김
  if ($('.from-article', list)) $$('.from-list', list).forEach(function (n) { n.remove(); });
  var items = $$('.item', list);
  items.forEach(function (it) {
    var ph = $('.ph', it);
    if (!$('img', ph)) { ph.classList.add('word'); ph.appendChild(make('span', '', text($('b', it)))); }
  });

  /* ---------- 카테고리: 이름과 글 수만 남김 ---------- */
  (function () {
    var box = $('.cats');
    if (!box || !$('a', box)) return;
    var ul = make('ul');
    $$('a', box).forEach(function (a, i) {
      var n = a.cloneNode(true), li = make('li', a.closest('ul ul ul') ? 'sub' : ''), l = make('a');
      $$('.c_cnt, img', n).forEach(function (x) { x.remove(); });
      l.href = a.getAttribute('href');
      l.appendChild(make('span', '', text(n))); l.appendChild(make('i', '', text($('.c_cnt', a)).replace(/[()]/g, '')));
      li.style.setProperty('--d', i * 30 + 'ms'); li.appendChild(l); ul.appendChild(li);
    });
    box.textContent = ''; box.appendChild(ul);
  })();

  /* ---------- 썸네일 위 미리보기 창 ---------- */
  var peek = $('#peek'), at = null, timer;
  document.body.appendChild(peek);
  function hide() { peek.hidden = true; if (at) at.classList.remove('on'); at = null; }
  function later() { clearTimeout(timer); timer = setTimeout(hide, 140); }
  function show(it) {
    clearTimeout(timer);
    if (at === it) return;
    if (at) at.classList.remove('on');
    at = it; it.classList.add('on');
    peek.href = $('.row', it).href;
    $('.p-cat', peek).textContent = text($('.row span', it));
    $('b', peek).textContent = text($('.row b', it));
    $('time', peek).textContent = text($('time', it));
    $('.p-sum', peek).textContent = text($('.sum', it));
    $('.p-re', peek).textContent = 'comments ' + (text($('.re', it)).replace(/\D/g, '') || 0);
    peek.hidden = false;
    if (narrow.matches) { peek.style.left = peek.style.top = ''; return; }
    var r = $('.ph', it).getBoundingClientRect(), w = peek.offsetWidth, h = peek.offsetHeight;
    var x = r.left + r.width * .55; if (x + w > innerWidth - 12) x = r.right - r.width * .55 - w;
    var y = r.top + Math.min(r.height, innerHeight) * .16;
    peek.style.left = Math.max(12, x) + 'px'; peek.style.top = Math.max(12, Math.min(innerHeight - h - 12, y)) + 'px';
  }
  items.forEach(function (it) {
    var ph = $('.ph', it), touch = false;
    ph.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; });
    ph.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(it); });
    ph.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') later(); });
    // 터치: 첫 탭은 미리보기, 다음 탭은 들어가기
    ph.addEventListener('click', function (e) { if (touch && at !== it) { e.preventDefault(); show(it); } });
    it.addEventListener('focusin', function () { if (!touch) show(it); });
    it.addEventListener('focusout', later);
  });
  peek.addEventListener('pointerenter', function () { clearTimeout(timer); });
  peek.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') later(); });
  window.addEventListener('scroll', function () { if (!narrow.matches) hide(); }, { passive: true });

  /* ==================== 홈 ==================== */
  if (isHome) {
    var home = $('#home'), strips = $('#strips'), layer = {}, spot = {};
    document.body.classList.add('is-home'); home.hidden = false;
    // 버튼은 홈 사진을 확대해 잘라 낸 조각
    home.style.setProperty('--src', 'url("' + $('#field img').src + '")');

    items.forEach(function (it, i) { it.style.setProperty('--d', i * 45 + 'ms'); strips.appendChild(it); });
    var paging = $('.paging'); if (paging) $('#post').appendChild(paging);
    var cats = $('.cats'); if (cats) $('#cat').appendChild(cats);
    ['.about', '.menu', '.search', '.notices'].forEach(function (c, i) { var n = $('#side ' + c); if (n) { n.style.setProperty('--d', i * 60 + 'ms'); $('#me').appendChild(n); } });

    var set = function (k, on) {
      if (on && narrow.matches) Object.keys(layer).forEach(function (o) { if (o !== k && layer[o].classList.contains('open')) set(o, false); });
      layer[k].classList.toggle('open', on); layer[k].inert = !on;
      spot[k].setAttribute('aria-expanded', on);
      home.classList.toggle('busy', !!$('.layer.open', home));
      if (k === 'post' && !on) hide();
    };
    $$('.spot').forEach(function (b) {
      var k = b.dataset.open; spot[k] = b; layer[k] = document.getElementById(k); layer[k].inert = true;
      b.addEventListener('click', function () { set(k, !layer[k].classList.contains('open')); });
    });
    var shut = function () { Object.keys(layer).forEach(function (k) { set(k, false); }); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
    $('#field').addEventListener('click', shut);
    strips.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strips.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    strips.addEventListener('scroll', function () { if (!narrow.matches) hide(); });

    // 이름이 화면 폭을 꽉 채우게
    var fit = function () {
      var n = $('#name'), used;
      n.style.fontSize = '100px';
      used = $$('i, a', n).reduce(function (w, e) { return w + e.offsetWidth; }, 0);
      n.style.fontSize = Math.min(innerHeight * .25, 100 * n.clientWidth / used * .97) + 'px';
    };
    fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
    if (document.fonts) document.fonts.ready.then(fit);
    if (/[?&]page=([2-9]|\d\d)/.test(location.search)) set('post', true);
    return;
  }
  if (items.length) document.body.classList.add('is-index');

  /* ==================== 글 ==================== */
  var toc = $('#toc');
  if (toc) $$('.text h2, .text h3', $('.view.has-note')).forEach(function (h, i) {
    h.id = h.id || 'h' + i;
    var li = make('li'), a = make('a', '', text(h)); a.href = '#' + h.id; li.appendChild(a); toc.appendChild(li);
  });
})();

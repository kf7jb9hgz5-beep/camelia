/* 스킨 스크립트 */
(function () {
  var NEW_DAYS = 7; // 이 날짜 안에 쓴 글에 new 표시가 붙어요
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var text = function (el) { return el ? el.textContent.trim() : ''; };
  var isHome = document.body.id === 'tt-body-index';

  /* ---------- 모바일 목록 열기 ---------- */
  var toggle = $('#sideToggle');
  if (toggle) toggle.addEventListener('click', function () {
    var open = document.body.classList.toggle('side-open');
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? '닫기' : '목록';
  });

  /* ---------- 카테고리를 카세트 트랙리스트로 (A1, A2 … B1, B2) ----------
     하위 카테고리가 있으면 그 카테고리가 한 면, 없는 것끼리는 모아서 한 면 */
  (function () {
    var box = $('#tracks');
    var top = box && $('ul.category_list', box);
    if (!top) return;
    var side = -1, out = document.createDocumentFragment(), loose = null;
    var here = decodeURIComponent(location.pathname).replace(/\/$/, '');

    function newSide() {
      side++;
      var ol = document.createElement('ol');
      ol.className = 'side-list';
      out.appendChild(ol);
      return ol;
    }
    function row(ol, a, label) {
      var li = document.createElement('li');
      var cnt = $('.c_cnt', a), link = document.createElement('a');
      var count = text(cnt).replace(/[()]/g, '');
      var name = a.cloneNode(true);
      $$('.c_cnt, img', name).forEach(function (n) { n.remove(); });
      link.href = a.getAttribute('href');
      [['b', label], ['span', text(name)], ['i', count]].forEach(function (p) {
        var e = document.createElement(p[0]); e.textContent = p[1]; link.appendChild(e);
      });
      if (here !== '' && decodeURIComponent(link.pathname).replace(/\/$/, '') === here) link.setAttribute('aria-current', 'page');
      li.appendChild(link); ol.appendChild(li);
    }
    var letter = function () { return String.fromCharCode(65 + side % 26); };

    var all = $('a.link_tit', box);
    $$(':scope > li', top).forEach(function (li) {
      var a = $(':scope > a', li), subs = $$(':scope ul a', li);
      if (!a) return;
      if (subs.length) {
        loose = null;
        var ol = newSide();
        row(ol, a, letter());
        subs.forEach(function (s, i) { row(ol, s, letter() + (i + 1)); });
      } else {
        if (!loose || loose.children.length >= 6) loose = newSide();
        row(loose, a, letter() + (loose.children.length + 1));
      }
    });
    box.textContent = '';
    if (all) {
      var ol = document.createElement('ol'); ol.className = 'side-all';
      row(ol, all, ''); box.appendChild(ol);
    }
    box.appendChild(out);
  })();

  /* ---------- 목록 제목을 한 글자씩 넓게 펼치기 ---------- */
  $$('.spread').forEach(function (h) {
    var t = text(h);
    if (t.length < 4 || t.length > 14) return;
    h.setAttribute('aria-label', t);
    h.textContent = '';
    Array.from(t).forEach(function (c) {
      var s = document.createElement('span'); s.textContent = c; s.setAttribute('aria-hidden', 'true'); h.appendChild(s);
    });
    h.classList.add('is-spread');
  });

  /* ---------- 썸네일 ---------- */
  var list = $('#list');
  if (list && $('.from-article', list)) $$('.from-list', list).forEach(function (n) { n.remove(); });
  var strips = list ? $$(':scope > .strip', list) : [];

  function info(strip) {
    var g = function (c) { return text($('.strip-info .' + c, strip)); };
    var img = $('img', strip);
    return {
      href: $('.strip-link', strip).getAttribute('href'), title: text($('.strip-title', strip)),
      cat: g('i-cat'), date: g('i-date'), rp: g('i-rp').replace(/\D/g, ''), sum: g('i-sum'), img: img ? img.currentSrc || img.src : ''
    };
  }

  strips.forEach(function (s) {
    var m = info(s).date.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    var age = m ? (Date.now() - new Date(+m[1], m[2] - 1, +m[3])) / 864e5 : /^\d{1,2}:\d{2}/.test(info(s).date) ? 0 : 99;
    if (age > NEW_DAYS) return;
    var b = document.createElement('span'); b.className = 'strip-new'; b.textContent = 'new';
    $('.strip-link', s).appendChild(b);
  });

  /* ---------- 미리보기 창 ---------- */
  var peek = $('#peek'), current = null;
  function hide() {
    if (peek) peek.hidden = true;
    current = null;
    strips.forEach(function (s) { s.classList.remove('on'); });
  }
  function open(s) {
    if (current === s || !peek) return;
    hide(); current = s;
    strips.forEach(function (o) { o.classList.toggle('on', o === s); });
    var d = info(s);
    $('.peek-cat', peek).textContent = d.cat || '분류 없음';
    $('.peek-title', peek).textContent = d.title;
    $('.peek-date', peek).textContent = d.date;
    $('.peek-go', peek).href = d.href;
    $('.peek-sum', peek).textContent = d.sum;
    $('.peek-rp', peek).textContent = '댓글 ' + (d.rp || 0) + '개';
    peek.hidden = false;
    var w = peek.offsetWidth, h = peek.offsetHeight, x, y;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    // 썸네일 옆에 걸치게, 자리가 없으면 왼쪽으로
    var r = $('.strip-pic', s).getBoundingClientRect();
    x = r.left + r.width * .62; y = r.top + 28;
    if (x + w > vw - 16) x = r.right - r.width * .62 - w;
    x = Math.max(16, Math.min(x, vw - w - 16));
    y = Math.max(16, Math.min(y, vh - h - 16));
    peek.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }
  strips.forEach(function (s) {
    var a = $('.strip-link', s), touch = false;
    s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(s); });
    s.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    a.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; });
    a.addEventListener('focus', function () { if (!touch) open(s); });
    a.addEventListener('blur', function () { if (!touch) hide(); });
    // 터치: 첫 탭은 미리보기, 한 번 더 누르면 글로 이동
    a.addEventListener('click', function (e) { if (touch && current !== s) { e.preventDefault(); open(s); } });
  });
  document.addEventListener('click', function (e) { if (current && !e.target.closest('.strip, .peek')) hide(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', function () { if (current) hide(); }, { passive: true });

  /* ---------- 홈: 그림 속 물건을 누르면 창이 뜨고, 다시 누르면 사라짐 ---------- */
  var scene = $('#scene');
  if (isHome && scene) {
    document.body.classList.add('has-scene');
    scene.hidden = false;
    // 사이드바와 글 목록을 각자의 창 안으로 옮김
    [['.tape', 'category'], ['.search', 'search'], ['.notices', 'notice'], ['.menu', 'menu'], ['.count', 'menu'], ['#list', 'list'], ['.paging', 'list']].forEach(function (p) {
      var n = $('.wrap ' + p[0]); if (n) $('#win-' + p[1] + ' .win-in').appendChild(n);
    });
    var top = 10, small = window.matchMedia('(max-width: 820px)'), tip = $('#tip');
    var button = function (k) { return $('.hot[data-win="' + k + '"]'); };
    var set = function (k, on) {
      var w = $('#win-' + k), b = button(k);
      if (on && small.matches) $$('.win').forEach(function (o) { if (o !== w && !o.hidden) set(o.id.slice(4), false); });
      hide(); tip.hidden = true;
      w.hidden = !on; b.setAttribute('aria-expanded', on);
      if (on) { w.style.left = w.style.top = ''; w.style.zIndex = ++top; }
    };
    $$('.hot').forEach(function (b) {
      var k = b.dataset.win;
      b.addEventListener('click', function () { set(k, $('#win-' + k).hidden); });
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        tip.textContent = b.dataset.name; tip.hidden = false;
        tip.style.transform = 'translate(' + (e.clientX + 16) + 'px,' + (e.clientY + 18) + 'px)';
      });
      b.addEventListener('pointerleave', function () { tip.hidden = true; });
    });
    $$('.win').forEach(function (w) {
      var k = w.id.slice(4), bar = $('.bar', w);
      $('.win-x', w).addEventListener('click', function () { set(k, false); button(k).focus({ preventScroll: true }); });
      w.addEventListener('pointerdown', function () { w.style.zIndex = ++top; });
      // 제목 줄을 잡고 창 옮기기
      bar.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        var r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        hide(); bar.setPointerCapture(e.pointerId);
        var move = function (m) {
          w.style.left = Math.max(60 - r.width, Math.min(m.clientX - dx, innerWidth - 60)) + 'px';
          w.style.top = Math.max(0, Math.min(m.clientY - dy, innerHeight - 40)) + 'px';
        };
        var stop = function () { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', stop); bar.removeEventListener('pointercancel', stop); };
        bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var o = $$('.win').filter(function (w) { return !w.hidden; }).sort(function (a, b) { return b.style.zIndex - a.style.zIndex; })[0];
      if (o) { set(o.id.slice(4), false); button(o.id.slice(4)).focus({ preventScroll: true }); }
    });
    // 2쪽부터는 글을 보던 중이니 글 목록 창을 연 채로 시작
    if (/[?&]page=([2-9]|\d\d)/.test(location.search)) set('list', true);
  }

  /* ---------- 글: 목차 ---------- */
  var body = $('#postBody'), toc = $('#toc');
  if (body && toc) {
    var heads = $$('h1, h2, h3', body).filter(function (h) { return text(h); });
    if (heads.length > 1) {
      var ol2 = document.createElement('ol');
      heads.forEach(function (h, i) {
        if (!h.id) h.id = 'h-' + (i + 1);
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = '#' + h.id; a.textContent = text(h);
        if (h.tagName === 'H3') li.className = 'sub';
        li.appendChild(a); ol2.appendChild(li);
      });
      toc.appendChild(ol2); toc.hidden = false;
    }
  }
})();

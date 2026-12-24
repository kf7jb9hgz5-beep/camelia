(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var text = function (el) { return el ? el.textContent.trim() : ''; };
  var narrow = window.matchMedia('(max-width: 760px)');
  var list = $('#list'), items;

  // 목록이 두 벌로 나오는 설정이면 한 벌만 남김
  if (list && $('.from-article', list)) $$('.from-list', list).forEach(function (n) { n.remove(); });
  items = list ? $$('.item', list) : [];
  // 사진이 없는 글은 제목이 곧 그림
  items.forEach(function (it) {
    var ph = $('.ph', it);
    if (!$('img', ph)) { ph.classList.add('word'); ph.textContent = text($('b', it)); }
  });

  /* ---------- 글자를 세로로 길게 늘이기 ---------- */
  function fit() {
    // 홈 이름: 화면 폭에 꽉 차게
    $$('.fit > span').forEach(function (s) {
      s.style.transform = 'none';
      var box = s.parentNode.getBoundingClientRect().width, w = s.offsetWidth;
      s.style.transform = 'scaleX(' + Math.min(box / w, 2) + ')';
    });
    // 제목: 세로로만 늘리고, 늘어난 만큼 아래를 비움
    $$('.title > span, .head > span, .next > span').forEach(function (s) {
      var k = 1.75;
      s.style.transform = 'scaleY(' + k + ')';
      s.style.marginBottom = s.offsetHeight * (k - 1) + 'px';
    });
  }

  /* ---------- 카테고리: 이름만 남겨 줄 세우기 ---------- */
  (function () {
    var box = $('.cats');
    if (!box || !$('a', box)) return;
    var ul = document.createElement('ul');
    $$('a', box).forEach(function (a) {
      var c = text($('.c_cnt', a)).replace(/[()]/g, ''), n = a.cloneNode(true), li = document.createElement('li'), l = document.createElement('a');
      $$('.c_cnt, img', n).forEach(function (x) { x.remove(); });
      l.href = a.getAttribute('href'); l.textContent = text(n);
      if (c) { var s = document.createElement('sup'); s.textContent = c; l.appendChild(s); }
      if (a.closest('ul ul ul')) li.className = 'sub';
      li.appendChild(l); ul.appendChild(li);
    });
    box.textContent = ''; box.appendChild(ul);
  })();

  /* ---------- 홈 ---------- */
  var home = $('#home');
  if (document.body.id === 'tt-body-index' && home) {
    document.body.classList.add('is-home');
    home.hidden = false;

    // [가로%, 세로%, 폭vw] 사진이 내려앉을 자리
    var wide = [[59, 17, 14], [70.5, 36, 8.5], [77, 47.5, 9.5], [84.5, 39, 6.5], [7, 40, 10], [15.5, 55.5, 6.5], [4.5, 63, 7.5], [47.5, 63, 9], [55, 75, 6.5], [80, 68, 11.5], [31, 30, 5.5], [27, 76, 8], [88, 22, 6], [72, 80, 5]];
    var tall = [[52, 20, 34], [70, 33, 22], [5, 27, 24], [22, 36, 18], [60, 49, 20], [74, 57, 24], [8, 54, 28], [28, 66, 20], [48, 72, 30], [4, 75, 20], [78, 78, 18], [40, 44, 14], [80, 24, 15], [24, 84, 18]];
    var tilt = [0, 0, -4, 0, 3, 0, 0, -2, 0, 5, 0, 0, 0, -6];
    var layer = { cat: $('#cat'), post: $('#post'), me: $('#me') };
    var spot = {};

    items.forEach(function (it, i) {
      it.classList.add('bit', 'w' + i % 5);
      it.style.setProperty('--d', i * 38 + 'ms');
      layer.post.appendChild(it);
    });
    var paging = $('.paging'); if (paging) layer.post.appendChild(paging);
    var cats = $('.cats'); if (cats) layer.cat.appendChild(cats);
    $$('.cats li').forEach(function (li, i) { li.classList.add('bit'); li.style.setProperty('--d', i * 28 + 'ms'); });
    ['.about', '.search', '.notices', '.count'].forEach(function (c, i) {
      var n = $('.parts ' + c); if (!n) return;
      n.classList.add('bit'); n.style.setProperty('--d', i * 60 + 'ms'); layer.me.appendChild(n);
    });

    var place = function () {
      var slots = narrow.matches ? tall : wide;
      items.forEach(function (it, i) {
        if (it.dataset.moved) return;
        var p = slots[i % slots.length], lap = Math.floor(i / slots.length) * 5;
        it.style.left = p[0] + lap + '%'; it.style.top = p[1] - lap + '%'; it.style.width = p[2] + 'vw';
        it.style.setProperty('--r', tilt[i % tilt.length] + 'deg');
      });
      // 닫혀 있을 때 숨어드는 곳은 눌렀던 눈
      Object.keys(layer).forEach(function (k) {
        var r = spot[k].getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        $$('.bit', layer[k]).forEach(function (b) {
          var l = b.offsetLeft, t = b.offsetTop, o = b.offsetParent;
          while (o && o !== home) { l += o.offsetLeft; t += o.offsetTop; o = o.offsetParent; }
          b.style.setProperty('--x', x - l - b.offsetWidth / 2 + 'px'); b.style.setProperty('--y', y - t - b.offsetHeight / 2 + 'px');
        });
      });
    };

    var set = function (k, on) {
      if (on && narrow.matches) Object.keys(layer).forEach(function (o) { if (o !== k) set(o, false); });
      layer[k].classList.toggle('open', on);
      layer[k].inert = !on;
      spot[k].setAttribute('aria-expanded', on);
      if (!on) quiet();
    };

    $$('.spot').forEach(function (b) {
      var at = (b.dataset.at || '50,50').split(','), k = b.dataset.open;
      b.style.left = parseFloat(at[0]) + '%'; b.style.top = parseFloat(at[1]) + '%';
      spot[k] = b; layer[k].inert = true;
      b.addEventListener('click', function () { set(k, !layer[k].classList.contains('open')); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') Object.keys(layer).forEach(function (k) { set(k, false); }); });

    // 사진에 닿으면 나머지는 흐려지고, 아래 괄호 안에 글 정보가 뜸
    var say = $('#say');
    var tell = function (it) {
      items.forEach(function (o) { o.classList.toggle('on', o === it); });
      home.classList.add('looking');
      say.textContent = '';
      [['b', text($('b', it))], ['span', text($('.sum', it))], ['i', text($('.row span', it)) + '  ' + text($('time', it))]].forEach(function (p) {
        var e = document.createElement(p[0]); e.textContent = p[1]; say.appendChild(e);
      });
    };
    var quiet = function () { home.classList.remove('looking'); items.forEach(function (o) { o.classList.remove('on'); }); };

    var top = 5;
    items.forEach(function (it) {
      var touch = false, drag = null, moved = false;
      it.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !drag) tell(it); });
      it.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !drag) quiet(); });
      it.addEventListener('focusin', function () { if (!touch) tell(it); });
      it.addEventListener('focusout', quiet);
      it.addEventListener('dragstart', function (e) { e.preventDefault(); });
      // 끌어서 마음대로 다시 놓기
      it.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        touch = e.pointerType !== 'mouse'; moved = false; it.style.zIndex = ++top;
        drag = { x: e.clientX, y: e.clientY, l: it.offsetLeft, t: it.offsetTop, id: e.pointerId };
      });
      it.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        if (!moved) { moved = true; it.setPointerCapture(drag.id); it.classList.add('drag'); it.dataset.moved = 1; }
        it.style.left = drag.l + dx + 'px'; it.style.top = drag.t + dy + 'px';
      });
      var drop = function () { if (drag && moved) place(); drag = null; it.classList.remove('drag'); };
      it.addEventListener('pointerup', drop); it.addEventListener('pointercancel', drop);
      it.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); moved = false; return; }
        if (touch && !it.classList.contains('on')) { e.preventDefault(); tell(it); } // 터치: 첫 탭은 보기, 다음 탭은 들어가기
      });
    });
    // 빈 곳을 누르면 미리보기부터, 그다음 열린 것들이 닫힘
    home.addEventListener('click', function (e) {
      if (e.target.closest('.spot, .bit, .paging, .name')) return;
      if (home.classList.contains('looking')) quiet();
      else Object.keys(layer).forEach(function (k) { set(k, false); });
    });

    var ready = function () { fit(); place(); };
    ready(); window.addEventListener('load', ready); window.addEventListener('resize', ready);
    if (document.fonts) document.fonts.ready.then(ready);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      home.classList.add('live');
      if (/[?&]page=([2-9]|\d\d)/.test(location.search)) set('post', true);
    }); });
    return;
  }

  /* ---------- 목록: 왼쪽은 색인, 오른쪽은 쌓인 사진 더미 ---------- */
  if (items.length) {
    document.body.classList.add('is-index');
    var R = [-7, 5, -3, 9, -11, 4, -5, 12, 2, -8], z = items.length;
    items.forEach(function (it, i) {
      var ph = $('.ph', it);
      ph.style.setProperty('--r', R[i % R.length] + 'deg');
      ph.style.setProperty('--px', (i * 37 % 60) - 26 + '%');
      ph.style.setProperty('--py', (i * 53 % 74) - 38 + '%');
      ph.style.zIndex = items.length - i;
      var up = function () { ph.style.zIndex = ++z; items.forEach(function (o) { o.classList.toggle('on', o === it); }); };
      $('.row', it).addEventListener('pointerenter', up);
      $('.row', it).addEventListener('focus', up);
      ph.addEventListener('pointerenter', function () { items.forEach(function (o) { o.classList.toggle('on', o === it); }); });
    });
    items[0].classList.add('on');
  }
  fit(); window.addEventListener('resize', fit);
  if (document.fonts) document.fonts.ready.then(fit);
})();

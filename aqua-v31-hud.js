/* Aqua Life 3D · v31.2 Combat HUD Declutter (sidecar: chỉ đọc DOM HUD, không đụng save/combat/canvas).
   Tắt nhanh để so sánh: thêm ?hud=0 vào URL. */
(function () {
  'use strict';
  if (window.AquaHUD || /[?&]hud=0/.test(location.search)) return;

  var D = document, W = window;
  var BAR_W = 52, GAP_Y = 18;
  var ELEM = { '💧': '#4fc3f7', '✨': '#ffe082', '🌿': '#69d67a', '🔥': '#ff7043',
               '⚡': '#ffee58', '🗿': '#bcaaa4', '☠': '#ba68c8', '🌑': '#9575cd' };

  var css = [
    '[data-aqh="btn"]{visibility:hidden!important;pointer-events:none!important}',
    '[data-aqh="plate"]{opacity:0!important}',
    '[data-aqh="gauge"]{scale:.85;transform-origin:top center}',
    '[data-aqh="sp"]{white-space:nowrap!important}',
    '[data-aqh="fct"]{z-index:30!important;pointer-events:none!important;white-space:nowrap!important;',
    ' text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 2px 4px #000!important}',
    '#aqh{position:fixed;left:0;top:0;width:0;height:0;z-index:25;font-family:system-ui,sans-serif}',
    '#aqh .off,#aqh-micro .off{display:none!important}',
    '#aqh-bar{position:fixed;display:flex;flex-wrap:nowrap;gap:4px;box-sizing:border-box;',
    ' left:calc(6px + env(safe-area-inset-left));right:calc(6px + env(safe-area-inset-right))}',
    '#aqh-bar button{flex:1 1 0;min-width:40px;height:42px;padding:0 2px;border-radius:10px;',
    ' border:1px solid #35566a;background:#0b1c28;color:#fff;font:700 12px system-ui,sans-serif;',
    ' white-space:nowrap;overflow:hidden;touch-action:manipulation}',
    '#aqh-boss,#aqh-dock{position:fixed;box-sizing:border-box;pointer-events:none;color:#fff;',
    ' background:rgba(6,18,28,.82);border-radius:8px;padding:3px 8px;left:calc(6px + env(safe-area-inset-left))}',
    '#aqh-boss{right:calc(6px + env(safe-area-inset-right));font-size:11px}',
    /* chừa 72px bên phải cho nút Parry ở bước 2 */
    '#aqh-dock{right:calc(72px + env(safe-area-inset-right));font-size:11px;line-height:17px}',
    '#aqh-dock div,#aqh-boss div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#aqh-boss i{display:block;height:5px;margin-top:2px;background:#333;border-radius:3px;overflow:hidden}',
    '#aqh-boss i.t{height:3px}',
    '#aqh-boss b{display:block;height:100%;background:#ff625c}#aqh-boss i.t b{background:#fff}',
    '#aqh-micro{position:fixed;left:0;top:0;width:0;height:0;z-index:1;pointer-events:none}',
    '.aqh-m{position:absolute;width:' + BAR_W + 'px;opacity:.78}',
    '.aqh-m i{display:block;position:relative;height:5px;background:rgba(0,0,0,.65);border-radius:3px;overflow:hidden}',
    '.aqh-m i.t{height:3px;margin-top:1px}',
    '.aqh-m b,.aqh-m u{position:absolute;left:0;top:0;bottom:0}',
    '.aqh-m u{bottom:auto;height:2px;background:#aeefff}',
    '.aqh-m s{position:absolute;left:-9px;top:-1px;width:6px;height:6px;border-radius:50%}',
    '.aqh-m.act,.aqh-m.tgt{opacity:1}',
    '.aqh-m.act i:first-of-type{outline:2px solid #ffd54f}',
    '.aqh-m.tgt i:first-of-type{outline:2px solid #ff5252}',
    '.aqh-m.tgt:after{content:"▼";position:absolute;left:21px;top:-13px;font-size:10px;color:#ff5252;text-shadow:0 0 2px #000}'
  ].join('');

  function el(tag, id, parent) {
    var n = D.createElement(tag);
    if (id) n.id = id;
    if (parent) parent.appendChild(n);
    return n;
  }
  el('style', 'aqh-style', D.head).textContent = css;
  var root = el('div', 'aqh', D.body);
  var bar = el('div', 'aqh-bar', root);
  var boss = el('div', 'aqh-boss', root);
  var dock = el('div', 'aqh-dock', root);
  var micro = el('div', 'aqh-micro', D.body);
  [bar, boss, dock, micro].forEach(function (n) { n.classList.add('off'); });
  var bossText = el('div', '', boss);
  var bossHp = el('b', '', el('i', '', boss));
  var bossTough = el('i', '', boss); bossTough.className = 't';
  var bossToughFill = el('b', '', bossTough);
  var foeLine = el('div', '', dock), allyLine = el('div', '', dock);

  var on = false, raf = 0, timer = 0, dead = false;
  var btns = {}, proxies = {}, plates = [], spRow = null, gauge = null;
  var lastAlly = null, lastHit = null, maxFoes = 0, lastRead = 0, recent = [], seq = 0;
  var cache = new WeakMap();

  /* ---------- Tiện ích ---------- */
  function mine(n) { return root.contains(n) || micro.contains(n); }
  function setText(n, t) { if (n.textContent !== t) n.textContent = t; }
  function mark(n, v) { if (n && n.getAttribute('data-aqh') !== v) n.setAttribute('data-aqh', v); }
  function shown(n) {
    if (!n || !n.isConnected || !n.getClientRects().length) return false;
    if (n.style.display === 'none' || n.style.visibility === 'hidden') return false;
    var r = n.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    for (var p = n.parentElement; p && p !== D.body; p = p.parentElement) {
      var s = getComputedStyle(p);
      if (s.visibility === 'hidden' || +s.opacity === 0) return false;
    }
    return true;
  }
  function textNodes(base) {
    var w = D.createTreeWalker(base, NodeFilter.SHOW_TEXT), out = [], n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) out.push(n);
    return out;
  }
  function rgb(c) {
    var m = String(c).match(/[\d.]+/g);
    return m ? { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 } : { r: 0, g: 0, b: 0, a: 0 };
  }

  /* ---------- Toolbar: nút proxy, nút gốc giữ nguyên chỗ và listener ---------- */
  var KEYS = [
    ['auto', /^AUTO/i], ['speed', /^[x×]\s?\d/i], ['pause', /^[⏸▶⏯❚‖|]/], ['log', /^LOG$/i],
    ['cam', /(Sau vai|Góc ngang)$/i], ['home', /Về hồ$/i], ['close', /^[×✕✖]$/]
  ];
  function findButtons() {
    var found = {};
    textNodes(D.body).forEach(function (t) {
      var p = t.parentElement;
      if (!p || mine(p)) return;
      var b = p.closest('button,[role="button"]') || p;
      var label = b.textContent.trim();
      if (label.length > 14) return;
      KEYS.forEach(function (k) {
        if (!found[k[0]] && k[1].test(label) && shown(b)) found[k[0]] = b;
      });
    });
    return found;
  }
  function tap(target) {
    if (!target) return;
    target.click();
  }
  ['auto', 'speed', 'pause', 'log', 'cam', 'home'].forEach(function (key) {
    var p = el('button', '', bar);
    p.type = 'button';
    p.addEventListener('click', function (e) {
      e.stopPropagation();
      tap(key === 'home' ? (btns.home || btns.close) : btns[key]);
      setTimeout(scan, 60);
    });
    proxies[key] = p;
  });
  function syncBar() {
    Object.keys(proxies).forEach(function (key) {
      var src = key === 'home' ? (btns.home || btns.close) : btns[key], p = proxies[key];
      p.classList.toggle('off', !src);
      if (!src) return;
      var label = src.textContent.trim();
      if (key === 'home') label = 'Về hồ';
      if (key === 'cam') label = /Góc ngang/i.test(label) ? 'Ngang' : 'Sau vai';
      setText(p, label);
      var s = getComputedStyle(src);
      p.style.background = rgb(s.backgroundColor).a > 0.3 ? s.backgroundColor : '';
      p.style.color = s.color;
    });
    Object.keys(btns).forEach(function (k) { mark(btns[k], 'btn'); });
  }

  /* ---------- Nhận diện thẻ máu, hàng SP, Action Gauge ---------- */
  function tracksOf(box) {
    var list = [];
    box.querySelectorAll('*').forEach(function (n) {
      var h = n.offsetHeight;
      if (h >= 2 && h <= 12 && n.offsetWidth >= 40 && !n.textContent.trim() &&
          !list.some(function (t) { return t.contains(n); })) list.push(n);
    });
    return list;
  }
  function findPlates() {
    var out = [];
    textNodes(D.body).forEach(function (t) {
      if (!/(^|\s)L\s?\d+(\s|$)/.test(t.nodeValue)) return;
      for (var p = t.parentElement, i = 0; p && p !== D.body && i < 5; p = p.parentElement, i++) {
        if (mine(p)) return;
        var pos = getComputedStyle(p).position;
        if ((pos === 'absolute' || pos === 'fixed') && p.offsetWidth >= 60 &&
            p.offsetWidth <= 260 && p.offsetHeight <= 140 && tracksOf(p).length) {
          if (out.indexOf(p) < 0) out.push(p);
          return;
        }
      }
    });
    return out;
  }
  function findSp() {
    var best = null;
    textNodes(D.body).forEach(function (t) {
      if (best || !/Lượt\s*\d*/i.test(t.nodeValue)) return;
      for (var p = t.parentElement, i = 0; p && p !== D.body && i < 4; p = p.parentElement, i++) {
        if (/SP/.test(p.textContent) && p.offsetHeight < 70 && shown(p)) { best = p; return; }
      }
    });
    return best;
  }
  function findGauge() {
    var all = D.body.querySelectorAll('div,ul,ol');
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (mine(n) || n.childElementCount < 4 || n.childElementCount > 14) continue;
      var r = n.getBoundingClientRect();
      if (r.top > 140 || r.height < 30 || r.height > 100) continue;
      var chips = Array.prototype.every.call(n.children, function (c) {
        var s = c.textContent.trim();
        return s.length <= 14 && /[\uD800-\uDFFF\u2600-\u27BF]/.test(s) && c.tagName !== 'BUTTON';
      });
      if (chips) return n;
    }
    return null;
  }

  /* ---------- Đọc dữ liệu từ thẻ gốc ---------- */
  function fillsOf(track) {
    var tw = track.getBoundingClientRect().width || 1;
    var kids = Array.prototype.map.call(track.children, function (c) {
      var col = rgb(getComputedStyle(c).backgroundColor);
      return { ratio: Math.min(1, c.getBoundingClientRect().width / tw), col: col,
               vivid: col.a > 0 && col.b < Math.max(col.r, col.g) - 60 };
    });
    var main = kids.filter(function (k) { return k.vivid; })[0] ||
               kids.slice().sort(function (a, b) { return b.ratio - a.ratio; })[0];
    var other = kids.filter(function (k) { return k !== main; })[0];
    return main ? { hp: main.ratio, shield: other ? other.ratio : 0, col: main.col } : null;
  }
  function read(p) {
    var tr = tracksOf(p);
    if (!tr.length) return null;
    var hp = fillsOf(tr[0]);
    if (!hp) return null;
    var tough = tr[1] ? fillsOf(tr[1]) : null;
    var split = tr[0].getBoundingClientRect().top, head = [], foot = [];
    textNodes(p).forEach(function (t) {
      var range = D.createRange();
      range.selectNodeContents(t);
      (range.getBoundingClientRect().top < split ? head : foot).push(t.nodeValue.trim());
    });
    var line = head.join(' ');
    var m = line.match(/^(.*?)\s*L\s?(\d+)\s*(.*)$/) || [0, line, '?', ''];
    var icon = Object.keys(ELEM).filter(function (k) { return m[1].indexOf(k) === 0; })[0] || '';
    var s = getComputedStyle(p), bc = rgb(s.borderTopColor), cls = String(p.className);
    var strong = parseFloat(s.borderTopWidth) >= 1 && bc.a > 0.75;
    var old = cache.get(p);
    var d = {
      el: p, icon: icon, name: m[1].replace(icon, '').replace(/^\uFE0F/, '').trim(), lv: m[2],
      weak: m[3], status: foot.join(''), hp: hp.hp, shield: hp.shield,
      tough: tough ? tough.hp : null,
      foe: old ? old.foe : (!!tough || hp.col.r > hp.col.g + 80),
      act: /\b(active|current|acting)\b/i.test(cls) || (strong && bc.r > 200 && bc.g > 160 && bc.b < 150),
      tgt: /\b(target|targeted|selected)\b/i.test(cls) || (strong && bc.r > 200 && bc.g < 130),
      m: old ? old.m : makeMicro()
    };
    if (old && d.foe && d.hp < old.hp - 0.001) lastHit = p;
    cache.set(p, d);
    return d;
  }
  function makeMicro() {
    var n = el('div', '', micro);
    n.className = 'aqh-m';
    n.innerHTML = '<s></s><i><b></b><u></u></i><i class="t"><b></b></i>';
    return n;
  }
  function paint(d) {
    var q = d.m.children, hp = q[1].children[0], sh = q[1].children[1];
    q[0].style.background = ELEM[d.icon] || '#ccc';
    hp.style.width = d.hp * 100 + '%';
    hp.style.background = d.foe ? '#ff625c' : '#55e08a';
    sh.style.width = d.shield * 100 + '%';
    q[2].classList.toggle('off', d.tough === null);
    q[2].children[0].style.width = (d.tough || 0) * 100 + '%';
    q[2].children[0].style.background = '#fff';
    d.m.classList.toggle('act', d.act);
    d.m.classList.toggle('tgt', d.tgt && !d.act);
  }
  function summary(d, foe) {
    var t = (foe ? '🎯 ' : '▶ ') + d.icon + d.name + ' · Lv' + d.lv + ' · HP ' + Math.ceil(d.hp * 100) + '%';
    if (foe && d.weak) t += ' · Yếu ' + d.weak;
    if (!foe && d.shield > 0.005) t += ' · Khiên ' + Math.round(d.shield * 100) + '%';
    if (d.status) t += ' · ' + d.status;
    return t;
  }
  function isBoss(d) {
    return /boss|trùm|👑/i.test(d.name + d.weak) || maxFoes === 1;
  }

  /* ---------- Bố cục mỗi khung hình ---------- */
  function layout(now) {
    var data = [], fresh = now - lastRead > 120;
    plates.forEach(function (p) {
      var d = fresh ? read(p) : cache.get(p);
      if (!d) { p.removeAttribute('data-aqh'); return; } /* không đọc được thì giữ thẻ gốc */
      var alive = shown(p) && p.style.opacity !== '0';
      d.m.classList.toggle('off', !alive);
      mark(p, 'plate');
      if (alive) { data.push(d); if (fresh) paint(d); }
    });
    if (fresh) lastRead = now;

    var g = gauge && shown(gauge) ? gauge.getBoundingClientRect() : null;
    var barTop = g ? g.bottom + 4 : 56;
    bar.style.top = barTop + 'px';
    var top = barTop + 46;

    var foes = data.filter(function (d) { return d.foe; });
    maxFoes = Math.max(maxFoes, foes.length);
    var b = foes.length && maxFoes > 0 ? foes.filter(isBoss)[0] : null;
    boss.classList.toggle('off', !b);
    if (b) {
      boss.style.top = top + 'px';
      setText(bossText, b.icon + ' ' + b.name + ' · HP ' + Math.ceil(b.hp * 100) + '%' + (b.weak ? ' · Yếu ' + b.weak : ''));
      bossHp.style.width = b.hp * 100 + '%';
      bossTough.classList.toggle('off', b.tough === null);
      bossToughFill.style.width = (b.tough || 0) * 100 + '%';
      top = boss.getBoundingClientRect().bottom + 4;
    }

    var act = data.filter(function (d) { return d.act && !d.foe; })[0];
    if (act) lastAlly = act.el;
    var ally = act || data.filter(function (d) { return d.el === lastAlly; })[0] ||
               data.filter(function (d) { return !d.foe; })[0];
    var foe = foes.filter(function (d) { return d.tgt; })[0] ||
              foes.filter(function (d) { return d.el === lastHit; })[0] || foes[0];
    setText(foeLine, foe ? summary(foe, true) : '');
    setText(allyLine, ally ? summary(ally, false) : '');
    dock.classList.toggle('off', !data.length);
    var spTop = spRow && shown(spRow) ? spRow.getBoundingClientRect().top : innerHeight - 200;
    var dockTop = spTop - (dock.offsetHeight || 40) - 6;
    dock.style.top = dockTop + 'px';

    var minY = top + 14, maxY = dockTop - 14;
    var pos = data.map(function (d) {
      var r = d.el.getBoundingClientRect();
      return { d: d, x: Math.max(12, Math.min(innerWidth - BAR_W - 4, r.left + r.width / 2 - BAR_W / 2)),
               y: Math.max(minY, Math.min(maxY, r.top + 4)) };
    }).sort(function (a, c) { return a.y - c.y; });
    function near(a, c) { return Math.abs(a.x - c.x) < BAR_W + 12; }
    var i, j;
    for (i = 1; i < pos.length; i++)
      for (j = 0; j < i; j++)
        if (near(pos[i], pos[j]) && Math.abs(pos[i].y - pos[j].y) < GAP_Y) pos[i].y = pos[j].y + GAP_Y;
    for (i = pos.length - 1; i >= 0; i--) {
      pos[i].y = Math.min(pos[i].y, maxY);
      for (j = i + 1; j < pos.length; j++)
        if (near(pos[i], pos[j]) && pos[j].y - pos[i].y < GAP_Y) pos[i].y = pos[j].y - GAP_Y;
    }
    var o = micro.getBoundingClientRect();
    pos.forEach(function (q) {
      q.d.m.style.transform = 'translate(' + Math.round(q.x - o.left) + 'px,' + Math.round(q.y - o.top) + 'px)';
    });
  }

  /* ---------- Floating Combat Text ---------- */
  function fct(n) {
    if (!on || n.nodeType !== 1 || !n.isConnected || mine(n)) return;
    var t = n.textContent.trim();
    if (!t || t.length > 24 || !/\d|Khiên|Khắc|ATK|DEF|SPD|Né|Hụt|↑|↓/.test(t)) return;
    if (n.closest('button,[data-aqh="plate"],[data-aqh="sp"]') || n.querySelector('button')) return;
    var pos = getComputedStyle(n).position;
    if (pos !== 'absolute' && pos !== 'fixed') return;
    var now = performance.now(), r = n.getBoundingClientRect();
    recent = recent.filter(function (o) { return now - o.t < 800; });
    var dx = [0, 16, -16, 9, -9][seq++ % 5], x = r.left + dx, y = r.top, tries = 0;
    function hit(o) { return Math.abs(o.x - x) < (o.w + r.width) / 2 + 4 && Math.abs(o.y - y) < o.h; }
    while (tries++ < 8 && recent.some(hit)) y -= r.height + 2;
    var minY = bar.getBoundingClientRect().bottom + 4;
    if (y < minY) y = minY + (seq % 4) * (r.height + 2);
    recent.push({ x: x, y: y, w: r.width, h: r.height, t: now });
    mark(n, 'fct');
    n.style.marginLeft = dx + 'px';
    n.style.marginTop = Math.round(y - r.top) + 'px';
  }
  var mo = new MutationObserver(function (list) {
    try { list.forEach(function (m) { m.addedNodes.forEach(fct); }); } catch (e) { fail(e); }
  });
  mo.observe(D.body, { childList: true, subtree: true });

  /* ---------- Vòng đời ---------- */
  function modalOpen() {
    var stack = D.elementsFromPoint(innerWidth / 2, innerHeight * 0.45);
    return stack.some(function (n) {
      if (mine(n) || n === D.body || n === D.documentElement || n.tagName === 'CANVAS') return false;
      var r = n.getBoundingClientRect(), s = getComputedStyle(n);
      if (s.pointerEvents === 'none') return false;
      return r.width > innerWidth * 0.6 && r.height > innerHeight * 0.3 &&
             (rgb(s.backgroundColor).a > 0.3 || s.backgroundImage !== 'none');
    });
  }
  function leave() {
    on = false;
    cancelAnimationFrame(raf);
    D.querySelectorAll('[data-aqh]').forEach(function (n) { n.removeAttribute('data-aqh'); });
    [bar, boss, dock, micro].forEach(function (n) { n.classList.add('off'); });
  }
  function scan() {
    if (dead) return;
    try {
      var found = findButtons();
      if (!found.auto || !found.log || modalOpen()) {
        if (on) leave();
        if (!found.auto) { micro.textContent = ''; cache = new WeakMap(); maxFoes = 0; lastAlly = lastHit = null; }
        return;
      }
      btns = found;
      plates.forEach(function (p) {
        var d = cache.get(p);
        if (d && !p.isConnected) d.m.remove();
      });
      plates = findPlates();
      spRow = findSp(); mark(spRow, 'sp');
      gauge = gauge && gauge.isConnected ? gauge : findGauge(); mark(gauge, 'gauge');
      /* đặt micro-bar cùng lớp với thẻ gốc để FCT nổi lên trên */
      var host = plates[0] && plates[0].parentElement;
      if (host && micro.parentElement !== host) host.insertBefore(micro, host.firstChild);
      if (!micro.isConnected) D.body.appendChild(micro);
      syncBar();
      bar.classList.remove('off');
      micro.classList.remove('off');
      if (!on) { on = true; lastRead = 0; loop(performance.now()); }
    } catch (e) { fail(e); }
  }
  function loop(now) {
    if (!on) return;
    try { layout(now); } catch (e) { fail(e); return; }
    raf = requestAnimationFrame(loop);
  }
  function fail(e) { /* có lỗi: trả lại HUD gốc */
    dead = true;
    clearInterval(timer);
    mo.disconnect();
    leave();
    console.warn('[AquaHUD] tắt, dùng HUD gốc:', e);
  }

  timer = setInterval(scan, 300);
  W.AquaHUD = {
    debug: function () {
      return { on: on, dead: dead, buttons: Object.keys(btns), plates: plates.length, sp: !!spRow, gauge: !!gauge };
    }
  };
})();
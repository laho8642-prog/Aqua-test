/* Aqua Life 3D · v31.2.2 Combat HUD Declutter (sidecar IIFE: không đụng save/combat/WebGL).
   Đã vá: (1) bỏ double-dispatch trong tap(), (2) nới modalOpen() tránh false-positive lớp nền gradient/pointer-events:none,
   (3) nút toolbar 1 hàng gọn 360px (không cắt "Sau vai"), (4) giữ Boss Bar cả khi Boss triệu hồi đệ,
   (5) hỗ trợ FCT tiếng Việt (CHÁY/ĐỘC/VỠ GIÁP/KÉO LƯỢT/PHỐI HỢP...), (6) tạm dừng RAF khi ẩn tab,
   (7) badge chẩn đoán siêu nhỏ "v31.2.1 · N" để xác nhận script đã nạp và đang chạy.
   Tắt nhanh để so sánh: thêm ?hud=0 vào URL. */
(function () {
  'use strict';
  if (window.AquaHUD || /[?&]hud=0/.test(location.search)) return;

  var VERSION = '31.2.2';
  var D = document, W = window;
  var BAR_W = 54, GAP_Y = 18;
  var ELEM = {
    '💧': '#4fc3f7',
    '✨': '#ffe082',
    '🌿': '#69d67a',
    '🔥': '#ff7043',
    '⚡': '#ffee58',
    '🗿': '#bcaaa4',
    '🪨': '#bcaaa4',
    '☠': '#ba68c8',
    '🌑': '#9575cd',
    '🌙': '#9575cd',
    '🦴': '#d7ccc8',
    '🐉': '#ffb74d',
    '🔮': '#ce93d8',
    '🌀': '#80deea'
  };

  var css = [
    '[data-aqh="btn"]{visibility:hidden!important;pointer-events:none!important}',
    '[data-aqh="plate"]{opacity:0!important}',
    '[data-aqh="gauge"]{-webkit-transform:scale(.86);transform:scale(.86);-webkit-transform-origin:top center;transform-origin:top center}',
    '[data-aqh="sp"]{white-space:nowrap!important}',
    '[data-aqh="fct"]{z-index:32!important;pointer-events:none!important;white-space:nowrap!important;',
    'text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 2px 4px rgba(0,0,0,.9)!important}',
    '#aqh{position:fixed;left:0;top:0;width:0;height:0;z-index:26;font-family:system-ui,-apple-system,sans-serif;pointer-events:none}',
    '#aqh .off,#aqh-micro .off{display:none!important}',
    '#aqh-bar{position:fixed;display:flex;flex-wrap:nowrap;align-items:center;gap:4px;box-sizing:border-box;pointer-events:auto;',
    'left:calc(6px + env(safe-area-inset-left,0px));right:calc(6px + env(safe-area-inset-right,0px))}',
    '#aqh-bar button{flex:1 1 0;min-width:38px;height:40px;padding:0 4px;border-radius:10px;',
    'border:1px solid #35566a;background:rgba(11,28,40,.92);color:#eef8fc;font:700 11px/1 system-ui,-apple-system,sans-serif;',
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#aqh-bar button[data-k="speed"],#aqh-bar button[data-k="pause"],#aqh-bar button[data-k="log"]{flex:0.8 1 0;min-width:38px}',
    '#aqh-bar button[data-k="cam"]{flex:1.25 1 0;min-width:54px}',
    '#aqh-bar button[data-k="home"]{flex:1.05 1 0;min-width:48px}',
    '#aqh-boss,#aqh-dock{position:fixed;box-sizing:border-box;pointer-events:none;color:#f3fbff;',
    'background:rgba(6,18,28,.84);border:1px solid rgba(103,217,238,.25);border-radius:8px;padding:4px 8px;',
    'left:calc(6px + env(safe-area-inset-left,0px));right:calc(6px + env(safe-area-inset-right,0px))}',
    /* Bước 2: khi gắn nút Parry bên phải, đổi #aqh-dock right thành calc(72px + env(safe-area-inset-right,0px)) */
    '#aqh-boss{font-size:11px;line-height:14px;border-color:rgba(255,104,96,.42)}',
    '#aqh-dock{font-size:10px;line-height:13px;padding:3px 8px;background:rgba(6,18,28,.6)}',
    '#aqh-dock div,#aqh-boss div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#aqh-boss i{display:block;height:5px;margin-top:2px;background:rgba(255,255,255,.16);border-radius:3px;overflow:hidden}',
    '#aqh-boss i.t{height:3px;margin-top:2px}',
    '#aqh-boss b{display:block;height:100%;background:#ff625c}#aqh-boss i.t b{background:#e9f6ff}',
    '#aqh-micro{position:fixed;left:0;top:0;width:0;height:0;z-index:2;pointer-events:none}',
    '.aqh-m{position:absolute;left:0;top:0;width:' + BAR_W + 'px;opacity:.82;will-change:transform}',
    '.aqh-m i{display:block;position:relative;height:5px;background:rgba(0,0,0,.7);border-radius:3px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.6)}',
    '.aqh-m i.t{height:3px;margin-top:1px}',
    '.aqh-m b,.aqh-m u{position:absolute;left:0;top:0;bottom:0}',
    '.aqh-m u{bottom:auto;height:2px;background:#aeefff}',
    '.aqh-m s{position:absolute;left:-9px;top:-1px;width:6px;height:6px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.8)}',
    '.aqh-m.aqh-act,.aqh-m.aqh-tgt{opacity:1}',
    '.aqh-m.aqh-act i:first-of-type{outline:2px solid #ffd54f;outline-offset:0}',
    '.aqh-m.aqh-tgt i:first-of-type{outline:2px solid #ff5252;outline-offset:0}',
    '.aqh-m.aqh-tgt:after{content:"\\25BC";position:absolute;left:' + Math.round(BAR_W / 2 - 5) + 'px;top:-13px;font-size:10px;color:#ff5252;text-shadow:0 0 3px #000}',
    '#aqh-tag{position:fixed;right:calc(8px + env(safe-area-inset-right,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));',
    'z-index:27;pointer-events:none;font:700 9px/1 system-ui,sans-serif;padding:3px 6px;border-radius:999px;',
    'color:#7fe8f5;background:rgba(4,16,24,.72);border:1px solid rgba(103,217,238,.28);opacity:.85}',
    '#aqh-tag.err{color:#ffd0ce;border-color:rgba(255,98,92,.6)}'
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
  var tag = el('div', 'aqh-tag', root);
  var micro = el('div', 'aqh-micro', D.body);
  [bar, boss, dock, micro, tag].forEach(function (n) { n.classList.add('off'); });

  var bossText = el('div', '', boss);
  var bossHp = el('b', '', el('i', '', boss));
  var bossTough = el('i', '', boss);
  bossTough.className = 't';
  var bossToughFill = el('b', '', bossTough);
  var foeLine = el('div', '', dock);
  var allyLine = el('div', '', dock);

  var on = false, raf = 0, timer = 0, dead = false, pausedBg = false;
  var btns = {}, proxies = {}, plates = [], spRow = null, gauge = null;
  var tagAt = 0;
  var lastAlly = null, lastHit = null, lockedBoss = null;
  var maxFoes = 0, lastRead = 0, recent = [], seq = 0;
  var cache = new WeakMap();

  /* ---------- Tiện ích ---------- */
  function mine(n) { return n && (root.contains(n) || micro.contains(n)); }
  function setText(n, t) { if (n && n.textContent !== t) n.textContent = t; }
  function mark(n, v) { if (n && n.getAttribute('data-aqh') !== v) n.setAttribute('data-aqh', v); }
  function rgb(c) {
    var m = String(c).match(/[\d.]+/g);
    return m ? { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 } : { r: 0, g: 0, b: 0, a: 0 };
  }
  function shown(n) {
    if (!n || !n.isConnected || !n.getClientRects().length) return false;
    if (n.style.display === 'none' || n.style.visibility === 'hidden') return false;
    var r = n.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    for (var p = n.parentElement; p && p !== D.body; p = p.parentElement) {
      var s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
    }
    return true;
  }
  function textNodes(base) {
    var w = D.createTreeWalker(base, NodeFilter.SHOW_TEXT), out = [], n;
    while ((n = w.nextNode())) {
      if (n.nodeValue && n.nodeValue.trim()) out.push(n);
    }
    return out;
  }
  function leadingEmoji(str) {
    if (!str) return '';
    var keys = Object.keys(ELEM);
    for (var i = 0; i < keys.length; i++) {
      if (str.indexOf(keys[i]) === 0) return keys[i];
    }
    var m = str.match(/^([\uD800-\uDBFF][\uDC00-\uDFFF][\uFE0F]?|[\u2600-\u27BF][\uFE0F]?)/);
    return m ? m[1] : '';
  }

  /* ---------- Toolbar: proxy click đơn (không bắn pointerdown/up kép) ---------- */
  var KEYS = [
    ['auto', /^AUTO/i],
    ['speed', /^[x\u00D7]\s?\d/i],
    ['pause', /^[\u23F8\u25B6\u23EF\u275A\u2016|]/],
    ['log', /^LOG$/i],
    ['cam', /(Sau vai|G\u00F3c ngang)/i],
    ['home', /V\u1EC1 h\u1ED3$/i],
    ['close', /^[\u00D7\u2715\u2716]$/]
  ];
  function findButtons() {
    var found = {};
    var camBtn = D.querySelector('#battleHud .v31-cam');
    if (camBtn && shown(camBtn)) found.cam = camBtn;

    var scope = D.querySelector('#battleHud .bt-tools') || D.querySelector('#battleHud .bt-top') || D.body;
    var candidates = scope.querySelectorAll('button,[role="button"]');
    for (var i = 0; i < candidates.length; i++) {
      var b = candidates[i];
      if (mine(b) || !shown(b)) continue;
      var label = (b.textContent || '').trim();
      if (!label || label.length > 18) continue;
      for (var k = 0; k < KEYS.length; k++) {
        var name = KEYS[k][0];
        if (!found[name] && KEYS[k][1].test(label)) found[name] = b;
      }
    }
    /* Dự phòng quét toàn trang nếu nút nằm ngoài .bt-top */
    if (!found.auto || !found.log) {
      textNodes(D.body).forEach(function (t) {
        var p = t.parentElement;
        if (!p || mine(p)) return;
        var b = (p.closest && p.closest('button,[role="button"]')) || p;
        if (b.closest && b.closest('#aqModal')) return;
        var label = (b.textContent || '').trim();
        if (!label || label.length > 18) return;
        KEYS.forEach(function (item) {
          if (!found[item[0]] && item[1].test(label) && shown(b)) found[item[0]] = b;
        });
      });
    }
    return found;
  }
  function tap(target) {
    if (!target) return;
    target.click();
  }
  ['auto', 'speed', 'pause', 'log', 'cam', 'home'].forEach(function (key) {
    var p = el('button', '', bar);
    p.type = 'button';
    p.setAttribute('data-k', key);
    p.addEventListener('click', function (e) {
      e.stopPropagation();
      tap(key === 'home' ? (btns.home || btns.close) : btns[key]);
      setTimeout(scan, 70);
    });
    proxies[key] = p;
  });
  function syncBar() {
    Object.keys(proxies).forEach(function (key) {
      var src = key === 'home' ? (btns.home || btns.close) : btns[key];
      var p = proxies[key];
      p.classList.toggle('off', !src);
      if (!src) return;
      var label = (src.textContent || '').trim();
      if (key === 'home') label = 'V\u1EC1 h\u1ED3';
      else if (key === 'cam') label = /G\u00F3c ngang/i.test(label) ? 'Ngang' : 'Sau vai';
      setText(p, label);
      var s = getComputedStyle(src);
      var bg = rgb(s.backgroundColor);
      p.style.background = bg.a > 0.35 ? s.backgroundColor : '';
      p.style.color = s.color || '';
    });
    Object.keys(btns).forEach(function (k) { mark(btns[k], 'btn'); });
  }

  /* ---------- Nhận diện thẻ máu, hàng SP, Action Gauge ---------- */
  function tracksOf(box) {
    var list = [];
    var all = box.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      var h = n.offsetHeight;
      if (h >= 2 && h <= 16 && n.offsetWidth >= 28 && !(n.textContent || '').trim()) {
        var nested = false;
        for (var j = 0; j < list.length; j++) {
          if (list[j].contains(n)) { nested = true; break; }
        }
        if (!nested) list.push(n);
      }
    }
    return list;
  }
  function findPlates() {
    var out = [];
    textNodes(D.body).forEach(function (t) {
      if (!/(^|\s)L\s?\d+(\s|$)/.test(t.nodeValue)) return;
      for (var p = t.parentElement, i = 0; p && p !== D.body && i < 6; p = p.parentElement, i++) {
        if (mine(p) || (p.closest && p.closest('#aqModal'))) return;
        var st = getComputedStyle(p);
        var pos = st.position;
        if ((pos === 'absolute' || pos === 'fixed' || (p.style && p.style.transform)) &&
            p.offsetWidth >= 56 && p.offsetWidth <= 280 && p.offsetHeight <= 150 &&
            tracksOf(p).length) {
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
      if (best || !/L\u01B0\u1EE3t\s*\d*/i.test(t.nodeValue)) return;
      for (var p = t.parentElement, i = 0; p && p !== D.body && i < 5; p = p.parentElement, i++) {
        if (mine(p)) return;
        if (/SP/.test(p.textContent || '') && p.offsetHeight < 76 && shown(p)) {
          best = p;
          return;
        }
      }
    });
    return best;
  }
  function findGauge() {
    var all = D.body.querySelectorAll('div,ul,ol');
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (mine(n) || n.childElementCount < 2 || n.childElementCount > 16) continue;
      var r = n.getBoundingClientRect();
      if (r.top > 125 || r.height < 28 || r.height > 105) continue;
      var ok = true;
      for (var j = 0; j < n.children.length; j++) {
        var c = n.children[j];
        var s = (c.textContent || '').trim();
        if (!s || s.length > 16 || c.tagName === 'BUTTON' || !/[\uD800-\uDFFF\u2600-\u27BF]/.test(s)) {
          ok = false;
          break;
        }
      }
      if (ok && shown(n)) return n;
    }
    return null;
  }

  /* ---------- Đọc dữ liệu từ thẻ gốc ---------- */
  function fillsOf(track) {
    var tw = track.getBoundingClientRect().width || 1;
    var kids = [];
    for (var i = 0; i < track.children.length; i++) {
      var c = track.children[i];
      var w = c.getBoundingClientRect().width;
      if (w <= 0) continue;
      var col = rgb(getComputedStyle(c).backgroundColor);
      var vivid = col.a > 0.25 && Math.abs(col.r - col.g) + Math.abs(col.g - col.b) + Math.abs(col.r - col.b) > 70;
      kids.push({
        ratio: Math.min(1, w / tw),
        col: col,
        vivid: vivid,
        pale: col.a > 0.4 && col.r > 150 && col.g > 200 && col.b > 210
      });
    }
    if (!kids.length) return null;
    var main = kids.filter(function (k) { return k.vivid; })[0] ||
               kids.slice().sort(function (a, b) { return b.ratio - a.ratio; })[0];
    var other = kids.filter(function (k) { return k !== main && (k.pale || k.ratio < main.ratio + 0.05); })[0];
    return { hp: main.ratio, shield: other ? other.ratio : 0, col: main.col };
  }
  function read(p) {
    var tr = tracksOf(p);
    if (!tr.length) return null;
    var hp = fillsOf(tr[0]);
    if (!hp) return null;
    var tough = tr[1] ? fillsOf(tr[1]) : null;
    var split = tr[0].getBoundingClientRect().top;
    var head = [], foot = [];
    textNodes(p).forEach(function (t) {
      var range = D.createRange();
      range.selectNodeContents(t);
      var top = range.getBoundingClientRect().top;
      (top < split ? head : foot).push(t.nodeValue.trim());
    });
    var line = head.join(' ').replace(/\s+/g, ' ').trim();
    var m = line.match(/^(.*?)\s*L\s?(\d+)\s*(.*)$/) || [0, line, '?', ''];
    var rawName = m[1].trim();
    var icon = leadingEmoji(rawName);
    var name = rawName.replace(icon, '').replace(/\uFE0F/g, '').trim();
    var lvNum = parseInt(m[2], 10);
    var s = getComputedStyle(p);
    var bc = rgb(s.borderTopColor);
    var cls = String(p.className || '');
    var strong = parseFloat(s.borderTopWidth) >= 1 && bc.a > 0.7;
    var old = cache.get(p);
    var isFoe = old ? old.foe : (!!tough || (hp.col.r > hp.col.g + 60 && hp.col.r > 130));
    var d = {
      el: p,
      icon: icon,
      name: name || rawName,
      lv: m[2],
      lvNum: isFinite(lvNum) ? lvNum : 0,
      weak: (m[3] || '').trim(),
      status: foot.join(' ').trim(),
      hp: hp.hp,
      shield: hp.shield,
      tough: tough ? tough.hp : null,
      foe: isFoe,
      act: /\b(active|current|acting|turn)\b/i.test(cls) || (strong && bc.r > 200 && bc.g > 155 && bc.b < 160),
      tgt: /\b(target|targeted|selected)\b/i.test(cls) || (strong && bc.r > 200 && bc.g < 140),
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
  function paint(d, isBossBarShown) {
    var q = d.m.children;
    var hp = q[1].children[0];
    var sh = q[1].children[1];
    q[0].style.background = ELEM[d.icon] || '#cfd8dc';
    hp.style.width = (d.hp * 100) + '%';
    hp.style.background = d.foe ? '#ff625c' : '#55e08a';
    sh.style.width = (!d.foe && d.shield > 0.01 ? d.shield * 100 : 0) + '%';
    q[2].classList.toggle('off', isBossBarShown || d.tough === null);
    q[2].children[0].style.width = ((d.tough || 0) * 100) + '%';
    q[2].children[0].style.background = '#e9f6ff';
    d.m.classList.toggle('aqh-act', d.act);
    d.m.classList.toggle('aqh-tgt', d.tgt && !d.act);
  }
  function summary(d, foe) {
    var t = (foe ? '\uD83C\uDFAF ' : '\u25B6 ') + (d.icon ? d.icon + ' ' : '') + d.name + ' \u00B7 Lv' + d.lv + ' \u00B7 HP ' + Math.ceil(d.hp * 100) + '%';
    if (foe && d.weak) t += ' \u00B7 Y\u1EBFu ' + d.weak;
    if (!foe && d.shield > 0.005) t += ' \u00B7 Khi\u00EAn ' + Math.round(d.shield * 100) + '%';
    if (d.status) t += ' \u00B7 ' + d.status;
    return t;
  }
  function detectBoss(foes) {
    if (!foes.length) return null;
    if (lockedBoss) {
      var aliveLocked = foes.filter(function (d) { return d.el === lockedBoss; })[0];
      if (aliveLocked) return aliveLocked;
    }
    var byName = foes.filter(function (d) {
      return /(boss|tr\u00F9m|\uD83D\uDC51|th\u1EA7n\s|\u0111\u1EA1i\s|ch\u00FAa\s|c\u1ED5 \u0111\u1EA1i)/i.test(d.name + ' ' + d.weak);
    })[0];
    if (byName) { lockedBoss = byName.el; return byName; }
    if (foes.length === 1 && maxFoes === 1) { lockedBoss = foes[0].el; return foes[0]; }
    if (foes.length >= 2) {
      var sorted = foes.slice().sort(function (a, b) { return b.lvNum - a.lvNum; });
      if (sorted[0].tough !== null && sorted[0].lvNum >= sorted[1].lvNum + 2) {
        lockedBoss = sorted[0].el;
        return sorted[0];
      }
    }
    return null;
  }

  /* ---------- Bố cục mỗi khung hình ---------- */
  function layout(now) {
    var data = [], fresh = (now - lastRead > 110);
    plates.forEach(function (p) {
      var d = fresh ? read(p) : cache.get(p);
      if (!d) { p.removeAttribute('data-aqh'); return; }
      var alive = shown(p) && p.style.opacity !== '0';
      d.m.classList.toggle('off', !alive);
      mark(p, 'plate');
      if (alive) data.push(d);
    });
    if (fresh) lastRead = now;

    var g = gauge && shown(gauge) ? gauge.getBoundingClientRect() : null;
    var barTop = g ? Math.round(g.bottom + 4) : 52;
    bar.style.top = barTop + 'px';
    var top = barTop + 44;

    var foes = data.filter(function (d) { return d.foe; });
    maxFoes = Math.max(maxFoes, foes.length);
    var b = detectBoss(foes);
    boss.classList.toggle('off', !b);
    if (b) {
      boss.style.top = top + 'px';
      var bLabel = (b.icon ? b.icon + ' ' : '') + b.name + ' \u00B7 Lv' + b.lv + ' \u00B7 HP ' + Math.ceil(b.hp * 100) + '%';
      if (b.weak) bLabel += ' \u00B7 Y\u1EBFu ' + b.weak;
      if (b.status) bLabel += ' \u00B7 ' + b.status;
      setText(bossText, bLabel);
      bossHp.style.width = (b.hp * 100) + '%';
      bossTough.classList.toggle('off', b.tough === null);
      bossToughFill.style.width = ((b.tough || 0) * 100) + '%';
      top = Math.round(boss.getBoundingClientRect().bottom + 4);
    }

    if (fresh) {
      data.forEach(function (d) { paint(d, d === b); });
    }

    var act = data.filter(function (d) { return d.act && !d.foe; })[0];
    if (act) lastAlly = act.el;
    var ally = act || data.filter(function (d) { return d.el === lastAlly; })[0] ||
               data.filter(function (d) { return !d.foe; })[0];
    var foe = foes.filter(function (d) { return d.tgt; })[0] ||
              foes.filter(function (d) { return d.el === lastHit; })[0] || b || foes[0];
    setText(foeLine, foe ? summary(foe, true) : '');
    setText(allyLine, ally ? summary(ally, false) : '');
    dock.classList.toggle('off', !data.length);

    var spTop = spRow && shown(spRow) ? spRow.getBoundingClientRect().top : innerHeight - 190;
    var dockH = dock.offsetHeight || 40;
    var dockTop = Math.round(spTop - dockH - 6);
    dock.style.top = dockTop + 'px';

    /* Kẹp tọa độ micro-bar nằm gọn trong vùng 3D an toàn */
    var minY = top + 14;
    var maxY = Math.max(minY, dockTop - 16);
    var pos = data.map(function (d) {
      var r = d.el.getBoundingClientRect();
      var x = Math.max(12, Math.min(innerWidth - BAR_W - 6, r.left + r.width / 2 - BAR_W / 2));
      var y = Math.max(minY, Math.min(maxY, r.top + 4 - (d.el.classList.contains('boss') ? 0 : 22)));
      return { d: d, x: x, y: y };
    }).sort(function (a, c) { return a.y - c.y; });

    function near(a, c) { return Math.abs(a.x - c.x) < BAR_W + 14; }
    var i, j;
    for (i = 1; i < pos.length; i++) {
      for (j = 0; j < i; j++) {
        if (near(pos[i], pos[j]) && Math.abs(pos[i].y - pos[j].y) < GAP_Y) {
          pos[i].y = pos[j].y + GAP_Y;
        }
      }
    }
    for (i = pos.length - 1; i >= 0; i--) {
      pos[i].y = Math.min(pos[i].y, maxY);
      for (j = i + 1; j < pos.length; j++) {
        if (near(pos[i], pos[j]) && pos[j].y - pos[i].y < GAP_Y) {
          pos[i].y = pos[j].y - GAP_Y;
        }
      }
    }
    var o = micro.getBoundingClientRect();
    pos.forEach(function (q) {
      q.d.m.style.transform = 'translate(' + Math.round(q.x - o.left) + 'px,' + Math.round(q.y - o.top) + 'px)';
    });

    spreadNumbers();

    /* Cập nhật nhãn chẩn đoán nhỏ gọn */
    setText(tag, 'HUD v' + VERSION + ' \u00B7 ' + data.length + ' c\u00E1');
  }

  /* Số sát thương dùng lại node cũ nên MutationObserver không thấy: xếp lại mỗi khung hình */
  function spreadNumbers() {
    var taken = [];
    var banner = D.querySelector('.ar-banner.show');
    if (banner && banner.textContent) {
      var range = D.createRange();
      range.selectNodeContents(banner);
      taken.push(range.getBoundingClientRect());
    }
    D.querySelectorAll('.ar-num.show').forEach(function (n) {
      var old = parseFloat(n.style.marginTop) || 0;
      var r = n.getBoundingClientRect();
      var top = r.top - old, y = top;
      for (var k = 0; k < 6; k++) {
        var hit = taken.filter(function (t) {
          return r.left < t.right && r.right > t.left && y < t.bottom && y + r.height > t.top;
        })[0];
        if (!hit) break;
        y = hit.bottom + 2;
      }
      n.style.marginTop = Math.round(y - top) + 'px';
      taken.push({ left: r.left, right: r.right, top: y, bottom: y + r.height });
    });
  }

  /* ---------- Floating Combat Text (chống đè + nhận diện tiếng Việt) ---------- */
  var FCT_RE = /(\d|Khi\u00EAn|Kh\u1EAFc|Kh\u00E1ng|Break|V\u1EE0 GI\u00C1P|CH\u00C1Y|\u0110\u1ED8C|CH\u1EA2Y|K\u00C9O|\u0110\u1EA8Y|PH\u1ED0I H\u1EE2P|ATK|DEF|SPD|N\u00E9|H\u1EE5t|CHO\u00C1NG|\u2191|\u2193)/i;
  function placeFct(n, retry) {
    if (!on || !n || n.nodeType !== 1 || !n.isConnected || mine(n)) return;
    var t = (n.textContent || '').trim();
    if (!t || t.length > 26 || !FCT_RE.test(t)) return;
    if (n.closest && n.closest('button,[data-aqh="plate"],[data-aqh="sp"],[data-aqh="gauge"]')) return;
    if (n.classList.contains('ar-num') || (n.querySelector && n.querySelector('button'))) return;
    var st = getComputedStyle(n);
    if (st.position !== 'absolute' && st.position !== 'fixed') return;
    var r = n.getBoundingClientRect();
    if (r.width === 0 && retry < 1) {
      requestAnimationFrame(function () { placeFct(n, retry + 1); });
      return;
    }
    if (r.width > innerWidth * 0.78 || r.height > 48) return;

    var now = performance.now();
    recent = recent.filter(function (o) { return now - o.t < 750; });
    var lanes = [0, 18, -18, 10, -10, 26];
    var dx = lanes[seq++ % lanes.length];
    var x = r.left + dx;
    var y = r.top;
    var tries = 0;
    function overlap(o) {
      return Math.abs(o.x - x) < (o.w + r.width) * 0.5 + 4 && Math.abs(o.y - y) < o.h + 2;
    }
    while (tries++ < 8 && recent.some(overlap)) {
      y -= (r.height + 3);
    }
    var minY = bar.getBoundingClientRect().bottom + 6;
    var maxY = (dock.classList.contains('off') ? innerHeight - 160 : dock.getBoundingClientRect().top) - r.height - 4;
    if (y < minY) y = minY + (seq % 4) * (r.height + 2);
    if (maxY > minY && y > maxY) y = maxY;

    recent.push({ x: x, y: y, w: r.width, h: r.height, t: now });
    mark(n, 'fct');
    n.style.marginLeft = dx + 'px';
    n.style.marginTop = Math.round(y - r.top) + 'px';
  }
  var mo = new MutationObserver(function (list) {
    if (!on || dead) return;
    try {
      for (var i = 0; i < list.length; i++) {
        var added = list[i].addedNodes;
        for (var j = 0; j < added.length; j++) placeFct(added[j], 0);
      }
    } catch (e) { fail(e); }
  });
  mo.observe(D.body, { childList: true, subtree: true });

  /* ---------- Nhận diện popup thật (tránh false-positive lớp nền battle) ---------- */
  function modalOpen(autoBtn) {
    var aqModal = D.getElementById('aqModal');
    if (aqModal && shown(aqModal) && aqModal.getBoundingClientRect().height > 120) return true;

    var battleRoot = D.getElementById('battleHud');
    var stack = D.elementsFromPoint ? D.elementsFromPoint(innerWidth / 2, innerHeight * 0.45) : [];
    for (var i = 0; i < stack.length; i++) {
      var n = stack[i];
      if (!n || mine(n) || n === D.body || n === D.documentElement || n.tagName === 'CANVAS') continue;
      if (n === battleRoot || (autoBtn && n.contains(autoBtn))) continue;
      var s = getComputedStyle(n);
      if (s.pointerEvents === 'none') continue;
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) continue;
      var r = n.getBoundingClientRect();
      var bg = rgb(s.backgroundColor);
      var isModalLike = (n.getAttribute('role') === 'dialog') ||
                        /\b(modal|sheet|dialog|log-panel|result|overlay)\b/i.test(String(n.className || '') + ' ' + (n.id || ''));
      if (r.width > innerWidth * 0.55 && r.height > innerHeight * 0.25 &&
          (bg.a > 0.45 || (isModalLike && (bg.a > 0.2 || s.backgroundImage !== 'none')))) {
        /* Chỉ coi là modal nếu có nút/nội dung nằm trên battleHud */
        if (isModalLike || n.querySelector('button')) return true;
      }
    }
    return false;
  }

  function leave() {
    on = false;
    cancelAnimationFrame(raf);
    D.querySelectorAll('[data-aqh]').forEach(function (n) { n.removeAttribute('data-aqh'); });
    [bar, boss, dock, micro, tag].forEach(function (n) { n.classList.add('off'); });
  }

  function scan() {
    if (dead || D.hidden) return;
    try {
      var found = findButtons();
      if (!found.auto || !found.log || modalOpen(found.auto)) {
        if (on) leave();
        if (!found.auto) {
          micro.textContent = '';
          tagAt = 0;
          cache = new WeakMap();
          maxFoes = 0;
          lastAlly = null;
          lastHit = null;
          lockedBoss = null;
        }
        return;
      }
      btns = found;
      plates.forEach(function (p) {
        var d = cache.get(p);
        if (d && !p.isConnected) d.m.remove();
      });
      plates = findPlates();
      spRow = findSp();
      if (spRow) mark(spRow, 'sp');
      gauge = (gauge && gauge.isConnected) ? gauge : findGauge();
      if (gauge) mark(gauge, 'gauge');

      var host = plates[0] && plates[0].parentElement;
      if (host && micro.parentElement !== host && !mine(host)) {
        host.insertBefore(micro, host.firstChild);
      }
      if (!micro.isConnected) D.body.appendChild(micro);

      syncBar();
      bar.classList.remove('off');
      micro.classList.remove('off');
      tagAt = tagAt || performance.now();
      tag.classList.toggle('off', performance.now() - tagAt > 6000);
      tag.classList.remove('err');
      if (!on) {
        on = true;
        lastRead = 0;
        pausedBg = false;
        loop(performance.now());
      }
    } catch (e) { fail(e); }
  }

  function loop(now) {
    if (!on || dead || pausedBg) return;
    try {
      layout(now);
    } catch (e) {
      fail(e);
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  function fail(e) {
    dead = true;
    clearInterval(timer);
    cancelAnimationFrame(raf);
    mo.disconnect();
    leave();
    tag.classList.remove('off');
    tag.classList.add('err');
    setText(tag, 'HUD v' + VERSION + ' ERR');
    setTimeout(function () { tag.classList.add('off'); }, 4500);
    if (W.console && console.warn) console.warn('[AquaHUD] t\u1EAFt, d\u00F9ng HUD g\u1ED1c:', e);
  }

  D.addEventListener('visibilitychange', function () {
    if (D.hidden) {
      pausedBg = true;
      cancelAnimationFrame(raf);
    } else if (on && !dead) {
      pausedBg = false;
      lastRead = 0;
      loop(performance.now());
    }
  });
  W.addEventListener('resize', function () {
    if (on && !dead) lastRead = 0;
  });

  timer = setInterval(scan, 300);
  W.AquaHUD = {
    version: VERSION,
    debug: function () {
      return {
        version: VERSION,
        on: on,
        dead: dead,
        buttons: Object.keys(btns),
        plates: plates.length,
        sp: !!spRow,
        gauge: !!gauge,
        bossLocked: !!lockedBoss,
        modalBlocked: btns.auto ? modalOpen(btns.auto) : false
      };
    },
    disable: function () {
      dead = true;
      clearInterval(timer);
      cancelAnimationFrame(raf);
      mo.disconnect();
      leave();
    }
  };
})();

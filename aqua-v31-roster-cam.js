/* Aqua Life 3D v31.1 - Roster (inTank) + camera sau vai. Sidecar: không sửa mã v30, chỉ bọc API window.AQ. */
(function () {
  'use strict';
  if (window.AquaV31) return;

  var V30_KEEP_IN_TANK = true; /* Đổi thành false: dọn hồ 1 lần, chỉ giữ cá đầu tiên (v30 bắt buộc còn ít nhất 1 con) */

  var SAVE_KEY = 'aquaLife3d_v1';
  var CAM_KEY = 'aqualife_v31_cam';
  var AQ, T, R, A;
  var known = {};
  var prompts = [];
  var promptEl = null, panelEl = null, rootEl = null, openBtn = null;
  var busy = false, seq = 0;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ } }

  /* Sao lưu ngay khi script chạy, không ghi đè bản sao đã có */
  (function backup() {
    var raw = lsGet(SAVE_KEY);
    if (!raw) return;
    if (!lsGet(SAVE_KEY + '_backup')) lsSet(SAVE_KEY + '_backup', raw);
    if (!lsGet(SAVE_KEY + '_pre_v31')) lsSet(SAVE_KEY + '_pre_v31', raw);
  })();

  function state() { return T && T.state; }
  function inBattle() { return !!(A && A.active && A.active()); }
  function toast(m) { if (T && T.toast) T.toast(m); }
  function maxTank() { return (AQ.boot && AQ.boot.tier && AQ.boot.tier.maxTank) || 6; }
  function fishName(f) { return f.species || (f.rpg && f.rpg.sid) || 'Cá'; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (tag === 'button') n.type = 'button';
    return n;
  }

  /* ================= ROSTER ================= */
  function keepPrimaryHunger(S, mutate) {
    var before = S.fishes[0];
    if (before) before.hunger = S.hunger;
    mutate();
    var after = S.fishes[0];
    if (after && after !== before && typeof after.hunger === 'number') S.hunger = after.hunger;
    if (!(S.activeFishIndex >= 0 && S.activeFishIndex < S.fishes.length) || after !== before) S.activeFishIndex = 0;
  }

  function eachFish(S, fn) {
    S.fishes.slice().forEach(function (f) { if (f) fn(f); });
    S.storage.slice().forEach(function (f) { if (f) fn(f); });
  }

  function syncFlags(S) {
    S.fishes.forEach(function (f) { f.inTank = true; });
    S.storage.forEach(function (f) { f.inTank = false; });
  }

  /* Cá có id mới (mua, blindbox, thu phục, thưởng, sandbox) luôn vào kho rồi mới hỏi người chơi */
  function reconcile() {
    var S = state();
    if (busy || !S || !Array.isArray(S.fishes)) return false;
    if (!Array.isArray(S.storage)) S.storage = [];
    busy = true;
    var fresh = [], changed = false;
    eachFish(S, function (f) {
      if (!f.id) f.id = 'v31_' + Date.now().toString(36) + '_' + (seq++);
      if (!known[f.id]) { known[f.id] = true; fresh.push(f); }
    });
    if (fresh.length) {
      keepPrimaryHunger(S, function () {
        fresh.forEach(function (f) {
          var i = S.fishes.indexOf(f);
          if (i >= 0 && S.fishes.length > 1) { S.fishes.splice(i, 1); S.storage.push(f); changed = true; }
          if (S.storage.indexOf(f) >= 0) prompts.push(f.id);
        });
      });
    }
    syncFlags(S);
    busy = false;
    return changed;
  }

  function move(id, toTank) {
    var S = state();
    if (inBattle()) { toast('Đang trong trận, về hồ rồi đổi nhé'); return false; }
    var from = toTank ? S.storage : S.fishes;
    var i = from.findIndex(function (f) { return f.id === id; });
    if (i < 0) return false;
    if (toTank && S.fishes.length >= maxTank()) { toast('Hồ đã đầy (' + maxTank() + '). Cất bớt cá trước.'); return false; }
    if (!toTank && S.fishes.length <= 1) { toast('Hồ cần còn ít nhất 1 cá. Hãy thả con khác vào trước.'); return false; }
    var fish = from[i];
    keepPrimaryHunger(S, function () {
      from.splice(i, 1);
      if (toTank) { fish.last = Date.now(); S.fishes.push(fish); } else { S.storage.push(fish); }
    });
    fish.inTank = toTank;
    T.save();
    T.rebuild();
    if (T.refresh) T.refresh();
    toast(fishName(fish) + (toTank ? ' đã được thả vào hồ' : ' đã cất vào kho'));
    renderPanel();
    return true;
  }

  function showPrompt() {
    if (promptEl || !prompts.length || inBattle() || (T.isTitle && T.isTitle())) return;
    var S = state();
    var id = prompts.shift();
    var f = S.storage.find(function (x) { return x.id === id; });
    if (!f) return;
    promptEl = el('div', 'v31-back');
    var box = el('div', 'v31-box');
    box.appendChild(el('h3', '', 'Cá mới: ' + fishName(f)));
    box.appendChild(el('p', '', 'Đang ở trong kho. Bạn muốn làm gì?'));
    var keep = el('button', 'v31-btn primary', 'Để trong kho');
    var release = el('button', 'v31-btn', 'Thả vào hồ ngay');
    var done = function () { promptEl.remove(); promptEl = null; };
    keep.onclick = done;
    release.onclick = function () { done(); move(id, true); };
    box.appendChild(keep);
    box.appendChild(release);
    promptEl.appendChild(box);
    rootEl.appendChild(promptEl);
  }

  function renderPanel() {
    if (!panelEl) return;
    var S = state();
    var box = panelEl.firstChild;
    var top = box.scrollTop;
    box.textContent = '';
    var close = el('button', 'v31-btn', 'Đóng');
    close.onclick = function () { panelEl.remove(); panelEl = null; };
    box.appendChild(close);
    box.appendChild(el('h3', '', 'Cá của bạn · Hồ ' + S.fishes.length + '/' + maxTank() + ' · Kho ' + S.storage.length));
    eachFish(S, function (f) {
      var inside = S.fishes.indexOf(f) >= 0;
      var row = el('div', 'v31-row');
      var info = el('div', '');
      info.appendChild(el('b', '', fishName(f) + (f.rpg ? ' · Lv ' + f.rpg.level : '')));
      info.appendChild(el('small', inside ? 'in' : '', inside ? 'Đang trong hồ' : 'Trong kho'));
      var b = el('button', 'v31-btn', inside ? 'Cất vào kho' : 'Thả vào hồ');
      b.onclick = function () { move(f.id, !inside); };
      row.appendChild(info);
      row.appendChild(b);
      box.appendChild(row);
    });
    box.scrollTop = top;
  }

  function openPanel() {
    if (panelEl || inBattle()) return;
    panelEl = el('div', 'v31-back');
    panelEl.appendChild(el('div', 'v31-box'));
    rootEl.appendChild(panelEl);
    renderPanel();
  }

  function initRoster() {
    var S = state();
    if (!Array.isArray(S.storage)) S.storage = [];
    eachFish(S, function (f) { if (f.id) known[f.id] = true; });
    syncFlags(S);
    var emptiedKey = 'aqualife_v31_emptied' + (AQ.Store && AQ.Store.sandbox ? '_sb' : '');
    if (!V30_KEEP_IN_TANK && !lsGet(emptiedKey) && S.fishes.length > 1) {
      keepPrimaryHunger(S, function () { Array.prototype.push.apply(S.storage, S.fishes.splice(1)); });
      syncFlags(S);
      lsSet(emptiedKey, '1');
      T.rebuild();
    }
    T.save();

    var addFish = R.addFish;
    R.addFish = function (st, fish) {
      var where = addFish.apply(this, arguments);
      if (st !== state() || !where) return where;
      reconcile();
      return st.fishes.indexOf(fish) >= 0 ? 'tank' : 'storage';
    };
    var rebuild = T.rebuild;
    var save = T.save;
    T.rebuild = function () {
      if (reconcile()) save.call(T);
      return rebuild.apply(this, arguments);
    };
    T.save = function () {
      var changed = reconcile();
      var out = save.apply(this, arguments);
      if (changed) T.rebuild();
      return out;
    };

    /* Lưới an toàn cho đường thêm cá không đi qua AQ.rpg / AQ.tank */
    setInterval(function () {
      if (document.hidden || inBattle()) return;
      if (reconcile()) { T.save(); T.rebuild(); if (T.refresh) T.refresh(); }
      showPrompt();
    }, 600);

    /* v30 chặn cất cá đầu tiên (k>0): xử lý riêng trường hợp đó khi hồ còn con khác */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a="toStorage"]');
      var s = state();
      if (!b || !s.fishes[0] || b.getAttribute('data-v') !== String(s.fishes[0].id)) return;
      e.stopPropagation();
      e.preventDefault();
      if (move(s.fishes[0].id, false)) {
        var x = document.querySelector('#aqModal [data-a="mclose"]');
        if (x) x.click();
      }
    }, true);
  }

  /* ================= CAMERA SAU VAI ================= */
  var mode = lsGet(CAM_KEY) === 'side' ? 'side' : 'ots';
  var units = [], restore = null, smooth = null, lastT = 0, camFailed = false, dirtyCam = null;

  function meshCount(o) { var n = 0; o.traverse(function (c) { if (c.isMesh) n++; }); return n; }

  function hookArena() {
    var add = A.add;
    A.add = function (unit) {
      var added = [];
      var proto = THREE.Object3D.prototype, orig = proto.add;
      proto.add = function () {
        for (var i = 0; i < arguments.length; i++) added.push(arguments[i]);
        return orig.apply(this, arguments);
      };
      try {
        return add.apply(this, arguments);
      } finally {
        proto.add = orig;
        var best = null, score = 0;
        added.forEach(function (o) {
          if (!o || !o.isObject3D || added.indexOf(o.parent) >= 0) return;
          var n = meshCount(o);
          if (n > score) { best = o; score = n; }
        });
        if (best && unit) units.push({ u: unit, o: best, r: 0, off: null });
      }
    };
    var open = A.open, close = A.close;
    A.open = function () { units = []; smooth = null; return open.apply(this, arguments); };
    A.close = function () { undo(); units = []; smooth = null; return close.apply(this, arguments); };
  }

  function sceneOf(o) { while (o.parent) o = o.parent; return o; }

  function measure(it) {
    if (it.r && it.age-- > 0) return; /* đo lại định kỳ vì cá có thể đang phóng to lúc xuất hiện */
    it.age = 45;
    var box = new THREE.Box3().setFromObject(it.o);
    var size = box.getSize(new THREE.Vector3());
    var pos = it.o.getWorldPosition(new THREE.Vector3());
    it.off = box.getCenter(new THREE.Vector3()).sub(pos);
    it.r = Math.max(size.x, size.y, size.z) * 0.5 || 1;
  }

  function center(it) { return it.o.getWorldPosition(new THREE.Vector3()).add(it.off); }

  function average(list) {
    var v = new THREE.Vector3();
    list.forEach(function (it) { v.add(center(it)); });
    return v.divideScalar(list.length);
  }

  function undo() {
    if (!restore) return;
    var c = restore.cam;
    c.position.copy(restore.p);
    c.quaternion.copy(restore.q);
    c.fov = restore.fov;
    c.near = restore.near;
    restore.moved.forEach(function (m) { m.o.position.copy(m.p); });
    restore = null;
  }

  /* Chỉ đổi camera trong lúc vẽ khung hình, vẽ xong trả lại nguyên trạng cho arena v30 */
  function frame(renderer, scene, cam, target) {
    undo();
    /* trả ma trận chiếu về fov/near gốc trước mỗi khung (kể cả khi vừa đổi góc hoặc rời trận) */
    if (dirtyCam === cam) { cam.updateProjectionMatrix(); dirtyCam = null; }
    if (mode !== 'ots' || camFailed || target || !inBattle() || !cam.isPerspectiveCamera) return;
    var dom = renderer.domElement;
    if (!dom.isConnected || dom.clientWidth < window.innerWidth * 0.6) return;
    var live = units.filter(function (it) { return it.u.alive !== false && it.o.parent && sceneOf(it.o) === scene; });
    var allies = live.filter(function (it) { return it.u.side === 'ally'; });
    var foes = live.filter(function (it) { return it.u.side === 'enemy'; });
    if (!allies.length || !foes.length) return;
    live.forEach(measure);

    var moved = [];
    restore = { cam: cam, p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, near: cam.near, moved: moved };

    var A0 = average(allies), E0 = average(foes);
    var origin = cam.getWorldPosition(new THREE.Vector3());
    var axis = E0.clone().sub(A0);
    axis.y = 0;
    var sep = axis.length();
    if (sep < 0.01) return;
    axis.normalize();
    var side = new THREE.Vector3(-axis.z, 0, axis.x);
    if (origin.clone().sub(A0).dot(side) < 0) side.negate();

    /* đội hình bậc thang (chỉ lúc vẽ) */
    if (allies.length > 1) {
      allies.forEach(function (it, i) {
        if (!it.o.parent.isScene) return;
        var k = i - (allies.length - 1) / 2;
        moved.push({ o: it.o, p: it.o.position.clone() });
        it.o.position.addScaledVector(axis, -k * it.r * 0.45).addScaledVector(side, k * it.r * 0.35);
        it.o.position.y += k * it.r * 0.2;
      });
      scene.updateMatrixWorld(true);
      A0 = average(allies);
    }

    var portrait = cam.aspect < 1;
    var theta = THREE.MathUtils.degToRad(portrait ? 27 : 34);
    var dir = axis.clone().multiplyScalar(Math.cos(theta)).addScaledVector(side, -Math.sin(theta));
    dir.y = -Math.tan(THREE.MathUtils.degToRad(13));
    dir.normalize();
    var right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    var up = new THREE.Vector3().crossVectors(right, dir).normalize();
    var fov = portrait ? 48 : 44;

    /* chừa đúng phần HUD đang che ở trên và dưới */
    var H = dom.clientHeight || window.innerHeight;
    var topEl = document.querySelector('#battleHud .bt-top');
    var botEl = document.querySelector('#battleHud .bt-bottom');
    var mTop = Math.min(0.28, (topEl ? topEl.offsetHeight : 60) / H + 0.05);
    var mBot = Math.min(0.36, (botEl ? botEl.offsetHeight : 140) / H + 0.02);
    var tanV = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    var kx = tanV * cam.aspect * 0.9, kt = tanV * (1 - 2 * mTop), kb = tanV * (1 - 2 * mBot);

    /* khớp khung: tìm vị trí gần nhất mà mọi con còn sống đều lọt hình */
    var ax = -Infinity, bx = -Infinity, ay = -Infinity, by = -Infinity;
    live.forEach(function (it) {
      var c = center(it).sub(A0);
      var x = c.dot(right), y = c.dot(up), z = c.dot(dir), r = it.r * 0.9;
      ax = Math.max(ax, x + r - kx * z);
      bx = Math.max(bx, -x + r - kx * z);
      ay = Math.max(ay, y + r * 0.7 - kt * z);
      by = Math.max(by, -y + r * 0.7 - kb * z);
    });
    var cz = Math.min(-(ax + bx) / (2 * kx), -(ay + by) / (kt + kb));
    var cx = (ax - bx) / 2;
    var cy = ((ay + kt * cz) + (-by - kb * cz)) / 2;
    var goal = A0.clone().addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(dir, cz);

    /* không lùi xa hơn camera ngang của v30 quá 25% để tránh xuyên kính/đá */
    var mid = A0.clone().lerp(E0, 0.65);
    var limit = Math.max(origin.distanceTo(mid) * 1.25, sep * 1.2);
    if (goal.distanceTo(mid) > limit) goal.sub(mid).setLength(limit).add(mid);

    var q = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().lookAt(goal, goal.clone().add(dir), new THREE.Vector3(0, 1, 0)));
    var now = performance.now();
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    if (!smooth) smooth = { p: origin.clone(), q: cam.getWorldQuaternion(new THREE.Quaternion()), fov: cam.fov };
    var a = 1 - Math.exp(-6 * dt);
    smooth.p.lerp(goal, a);
    smooth.q.slerp(q, a);
    smooth.fov += (fov - smooth.fov) * a;

    cam.position.copy(smooth.p);
    cam.quaternion.copy(smooth.q);
    if (cam.parent) {
      cam.parent.worldToLocal(cam.position);
      cam.quaternion.premultiply(cam.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    }
    cam.fov = smooth.fov;
    /* near plane cắt bọt, hạt và vật cản sát ống kính */
    var nearest = Infinity;
    allies.forEach(function (it) { nearest = Math.min(nearest, smooth.p.distanceTo(center(it)) - it.r); });
    cam.near = Math.max(restore.near, nearest * 0.4);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    dirtyCam = cam;
  }

  function hookRender() {
    var P = THREE.Scene.prototype;
    var before = P.onBeforeRender, after = P.onAfterRender;
    P.onBeforeRender = function (renderer, scene, cam, target) {
      before.apply(this, arguments);
      try {
        frame(renderer, scene, cam, target);
      } catch (e) {
        undo();
        camFailed = true;
        console.warn('AquaV31 camera tắt, dùng góc ngang:', e);
      }
    };
    P.onAfterRender = function () {
      after.apply(this, arguments);
      undo();
    };
  }

  function camLabel() { return mode === 'ots' ? '🎥 Sau vai' : '🎥 Góc ngang'; }

  function injectCamButton() {
    var tools = document.querySelector('#battleHud .bt-tools');
    if (!tools || tools.querySelector('.v31-cam')) return;
    var b = el('button', 'v31-cam', camLabel()); /* thêm cuối: v30 truy cập nút theo chỉ số 0..2 */
    b.onclick = function (e) {
      e.stopPropagation();
      mode = mode === 'ots' ? 'side' : 'ots';
      smooth = null;
      camFailed = false;
      lsSet(CAM_KEY, mode);
      b.textContent = camLabel();
    };
    tools.appendChild(b);
  }

  /* ================= KHỞI ĐỘNG ================= */
  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.aqua-root .v31-open{position:fixed;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:3;flex:none;max-width:none;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #67d9ee55;background:#071622e6;color:#eaf7fb;font:700 12px system-ui,sans-serif}' +
      '.aqua-root.title-open .v31-open,.aqua-root.battle-on .v31-open,.aqua-root.photo-mode .v31-open,.aqua-root.ui-locked .v31-open{display:none}' +
      '.aqua-root .v31-back{position:fixed;inset:0;z-index:40;background:#000a;display:flex;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top,0px)) 12px calc(12px + env(safe-area-inset-bottom,0px))}' +
      '.aqua-root .v31-box{width:100%;max-width:420px;max-height:100%;overflow:auto;touch-action:pan-y;background:#05121d;color:#eaf7fb;border:1px solid #67d9ee55;border-radius:18px;padding:16px;font:14px system-ui,sans-serif}' +
      '.aqua-root .v31-box h3{margin:8px 0;font-size:16px}.aqua-root .v31-box p{margin-bottom:6px}' +
      '.aqua-root .v31-row{display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid #67d9ee33;padding:8px 0}' +
      '.aqua-root .v31-row small{display:block;opacity:.7}.aqua-root .v31-row small.in{opacity:1;color:#3fd8e8}' +
      '.aqua-root .v31-box .v31-btn{flex:none;max-width:none;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #67d9ee66;background:#11344a;color:#eaf7fb;font:700 13px system-ui,sans-serif}' +
      '.aqua-root .v31-box>.v31-btn{width:100%;margin-top:8px}.aqua-root .v31-box .v31-btn.primary{background:#3fd8e8;color:#03161c}' +
      '.aqua-root #battleHud .v31-cam{min-height:42px;white-space:nowrap}';
    document.head.appendChild(s);
  }

  function start() {
    rootEl = document.querySelector('.aqua-root') || document.body;
    css();
    openBtn = el('button', 'v31-open', '🐟 Hồ / Kho');
    openBtn.onclick = openPanel;
    rootEl.appendChild(openBtn);
    initRoster();
    hookArena();
    hookRender();
    new MutationObserver(function () {
      injectCamButton();
      /* đổi nhãn nút có sẵn của v30; chỉ ghi khi khác để không tự lặp */
      [['toTank', 'Thả vào hồ'], ['toStorage', 'Cất vào kho']].forEach(function (p) {
        var b = rootEl.querySelector('#aqModal [data-a="' + p[0] + '"]');
        if (b && b.textContent !== p[1]) b.textContent = p[1];
      });
    }).observe(rootEl, { childList: true, subtree: true });
  }

  var tries = 0;
  (function wait() {
    AQ = window.AQ;
    if (window.THREE && AQ && AQ.tank && AQ.tank.state && AQ.rpg && AQ.arena) {
      T = AQ.tank; R = AQ.rpg; A = AQ.arena;
      start();
      window.AquaV31 = {
        version: '31.1',
        move: move,
        openRoster: openPanel,
        status: function () { return { camera: mode, cameraFailed: camFailed, battleUnits: units.length }; }
      };
      return;
    }
    if (++tries < 100) setTimeout(wait, 100);
  })();
})();

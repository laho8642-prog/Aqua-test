/* Aqua Life 3D · v31.3.3 Tuyệt Kỹ (sidecar, chỉ hình ảnh: không đụng save/sát thương).
   Bảng ULT: mỗi loài một hoạt cảnh riêng. Loài chưa có thì game tự chạy như cũ.
   Tắt: thêm ?ult=0 vào URL. Dòng chữ chẩn đoán tạm thời (bỏ ở bản sau khi xác nhận xong). */
(function () {
  'use strict';
  var AQ = window.AQ, THREE = window.THREE, arena = AQ && AQ.arena;
  if (window.AquaUlt || !THREE || !arena || !arena.play || !arena.frame || !arena.wait ||
      /[?&]ult=0/.test(location.search)) return;

  /* mốc thời gian (giây theo đồng hồ trận, tự nhanh/chậm theo tốc độ game) */
  var CHARGE = 0.6, HIT = 1.35, END = 2.0;
  var CUTIN_WAIT = 0.85;          /* thời gian arena gốc tự chờ ở sự kiện cutin */
  var DROPS = 80;                 /* 80 hạt = trần của máy yếu nhất */
  var views = {}, scene = null, camera = null, fx = null;
  var stats = { casts: 0, skipped: 0, errors: 0 };

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function dotTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.4, 'rgba(255,255,255,.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /* dòng báo nhỏ để chẩn đoán trên điện thoại (tạm thời) */
  function note(text) {
    var n = document.createElement('div');
    n.textContent = 'Ult 31.3.3: ' + text;
    n.style.cssText = 'position:fixed;left:8px;top:45%;z-index:40;pointer-events:none;padding:4px 8px;' +
      'border-radius:8px;background:rgba(0,0,0,.75);color:#8fe9ff;font:700 11px system-ui,sans-serif';
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 3000);
  }

  /* ---------- 2.3.1a · Red Barito – Thủy Long ---------- */
  function buildDragon(from, to) {
    var owned = [], group = new THREE.Group();
    function keep(x) { owned.push(x); return x; }
    function mat(color, opacity) {
      return keep(new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    }
    function mesh(geo, m, parent) { var o = new THREE.Mesh(geo, m); (parent || group).add(o); return o; }

    var ball = keep(new THREE.SphereGeometry(1, 10, 8));
    var cone = keep(new THREE.ConeGeometry(1, 1, 7));
    var torus = keep(new THREE.TorusGeometry(1, 0.045, 6, 40));
    var water = mat(0x35c8ff, 0.55), core = mat(0xd9fbff, 0.8), red = mat(0xff4a3d, 0.95);
    var tex = keep(dotTexture());

    var vortex = [0, 1, 2].map(function (i) {
      return mesh(torus, mat(i === 1 ? 0xff5a47 : 0x55d8ff, 0.8));
    });

    var body = [], SEGMENTS = 22;
    for (var i = 0; i < SEGMENTS; i++) {
      var seg = new THREE.Group(); group.add(seg);
      var k = 1 - i / SEGMENTS;
      mesh(ball, water, seg).scale.setScalar(0.12 + 0.38 * k);
      mesh(ball, core, seg).scale.setScalar(0.05 + 0.17 * k);
      if (i % 3 === 1) {
        var fin = mesh(cone, red, seg);
        fin.scale.set(0.09 * k + 0.03, 0.5 * k + 0.15, 0.09 * k + 0.03);
        fin.position.y = 0.45 * k + 0.12;
      }
      body.push(seg);
    }

    var head = new THREE.Group(); group.add(head);
    mesh(ball, water, head).scale.set(0.55, 0.45, 0.65);
    var jawUp = mesh(cone, core, head), jawLow = mesh(cone, water, head);
    jawUp.scale.set(0.3, 0.9, 0.18); jawLow.scale.set(0.24, 0.75, 0.12);
    jawUp.rotation.x = jawLow.rotation.x = Math.PI / 2;
    jawUp.position.z = 0.82; jawLow.position.z = 0.72;
    [-1, 1].forEach(function (s) {
      var horn = mesh(cone, red, head);
      horn.scale.set(0.1, 0.95, 0.1); horn.position.set(s * 0.3, 0.45, -0.35); horn.rotation.set(-1.0, 0, -s * 0.35);
      var whisker = mesh(cone, core, head);
      whisker.scale.set(0.035, 1.3, 0.035); whisker.position.set(s * 0.55, -0.1, 0.25); whisker.rotation.set(-1.25, 0, s * 0.5);
      var eye = mesh(ball, red, head);
      eye.scale.setScalar(0.12); eye.position.set(s * 0.34, 0.17, 0.42);
    });

    var pos = new Float32Array(DROPS * 3), seeds = [];
    for (var j = 0; j < DROPS; j++) {
      var d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      seeds.push({ d: d, r: 0.5 + Math.random(), p: Math.random() });
    }
    var pgeo = keep(new THREE.BufferGeometry());
    pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var drops = new THREE.Points(pgeo, keep(new THREE.PointsMaterial({ color: 0x9fecff, size: 0.34, map: tex,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    drops.frustumCulled = false; group.add(drops);
    drops.onBeforeRender = function (renderer, sc, cam) { camera = cam; };

    var flash = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: tex, color: 0xdffaff, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })));
    group.add(flash);
    var waves = [0, 1, 2].map(function (i) { return mesh(torus, mat(i === 1 ? 0xff6a50 : 0x8fe9ff, 1)); });

    var mid = from.clone().lerp(to, 0.45); mid.y += 3.2; mid.z += 1.8;
    var curve = new THREE.QuadraticBezierCurve3(from.clone(), mid, to.clone());

    return { t: 0, group: group, owned: owned, from: from, to: to, curve: curve, vortex: vortex, body: body,
      head: head, drops: drops, pos: pos, seeds: seeds, flash: flash, waves: waves };
  }

  function pointAt(f, u, out) {
    u = clamp(u);
    out.copy(f.curve.getPoint(u));
    var a = Math.sin(u * Math.PI);
    out.y += Math.sin(u * 14 - f.t * 9) * 0.55 * a;
    out.z += Math.cos(u * 14 - f.t * 9) * 0.55 * a;
    return out;
  }

  function animDragon(f) {
    var t = f.t, i, o;
    var charge = clamp(t / CHARGE), fly = clamp((t - CHARGE) / (HIT - CHARGE)), after = clamp((t - HIT) / (END - HIT));

    for (i = 0; i < f.vortex.length; i++) {
      o = f.vortex[i];
      o.visible = t < HIT;
      o.position.copy(f.from); o.position.y += (i - 1) * 0.55 * charge;
      o.rotation.set(Math.PI / 2 + Math.sin(t * 7 + i * 2) * 0.35, 0, t * (9 + i * 3));
      o.scale.setScalar(2.3 - 1.2 * charge + i * 0.18);
      o.material.opacity = 0.85 * charge * (1 - fly);
    }

    var flying = t >= CHARGE && t < HIT + 0.25;
    var u = fly * fly * (3 - 2 * fly);
    var lead = u + clamp((t - HIT) / 0.25) * 0.5;
    f.head.visible = flying && t < HIT + 0.05;
    if (f.head.visible) {
      pointAt(f, u, f.head.position);
      var ahead = f.curve.getTangent(Math.min(0.999, Math.max(0.001, u)));
      f.head.lookAt(ahead.add(f.head.position));
    }
    for (i = 0; i < f.body.length; i++) {
      var s = lead - (i + 1) * 0.028;
      f.body[i].visible = flying && s > 0 && s <= 1;
      if (f.body[i].visible) pointAt(f, s, f.body[i].position);
    }

    var p = f.pos;
    for (i = 0; i < f.seeds.length; i++) {
      var sd = f.seeds[i], x, y, z;
      if (t < CHARGE) {
        var r = (3.2 * sd.r) * (1 - ((charge * 1.4 + sd.p) % 1));
        x = f.from.x + sd.d.x * r; y = f.from.y + sd.d.y * r; z = f.from.z + sd.d.z * r;
      } else if (t < HIT) {
        var v = f.curve.getPoint(clamp(u - sd.p * 0.45));
        x = v.x + sd.d.x * sd.r * 0.6; y = v.y + sd.d.y * sd.r * 0.6; z = v.z + sd.d.z * sd.r * 0.6;
      } else {
        var q = 5 * sd.r * (1 - (1 - after) * (1 - after));
        x = f.to.x + sd.d.x * q; y = f.to.y + sd.d.y * q - after * after * 2; z = f.to.z + sd.d.z * q;
      }
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
    }
    f.drops.geometry.attributes.position.needsUpdate = true;
    f.drops.material.opacity = 1 - after;

    var boom = t >= HIT;
    f.flash.visible = boom;
    f.flash.position.copy(f.to);
    f.flash.scale.setScalar(2 + after * 7);
    f.flash.material.opacity = (1 - after) * (1 - after);
    for (i = 0; i < f.waves.length; i++) {
      o = f.waves[i];
      var w = clamp((t - HIT - i * 0.09) / 0.45);
      o.visible = boom && w > 0 && w < 1;
      o.position.copy(f.to);
      if (camera) o.quaternion.copy(camera.quaternion);
      if (i === 2) o.rotateX(Math.PI / 2.4);
      o.scale.setScalar(0.4 + w * (4.2 + i));
      o.material.opacity = 1 - w;
    }
  }

  /* ---------- MẪU 2.3.1b · Yellow Sentarum – Hoàng Kim Nhật Thực ----------
     Toàn bộ đồ họa gom trong một Group duy nhất; mỗi vùng có material riêng. */
  function buildLight(from, to) {
    var owned = [], group = new THREE.Group();
    function keep(x) { owned.push(x); return x; }
    function mat(color, opacity) {
      return keep(new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    }
    function part(geo, color, opacity) {
      var m = new THREE.Mesh(geo, mat(color, opacity));
      group.add(m); return m;
    }
    var tex = keep(dotTexture());
    var ball = keep(new THREE.SphereGeometry(1, 10, 8));
    var torus = keep(new THREE.TorusGeometry(1, 0.05, 6, 40));
    var column = keep(new THREE.CylinderGeometry(0.18, 0.5, 1, 12, 1, true));

    var aura = [part(ball, 0xffe27a, 0), part(ball, 0xffe27a, 0), part(ball, 0xffe27a, 0)];
    var rings = [part(torus, 0xffd04a, 0), part(torus, 0xffd04a, 0), part(torus, 0xffd04a, 0)];
    var pillar = [part(column, 0xfff2b0, 0), part(column, 0xfff2b0, 0)];

    var pos = new Float32Array(DROPS * 3), seeds = [];
    for (var i = 0; i < DROPS; i++) {
      var d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6 + 0.1, Math.random() - 0.5).normalize();
      seeds.push({ d: d, r: 0.5 + Math.random(), p: Math.random() });
    }
    var pgeo = keep(new THREE.BufferGeometry());
    pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var sparks = new THREE.Points(pgeo, keep(new THREE.PointsMaterial({ color: 0xffe58a, size: 0.32, map: tex,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    sparks.frustumCulled = false; group.add(sparks);
    sparks.onBeforeRender = function (renderer, sc, cam) { camera = cam; };

    var flash = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: tex, color: 0xfff4c2, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })));
    group.add(flash);

    return { t: 0, group: group, owned: owned, from: from, to: to, aura: aura, rings: rings, pillar: pillar,
      sparks: sparks, pos: pos, seeds: seeds, flash: flash };
  }

  function animLight(f) {
    var t = f.t, i;
    var charge = clamp(t / CHARGE), drop = clamp((t - CHARGE) / 0.18), after = clamp((t - HIT) / (END - HIT));
    var hit = t >= HIT, fade = clamp((t - HIT) / 0.35);

    /* 1. hào quang quanh cá: phình to rồi tan khi cột sáng giáng xuống */
    for (i = 0; i < f.aura.length; i++) {
      var a = f.aura[i];
      a.visible = !hit;
      a.position.copy(f.from);
      a.rotation.set(t * 3 + i, t * 5 + i * 2, 0);
      a.scale.setScalar(0.25 + 0.35 * charge + 0.08 * Math.sin(t * 20 + i));
      a.material.opacity = 0.5 * charge * (1 - drop);
    }

    /* 2. cột sáng: rơi từ trên xuống mục tiêu */
    for (i = 0; i < f.pillar.length; i++) {
      var c = f.pillar[i];
      c.visible = t >= CHARGE && fade < 1;
      c.position.copy(f.to); c.position.y += 3;
      c.scale.set(1 - i * 0.4, 6, 1 - i * 0.4);
      c.rotation.y = t * 4;
      c.material.opacity = 0.75 * (i ? 0.6 : 1) * drop * (1 - fade);
    }

    /* 3. sóng quang lan trên mặt đất */
    for (i = 0; i < f.rings.length; i++) {
      var r = f.rings[i];
      var w = clamp((t - CHARGE - i * 0.05) / 0.45);
      r.visible = w > 0 && w < 1;
      r.position.copy(f.to);
      if (camera) r.quaternion.copy(camera.quaternion);
      if (i === 2) r.rotateX(Math.PI / 2.4);
      r.scale.setScalar(0.3 + w * (3.6 + i));
      r.material.opacity = 1 - w;
    }

    /* 4. đốm vàng: tụ về cá → cuốn lên theo cột → bắn tung */
    var p = f.pos;
    for (i = 0; i < f.seeds.length; i++) {
      var sd = f.seeds[i], x, y, z;
      if (t < CHARGE) {
        var rr = 3 * sd.r * (1 - ((charge * 1.5 + sd.p) % 1));
        x = f.from.x + sd.d.x * rr; y = f.from.y + sd.d.y * rr; z = f.from.z + sd.d.z * rr;
      } else if (t < HIT) {
        var up = (drop + sd.p * 0.25) * 7;
        x = f.to.x + sd.d.x * (1.2 - up * 0.12); y = f.to.y - 1 + up; z = f.to.z + sd.d.z * (1.2 - up * 0.12);
      } else {
        var q = 5 * sd.r * (1 - (1 - after) * (1 - after));
        x = f.to.x + sd.d.x * q; y = f.to.y + sd.d.y * q * 0.5 + 1.5 * (1 - after); z = f.to.z + sd.d.z * q;
      }
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
    }
    f.sparks.geometry.attributes.position.needsUpdate = true;
    f.sparks.material.opacity = 1 - after;

    /* 5. chớp */
    f.flash.visible = drop > 0 && after < 1;
    f.flash.position.copy(f.to);
    f.flash.scale.setScalar(2 + (hit ? after : drop) * 7);
    f.flash.material.opacity = hit ? (1 - after) * (1 - after) : Math.sin(drop * Math.PI) * 0.9;
  }

  /* ---------- Bảng loài ----------
     Mỗi loài: { build, anim, label }. Giai đoạn 2.3.1c sẽ thêm id vào bảng này. */
  var ULT = {
    red_barito:      { build: buildDragon, anim: animDragon, label: 'Thủy Long' },
    yellow_sentarum: { build: buildLight,  anim: animLight,  label: 'Hoàng Kim Nhật Thực' }
  };
  var GENERIC = animLight;   /* hiệu ứng mẫu chung theo hệ sẽ dùng chung khung này */

  function stop() {
    if (!fx) return;
    if (fx.group.parent) fx.group.parent.remove(fx.group);
    fx.owned.forEach(function (x) { x.dispose(); });
    fx = null;
  }

  function targetPoint(caster, events, i) {
    var ids = null, j, e;
    for (j = i + 1; j < events.length && !ids; j++) {
      e = events[j];
      if (e.type === 'act' && e.uid === caster.unit.uid && e.targets) ids = e.targets;
      else if (e.type === 'damage' && views[e.uid] && views[e.uid].unit.side !== caster.unit.side) ids = [e.uid];
    }
    function foe(v) { return v && v.unit.side !== caster.unit.side && v.shown.alive; }
    var list = (ids || []).map(function (id) { return views[id]; }).filter(foe);
    if (!list.length) list = Object.keys(views).map(function (k) { return views[k]; }).filter(foe);
    if (!list.length) return null;
    var sum = new THREE.Vector3();
    list.forEach(function (v) { sum.add(v.holder.position); });
    return sum.multiplyScalar(1 / list.length);
  }

  /* trả về true nếu đã dựng được hoạt cảnh */
  function cast(events, i) {
    var e = events[i], v = views[e.uid];
    if (!v) { note('không thấy cá tung chiêu'); return false; }
    var def = ULT[v.unit.sid];
    if (!def) return false;
    scene = v.holder.parent;
    if (!scene) { note('không thấy khung cảnh trận'); return false; }
    if (window.AquaFeel && window.AquaFeel.debug().quick) { stats.skipped++; return false; }
    var to = targetPoint(v, events, i);
    if (!to) { note('không thấy mục tiêu'); return false; }
    stop();
    fx = def.build(v.holder.position.clone(), to);
    fx.anim = def.anim || GENERIC;
    scene.add(fx.group);
    fx.anim(fx);
    stats.casts++;
    note(def.label);
    return true;
  }

  var add = arena.add;
  arena.add = function (unit) {
    var view = add.apply(this, arguments);
    if (view && view.holder && unit) views[unit.uid] = view;
    return view;
  };

  var frame = arena.frame;
  arena.frame = function (rawDt) {
    if (fx) {
      try {
        if (!arena.paused) fx.t += Math.min(rawDt, 0.05) * arena.speed;
        if (fx.t >= END) stop(); else fx.anim(fx);
      } catch (err) { stats.errors++; console.warn('[AquaUlt]', err); note('lỗi ' + err.message); stop(); }
    }
    return frame.apply(this, arguments);
  };

  var play = arena.play;
  arena.play = async function (events, battle) {
    for (var i = 0; i < events.length; i++) {
      var casting = false;
      if (events[i].type === 'cutin') {
        try { casting = cast(events, i); }
        catch (err) { stats.errors++; console.warn('[AquaUlt]', err); note('lỗi ' + err.message); stop(); }
      }
      await play.call(arena, [events[i]], battle);
      if (casting) await arena.wait(HIT - CUTIN_WAIT); /* số sát thương hiện đúng lúc va chạm */
    }
  };

  function reset() { stop(); views = {}; scene = camera = null; }
  var open = arena.open, close = arena.close;
  arena.open = function () { reset(); return open.apply(this, arguments); };
  arena.close = function () { reset(); return close.apply(this, arguments); };

  window.AquaUlt = { version: '31.3.3', debug: function () { return { active: !!fx, ready: !!scene, stats: stats }; } };
})();

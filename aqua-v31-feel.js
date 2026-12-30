/* Aqua Life 3D · v31.3 Combat Feel (sidecar: chỉ thêm hiệu ứng, không đụng save/sát thương).
   Hit-stop 60–90ms, rung nhẹ, cut-in Tuyệt Kỹ, tối nền 30%, công tắc Quick-Ult. Tắt: thêm ?feel=0 vào URL. */
(function () {
  'use strict';
  var AQ = window.AQ, arena = AQ && AQ.arena;
  if (window.AquaFeel || !arena || !arena.play || !arena.frame || /[?&]feel=0/.test(location.search)) return;

  var D = document, KEY = 'aqualife_v31_quickult';
  var quick = false;
  try { quick = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var stopT = 0, shakeT = 0, shakeAmp = 0, cutTimer = 0, stats = { hits: 0, cutins: 0, skipped: 0 };

  var style = D.createElement('style');
  style.textContent =
    '#aqf-dim{position:fixed;inset:0;z-index:15;pointer-events:none;opacity:0;transition:opacity .15s;' +
    'background:radial-gradient(ellipse 75% 45% at 50% 48%,rgba(0,0,0,0) 35%,rgba(0,0,0,.3) 100%),rgba(0,0,0,.12)}' +
    '#aqf-cut{position:fixed;left:-4%;right:-4%;top:24%;z-index:28;pointer-events:none;opacity:0;text-align:center;color:#fff;' +
    'padding:10px 24px;transform:translateX(-40px) skewY(-4deg);transition:opacity .15s,transform .18s;' +
    'background:linear-gradient(90deg,transparent,rgba(4,14,24,.94) 18%,rgba(4,14,24,.94) 82%,transparent);' +
    'border-top:2px solid var(--c);border-bottom:2px solid var(--c);font-family:system-ui,sans-serif;text-shadow:0 2px 6px #000}' +
    '#aqf-cut small{display:block;font-size:12px;font-weight:700;color:var(--c)}#aqf-cut b{display:block;font-size:21px;font-weight:900}' +
    '.aqf-on#aqf-dim{opacity:1}.aqf-on#aqf-cut{opacity:1;transform:translateX(0) skewY(-4deg)}' +
    'body.aqf-cutting .ar-banner{visibility:hidden}' +
    '#aqf-quick{position:absolute;left:8px;min-height:40px;padding:0 10px;border-radius:20px;pointer-events:auto;' +
    'border:1px solid #35566a;background:rgba(11,28,40,.92);color:#cfe3ec;font:700 11px system-ui,sans-serif}' +
    '#aqf-quick.on{background:#f7c95c;color:#221600}';
  D.head.appendChild(style);
  function make(id) { var n = D.createElement('div'); n.id = id; D.body.appendChild(n); return n; }
  var dim = make('aqf-dim'), cut = make('aqf-cut');
  var cutWho = cut.appendChild(D.createElement('small')), cutSkill = cut.appendChild(D.createElement('b'));

  function canvas() { return AQ.tank && AQ.tank.renderer && AQ.tank.renderer.domElement; }
  function endCut() {
    clearTimeout(cutTimer);
    dim.classList.remove('aqf-on'); cut.classList.remove('aqf-on'); D.body.classList.remove('aqf-cutting');
  }
  function reset() {
    stopT = shakeT = 0; endCut();
    var c = canvas(); if (c) c.style.transform = '';
  }

  function hit(kind) {
    if (kind === 'dot') return;
    var big = kind === 'crit' || kind === 'break';
    stopT = big ? 0.09 : kind === 'weak' ? 0.075 : 0.06;
    shakeT = big ? 0.18 : 0.12;
    shakeAmp = big ? 5 : 2.5;
    stats.hits++;
  }
  function cutIn(e, battle) {
    var u = battle && battle.get(e.uid), sk = AQ.data.SKILLS_DB[e.skill];
    if (!u || !sk) return;
    var el = AQ.data.ELEMENTS_DB[u.element];
    cut.style.setProperty('--c', el.color);
    cutWho.textContent = el.icon + ' ' + u.name;
    cutSkill.textContent = sk.name.toUpperCase();
    endCut();
    dim.classList.add('aqf-on'); cut.classList.add('aqf-on'); D.body.classList.add('aqf-cutting');
    cutTimer = setTimeout(endCut, Math.round(900 / (arena.speed || 1)));
    stats.cutins++;
  }

  /* Hit-stop: chỉ làm chậm trong đúng khung hình này rồi trả lại tốc độ, nên không thể kẹt */
  var frame = arena.frame;
  arena.frame = function (rawDt) {
    var speed = arena.speed, c = canvas();
    if (!arena.paused && stopT > 0) { stopT -= rawDt; arena.speed = speed * 0.05; }
    try { return frame.apply(arena, arguments); }
    finally {
      arena.speed = speed;
      if (c) {
        if (shakeT > 0 && !arena.paused) {
          shakeT -= rawDt;
          c.style.transform = 'translate(' + ((Math.random() - 0.5) * shakeAmp).toFixed(1) + 'px,' +
            ((Math.random() - 0.5) * shakeAmp).toFixed(1) + 'px) scale(1.02)';
        } else if (c.style.transform) c.style.transform = '';
      }
    }
  };

  /* Phát từng sự kiện qua hàm gốc, chèn hiệu ứng ngay trước đó */
  var play = arena.play;
  arena.play = async function (events, battle) {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.type === 'cutin' && quick) { stats.skipped++; continue; }
      try {
        if (e.type === 'damage') hit(e.kind);
        else if (e.type === 'cutin') cutIn(e, battle);
      } catch (err) { console.warn('[AquaFeel]', err); }
      await play.call(arena, [e], battle);
    }
  };

  var close = arena.close;
  arena.close = function () { reset(); return close.apply(arena, arguments); };

  setInterval(function () {
    var box = D.querySelector('#battleHud .bt-bottom'), ults = box && box.querySelector('.bt-ults');
    if (!ults) return;
    var b = box.querySelector('#aqf-quick');
    if (!b) {
      box.style.position = 'relative';
      b = box.appendChild(D.createElement('button'));
      b.id = 'aqf-quick'; b.type = 'button';
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        quick = !quick;
        try { localStorage.setItem(KEY, quick ? '1' : '0'); } catch (e) {}
        paint(b);
      });
      paint(b);
    }
    b.style.top = (ults.offsetTop + 9) + 'px';
  }, 300);
  function paint(b) {
    b.textContent = quick ? '⚡ Quick-Ult: BẬT' : '⚡ Quick-Ult: TẮT';
    b.classList.toggle('on', quick);
    b.setAttribute('aria-pressed', String(quick));
  }

  window.AquaFeel = { version: '31.3', debug: function () { return { quick: quick, stats: stats }; } };
})();

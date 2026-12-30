/* Aqua Life 3D · v31.4.0 Roster Pack (Sidecar IIFE, tắt nhanh với ?pack=0).
   Bước 3.1 + 3.2 Lô 1:
   - Khung dữ liệu Dual-Axis Bio-Grounded Rarity cho cả 12 mục cá săn mồi (6 hệ thật, không trùng sid).
   - Pipeline 3D chuẩn Red Barito dùng chung: PBR canvas (Albedo/Normal/Roughness/Metalness),
     Sobel normal map, texture cache dùng chung, mắt đa lớp, lỗ mũi ống, vây tách tia & xương vây,
     rig cột sống đa đốt tương thích Hồ + Đấu trường + Thumbnail + Trang phục.
   - Lô 1 Rig A hoàn chỉnh (3 loài): Cá Lóc Nữ Hoàng, Cá Lóc Vây Xanh, Pháo Hoa Đốm Vàng. */
(function () {
  'use strict';
  var AQ = window.AQ, THREE = window.THREE;
  if (window.AquaPack || !AQ || !AQ.data || !AQ.rpg || !AQ.models || !THREE || /[?&]pack=0/.test(location.search)) return;

  var D = AQ.data, R = AQ.rpg, M = AQ.models;
  var VERSION = '31.4.0';
  var isMob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seeded(str) {
    var h = 2166136261;
    str = String(str || 'aq');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mixHex(a, b, t) {
    return '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1)).getHexString();
  }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function computeNormalsFast(geo) {
    var posAttr = geo.attributes.position; if (!posAttr) return;
    var normAttr = geo.attributes.normal, p = posAttr.array, count = p.length;
    if (!normAttr || normAttr.array.length !== count) { geo.computeVertexNormals(); return; }
    var n = normAttr.array; n.fill(0);
    var idx = geo.index;
    if (idx) {
      var ia = idx.array;
      for (var i = 0, l = ia.length; i < l; i += 3) {
        var a = ia[i] * 3, b = ia[i + 1] * 3, c = ia[i + 2] * 3;
        var cbx = p[c] - p[b], cby = p[c + 1] - p[b + 1], cbz = p[c + 2] - p[b + 2];
        var abx = p[a] - p[b], aby = p[a + 1] - p[b + 1], abz = p[a + 2] - p[b + 2];
        var nx = cby * abz - cbz * aby, ny = cbz * abx - cbx * abz, nz = cbx * aby - cby * abx;
        n[a] += nx; n[a + 1] += ny; n[a + 2] += nz;
        n[b] += nx; n[b + 1] += ny; n[b + 2] += nz;
        n[c] += nx; n[c + 1] += ny; n[c + 2] += nz;
      }
    }
    for (var k = 0; k < count; k += 3) {
      var lx = n[k], ly = n[k + 1], lz = n[k + 2], len = Math.sqrt(lx * lx + ly * ly + lz * lz);
      if (len > 0) { var inv = 1 / len; n[k] = lx * inv; n[k + 1] = ly * inv; n[k + 2] = lz * inv; }
    }
    normAttr.needsUpdate = true;
  }

  /* =========================================================================
     1. DUAL-AXIS BIO-GROUNDED RARITY & 12-ITEM PREDATOR CATALOG
     ========================================================================= */
  var BIO_RARITY = {
    abundant: { ord: 0, label: 'Phổ thông', mult: 1.00, color: '#9fb0ba' },
    uncommon: { ord: 1, label: 'Ít gặp',    mult: 1.03, color: '#64b5f6' },
    scarce:   { ord: 2, label: 'Quý hiếm',  mult: 1.06, color: '#ba68c8' },
    endemic:  { ord: 3, label: 'Đặc hữu',   mult: 1.10, color: '#ffb74d' },
    relict:   { ord: 4, label: 'Cổ sinh',   mult: 1.14, color: '#ff5c8a' }
  };

  var MORPHS = {
    wild:      { name: 'Tự nhiên (Wild)',          floor: 'Common', bonus: 0.00, skin: null },
    melanic:   { name: 'Hắc sắc (Melanic)',        floor: 'Rare',   bonus: 0.03, skin: null },
    xanthic:   { name: 'Hoàng kim (Xanthic)',      floor: 'Ultra',  bonus: 0.06, skin: null },
    platinum:  { name: 'Đột biến Platinum',        floor: 'Mythic', bonus: 0.12, skin: 'platinum' },
    bloodgold: { name: 'Đột biến Bloodgold',       floor: 'Mythic', bonus: 0.12, skin: 'bloodgold' },
    albino:    { name: 'Đột biến Albino',          floor: 'Mythic', bonus: 0.12, skin: 'albino' }
  };

  /* Đảm bảo không đảo ngược thang 5 bậc Blindbox: Common < Rare < Ultra (14%) < Super (8%) < Mythic (4%) */
  function maxTier(a, b) {
    var oa = (D.RARITY[a] && D.RARITY[a].ord) || 0;
    var ob = (D.RARITY[b] && D.RARITY[b].ord) || 0;
    return oa >= ob ? a : b;
  }

  function resolveDualRarity(baseRarity, bioKey, morphKey) {
    var mo = MORPHS[morphKey] || MORPHS.wild;
    var r = maxTier(baseRarity || 'Common', mo.floor);
    if (bioKey === 'relict' && r === 'Common') r = 'Rare';
    return r;
  }

  function S(name, type, target, mult, extra) {
    return Object.assign({
      name: name, type: type, target: target, mult: mult, hits: 1,
      tough: type === 'basic' ? 20 : (type === 'skill' ? 35 : 60), fx: [], desc: ''
    }, extra || {});
  }
  function stats(hp, atk, def, spd, crit, critDmg, res) {
    return { hp: hp, atk: atk, def: def, spd: spd, crit: crit, critDmg: critDmg, res: res };
  }

  /* Khung 12 mục cá săn mồi mới (Lô 1: implemented=true; Lô 2-3: khung dữ liệu Dual-Axis chờ dựng model) */
  var CATALOG = {
    /* --- LÔ 1 · RIG A (HOÀN CHỈNH 3D + SKILL + PASSIVE) --- */
    channa_queen: {
      sid: 'channa_queen', batch: 1, implemented: true, rig: 'A', taxon: 'Channa aurantimaculata',
      name: 'Cá Lóc Nữ Hoàng', evo: ['Nữ Hoàng Non', 'Cá Lóc Nữ Hoàng', 'Nữ Hoàng Hoàng Kim'],
      element: 'light', role: 'Đấu sĩ / Áp chế hào quang',
      bioRarity: 'endemic', rarity: 'Super', morphGroup: 'channa', allowedMorphs: ['wild', 'xanthic', 'platinum', 'bloodgold', 'albino'],
      stats: stats(590, 98, 56, 106, 0.13, 1.65, 0.16),
      skills: ['queen_snap', 'auranti_flare', 'auranti_ult'], passive: 'regal_crest',
      shape: { len: 1.04, h: 0.86, w: 0.94, head: 0.74, tail: 'round', dorsal: 'long', anal: 'long' },
      pal: { top: '#3b2416', mid: '#c86a22', belly: '#f4c77b', fin: '#e88b26', pat: 'bands', patColor: '#1b110d', eye: '#ff9c2a' }
    },
    channa_bluefin: {
      sid: 'channa_bluefin', batch: 1, implemented: true, rig: 'A', taxon: 'Channa andrao',
      name: 'Cá Lóc Vây Xanh', evo: ['Vây Xanh Non', 'Cá Lóc Vây Xanh', 'Lam Long Vây Xanh'],
      element: 'water', role: 'Tốc độ / Xuyên phá Toughness',
      bioRarity: 'scarce', rarity: 'Rare', morphGroup: 'channa', allowedMorphs: ['wild', 'melanic', 'platinum', 'albino'],
      stats: stats(485, 95, 44, 118, 0.16, 1.62, 0.12),
      skills: ['andrao_dart', 'cobalt_surge', 'andrao_ult'], passive: 'stream_dart',
      shape: { len: 0.90, h: 0.80, w: 0.86, head: 0.68, tail: 'round', dorsal: 'sail', anal: 'long' },
      pal: { top: '#1d2d3d', mid: '#2f6ea8', belly: '#9ad0ec', fin: '#2589ff', pat: 'spots', patColor: '#b83227', eye: '#ff3b28' }
    },
    channa_firework_gold: {
      sid: 'channa_firework_gold', batch: 1, implemented: true, rig: 'A', taxon: 'Channa pulchra',
      name: 'Pháo Hoa Đốm Vàng', evo: ['Pháo Hoa Non', 'Pháo Hoa Đốm Vàng', 'Kim Tinh Pháo Hoa'],
      element: 'fire', role: 'Sát thủ / Chí mạng tàn lửa',
      bioRarity: 'endemic', rarity: 'Ultra', morphGroup: 'channa', allowedMorphs: ['wild', 'xanthic', 'bloodgold', 'platinum', 'albino'],
      stats: stats(530, 108, 46, 110, 0.17, 1.72, 0.10),
      skills: ['spark_bite', 'firework_burst', 'firework_ult'], passive: 'ember_sparks',
      shape: { len: 0.98, h: 0.84, w: 0.90, head: 0.72, tail: 'round', dorsal: 'long', anal: 'long' },
      pal: { top: '#24231b', mid: '#5a5034', belly: '#d9a45b', fin: '#eb7424', pat: 'spots', patColor: '#ffd447', eye: '#ffb627' }
    },

    /* --- LÔ 2 · RIG A (KHUNG DỮ LIỆU DUAL-AXIS, MODEL DỰNG Ở LƯỢT 2) --- */
    channa_bengal_fire: {
      sid: 'channa_bengal_fire', batch: 2, implemented: false, rig: 'A', taxon: 'Channa stewartii (Red)',
      name: 'Bengal Lửa', evo: ['Bengal Lửa Non', 'Bengal Lửa', 'Hỏa Long Bengal'],
      element: 'fire', role: 'Đốt cháy / Đột kích',
      bioRarity: 'scarce', rarity: 'Ultra', morphGroup: 'bengal', allowedMorphs: ['wild', 'bloodgold', 'platinum'],
      stats: stats(510, 104, 45, 112, 0.15, 1.66, 0.10),
      skills: ['bite', 'flame_dance', 'flame_ult'], passive: 'kindle',
      shape: { len: 0.96, h: 0.82, w: 0.88, head: 0.70, tail: 'round', dorsal: 'long', anal: 'long' },
      pal: { top: '#4a120a', mid: '#d63f1e', belly: '#ff9b54', fin: '#ff5c24', pat: 'bands', patColor: '#1f0805', eye: '#ffae2b' }
    },
    channa_bengal_ice: {
      sid: 'channa_bengal_ice', batch: 2, implemented: false, rig: 'A', taxon: 'Channa stewartii (Blue)',
      name: 'Bengal Băng', evo: ['Bengal Băng Non', 'Bengal Băng', 'Hàn Băng Bengal'],
      element: 'water', role: 'Khống chế / Làm chậm lượt',
      bioRarity: 'uncommon', rarity: 'Rare', morphGroup: 'bengal', allowedMorphs: ['wild', 'platinum', 'albino'],
      stats: stats(540, 88, 54, 108, 0.12, 1.56, 0.16),
      skills: ['spit', 'shock', 'quake_ult'], passive: 'static',
      shape: { len: 0.96, h: 0.82, w: 0.88, head: 0.70, tail: 'round', dorsal: 'long', anal: 'long' },
      pal: { top: '#18374a', mid: '#48a4d6', belly: '#d4f2ff', fin: '#6dd5ff', pat: 'spots', patColor: '#0e2230', eye: '#7ee8ff' }
    },
    channa_emperor: {
      sid: 'channa_emperor', batch: 2, implemented: false, rig: 'A', taxon: 'Channa barca',
      name: 'Cá Lóc Hoàng Đế', evo: ['Hoàng Đế Non', 'Cá Lóc Hoàng Đế', 'Barca Đế Vương'],
      element: 'ancient', role: 'Chủ lực / Uy áp cổ đại',
      bioRarity: 'relict', rarity: 'Mythic', morphGroup: 'channa', allowedMorphs: ['wild', 'xanthic', 'platinum', 'bloodgold'],
      stats: stats(640, 114, 62, 106, 0.15, 1.75, 0.20),
      skills: ['bite', 'gold_guard', 'gold_ult'], passive: 'dragonscale',
      shape: { len: 1.08, h: 0.88, w: 0.96, head: 0.76, tail: 'round', dorsal: 'sail', anal: 'long' },
      pal: { top: '#1d3640', mid: '#4e8a8c', belly: '#d8e3c8', fin: '#49b5c4', pat: 'spots', patColor: '#121821', eye: '#f2b830' }
    },
    polypterus_albino: {
      sid: 'polypterus_albino', batch: 2, implemented: false, rig: 'A', taxon: 'Polypterus senegalus (Albino)',
      name: 'Cá Cửu Sừng Albino', evo: ['Cửu Sừng Non', 'Cá Cửu Sừng Albino', 'Bạch Long Cửu Sừng'],
      element: 'light', role: 'Đột biến / Thanh tẩy & Bền bỉ',
      bioRarity: 'relict', rarity: 'Super', morphGroup: 'polypterus', allowedMorphs: ['albino', 'platinum'],
      stats: stats(580, 92, 58, 98, 0.11, 1.58, 0.22),
      skills: ['tail_slap', 'blessing', 'lumen_ult'], passive: 'grace',
      shape: { len: 1.15, h: 0.68, w: 0.82, head: 0.72, tail: 'round', dorsal: 'spiky', anal: 'small', whiskers: 'mouth' },
      pal: { top: '#f5ded8', mid: '#fff3ee', belly: '#ffffff', fin: '#ffd6cc', pat: 'plain', patColor: '#e8b6aa', eye: '#ff2b3c' }
    },
    polypterus_emperor: {
      sid: 'polypterus_emperor', batch: 2, implemented: false, rig: 'A', taxon: 'Polypterus endlicheri',
      name: 'Cá Cửu Sừng Hoàng Đế', evo: ['Cửu Sừng Đế Non', 'Cá Cửu Sừng Hoàng Đế', 'Cổ Long Cửu Sừng'],
      element: 'ancient', role: 'Đấu sĩ giáp vảy ganoid',
      bioRarity: 'endemic', rarity: 'Ultra', morphGroup: 'polypterus', allowedMorphs: ['wild', 'melanic', 'platinum', 'bloodgold'],
      stats: stats(625, 102, 68, 92, 0.12, 1.65, 0.16),
      skills: ['bite', 'armor_crush', 'fossil_ult'], passive: 'fossil',
      shape: { len: 1.18, h: 0.70, w: 0.88, head: 0.78, tail: 'round', dorsal: 'spiky', anal: 'small', whiskers: 'mouth' },
      pal: { top: '#4a3d28', mid: '#9e8558', belly: '#dfd1b0', fin: '#7d673f', pat: 'bands', patColor: '#1a140b', eye: '#e3ad3b' }
    },

    /* --- LÔ 3 · RIG B / C / D (KHUNG DỮ LIỆU DUAL-AXIS, MODEL DỰNG Ở LƯỢT 3) --- */
    arapaima_giant: {
      sid: 'arapaima_giant', batch: 3, implemented: false, rig: 'B', taxon: 'Arapaima gigas',
      name: 'Cá Hải Tượng Long', evo: ['Hải Tượng Non', 'Cá Hải Tượng Long', 'Cổ Long Amazon'],
      element: 'ancient', role: 'Đỡ đòn khổng lồ / Kháng Break',
      bioRarity: 'endemic', rarity: 'Super', morphGroup: 'arapaima', allowedMorphs: ['wild', 'bloodgold', 'platinum'],
      stats: stats(780, 106, 74, 84, 0.10, 1.60, 0.22),
      skills: ['tail_slap', 'gold_guard', 'fossil_ult'], passive: 'fossil',
      shape: { len: 1.32, h: 0.76, w: 0.86, head: 0.82, tail: 'round', dorsal: 'rear', anal: 'rear' },
      pal: { top: '#242b26', mid: '#636e62', belly: '#d9cfc2', fin: '#d13826', pat: 'scales', patColor: '#d9442a', eye: '#d98a2b' }
    },
    catfish_redtail: {
      sid: 'catfish_redtail', batch: 3, implemented: false, rig: 'D', taxon: 'Phractocephalus hemioliopterus',
      name: 'Cá Hồng Vĩ', evo: ['Hồng Vĩ Non', 'Cá Hồng Vĩ', 'Hồng Vĩ Bá Vương'],
      element: 'water', role: 'Áp chế đáy / Nuốt chửng',
      bioRarity: 'uncommon', rarity: 'Rare', morphGroup: 'catfish', allowedMorphs: ['wild', 'xanthic', 'platinum', 'albino'],
      stats: stats(670, 92, 62, 88, 0.09, 1.55, 0.16),
      skills: ['bite', 'mud_wall', 'quake_ult'], passive: 'follower',
      shape: { len: 1.06, h: 0.82, w: 1.18, head: 1.0, tail: 'round', dorsal: 'small', anal: 'long', whiskers: 'long' },
      pal: { top: '#221f1c', mid: '#4b453e', belly: '#f4efe6', fin: '#e83e2a', pat: 'marble', patColor: '#12100e', eye: '#e0b04f' }
    },
    catfish_walking: {
      sid: 'catfish_walking', batch: 3, implemented: false, rig: 'D', taxon: 'Clarias batrachus',
      name: 'Cá Trê', evo: ['Cá Trê Non', 'Cá Trê', 'Trê Đồng Lão Luyện'],
      element: 'wood', role: 'Thở phụ / Bám trụ HP thấp',
      bioRarity: 'abundant', rarity: 'Common', morphGroup: 'catfish', allowedMorphs: ['wild', 'melanic', 'albino'],
      stats: stats(560, 82, 54, 94, 0.08, 1.50, 0.15),
      skills: ['tail_slap', 'moss_spore', 'quake_ult'], passive: 'bloodlust',
      shape: { len: 1.04, h: 0.72, w: 1.04, head: 0.92, tail: 'round', dorsal: 'long', anal: 'long', whiskers: 'long' },
      pal: { top: '#292622', mid: '#564e44', belly: '#b8aa96', fin: '#494138', pat: 'spots', patColor: '#191612', eye: '#c4ad5e' }
    },
    electric_eel: {
      sid: 'electric_eel', batch: 3, implemented: false, rig: 'C', taxon: 'Electrophorus electricus',
      name: 'Cá Chình Điện', evo: ['Chình Điện Non', 'Cá Chình Điện', 'Lôi Long Vực Sông'],
      element: 'dark', role: 'Phát điện / Phá Toughness & Choáng',
      bioRarity: 'scarce', rarity: 'Ultra', morphGroup: 'eel', allowedMorphs: ['wild', 'melanic', 'xanthic'],
      stats: stats(515, 102, 46, 114, 0.16, 1.68, 0.12),
      skills: ['tail_slap', 'shock', 'storm_ult'], passive: 'static',
      shape: { len: 1.38, h: 0.48, w: 0.58, head: 0.65, tail: 'whip', dorsal: 'none', anal: 'ribbon' },
      pal: { top: '#1c2026', mid: '#3a424c', belly: '#e8762c', fin: '#45515e', pat: 'stripes', patColor: '#82d8ff', eye: '#ffe14d' }
    }
  };

  /* =========================================================================
     2. ĐĂNG KÝ SKILL, PASSIVE, SPECIES & BATTLE HOOKS (CHỈ LÔ 1 VÀO GAME)
     ========================================================================= */
  var PACK_SKILLS = {
    queen_snap:     S('Ngoạm Vương Miện', 'basic', 'enemy', 1.05, { tough: 22, fx: [{ t: 'defDown', ch: 0.30, v: 0.18, d: 2 }], desc: 'Cắn mạnh, 30% bào 18% giáp.' }),
    auranti_flare:  S('Hào Quang Vằn Vàng', 'skill', 'splash', 1.45, { tough: 38, fx: [{ t: 'defDown', v: 0.28, d: 2 }, { t: 'burn', ch: 0.55, v: 0.22, d: 2 }], desc: 'Quét lan, bào 28% giáp và có thể gây Cháy.' }),
    auranti_ult:    S('Nữ Hoàng Áp Chế', 'ult', 'enemies', 2.05, { tough: 65, fx: [{ t: 'defDown', v: 0.35, d: 2 }, { t: 'delay', v: 0.22 }], desc: 'Uy áp toàn sân, bào giáp sâu và đẩy lùi lượt.' }),

    andrao_dart:    S('Phi Tiễn Vây Xanh', 'basic', 'enemy', 0.96, { tough: 24, fx: [{ t: 'slow', ch: 0.35, v: 0.20, d: 1 }], desc: 'Lao nhanh, dễ làm chậm mục tiêu.' }),
    cobalt_surge:   S('Sóng Lam Xuyên Phá', 'skill', 'enemy', 1.85, { tough: 48, fx: [{ t: 'defDown', v: 0.30, d: 2 }, { t: 'delay', v: 0.15 }], desc: 'Đột kích xuyên giáp và đẩy lùi lượt.' }),
    andrao_ult:     S('Bão Lam Liên Hoàn', 'ult', 'enemy', 0.78, { hits: 4, tough: 22, fx: [{ t: 'slow', ch: 1, v: 0.25, d: 2 }], desc: '4 đòn tốc độ cao, phá mạnh thanh giáp & làm chậm.' }),

    spark_bite:     S('Cắn Tia Lửa', 'basic', 'enemy', 1.02, { tough: 20, fx: [{ t: 'burn', ch: 0.35, v: 0.18, d: 2 }], desc: 'Táp nhanh, 35% gây Cháy.' }),
    firework_burst: S('Pháo Hoa Nở Rộ', 'skill', 'splash', 1.42, { tough: 36, fx: [{ t: 'burn', v: 0.32, d: 2 }, { t: 'bleed', ch: 0.65, v: 0.22, d: 2 }], desc: 'Nổ đốm vàng đánh lan, gây Cháy và Chảy máu.' }),
    firework_ult:   S('Mưa Sao Pháo Hoa', 'ult', 'enemies', 0.85, { hits: 3, tough: 24, fx: [{ t: 'burn', v: 0.42, d: 3 }], desc: '3 đợt pháo hoa toàn sân, thiêu đốt 3 lượt.' })
  };

  var PACK_PASSIVES = {
    regal_crest:  { name: 'Vương Miện Lóc', desc: 'Đầu lượt tạo khiên tới 8% HP; +15% sát thương lên mục tiêu Giáp↓ hoặc Vỡ Giáp.' },
    stream_dart:  { name: 'Phi Tiễn Suối',  desc: '+15% CRIT khi HP từ 70% trở lên; +20% lực phá thanh giáp.' },
    ember_sparks: { name: 'Tàn Lửa Vàng',   desc: '+12% CRIT DMG; kỹ năng/tuyệt kỹ chí mạng 60% gây Cháy.' }
  };

  Object.keys(PACK_SKILLS).forEach(function (k) { if (!D.SKILLS_DB[k]) D.SKILLS_DB[k] = PACK_SKILLS[k]; });
  Object.keys(PACK_PASSIVES).forEach(function (k) { if (!D.PASSIVES[k]) D.PASSIVES[k] = PACK_PASSIVES[k]; });

  var ACTIVE_IDS = {};
  var PACK_NAME_TO_ID = {};
  Object.keys(CATALOG).forEach(function (sid) {
    var c = CATALOG[sid];
    PACK_NAME_TO_ID[c.name] = sid;
    c.evo.forEach(function (e) { PACK_NAME_TO_ID[e] = sid; });
    if (!c.implemented) return;
    ACTIVE_IDS[sid] = c;
    if (!D.SPECIES_DB[sid]) {
      D.SPECIES_DB[sid] = {
        capturable: true, boss: false, pack: true, rig: c.rig,
        bioRarity: c.bioRarity, taxon: c.taxon, role: c.role,
        name: c.name, rarity: c.rarity, element: c.element,
        evo: c.evo.slice(), stats: Object.assign({}, c.stats),
        skills: c.skills.slice(), passive: c.passive,
        shape: Object.assign({}, c.shape), pal: Object.assign({}, c.pal)
      };
    }
  });

  /* Thêm vào Cửa hàng (tab Cá & Blindbox) nếu chưa có */
  var shopAdditions = [
    { id: 'buy_channa_bluefin', tab: 'fish', name: 'Cá Lóc Vây Xanh', icon: '🔵', desc: 'Channa andrao · Hệ Thủy, tốc độ & phá giáp', price: 180, cur: 'xu', type: 'fish', ref: 'channa_bluefin', confirm: true },
    { id: 'buy_channa_firework_gold', tab: 'fish', name: 'Pháo Hoa Đốm Vàng', icon: '🎇', desc: 'Channa pulchra · Hệ Hỏa, chí mạng & thiêu đốt', price: 240, cur: 'xu', type: 'fish', ref: 'channa_firework_gold', confirm: true },
    { id: 'buy_channa_queen', tab: 'fish', name: 'Cá Lóc Nữ Hoàng', icon: '👑', desc: 'Channa aurantimaculata · Hệ Quang, hào quang áp chế', price: 48, cur: 'ngoc', type: 'fish', ref: 'channa_queen', confirm: true }
  ];
  shopAdditions.forEach(function (it) {
    if (!D.SHOP_DB.some(function (x) { return x.id === it.id; })) D.SHOP_DB.push(it);
  });

  /* Bọc Battle.prototype cho 3 nội tại mới */
  if (AQ.Battle && AQ.Battle.prototype && !AQ.Battle.prototype._aqPackPatched) {
    var BP = AQ.Battle.prototype;
    BP._aqPackPatched = true;
    var origNext = BP.next, origDmg = BP.damageCalc, origStrike = BP.strike;

    BP.next = function () {
      var res = origNext.apply(this, arguments);
      if (res && res.unit && res.unit.alive && !res.skip && this.has(res.unit, 'regal_crest')) {
        var u = res.unit, cap = Math.round(u.maxHp * 0.08);
        if (u.shield < cap) {
          var add = cap - u.shield;
          u.shield = cap;
          res.events.push({ type: 'shield', uid: u.uid, amount: add, shield: u.shield });
        }
      }
      return res;
    };

    BP.damageCalc = function (a, t, mult) {
      var boostedCrit = 0;
      if (a && this.has(a, 'stream_dart') && a.hp >= a.maxHp * 0.7) {
        boostedCrit = 0.15;
        a.stats.crit += boostedCrit;
      }
      var res;
      try {
        res = origDmg.apply(this, arguments);
      } finally {
        if (boostedCrit) a.stats.crit -= boostedCrit;
      }
      if (a && t && this.has(a, 'regal_crest') && (t.broken || this.modSum(t, 'defDown') > 0)) {
        res.v *= 1.15;
      }
      if (a && res.crit && this.has(a, 'ember_sparks')) {
        res.v *= 1.12;
      }
      return res;
    };

    BP.strike = function (a, t, sk, ev) {
      var prevTough = sk ? sk.tough : 0;
      var changedTough = false;
      if (a && sk && this.has(a, 'stream_dart') && prevTough > 0) {
        sk = Object.assign({}, sk, { tough: Math.round(prevTough * 1.2) });
        changedTough = true;
      }
      var real = origStrike.call(this, a, t, sk, ev);
      if (changedTough && t && t.alive && !t.broken) { /* toughness đã tính trong origStrike */ }
      if (a && t && t.alive && sk && sk.type !== 'basic' && this.has(a, 'ember_sparks') && this.rng() < 0.6) {
        var lastEv = ev && ev[ev.length - 1];
        if (lastEv && lastEv.type === 'damage' && lastEv.kind === 'crit') {
          this.applyFx(a, t, sk, { t: 'burn', v: 0.22, d: 2 }, real, ev);
        }
      }
      return real;
    };
  }

  /* =========================================================================
     3. BỌC RPG (DUAL-AXIS RARITY, BLINDBOX 46/28/14/8/4, KHÔI PHỤC SAVE)
     ========================================================================= */
  var origSpeciesId = R.speciesId;
  var origCreateFish = R.createFish;
  var origRarityOf = R.rarityOf;
  var origFishStats = R.fishStats;

  R.speciesId = function (f) {
    if (f && f.rpg && f.rpg.sid && D.SPECIES_DB[f.rpg.sid]) return f.rpg.sid;
    if (f && f.species && PACK_NAME_TO_ID[f.species] && D.SPECIES_DB[PACK_NAME_TO_ID[f.species]]) {
      return PACK_NAME_TO_ID[f.species];
    }
    return origSpeciesId.apply(this, arguments);
  };

  R.createFish = function (sid, level, opts) {
    opts = opts || {};
    var f = origCreateFish.call(this, sid, level, opts);
    var cat = CATALOG[sid];
    if (cat && f && f.rpg) {
      var morph = opts.morph || (opts.skin && MORPHS[opts.skin] ? opts.skin : 'wild');
      f.rpg.bioRarity = cat.bioRarity;
      f.rpg.morph = morph;
      f.rpg.packRarity = resolveDualRarity(opts.rarity || cat.rarity, cat.bioRarity, morph);
    }
    return f;
  };

  R.rarityOf = function (f) {
    if (f && f.rpg && f.rpg.packRarity && D.RARITY[f.rpg.packRarity]) {
      var sp = D.SPECIES_DB[R.speciesId(f)];
      var pr = f.rpg.packRarity;
      if (sp && D.RARITY[pr].ord >= D.RARITY[sp.rarity].ord) return pr;
    }
    return origRarityOf.apply(this, arguments);
  };

  R.fishStats = function (f, state) {
    var st = origFishStats.apply(this, arguments);
    if (!f || !f.rpg) return st;
    var cat = CATALOG[f.rpg.sid];
    if (!cat) return st;
    var bio = BIO_RARITY[f.rpg.bioRarity || cat.bioRarity];
    var morph = MORPHS[f.rpg.morph || (f.rpg.equip && f.rpg.equip.skin) || 'wild'];
    var mult = 1 + ((bio ? bio.mult - 1 : 0) * 0.5) + (morph ? morph.bonus * 0.5 : 0);
    if (mult > 1) {
      st.hp = Math.round(st.hp * mult);
      st.atk = Math.round(st.atk * mult);
      st.def = Math.round(st.def * (1 + (mult - 1) * 0.6));
    }
    return st;
  };

  /* Blindbox 45 xu: Common 46% · Rare 28% · Ultra 14% · Super 8% · Mythic 4% (Ultra > Super) */
  R.rollSpecies = function () {
    var x = Math.random();
    var rar = x < 0.04 ? 'Mythic' : x < 0.12 ? 'Super' : x < 0.26 ? 'Ultra' : x < 0.54 ? 'Rare' : 'Common';
    var pool = Object.keys(D.SPECIES_DB).filter(function (k) {
      var s = D.SPECIES_DB[k];
      return !s.boss && s.rarity === rar;
    });
    if (!pool.length) {
      pool = Object.keys(D.SPECIES_DB).filter(function (k) { return !D.SPECIES_DB[k].boss; });
    }
    var sid = pool[Math.floor(Math.random() * pool.length)] || 'red_barito';
    var mythicSkin = rar === 'Mythic' ? ['platinum', 'bloodgold', 'albino'][Math.floor(Math.random() * 3)] : null;
    var morph = mythicSkin || (rar === 'Ultra' ? (Math.random() < 0.35 ? 'xanthic' : 'wild') : (rar === 'Rare' && Math.random() < 0.25 ? 'melanic' : 'wild'));
    return { sid: sid, rarity: rar, mythicSkin: mythicSkin, morph: morph };
  };

  /* Bọc blindbox tạo cá với morph Dual-Axis khi dùng skin/morph */
  var origAddFish = R.addFish;
  R.addFish = function (st, f) {
    if (f && f.rpg && ACTIVE_IDS[f.rpg.sid]) {
      var cat = ACTIVE_IDS[f.rpg.sid];
      if (!f.rpg.bioRarity) f.rpg.bioRarity = cat.bioRarity;
      if (!f.rpg.morph) f.rpg.morph = (f.rpg.equip && f.rpg.equip.skin && MORPHS[f.rpg.equip.skin]) ? f.rpg.equip.skin : 'wild';
      if (!f.rpg.packRarity) f.rpg.packRarity = resolveDualRarity(cat.rarity, f.rpg.bioRarity, f.rpg.morph);
    }
    return origAddFish.apply(this, arguments);
  };

  /* =========================================================================
     4. BARITO-PARITY PROCEDURAL 3D PIPELINE (DÙNG CHUNG CHO RIG A–D)
     ========================================================================= */
  var geoCache = {};
  var texCache = {};

  function sharedGeo(key, make) {
    if (!geoCache[key]) {
      geoCache[key] = make();
      geoCache[key].userData.shared = true;
    }
    return geoCache[key];
  }

  /* Sobel 3x3 heightfield -> Normal Map canvas */
  function buildNormalCanvas(hBuf, W, H, strength) {
    var nc = document.createElement('canvas');
    nc.width = W; nc.height = H;
    var nctx = nc.getContext('2d');
    var img = nctx.createImageData(W, H), d = img.data;
    for (var y = 0; y < H; y++) {
      var row = y * W, up = y > 0 ? row - W : row, dn = y < H - 1 ? row + W : row;
      for (var x = 0; x < W; x++) {
        var l = x > 0 ? x - 1 : 0, r = x < W - 1 ? x + 1 : x;
        var tl = hBuf[up + l], tr = hBuf[up + r], bl = hBuf[dn + l], br = hBuf[dn + r];
        var nx = -((tr + 2 * hBuf[row + r] + br) - (tl + 2 * hBuf[row + l] + bl)) * strength;
        var ny = -((bl + 2 * hBuf[dn + x] + br) - (tl + 2 * hBuf[up + x] + tr)) * strength;
        var il = 127.5 / Math.sqrt(nx * nx + ny * ny + 1), o = (row + x) * 4;
        d[o] = nx * il + 127.5; d[o + 1] = ny * il + 127.5; d[o + 2] = il + 127.5; d[o + 3] = 255;
      }
    }
    nctx.putImageData(img, 0, 0);
    return nc;
  }

  /* Bóng viền ướt (wet rim light) GLSL ES 1.00 tương thích iOS Safari */
  function addWetRim(mat, rimHex) {
    var u = { value: new THREE.Color(rimHex || '#3a7a96') };
    mat.userData.rim = u;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uAqPackRim = u;
      shader.fragmentShader = 'uniform vec3 uAqPackRim;\n' + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' +
        '  float aqpRim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.8);\n' +
        '  totalEmissiveRadiance += uAqPackRim * aqpRim * 0.65;'
      );
    };
    mat.customProgramCacheKey = function () { return 'aqp-wet-rim-v1'; };
  }

  /* Mắt đa lớp theo tông từng loài */
  function getIrisTexture(key, cOuter, cMid, cInner) {
    var ck = 'iris|' + key;
    if (texCache[ck]) return texCache[ck];
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    var g = cv.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 14, 64, 64, 62);
    gr.addColorStop(0, '#120504');
    gr.addColorStop(0.28, cInner);
    gr.addColorStop(0.62, cMid);
    gr.addColorStop(0.88, cOuter);
    gr.addColorStop(1, '#100604');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 48; i++) {
      var a = i / 48 * Math.PI * 2;
      g.strokeStyle = i % 2 ? 'rgba(255,235,160,0.3)' : 'rgba(20,6,4,0.34)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22);
      g.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58);
      g.stroke();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = isMob ? 2 : 4;
    tex.userData = { shared: true };
    return (texCache[ck] = tex);
  }

  /* Sơn màng vây có tia + gợn Sobel normal map dùng chung */
  function getFinTextures(cacheKey, cfg) {
    if (texCache[cacheKey]) return texCache[cacheKey];
    var W = cfg.fw, H = cfg.fh, n = cfg.rays, w = W / n;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    var hBuf = new Float32Array(W * H);

    var bg = x.createLinearGradient(0, H, 0, 0);
    bg.addColorStop(0, cfg.base);
    bg.addColorStop(0.55, cfg.mid);
    bg.addColorStop(0.88, cfg.tip);
    bg.addColorStop(1, cfg.rim);
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);

    /* Dải sọc / đốm đặc trưng trên vây */
    if (cfg.bands) {
      for (var b = 0; b < cfg.bands.length; b++) {
        var bd = cfg.bands[b];
        x.fillStyle = bd.col;
        x.globalAlpha = bd.alpha;
        x.fillRect(0, H * bd.y0, W, H * (bd.y1 - bd.y0));
      }
      x.globalAlpha = 1;
    }

    /* Tia xương vây + màng giữa tia */
    var rn = seeded(cacheKey);
    for (var i = 0; i < n; i++) {
      var rx = (i + 0.5) * w;
      x.strokeStyle = cfg.rayDark;
      x.lineWidth = Math.max(1.5, w * 0.16);
      x.globalAlpha = 0.62;
      x.beginPath(); x.moveTo(rx, H); x.lineTo(rx, 4); x.stroke();

      x.strokeStyle = cfg.rayLight;
      x.lineWidth = Math.max(1, w * 0.08);
      x.globalAlpha = 0.45;
      x.beginPath(); x.moveTo(rx - w * 0.08, H); x.lineTo(rx - w * 0.08, 6); x.stroke();

      if (cfg.spots) {
        x.fillStyle = cfg.spotColor;
        for (var k = 0; k < 3; k++) {
          var q = rn();
          if (q < 0.35) continue;
          x.globalAlpha = 0.45 + q * 0.35;
          x.beginPath();
          x.ellipse((i + 0.25 + q * 0.5) * w, H * (0.72 - k * 0.22 - q * 0.06), w * 0.22, H * 0.045, 0, 0, Math.PI * 2);
          x.fill();
        }
      }
    }

    /* Viền mép sò nổi bật */
    x.globalAlpha = 0.88;
    x.strokeStyle = cfg.rim;
    x.lineWidth = Math.max(2, H * 0.032);
    x.beginPath();
    x.moveTo(0, 4);
    for (var s = 0; s < n; s++) x.quadraticCurveTo((s + 0.5) * w, 14, (s + 1) * w, 4);
    x.stroke();
    x.globalAlpha = 1;

    /* Heightfield tia vây -> Sobel Normal Map */
    for (var yy = 0; yy < H; yy++) {
      var vt = 1 - yy / H, taper = 1 - 0.45 * vt;
      for (var xx = 0; xx < W; xx++) {
        var u = xx / W * n, frac = u - Math.floor(u);
        var ridge = Math.pow(Math.abs(Math.cos(frac * Math.PI)), 1.35);
        var seg = vt > 0.35 ? Math.sin(vt * 34) * 0.08 * ridge : 0;
        hBuf[yy * W + xx] = clamp((ridge * 0.85 + seg) * taper, 0, 1);
      }
    }
    var nCanvas = buildNormalCanvas(hBuf, W, H, 2.8);

    var map = new THREE.CanvasTexture(cv);
    map.anisotropy = isMob ? 2 : 6;
    map.userData = { shared: true };
    var nmap = new THREE.CanvasTexture(nCanvas);
    nmap.anisotropy = isMob ? 1 : 4;
    nmap.userData = { shared: true };
    return (texCache[cacheKey] = { map: map, nmap: nmap });
  }

  /* =========================================================================
     5. BẢNG HÌNH THÁI & PBR CHO LÔ 1 RIG A (3 LOÀI CHANNA)
     ========================================================================= */
  var RIG_A_SPECS = {
    channa_queen: {
      /* Channa aurantimaculata: thân khoẻ, đầu dẹt rộng, 7 vằn vàng cam xen sô-cô-la, vây sọc cam vàng */
      lenScale: 1.03, hScale: 1.04, wScale: 1.05, hasPelvic: true,
      top: '#2d1c12', mid: '#c6681d', belly: '#f4ca78', bar: 'rgba(26,15,12,0.88)',
      accent: '#ffad33', cheekDots: '#ffd97d',
      iris: ['#6d2408', '#f2781c', '#ffd24a'], rimGlow: '#d97b24',
      fin: {
        base: 'rgba(34,20,14,0.92)', mid: 'rgba(182,88,24,0.86)', tip: 'rgba(240,146,38,0.82)', rim: '#ffd166',
        rayDark: '#1b0f0a', rayLight: '#ffcf70', spots: true, spotColor: '#26140c',
        bands: [{ y0: 0.14, y1: 0.28, col: '#180d09', alpha: 0.65 }, { y0: 0.56, y1: 0.68, col: '#ffb347', alpha: 0.35 }]
      },
      pecFin: {
        base: 'rgba(42,22,12,0.9)', mid: 'rgba(220,126,34,0.82)', tip: 'rgba(255,204,102,0.75)', rim: '#ffe08a',
        rayDark: '#241208', rayLight: '#ffd980', spots: false,
        bands: [{ y0: 0.25, y1: 0.40, col: '#140905', alpha: 0.72 }, { y0: 0.58, y1: 0.72, col: '#140905', alpha: 0.70 }]
      }
    },
    channa_bluefin: {
      /* Channa andrao: thân gọn, không vây bụng (sinh học C. andrao), vây lưng/hậu môn/ngực xanh lam rực rỡ */
      lenScale: 0.90, hScale: 0.96, wScale: 0.96, hasPelvic: false,
      top: '#182633', mid: '#2c5c8a', belly: '#89c4e1', bar: 'rgba(136,36,28,0.82)',
      accent: '#2894ff', cheekDots: '#5ecbff',
      iris: ['#5e0c0a', '#df2b20', '#ff8c42'], rimGlow: '#298eff',
      fin: {
        base: 'rgba(14,34,68,0.92)', mid: 'rgba(24,102,216,0.88)', tip: 'rgba(54,172,255,0.84)', rim: '#dff6ff',
        rayDark: '#0c234d', rayLight: '#9ee4ff', spots: true, spotColor: '#0e2854',
        bands: [{ y0: 0.10, y1: 0.22, col: '#07142b', alpha: 0.70 }]
      },
      pecFin: {
        base: 'rgba(16,38,74,0.9)', mid: 'rgba(32,124,232,0.85)', tip: 'rgba(104,202,255,0.78)', rim: '#e6f9ff',
        rayDark: '#0b1c3a', rayLight: '#a6e9ff', spots: false,
        bands: [{ y0: 0.24, y1: 0.36, col: '#081529', alpha: 0.65 }, { y0: 0.54, y1: 0.66, col: '#081529', alpha: 0.62 }]
      }
    },
    channa_firework_gold: {
      /* Pháo Hoa Đốm Vàng: nền ô-liu sẫm huyền bí, hàng chục đốm sao vàng rực rỡ kiểu pháo hoa, viền vây cam lửa */
      lenScale: 0.98, hScale: 1.00, wScale: 0.98, hasPelvic: true,
      top: '#1b1d16', mid: '#47432c', belly: '#d6a456', bar: 'rgba(18,16,14,0.85)',
      accent: '#ffd447', cheekDots: '#ffe169',
      iris: ['#6e2c06', '#ee7618', '#ffe052'], rimGlow: '#eb8c23',
      fin: {
        base: 'rgba(26,24,18,0.92)', mid: 'rgba(92,76,38,0.84)', tip: 'rgba(226,118,32,0.84)', rim: '#ffca4b',
        rayDark: '#16140f', rayLight: '#ffdd73', spots: true, spotColor: '#ffe066',
        bands: [{ y0: 0.14, y1: 0.24, col: '#181410', alpha: 0.62 }]
      },
      pecFin: {
        base: 'rgba(32,26,18,0.9)', mid: 'rgba(186,112,34,0.82)', tip: 'rgba(242,172,56,0.78)', rim: '#ffe07a',
        rayDark: '#1e160d', rayLight: '#ffe082', spots: true, spotColor: '#fff0a8',
        bands: [{ y0: 0.32, y1: 0.44, col: '#1a140d', alpha: 0.58 }]
      }
    }
  };

  function getBodyTextures(sid, spec, morphKey, skinKey) {
    var tier = AQ.boot.tier;
    var TW = tier.lod === 'low' ? 512 : 1024;
    var TH = tier.lod === 'low' ? 192 : 384;
    var key = sid + '|' + (morphKey || 'wild') + '|' + (skinKey || '') + '|' + TW;
    if (texCache[key]) return texCache[key];

    var X0 = -2.08, X1 = 2.26, LEN = X1 - X0, HX = 1.74;
    var ux = function (x) { return (x - X0) / LEN * TW; };

    /* Áp dụng biến thể sắc tố Dual-Axis lên bảng màu */
    var top = spec.top, mid = spec.mid, belly = spec.belly, bar = spec.bar, accent = spec.accent, cheekDots = spec.cheekDots;
    var mKey = skinKey || morphKey || 'wild';
    if (mKey === 'melanic') {
      top = mixHex(top, '#0a0b10', 0.65); mid = mixHex(mid, '#1c202c', 0.58); belly = mixHex(belly, '#4c5264', 0.48);
    } else if (mKey === 'xanthic') {
      top = mixHex(top, '#b87e14', 0.55); mid = mixHex(mid, '#f7c838', 0.62); belly = mixHex(belly, '#fff2b0', 0.72); accent = '#ffe470';
    } else if (mKey === 'platinum') {
      top = '#7d98b0'; mid = '#dceeff'; belly = '#f8fcff'; bar = 'rgba(72,94,116,0.52)'; accent = '#ffffff'; cheekDots = '#ffffff';
    } else if (mKey === 'bloodgold') {
      top = '#7a190a'; mid = '#e89a1c'; belly = '#ffe588'; bar = 'rgba(110,12,12,0.82)'; accent = '#ff4b2b'; cheekDots = '#ffde7a';
    } else if (mKey === 'albino') {
      top = '#e4c9be'; mid = '#faece5'; belly = '#fff9f5'; bar = 'rgba(204,142,130,0.42)'; accent = '#ffd4c8'; cheekDots = '#fff0eb';
    }

    var cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
    var ctx = cv.getContext('2d');
    var rCv = document.createElement('canvas'); rCv.width = TW; rCv.height = TH;
    var rCtx = rCv.getContext('2d');
    var mCv = document.createElement('canvas'); mCv.width = TW; mCv.height = TH;
    var mCtx = mCv.getContext('2d');
    var hBuf = new Float32Array(TW * TH);

    /* 1) Albedo nền thân */
    var gr = ctx.createLinearGradient(0, 0, 0, TH);
    gr.addColorStop(0, top);
    gr.addColorStop(0.36, mid);
    gr.addColorStop(0.58, mid);
    gr.addColorStop(0.84, mixHex(mid, belly, 0.65));
    gr.addColorStop(1, belly);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, TW, TH);

    rCtx.fillStyle = 'rgb(132,132,132)'; rCtx.fillRect(0, 0, TW, TH);
    mCtx.fillStyle = mKey === 'platinum' ? 'rgb(96,96,96)' : 'rgb(20,20,20)'; mCtx.fillRect(0, 0, TW, TH);

    /* 2) Vảy cycloid nổi 3D (dừng đúng đường nắp mang cong) */
    var scaleW = TW / 78, scaleH = TH / 18;
    var rnd = seeded(sid + '|' + mKey);
    var gillBase = ux(1.07);
    var gillXAt = function (y) { var ny = y / TH - 0.5; return gillBase + Math.sin(ny * Math.PI * 0.95) * (TW * 0.019) - ny * ny * (TW * 0.058); };
    var oval = function (c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

    for (var row = 0, y = scaleH * 0.4; y < TH - 4; y += scaleH, row++) {
      var ox = (row % 2) * (scaleW * 0.5), gxMax = gillXAt(y) - 4;
      for (var x = ox; x < gxMax; x += scaleW) {
        var jx = x + Math.sin(y * 0.06) * 0.8;
        var tone = rnd() - 0.5;
        ctx.fillStyle = tone > 0 ? 'rgba(255,224,180,' + (tone * 0.28).toFixed(3) + ')' : 'rgba(10,8,14,' + (-tone * 0.30).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(jx, y, scaleW * 0.5, scaleH * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,12,0.45)'; ctx.lineWidth = Math.max(1, TW / 800);
        ctx.beginPath(); ctx.ellipse(jx, y, scaleW * 0.54, scaleH * 0.54, 0, -1.25, 1.25); ctx.stroke();

        var y0 = Math.max(0, Math.floor(y - scaleH * 0.6)), y1 = Math.min(TH - 1, Math.ceil(y + scaleH * 0.6));
        var x0 = Math.max(0, Math.floor(jx - scaleW * 0.65)), x1 = Math.min(TW - 1, Math.ceil(jx + scaleW * 0.65));
        for (var py = y0; py <= y1; py++) {
          var dy = (py - y) / (scaleH * 0.56);
          for (var px = x0; px <= x1; px++) {
            var dx = (px - jx) / (scaleW * 0.56), d = dx * dx + dy * dy;
            if (d <= 1.0 && dx > -0.55) {
              var ridge = Math.pow(clamp(1 - Math.abs(d - 0.72) * 3.0, 0, 1), 1.2);
              var dome = clamp((dx + 0.55) / 1.55, 0, 1) * 0.62 * (1 - d * 0.28);
              var val = Math.max(0, dome + ridge * 0.40);
              var idx = py * TW + px;
              if (val > hBuf[idx]) hBuf[idx] = val;
            }
          }
        }
      }
    }

    /* 3) Hoa văn sinh học riêng của từng loài Lô 1 */
    if (sid === 'channa_queen') {
      /* 7 dải yên tối xen kẽ khoang cam vàng rực rỡ + đốm ngọc dọc sườn */
      for (var bi = 0; bi < 7; bi++) {
        var bx = TW * (0.11 + bi * 0.088);
        var bw = TW * (0.024 + rnd() * 0.014);
        ctx.fillStyle = bar;
        ctx.beginPath();
        ctx.moveTo(bx - bw * 1.1, TH * 0.05);
        ctx.bezierCurveTo(bx - bw * 0.5, TH * 0.35, bx - bw * 0.9, TH * 0.60, bx - bw * 0.35, TH * 0.80);
        ctx.lineTo(bx + bw * 0.55, TH * 0.80);
        ctx.bezierCurveTo(bx + bw * 0.9, TH * 0.56, bx + bw * 0.6, TH * 0.32, bx + bw * 1.1, TH * 0.05);
        ctx.closePath(); ctx.fill();

        /* Khoang cam vàng phát ánh kim giữa các vằn */
        var gx = bx + TW * 0.044;
        oval(ctx, gx, TH * 0.44, bw * 0.72, TH * 0.22, 'rgba(255,168,46,0.45)');
        oval(mCtx, gx, TH * 0.44, bw * 0.72, TH * 0.22, 'rgb(115,115,115)');
        oval(rCtx, gx, TH * 0.44, bw * 0.72, TH * 0.22, 'rgb(52,52,52)');
      }
      /* Vảy ngọc vàng ánh kim rải trên yên tối */
      for (var q = 0; q < 48; q++) {
        var qx = TW * (0.10 + rnd() * 0.60), qy = TH * (0.18 + rnd() * 0.54);
        if (qx > gillXAt(qy) - 8) continue;
        oval(ctx, qx, qy, scaleW * 0.35, scaleH * 0.30, 'rgba(255,232,140,0.78)');
        oval(mCtx, qx, qy, scaleW * 0.35, scaleH * 0.30, 'rgb(175,175,175)');
        oval(rCtx, qx, qy, scaleW * 0.35, scaleH * 0.30, 'rgb(32,32,32)');
      }
    } else if (sid === 'channa_bluefin') {
      /* Channa andrao: sườn ánh lam coban, đốm & vằn chữ V đỏ son dọc thân */
      for (var ci = 0; ci < 9; ci++) {
        var cx = TW * (0.10 + ci * 0.068);
        ctx.strokeStyle = bar;
        ctx.lineWidth = TW * 0.015;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - TW * 0.012, TH * 0.20);
        ctx.lineTo(cx + TW * 0.015, TH * 0.48);
        ctx.lineTo(cx - TW * 0.010, TH * 0.76);
        ctx.stroke();
      }
      /* Ánh xanh lam rực dưới thân & vùng nắp mang */
      var bGrad = ctx.createLinearGradient(0, TH * 0.40, 0, TH * 0.85);
      bGrad.addColorStop(0, 'rgba(36,142,255,0)');
      bGrad.addColorStop(0.5, 'rgba(46,162,255,0.52)');
      bGrad.addColorStop(1, 'rgba(120,216,255,0.22)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(TW * 0.06, TH * 0.40, TW * 0.78, TH * 0.45);
      mCtx.fillStyle = 'rgb(46,46,46)';
      mCtx.fillRect(TW * 0.08, TH * 0.46, TW * 0.72, TH * 0.32);
      rCtx.fillStyle = 'rgb(46,46,46)';
      rCtx.fillRect(TW * 0.08, TH * 0.46, TW * 0.72, TH * 0.32);
    } else if (sid === 'channa_firework_gold') {
      /* Pháo Hoa Đốm Vàng: hàng chục đốm pháo hoa vàng kim viền tối rải dọc sườn & thân */
      for (var sb = 0; sb < 6; sb++) {
        var sx0 = TW * (0.12 + sb * 0.10);
        oval(ctx, sx0, TH * 0.22, TW * 0.025, TH * 0.15, bar);
      }
      for (var fi = 0; fi < 76; fi++) {
        var fx = TW * (0.07 + rnd() * 0.66), fy = TH * (0.14 + rnd() * 0.64);
        if (fx > gillXAt(fy) - 6) continue;
        var rad = TW * (0.0055 + rnd() * 0.0065);
        oval(ctx, fx, fy, rad + 2, rad * 1.45 + 2, 'rgba(12,10,8,0.82)');
        oval(ctx, fx, fy, rad, rad * 1.45, accent);
        oval(ctx, fx - rad * 0.2, fy - rad * 0.2, rad * 0.45, rad * 0.65, '#fff5b8');
        oval(mCtx, fx, fy, rad, rad * 1.45, 'rgb(185,185,185)');
        oval(rCtx, fx, fy, rad, rad * 1.45, 'rgb(28,28,28)');
      }
    }

    /* 4) Đầu trơn không vảy + hoa văn má/nắp mang + đường rãnh miệng */
    var hg = ctx.createLinearGradient(gillBase - TW * 0.025, 0, gillBase + TW * 0.035, 0);
    hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(1, mid);
    ctx.fillStyle = hg; ctx.globalAlpha = 0.75; ctx.fillRect(gillBase - TW * 0.025, TH * 0.08, TW, TH * 0.76); ctx.globalAlpha = 1;

    /* Chấm/vệt trang điểm trên má & nắp mang */
    for (var cd = 0; cd < 22; cd++) {
      var cx2 = ux(1.12 + rnd() * 0.92), cy2 = TH * (0.20 + rnd() * 0.56);
      oval(ctx, cx2, cy2, TW * (0.004 + rnd() * 0.004), TH * (0.012 + rnd() * 0.012), cd % 3 === 0 ? cheekDots : bar);
    }

    /* Rãnh nắp mang & khe miệng */
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(14,8,8,0.85)'; ctx.lineWidth = Math.max(2, TW / 270);
    ctx.beginPath(); ctx.moveTo(ux(1.20), TH * 0.10); ctx.quadraticCurveTo(ux(0.84), TH * 0.55, ux(1.22), TH * 0.96); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,180,0.32)'; ctx.lineWidth = Math.max(1, TW / 450);
    ctx.beginPath(); ctx.moveTo(ux(1.23), TH * 0.10); ctx.quadraticCurveTo(ux(0.88), TH * 0.55, ux(1.25), TH * 0.96); ctx.stroke();

    var nCanvas = buildNormalCanvas(hBuf, TW, TH, 2.4);

    var mapTex = new THREE.CanvasTexture(cv);
    mapTex.anisotropy = isMob ? 2 : 6;
    mapTex.userData = { shared: true };
    var normTex = new THREE.CanvasTexture(nCanvas);
    normTex.anisotropy = isMob ? 2 : 6;
    normTex.userData = { shared: true };
    var roughTex = new THREE.CanvasTexture(rCv);
    roughTex.anisotropy = isMob ? 1 : 4;
    roughTex.userData = { shared: true };
    var metalTex = new THREE.CanvasTexture(mCv);
    metalTex.anisotropy = isMob ? 1 : 4;
    metalTex.userData = { shared: true };

    var finRes = getFinTextures(key + '|fin', Object.assign({ fw: isMob ? 256 : 512, fh: isMob ? 128 : 256, rays: 34 }, spec.fin));
    var pecRes = getFinTextures(key + '|pec', Object.assign({ fw: isMob ? 192 : 384, fh: isMob ? 96 : 192, rays: 15 }, spec.pecFin));

    return (texCache[key] = {
      map: mapTex, normalMap: normTex, roughnessMap: roughTex, metalnessMap: metalTex,
      finMap: finRes.map, finNmap: finRes.nmap,
      pecMap: pecRes.map, pecNmap: pecRes.nmap
    });
  }

  /* =========================================================================
     6. DỰNG MÔ HÌNH RIG A CHUẨN BARITO (CHANNA) + SPINE RIG + SOCKETS
     ========================================================================= */
  function buildRigAChanna(opts) {
    var sid = opts.sid;
    var spec = RIG_A_SPECS[sid];
    var sp = D.SPECIES_DB[sid];
    var equip = opts.equip || {};
    var skin = equip.skin || opts.skin || null;
    var morph = opts.morph || skin || 'wild';
    var stage = clamp(opts.stage || 0, 0, 2);
    var lodName = opts.lod || AQ.boot.tier.lod || 'tank';
    var isLow = lodName === 'low' || AQ.boot.tierName === 'low';

    var group = new THREE.Group();
    var inner = new THREE.Group();
    group.add(inner);

    var X0 = -2.08, X1 = 2.26, LEN = X1 - X0, HX = 1.74;
    var P = [
      [-2.09, .02, -.02, .004], [-2.05, .188 * spec.hScale, -.188 * spec.hScale, .056 * spec.wScale],
      [-1.80, .212 * spec.hScale, -.212 * spec.hScale, .082 * spec.wScale], [-1.55, .240 * spec.hScale, -.237 * spec.hScale, .112 * spec.wScale],
      [-1.00, .308 * spec.hScale, -.298 * spec.hScale, .178 * spec.wScale], [-0.30, .352 * spec.hScale, -.350 * spec.hScale, .242 * spec.wScale],
      [0.42,  .362 * spec.hScale, -.364 * spec.hScale, .284 * spec.wScale], [1.00,  .344 * spec.hScale, -.348 * spec.hScale, .304 * spec.wScale],
      [1.38,  .290 * spec.hScale, -.322 * spec.hScale, .322 * spec.wScale], [1.72,  .232 * spec.hScale, -.272 * spec.hScale, .302 * spec.wScale],
      [1.98,  .180 * spec.hScale, -.222 * spec.hScale, .260 * spec.wScale], [2.12,  .130 * spec.hScale, -.192 * spec.hScale, .214 * spec.wScale],
      [2.21,  .076 * spec.hScale, -.162 * spec.hScale, .162 * spec.wScale], [2.25,  .022 * spec.hScale, -.130 * spec.hScale, .104 * spec.wScale],
      [2.264, -.040, -.076, .006]
    ];
    function slope(i, k) {
      var a = i === 1 ? 1 : Math.max(0, i - 1), b = Math.min(P.length - 1, i + 1);
      return (P[b][k] - P[a][k]) / (P[b][0] - P[a][0]);
    }
    function prof(x, k) {
      var i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++;
      var h = P[i + 1][0] - P[i][0], t = clamp((x - P[i][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * P[i][k] + (t3 - 2 * t2 + t) * h * slope(i, k) + (-2 * t3 + 3 * t2) * P[i + 1][k] + (t3 - t2) * h * slope(i + 1, k);
    }
    var top = function (x) { return prof(x, 1); };
    var bot = function (x) { return prof(x, 2); };
    var wid = function (x) { return Math.max(0.002, prof(x, 3)); };
    var mouthY = function (x) { return -0.106 + (x - HX) / (X1 - HX) * 0.058; };

    /* Lưới thân độ phân giải cao (tiết kiệm đỉnh hơn trên máy yếu) */
    var nBody1 = isLow ? 34 : 56, nBody2 = isLow ? 20 : 34;
    var xs = [];
    for (var i = 0; i <= nBody1; i++) xs.push(X0 - 0.01 + (1.02 - X0 + 0.01) * i / nBody1);
    for (var i2 = 1; i2 <= nBody2; i2++) xs.push(1.02 + (X1 - 1.02) * i2 / nBody2);
    var NU = isLow ? 16 : 24, NL = isLow ? 10 : 16, NR = NU + NL + 2, N = xs.length;
    var rest = new Float32Array(N * NR * 3), uv = [], idx = [];

    xs.forEach(function (x, r) {
      var tp = top(x), bt = bot(x), w = wid(x), cy = (tp + bt) / 2, ry = Math.max(0.002, (tp - bt) / 2);
      var mx = Math.max(x, HX), my = mouthY(mx), mcy = (top(mx) + bot(mx)) / 2, mry = Math.max(0.002, (top(mx) - bot(mx)) / 2);
      var tm = Math.asin(clamp((my - mcy) / mry, -0.88, 0.88));
      var headFlat = smoothstep(1.02, 1.88, x);
      var tailComp = smoothstep(-0.4, -2.0, x);
      var exTop = 0.94 - 0.18 * headFlat + 0.06 * tailComp;
      var exBot = 0.92 - 0.06 * headFlat;
      for (var j = 0; j < NR; j++) {
        var up = j <= NU, th = up ? tm + (Math.PI - 2 * tm) * j / NU : (Math.PI - tm) + (Math.PI + 2 * tm) * (j - NU - 1) / NL;
        var c = Math.cos(th), s = Math.sin(th), o = (r * NR + j) * 3;
        var ex = s >= 0 ? exTop : exBot;
        var py = cy + ry * Math.sign(s) * Math.pow(Math.abs(s), ex);
        var pz = w * Math.sign(c) * Math.pow(Math.abs(c), ex);
        var px = x;
        var gillCenter = 1.18 - 0.18 * (1 - Math.abs(s));
        var gillBand = Math.exp(-Math.pow((x - gillCenter) / 0.055, 2)) * (x > 0.92 && x < 1.38 ? 1 : 0);
        var gillStep = x > gillCenter && x < 1.48 ? smoothstep(gillCenter, gillCenter + 0.03, x) * smoothstep(1.52, 1.25, x) : 0;
        pz *= 1 + 0.038 * gillBand * (1 - 0.3 * Math.abs(s)) + 0.022 * gillStep;
        if (headFlat > 0 && s > 0.35) py -= 0.022 * headFlat * Math.pow(s - 0.35, 1.4);
        if (x > HX) {
          var mw = smoothstep(HX, HX + 0.22, x);
          var nearLip = up ? (j === 0 || j === NU || j === 1 || j === NU - 1) : (j === NU + 1 || j === NR - 1 || j === NU + 2 || j === NR - 2);
          if (nearLip) { pz *= 1 + 0.05 * mw; if (!up) px += 0.034 * mw * (x > 2.05 ? 1 : 0.35); }
          var eyeDist = Math.hypot((x - 1.97) / 0.10, (py - 0.058) / 0.08);
          if (eyeDist < 1.1 && Math.abs(c) > 0.55) pz *= 1 - 0.075 * Math.pow(1 - eyeDist / 1.1, 2);
        }
        rest[o] = px; rest[o + 1] = py; rest[o + 2] = pz;
        uv.push((x - X0) / LEN, (1 + s) / 2);
        if (r < N - 1 && j !== NU && j < NR - 1) { var a = r * NR + j, b = a + NR; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      }
    });

    var bodyGeo = new THREE.BufferGeometry();
    bodyGeo.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
    bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    bodyGeo.setIndex(idx);
    bodyGeo.computeVertexNormals();

    var pbr = getBodyTextures(sid, spec, morph, skin);
    var bodyMat;
    if (isLow) {
      bodyMat = new THREE.MeshLambertMaterial({ map: pbr.map });
    } else {
      bodyMat = new THREE.MeshPhysicalMaterial({
        map: pbr.map, normalMap: pbr.normalMap, normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: pbr.roughnessMap, metalnessMap: pbr.metalnessMap,
        roughness: 1.0, metalness: 1.0, clearcoat: 0.45, clearcoatRoughness: 0.25, reflectivity: 0.56
      });
      if (AQ.boot.tierName === 'high') addWetRim(bodyMat, spec.rimGlow);
    }

    var body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = !!AQ.boot.tier.shadows;
    body.receiveShadow = true;
    body.frustumCulled = false;
    inner.add(body);

    /* Khoang miệng tối + lưỡi + hàm răng nhọn */
    var mouthInner = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0x3b0b10, roughness: 0.6, side: THREE.BackSide }));
    mouthInner.frustumCulled = false;
    inner.add(mouthInner);

    var tongue = new THREE.Mesh(sharedGeo('aqp_tongue', function () { return new THREE.SphereGeometry(0.06, 10, 6); }),
      new THREE.MeshStandardMaterial({ color: 0x7e2a2e, roughness: 0.4 }));
    tongue.scale.set(1.7, 0.4, 0.7);
    inner.add(tongue);

    var toothGeo = sharedGeo('aqp_tooth', function () { return new THREE.ConeGeometry(0.0055, 0.022, 5); });
    var toothMat = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.22 });
    var teethUp = [], teethLo = [];
    for (var ti = 0; ti < 8; ti++) {
      var ta = -1.0 + 2.0 * ti / 7;
      var mu = new THREE.Mesh(toothGeo, toothMat); inner.add(mu); teethUp.push({ m: mu, a: ta });
      var ml = new THREE.Mesh(toothGeo, toothMat); inner.add(ml); teethLo.push({ m: ml, a: ta });
    }

    /* Gốc vây ngực có thịt */
    var pedGeo = sharedGeo('aqp_ped', function () { var g = new THREE.CylinderGeometry(0.030, 0.054, 0.09, 10, 1); g.rotateZ(Math.PI / 2); return g; });
    var pedMat = new THREE.MeshStandardMaterial({ color: spec.top, roughness: 0.44 });
    var peds = [1, -1].map(function (d) {
      var m = new THREE.Mesh(pedGeo, pedMat); m.scale.set(1, 0.72, 1); inner.add(m); return { m: m, d: d };
    });

    /* Vây có tia + xương vây LineSegments */
    var fins = [];
    var boneMat = new THREE.LineBasicMaterial({ color: 0x0b1122, transparent: true, opacity: 0.52, depthWrite: false });
    function mkFin(nr, nt, rays, isPec) {
      var geo = new THREE.BufferGeometry(), t = [], ix = [];
      for (var i = 0; i <= nr; i++) for (var j = 0; j <= nt; j++) {
        t.push(i / nr, j / nt);
        if (i < nr && j < nt) { var a = i * (nt + 1) + j, b = a + nt + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nr + 1) * (nt + 1) * 3), 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
      geo.setIndex(ix);

      var map = isPec ? pbr.pecMap : pbr.finMap;
      var nmap = isPec ? pbr.pecNmap : pbr.finNmap;
      var mat = isLow
        ? new THREE.MeshLambertMaterial({ map: map, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
        : new THREE.MeshPhysicalMaterial({
            map: map, normalMap: nmap, normalScale: new THREE.Vector2(1.2, 1.2),
            transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false,
            roughness: 0.34, metalness: 0.08, clearcoat: 0.1
          });
      var m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false; m.renderOrder = 2;
      inner.add(m);

      var bIdx = [];
      for (var k = 0; k < rays; k++) {
        var r0 = Math.round((k + 0.5) / rays * nr);
        for (var j2 = 0; j2 < nt; j2++) { var v = r0 * (nt + 1) + j2; bIdx.push(v, v + 1); }
      }
      var bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', geo.attributes.position);
      bGeo.setIndex(bIdx);
      var bLine = new THREE.LineSegments(bGeo, boneMat);
      bLine.frustumCulled = false;
      m.add(bLine);

      var f = { mesh: m, mat: mat, nr: nr, nt: nt, rays: rays };
      fins.push(f);
      return f;
    }

    var dorsal = mkFin(isLow ? 28 : 54, 5, isLow ? 20 : 34, false);
    var anal = mkFin(isLow ? 22 : 40, 4, isLow ? 16 : 24, false);
    var tail = mkFin(isLow ? 20 : 36, 5, isLow ? 14 : 20, false);
    var pecs = [1, -1].map(function (d) { return Object.assign(mkFin(isLow ? 14 : 24, 4, 12, true), { d: d }); });
    var plvs = spec.hasPelvic ? [1, -1].map(function (d) { return Object.assign(mkFin(10, 3, 6, true), { d: d }); }) : [];

    /* Mắt đa lớp & lỗ mũi ống đặc trưng Channa */
    var irisTex = getIrisTexture(sid + (skin === 'albino' ? '_alb' : ''), spec.iris[0], spec.iris[1], spec.iris[2]);
    var corneaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false });
    var sphGeo = sharedGeo('aqp_sph1', function () { return new THREE.SphereGeometry(1, 12, 10); });
    var irisGeo = sharedGeo('aqp_iris', function () { return new THREE.CircleGeometry(0.054, 18); });
    var eyes = [1, -1].map(function (d) {
      var e = new THREE.Group(); inner.add(e);
      var sock = new THREE.Mesh(sphGeo, new THREE.MeshStandardMaterial({ color: 0x160a08, roughness: 0.7 }));
      sock.scale.set(0.072, 0.072, 0.036); sock.position.z = -d * 0.02; e.add(sock);
      var iris = new THREE.Mesh(irisGeo, new THREE.MeshStandardMaterial({ map: irisTex, roughness: 0.24, emissive: new THREE.Color(spec.iris[1]), emissiveIntensity: 0.35 }));
      iris.position.z = d * 0.031; if (d < 0) iris.rotation.y = Math.PI; e.add(iris);
      var pupil = new THREE.Mesh(sphGeo, new THREE.MeshStandardMaterial({ color: 0x030305, roughness: 0.08 }));
      pupil.scale.set(0.028, 0.028, 0.012); pupil.position.z = d * 0.032; e.add(pupil);
      var cornea = new THREE.Mesh(sphGeo, corneaMat);
      cornea.scale.set(0.056, 0.056, 0.035); cornea.position.z = d * 0.012; e.add(cornea);
      var glint = new THREE.Mesh(sphGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.scale.setScalar(0.008); glint.position.z = d * 0.048; e.add(glint);
      return { e: e, d: d, pupil: pupil, glint: glint };
    });

    var noseGeo = sharedGeo('aqp_nose', function () { return new THREE.CylinderGeometry(0.005, 0.008, 0.040, 7); });
    var noseHoleGeo = sharedGeo('aqp_noseh', function () { return new THREE.CircleGeometry(0.006, 7); });
    var noseMat = new THREE.MeshStandardMaterial({ color: spec.top, roughness: 0.55 });
    var holeMat = new THREE.MeshBasicMaterial({ color: 0x080404 });
    var noses = [1, -1].map(function (d) {
      var grp = new THREE.Group();
      var tube = new THREE.Mesh(noseGeo, noseMat); tube.rotation.z = -1.05; grp.add(tube);
      var hole = new THREE.Mesh(noseHoleGeo, holeMat); hole.position.set(0.017, 0.009, 0); hole.rotation.y = Math.PI / 2; hole.rotation.x = -0.5; grp.add(hole);
      inner.add(grp);
      return { m: grp, d: d };
    });

    /* Sockets trang phục gắn phụ kiện đồng bộ cột sống */
    var headSocket = new THREE.Group(), dorsalSocket = new THREE.Group(), tailSocket = new THREE.Group(), auraSocket = new THREE.Group();
    inner.add(headSocket, dorsalSocket, tailSocket, auraSocket);
    var sockets = { headSocket: headSocket, dorsalSocket: dorsalSocket, tailSocket: tailSocket, auraSocket: auraSocket };
    var updaters = [];
    [['head', headSocket], ['dorsal', dorsalSocket], ['tail', tailSocket], ['aura', auraSocket]].forEach(function (pair) {
      var key = equip[pair[0]]; if (!key) return;
      var acc = M.makeAccessory(key);
      pair[1].add(acc);
      if (acc.userData && acc.userData.update) updaters.push(acc.userData.update);
    });
    if (stage >= 2 && !sp.boss) {
      var ring = new THREE.Mesh(
        sharedGeo('aqp_evoring', function () { return new THREE.TorusGeometry(1.45, 0.02, 4, 40); }),
        new THREE.MeshBasicMaterial({ color: D.ELEMENTS_DB[sp.element].color, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2; ring.position.y = -0.52; auraSocket.add(ring);
      updaters.push(function (t) { ring.rotation.z = t; ring.scale.setScalar(1 + Math.sin(t * 3) * 0.04); });
    }

    var sc = D.EVOLUTION[stage].scale;
    inner.scale.set(spec.lenScale * sc, sc, sc);

    /* ---------- Multi-segment Spine Kinematics (24 đốt sống) ---------- */
    var NV = 24, SL = (X1 + 2.6) / (NV - 1), PV = Math.round(0.42 * LEN / SL), SKULL = 0.95, LIM = 0.26;
    var JA = new Float32Array(NV - 1), CX = new Float32Array(NV), CZ = new Float32Array(NV);
    var A = 0.06, ph = seeded(sid + '_ph')() * 6, turn = 0, pitch = 0, tm = 0, dz = 0, sx = 0, tAcc = 0;

    function yc(x) { var s = (X1 - x) / LEN; return pitch * 1.4 * (s - 0.42) * (s - 0.42); }
    function zc(x) { var s = (X1 - x) / LEN; return A * (0.02 + 0.95 * Math.pow(Math.max(0, s), 1.35)) * Math.sin(ph - 6.8 * s); }
    function bonesSolve() {
      for (var i = 0; i < NV - 1; i++) {
        var x = Math.min(X1 - (i + 0.5) * SL, SKULL);
        JA[i] = Math.atan((zc(x + 0.02) - zc(x - 0.02)) / 0.04) + turn * clamp((SKULL - x) / 2.6, 0, 1);
      }
      for (var i2 = 1; i2 < NV - 1; i2++) JA[i2] = clamp(JA[i2], JA[i2 - 1] - LIM, JA[i2 - 1] + LIM);
      CX[PV] = X1 - PV * SL; CZ[PV] = zc(CX[PV]);
      for (var i3 = PV; i3 < NV - 1; i3++) { CX[i3 + 1] = CX[i3] - SL * Math.cos(JA[i3]); CZ[i3 + 1] = CZ[i3] - SL * Math.sin(JA[i3]); }
      for (var i4 = PV - 1; i4 >= 0; i4--) { CX[i4] = CX[i4 + 1] + SL * Math.cos(JA[i4]); CZ[i4] = CZ[i4 + 1] + SL * Math.sin(JA[i4]); }
    }
    function ang(x) {
      var q = (X1 - x) / SL - 0.5, i = clamp(Math.floor(q), 0, NV - 3), f = clamp(q - i, 0, 1);
      return JA[i] + (JA[i + 1] - JA[i]) * f;
    }
    function spine(x) {
      var q = (X1 - x) / SL, i = clamp(Math.floor(q), 0, NV - 2), f = q - i;
      sx = CX[i] + (CX[i + 1] - CX[i]) * f - x;
      dz = CZ[i] + (CZ[i + 1] - CZ[i]) * f;
      tm = ang(x);
    }
    function put(arr, o, x, y, z) {
      spine(x);
      arr[o] = x + sx - z * Math.sin(tm);
      arr[o + 1] = y + yc(x);
      arr[o + 2] = dz + z * Math.cos(tm);
    }
    function sheet(f, fn) {
      var a = f.mesh.geometry.attributes.position, arr = a.array, o = 0;
      for (var i = 0; i <= f.nr; i++) for (var j = 0; j <= f.nt; j++, o += 3) {
        var p = fn(i / f.nr, j / f.nt);
        put(arr, o, p[0], p[1], p[2]);
      }
      a.needsUpdate = true;
      computeNormalsFast(f.mesh.geometry);
    }
    function curve(h, f) {
      var q = f * (h.length - 1), i = Math.min(h.length - 2, Math.floor(q));
      return h[i] + (h[i + 1] - h[i]) * (q - i);
    }

    var MState = { jaw: 0.04, gill: 0.2, fold: 0.3, wave: 0.05, spread: 1, fph: 0, pph: 0, sweep: 0.42, amp: 0.16, flex: 0.06, prop: 0.24 };
    var dorsalHs = sid === 'channa_bluefin'
      ? [0.22, 0.44, 0.56, 0.62, 0.64, 0.62, 0.54, 0.36]
      : [0.16, 0.36, 0.46, 0.50, 0.52, 0.51, 0.46, 0.32];

    function pose() {
      bonesSolve();
      var pos = bodyGeo.attributes.position, arr = pos.array, ca = Math.cos(MState.jaw), sa = Math.sin(MState.jaw);
      for (var r = 0; r < N; r++) {
        var x = xs[r]; spine(x);
        var nx = Math.sin(tm), nz = Math.cos(tm);
        var mus = clamp((ang(x + 0.15) - ang(x - 0.15)) / 0.3 * 0.2, -0.08, 0.08);
        for (var j = 0; j < NR; j++) {
          var o = (r * NR + j) * 3, px = rest[o], py = rest[o + 1], pz = rest[o + 2];
          var gw = x > 0.84 && x < 1.48 ? (x < 0.96 ? (x - 0.84) / 0.12 : (1.48 - x) / 0.52) : 0;
          pz *= 1 + MState.gill * 0.20 * gw * Math.exp(-Math.pow((py + 0.08) / 0.2, 2));
          if (j > NU && x > HX - 0.02) {
            var w = clamp((x - HX + 0.02) / 0.14, 0, 1), hx = px - HX, hy = py + 0.106;
            px += (hx * ca + hy * sa - hx) * w;
            py += (-hx * sa + hy * ca - hy) * w;
          }
          pz *= 1 + (pz > 0 ? mus : -mus);
          arr[o] = px + sx - pz * nx;
          arr[o + 1] = py + yc(x);
          arr[o + 2] = dz + pz * nz;
        }
      }
      pos.needsUpdate = true;
      computeNormalsFast(bodyGeo);

      spine(HX + 0.26);
      tongue.position.set(HX + 0.26 + sx, -0.11 - Math.sin(MState.jaw) * 0.06 + yc(HX + 0.26), dz);
      tongue.rotation.z = -MState.jaw * 0.6;
      for (var ti = 0; ti < teethUp.length; ti++) {
        var ou = teethUp[ti], tx = HX + 0.24 + Math.cos(ou.a) * 0.24, tz = Math.sin(ou.a) * 0.11;
        spine(tx); ou.m.position.set(tx + sx, mouthY(tx) + 0.024 + yc(tx), dz + tz); ou.m.rotation.set(0, 0, Math.PI);
        var ol = teethLo[ti], rx = HX + 0.24 + Math.cos(ol.a) * 0.23, ry = mouthY(rx) - 0.028, tz2 = Math.sin(ol.a) * 0.10;
        var hx2 = rx - HX, hy2 = ry + 0.106, px2 = HX + hx2 * ca + hy2 * sa, py2 = -0.106 - hx2 * sa + hy2 * ca;
        spine(px2); ol.m.position.set(px2 + sx, py2 + yc(px2), dz + tz2); ol.m.rotation.set(0, 0, -MState.jaw);
      }

      function longFin(f, x0, x1, sign, hs, baseFn, lean) {
        sheet(f, function (u, t) {
          var x = x0 + (x1 - x0) * u;
          var sc2 = 1 - 0.04 * (1 - Math.abs(Math.sin(u * f.rays * Math.PI))) * t * t;
          var h = curve(hs, u) * sc2;
          var th = clamp(MState.fold + lean + 0.5 * u * u * u + MState.wave * 1.4 * Math.sin(MState.fph * 0.7 - u * 7), 0, 1.38);
          return [x - Math.sin(th) * h * t, baseFn(x) + sign * Math.cos(th) * h * t, MState.wave * Math.pow(t, 1.3) * Math.sin(MState.fph + u * (x0 - x1) * 5.0 - t * 0.8)];
        });
      }
      longFin(dorsal, 1.00, -1.94, 1, dorsalHs, function (x) { return top(x) - 0.032; }, 0.16);
      longFin(anal, 0.36, -1.95, -1, [0.14, 0.28, 0.34, 0.36, 0.36, 0.32, 0.21], function (x) { return bot(x) + 0.032; }, 0.28);

      sheet(tail, function (u, t) {
        var a = -1.42 + 2.84 * u, bx = -1.99, by = -0.17 + 0.34 * u;
        var sc2 = 1 - 0.036 * (1 - Math.abs(Math.sin(u * tail.rays * Math.PI))) * t * t;
        var tx = bx - 0.74 * Math.pow(Math.max(0, Math.cos(a * 0.85)), 0.54) * sc2;
        var ty = 0.52 * Math.sin(a) * MState.spread * sc2;
        return [bx + (tx - bx) * t, by + (ty - by) * t, A * 0.85 * t * t * Math.sin(ph - 8.2)];
      });

      pecs.forEach(function (f, idx) {
        var d = f.d, q = MState.pph + (d < 0 ? Math.PI : 0);
        var sw = clamp(MState.sweep + MState.amp * Math.sin(q), 0.05, 1.42), c = Math.cos(sw), s = Math.sin(sw);
        var bx = 1.03, by = -0.088, bz = d * (wid(1.03) - 0.015);
        spine(bx);
        peds[idx].m.position.set(bx + sx - (bz - d * 0.008) * Math.sin(tm), by + yc(bx), dz + (bz - d * 0.008) * Math.cos(tm));
        peds[idx].m.rotation.set(0, -tm + d * (sw - 0.25), 0);
        sheet(f, function (u, t) {
          var a = -0.30 + (1.04 - 2.08 * u) * (1 + 0.16 * Math.sin(q + 0.8 - u));
          var sc2 = 1 - 0.04 * (1 - Math.abs(Math.sin(u * f.rays * Math.PI))) * t * t;
          var len = 0.68 * (1 - 0.25 * Math.pow(2 * u - 1, 2)) * sc2, vx = -Math.cos(a) * len * t, vv = Math.sin(a) * len * t;
          return [bx + vx * c, by + 0.13 * (0.5 - u) + vv, bz + d * (-vx * s + 0.032 * t) + d * MState.flex * t * t * Math.sin(q - 1.2 - u * 2.5)];
        });
      });

      plvs.forEach(function (f) {
        var d = f.d, q = MState.pph * 0.8 + (d < 0 ? Math.PI : 0);
        sheet(f, function (u, t) {
          var a = -0.55 - 0.62 * u, len = 0.36 * (1 - 0.24 * Math.pow(2 * u - 1, 2));
          return [0.72 + 0.09 * (0.5 - u) - Math.cos(a) * len * t, bot(0.72) + 0.04 + Math.sin(a) * len * t, d * (0.09 + (MState.prop + 0.1 * Math.sin(q)) * len * t)];
        });
      });

      eyes.forEach(function (o) {
        var x = 1.98, z = o.d * (wid(x) - 0.024);
        spine(x);
        o.e.position.set(x + sx - z * Math.sin(tm), 0.062 + yc(x), dz + z * Math.cos(tm));
        o.e.rotation.y = -tm;
        o.e.scale.setScalar(1.25);
      });
      noses.forEach(function (o) {
        spine(2.19);
        o.m.position.set(2.19 + sx, 0.07 + yc(2.19), dz + o.d * 0.088);
      });

      spine(1.65); headSocket.position.set(1.65 + sx, top(1.65) + 0.02 + yc(1.65), dz); headSocket.rotation.y = -tm;
      spine(-0.1); dorsalSocket.position.set(-0.1 + sx, top(-0.1) + 0.04 + yc(-0.1), dz); dorsalSocket.rotation.y = -tm;
      spine(-1.95); tailSocket.position.set(-1.95 + sx, yc(-1.95), dz); tailSocket.rotation.y = -tm;
    }

    var model = {
      group: group,
      bones: [],
      sockets: sockets,
      sid: sid,
      bodyMat: bodyMat,
      sample: function (x) { spine(x); return [x + sx, yc(x), dz, tm]; },
      update: function (dt, speed, turnIn, waveAmp) {
        dt = Math.min(dt || 0, 0.05);
        tAcc += dt;
        var spv = speed || 0;
        ph += dt * (3.6 + spv * 3.2);
        A = (waveAmp === undefined ? 0.16 : waveAmp) * (0.75 + Math.min(1, spv * 0.35));
        turn = clamp(turnIn || 0, -0.7, 0.7);
        MState.fph += dt * (5.5 + spv * 1.5);
        MState.pph += dt * (6.2 + spv * 1.8);
        MState.jaw = 0.035 + 0.03 * Math.max(0, Math.sin(tAcc * 5.2));
        MState.gill = 0.25 + 0.35 * Math.max(0, Math.sin(tAcc * 5.2 - 1.2));
        pose();
        for (var u = 0; u < updaters.length; u++) updaters[u](tAcc);
      },
      flash: function (color, k) {
        if (bodyMat.emissive) bodyMat.emissive.setRGB(color.r * k, color.g * k, color.b * k);
      },
      dispose: function () {
        group.traverse(function (o) {
          if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared)) o.geometry.dispose();
          if (o.material) {
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mt) {
              if (mt) mt.dispose();
            });
          }
        });
      }
    };

    model.update(0, 0.2, 0);
    return model;
  }

  /* Bọc AQ.models */
  var origBuild = M.build;
  var origBuildTankFish = M.buildTankFish;
  var origDisposeCaches = M.disposeCaches;

  M.build = function (opts) {
    if (opts && RIG_A_SPECS[opts.sid]) return buildRigAChanna(opts);
    return origBuild.apply(this, arguments);
  };

  M.buildTankFish = function (fishState) {
    var sid = R.speciesId(fishState);
    if (!RIG_A_SPECS[sid]) return origBuildTankFish.apply(this, arguments);
    var r = (fishState && fishState.rpg) || {};
    var m = buildRigAChanna({
      sid: sid,
      lod: AQ.boot.tier.lod === 'low' ? 'low' : 'tank',
      equip: r.equip,
      morph: r.morph,
      stage: r.stage || 0
    });
    var g = m.group;
    var U = { ph: { value: 0 }, amp: { value: 0.1 }, turn: { value: 0 }, pitch: { value: 0 }, finFlex: { value: 0 } };
    g.userData.U = U;
    g.userData.bodyMat = m.bodyMat;
    g.userData.skin = true;
    g.userData.bodyMode = 'biological-3d';
    g.userData.finMeshes = [];
    g.userData.finMaterials = [];
    g.userData.pearls = [];
    g.userData.sample = m.sample;
    g.userData.model = m;
    var skipDt = 0, odd = false;
    g.userData.rig = function (dt) {
      if (AQ.boot.tier.lod === 'low') { odd = !odd; skipDt += dt; if (odd) return; dt = skipDt; skipDt = 0; }
      var sp = AQ.tankBrainSpeed ? AQ.tankBrainSpeed() : 0.6;
      m.update(dt, sp, clamp(U.turn.value * 0.5, -0.6, 0.6), 0.1 + Math.min(0.22, U.amp.value));
    };
    return g;
  };

  M.disposeCaches = function () {
    Object.keys(geoCache).forEach(function (k) { geoCache[k].dispose(); delete geoCache[k]; });
    Object.keys(texCache).forEach(function (k) {
      var t = texCache[k];
      if (t && t.dispose) t.dispose();
      else if (t && typeof t === 'object') {
        Object.keys(t).forEach(function (sub) { if (t[sub] && t[sub].dispose) t[sub].dispose(); });
      }
      delete texCache[k];
    });
    if (origDisposeCaches) origDisposeCaches.apply(this, arguments);
  };

  /* =========================================================================
     7. KHÔI PHỤC CÁ ĐÃ LƯU TỪ SAVE CŨ (NẾU MOUNT TRƯỚC KHI PACK NẠP)
     ========================================================================= */
  (function restorePendingSaveSpecies() {
    var T = AQ.tank;
    if (!T || !T.state) return;
    var S = T.state, needRebuild = false, changed = false;
    var scan = function (list, isTank) {
      if (!Array.isArray(list)) return;
      list.forEach(function (f) {
        if (!f || !f.rpg) return;
        var ps = f.rpg._packSid;
        if (ps && D.SPECIES_DB[ps]) {
          f.rpg.sid = ps;
          f.species = D.SPECIES_DB[ps].name;
          delete f.rpg._packSid;
          R.markDex(S, ps, 'owned');
          changed = true;
          if (isTank) needRebuild = true;
        }
      });
    };
    scan(S.fishes, true);
    scan(S.storage, false);
    if (changed) T.save();
    if (needRebuild && T.rebuild) T.rebuild();
  })();

  /* =========================================================================
     8. PUBLIC API / DEBUG
     ========================================================================= */
  var API = {
    version: VERSION,
    BIO_RARITY: BIO_RARITY,
    MORPHS: MORPHS,
    CATALOG: CATALOG,
    ACTIVE_IDS: Object.keys(ACTIVE_IDS),
    resolveDualRarity: resolveDualRarity,
    helpers: {
      buildNormalCanvas: buildNormalCanvas,
      getIrisTexture: getIrisTexture,
      getFinTextures: getFinTextures,
      addWetRim: addWetRim,
      sharedGeo: sharedGeo
    },
    debug: function () {
      return {
        version: VERSION,
        catalogCount: Object.keys(CATALOG).length,
        activeBatch1: Object.keys(ACTIVE_IDS),
        totalSpeciesNow: Object.keys(D.SPECIES_DB).length,
        geoCacheKeys: Object.keys(geoCache).length,
        texCacheKeys: Object.keys(texCache).length
      };
    }
  };
  AQ.RosterPack = API;
  window.AquaPack = API;
})();

/* ============================================================
   LAST HOPE — game.js
   منطق اللعبة: اللاعب، الفيزياء، الأعداء (ذكاء السمع والرؤية)،
   القتال، التفاعل، الحفظ التلقائي، المهام.
   ============================================================ */
(function () {
  'use strict';
  var L = LH.level, G = LH.GROUND, WP = LH.WEAPONS, ED = LH.ENEMIES;
  var game = LH.game = {};
  var S = null;   // الحالة المحفوظة (تُحفظ في localStorage)
  var P = null;   // اللاعب (حالة وقت التشغيل)
  LH.cam = { x: 0, shake: 0 };
  game.enemies = []; game.parts = []; game.proj = []; game.doors = []; game.stains = [];
  game.target = null; game.dead = false;

  /* ---------- الحالة الأولية ---------- */
  function freshState() {
    return {
      v: 1, hp: 100, st: 100, px: 300, ckx: 300, battery: 100, flash: false,
      weapons: [], cur: 0, loaded: { pistol: 0, shotgun: 0 },
      inv: { bandage: 0, medkit: 0, battery: 0, bottle: 0, pistolAmmo: 0, shells: 0, keycard: 0, fuel: 0, gatekey: 0 },
      taken: {}, killed: {}, doors: {}, notes: {}, searched: {}, flags: {}, said: {},
      time: 0, day: 47, stats: { kills: 0, melee: 0, shots: 0, hurt: 0, deaths: 0 }
    };
  }
  LH.meta = LH.loadJSON('lh_meta', { notes: {}, ach: {}, weapons: {}, wins: 0, kills: 0 });
  function saveMeta() { LH.saveJSON('lh_meta', LH.meta); }

  game.S = function () { return S; };
  game.P = function () { return P; };
  game.hasSave = function () { var s = LH.loadJSON('lh_save', null); return !!(s && s.v === 1); };
  game.save = function () { if (!S || !P) return; S.px = P.x; LH.saveJSON('lh_save', S); };
  game.deleteSave = function () { LH.store.del('lh_save'); };

  /* ---------- بدء / تحميل ---------- */
  game.start = function (isNew, atCheckpoint) {
    var saved = isNew ? null : LH.loadJSON('lh_save', null);
    S = (saved && saved.v === 1) ? saved : freshState();
    if (isNew) { S = freshState(); LH.saveJSON('lh_save', S); }
    var x = atCheckpoint ? S.ckx : S.px;
    P = {
      x: x, y: G, vx: 0, vy: 0, face: 1, crouch: false, ground: true, anim: 0, noiseT: 0, cd: 0,
      swing: 0, swingHit: true, reload: 0, inv: 0, kb: 0, flash: 0, hurtFlash: 0, busy: 0, busyObj: null,
      healCd: 0, moving: false, running: false, exhausted: false, heartT: 0, recoil: 0, lastRoom: -1
    };
    if (atCheckpoint) { S.hp = Math.max(S.hp, 60); }
    S.st = 100;
    game.dead = false; game.deadT = 0; game.deadShown = false; game.won = false;
    game.parts = []; game.proj = []; game.stains = [];
    game.doors = L.doors.map(function (d) { return { id: d.id, x: d.x, need: d.need, state: S.doors[d.id] || d.state }; });
    if (S.flags.power) game.doors.forEach(function (d) { if (d.id === 'd5') d.state = 'open'; });
    spawnEnemies();
    LH.cam.x = Math.max(0, x - LH.W * 0.4);
    LH.paused = false;
    LH.input.clear();
    if (isNew) {
      LH.ui.say('...', 800);
      P.wake = 3.2;   // مشهد الاستيقاظ: آدم ممدد على السرير ثم ينهض
      P.x = 300; S.ckx = 300;
    } else P.wake = 0;
    LH.ui.updateHud(true);
  };

  function spawnEnemies() {
    game.enemies = L.enemies.map(function (d) {
      var def = ED[d.type];
      var e = {
        id: d.id, type: d.type, def: def, x: d.x, home: d.x, y: G, hp: def.hp, maxhp: def.hp,
        state: 'idle', face: Math.random() < 0.5 ? 1 : -1, tx: d.x, alertT: 0, lost: 0, atkCd: 0, windup: 0,
        hit: 0, stun: 0, anim: Math.random() * 10, groan: LH.rand(3, 9), wander: LH.rand(1, 4), wdir: 0,
        dead: false, deadT: 0, awake: d.type !== 'tank', chargeCd: 2, t: 0
      };
      if (S.killed[d.id]) { e.dead = true; e.hp = 0; e.state = 'dead'; e.deadT = 99; e.x = d.x + LH.rand(-30, 30); }
      return e;
    });
  }

  /* ---------- أدوات ---------- */
  function curWeapon() { return S.weapons[S.cur] || 'fists'; }
  game.curWeapon = curWeapon;
  function roomIndex(x) {
    for (var i = 0; i < L.rooms.length; i++) if (x >= L.rooms[i].x0 && x < L.rooms[i].x1) return i;
    return L.rooms.length - 1;
  }
  game.roomIndex = roomIndex;
  game.roomAmb = function (i) {
    var r = L.rooms[i];
    if (r.id === 'E' && S.flags.power) return 0.5;
    return r.amb;
  };
  function doorBetween(x0, x1) {
    var a = Math.min(x0, x1), b = Math.max(x0, x1);
    for (var i = 0; i < game.doors.length; i++) {
      var d = game.doors[i];
      if (d.state !== 'open' && d.x > a && d.x < b) return d;
    }
    return null;
  }
  /* منع المرور عبر الأبواب المغلقة؛ halfW نصف عرض الجسم */
  function clampDoors(ox, nx, halfW) {
    for (var i = 0; i < game.doors.length; i++) {
      var d = game.doors[i];
      if (d.state === 'open') continue;
      if (ox <= d.x && nx > d.x - 6 - halfW) return { x: d.x - 6 - halfW, hit: true };
      if (ox >= d.x && nx < d.x + 6 + halfW) return { x: d.x + 6 + halfW, hit: true };
    }
    return { x: nx, hit: false };
  }
  function toast(t) { LH.ui.toast(t); }

  /* ---------- الضجيج: الأعداء يسمعون ---------- */
  function emitNoise(x, r) {
    game.enemies.forEach(function (e) {
      if (e.dead || !e.awake) return;
      var dist = Math.abs(e.x - x);
      if (dist < r * e.def.hear && !doorBetween(e.x, x)) {
        if (e.state === 'idle' || e.state === 'alert') {
          if (e.state === 'idle') LH.audio.groan(e.type);
          e.state = 'alert'; e.tx = x; e.alertT = 4;
        }
      }
    });
  }
  game.emitNoise = emitNoise;

  /* ---------- العناصر والأسلحة ---------- */
  function addWeapon(w) {
    if (S.weapons.indexOf(w) < 0) S.weapons.push(w);
    S.cur = S.weapons.indexOf(w);
    LH.meta.weapons[w] = true; saveMeta();
    var def = WP[w];
    if (!def.melee) {   // تعبئة المخزن من الاحتياط
      var need = def.mag - S.loaded[w], take = Math.min(need, S.inv[def.ammo]);
      S.loaded[w] += take; S.inv[def.ammo] -= take;
    }
  }
  function give(g, silent) {
    var msgs = [];
    Object.keys(g).forEach(function (k) {
      if (k === 'weapon') { addWeapon(g[k]); msgs.push(WP[g[k]].name); }
      else { S.inv[k] += g[k]; msgs.push((g[k] > 1 ? g[k] + '× ' : '') + LH.ITEMS[k].name); }
    });
    if (!silent) { toast('+ ' + msgs.join('، ')); LH.audio.pickup(); }
    // مسدس/شوتغن حصل الآن على ذخيرة: عبّئ المخزن إن كان فارغاً
    ['pistol', 'shotgun'].forEach(function (w) {
      if (S.weapons.indexOf(w) >= 0 && S.loaded[w] === 0 && S.inv[WP[w].ammo] > 0) {
        var def = WP[w], take = Math.min(def.mag, S.inv[def.ammo]);
        S.loaded[w] += take; S.inv[def.ammo] -= take;
      }
    });
  }

  /* ---------- القتال ---------- */
  function effH(e) { return e.def.h; }

  function hurtEnemy(e, dmg, o) {
    if (e.dead) return;
    o = o || {};
    if (e.type === 'tank') {
      if (!e.awake) wakeTank(e);
      if (e.state === 'recover') dmg *= 1.5;
    }
    e.hp -= dmg; e.hit = 0.15;
    if (e.type !== 'tank') e.stun = 0.2;
    if (o.kb) { var r = clampDoors(e.x, e.x + o.kb, e.def.w / 2); e.x = r.x; }
    blood(e.x, e.y - effH(e) * 0.6, o.dir || 1, e.type === 'tank' ? 8 : 5);
    if (e.state === 'idle' || e.state === 'alert') { e.state = 'chase'; e.lost = 0; }
    if (e.hp <= 0) killEnemy(e, o);
  }
  function killEnemy(e, o) {
    e.dead = true; e.state = 'dead'; e.deadT = 0; e.windup = 0;
    S.killed[e.id] = true; S.stats.kills++; LH.meta.kills++;
    if (o && o.melee) S.stats.melee++;
    blood(e.x, e.y - 30, (o && o.dir) || 1, 12);
    LH.audio.hit();
    unlockAch('first_kill');
    if (S.stats.melee >= 10) unlockAch('melee10');
    if (e.id === 'boss') {
      LH.ui.boss(false, 0);
      S.inv.gatekey = 1; unlockAch('boss'); LH.cam.shake = 14;
      LH.ui.say('سقط الحارس... وقع منه مفتاح البوابة.', 4000);
      toast('+ مفتاح البوابة'); LH.audio.pickup();
    }
    game.save();
  }
  function unlockAch(id) {
    if (LH.meta.ach[id]) return;
    LH.meta.ach[id] = true; saveMeta();
    LH.ui.achievement(LH.ACHS[id].name);
  }
  function wakeTank(e) {
    e.awake = true; e.state = 'chase'; e.chargeCd = 2;
    LH.audio.roar(); LH.cam.shake = 10;
    LH.ui.say('الحارس: ...غررررر!', 2500);
  }

  function blood(x, y, dir, n) {
    for (var i = 0; i < n; i++) {
      if (game.parts.length > 260) break;
      game.parts.push({ k: 'blood', x: x, y: y, vx: dir * LH.rand(20, 180) + LH.rand(-60, 60), vy: LH.rand(-200, 20), life: LH.rand(0.4, 0.9), max: 0.9, s: LH.rand(1.5, 3.5) });
    }
  }
  function glass(x, y) {
    for (var i = 0; i < 14; i++) game.parts.push({ k: 'glass', x: x, y: y, vx: LH.rand(-160, 160), vy: LH.rand(-240, -40), life: LH.rand(0.5, 1.1), max: 1.1, s: LH.rand(1.5, 3) });
  }
  function dust(x, y, n) {
    for (var i = 0; i < n; i++) game.parts.push({ k: 'dust', x: x + LH.rand(-12, 12), y: y, vx: LH.rand(-30, 30), vy: LH.rand(-30, -5), life: 0.5, max: 0.5, s: LH.rand(2, 4) });
  }

  function meleeHit() {
    var w = curWeapon(), def = WP[w], hit = false;
    var dmg = def.dmg * (S.st < 5 ? 0.5 : 1);
    game.enemies.forEach(function (e) {
      if (e.dead) return;
      var dx = (e.x - P.x) * P.face;
      if (dx > -10 && dx < def.range + e.def.w / 2 && Math.abs(P.y - e.y) < 60) {
        hurtEnemy(e, dmg, { kb: P.face * 14, dir: P.face, melee: true });
        hit = true;
      }
    });
    if (hit) { LH.audio.hit(); LH.cam.shake = Math.max(LH.cam.shake, 3); }
  }

  function fireGun(w, def) {
    S.loaded[w]--; P.cd = def.cd; P.flash = 0.08; P.recoil = 0.15;
    S.stats.shots++; S.flags.fired = true;
    emitNoise(P.x, def.noise);
    if (w === 'pistol') LH.audio.shot(); else LH.audio.shotgun();
    LH.cam.shake = Math.max(LH.cam.shake, w === 'shotgun' ? 7 : 3);
    var my = P.y - (P.crouch ? 26 : 54), elevated = P.y < G - 40, hits = [];
    game.enemies.forEach(function (e) {
      if (e.dead) return;
      var dx = (e.x - P.x) * P.face;
      if (dx <= -8 || dx > def.range) return;
      if (doorBetween(P.x, e.x)) return;
      if (!elevated) { var top = e.y - effH(e); if (my < top - 8 || my > e.y + 8) return; }
      hits.push({ e: e, dx: dx });
    });
    hits.sort(function (a, b) { return a.dx - b.dx; });
    var endx = P.x + P.face * Math.min(def.range, 600);
    var dd = doorBetween(P.x, P.x + P.face * def.range);
    if (dd) endx = dd.x;
    if (w === 'pistol') {
      if (hits.length) { endx = hits[0].e.x; hurtEnemy(hits[0].e, def.dmg, { kb: P.face * 8, dir: P.face }); }
    } else {
      hits.forEach(function (h) {
        var pel = h.dx < 120 ? def.pellets : (h.dx < 200 ? 4 : 2);
        hurtEnemy(h.e, def.dmg * pel, { kb: P.face * (h.dx < 120 ? 26 : 10), dir: P.face });
      });
      endx = P.x + P.face * def.range;
    }
    game.parts.push({ k: 'tracer', x: P.x + P.face * 26, y: my, x2: endx, life: 0.07, max: 0.07 });
    if (S.loaded[w] === 0 && S.inv[def.ammo] > 0) startReload();
  }

  function tryAttack() {
    if (P.cd > 0 || P.reload > 0 || P.busy > 0 || P.wake > 0) return;
    var w = curWeapon(), def = WP[w];
    if (def.melee) {
      P.cd = def.cd; P.swing = 0.3; P.swingHit = false;
      S.st = Math.max(0, S.st - def.stam);
      LH.audio.swing(); emitNoise(P.x, def.noise);
    } else {
      if (S.loaded[w] <= 0) {
        LH.audio.empty();
        if (S.inv[def.ammo] > 0) startReload(); else toast('لا توجد ذخيرة!');
        P.cd = 0.3; return;
      }
      fireGun(w, def);
    }
  }
  function startReload() {
    var w = curWeapon(), def = WP[w];
    if (def.melee || P.reload > 0) return;
    if (S.loaded[w] >= def.mag) return;
    if (S.inv[def.ammo] <= 0) { toast('لا توجد ذخيرة!'); return; }
    P.reload = def.reload; LH.audio.reload();
  }
  function finishReload() {
    var w = curWeapon(), def = WP[w];
    if (def.melee) return;
    var take = Math.min(def.mag - S.loaded[w], S.inv[def.ammo]);
    S.loaded[w] += take; S.inv[def.ammo] -= take;
  }

  function throwBottle() {
    if (S.inv.bottle <= 0) { toast('لا توجد زجاجات'); return; }
    if (P.cd > 0.1 || P.busy > 0) return;
    S.inv.bottle--; P.cd = 0.4;
    game.proj.push({ x: P.x + P.face * 16, y: P.y - 50, vx: P.face * (P.crouch ? 260 : 360), vy: -300, rot: 0 });
    LH.audio.swing();
  }
  function shatter(b) {
    glass(b.x, Math.min(b.y, G));
    LH.audio.glass();
    emitNoise(b.x, 520);
    game.enemies.forEach(function (e) {
      if (!e.dead && Math.abs(e.x - b.x) < 40) { e.hp -= 8; e.stun = 0.8; e.hit = 0.15; if (e.hp <= 0) killEnemy(e, { dir: 1 }); }
    });
  }

  function hurtPlayer(dmg, dir) {
    if (P.inv > 0 || game.dead || P.wake > 0) return;
    S.hp -= dmg; P.inv = 0.6; P.kb = dir * 280; P.hurtFlash = 0.4;
    S.stats.hurt++;
    LH.audio.hurt(); LH.vibrate(80); LH.cam.shake = Math.max(LH.cam.shake, 6);
    blood(P.x, P.y - 40, -dir, 6);
    if (S.hp <= 0) { S.hp = 0; die(); }
  }
  function die() {
    game.dead = true; game.deadT = 0; P.busy = 0;
    LH.audio.hurt(); LH.audio.setTension(0);
    LH.meta.deaths = (LH.meta.deaths || 0) + 1; saveMeta();
  }
  game.respawn = function () { game.start(false, true); };

  /* ---------- الأعداء: الذكاء ---------- */
  function moveEnemy(e, dir, speed, dt) {
    var nx = e.x + dir * speed * dt;
    var r = clampDoors(e.x, nx, e.def.w / 2);
    var lo = e.type === 'tank' ? 6700 : 10, hi = L.width - 10;
    e.x = LH.clamp(r.x, lo, hi);
    return r.hit;
  }

  function updateEnemy(e, dt) {
    e.anim += dt; e.hit = Math.max(0, e.hit - dt);
    if (e.dead) { e.deadT += dt; return; }
    var def = e.def;
    if (!e.awake) {
      if (P.x > 6900 && Math.abs(P.x - e.x) < 650) wakeTank(e);
      else return;
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    e.atkCd = Math.max(0, e.atkCd - dt);
    var dist = Math.abs(P.x - e.x), dirP = P.x > e.x ? 1 : -1;
    var elevated = P.y < G - 50;
    var blocked = !!doorBetween(e.x, P.x);
    var sight = def.sight * (P.crouch ? 0.55 : 1) * (e.face === dirP ? 1 : 0.4);
    var sees = !blocked && dist < sight && !game.dead;

    e.groan -= dt;
    if (e.groan <= 0) { e.groan = LH.rand(4, 10); if (dist < 520) LH.audio.groan(e.type); }

    /* الحارس المتحور: اندفاع */
    if (e.type === 'tank') { updateTank(e, dt, dist, dirP, elevated, sees); return; }

    /* ضربة جارية */
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) {
        if (Math.abs(P.x - e.x) < def.reach + 14 && !elevated && !game.dead) hurtPlayer(def.dmg, dirP);
        e.atkCd = def.cd;
      }
      return;
    }

    switch (e.state) {
      case 'idle':
        e.wander -= dt;
        if (e.wander <= 0) { e.wdir = LH.pick([-1, 0, 0, 1]); e.wander = LH.rand(1.5, 4); }
        if (e.wdir !== 0 && Math.abs(e.x + e.wdir * 20 - e.home) < 90) {
          e.face = e.wdir; moveEnemy(e, e.wdir, def.speed * 0.25, dt);
        }
        if (sees) { e.state = 'chase'; e.lost = 0; LH.audio.groan(e.type); }
        break;
      case 'alert':
        if (sees) { e.state = 'chase'; e.lost = 0; break; }
        if (Math.abs(e.tx - e.x) > 14) {
          var d = e.tx > e.x ? 1 : -1; e.face = d;
          if (moveEnemy(e, d, def.speed * 0.8, dt)) e.alertT -= dt * 2;
        } else {
          e.alertT -= dt;
          if (e.alertT <= 0) { e.state = 'idle'; e.home = e.x; }
        }
        break;
      case 'chase':
        e.face = dirP;
        if (!sees && (dist > sight * 1.5 || blocked)) {
          e.lost += dt;
          if (e.lost > 3) { e.state = 'alert'; e.tx = P.x; e.alertT = 3; }
        } else e.lost = 0;
        if (dist > def.reach - 6) {
          if (moveEnemy(e, dirP, def.speed, dt)) e.lost += dt * 2;
        }
        if (dist < def.reach && !elevated && e.atkCd <= 0 && !game.dead) e.windup = def.wind;
        break;
    }
  }

  function updateTank(e, dt, dist, dirP, elevated, sees) {
    var def = e.def;
    e.chargeCd -= dt;
    switch (e.state) {
      case 'chase':
        e.face = dirP;
        if (dist > def.reach - 10) moveEnemy(e, dirP, def.speed, dt);
        if (dist < def.reach && !elevated && e.atkCd <= 0 && !game.dead) {
          e.state = 'smash'; e.t = def.wind;
        } else if (dist < 480 && dist > 150 && e.chargeCd <= 0 && !elevated && !game.dead) {
          e.state = 'windup'; e.t = 0.9; LH.audio.roar(); LH.cam.shake = 8;
        }
        break;
      case 'smash':
        e.t -= dt;
        if (e.t <= 0) {
          if (Math.abs(P.x - e.x) < def.reach + 24 && !elevated) hurtPlayer(def.dmg, dirP);
          e.atkCd = def.cd; e.state = 'chase';
        }
        break;
      case 'windup':
        e.t -= dt;
        if (e.t <= 0) { e.state = 'charge'; e.t = 1.0; e.cdir = e.face; }
        break;
      case 'charge':
        e.t -= dt;
        var wasBlocked = moveEnemy(e, e.cdir, 380, dt);
        if (Math.abs(P.x - e.x) < 46 && !elevated && !game.dead) { hurtPlayer(def.dmg, e.cdir); e.state = 'recover'; e.t = 1.4; }
        else if (e.t <= 0 || wasBlocked || e.x <= 6710 || e.x >= L.width - 20) { e.state = 'recover'; e.t = 1.4; LH.cam.shake = 9; }
        break;
      case 'recover':
        e.t -= dt;
        if (e.t <= 0) { e.state = 'chase'; e.chargeCd = LH.rand(3, 5); }
        break;
    }
  }

  /* ---------- التفاعل ---------- */
  function objY(o) { return o.y || G; }
  function scanTarget() {
    var best = null, bd = 1e9;
    game.doors.forEach(function (d) {
      var dd = Math.abs(P.x - d.x);
      if (dd < 62 && dd < bd) { bd = dd; best = { kind: 'door', d: d }; }
    });
    L.objects.forEach(function (o) {
      if (o.type === 'pickup') return;
      if (o.type === 'crate' && S.searched[o.id]) return;
      if ((o.type === 'note' || o.type === 'cabinet') && S.taken[o.id]) return;
      if (o.type === 'npc' && S.flags.laylaDone && !S.flags.helped) return;
      var dd = Math.abs(P.x - o.x);
      if (dd < 58 && Math.abs(P.y - objY(o)) < 70 && dd < bd) { bd = dd; best = { kind: 'obj', o: o }; }
    });
    return best;
  }
  function promptFor(t) {
    if (!t) return '';
    if (t.kind === 'door') {
      var d = t.d;
      if (d.state === 'open') return 'إغلاق الباب';
      if (d.state === 'closed') return 'فتح الباب';
      return d.need === 'keycard' ? (S.inv.keycard ? 'استخدام البطاقة' : 'الباب مقفل') : 'الباب بلا كهرباء';
    }
    var o = t.o;
    switch (o.type) {
      case 'crate': return 'تفتيش';
      case 'note': return 'قراءة';
      case 'npc': return 'تحدث';
      case 'cabinet': return 'فتح الخزانة';
      case 'generator': return S.flags.power ? 'المولد يعمل' : (S.inv.fuel ? 'تشغيل المولد' : 'مولد بلا وقود');
      case 'exit': return S.inv.gatekey ? 'فتح البوابة' : 'بوابة مغلقة';
    }
    return 'تفاعل';
  }

  function doInteract(t) {
    if (!t) return;
    if (t.kind === 'door') {
      var d = t.d;
      if (d.state === 'locked') {
        if (d.need === 'keycard' && S.inv.keycard > 0) {
          S.inv.keycard--; d.state = 'open'; S.doors[d.id] = 'open';
          LH.audio.door(); emitNoise(d.x, 160); toast('تم فتح الباب بالبطاقة'); game.save();
        } else {
          LH.audio.locked();
          toast(d.need === 'keycard' ? 'مقفل — تحتاج بطاقة الدخول' : 'لا كهرباء — شغّل المولد في القبو');
        }
      } else if (d.state === 'closed') {
        d.state = 'open'; S.doors[d.id] = 'open'; LH.audio.door(); emitNoise(d.x, 150); game.save();
      } else {
        d.state = 'closed'; S.doors[d.id] = 'closed'; LH.audio.door(); emitNoise(d.x, 80);
      }
      return;
    }
    var o = t.o;
    switch (o.type) {
      case 'crate':
        P.busy = 0.9; P.busyObj = o; emitNoise(o.x, 90); LH.audio.step(true); break;
      case 'note':
        S.taken[o.id] = true; S.notes[o.id] = true; LH.meta.notes[o.note] = true; saveMeta();
        LH.audio.pickup();
        if (['n1', 'n2', 'n3', 'n4', 'n5'].every(function (k) { return S.notes[k]; })) unlockAch('all_notes');
        game.save(); LH.ui.showNote(o.note); break;
      case 'npc':
        if (S.flags.laylaDone) LH.ui.say('ليلى: "اذهب إلى الصيدلية، وانتبه من الزواحف... وأطلق وأنت منحنٍ."', 4500);
        else LH.ui.showDialog();
        break;
      case 'cabinet':
        S.taken[o.id] = true; give(o.give); LH.audio.door(); game.save();
        LH.ui.say('شوتغن! ذخيرته قليلة... كل طلقة لها ثمن (ضجيجها يسمعه الجميع).', 4500); break;
      case 'generator':
        if (S.flags.power) { toast('المولد يعمل بالفعل'); break; }
        if (S.inv.fuel > 0) {
          S.inv.fuel--; S.flags.power = true;
          game.doors.forEach(function (dd) { if (dd.id === 'd5') { dd.state = 'open'; S.doors.d5 = 'open'; } });
          LH.audio.generator(); LH.cam.shake = 10; emitNoise(o.x, 950);
          LH.ui.say('اشتعل المولد! الأضواء عادت... لكن الضجيج سيجذب الجميع.', 4500);
          game.save();
        } else { LH.audio.locked(); toast('المولد بلا وقود — ابحث عن عبوة وقود في القبو'); }
        break;
      case 'exit':
        if (S.inv.gatekey > 0) game.win(); else { LH.audio.locked(); toast('البوابة مغلقة — الحارس يحمل المفتاح'); }
        break;
    }
  }

  function finishSearch(o) {
    S.searched[o.id] = true; give(o.give); game.save();
  }

  /* ---------- قرارات ليلى ---------- */
  game.laylaChoice = function (c) {
    if (c === 'help') {
      if (S.inv.bandage > 0) S.inv.bandage--; else if (S.inv.medkit > 0) S.inv.medkit--; else return false;
      S.flags.helped = true; S.flags.laylaDone = true; S.inv.keycard = 1;
      LH.audio.heal(); toast('+ بطاقة الصيدلية'); unlockAch('helped');
      LH.ui.say('ليلى: "شكراً لك... خذ البطاقة. أختك؟ رأيت مسعفة تتجه نحو الميناء."', 6000);
      game.save(); return true;
    }
    if (c === 'take') {
      S.flags.helped = false; S.flags.laylaDone = true; S.inv.keycard = 1;
      LH.audio.scream(); emitNoise(3640, 760);
      toast('+ بطاقة الصيدلية');
      LH.ui.say('ليلى: "لماذا؟! لا... آااااه!" — صراخها سيجذب الجميع!', 5000);
      game.save(); return true;
    }
    return true;
  };

  /* ---------- نهاية المرحلة ---------- */
  game.win = function () {
    if (game.won) return;
    game.won = true;
    LH.meta.notes.n6 = true; LH.meta.wins++; saveMeta();
    if (!S.flags.fired) unlockAch('ghost');
    LH.audio.win();
    var st = { kills: S.stats.kills, shots: S.stats.shots, time: S.time, helped: !!S.flags.helped, deaths: LH.meta.deaths || 0 };
    game.deleteSave();
    LH.ui.showEnd(st);
  };

  /* ---------- المهمة الحالية ---------- */
  game.objective = function () {
    if (S.killed.boss) return 'افتح بوابة المستشفى واخرج';
    if (S.flags.power) return 'اهزم الحارس عند البوابة';
    if (P.x > 5200) return 'خذ الوقود وشغّل المولد في القبو';
    if (game.doors[2].state === 'open') return 'اجتز الصيدلية وتقدّم';
    if (S.inv.keycard) return 'افتح باب الصيدلية بالبطاقة';
    if (P.x > 2400) return 'احصل على بطاقة الدخول (الناجية في الجناح)';
    if (P.x > 1000) return 'اجتز الممر الرئيسي';
    return 'اخرج من الغرفة وابحث عن سارة';
  };

  /* ---------- التحديث الرئيسي ---------- */
  game.update = function (dt) {
    if (!S) return;
    var I = LH.input, h = I.held;
    S.time += dt;

    if (I.take('pause')) { LH.ui.pause(); I.clear(); return; }
    if (I.take('inv')) { LH.ui.showInventory(); I.clear(); return; }

    /* مشهد الاستيقاظ */
    if (P.wake > 0) {
      P.wake -= dt; I.clear();
      if (P.wake <= 0) LH.ui.say('...أين أنا؟', 2500);
      updateCamera(dt); updateParts(dt); return;
    }

    if (!game.dead) updatePlayer(dt, I, h);
    else {
      game.deadT += dt;
      if (game.deadT > 1.6 && !game.deadShown) { game.deadShown = true; LH.ui.gameOver(); }
    }
    var chased = false;
    game.enemies.forEach(function (e) {
      updateEnemy(e, dt);
      if (!e.dead && (e.state === 'chase' || e.state === 'charge' || e.state === 'windup')) chased = true;
    });
    LH.audio.setTension(chased ? 1 : 0);

    updateProjectiles(dt);
    updateParts(dt);
    updateCamera(dt);
    if (!game.dead) updateWorldEvents(dt);
    LH.ui.updateHud();
  };

  function updatePlayer(dt, I, h) {
    var def = WP[curWeapon()];
    P.cd = Math.max(0, P.cd - dt); P.inv = Math.max(0, P.inv - dt);
    P.flash = Math.max(0, P.flash - dt); P.recoil = Math.max(0, P.recoil - dt);
    P.hurtFlash = Math.max(0, P.hurtFlash - dt); P.healCd = Math.max(0, P.healCd - dt);
    P.anim += dt;

    /* تفتيش الصناديق */
    if (P.busy > 0) {
      P.busy -= dt;
      if (P.busy <= 0 && P.busyObj) { finishSearch(P.busyObj); P.busyObj = null; }
      P.crouch = true; P.moving = false; P.running = false;
      I.take('jump'); I.take('attack'); I.take('interact');
    } else {
      /* الحركة */
      P.crouch = !!h.crouch && P.ground;
      var dir = (h.right ? 1 : 0) - (h.left ? 1 : 0);
      var speed = P.crouch ? 70 : 150;
      P.running = false;
      if (S.st > 20) P.exhausted = false;
      if (h.run && dir && !P.crouch && S.st > 0 && !P.exhausted) { speed = 255; P.running = true; S.st -= 26 * dt; if (S.st <= 0) { S.st = 0; P.exhausted = true; } }
      if (P.reload > 0) speed *= 0.8;
      if (dir) P.face = dir;
      P.moving = !!dir;
      var nx = P.x + dir * speed * dt + P.kb * dt;
      P.kb *= Math.max(0, 1 - dt * 8);
      if (Math.abs(P.kb) < 5) P.kb = 0;
      var r = clampDoors(P.x, nx, 12);
      P.x = LH.clamp(r.x, 20, L.width - 20);

      if (I.take('jump') && P.ground && !P.crouch && S.st >= 10) {
        P.vy = -640; P.ground = false; S.st -= 10; LH.audio.jump();
      }
      if (I.take('attack')) tryAttack();
      if (I.take('reload')) startReload();
      if (I.take('interact')) doInteract(game.target);
      if (I.take('switch')) {
        if (S.weapons.length > 1) { S.cur = (S.cur + 1) % S.weapons.length; P.reload = 0; LH.audio.click(); toast(WP[curWeapon()].name); }
        else toast('لا تملك سلاحاً آخر');
      }
      if (I.take('flash')) {
        if (S.battery <= 0 && S.inv.battery > 0) { S.inv.battery--; S.battery = 100; }
        if (S.battery > 0) { S.flash = !S.flash; LH.audio.click(); } else toast('لا توجد بطارية');
      }
      if (I.take('heal')) useHeal();
      if (I.take('throw')) throwBottle();
    }

    /* مرحلة الصحة والتحمل */
    var still = !P.moving && !P.busy;
    if (!P.running && P.swing <= 0) S.st = Math.min(100, S.st + (still ? (P.crouch ? 34 : 24) : 15) * dt);

    /* المعارك */
    if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) finishReload(); }
    if (P.swing > 0) {
      P.swing -= dt;
      if (!P.swingHit && P.swing < 0.17) { P.swingHit = true; meleeHit(); }
    }

    /* الفيزياء العمودية والمنصات */
    var wasGround = P.ground, prevY = P.y;
    P.vy += 1900 * dt;
    P.y += P.vy * dt;
    var floorY = G;
    if (P.vy >= 0) {
      for (var i = 0; i < L.platforms.length; i++) {
        var pl = L.platforms[i];
        if (P.x > pl.x - 6 && P.x < pl.x + pl.w + 6 && prevY <= pl.y + 2 && P.y >= pl.y) floorY = Math.min(floorY, pl.y);
      }
    }
    if (P.y >= floorY) {
      if (!wasGround && P.vy > 300) { LH.audio.land(); emitNoise(P.x, 110); dust(P.x, floorY, 4); }
      P.y = floorY; P.vy = 0; P.ground = true;
    } else P.ground = false;

    /* ضجيج الخطوات */
    if (P.moving && P.ground) {
      P.noiseT -= dt;
      if (P.noiseT <= 0) {
        emitNoise(P.x, P.running ? 330 : (P.crouch ? 55 : 150));
        if (!P.crouch) LH.audio.step(P.running);
        P.noiseT = P.running ? 0.27 : (P.crouch ? 0.55 : 0.4);
      }
    }

    /* الكشاف */
    if (S.flash) {
      S.battery -= (100 / 240) * dt;
      if (S.battery <= 0) {
        if (S.inv.battery > 0) { S.inv.battery--; S.battery = 100; toast('تم تبديل البطارية'); }
        else { S.battery = 0; S.flash = false; toast('نفدت بطارية الكشاف!'); }
      }
    }

    /* نبض القلب عند الصحة المنخفضة */
    if (S.hp < 30) {
      P.heartT -= dt;
      if (P.heartT <= 0) { LH.audio.heart(); P.heartT = 0.9; LH.vibrate(30); }
    }

    /* الهدف التفاعلي */
    game.target = scanTarget();
    LH.ui.setPrompt(promptFor(game.target));

    /* التقاط تلقائي */
    L.objects.forEach(function (o) {
      if (o.type !== 'pickup' || S.taken[o.id]) return;
      if (Math.abs(P.x - o.x) < 30 && Math.abs(P.y - objY(o)) < 60) {
        S.taken[o.id] = true; give(o.give); game.save();
        if (o.id === 'pistol') LH.ui.say('مسدس... لكن طلقاته تصرخ. استخدمه عند الضرورة.', 4000);
      }
    });
  }

  function useHeal() {
    if (P.healCd > 0) return;
    if (S.hp >= 100) { toast('صحتك ممتلئة'); return; }
    if (S.inv.bandage > 0) { S.inv.bandage--; S.hp = Math.min(100, S.hp + 25); }
    else if (S.inv.medkit > 0) { S.inv.medkit--; S.hp = Math.min(100, S.hp + 60); }
    else { toast('لا توجد أدوات علاج'); return; }
    P.healCd = 0.8; LH.audio.heal(); game.save();
  }
  game.useItem = function (k) {
    if (k === 'bandage' || k === 'medkit') {
      if (S.hp >= 100) { toast('صحتك ممتلئة'); return false; }
      if (S.inv[k] <= 0) return false;
      S.inv[k]--; S.hp = Math.min(100, S.hp + (k === 'bandage' ? 25 : 60)); LH.audio.heal(); game.save(); return true;
    }
    if (k === 'battery') {
      if (S.inv.battery <= 0 || S.battery > 60) { toast(S.inv.battery <= 0 ? 'لا توجد بطارية' : 'الكشاف ما زال مشحوناً'); return false; }
      S.inv.battery--; S.battery = 100; LH.audio.pickup(); return true;
    }
    return false;
  };
  game.equip = function (w) { var i = S.weapons.indexOf(w); if (i >= 0) { S.cur = i; P.reload = 0; } };

  function updateProjectiles(dt) {
    for (var i = game.proj.length - 1; i >= 0; i--) {
      var b = game.proj[i], ox = b.x;
      b.vy += 1000 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += dt * 14;
      var dd = doorBetween(ox, b.x), hitE = null;
      game.enemies.forEach(function (e) { if (!e.dead && !hitE && Math.abs(e.x - b.x) < e.def.w / 2 + 6 && b.y > e.y - e.def.h && b.y < e.y) hitE = e; });
      if (dd) { b.x = dd.x - Math.sign(b.vx) * 8; shatter(b); game.proj.splice(i, 1); }
      else if (hitE || b.y >= G) { shatter(b); game.proj.splice(i, 1); }
    }
  }

  function updateParts(dt) {
    for (var i = game.parts.length - 1; i >= 0; i--) {
      var p = game.parts[i];
      p.life -= dt;
      if (p.life <= 0) { game.parts.splice(i, 1); continue; }
      if (p.k === 'tracer') continue;
      if (p.k === 'blood' || p.k === 'glass') p.vy += 900 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > G + 6) {
        if (p.k === 'blood' && game.stains.length < 70 && Math.random() < 0.4) game.stains.push({ x: p.x, w: LH.rand(6, 16) });
        p.life = 0; p.vy = 0;
      }
    }
  }

  function updateCamera(dt) {
    var c = LH.cam, W = LH.W;
    var target = LH.clamp(P.x - W * 0.42 + P.face * 70, 0, L.width - W);
    c.x += (target - c.x) * Math.min(1, dt * 4.5);
    c.shake = Math.max(0, c.shake - dt * 30);
  }

  function updateWorldEvents() {
    var ri = roomIndex(P.x);
    if (ri !== P.lastRoom) {
      P.lastRoom = ri;
      LH.ui.room(L.rooms[ri].name);
    }
    L.triggers.forEach(function (t) {
      if (!S.said[t.id] && P.x >= t.x && P.x < t.x + 500) { S.said[t.id] = true; LH.ui.say(t.text, 5000); }
    });
    L.checkpoints.forEach(function (x) {
      if (P.x >= x && S.ckx < x) { S.ckx = x; toast('تم الحفظ تلقائياً'); game.save(); }
    });
    var boss = game.enemies[game.enemies.length - 1];
    if (boss && boss.id === 'boss' && boss.awake && !boss.dead) LH.ui.boss(true, boss.hp / boss.maxhp);
  }
})();

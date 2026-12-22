/* ============================================================
   LAST HOPE — game.js
   منطق اللعبة: مراحل متعددة، حركة بتسارع واقعي، سلاح أبيض وناري،
   ذكاء الأعداء (سمع/رؤية/غطاء)، زعماء، انفجارات، سيارات وإنذارات،
   نقاط حفظ، متجر، ذكريات، حفظ تلقائي.
   ============================================================ */
(function () {
  'use strict';
  var G = LH.GROUND, WP = LH.WEAPONS, ED = LH.ENEMIES, L = null;
  LH.levelHooks.push(function (l) { L = l; });
  var game = LH.game = {};
  var S = null;   // الحالة المحفوظة
  var P = null;   // اللاعب (وقت التشغيل)
  LH.cam = { x: 0, shake: 0 };
  game.enemies = []; game.parts = []; game.proj = []; game.doors = []; game.stains = [];
  game.fires = []; game.waves = []; game.rings = []; game.cars = []; game.expl = []; game.pools = [];
  game.target = null; game.dead = false; game.hitstop = 0; game.slow = 0; game.slowScale = 1;
  var LV_KEYS = ['taken', 'killed', 'doors', 'searched', 'said'];

  /* ---------- الحالة ---------- */
  function freshState() {
    return {
      v: 2, level: 'hospital', hp: 100, st: 100, px: 300, ckx: 300, battery: 100, flashMode: 'auto',
      weapons: ['knife'], wep: 'knife', loaded: { pistol: 0, shotgun: 0 },
      inv: { bandage: 0, medkit: 0, battery: 0, bottle: 0, molotov: 0, pistolAmmo: 0, shells: 0, rag: 0, alcohol: 0, scrap: 0, keycard: 0, fuel: 0, gatekey: 0, cutter: 0, valve: 0, labkey: 0, syringe: 0, classkey: 0, basekey: 0 },
      lv: {}, notes: {}, mem: {}, flags: {}, dur: {}, time: 0, day: 47,
      stats: { kills: 0, melee: 0, shots: 0, hurt: 0, stealth: 0 }
    };
  }
  function migrate(s) {
    var f = freshState();
    if (s.v === 1) {   // حفظ النسخة الأولى
      s.lv = { hospital: { taken: s.taken || {}, killed: s.killed || {}, doors: s.doors || {}, searched: s.searched || {}, said: s.said || {} } };
      s.level = 'hospital'; s.wep = 'knife'; s.flashMode = 'auto'; s.mem = {};
      if (s.weapons.indexOf('knife') < 0) s.weapons.unshift('knife');
      delete s.taken; delete s.killed; delete s.doors; delete s.searched; delete s.said; delete s.cur; delete s.flash;
      s.v = 2;
    }
    Object.keys(f.inv).forEach(function (k) { if (s.inv[k] == null) s.inv[k] = 0; });
    if (s.weapons.indexOf('knife') < 0) s.weapons.unshift('knife');
    ['mem', 'notes', 'flags', 'lv', 'dur'].forEach(function (k) { if (!s[k]) s[k] = {}; });
    if (!s.stats) s.stats = f.stats; if (s.stats.stealth == null) s.stats.stealth = 0;
    return s;
  }
  function bindLv() {
    var lv = S.lv[S.level];
    if (!lv) lv = S.lv[S.level] = { taken: {}, killed: {}, doors: {}, searched: {}, said: {} };
    LV_KEYS.forEach(function (k) { if (!lv[k]) lv[k] = {}; S[k] = lv[k]; });
  }
  LH.meta = LH.loadJSON('lh_meta', { notes: {}, ach: {}, weapons: {}, mem: {}, wins: 0, kills: 0 });
  if (!LH.meta.mem) LH.meta.mem = {};
  function saveMeta() { LH.saveJSON('lh_meta', LH.meta); }

  game.S = function () { return S; };
  game.P = function () { return P; };
  game.level = function () { return L; };
  game.hasSave = function () { var s = LH.loadJSON('lh_save', null); return !!(s && (s.v === 1 || s.v === 2)); };
  game.save = function () {
    if (!S || !P) return;
    S.px = P.x; var c = {};
    Object.keys(S).forEach(function (k) { if (LV_KEYS.indexOf(k) < 0) c[k] = S[k]; });
    LH.saveJSON('lh_save', c);
  };
  game.deleteSave = function () { LH.store.del('lh_save'); };
  game.killed = function (id) { return !!S.killed[id]; };
  game.doorState = function (id) { for (var i = 0; i < game.doors.length; i++) if (game.doors[i].id === id) return game.doors[i].state; return null; };

  /* ---------- بعد الموت: الزومبي يرجعون والشنطة تتجدد ---------- */
  var DEATH_KIT = { medkit: 4, bandage: 2, battery: 1, bottle: 5, molotov: 1, syringe: 1, rag: 1, alcohol: 1 };
  var DEATH_AMMO = { pistol: 15, shotgun: 12 };
  function applyDeathReset() {
    // الوحوش الرئيسية المهزومة تبقى ميتة (مفاتيحها أُخذت)
    Object.keys(S.killed).forEach(function (id) { if (id !== 'boss') delete S.killed[id]; });
    Object.keys(DEATH_KIT).forEach(function (k) { S.inv[k] = DEATH_KIT[k]; });
    Object.keys(DEATH_AMMO).forEach(function (w) {
      var total = DEATH_AMMO[w], inGun = S.weapons.indexOf(w) >= 0 ? Math.min(WP[w].mag, total) : 0;
      S.loaded[w] = inGun; S.inv[WP[w].ammo] = total - inGun;
    });
    S.flags.died = false;
  }
  function markDeath() { S.flags.died = true; game.save(); }

  /* ---------- بدء / تحميل ---------- */
  game.start = function (isNew, atCheckpoint) {
    var saved = isNew ? null : LH.loadJSON('lh_save', null);
    S = saved ? migrate(saved) : freshState();
    if (isNew) S = freshState();
    bindLv(); LH.setLevel(S.level);
    var revived = !isNew && (atCheckpoint || !!S.flags.died);
    if (revived) { atCheckpoint = true; applyDeathReset(); }
    var x = atCheckpoint ? S.ckx : (S.px || L.spawn);
    if (atCheckpoint) S.hp = Math.max(S.hp, 60);
    S.st = 100;
    game.won = false; game.leaving = false; game.deadShown = false; game.dead = false; game.deadT = 0;
    loadWorld(x);
    if (revived) { P.inv = 2.5; game.save(); }   // حماية قصيرة حتى لا يهاجمك زومبي فور الرجوع
    // من قتل سجّان القبو قبل هذا التحديث يحصل على السيف
    if (L.id === 'school' && S.killed.boss) giveVenomSword();
    if (isNew) { P.x = L.spawn; S.ckx = L.spawn; P.wake = 3.2; LH.ui.say('...', 800); game.save(); }
    LH.audio.setAmbience(L.ambience);
    LH.ui.updateHud(true);
    if (S.flags.drive && L.id === 'mainst') game.startDrive();
  };

  function newPlayer(x) {
    return {
      x: x, y: G, vx: 0, vy: 0, face: 1, faceVis: 1, crouch: false, crouchTog: false, ground: true, anim: 0, phase: 0, stepAcc: 0,
      lean: 0, turnT: 0, landT: 0, cd: 0, swing: 0, swingHit: true, reload: 0, inv: 0, kb: 0, flash: 0, hurtFlash: 0, busy: 0, busyObj: null,
      healCd: 0, moving: false, running: false, exhausted: false, heartT: 0, recoil: 0, lastRoom: -1, wake: 0,
      burn: 0, idleT: 0, throwAnim: 0, hitAnim: 0
    };
  }
  function loadWorld(x) {
    P = newPlayer(x);
    game.parts = []; game.proj = []; game.stains = []; game.fires = []; game.waves = []; game.rings = []; game.pools = [];
    game.doors = L.doors.map(function (d) { return { id: d.id, x: d.x, need: d.need, kind: d.kind, state: S.doors[d.id] || d.state }; });
    if (S.flags.power) game.doors.forEach(function (d) { if (d.need === 'power') d.state = 'open'; });
    game.cars = L.objects.filter(function (o) { return o.type === 'car'; });
    game.expl = L.objects.filter(function (o) { return o.type === 'explosive'; });
    game.expl.forEach(function (o) { o.state = S.taken[o.id] ? 'done' : 'idle'; o.fuse = 0; });
    game.cars.forEach(function (c) { c.alarmT = 0; c.alarmTick = 0; });
    spawnEnemies();
    LH.cam.x = Math.max(0, Math.min(L.width - LH.W, x - LH.W * 0.4));
    LH.paused = false; LH.input.clear();
  }

  var LV_HARD = { hospital: 1, streets: 1.12, gas: 1.22, tunnels: 1.32, highway: 1.35, school: 1.45 };
  function spawnEnemies() {
    var hard = LV_HARD[L.id] || 1;
    game.enemies = L.enemies.map(function (d, idx) {
      var def = ED[d.type];
      if (def.boss && (d.hpMul || d.name)) def = Object.assign({}, def, { hp: Math.round(def.hp * (d.hpMul || 1)), name: d.name || def.name, dmg: Math.round(def.dmg * (d.dmgMul || 1)) });
      if (!def.boss) {
        var elite = d.elite || (d.type !== 'screamer' && d.type !== 'crawler' && (L.id !== 'hospital' || idx % 5 === 4) && idx % 3 === 2);
        def = Object.assign({}, def, { hp: Math.round(def.hp * hard * (elite ? 1.7 : 1)), dmg: Math.round(def.dmg * (elite ? 1.3 : 1) * (0.9 + hard * 0.1)), speed: def.speed * (elite ? 1.18 : 1), elite: elite });
      }
      var e = {
        id: d.id, type: d.type, def: def, x: d.x, home: d.x, y: G, hp: def.hp, maxhp: def.hp, state: 'idle',
        face: Math.random() < 0.5 ? 1 : -1, tx: d.x, alertT: 0, lost: 0, atkCd: 0, windup: 0, hit: 0, stun: 0,
        anim: Math.random() * 10, groan: LH.rand(3, 9), wander: LH.rand(1, 4), wdir: 0, dead: false, deadT: 0,
        awake: !def.boss, rage: 0, t: 0, bs: 'walk', atk: '', cds: { charge: 3, throw: 2, slam: 4 }, vx: 0, burn: 0,
        ceil: d.type === 'dropper', dropT: 0, screamCd: 0, phase2: false
      };
      if (S.killed[d.id]) { e.dead = true; e.hp = 0; e.state = 'dead'; e.deadT = 99; e.x = d.x + LH.rand(-30, 30); e.ceil = false; }
      return e;
    });
  }

  /* ---------- أدوات ---------- */
  game.weaponList = function () {
    var l = [];
    LH.WEAPON_ORDER.forEach(function (w) {
      var d = WP[w];
      if (d.thrown) { if (S.inv[d.item] > 0) l.push(w); } else if (S.weapons.indexOf(w) >= 0) l.push(w);
    });
    return l;
  };
  function curWeapon() {
    var l = game.weaponList();
    if (l.indexOf(S.wep) < 0) S.wep = 'knife';
    return S.wep;
  }
  game.curWeapon = curWeapon;
  function roomIndex(x) {
    for (var i = 0; i < L.rooms.length; i++) if (x >= L.rooms[i].x0 && x < L.rooms[i].x1) return i;
    return L.rooms.length - 1;
  }
  game.roomIndex = roomIndex;
  game.roomAmb = function (i) {
    var r = L.rooms[i];
    if (r.power != null && S.flags.power) return r.power;
    return r.amb;
  };
  game.flashActive = function () {
    if (S.battery <= 0) return false;
    if (S.flashMode === 'on') return true;
    if (S.flashMode === 'off') return false;
    return game.roomAmb(roomIndex(P.x)) >= 0.75;
  };
  function doorBetween(x0, x1) {
    var a = Math.min(x0, x1), b = Math.max(x0, x1);
    for (var i = 0; i < game.doors.length; i++) { var d = game.doors[i]; if (d.state !== 'open' && d.x > a && d.x < b) return d; }
    return null;
  }
  function clampDoors(ox, nx, halfW) {
    for (var i = 0; i < game.doors.length; i++) {
      var d = game.doors[i]; if (d.state === 'open') continue;
      if (ox <= d.x && nx > d.x - 6 - halfW) return { x: d.x - 6 - halfW, hit: true };
      if (ox >= d.x && nx < d.x + 6 + halfW) return { x: d.x + 6 + halfW, hit: true };
    }
    return { x: nx, hit: false };
  }
  function toast(t) { LH.ui.toast(t); }
  /* الغطاء: لاعب منحنٍ خلف سيارة لا يراه العدو من الجهة الأخرى */
  function covered(e) {
    if (P.hidden) return true;
    if (!P.crouch || !P.ground) return false;
    for (var i = 0; i < game.cars.length; i++) {
      var c = game.cars[i];
      if (c.h >= 50 && Math.abs(P.x - c.x) < c.w / 2 + 8 && (e.x < c.x - c.w / 2 - 4 || e.x > c.x + c.w / 2 + 4)) return true;
    }
    return false;
  }

  /* ---------- الضجيج ---------- */
  function emitNoise(x, r) {
    game.enemies.forEach(function (e) {
      if (e.dead || !e.awake || e.ceil && r < 200) return;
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
    S.wep = w; LH.meta.weapons[w] = true; saveMeta();
    var def = WP[w];
    if (!def.melee && !def.thrown) {
      var take = Math.min(def.mag - S.loaded[w], S.inv[def.ammo]);
      S.loaded[w] += take; S.inv[def.ammo] -= take;
    }
  }
  function giveVenomSword() {
    if (S.weapons.indexOf('vsword') >= 0) return false;
    S.dur.vsword = WP.vsword.dur; addWeapon('vsword');
    toast('⚔️ حصلت على: السيف المسموم');
    return true;
  }
  function give(g, silent) {
    var msgs = [];
    Object.keys(g).forEach(function (k) {
      if (k === 'weapon') { addWeapon(g[k]); msgs.push(WP[g[k]].name); }
      else { S.inv[k] += g[k]; msgs.push((g[k] > 1 ? g[k] + '× ' : '') + LH.ITEMS[k].name); }
    });
    if (!silent) { toast('+ ' + msgs.join('، ')); LH.audio.pickup(); }
    ['pistol', 'shotgun'].forEach(function (w) {
      if (S.weapons.indexOf(w) >= 0 && S.loaded[w] === 0 && S.inv[WP[w].ammo] > 0) {
        var def = WP[w], take = Math.min(def.mag, S.inv[def.ammo]); S.loaded[w] += take; S.inv[def.ammo] -= take;
      }
    });
  }
  game.give = give;
  function unlockAch(id) {
    if (LH.meta.ach[id]) return;
    LH.meta.ach[id] = true; saveMeta(); LH.ui.achievement(LH.ACHS[id].name);
  }
  game.unlockAch = unlockAch;

  /* ---------- مؤثرات ---------- */
  function blood(x, y, dir, n) {
    for (var i = 0; i < n; i++) {
      if (game.parts.length > 280) break;
      game.parts.push({ k: 'blood', x: x, y: y, vx: dir * LH.rand(20, 190) + LH.rand(-60, 60), vy: LH.rand(-210, 20), life: LH.rand(0.4, 0.9), max: 0.9, s: LH.rand(1.5, 3.5) });
    }
  }
  function glass(x, y) { for (var i = 0; i < 14; i++) game.parts.push({ k: 'glass', x: x, y: y, vx: LH.rand(-160, 160), vy: LH.rand(-240, -40), life: LH.rand(0.5, 1.1), max: 1.1, s: LH.rand(1.5, 3) }); }
  function dust(x, y, n, sp) { for (var i = 0; i < n; i++) game.parts.push({ k: 'dust', x: x + LH.rand(-12, 12), y: y, vx: LH.rand(-30, 30) * (sp || 1), vy: LH.rand(-40, -5), life: 0.5, max: 0.5, s: LH.rand(2, 4) }); }
  function sparks(x, y, n) { for (var i = 0; i < n; i++) game.parts.push({ k: 'spark', x: x, y: y, vx: LH.rand(-200, 200), vy: LH.rand(-260, -40), life: LH.rand(0.2, 0.5), max: 0.5, s: 2 }); }
  function hitstop(t) { game.hitstop = Math.max(game.hitstop, t); }
  function slowmo(t, sc) { game.slow = Math.max(game.slow, t); game.slowScale = sc; }

  /* ---------- القتال: الأعداء ---------- */
  function hurtEnemy(e, dmg, o) {
    if (e.dead) return;
    o = o || {};
    if (e.def.boss) {
      if (!e.awake) wakeBoss(e);
      if (e.bs === 'stun') dmg *= 1.6;
    }
    e.hp -= dmg; e.hit = 0.15;
    if (!e.def.heavy && !e.def.boss) e.stun = 0.2;
    if (o.kb && !e.def.boss) { var r = clampDoors(e.x, e.x + o.kb * (e.def.heavy ? 0.3 : 1), e.def.w / 2); e.x = r.x; }
    blood(e.x, e.y - e.def.h * 0.6, o.dir || 1, e.def.boss ? 8 : 5);
    if (e.state === 'idle' || e.state === 'alert') { e.state = 'chase'; e.lost = 0; }
    if (e.ceil) dropNow(e);
    if (e.hp <= 0) killEnemy(e, o);
    return e.hp <= 0;
  }
  function burnEnemy(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg; e.burn = 0.25;
    if (e.state === 'idle' || e.state === 'alert') { e.state = 'chase'; e.lost = 0; }
    if (e.hp <= 0) killEnemy(e, { dir: 1, fire: true });
  }
  function killEnemy(e, o) {
    e.dead = true; e.state = 'dead'; e.deadT = 0; e.windup = 0; e.ceil = false;
    S.killed[e.id] = true; S.stats.kills++; LH.meta.kills++;
    if (o && o.melee) S.stats.melee++;
    blood(e.x, e.y - 30, (o && o.dir) || 1, 12);
    LH.audio.hit();
    unlockAch('first_kill');
    if (S.stats.melee >= 10) unlockAch('melee10');
    if (e.type === 'screamer') unlockAch('scream');
    if (e.def.loot && Math.random() < e.def.loot) { var n = 1 + Math.floor(Math.random() * 3); S.inv.scrap += n; toast('⚙️ +' + n); }
    if (e.id === 'boss') {
      game.pools = [];
      game.proj = game.proj.filter(function (b) { return b.kind !== 'acid' && b.kind !== 'rock'; });
      game.enemies.forEach(function (m) { if (m.summoned && !m.dead) { m.dead = true; m.hp = 0; m.state = 'dead'; m.deadT = 0; } });
      LH.ui.boss(false, 0, '');
      if (L.bossDrop) { S.inv[L.bossDrop] = 1; toast('+ ' + LH.ITEMS[L.bossDrop].name); }
      game.doors.forEach(function (d) { if (d.need === 'boss') { d.state = 'open'; LH.audio.door(); } });
      unlockAch('boss'); LH.cam.shake = 16; hitstop(0.14); slowmo(1.1, 0.22);
      var gotSword = e.type === 'warden' && giveVenomSword();
      LH.ui.say(gotSword ? 'سقط سجّان القبو... وترك مفتاح القبو وسيفاً يقطر سمّاً!' : (L.bossSay || 'سقط الوحش... والصمت يعود.'), 4500);
      LH.audio.pickup();
    }
    game.save();
  }
  function wakeBoss(e) {
    e.awake = true; e.state = 'chase'; e.bs = 'walk'; e.cds = { charge: 2.5, throw: 3, slam: 4, spit: 5, summon: 8, smash: 0 };
    LH.audio.roar(); LH.cam.shake = 10;
    LH.ui.say(e.type === 'warden' ? 'سجّان القبو: ...لن يخرج أحد!' : e.type === 'mutant' ? 'المتحور: ...ااااا!' : 'الحارس: ...غررررر!', 2500);
  }
  function dropNow(e) { if (e.ceil) { e.ceil = false; e.dropT = 0.28; } }

  function meleeHit() {
    var w = curWeapon(), def = WP[w], hit = false, killedAny = false;
    var dmg = def.dmg * (S.st < 5 ? 0.5 : 1);
    game.enemies.forEach(function (e) {
      if (e.dead || e.ceil) return;
      var dx = (e.x - P.x) * P.face;
      if (dx > -10 && dx < def.range + e.def.w / 2 && Math.abs(P.y - e.y) < 60) {
        var unaware = (e.state === 'idle' || e.state === 'alert') && e.awake;
        var d2 = dmg, silent = false;
        if (def.stealth && unaware && !e.def.boss && (e.face === P.face || e.state === 'alert')) {
          d2 = e.def.heavy ? dmg * 4 : 999; silent = true;
          S.stats.stealth++; unlockAch('stealth');
        }
        if (def.poison) e.poison = def.poison.t;
        hurtEnemy(e, d2, { kb: P.face * 14, dir: P.face, melee: true });
        hit = true; if (silent) blood(e.x, e.y - 40, P.face, 8);
      }
    });
    if (hit) { LH.audio.hit(); LH.cam.shake = Math.max(LH.cam.shake, 3); hitstop(0.045); P.hitAnim = 0.12; }
    // المتانة تنقص فقط عند إصابة عدو
    if (hit && def.dur) {
      S.dur[w] = Math.max(0, S.dur[w] - 1);
      if (S.dur[w] === 10) toast('⚠️ ' + def.name + ': بقيت 10 ضربات');
      if (S.dur[w] === 0) { S.wep = 'knife'; toast('💔 ' + def.name + ' تضرّر ويحتاج تصليحاً'); game.save(); }
    }
  }

  function ignitedByShot(x, ytop, range) {
    var best = null;
    game.expl.forEach(function (o) {
      if (o.state !== 'idle') return;
      var dx = (o.x - P.x) * P.face;
      if (dx > 0 && dx < range) { var my = P.y - (P.crouch ? 26 : 54); if (my > G - o.h - 10 && my < G + 4 || P.y < G - 40) { if (!best || dx < (best.x - P.x) * P.face) best = o; } }
    });
    return best;
  }

  function fireGun(w, def) {
    S.loaded[w]--; P.cd = def.cd; P.flash = 0.08; P.recoil = 0.15; P.idleT = 0;
    S.stats.shots++; S.flags.fired = true;
    emitNoise(P.x, def.noise);
    if (w === 'pistol') LH.audio.shot(); else LH.audio.shotgun();
    LH.cam.shake = Math.max(LH.cam.shake, w === 'shotgun' ? 8 : 3);
    var my = P.y - (P.crouch ? 26 : 54), elevated = P.y < G - 40, hits = [];
    game.enemies.forEach(function (e) {
      if (e.dead) return;
      var dx = (e.x - P.x) * P.face;
      if (dx <= -8 || dx > def.range) return;
      if (doorBetween(P.x, e.x)) return;
      var top = e.ceil ? 40 : e.y - e.def.h, bot = e.ceil ? 100 : e.y;
      if (!elevated || e.ceil) { if (my < top - 8 || my > bot + 8) return; }
      hits.push({ e: e, dx: dx });
    });
    hits.sort(function (a, b) { return a.dx - b.dx; });
    var endx = P.x + P.face * Math.min(def.range, 600);
    var dd = doorBetween(P.x, P.x + P.face * def.range);
    if (dd) endx = dd.x;
    var ex = ignitedByShot(0, 0, Math.min(def.range, w === 'shotgun' ? 220 : def.range));
    var limit = hits.length ? hits[0].dx : 1e9;
    if (ex && (ex.x - P.x) * P.face < limit) { endx = ex.x; ignite(ex); sparks(ex.x, G - ex.h / 2, 6); }
    else if (w === 'pistol') {
      if (hits.length) { endx = hits[0].e.x; hurtEnemy(hits[0].e, def.dmg, { kb: P.face * 8, dir: P.face }); hitstop(0.03); }
    } else {
      hits.forEach(function (h) {
        var pel = h.dx < 120 ? def.pellets : (h.dx < 200 ? 4 : 2);
        hurtEnemy(h.e, def.dmg * pel, { kb: P.face * (h.dx < 120 ? 26 : 10), dir: P.face });
      });
      if (hits.length) hitstop(0.06);
      endx = P.x + P.face * def.range;
    }
    game.parts.push({ k: 'tracer', x: P.x + P.face * 26, y: my, x2: endx, life: 0.07, max: 0.07 });
    if (S.loaded[w] === 0 && S.inv[def.ammo] > 0) startReload();
  }

  function tryAttack() {
    if (P.cd > 0 || P.reload > 0 || P.busy > 0 || P.wake > 0) return;
    var w = curWeapon(), def = WP[w];
    P.idleT = 0;
    if (def.thrown) { throwItem(w); return; }
    if (def.melee) {
      if (def.dur && S.dur[w] <= 0) { LH.audio.empty(); P.cd = 0.4; toast('السيف متضرّر — أدوات التصليح في التحديث القادم'); return; }
      P.cd = def.cd; P.swing = def.cd < 0.4 ? 0.22 : 0.3; P.swingDur = P.swing; P.swingHit = false;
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
    if (def.melee || def.thrown || P.reload > 0) return;
    if (S.loaded[w] >= def.mag) return;
    if (S.inv[def.ammo] <= 0) { toast('لا توجد ذخيرة!'); return; }
    P.reload = def.reload; LH.audio.reload();
  }
  game.reload = startReload;
  function finishReload() {
    var w = curWeapon(), def = WP[w];
    if (def.melee || def.thrown) return;
    var take = Math.min(def.mag - S.loaded[w], S.inv[def.ammo]);
    S.loaded[w] += take; S.inv[def.ammo] -= take;
  }

  function throwItem(w) {
    var def = WP[w];
    if (S.inv[def.item] <= 0) return;
    S.inv[def.item]--; P.cd = 0.45; P.throwAnim = 0.3;
    game.proj.push({ kind: w, x: P.x + P.face * 16, y: P.y - (P.crouch ? 30 : 56), vx: P.face * (P.crouch ? 270 : 380), vy: -300, rot: 0 });
    LH.audio.swing();
  }
  function shatter(b) {
    glass(b.x, Math.min(b.y, G)); LH.audio.glass();
    if (b.kind === 'molotov') {
      game.fires.push({ x: b.x, r: 58, t: 5 }); LH.audio.fire();
      game.expl.forEach(function (o) { if (o.state === 'idle' && Math.abs(o.x - b.x) < 80) ignite(o); });
      emitNoise(b.x, 400);
    } else emitNoise(b.x, 540);
    game.enemies.forEach(function (e) {
      if (!e.dead && Math.abs(e.x - b.x) < 62) { e.hp -= 30; e.stun = e.def.heavy || e.def.boss ? 0 : 1.1; e.hit = 0.2; if (e.hp <= 0) killEnemy(e, { dir: 1 }); }
    });
  }

  /* ---------- الانفجارات والنار ---------- */
  function ignite(o) { if (o.state === 'idle') { o.state = 'fuse'; o.fuse = 0.45; LH.audio.fuse(); } }
  function explode(o) {
    var r = o.r || (o.kind === 'tanker' ? 300 : 175), dmgMax = o.kind === 'tanker' ? 260 : 190;
    o.state = 'done'; S.taken[o.id] = true;
    LH.audio.explosion(); LH.cam.shake = 20; hitstop(0.1);
    for (var i = 0; i < 26; i++) game.parts.push({ k: 'fire', x: o.x + LH.rand(-30, 30), y: G - LH.rand(0, o.h || 40), vx: LH.rand(-160, 160), vy: LH.rand(-300, -40), life: LH.rand(0.5, 1.1), max: 1.1, s: LH.rand(5, 12) });
    for (var j = 0; j < 14; j++) game.parts.push({ k: 'smoke', x: o.x + LH.rand(-30, 30), y: G - 30, vx: LH.rand(-60, 60), vy: LH.rand(-120, -40), life: LH.rand(1.2, 2), max: 2, s: LH.rand(10, 22) });
    sparks(o.x, G - 30, 16);
    var kills = 0;
    game.enemies.forEach(function (e) {
      if (e.dead) return;
      var d = Math.abs(e.x - o.x);
      if (d < r) { var dm = dmgMax * (1 - d / r) + 40; if (e.def.boss) dm *= 0.6; e.ceil = false; if (hurtEnemy(e, dm, { dir: e.x > o.x ? 1 : -1, boom: true, kb: (e.x > o.x ? 1 : -1) * 30 })) kills++; }
    });
    if (kills >= 3) unlockAch('boom');
    var pd = Math.abs(P.x - o.x);
    if (pd < r && !game.dead) {
      var dm2 = Math.round(48 * (1 - pd / r) + 6); if (P.y < G - 60) dm2 = Math.round(dm2 * 0.5);
      var was = P.inv; P.inv = 0; hurtPlayer(dm2, P.x > o.x ? 1 : -1); if (was > P.inv) P.inv = was; P.burn = 3;
    }
    game.doors.forEach(function (d) {
      if (d.need === 'explosion' && d.state !== 'open' && Math.abs(d.x - o.x) < r + 80) {
        d.state = 'open'; S.doors[d.id] = 'open';
        for (var k = 0; k < 18; k++) game.parts.push({ k: 'dust', x: d.x + LH.rand(-20, 20), y: G - LH.rand(0, 120), vx: LH.rand(-120, 120), vy: LH.rand(-200, 0), life: 1.2, max: 1.2, s: LH.rand(4, 10) });
        toast('الانفجار فتح الطريق!');
      }
    });
    game.expl.forEach(function (o2) { if (o2.state === 'idle' && Math.abs(o2.x - o.x) < r) { o2.state = 'fuse'; o2.fuse = 0.25 + Math.abs(o2.x - o.x) / 900; } });
    game.fires.push({ x: o.x, r: 70, t: 6 });
    game.save();
  }

  function hurtPlayer(dmg, dir) {
    if (P.inv > 0 || game.dead || P.wake > 0) return;
    S.hp -= dmg; P.inv = 0.6; P.kb = dir * 280; P.hurtFlash = 0.45;
    S.stats.hurt++;
    LH.audio.hurt(); LH.vibrate(dmg >= 25 ? 140 : 70); LH.cam.shake = Math.max(LH.cam.shake, dmg >= 25 ? 12 : 6);
    blood(P.x, P.y - 40, -dir, 6 + (dmg >= 25 ? 6 : 0));
    hitstop(dmg >= 25 ? 0.09 : 0.05);
    if (dmg >= 25) slowmo(0.45, 0.35);
    if (S.hp <= 0) { S.hp = 0; die(); }
  }
  function die() {
    game.dead = true; game.deadT = 0; P.busy = 0;
    LH.audio.hurt(); LH.audio.setTension(0); slowmo(0.9, 0.3);
    LH.meta.deaths = (LH.meta.deaths || 0) + 1; saveMeta();
    markDeath();
  }
  game.respawn = function () { game.start(false, true); };

  /* ---------- الأعداء: الذكاء ---------- */
  function moveEnemy(e, dir, speed, dt) {
    var nx = e.x + dir * speed * dt;
    var r = clampDoors(e.x, nx, e.def.w / 2);
    var lo = e.def.boss ? (L.arena ? L.arena[0] + 60 : 10) : 10, hi = e.def.boss && L.arena ? L.arena[1] : L.width - 10;
    e.x = LH.clamp(r.x, lo, hi);
    return r.hit || e.x === lo || e.x === hi;
  }

  function updateEnemy(e, dt) {
    e.anim += dt; e.hit = Math.max(0, e.hit - dt); e.burn = Math.max(0, e.burn - dt);
    if (e.rage > 0) e.rage -= dt;
    if (e.dead) { e.deadT += dt; return; }
    var def = e.def;
    if (e.poison > 0) {
      var ven = WP.vsword.poison;
      e.poison -= dt; e.hp -= ven.dps * dt * (def.boss ? 0.5 : 1);
      if (Math.random() < dt * 9) game.parts.push({ k: 'poison', x: e.x + LH.rand(-10, 10), y: e.y - LH.rand(10, def.h), vx: LH.rand(-12, 12), vy: LH.rand(-45, -15), life: 0.7, max: 0.7, s: LH.rand(2, 4) });
      if (e.hp <= 0) { killEnemy(e, { dir: 1 }); return; }
    }
    if (!e.awake) {
      var arena = L.arena ? L.arena[0] + 200 : 0;
      if (P.x > arena && Math.abs(P.x - e.x) < 650) wakeBoss(e); else return;
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    e.atkCd = Math.max(0, e.atkCd - dt);
    var dist = Math.abs(P.x - e.x), dirP = P.x > e.x ? 1 : -1;
    var elevated = P.y < G - 50;
    var blocked = !!doorBetween(e.x, P.x);
    var sight = def.sight * (P.crouch ? 0.55 : 1) * (e.face === dirP ? 1 : 0.4);
    var sees = !blocked && dist < sight && !game.dead && !covered(e);
    var speed = def.speed * (e.rage > 0 ? 1.35 : 1);

    e.groan -= dt;
    if (e.groan <= 0) { e.groan = LH.rand(4, 10); if (dist < 520 && e.type !== 'dropper') LH.audio.groan(e.type); }

    if (def.boss) { updateBoss(e, dt, dist, dirP, elevated, sees); return; }
    if (e.type === 'screamer') { updateScreamer(e, dt, dist, dirP, sees); return; }
    if (e.type === 'dropper') { updateDropper(e, dt, dist, dirP, elevated, sees); return; }

    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) {
        if (Math.abs(P.x - e.x) < def.reach + 14 && !elevated && !game.dead && !P.hidden) hurtPlayer(def.dmg, dirP);
        e.atkCd = def.cd;
      }
      return;
    }
    switch (e.state) {
      case 'idle':
        e.wander -= dt;
        if (e.wander <= 0) { e.wdir = LH.pick([-1, 0, 0, 1]); e.wander = LH.rand(1.5, 4); }
        if (e.wdir !== 0 && Math.abs(e.x + e.wdir * 20 - e.home) < 90) { e.face = e.wdir; moveEnemy(e, e.wdir, speed * 0.25, dt); }
        if (sees) { e.state = 'chase'; e.lost = 0; LH.audio.groan(e.type); }
        break;
      case 'alert':
        if (sees) { e.state = 'chase'; e.lost = 0; break; }
        if (Math.abs(e.tx - e.x) > 14) {
          var d = e.tx > e.x ? 1 : -1; e.face = d;
          if (moveEnemy(e, d, speed * 0.8, dt)) e.alertT -= dt * 2;
        } else { e.alertT -= dt; if (e.alertT <= 0) { e.state = 'idle'; e.home = e.x; } }
        break;
      case 'chase':
        e.face = dirP;
        if (!sees && (dist > sight * 1.5 || blocked || covered(e))) {
          e.lost += dt; if (e.lost > 3) { e.state = 'alert'; e.tx = P.x; e.alertT = 3; }
        } else e.lost = 0;
        if (dist > def.reach - 6) { if (moveEnemy(e, dirP, speed, dt)) e.lost += dt * 2; }
        if (dist < def.reach && !elevated && e.atkCd <= 0 && !game.dead && !P.hidden) e.windup = def.wind;
        break;
    }
  }

  /* Screamer: يصرخ فيجمّع كل الأعداء ويجعلهم أسرع */
  function updateScreamer(e, dt, dist, dirP, sees) {
    var def = e.def;
    e.screamCd = Math.max(0, e.screamCd - dt);
    if (e.windup > 0) {
      e.windup -= dt; e.face = dirP;
      if (e.windup <= 0) {
        LH.audio.scream(); LH.cam.shake = Math.max(LH.cam.shake, 6);
        game.rings.push({ x: e.x, y: G - 60, t: 0 });
        emitNoise(e.x, 1300);
        game.enemies.forEach(function (o) {
          if (!o.dead && o.awake && o !== e && Math.abs(o.x - e.x) < 950 && !doorBetween(o.x, e.x) && !o.def.boss) {
            o.state = 'chase'; o.lost = 0; o.rage = 6; o.ceil && dropNow(o);
          }
        });
        LH.ui.say('صرخة! كل من حولك سمعها...', 2500);
        e.screamCd = 5.5;
      }
      return;
    }
    if (e.state === 'idle' || e.state === 'alert') {
      e.wander -= dt; if (e.wander <= 0) { e.wdir = LH.pick([-1, 0, 1]); e.wander = LH.rand(1.5, 3); }
      if (e.wdir) { e.face = e.wdir; moveEnemy(e, e.wdir, speed(e) * 0.3, dt); }
      if (sees) { e.state = 'chase'; e.windup = 0.9; LH.audio.groan('screamer'); }
      return;
    }
    e.face = dirP;
    if (sees && e.screamCd <= 0) { e.windup = 0.9; return; }
    if (dist < 150) moveEnemy(e, -dirP, speed(e), dt);                  // يبتعد
    else if (dist > 330) moveEnemy(e, dirP, speed(e) * 0.7, dt);
    if (dist < def.reach && e.atkCd <= 0 && P.y > G - 50 && !game.dead) { hurtPlayer(def.dmg, dirP); e.atkCd = def.cd; }
    function speed(en) { return en.def.speed * (en.rage > 0 ? 1.35 : 1); }
  }

  /* الزاحف: يتحرك على السقف ثم يسقط عليك */
  function updateDropper(e, dt, dist, dirP, elevated, sees) {
    var def = e.def;
    if (e.ceil) {
      var target = (e.state === 'alert') ? e.tx : P.x;
      var near = dist < 340 && !doorBetween(e.x, P.x);
      if (near || e.state === 'alert') {
        var d = target > e.x ? 1 : -1; e.face = d;
        if (Math.abs(target - e.x) > 30) moveEnemy(e, d, def.speed * 0.7, dt);
        if (near && dist < 55) { dropNow(e); }
        if (Math.random() < dt * 1.5) LH.audio.drip(Math.max(0, 1 - dist / 400));
      }
      return;
    }
    if (e.dropT > 0) {
      e.dropT -= dt;
      if (e.dropT <= 0) { LH.audio.land(); dust(e.x, G, 6); LH.cam.shake = Math.max(LH.cam.shake, 5); if (Math.abs(P.x - e.x) < 46 && !elevated && !game.dead) hurtPlayer(def.dmg, dirP); e.state = 'chase'; e.atkCd = 0.6; }
      return;
    }
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0) { if (Math.abs(P.x - e.x) < def.reach + 12 && !elevated && !game.dead) hurtPlayer(def.dmg, dirP); e.atkCd = def.cd; }
      return;
    }
    e.face = dirP;
    if (dist > def.reach - 6) moveEnemy(e, dirP, def.speed, dt);
    if (dist < def.reach && !elevated && e.atkCd <= 0 && !game.dead) e.windup = def.wind;
  }

  /* الزعماء: الحارس المتحور (tank) والمتحور 7 (mutant) */
  function updateBoss(e, dt, dist, dirP, elevated, sees) {
    var def = e.def, mutant = e.type === 'mutant', warden = e.type === 'warden';
    if (warden && !e.phase3 && e.hp < e.maxhp * 0.25) { e.phase3 = true; e.cds.summon = 0; LH.audio.roar(); LH.cam.shake = 14; LH.ui.say('السجّان فقد عقله تماماً!', 2500); }
    if (!e.phase2 && e.hp < e.maxhp * 0.5) { e.phase2 = true; LH.audio.roar(); LH.cam.shake = 10; LH.ui.say(warden ? 'درع السجّان يتشقق... صار أسرع!' : mutant ? 'المتحور يزداد هياجاً!' : 'الحارس يزداد غضباً!', 2500); }
    var sp = def.speed * (e.phase3 ? 1.45 : e.phase2 ? 1.25 : 1), cdm = e.phase3 ? 0.55 : e.phase2 ? 0.7 : 1;
    ['charge', 'throw', 'slam', 'spit', 'summon', 'smash'].forEach(function (k) { e.cds[k] -= dt; });
    e.t -= dt;
    switch (e.bs) {
      case 'walk':
        e.face = dirP;
        if (dist > def.reach - 14) moveEnemy(e, dirP, sp, dt);
        if (game.dead || elevated && dist < 120) { }
        if (e.atkCd <= 0 && !game.dead) {
          var pick = null;
          if (warden && elevated && e.cds.smash <= 0 && dist < 460) pick = 'smash';
          else if (dist < def.reach + 10 && !elevated) pick = 'swing';
          else if (warden) {
            var ws = [];
            if (e.cds.charge <= 0 && dist > 170 && dist < 600 && !elevated) ws.push('charge');
            if (e.cds.throw <= 0 && dist > 200) ws.push('throw');
            if (e.cds.slam <= 0 && dist < 340 && !elevated) ws.push('slam');
            if (e.cds.spit <= 0 && dist > 130) ws.push('spit');
            if (e.phase2 && e.cds.summon <= 0 && minions() < 2) ws.push('summon');
            if (ws.length) pick = LH.pick(ws);
          } else {
            var opts = [];
            if (e.cds.charge <= 0 && dist > 170 && dist < 560) opts.push('charge');
            if (!mutant && e.cds.throw <= 0 && dist > 240) opts.push('throw');
            if (!mutant && e.cds.slam <= 0 && dist < 320) opts.push('slam');
            if (mutant && e.cds.slam <= 0 && dist > 140 && dist < 520) opts.push('leap');
            if (opts.length) pick = LH.pick(opts);
          }
          if (pick) {
            e.bs = 'wind'; e.atk = pick; e.face = dirP;
            e.t = { swing: 0.72, charge: 0.95, throw: 1.0, slam: 1.05, leap: 0.8, spit: 0.85, summon: 1.1, smash: 0.85 }[pick] * (pick === 'swing' ? 1 : cdm + 0.2);
            e.tgx = P.x;
            if (pick !== 'swing') LH.audio.roar();
          }
        }
        break;
      case 'wind':       // إشارة تحذير: الفرصة لتفادي الضربة
        if (e.atk !== 'charge' && e.atk !== 'leap') e.face = dirP; else e.tgx = e.atk === 'leap' ? P.x : e.tgx;
        if (e.t <= 0) doBossAttack(e, dirP, elevated, cdm);
        break;
      case 'charge':
        var wall = moveEnemy(e, e.cdir, 390, dt);
        if (Math.abs(P.x - e.x) < 48 && P.y > G - 35 && !game.dead) { hurtPlayer(def.dmg + 4, e.cdir); e.bs = 'rec'; e.t = 1.2; e.atkCd = 0.8; e.cds.charge = 4 * cdm; }
        else if (wall) { e.bs = 'stun'; e.t = 2.4; LH.cam.shake = 14; LH.audio.hit(); dust(e.x, G, 10, 3); e.cds.charge = 4 * cdm; hitstop(0.08); LH.ui.say('اصطدم بالجدار! هذه فرصتك!', 1800); }
        else if (e.t <= 0) { e.bs = 'rec'; e.t = 1.2; e.cds.charge = 4 * cdm; }
        break;
      case 'leap':
        e.x += e.vx * dt; e.ly += e.lvy * dt; e.lvy += 1500 * dt;
        e.x = LH.clamp(e.x, L.arena ? L.arena[0] + 60 : 10, L.arena ? L.arena[1] : L.width);
        if (e.ly >= 0) {
          e.ly = 0; e.bs = 'rec'; e.t = 1.0; e.cds.slam = 3.5 * cdm; LH.cam.shake = 14; dust(e.x, G, 12, 3); LH.audio.land();
          if (Math.abs(P.x - e.x) < 80 && P.y > G - 40 && !game.dead) hurtPlayer(def.dmg, dirP);
        }
        break;
      case 'rec':
        if (e.t <= 0) { e.bs = 'walk'; e.atkCd = 0.5; }
        break;
      case 'stun':
        if (e.t <= 0) { e.bs = 'walk'; e.atkCd = 0.6; }
        break;
    }
  }
  function minions() { return game.enemies.filter(function (m) { return m.summoned && !m.dead; }).length; }
  function summonMinions(e) {
    var lo = L.arena[0] + 90, hi = L.arena[1] - 190;
    [-260, 260].forEach(function (off) {
      if (minions() >= 2) return;
      var x = LH.clamp(P.x + off, lo, hi), def = ED.crawler;
      game.enemies.push({ id: 'sum' + (++e.sumN || (e.sumN = 1)), summoned: true, type: 'crawler', def: def, x: x, home: x, y: G, hp: def.hp, maxhp: def.hp,
        state: 'chase', face: P.x > x ? 1 : -1, tx: x, alertT: 0, lost: 0, atkCd: 0.8, windup: 0, hit: 0, stun: 0.6, anim: 0, groan: 2, wander: 2, wdir: 0,
        dead: false, deadT: 0, awake: true, rage: 0, t: 0, bs: 'walk', atk: '', cds: {}, vx: 0, burn: 0, ceil: false, dropT: 0, screamCd: 0, phase2: false });
      dust(x, G, 12, 2);
    });
  }
  function doBossAttack(e, dirP, elevated, cdm) {
    var def = e.def, atk = e.atk;
    if (atk === 'smash') {
      /* ضربة الصندوق: موجة عالية تصيب من يقف فوق المنصات، والنزول عنها ينجيك */
      LH.cam.shake = 18; LH.audio.explosion(); hitstop(0.07); game.rings.push({ x: e.x, y: G - 100, t: 0 });
      if (P.y < G - 40 && Math.abs(P.x - e.x) < 500 && !game.dead) {
        sparks(P.x, P.y, 14); dust(P.x, P.y, 12, 3);
        hurtPlayer(def.dmg - 4, dirP); P.vy = -260; P.ground = false;
      }
      e.bs = 'rec'; e.t = 0.9; e.cds.smash = 2.6 * cdm; e.atkCd = 0.4;
    } else if (atk === 'spit') {
      var sx = e.x + e.face * 34, sy = G - def.h * 0.85, ft = 0.8, py = P.y - 36;
      [-90, 0, 90].forEach(function (off, i) {
        if (!e.phase2 && i !== 1) return;
        game.proj.push({ kind: 'acid', x: sx, y: sy, vx: (e.tgx + off - sx) / ft, vy: (py - sy - 450 * ft * ft) / ft, rot: 0 });
      });
      LH.audio.glass(); e.bs = 'rec'; e.t = 0.8; e.cds.spit = 6 * cdm;
    } else if (atk === 'summon') {
      LH.audio.scream(); LH.cam.shake = 12; game.rings.push({ x: e.x, y: G - 90, t: 0 });
      summonMinions(e); e.bs = 'rec'; e.t = 0.8; e.cds.summon = 14 * cdm;
    } else if (atk === 'swing') {
      if (Math.abs(P.x - e.x) < def.reach + 30 && P.y > G - 36 && !game.dead) hurtPlayer(def.dmg, dirP);
      LH.cam.shake = 5; e.bs = 'rec'; e.t = 0.7; e.atkCd = def.cd * cdm * 0.5;
    } else if (atk === 'charge') {
      e.bs = 'charge'; e.cdir = e.face; e.t = 1.05;
    } else if (atk === 'throw') {
      var tx = e.tgx, fl = 0.95;
      var ry = G - def.h * 0.9, rvy = e.type === 'warden' ? (P.y - 36 - ry - 450 * fl * fl) / fl : -380;
      game.proj.push({ kind: 'rock', x: e.x + e.face * 30, y: ry, vx: (tx - (e.x + e.face * 30)) / fl, vy: rvy, rot: 0, tx: tx });
      LH.audio.swing(); e.bs = 'rec'; e.t = 0.9; e.cds.throw = 4.5 * cdm;
    } else if (atk === 'slam') {
      LH.cam.shake = 16; LH.audio.explosion(); hitstop(0.06); dust(e.x, G, 14, 3);
      game.waves.push({ x: e.x - 20, dir: -1, t: 1.7, hit: false }); game.waves.push({ x: e.x + 20, dir: 1, t: 1.7, hit: false });
      if (Math.abs(P.x - e.x) < 60 && P.y > G - 30) hurtPlayer(def.dmg - 4, dirP);
      e.bs = 'rec'; e.t = 1.0; e.cds.slam = 5 * cdm; e.atkCd = 0.6;
    } else if (atk === 'leap') {
      var T = 0.75; e.bs = 'leap'; e.ly = 0; e.lvy = -1500 * T / 2; e.vx = (LH.clamp(e.tgx, L.arena ? L.arena[0] + 60 : 0, L.arena ? L.arena[1] : L.width) - e.x) / T;
      LH.audio.roar();
    }
  }

  /* ---------- التفاعل ---------- */
  function objY(o) { return o.y || G; }
  function scanTarget() {
    var best = null, bd = 1e9;
    if (P.hidden) return { kind: 'obj', o: P.hideObj };
    game.doors.forEach(function (d) {
      if (d.need === 'explosion' && d.state !== 'open') { var dd0 = Math.abs(P.x - d.x); if (dd0 < 62 && dd0 < bd) { bd = dd0; best = { kind: 'door', d: d }; } return; }
      var dd = Math.abs(P.x - d.x);
      if (dd < 62 && dd < bd) { bd = dd; best = { kind: 'door', d: d }; }
    });
    L.objects.forEach(function (o) {
      var t = o.type;
      if (t === 'pickup' || t === 'explosive' || t === 'hazard' || t === 'gascloud') return;
      if (t === 'crate' && S.searched[o.id]) return;
      if ((t === 'note' || t === 'cabinet' || t === 'memory') && S.taken[o.id]) return;
      if (t === 'npc' && S.flags.laylaDone && !S.flags.helped) return;
      if (t === 'car' && !(o.loot && !S.searched[o.id]) && !o.alarm) return;
      var w = t === 'car' ? o.w / 2 + 20 : 58;
      var dd = Math.abs(P.x - o.x);
      if (dd < w && Math.abs(P.y - objY(o)) < 70 + (t === 'car' ? 70 : 0) && dd < bd) { bd = dd; best = { kind: 'obj', o: o }; }
    });
    return best;
  }
  function promptFor(t) {
    if (!t) return '';
    if (t.kind === 'door') {
      var d = t.d;
      if (d.state === 'open') return 'إغلاق';
      if (d.state === 'closed') return 'فتح';
      if (d.need === 'puzzle') return 'إصلاح لوحة الأسلاك';
      var n = { keycard: 'استخدام البطاقة', cutter: 'قطع السلسلة', valve: 'تركيب المقبض', classkey: 'فتح بالمفتاح', basekey: 'فتح بالمفتاح' }[d.need];
      if (n && S.inv[d.need]) return n;
      return d.need === 'power' ? 'بلا كهرباء' : (d.need === 'explosion' ? 'طريق مسدود' : 'مقفل');
    }
    var o = t.o;
    switch (o.type) {
      case 'crate': return 'تفتيش';
      case 'note': return 'قراءة';
      case 'memory': return o.label || 'تذكّر';
      case 'npc': return 'تحدث';
      case 'trader': return 'تجارة';
      case 'cabinet': return 'فتح الخزانة';
      case 'warp': return o.label || 'ادخل';
      case 'drivecar': return 'ركوب السيارة';
      case 'survivor': return 'تحدّث';
      case 'hide': return P.hidden ? 'الخروج من مكان الاختباء' : 'اختبئ';
      case 'save': return o.kind === 'bed' ? 'نوم وحفظ' : 'حفظ (راديو)';
      case 'car': return (o.loot && !S.searched[o.id]) ? 'تفتيش الصندوق' : (o.alarmT > 0 ? 'الإنذار يعمل' : 'تشغيل الإنذار');
      case 'generator': return S.flags.power ? 'المولد يعمل' : (S.inv.fuel ? 'تشغيل المولد' : 'مولد بلا وقود');
      case 'exit': return S.inv[o.need] || !o.need ? 'خروج' : 'مغلق';
    }
    return 'تفاعل';
  }

  function doInteract(t) {
    if (!t) return;
    if (t.kind === 'door') {
      var d = t.d;
      if (d.state === 'locked') {
        if (d.need === 'puzzle') { LH.ui.showWires(function () { d.state = 'open'; S.doors[d.id] = 'open'; LH.audio.gate(); LH.cam.shake = 6; emitNoise(d.x, 400); toast('انفتحت البوابة!'); game.save(); }); }
        else if (d.need === 'boss') { LH.audio.locked(); toast('الباب أُغلق خلفك... لا مفرّ إلا بهزيمة الوحش'); }
        else if (d.need === 'power') { LH.audio.locked(); toast('لا كهرباء — شغّل المولد'); }
        else if (d.need === 'explosion') { LH.audio.locked(); toast('مسدود بالحطام... يلزمه انفجار'); }
        else if (S.inv[d.need] > 0) {
          S.inv[d.need]--; d.state = 'open'; S.doors[d.id] = 'open';
          LH.audio.door(); emitNoise(d.x, 160); toast('تم فتحه!'); game.save();
        } else { LH.audio.locked(); toast('مقفل — تحتاج: ' + LH.ITEMS[d.need].name); }
      } else if (d.need === 'explosion') { LH.audio.locked(); toast('مسدود بالحطام... يلزمه انفجار'); }
      else if (d.state === 'closed') { d.state = 'open'; S.doors[d.id] = 'open'; LH.audio.door(); emitNoise(d.x, 150); game.save(); }
      else { d.state = 'closed'; S.doors[d.id] = 'closed'; LH.audio.door(); emitNoise(d.x, 80); }
      return;
    }
    var o = t.o;
    switch (o.type) {
      case 'crate': P.busy = 0.9; P.busyObj = null; finishSearch(o); emitNoise(o.x, 90); LH.audio.step(true); break;
      case 'car':
        if (o.loot && !S.searched[o.id]) { P.busy = 0.9; P.busyObj = null; finishSearch(o); emitNoise(o.x, 120); LH.audio.step(true); }
        else if (!o.alarmT) startAlarm(o);
        break;
      case 'note':
        S.taken[o.id] = true; S.notes[o.id] = true; LH.meta.notes[o.note] = true; saveMeta();
        LH.audio.paper();
        if (['n1', 'n2', 'n3', 'n4', 'n5'].every(function (k) { return S.notes[k]; })) unlockAch('all_notes');
        game.save(); LH.ui.showNote(o.note); break;
      case 'memory':
        S.taken[o.id] = true; S.mem[o.mem] = true; LH.meta.mem[o.mem] = true; saveMeta();
        if (['m1', 'm2', 'm3', 'm4'].every(function (k) { return LH.meta.mem[k]; })) unlockAch('memories');
        game.save(); LH.story.memory(o.mem); break;
      case 'save': useSave(o); break;
      case 'survivor': LH.ui.say(o.say || '...', 4200); break;
      case 'drivecar': LH.audio.door(); LH.ui.say('أدرتُ المفتاح... المحرّك يعمل!', 1800); setTimeout(game.startDrive, 700); break;
      case 'hide':
        if (P.hidden) { P.hidden = false; P.hideObj = null; LH.audio.door(); }
        else if (game.enemies.some(function (e) { return !e.dead && e.state === 'chase' && Math.abs(e.x - P.x) < 110 && !e.def.boss; })) { LH.audio.locked(); toast('هم قريبون جداً — لا وقت للاختباء!'); }
        else { P.hidden = true; P.hideObj = o; P.x = o.x; P.vx = 0; P.crouch = false; LH.audio.door(); LH.ui.say('اختبأتَ... انتظر حتى يبتعدوا.', 2200); }
        break;
      case 'warp':
        if (P.warping) break; P.warping = true; LH.audio.door(); emitNoise(o.x, 120);
        LH.ui.fade(function () {
          P.x = o.to; P.vx = 0; LH.cam.x = Math.max(0, Math.min(L.width - LH.W, o.to - LH.W * 0.4));
          game.enemies.forEach(function (e) { if (!e.dead && e.state === 'chase' && Math.abs(e.x - P.x) > 500) { e.state = 'idle'; e.lost = 0; } });
          game.save(); P.warping = false; if (o.msg) LH.ui.say(o.msg, 3200);
        }); break;
      case 'npc':
        if (S.flags.laylaDone) LH.ui.say('ليلى: "اذهب إلى الصيدلية، وانتبه من الزواحف... وأطلق وأنت منحنٍ."', 4500);
        else LH.ui.showDialog();
        break;
      case 'trader': LH.ui.showShop(); break;
      case 'cabinet':
        S.taken[o.id] = true; give(o.give); LH.audio.door(); game.save();
        LH.ui.say('شوتغن! ذخيرته قليلة... كل طلقة لها ثمن (ضجيجها يسمعه الجميع).', 4500); break;
      case 'generator':
        if (S.flags.power) { toast('المولد يعمل بالفعل'); break; }
        if (S.inv.fuel > 0) {
          S.inv.fuel--; S.flags.power = true;
          game.doors.forEach(function (dd) { if (dd.need === 'power') { dd.state = 'open'; S.doors[dd.id] = 'open'; } });
          LH.audio.generator(); LH.cam.shake = 10; emitNoise(o.x, 950);
          LH.ui.say('اشتعل المولد! الأضواء عادت... لكن الضجيج سيجذب الجميع.', 4500);
          game.save();
        } else { LH.audio.locked(); toast('المولد بلا وقود — ابحث عن عبوة وقود في القبو'); }
        break;
      case 'exit':
        if (!o.need || S.inv[o.need] > 0) game.finishLevel(); else { LH.audio.locked(); toast(o.msg || 'البوابة مغلقة — الحارس يحمل المفتاح'); }
        break;
    }
  }
  function startAlarm(o) {
    o.alarmT = 11; o.alarmTick = 0;
    LH.ui.say('إنذار السيارة يصرخ! الأعداء سيتجهون إليها...', 3000);
  }
  var RADIO_LINES = ['[راديو] ...إلى كل من يسمعنا... المدينة سقطت...', '[راديو] ...لا تثقوا بالجنود... كرّر... لا تثقوا...', '[راديو] ...نقطة إخلاء مغلقة... تجنّبوا الطريق الشرقي...', '[راديو] ...هنا الأنفاق... هل يسمعني أحد...؟'];
  function useSave(o) {
    S.ckx = o.x; var first = !S.searched[o.id];
    S.searched[o.id] = true;
    if (first) { S.hp = Math.min(100, S.hp + 35); S.st = 100; }
    LH.audio.saveSfx(); LH.ui.saveFx(o.kind);
    game.save();
    toast(first ? 'تم الحفظ — استعدتَ جزءاً من صحتك' : 'تم الحفظ');
    if (o.kind === 'radio') LH.ui.say(LH.pick(RADIO_LINES), 4500);
    else LH.ui.say('أستريح قليلاً... ثم أكمل. سارة بانتظاري.', 3500);
  }
  function finishSearch(o) { S.searched[o.id] = true; give(o.give || o.loot); game.save(); }

  /* ---------- المتجر ---------- */
  game.buy = function (k) {
    var it = LH.ITEMS[k], price = it.price;
    if (!price || S.inv.scrap < price) { toast('موارد غير كافية'); return false; }
    S.inv.scrap -= price; S.inv[k] += it.pack; LH.audio.pickup(); unlockAch('shopper');
    ['pistol', 'shotgun'].forEach(function (w) { if (S.weapons.indexOf(w) >= 0 && S.loaded[w] === 0 && S.inv[WP[w].ammo] > 0) { var d = WP[w], tk = Math.min(d.mag, S.inv[d.ammo]); S.loaded[w] += tk; S.inv[d.ammo] -= tk; } });
    game.save(); return true;
  };
  game.sell = function (k) {
    var it = LH.ITEMS[k]; if (!it.price || it.nosell || it.key || S.inv[k] < it.pack) { toast('لا يمكن بيعه'); return false; }
    S.inv[k] -= it.pack; S.inv.scrap += Math.max(1, Math.floor(it.price / 2)); LH.audio.pickup(); game.save(); return true;
  };

  /* ---------- نهاية المرحلة ---------- */
  /* ---------- القيادة ---------- */
  game.startDrive = function () {
    S.flags.drive = true; game.save(); LH.ui.driveMode(true);
    LH.drive.begin({
      onWin: function () { S.flags.drive = false; LH.ui.driveMode(false); game.finishLevel(); },
      onFail: function () { LH.ui.driveMode(false); markDeath(); LH.ui.gameOver(); }
    });
  };
  game.finishLevel = function () {
    if (game.leaving || game.won) return;
    game.leaving = true; LH.paused = true; LH.input.clear();
    if (L.id === 'hospital' && !S.flags.fired) unlockAch('ghost');
    var tr = LH.STORY.transitions[L.id];
    game.save();
    LH.story.play(tr, function () {
      if (tr.next) game.enterLevel(tr.next); else game.win();
    });
  };
  game.enterLevel = function (id) {
    S.level = id; bindLv(); LH.setLevel(id);
    S.px = S.ckx = L.spawn; S.hp = Math.min(100, S.hp + 25); S.st = 100;
    game.dead = false; game.leaving = false;
    loadWorld(L.spawn); game.save();
    LH.audio.setAmbience(L.ambience);
    LH.ui.room(L.name); LH.ui.boss(false, 0, ''); LH.ui.updateHud(true);
  };
  game.win = function () {
    if (game.won) return;
    game.won = true;
    LH.meta.notes.n6 = true; LH.meta.wins++; saveMeta(); unlockAch('chapter1');
    LH.audio.win();
    var st = { kills: S.stats.kills, shots: S.stats.shots, time: S.time, helped: !!S.flags.helped, deaths: LH.meta.deaths || 0, stealth: S.stats.stealth };
    game.deleteSave();
    LH.ui.showEnd(st);
  };

  game.objective = function () { return L.objective ? L.objective(S, P, game) : ''; };
  game.mapInfo = function () {
    return {
      w: L.width, rooms: L.rooms, px: P.x, doors: game.doors,
      saves: L.objects.filter(function (o) { return o.type === 'save'; }).map(function (o) { return o.x; }),
      traders: L.objects.filter(function (o) { return o.type === 'trader'; }).map(function (o) { return o.x; }),
      exits: L.objects.filter(function (o) { return o.type === 'exit'; }).map(function (o) { return o.x; }),
      name: L.name
    };
  };

  /* ---------- التحديث الرئيسي ---------- */
  game.update = function (rdt) {
    if (!S || !P) return;
    var I = LH.input;
    if (game.hitstop > 0) { game.hitstop -= rdt; updateCamera(rdt); return; }
    var dt = rdt;
    if (game.slow > 0) { game.slow -= rdt; dt = rdt * game.slowScale; }
    S.time += dt;

    if (I.take('pause')) { LH.ui.pause(); I.clear(); return; }
    if (I.take('inv')) { LH.ui.showInventory(); I.clear(); return; }

    if (P.wake > 0) {
      P.wake -= dt; I.clear();
      if (P.wake <= 0) LH.ui.say('...أين أنا؟', 2500);
    updateCamera(dt); updateParts(dt); return;
    }

    if (!game.dead) updatePlayer(dt, I);
    else { game.deadT += rdt; if (game.deadT > 1.8 && !game.deadShown) { game.deadShown = true; LH.ui.gameOver(); } }

    var chased = false;
    game.enemies.forEach(function (e) {
      updateEnemy(e, dt);
      if (!e.dead && (e.state === 'chase' || e.bs === 'charge' || e.bs === 'wind')) chased = true;
    });
    P.chased = chased;
    LH.audio.setTension(chased ? 1 : 0);

    updateWorldObjects(dt);
    updateProjectiles(dt);
    updateParts(dt);
    updateArenaLock();
    updateCamera(dt);
    if (!game.dead) updateWorldEvents(dt);
    LH.ui.updateHud();
  };

  function updatePlayer(dt, I) {
    P.cd = Math.max(0, P.cd - dt); P.inv = Math.max(0, P.inv - dt);
    P.flash = Math.max(0, P.flash - dt); P.recoil = Math.max(0, P.recoil - dt);
    P.hurtFlash = Math.max(0, P.hurtFlash - dt); P.healCd = Math.max(0, P.healCd - dt);
    P.landT = Math.max(0, P.landT - dt); P.throwAnim = Math.max(0, P.throwAnim - dt); P.hitAnim = Math.max(0, P.hitAnim - dt);
    P.idleT += dt;
    var def = WP[curWeapon()];

    if (P.hidden) {
      P.vx = 0; P.moving = false; P.running = false; I.take('jump'); I.take('attack'); I.take('crouchT'); I.take('switch');
      if (I.take('interact')) doInteract(game.target);
    } else if (P.busy > 0) {
      P.busy -= dt;
      if (P.busy <= 0 && P.busyObj) { finishSearch(P.busyObj); P.busyObj = null; }
      P.crouch = true; P.moving = false; P.running = false;
      P.vx *= Math.max(0, 1 - dt * 14);
      I.take('jump'); I.take('attack'); I.take('interact'); I.take('crouchT');
    } else {
      if (I.take('crouchT')) P.crouchTog = !P.crouchTog;
      P.crouch = (P.crouchTog || !!I.held.crouch) && P.ground;
      var a = I.axis, mag = Math.abs(a), dir = mag > 0.18 ? (a > 0 ? 1 : -1) : 0;
      var want = 0;
      P.running = false;
      if (S.st > 25) P.exhausted = false;
      if (dir) {
        if (P.crouch) want = dir * Math.min(72, 28 + mag * 50);
        else if (mag >= 0.8 && S.st > 0 && !P.exhausted) { want = dir * 255; P.running = true; S.st -= 26 * dt; if (S.st <= 0) { S.st = 0; P.exhausted = true; } }
        else want = dir * Math.min(150, 40 + Math.min(1, (mag - 0.18) / 0.6) * 110);
      }
      if (P.reload > 0) want *= 0.8;
      var air = P.ground ? 1 : 0.45;
      var accel = (dir && (P.vx === 0 || Math.sign(P.vx) === dir)) ? 820 : 1500;
      var dv = want - P.vx, mx = accel * air * dt;
      P.vx += LH.clamp(dv, -mx, mx);
      if (dir && dir !== P.face && P.turnT <= 0 && Math.abs(I.axis) > 0.22) { P.face = dir; P.turnT = 0.36; if (P.ground) P.vx *= 0.35; }
      P.moving = Math.abs(P.vx) > 12;
      var nx = P.x + P.vx * dt + P.kb * dt;
      P.kb *= Math.max(0, 1 - dt * 8); if (Math.abs(P.kb) < 5) P.kb = 0;
      var r = clampDoors(P.x, nx, 12);
      if (r.hit) P.vx = 0;
      P.x = LH.clamp(r.x, 20, L.width - 20);

      if (I.take('jump') && P.ground && S.st >= 10) {
        P.vy = -640; P.ground = false; S.st -= 10; LH.audio.jump(); P.crouchTog = false; dust(P.x, G, 3);
      }
      if (I.take('attack')) tryAttack();
      if (I.take('reload')) startReload();
      if (I.take('interact')) doInteract(game.target);
      if (I.take('switch')) game.nextWeapon();
      if (I.take('flash')) game.cycleFlash();
      if (I.take('heal')) useHeal();
      if (I.take('throw')) { var tw = S.inv.molotov > 0 && S.inv.bottle <= 0 ? 'molotov' : 'bottle'; if (S.inv[WP[tw].item] > 0) throwItem(tw); else toast('لا توجد زجاجات'); }
    }

    /* خطوات: الضجيج والصوت مرتبطان بالمسافة المقطوعة */
    if (P.moving && P.ground) {
      P.phase += Math.abs(P.vx) * dt / 70 * Math.PI * 2;
      P.stepAcc += Math.abs(P.vx) * dt;
      if (P.stepAcc >= 36) {
        P.stepAcc -= 36;
        emitNoise(P.x, P.running ? 330 : (P.crouch ? 55 : 150));
        if (!P.crouch) LH.audio.step(P.running);
        if (P.running) dust(P.x - P.face * 6, G, 1);
      }
    } else P.stepAcc = 0;
    var leanT = LH.clamp(P.vx / 255, -1, 1) * P.face;
    P.lean += (leanT - P.lean) * Math.min(1, dt * 9);
    P.turnT = Math.max(0, P.turnT - dt);
    var fvStep = dt * 5.6; P.faceVis += LH.clamp(P.face - P.faceVis, -fvStep, fvStep);

    var still = !P.moving && !P.busy;
    if (!P.running && P.swing <= 0) S.st = Math.min(100, S.st + (still ? (P.crouch ? 34 : 24) : 15) * dt);

    if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) finishReload(); }
    /* تذخير تلقائي عند الهدوء */
    if (P.idleT > 2.6 && !P.chased && P.reload <= 0 && !def.melee && !def.thrown && S.loaded[curWeapon()] < def.mag && S.inv[def.ammo] > 0) startReload();
    if (P.swing > 0) { P.swing -= dt; if (!P.swingHit && P.swing < P.swingDur * 0.55) { P.swingHit = true; meleeHit(); } }

    /* الفيزياء العمودية والمنصات */
    var wasGround = P.ground, prevY = P.y;
    P.vy += 1900 * dt; P.y += P.vy * dt;
    var floorY = G;
    if (P.vy >= 0) {
      for (var i = 0; i < L.platforms.length; i++) {
        var pl = L.platforms[i];
        if (P.x > pl.x - 6 && P.x < pl.x + pl.w + 6 && prevY <= pl.y + 2 && P.y >= pl.y) floorY = Math.min(floorY, pl.y);
      }
    }
    if (P.y >= floorY) {
      if (!wasGround && P.vy > 300) {
        LH.audio.land(); emitNoise(P.x, 110); dust(P.x, floorY, 4); P.landT = 0.2;
        if (floorY < G) game.cars.forEach(function (c) { if (c.alarm && !c.alarmT && !c.silent && Math.abs(P.x - c.x) < c.w / 2 + 6) startAlarm(c); });
      }
      P.y = floorY; P.vy = 0; P.ground = true;
    } else P.ground = false;

    /* الكشاف والبطارية */
    if (game.flashActive()) {
      S.battery -= (100 / 240) * dt;
      if (S.battery <= 0) {
        if (S.inv.battery > 0) { S.inv.battery--; S.battery = 100; toast('تم تبديل البطارية'); }
        else { S.battery = 0; toast('نفدت بطارية الكشاف!'); }
      }
    }
    /* حرق */
    if (P.burn > 0) { P.burn -= dt; S.hp -= 7 * dt; P.hurtFlash = Math.max(P.hurtFlash, 0.15); if (S.hp <= 0) { S.hp = 0; die(); } }

    if (S.hp < 30) { P.heartT -= dt; if (P.heartT <= 0) { LH.audio.heart(); P.heartT = 0.9; LH.vibrate(30); } }

    game.target = scanTarget();
    LH.ui.setPrompt(promptFor(game.target));

    L.objects.forEach(function (o) {
      if (o.type !== 'pickup' || S.taken[o.id]) return;
      if (Math.abs(P.x - o.x) < 30 && Math.abs(P.y - objY(o)) < 60) {
        S.taken[o.id] = true; give(o.give); game.save();
        if (o.id === 'pistol') LH.ui.say('مسدس... لكن طلقاته تصرخ. استخدمه عند الضرورة.', 4000);
      }
    });
  }

  game.nextWeapon = function () {
    var l = game.weaponList(); if (l.length < 2) { toast('لا تملك سلاحاً آخر'); return; }
    S.wep = l[(l.indexOf(curWeapon()) + 1) % l.length]; P.reload = 0; LH.audio.click(); toast(WP[S.wep].name);
  };
  game.cycleFlash = function () {
    S.flashMode = S.flashMode === 'auto' ? 'on' : (S.flashMode === 'on' ? 'off' : 'auto');
    if (S.battery <= 0 && S.inv.battery > 0) { S.inv.battery--; S.battery = 100; }
    LH.audio.click(); toast('الكشاف: ' + { auto: 'تلقائي', on: 'مشغّل', off: 'مطفأ' }[S.flashMode]);
  };
  function useHeal() {
    if (P.healCd > 0) return;
    if (S.hp >= 100) { toast('صحتك ممتلئة'); return; }
    if (S.inv.bandage > 0) { S.inv.bandage--; S.hp = Math.min(100, S.hp + 25); }
    else if (S.inv.medkit > 0) { S.inv.medkit--; S.hp = Math.min(100, S.hp + 60); }
    else { toast('لا توجد أدوات علاج'); return; }
    P.healCd = 0.8; P.burn = 0; LH.audio.heal(); game.save();
  }
  game.useItem = function (k) {
    if (k === 'bandage' || k === 'medkit') {
      if (S.hp >= 100) { toast('صحتك ممتلئة'); return false; }
      if (S.inv[k] <= 0) return false;
      S.inv[k]--; S.hp = Math.min(100, S.hp + (k === 'bandage' ? 25 : 60)); P.burn = 0; LH.audio.heal(); game.save(); return true;
    }
    if (k === 'syringe') {
      if (S.inv.syringe <= 0) return false;
      S.inv.syringe--; S.hp = 100; S.st = 100; S.battery = 100; P.burn = 0; P.exhausted = false; P.healCd = 1.2;
      LH.audio.heal(); LH.cam.shake = 4; toast('💉 استعدت كل طاقتك!'); game.save(); return true;
    }
    if (k === 'battery') {
      if (S.inv.battery <= 0 || S.battery > 60) { toast(S.inv.battery <= 0 ? 'لا توجد بطارية' : 'الكشاف ما زال مشحوناً'); return false; }
      S.inv.battery--; S.battery = 100; LH.audio.pickup(); return true;
    }
    return false;
  };
  game.laylaChoice = function (c) {
    var lx = 3640;
    L.objects.forEach(function (o) { if (o.type === 'npc') lx = o.x; });
    if (c === 'help') {
      if (S.inv.bandage > 0) S.inv.bandage--; else if (S.inv.medkit > 0) S.inv.medkit--; else return false;
      S.flags.helped = true; S.flags.laylaDone = true; S.inv.keycard = 1;
      LH.audio.heal(); toast('+ بطاقة الصيدلية'); unlockAch('helped');
      LH.ui.say('ليلى: "شكراً لك... خذ البطاقة. أختك؟ رأيت مسعفة تتجه نحو الميناء."', 6000);
      game.save(); return true;
    }
    if (c === 'take') {
      S.flags.helped = false; S.flags.laylaDone = true; S.inv.keycard = 1;
      LH.audio.scream(); emitNoise(lx, 760);
      toast('+ بطاقة الصيدلية');
      LH.ui.say('ليلى: "لماذا؟! لا... آااااه!" — صراخها سيجذب الجميع!', 5000);
      game.save(); return true;
    }
    return false;
  };
  game.equip = function (w) { if (game.weaponList().indexOf(w) >= 0) { S.wep = w; P.reload = 0; LH.audio.click(); } };
  game.craft = function (a, b) {
    for (var i = 0; i < LH.RECIPES.length; i++) {
      var r = LH.RECIPES[i];
      if (((r.a === a && r.b === b) || (r.a === b && r.b === a)) && S.inv[r.a] > 0 && S.inv[r.b] > 0) {
        S.inv[r.a]--; S.inv[r.b]--; S.inv[r.out] += r.n; LH.audio.pickup(); toast('صنعت: ' + r.name); game.save(); return true;
      }
    }
    toast('لا يمكن دمجهما'); return false;
  };

  /* عناصر العالم: السيارات، المتفجرات، النار، الموجات، الأخطار */
  function updateWorldObjects(dt) {
    game.cars.forEach(function (c) {
      if (c.alarmT > 0) {
        c.alarmT -= dt; c.alarmTick -= dt;
        if (c.alarmTick <= 0) { c.alarmTick = 1.1; emitNoise(c.x, 900); LH.audio.alarm(); }
      }
    });
    game.expl.forEach(function (o) { if (o.state === 'fuse') { o.fuse -= dt; if (o.fuse <= 0) explode(o); } });
    for (var i = game.fires.length - 1; i >= 0; i--) {
      var f = game.fires[i]; f.t -= dt;
      if (f.t <= 0) { game.fires.splice(i, 1); continue; }
      if (Math.random() < dt * 14) game.parts.push({ k: 'fire', x: f.x + LH.rand(-f.r, f.r), y: G, vx: LH.rand(-20, 20), vy: LH.rand(-120, -50), life: 0.6, max: 0.6, s: LH.rand(5, 10) });
      game.enemies.forEach(function (e) { if (!e.dead && Math.abs(e.x - f.x) < f.r && !e.ceil) burnEnemy(e, 22 * dt * (e.def.boss ? 0.4 : 1)); });
      if (!game.dead && Math.abs(P.x - f.x) < f.r && P.y > G - 30) P.burn = Math.max(P.burn, 1.2);
      game.expl.forEach(function (o) { if (o.state === 'idle' && Math.abs(o.x - f.x) < f.r + 20) ignite(o); });
    }
    for (var j = game.waves.length - 1; j >= 0; j--) {
      var w = game.waves[j]; w.t -= dt; w.x += w.dir * 340 * dt;
      if (Math.random() < dt * 30) dust(w.x, G, 1);
      if (!w.hit && !game.dead && Math.abs(P.x - w.x) < 24 && P.y > G - 26) { w.hit = true; hurtPlayer(20, w.dir); }
      if (w.t <= 0 || w.x < 0 || w.x > L.width) game.waves.splice(j, 1);
    }
    for (var a = game.pools.length - 1; a >= 0; a--) {
      var pool = game.pools[a]; pool.t -= dt;
      if (pool.t <= 0) { game.pools.splice(a, 1); continue; }
      if (!game.dead && Math.abs(P.x - pool.x) < 34 && Math.abs(P.y - pool.y) < 22) hurtPlayer(7, 0);
    }
    for (var k = game.rings.length - 1; k >= 0; k--) { game.rings[k].t += dt; if (game.rings[k].t > 1.1) game.rings.splice(k, 1); }
    L.objects.forEach(function (o) {
      if (o.type === 'gascloud' && !game.dead && Math.abs(P.x - o.x) < o.w / 2 && !P.hidden) {
        o.cough = (o.cough || 0) - dt;
        if (o.cough <= 0) { o.cough = 0.9; hurtPlayer(4, 0); emitNoise(P.x, 300); LH.audio.groan('walker'); if (!S.said.gasmsg) { S.said.gasmsg = true; LH.ui.say('الغاز سام! اعبر بسرعة... والسعال يجذب الزومبي.', 3200); } }
      }
      if (o.type !== 'hazard' || game.dead) return;
      var per = o.period || 3.6, ph = ((S.time + (o.x % 7)) % per);
      o.on = ph < 1.3; o.warn = ph > per - 0.7;
      if (o.on && Math.abs(P.x - o.x) < 32 && P.y > G - 80) hurtPlayer(9, P.x > o.x ? 1 : -1);
    });
  }

  function updateProjectiles(dt) {
    for (var i = game.proj.length - 1; i >= 0; i--) {
      var b = game.proj[i], ox = b.x;
      b.vy += (b.kind === 'rock' ? 900 : 1000) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += dt * 14;
      if (b.kind === 'rock') {
        if (!game.dead && Math.hypot(P.x - b.x, (P.y - 36) - b.y) < 30) { hurtPlayer(22, b.vx > 0 ? 1 : -1); game.proj.splice(i, 1); dust(b.x, b.y, 6, 2); continue; }
        if (b.y >= G) { dust(b.x, G, 10, 3); LH.cam.shake = Math.max(LH.cam.shake, 8); LH.audio.land(); game.proj.splice(i, 1); }
        continue;
      }
      if (b.kind === 'acid') {
        var touch = !game.dead && Math.hypot(P.x - b.x, (P.y - 36) - b.y) < 30;
        var onPlat = L.platforms.some(function (pl) { return b.vy > 0 && b.x > pl.x && b.x < pl.x + pl.w && b.y >= pl.y && b.y < pl.y + 24; });
        if (touch) hurtPlayer(16, b.vx > 0 ? 1 : -1);
        if (touch || onPlat || b.y >= G) {
          game.pools.push({ x: b.x, y: onPlat ? b.y : G, t: 3.5 });
          sparks(b.x, Math.min(b.y, G), 5); game.proj.splice(i, 1);
        }
        continue;
      }
      var dd = doorBetween(ox, b.x), hitE = null;
      game.enemies.forEach(function (e) { if (!e.dead && !e.ceil && !hitE && Math.abs(e.x - b.x) < e.def.w / 2 + 6 && b.y > e.y - e.def.h && b.y < e.y) hitE = e; });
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
      if (p.k === 'blood' || p.k === 'glass' || p.k === 'spark') p.vy += 900 * dt;
      if (p.k === 'smoke') p.vy -= 20 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > G + 6 && p.vy > 0) {
        if (p.k === 'blood' && game.stains.length < 70 && Math.random() < 0.4) game.stains.push({ x: p.x, w: LH.rand(6, 16) });
        p.life = 0;
      }
    }
  }

  function updateArenaLock() {
    if (!L.arena || game.dead) return;
    var boss = null; game.enemies.forEach(function (e) { if (e.id === 'boss') boss = e; });
    if (!boss || boss.dead) return;
    var lx = L.arena[0] + 40, lock = null;
    game.doors.forEach(function (d) { if (d.id === 'arenaLock') lock = d; });
    if (!lock && P.x > L.arena[0] + 130) {
      game.doors.push({ id: 'arenaLock', x: lx, need: 'boss', kind: 'shutter', state: 'locked' });
      LH.audio.door(); LH.cam.shake = 8; toast('أُغلقت الأبواب خلفك!'); LH.ui.say('الأبواب أُغلقت... لا مفرّ الآن.', 2600);
    }
  }
  function updateCamera(dt) {
    var c = LH.cam, W = LH.W;
    var target = LH.clamp(P.x - W * 0.42 + P.faceVis * 60, 0, Math.max(0, L.width - W));
    c.x += (target - c.x) * Math.min(1, dt * 2.8);
    c.shake = Math.max(0, c.shake - dt * 30);
  }

  function updateWorldEvents() {
    var ri = roomIndex(P.x);
    if (ri !== P.lastRoom) {
      P.lastRoom = ri; LH.ui.room(L.rooms[ri].name);
      LH.audio.setZone(L.rooms[ri].theme);
    }
    L.triggers.forEach(function (t) {
      if (!S.said[t.id] && P.x >= t.x && P.x < t.x + 500) { S.said[t.id] = true; LH.ui.say(t.text, 5200); }
    });
    L.checkpoints.forEach(function (x) {
      if (P.x >= x && S.ckx < x) { S.ckx = x; toast('تم الحفظ تلقائياً'); game.save(); }
    });
    var boss = null;
    game.enemies.forEach(function (e) { if (e.def.boss) boss = e; });
    if (boss && boss.awake && !boss.dead) LH.ui.boss(true, boss.hp / boss.maxhp, boss.def.name);
  }
})();

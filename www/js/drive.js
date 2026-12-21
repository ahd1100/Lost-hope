/* ============================================================
   LAST HOPE — drive.js (v0.3)
   مرحلة القيادة: سيارة جانبية 2D على طريق سريع بثلاثة مسارات،
   زومبي وحطام يجب تفاديه (متانة السيارة)، وزومبي عملاق يطاردك.
   التحكم: عصا يمين/يسار = تسريع/تبطيء، قفز = مسار أعلى،
   انحناء = مسار أسفل، إطلاق = نيترو.
   ============================================================ */
(function () {
  'use strict';
  var D = LH.drive = { active: false };
  var TRACK = 17000, LANE_Y = [398, 436, 474], LANE_S = [0.84, 0.94, 1.04];
  var st = null, cb = null, dark = null, dctx = null, bld = [], rain = [], W = 960, H = 540;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  D.begin = function (callbacks) {
    cb = callbacks || {};
    var sz = LH.render.size(); W = sz.w; H = sz.h;
    if (!dark) { dark = document.createElement('canvas'); dctx = dark.getContext('2d'); }
    dark.width = Math.ceil(W / 2); dark.height = Math.ceil(H / 2);
    if (!bld.length) for (var i = 0; i < 40; i++) bld.push({ w: 60 + Math.random() * 110, h: 70 + Math.random() * 190, l: Math.random() > 0.6, tone: Math.random() });
    if (!rain.length) for (var r = 0; r < 90; r++) rain.push({ x: Math.random() * 1400, y: Math.random() * 540, s: 900 + Math.random() * 500 });
    var obs = [], x = 900;
    while (x < TRACK - 1500) {
      var roll = Math.random(), lanes = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
      var n = roll < 0.55 ? 1 : (roll < 0.9 ? 2 : 0);
      for (var k = 0; k < n; k++) {
        var wreck = Math.random() < 0.18 && n === 1;
        obs.push({ x: x + k * rnd(0, 40), lane: lanes[k], type: wreck ? 'wreck' : 'z', anim: Math.random() * 6, hit: false, fly: 0, flyDir: 0, off: rnd(-12, 12), var: Math.floor(Math.random() * 3) });
      }
      x += rnd(260, 420) - Math.min(90, x / 180);
    }
    /* مطبات على عرض الطريق: أبطئ قبلها. وصناديق إصلاح متفرقة */
    var bumps = [], kits = [];
    for (var bx = 2000; bx < TRACK - 1800; bx += rnd(1500, 2300)) bumps.push({ x: bx, hit: false });
    for (var kx = 3200; kx < TRACK - 1800; kx += 2800) kits.push({ x: kx, lane: Math.floor(rnd(0, 3)), taken: false });
    obs = obs.filter(function (o) { return bumps.every(function (b) { return Math.abs(b.x - o.x) > 190; }) && kits.every(function (k) { return Math.abs(k.x - o.x) > 190; }); });
    st = { pos: 0, v: 230, dur: 100, gap: 560, nitro: 1, nitroT: 0, lane: 1, laneY: LANE_Y[1], obs: obs, bumps: bumps, kits: kits, jolt: 0, t: 0, shake: 0, burstT: 0, warnT: 0, nextBurst: 7, grabCd: 0,
      ending: false, over: 0, msgT: 0, msg: '', fx: [], giantAnim: 0, giantStopped: false, flash: 0, roarDone: false };
    D.active = true;
    LH.audio.setAmbience('streets'); LH.audio.setTension(0.7);
    say('اهرب! الزومبي العملاق خلفك — لا تتوقف حتى المدرسة القديمة', 4200);
  };
  D.stop = function () { D.active = false; st = null; if (LH.audio.engine) LH.audio.engine(false); };
  function say(m, d) { if (st) { st.msg = m; st.msgT = d || 2500; } }
  D.state = function () { return st; };

  function finish(win) {
    var c = cb; cb = null; D.active = false; var ss = st; st = null;
    LH.audio.engine(false); LH.audio.setTension(0);
    if (c) { if (win && c.onWin) c.onWin(); else if (!win && c.onFail) c.onFail(ss); }
  }

  D.update = function (dt) {
    if (!D.active || !st) return;
    var I = LH.input; st.t += dt; st.giantAnim += dt;
    if (st.over > 0) { st.over -= dt; if (st.over <= 0) { finish(st.win); return; } LH.audio.engine(true, st.v); st.v *= 1 - dt * 2; st.pos += st.v * dt; return; }
    /* ---- التحكم ---- */
    var ax = I.axis || 0, target = ax > 0.2 ? 450 : (ax < -0.2 ? 140 : 325);
    if (I.take('attack') && st.nitro >= 1) { st.nitroT = 1.8; st.nitro = 0; LH.audio.gate && LH.audio.heal(); say('نيترو!', 900); }
    if (st.nitroT > 0) { st.nitroT -= dt; target = 640; } else st.nitro = Math.min(1, st.nitro + dt * 0.1);
    st.v += (target - st.v) * Math.min(1, dt * (target > st.v ? 1.5 : 2.6));
    if (I.take('jump') && st.lane > 0) { st.lane--; LH.audio.step(false); }
    if ((I.take('crouchT') || I.take('crouch')) && st.lane < 2) { st.lane++; LH.audio.step(false); }
    st.laneY += (LANE_Y[st.lane] - st.laneY) * Math.min(1, dt * 9);
    st.pos += st.v * dt;
    LH.audio.engine(true, st.v);
    /* ---- الزومبي العملاق ---- */
    st.nextBurst -= dt;
    var vg = 285 + 25 * Math.sin(st.t * 0.6);
    if (!st.ending && st.nextBurst <= 0) { st.warnT = 0.9; st.nextBurst = rnd(7, 11); st.burstPending = true; }
    if (st.warnT > 0) { st.warnT -= dt; if (st.warnT <= 0 && st.burstPending) { st.burstPending = false; st.burstT = 1.7; LH.audio.roar(); st.shake = 8; } }
    if (st.burstT > 0) { st.burstT -= dt; vg = 540; }
    if (st.pos > TRACK - 1500) st.ending = true;
    if (st.ending) { vg = Math.max(0, vg * Math.max(0, (TRACK - 500 - st.pos) / 1000)); if (!st.roarDone && st.pos > TRACK - 900) { st.roarDone = true; LH.audio.roar(); say('الزومبي العملاق توقّف... لقد نجوت منه!', 3000); } }
    st.gap += (st.v - vg) * dt; st.gap = Math.min(st.gap, 820);
    st.grabCd = Math.max(0, st.grabCd - dt);
    if (st.gap <= 70 && st.grabCd <= 0 && !st.ending) {
      st.dur -= 18; st.v *= 0.6; st.gap = 380; st.grabCd = 2.5; st.shake = 16; st.flash = 0.6; LH.audio.crash(); LH.vibrate(160); say('الزومبي أمسك بالسيارة!', 1800);
    }
    /* ---- العوائق ---- */
    for (var i = 0; i < st.obs.length; i++) {
      var o = st.obs[i];
      if (o.hit) { if (o.fly > 0) o.fly -= dt; continue; }
      var dx = o.x - st.pos;
      if (Math.abs(dx) < 62 && o.lane === st.lane && Math.abs(st.laneY - LANE_Y[o.lane]) < 16) {
        o.hit = true; o.fly = 0.9; o.flyDir = 1;
        if (o.type === 'wreck') { st.dur -= 18; st.v *= 0.4; st.shake = 14; LH.audio.crash(); LH.audio.glass(); say('اصطدمت بحطام!', 1200); }
        else { st.dur -= 7; st.v *= 0.76; st.shake = 7; LH.audio.hit(); LH.audio.crash(); for (var b = 0; b < 8; b++) st.fx.push({ x: o.x, y: LANE_Y[o.lane] - 40, vx: rnd(-80, 260), vy: rnd(-260, -40), l: 0.8 }); }
        LH.vibrate(80);
      }
    }
    st.bumps.forEach(function (b) {
      var d = b.x - st.pos;
      if (!b.warned && d < 650 && d > 0) { b.warned = true; say('⚠ مطب! خفّف السرعة', 1300); }
      if (b.hit || d > 40) return;
      b.hit = true;
      if (st.v > 230) { st.dur -= 8; st.v *= 0.6; st.shake = 14; st.jolt = 0.5; LH.audio.crash(); LH.vibrate(90); }
      else { st.shake = 3; st.jolt = 0.25; LH.audio.step(false); }
    });
    st.kits.forEach(function (k) {
      if (!k.taken && Math.abs(k.x - st.pos) < 55 && k.lane === st.lane) { k.taken = true; st.dur = Math.min(100, st.dur + 30); LH.audio.heal(); say('🔧 أصلحت السيارة +30', 1200); }
    });
    st.jolt = Math.max(0, st.jolt - dt);
    for (var f = st.fx.length - 1; f >= 0; f--) { var p = st.fx[f]; p.l -= dt; p.x += (p.vx - st.v) * dt * 0.1; p.y += p.vy * dt; p.vy += 700 * dt; if (p.l <= 0) st.fx.splice(f, 1); }
    st.shake = Math.max(0, st.shake - dt * 24); st.flash = Math.max(0, st.flash - dt * 2);
    st.msgT = Math.max(0, st.msgT - dt);
    if (st.dur <= 0) { st.dur = 0; st.win = false; st.over = 1.3; st.shake = 18; LH.audio.crash(); say('تعطّلت السيارة...', 2000); return; }
    if (st.pos >= TRACK) { st.win = true; st.over = 1.2; }
  };

  /* ================= الرسم ================= */
  function sc(y) { return 0.84 + (y - LANE_Y[0]) / (LANE_Y[2] - LANE_Y[0]) * 0.2; }
  function rtl(c, txt, x, y, font, col, align) { c.font = font; c.fillStyle = col; c.textAlign = align || 'center'; c.direction = 'rtl'; c.fillText(txt, x, y); c.direction = 'ltr'; c.textAlign = 'left'; }

  function drawCar(c, x, y, s, wheel, dur, lightsOn, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    var bounce = Math.sin(t * 22) * (1 + 0) * 0.8;
    c.translate(0, bounce);
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(0, 2, 82, 9, 0, 0, 7); c.fill();
    var body = dur > 40 ? '#6a2224' : '#552022';
    c.fillStyle = body; c.beginPath(); c.moveTo(-82, -18); c.lineTo(-80, -36); c.lineTo(-52, -40); c.lineTo(-38, -62); c.lineTo(22, -64); c.lineTo(50, -40); c.lineTo(78, -34); c.lineTo(84, -18); c.lineTo(84, -8); c.lineTo(-82, -8); c.closePath(); c.fill();
    c.fillStyle = '#10161c'; c.beginPath(); c.moveTo(-34, -42); c.lineTo(-24, -58); c.lineTo(16, -60); c.lineTo(38, -42); c.closePath(); c.fill();
    c.fillStyle = 'rgba(160,190,210,0.18)'; c.beginPath(); c.moveTo(-30, -44); c.lineTo(-22, -56); c.lineTo(-6, -57); c.lineTo(-14, -44); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -42); c.lineTo(2, -58); c.stroke();
    c.fillStyle = '#2a0f10'; c.fillRect(-82, -10, 166, 4);
    c.fillStyle = '#c9c9c9'; c.fillRect(80, -14, 8, 6); c.fillRect(-88, -14, 8, 6);
    c.fillStyle = '#ff2a1a'; c.fillRect(-84, -30, 5, 9);
    c.fillStyle = lightsOn ? '#fff7c8' : '#8a8a70'; c.beginPath(); c.moveTo(76, -34); c.lineTo(86, -30); c.lineTo(86, -22); c.lineTo(74, -24); c.fill();
    if (dur < 70) { c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(30, -30); c.lineTo(42, -22); c.lineTo(36, -14); c.stroke(); }
    if (dur < 40) { c.strokeStyle = 'rgba(0,0,0,0.7)'; c.beginPath(); c.moveTo(-50, -40); c.lineTo(-40, -30); c.lineTo(-48, -22); c.stroke(); c.fillStyle = 'rgba(40,40,40,0.5)'; for (var i = 0; i < 3; i++) { c.beginPath(); c.arc(56 + i * 8, -50 - ((t * 60 + i * 20) % 50), 5 + i * 2, 0, 7); c.fill(); } }
    [-50, 52].forEach(function (wx) {
      c.fillStyle = '#0a0a0b'; c.beginPath(); c.arc(wx, -4, 17, 0, 7); c.fill();
      c.fillStyle = '#6c7076'; c.beginPath(); c.arc(wx, -4, 8, 0, 7); c.fill();
      c.strokeStyle = '#2a2d31'; c.lineWidth = 2; for (var s2 = 0; s2 < 4; s2++) { var a = wheel + s2 * Math.PI / 2; c.beginPath(); c.moveTo(wx, -4); c.lineTo(wx + Math.cos(a) * 8, -4 + Math.sin(a) * 8); c.stroke(); }
    });
    c.restore();
  }
  function drawWreck(c, x, y, s, v) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(0, 2, 76, 8, 0, 0, 7); c.fill();
    var cols = ['#2f3a40', '#3a3326', '#2a2a30']; c.fillStyle = cols[v % 3];
    c.beginPath(); c.moveTo(-76, -10); c.lineTo(-74, -32); c.lineTo(-40, -38); c.lineTo(-28, -58); c.lineTo(20, -56); c.lineTo(46, -36); c.lineTo(74, -30); c.lineTo(78, -10); c.closePath(); c.fill();
    c.fillStyle = '#07090b'; c.beginPath(); c.moveTo(-24, -40); c.lineTo(-16, -54); c.lineTo(14, -52); c.lineTo(34, -38); c.closePath(); c.fill();
    c.fillStyle = '#050505'; [-46, 46].forEach(function (wx) { c.beginPath(); c.arc(wx, -4, 15, 0, 7); c.fill(); });
    c.strokeStyle = 'rgba(180,70,40,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-60, -30); c.lineTo(-30, -20); c.stroke();
    c.restore();
  }
  function drawGiant(c, x, y, anim, rage, hot) {
    var E = LH.ENEMIES.brute;
    c.save(); c.translate(x, y); c.scale(2.7, 2.7); c.translate(0, -LH.GROUND);
    LH.chars.zombie(c, { x: 0, def: Object.assign({}, E, { elite: true }), type: 'brute', state: 'chase', wdir: 0, face: 1, anim: anim * (rage ? 1.7 : 1.2), hit: 0, burn: 0, windup: 0, stun: 0 }, 0, anim);
    c.restore();
    var ey = y - 205, pu = 0.7 + 0.3 * Math.sin(anim * 9);
    [-6, 12].forEach(function (dx) {
      var g = c.createRadialGradient(x + 40 + dx, ey, 0, x + 40 + dx, ey, 22); g.addColorStop(0, 'rgba(255,40,20,' + pu + ')'); g.addColorStop(1, 'rgba(255,0,0,0)');
      c.fillStyle = g; c.fillRect(x + 18 + dx, ey - 22, 44, 44);
    });
  }

  D.render = function () {
    if (!D.active && !st) return;
    var s = st; if (!s) return;
    var c = LH.render.ctx(), t = s.t, carX = W * 0.3;
    c.setTransform(LH.render.qs, 0, 0, LH.render.qs, 0, 0);
    /* السماء */
    var sky = c.createLinearGradient(0, 0, 0, 380); sky.addColorStop(0, '#04060c'); sky.addColorStop(0.7, '#141a26'); sky.addColorStop(1, '#2a2430');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.save();
    if (s.shake > 0.3) c.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
    /* مباني بعيدة */
    for (var layer = 0; layer < 2; layer++) {
      var par = layer ? 0.32 : 0.12, bx = -((s.pos * par) % 2400), col = layer ? '#0b0f15' : '#0f141c', base = layer ? 372 : 352;
      c.fillStyle = col;
      for (var i = 0; i < 40; i++) {
        var b = bld[(i + layer * 7) % bld.length], px = bx + i * 160 - 40; if (px > W + 100) break; if (px < -200) continue;
        c.fillRect(px, base - b.h * (layer ? 0.8 : 1), b.w, b.h * (layer ? 0.8 : 1) + 40);
        if (b.l && layer) { c.fillStyle = 'rgba(255,190,90,0.5)'; c.fillRect(px + 14, base - b.h * 0.6, 5, 7); c.fillStyle = col; }
      }
    }
    /* الرصيف والطريق */
    var rg = c.createLinearGradient(0, 360, 0, 520); rg.addColorStop(0, '#181a1e'); rg.addColorStop(1, '#0c0d10');
    c.fillStyle = '#222428'; c.fillRect(0, 346, W, 20); c.fillStyle = rg; c.fillRect(0, 366, W, H - 366);
    c.fillStyle = '#34373c'; c.fillRect(0, 364, W, 3);
    c.fillStyle = 'rgba(200,190,150,0.5)'; var mo = -(s.pos % 140);
    [417, 455].forEach(function (ly) { for (var m = mo; m < W; m += 140) c.fillRect(m, ly, 70, 3); });
    c.fillStyle = 'rgba(0,0,0,0.25)'; for (var cr = 0; cr < 6; cr++) { var cxx = ((cr * 311 - s.pos) % 1900 + 1900) % 1900 - 200; c.fillRect(cxx, 440 + (cr % 3) * 20, 30, 2); }
    s.bumps.forEach(function (b) {
      var x = carX + (b.x - s.pos); if (x < -80 || x > W + 80) return;
      for (var i = 0; i < 9; i++) { var y = 376 + i * 14; c.fillStyle = i % 2 ? '#1a1a1a' : '#e6b91e'; c.fillRect(x - 14 - i * 1.5, y, 28, 14); }
    });
    /* أعمدة إنارة */
    for (var lp = 0; lp < 6; lp++) {
      var lx = ((lp * 520 - s.pos) % 3120 + 3120) % 3120 - 120; if (lx > W + 50) continue;
      c.fillStyle = '#0a0b0d'; c.fillRect(lx, 230, 6, 120); c.fillRect(lx - 24, 226, 32, 6);
      var on = ((lp * 7) % 5) !== 0;
      if (on) { var lg = c.createRadialGradient(lx - 20, 236, 0, lx - 20, 236, 130); lg.addColorStop(0, 'rgba(255,200,120,0.28)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = lg; c.fillRect(lx - 150, 120, 260, 260); }
    }
    /* عناصر الطريق مرتبة من الخلف للأمام */
    for (var ln = 0; ln < 3; ln++) {
      var gy = LANE_Y[ln], ss = LANE_S[ln];
      for (var k = 0; k < s.obs.length; k++) {
        var o = s.obs[k]; if (o.lane !== ln) continue;
        var sx = carX + (o.x - s.pos), ox = sx;
        if (ox < -150 || ox > W + 150) continue;
        if (o.type === 'wreck') { drawWreck(c, ox, gy, ss, o.var); continue; }
        c.save();
        if (o.hit) {
          var fp = Math.max(0, o.fly) / 0.9; c.translate(ox + (1 - fp) * 220, gy - (1 - fp) * 80 * Math.sin((1 - fp) * Math.PI)); c.rotate((1 - fp) * 5); c.globalAlpha = Math.max(0.2, fp); ox = 0; gy = 0 + gy * 0;
          c.translate(-0, 0);
        }
        var yy = o.hit ? 0 : gy;
        c.translate(o.hit ? 0 : ox, yy); c.scale(ss * 0.9, ss * 0.9); c.translate(0, -LH.GROUND);
        LH.chars.zombie(c, { x: 0, def: LH.ENEMIES.walker, type: 'walker', state: 'idle', wdir: 0, face: -1, anim: s.t * 0.9 + o.anim, hit: o.hit ? 0.2 : 0, burn: 0, windup: 0, stun: 0 }, 0, s.t);
        c.restore();
        gy = LANE_Y[ln];
      }
      if (ln === 1) {
        /* الزومبي العملاق خلف السيارة */
        var gx = carX - 90 - s.gap * 0.62;
        drawGiant(c, gx, 470, s.giantAnim, s.burstT > 0, s.warnT > 0);
      }
    }
    /* السيارة */
    var dist = (s.pos * 0.06);
    var csc = sc(s.laneY);
    drawCar(c, carX, s.laneY + 6 - Math.sin(s.jolt / 0.5 * Math.PI) * 22, csc * 1.0, dist, s.dur, true, t * (0.3 + s.v / 500));
    s.kits.forEach(function (k) {
      var x = carX + (k.x - s.pos); if (k.taken || x < -60 || x > W + 60) return;
      c.fillStyle = '#2f9e55'; c.fillRect(x - 16, LANE_Y[k.lane] - 30, 32, 26); c.fillStyle = '#fff'; c.fillRect(x - 3, LANE_Y[k.lane] - 26, 6, 18); c.fillRect(x - 9, LANE_Y[k.lane] - 20, 18, 6);
    });
    /* جسيمات */
    s.fx.forEach(function (p) { c.fillStyle = 'rgba(150,15,15,' + Math.max(0, p.l) + ')'; c.fillRect(carX + (p.x - s.pos), p.y, 4, 4); });
    c.restore();
    /* ---- الظلام + الأضواء الأمامية ---- */
    dctx.setTransform(0.5, 0, 0, 0.5, 0, 0); dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H); dctx.fillStyle = 'rgba(0,0,6,0.76)'; dctx.fillRect(0, 0, W, H);
    dctx.globalCompositeOperation = 'destination-out';
    var hy = s.laneY - 26 * csc, cg = dctx.createLinearGradient(carX + 80, 0, carX + 620, 0); cg.addColorStop(0, 'rgba(0,0,0,1)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = cg; dctx.beginPath(); dctx.moveTo(carX + 84 * csc, hy - 4); dctx.lineTo(carX + 640, hy - 120); dctx.lineTo(carX + 640, hy + 150); dctx.lineTo(carX + 84 * csc, hy + 6); dctx.fill();
    var ag = dctx.createRadialGradient(carX, s.laneY - 20, 0, carX, s.laneY - 20, 150); ag.addColorStop(0, 'rgba(0,0,0,0.6)'); ag.addColorStop(1, 'rgba(0,0,0,0)'); dctx.fillStyle = ag; dctx.fillRect(carX - 160, s.laneY - 170, 320, 300);
    var tg = dctx.createRadialGradient(carX - 84, s.laneY - 24, 0, carX - 84, s.laneY - 24, 60); tg.addColorStop(0, 'rgba(0,0,0,0.5)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); dctx.fillStyle = tg; dctx.fillRect(carX - 150, s.laneY - 90, 140, 130);
    dctx.globalCompositeOperation = 'source-over';
    c.drawImage(dark, 0, 0, W, H);
    /* وهج الأضواء */
    c.globalCompositeOperation = 'lighter'; var hg = c.createRadialGradient(carX + 90 * csc, hy, 0, carX + 90 * csc, hy, 70); hg.addColorStop(0, 'rgba(255,240,190,0.4)'); hg.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = hg; c.fillRect(carX, hy - 70, 190, 140);
    var rgl = c.createRadialGradient(carX - 84 * csc, hy + 2, 0, carX - 84 * csc, hy + 2, 36); rgl.addColorStop(0, 'rgba(255,40,30,0.5)'); rgl.addColorStop(1, 'rgba(255,40,30,0)'); c.fillStyle = rgl; c.fillRect(carX - 130, hy - 40, 90, 80);
    c.globalCompositeOperation = 'source-over';
    s.bumps.forEach(function (b) { var x = carX + (b.x - s.pos); if (x > carX + 60 && x < W + 40) rtl(c, '⚠ مطب', x, 372, 'bold 15px Cairo, sans-serif', '#ffd23a'); });
    /* مطر */
    c.strokeStyle = 'rgba(170,185,210,0.2)'; c.lineWidth = 1; c.beginPath();
    rain.forEach(function (r) { r.y += r.s * 0.016; r.x -= 90 * 0.016 + s.v * 0.01; if (r.y > H) { r.y = -10; r.x = Math.random() * (W + 200); } if (r.x < -20) r.x = W + 20; c.moveTo(r.x, r.y); c.lineTo(r.x - 4, r.y + 14); }); c.stroke();
    /* تحذير اندفاع العملاق */
    if (s.warnT > 0 || s.gap < 200) {
      var wa = s.warnT > 0 ? 0.35 : 0.2 * (1 - s.gap / 200); var wg = c.createLinearGradient(0, 0, W * 0.4, 0); wg.addColorStop(0, 'rgba(200,0,0,' + (wa + 0.15 * Math.sin(t * 16)) + ')'); wg.addColorStop(1, 'rgba(200,0,0,0)'); c.fillStyle = wg; c.fillRect(0, 0, W * 0.4, H);
      rtl(c, s.warnT > 0 ? '⚠ سيندفع نحوك!' : '⚠ إنه قريب!', W * 0.16, 110, 'bold 18px Cairo, sans-serif', '#ff6a5a');
    }
    if (s.flash > 0) { c.fillStyle = 'rgba(150,0,0,' + s.flash * 0.5 + ')'; c.fillRect(0, 0, W, H); }
    /* ---- الواجهة ---- */
    var bx0 = 18, by0 = 16;
    rtl(c, 'متانة السيارة', bx0 + 150, by0 + 10, 'bold 13px Cairo, sans-serif', '#d8d2c4', 'right');
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(bx0, by0 + 16, 150, 12); var dp = Math.max(0, s.dur) / 100; c.fillStyle = dp > 0.5 ? '#4aa860' : (dp > 0.25 ? '#d9a62e' : '#d03a2c'); c.fillRect(bx0 + 1, by0 + 17, 148 * dp, 10);
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.strokeRect(bx0, by0 + 16, 150, 12);
    rtl(c, 'نيترو', bx0 + 150, by0 + 46, '12px Cairo, sans-serif', '#bcd8ff', 'right');
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(bx0, by0 + 52, 150, 7); c.fillStyle = s.nitro >= 1 ? '#6ab4ff' : '#3a5a7a'; c.fillRect(bx0 + 1, by0 + 53, 148 * s.nitro, 5);
    /* شريط التقدم */
    var pw = Math.min(360, W * 0.38), px0 = W / 2 - pw / 2, py0 = 22, prog = Math.min(1, s.pos / TRACK);
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(px0, py0, pw, 6); c.fillStyle = '#c9b46a'; c.fillRect(px0, py0, pw * prog, 6);
    c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('🚗', px0 + pw * prog, py0 + 2); c.fillText('🏫', px0 + pw, py0 + 2); c.fillText('🧟', px0 + pw * Math.max(0, prog - s.gap / TRACK * 0.9), py0 + 2); c.textAlign = 'left';
    if (s.msgT > 0 && s.msg) { c.globalAlpha = Math.min(1, s.msgT * 2); c.fillStyle = 'rgba(0,0,0,0.55)'; var tw = 360; c.fillRect(W / 2 - tw / 2, 58, tw, 28); rtl(c, s.msg, W / 2, 78, '15px Cairo, sans-serif', '#eae4d4'); c.globalAlpha = 1; }
    if (s.t < 9) { c.globalAlpha = Math.min(1, (9 - s.t) / 2); rtl(c, 'يمين/يسار: سرّع أو بطّئ  •  قفز: مسار أعلى  •  انحناء: مسار أسفل  •  إطلاق: نيترو', W / 2, H - 22, '13px Cairo, sans-serif', '#c8c2b0'); c.globalAlpha = 1; }
  };
})();

/* ============================================================
   LAST HOPE — render.js  (v0.2)
   الرسم بالكامل برمجياً (Canvas 2D): خلفيات متعددة الطبقات حسب المرحلة،
   إضاءة وكشاف، انفجارات ونار، تحذيرات هجمات الزعيم، مطر وحبيبات فيلم.
   الشخصيات تُرسم من chars.js. لا توجد صور خارجية.
   ============================================================ */
(function () {
  'use strict';
  var L = null, G = LH.GROUND;
  var R = LH.render = {};
  var cv, ctx, dark, dctx, grainPat, city, vig, wallTex, skyMid = {};
  var W = 960, H = 540, t = 0, flashSky = 0, thunderT = 8, boomFlash = 0;
  var rain = [], motes = [], eyes = [], grads = {};
  var FONT = 'Cairo, Tahoma, sans-serif';
  LH.levelHooks.push(function (l) { L = l; grads = {}; skyMid = {}; });

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  R.qs = 1; R.lowfx = false;
  /* جودة الرسم: high / mid / low — تقلّل دقة اللوحة وتطفئ المؤثرات الثقيلة */
  R.setQuality = function (q) {
    R.qs = q === 'low' ? 0.6 : (q === 'mid' ? 0.78 : 1); R.lowfx = q === 'low'; R.quality = q;
    document.body.classList.toggle('lowfx', R.lowfx);
    if (cv) R.resize();
  };
  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    dark = document.createElement('canvas'); dctx = dark.getContext('2d');
    makeGrain(); makeCity(); makeWallTex();
    for (var i = 0; i < 110; i++) rain.push({ x: Math.random() * 1400, y: Math.random() * 540, s: 700 + Math.random() * 500 });
    for (var j = 0; j < 38; j++) motes.push({ x: Math.random() * 1280, y: Math.random() * 540, vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 6, r: 0.6 + Math.random() * 1.2, p: Math.random() * 6 });
    R.resize();
    window.addEventListener('resize', R.resize);
  };

  R.resize = function () {
    if (!cv) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    W = Math.round(LH.clamp(540 * vw / vh, 800, 1280)); H = 540; LH.W = W;
    cv.width = Math.round(W * R.qs); cv.height = Math.round(H * R.qs);
    var sc = Math.min(vw / W, vh / H);
    cv.style.width = Math.floor(W * sc) + 'px'; cv.style.height = Math.floor(H * sc) + 'px';
    dark.width = Math.ceil(W / 2); dark.height = Math.ceil(H / 2);
    vig = document.createElement('canvas'); vig.width = W; vig.height = H;
    var v = vig.getContext('2d'), g = v.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
    v.fillStyle = g; v.fillRect(0, 0, W, H);
    grads = {};
  };

  function makeGrain() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), d = x.createImageData(128, 128);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 9; }
    x.putImageData(d, 0, 0);
    grainPat = ctx.createPattern(c, 'repeat');
    try { var gd = document.getElementById('grain'); if (gd) gd.style.backgroundImage = 'url(' + c.toDataURL('image/png') + ')'; } catch (e) {}
  }

  /* نسيج الجدران: بقع رطوبة وتشققات وحبيبات */
  function makeWallTex() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var x = c.getContext('2d'), r = rng(99);
    for (var i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,' + (0.03 + r() * 0.07) + ')' : 'rgba(255,255,255,' + (0.015 + r() * 0.03) + ')'; x.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
    for (var s = 0; s < 6; s++) {
      var sx = r() * 256, g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(10,12,8,0.22)'); g.addColorStop(1, 'rgba(10,12,8,0)');
      x.fillStyle = g; x.fillRect(sx, 0, 6 + r() * 14, 60 + r() * 150);
    }
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1;
    for (var k = 0; k < 4; k++) { x.beginPath(); var px = r() * 256, py = r() * 120; x.moveTo(px, py); for (var m = 0; m < 6; m++) { px += (r() - 0.5) * 16; py += 8 + r() * 14; x.lineTo(px, py); } x.stroke(); }
    wallTex = ctx.createPattern(c, 'repeat');
  }

  function glow(c, x, y, r, col) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* أفق المدينة المدمرة (يُرسم مرة واحدة) */
  function makeCity() {
    city = document.createElement('canvas'); city.width = 1800; city.height = 300;
    var c = city.getContext('2d'), rnd = rng(7);
    var g = c.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, '#0e1522'); g.addColorStop(0.55, '#2a1f22'); g.addColorStop(1, '#5e2c1d');
    c.fillStyle = g; c.fillRect(0, 0, 1800, 300);
    glow(c, 420, 285, 220, 'rgba(255,110,30,0.35)'); glow(c, 1250, 290, 280, 'rgba(255,90,20,0.30)'); glow(c, 1700, 270, 160, 'rgba(255,130,40,0.2)');
    c.fillStyle = 'rgba(210,215,230,0.55)'; c.beginPath(); c.arc(1450, 60, 18, 0, 7); c.fill();
    glow(c, 1450, 60, 90, 'rgba(160,175,210,0.18)');
    [['#17110f', 90, 230, 70, 150], ['#0c0909', 70, 190, 50, 130]].forEach(function (L2, li) {
      var x = 0; c.fillStyle = L2[0];
      while (x < 1800) {
        var w = L2[3] + rnd() * (L2[3] + 30), h = L2[4] - 50 + rnd() * L2[1];
        var top = 300 - h;
        c.beginPath(); c.moveTo(x, 300); c.lineTo(x, top);
        if (rnd() < 0.5) { c.lineTo(x + w * 0.4, top - rnd() * 14); c.lineTo(x + w * 0.6, top + rnd() * 24); }
        c.lineTo(x + w, top + (rnd() < 0.3 ? rnd() * 40 : 0)); c.lineTo(x + w, 300); c.fill();
        if (li === 0) for (var k = 0; k < 4; k++) if (rnd() < 0.18) { c.fillStyle = 'rgba(255,190,90,0.55)'; c.fillRect(x + 6 + rnd() * (w - 14), top + 12 + rnd() * (h - 30), 4, 5); c.fillStyle = L2[0]; }
        x += w + rnd() * 6;
      }
    });
    for (var i = 0; i < 6; i++) {
      var sx = 150 + i * 290 + rnd() * 80, sg = c.createLinearGradient(0, 300, 0, 0);
      sg.addColorStop(0, 'rgba(30,25,25,0.6)'); sg.addColorStop(1, 'rgba(30,25,25,0)');
      c.fillStyle = sg; c.beginPath(); c.moveTo(sx, 300); c.quadraticCurveTo(sx - 30 + rnd() * 60, 150, sx + rnd() * 90 - 20, 0);
      c.lineTo(sx + 50, 0); c.quadraticCurveTo(sx + 40, 150, sx + 40, 300); c.fill();
    }
  }
  /* طبقة مباني وسطى بتمرير متوازٍ (للشوارع ومحطة الوقود) */
  function midSkyline(key, base, win) {
    if (skyMid[key]) return skyMid[key];
    var c = document.createElement('canvas'); c.width = 1600; c.height = 340;
    var x = c.getContext('2d'), r = rng(key.length * 31 + 5), px = 0;
    while (px < 1600) {
      var w = 90 + r() * 120, h = 140 + r() * 190, top = 340 - h;
      x.fillStyle = base; x.fillRect(px, top, w, h);
      x.fillStyle = 'rgba(255,255,255,0.03)'; x.fillRect(px, top, 4, h);
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(px + w - 6, top, 6, h);
      if (r() < 0.4) { x.fillStyle = base; x.fillRect(px + w * 0.3, top - 16, w * 0.3, 16); }
      if (r() < 0.35) { x.fillStyle = '#05060a'; x.beginPath(); x.moveTo(px + w * 0.5, top); x.lineTo(px + w, top + 28 + r() * 40); x.lineTo(px + w, top); x.fill(); }
      for (var wy = top + 14; wy < 330; wy += 26) for (var wx = px + 10; wx < px + w - 14; wx += 22) {
        var q = r();
        if (q < 0.1) { x.fillStyle = win; x.fillRect(wx, wy, 10, 14); }
        else if (q < 0.5) { x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(wx, wy, 10, 14); }
        else if (q < 0.55) { x.fillStyle = 'rgba(0,0,0,0.9)'; x.fillRect(wx - 2, wy - 2, 14, 18); }
      }
      px += w + 2 + r() * 10;
    }
    return (skyMid[key] = c);
  }

  /* ---------- أدوات رسم ---------- */
  function vgrad(key, y0, y1, stops) {
    key = (L ? L.id : '') + key;
    if (grads[key]) return grads[key];
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return (grads[key] = g);
  }
  function line(x0, y0, x1, y1, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  function rect(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
  function circ(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  function ell(x, y, rx, ry, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
  function glowDot(x, y, col) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, 16), a = 0.25 + 0.15 * Math.sin(t * 4 + x);
    g.addColorStop(0, (col || 'rgba(240,230,160,') + a + ')'); g.addColorStop(1, (col || 'rgba(240,230,160,') + '0)');
    ctx.fillStyle = g; ctx.fillRect(x - 16, y - 16, 32, 32);
  }
  function rtl(txt, x, y, font, col, align) {
    ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.direction = 'rtl';
    ctx.fillText(txt, x, y); ctx.direction = 'ltr'; ctx.textAlign = 'left';
  }
  var OUT = { outdoor: 1, street: 1, gas: 1 };

  var PAL = {
    room: ['#2a3339', '#3e484e', '#1b1e22'], corridor: ['#283135', '#3c464b', '#1a1d21'],
    ward: ['#28323a', '#3c474e', '#1b1e22'], pharmacy: ['#25362f', '#3a5246', '#171c19'],
    basement: ['#171a20', '#2b2f36', '#101114']
  };

  function windowAt(wx, wy, ww, wh, cx) {
    var sx = wx - cx; if (sx > W || sx + ww < 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(sx, wy, ww, wh); ctx.clip();
    var off = ((cx * 0.3 + wx * 0.37) % (1800 - ww) + (1800 - ww)) % (1800 - ww);
    ctx.drawImage(city, off, 20, ww, wh, sx, wy, ww, wh);
    ctx.restore();
    ctx.strokeStyle = '#0a0b0d'; ctx.lineWidth = 6; ctx.strokeRect(sx, wy, ww, wh);
    line(sx + ww / 2, wy, sx + ww / 2, wy + wh, '#0a0b0d', 4); line(sx, wy + wh * 0.5, sx + ww, wy + wh * 0.5, '#0a0b0d', 4);
    line(sx + 6, wy + 6, sx + ww * 0.35, wy + wh * 0.3, 'rgba(255,255,255,0.15)', 1);
    line(sx + ww - 6, wy + wh - 8, sx + ww * 0.62, wy + wh * 0.62, 'rgba(255,255,255,0.12)', 1);
    var g = ctx.createLinearGradient(0, wy + wh, 0, G);
    g.addColorStop(0, 'rgba(150,170,210,0.11)'); g.addColorStop(1, 'rgba(150,170,210,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx + 6, wy + wh); ctx.lineTo(sx + ww - 6, wy + wh); ctx.lineTo(sx + ww + 70, G); ctx.lineTo(sx - 20, G); ctx.fill();
  }

  /* ============ الغرف ============ */
  function drawRoom(r, cx) {
    var x0 = Math.max(r.x0, cx), x1 = Math.min(r.x1, cx + W);
    if (x1 <= x0) return;
    var sx0 = x0 - cx, w = x1 - x0;
    switch (r.theme) {
      case 'outdoor': drawOutdoor(r, cx, sx0, w); return;
      case 'street': drawStreet(r, cx, sx0, w, x0, x1); return;
      case 'gas': drawGas(r, cx, sx0, w, x0, x1); return;
      case 'tunnel': drawTunnel(r, cx, sx0, w, x0, x1); return;
    }
    var pal = PAL[r.theme] || PAL.room;
    ctx.fillStyle = vgrad('w' + r.id, 0, G, [[0, pal[0]], [1, pal[1]]]);
    ctx.fillRect(sx0, 0, w, G);
    /* نسيج الجدار */
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, w, G); ctx.clip(); ctx.translate(-(cx % 256), 0); ctx.fillStyle = wallTex; ctx.fillRect(sx0 + (cx % 256) - 2, 0, w + 4, G); ctx.restore();
    rect(sx0, 0, w, 62, 'rgba(0,0,0,0.55)'); line(sx0, 62, sx0 + w, 62, 'rgba(0,0,0,0.6)', 3);
    /* لوح سفلي */
    rect(sx0, G - 26, w, 26, 'rgba(0,0,0,0.22)'); rect(sx0, G - 27, w, 2, 'rgba(255,255,255,0.05)');
    /* الأرضية */
    rect(sx0, G - 2, w, H - G + 2, pal[2]);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var x = Math.floor(x0 / 90) * 90; x < x1; x += 90) { var s = x - cx; ctx.moveTo(s, G); ctx.lineTo(W / 2 + (s - W / 2) * 1.35, H); }
    ctx.moveTo(sx0, G + 34); ctx.lineTo(sx0 + w, G + 34); ctx.moveTo(sx0, G + 74); ctx.lineTo(sx0 + w, G + 74); ctx.stroke();
    rect(sx0, G - 10, w, 10, 'rgba(255,255,255,0.05)');
    var fg = ctx.createLinearGradient(0, G, 0, H); fg.addColorStop(0, 'rgba(255,255,255,0.05)'); fg.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = fg; ctx.fillRect(sx0, G, w, H - G);

    switch (r.theme) {
      case 'room':
        windowAt(190, 110, 120, 150, cx); windowAt(640, 110, 120, 150, cx);
        monitorDecor(130, cx); curtain(520, cx); sign(880, 140, 'غرفة 12', cx);
        chair(840, cx); pic(470, cx);
        break;
      case 'corridor':
        [1160, 1620, 2080].forEach(function (dx, i) { patientDoor(dx, cx, 101 + i); });
        windowAt(1380, 110, 110, 150, cx); windowAt(1880, 110, 110, 150, cx);
        sign(1290, 110, 'قسم الطوارئ ←', cx, '#2c6a4a');
        bloodStreak(1540, cx); bloodStreak(2310, cx);
        break;
      case 'ward':
        windowAt(2800, 110, 110, 150, cx); windowAt(3340, 110, 110, 150, cx);
        [2560, 2830, 3110, 3390].forEach(function (cxp) { curtain(cxp, cx); });
        sign(2470, 110, 'جناح 3', cx);
        ivStand(2580, cx); ivStand(3120, cx);
        break;
      case 'pharmacy':
        for (var sxp = 3900; sxp < 5200; sxp += 180) shelfWall(sxp, cx);
        sign(4400, 100, 'صيدلية', cx, '#2c6a4a'); crossSign(4300, 120, cx);
        break;
      case 'basement':
        for (var py = 90; py <= 130; py += 40) { rect(sx0, py, w, 10, '#1a1d21'); rect(sx0, py + 10, w, 2, 'rgba(255,255,255,0.05)'); }
        for (var jx = Math.floor(x0 / 160) * 160; jx < x1; jx += 160) rect(jx - cx, 84, 8, 54, '#24282d');
        rect(sx0, G - 130, w, 2, 'rgba(120,60,20,0.18)');
        for (var bx = 5330; bx < 6560; bx += 270) barrel(bx, cx);
        hazardStripe(5216, cx);
        break;
    }
  }

  function sign(x, y, txt, cx, col) {
    var sx = x - cx; if (sx < -200 || sx > W + 50) return;
    rect(sx - 4, y - 18, 130, 26, col || '#222a2e'); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeRect(sx - 4, y - 18, 130, 26);
    rtl(txt, sx + 61, y, 'bold 15px ' + FONT, 'rgba(230,230,220,0.8)');
  }
  function crossSign(x, y, cx) {
    var sx = x - cx; if (sx < -60 || sx > W + 20) return;
    ctx.fillStyle = '#2f8f58'; ctx.fillRect(sx - 4, y - 20, 12, 40); ctx.fillRect(sx - 18, y - 6, 40, 12);
  }
  function pic(x, cx) {
    var sx = x - cx; if (sx < -60 || sx > W + 60) return;
    rect(sx - 20, 150, 40, 50, '#1a1512'); rect(sx - 16, 154, 32, 42, '#3d3a34'); circ(sx - 5, 170, 5, '#6b5d4d'); circ(sx + 6, 172, 4, '#6b5d4d'); rect(sx - 9, 176, 8, 16, '#4b4540'); rect(sx + 3, 177, 7, 15, '#4b4540');
  }
  function monitorDecor(x, cx) {
    var sx = x - cx; if (sx < -80 || sx > W + 20) return;
    rect(sx, G - 110, 46, 36, '#101214'); rect(sx + 4, G - 106, 38, 28, '#0b2a1f');
    ctx.strokeStyle = 'rgba(60,200,120,0.6)'; ctx.beginPath(); ctx.moveTo(sx + 5, G - 92);
    for (var i = 0; i < 6; i++) ctx.lineTo(sx + 5 + i * 6, G - 92 + ((i % 2) ? -8 : 4)); ctx.stroke();
    rect(sx + 20, G - 74, 6, 74, '#25282c');
  }
  function curtain(x, cx) {
    var sx = x - cx; if (sx < -80 || sx > W + 20) return;
    rect(sx - 2, 66, 84, 4, '#2a2e33');
    var g = ctx.createLinearGradient(sx, 0, sx + 80, 0);
    g.addColorStop(0, 'rgba(70,95,95,0.5)'); g.addColorStop(0.5, 'rgba(45,62,62,0.35)'); g.addColorStop(1, 'rgba(70,95,95,0.5)');
    ctx.fillStyle = g; ctx.fillRect(sx, 70, 80, G - 130);
    for (var f = 8; f < 80; f += 14) line(sx + f, 72, sx + f, G - 62, 'rgba(0,0,0,0.18)', 2);
  }
  function chair(x, cx) {
    var sx = x - cx; if (sx < -50 || sx > W + 20) return;
    rect(sx, G - 36, 32, 6, '#2a2d30'); rect(sx, G - 66, 6, 36, '#2a2d30'); rect(sx + 3, G - 30, 4, 30, '#202225'); rect(sx + 26, G - 30, 4, 30, '#202225');
  }
  function ivStand(x, cx) {
    var sx = x - cx; if (sx < -50 || sx > W + 20) return;
    line(sx, G, sx, G - 140, '#3a3f44', 3); line(sx - 14, G - 140, sx + 14, G - 140, '#3a3f44', 3);
    rect(sx - 6, G - 130, 12, 20, 'rgba(180,200,210,0.35)'); line(sx, G - 110, sx + 6, G - 70, 'rgba(180,200,210,0.4)', 1);
  }
  function patientDoor(x, cx, n) {
    var sx = x - cx; if (sx < -120 || sx > W + 20) return;
    rect(sx, G - 160, 84, 160, '#0d0f11'); rect(sx + 6, G - 154, 72, 154, '#242a2c');
    rect(sx + 22, G - 130, 40, 30, '#0b0c0e'); rect(sx + 68, G - 72, 5, 14, '#555b5f');
    ctx.fillStyle = 'rgba(220,220,210,0.6)'; ctx.font = '12px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('' + n, sx + 42, G - 170); ctx.textAlign = 'left';
  }
  function bloodStreak(x, cx) {
    var sx = x - cx; if (sx < -80 || sx > W + 20) return;
    ctx.fillStyle = 'rgba(90,10,10,0.55)'; ctx.fillRect(sx, 120, 5, 160); ctx.fillRect(sx + 9, 140, 3, 110); ctx.fillRect(sx - 12, 150, 4, 80);
    ctx.beginPath(); ctx.ellipse(sx + 2, G - 4, 30, 5, 0, 0, 7); ctx.fill();
  }
  function shelfWall(x, cx) {
    var sx = x - cx; if (sx < -190 || sx > W + 20) return;
    rect(sx, 130, 150, 6, '#2c3631'); rect(sx, 200, 150, 6, '#2c3631'); rect(sx, 270, 150, 6, '#2c3631');
    var rnd = rng(x);
    for (var row = 0; row < 3; row++) for (var i = 0; i < 9; i++) {
      var hh = 14 + rnd() * 20;
      ctx.fillStyle = ['#4a5a52', '#6b5b3b', '#3d4d5d', '#5a3b3b'][Math.floor(rnd() * 4)];
      ctx.fillRect(sx + 6 + i * 16, 130 + row * 70 - hh, 11, hh);
    }
  }
  function barrel(x, cx) {
    var sx = x - cx; if (sx < -60 || sx > W + 20) return;
    rect(sx, G - 44, 32, 44, '#3a2a1c'); rect(sx, G - 36, 32, 3, '#241a11'); rect(sx, G - 14, 32, 3, '#241a11');
    rect(sx + 2, G - 48, 28, 5, '#4a3826');
  }
  function hazardStripe(x, cx) {
    var sx = x - cx; if (sx < -60 || sx > W + 20) return;
    for (var i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#1a1a1a' : '#8a6d1c'; ctx.fillRect(sx - 30, G - 190 + i * 19, 12, 19); }
  }

  /* الساحة الخارجية للمستشفى */
  function drawOutdoor(r, cx, sx0, w) {
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, w, H); ctx.clip();
    ctx.fillStyle = vgrad('sky', 0, G, [[0, '#060910'], [1, '#18202c']]); ctx.fillRect(sx0, 0, w, G);
    var off = ((cx * 0.2) % 1000 + 1000) % 1000;
    ctx.globalAlpha = 0.85; ctx.drawImage(city, off, 10, 800, 290, 0, 70, W, 380); ctx.globalAlpha = 1;
    var hx = 380 - (cx - r.x0) * 0.45;
    ctx.fillStyle = '#0a0c10'; ctx.fillRect(hx - 520, 160, 900, 300);
    for (var i = 0; i < 12; i++) for (var j = 0; j < 3; j++) {
      var lit = ((i * 7 + j * 3) % 11) === 0;
      ctx.fillStyle = lit ? 'rgba(220,170,80,0.35)' : 'rgba(30,38,50,0.8)';
      ctx.fillRect(hx - 500 + i * 70, 190 + j * 80, 38, 44);
    }
    ctx.fillStyle = '#7a1414'; ctx.fillRect(hx - 100, 128, 14, 36); ctx.fillRect(hx - 111, 139, 36, 14);
    rect(sx0, G - 2, w, H - G + 2, '#0f1218');
    ctx.fillStyle = 'rgba(70,90,120,0.12)';
    for (var p = 0; p < 6; p++) { var px = r.x0 + 200 + p * 230 - cx; ctx.beginPath(); ctx.ellipse(px, G + 22 + (p % 3) * 18, 50 + (p % 2) * 20, 5, 0, 0, 7); ctx.fill(); }
    for (var fx = r.x0; fx < r.x1; fx += 26) { var fs = fx - cx; if (fs < -10 || fs > W + 10) continue; line(fs, G - 170, fs, G, '#06070a', 3); }
    line(sx0, G - 170, sx0 + w, G - 170, '#06070a', 4); line(sx0, G - 90, sx0 + w, G - 90, '#06070a', 3);
    [r.x0 + 400, r.x1 - 120].forEach(function (lx) { var ls = lx - cx; rect(ls - 3, G - 250, 6, 250, '#0b0d10'); rect(ls - 26, G - 252, 30, 6, '#0b0d10'); });
    ctx.restore();
    if (flashSky > 0) { ctx.fillStyle = 'rgba(190,205,255,' + (flashSky * 0.35) + ')'; ctx.fillRect(sx0, 0, w, H); }
  }

  /* شوارع المدينة */
  function drawStreet(r, cx, sx0, w, x0, x1) {
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, w, H); ctx.clip();
    ctx.fillStyle = vgrad('ss' + r.id, 0, G, [[0, r.sky0 || '#080b14'], [0.7, r.sky1 || '#2b1e22'], [1, r.sky2 || '#4a2a20']]); ctx.fillRect(sx0, 0, w, G);
    var off = ((cx * 0.12) % 700 + 700) % 700;
    ctx.globalAlpha = 0.55; ctx.drawImage(city, off, 20, 1000, 280, 0, 60, W, 320); ctx.globalAlpha = 1;
    var mid = midSkyline('street', '#0d0f15', 'rgba(255,190,100,0.5)');
    var mo = ((cx * 0.5) % 1600 + 1600) % 1600;
    ctx.drawImage(mid, mo, 0, Math.min(1600 - mo, W), 340, 0, G - 330, Math.min(1600 - mo, W), 340);
    if (1600 - mo < W) ctx.drawImage(mid, 0, 0, W - (1600 - mo), 340, 1600 - mo, G - 330, W - (1600 - mo), 340);
    /* بنايات قريبة تحجب جزءاً */
    var near = midSkyline('street2', '#07080c', 'rgba(255,170,80,0.35)');
    var no = ((cx * 0.85) % 1600 + 1600) % 1600;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(near, no, 120, Math.min(1600 - no, W), 220, 0, G - 190, Math.min(1600 - no, W), 220);
    if (1600 - no < W) ctx.drawImage(near, 0, 120, W - (1600 - no), 220, 1600 - no, G - 190, W - (1600 - no), 220);
    ctx.globalAlpha = 1;
    /* رصيف وإسفلت */
    rect(sx0, G - 14, w, 16, '#23252b'); rect(sx0, G - 15, w, 2, 'rgba(255,255,255,0.08)');
    rect(sx0, G + 2, w, H - G - 2, '#111317');
    var rg = ctx.createLinearGradient(0, G, 0, H); rg.addColorStop(0, 'rgba(255,255,255,0.04)'); rg.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = rg; ctx.fillRect(sx0, G + 2, w, H - G);
    ctx.fillStyle = 'rgba(200,190,120,0.25)';
    for (var d = Math.floor(x0 / 120) * 120; d < x1; d += 120) ctx.fillRect(d - cx, G + 54, 56, 5);
    /* حفر وبقع */
    var rnd = rng(r.x0);
    for (var p = 0; p < 12; p++) { var px = r.x0 + rnd() * (r.x1 - r.x0) - cx; if (px < -80 || px > W + 80) continue; ell(px, G + 30 + rnd() * 70, 30 + rnd() * 50, 4 + rnd() * 3, 'rgba(70,85,110,0.16)'); }
    /* أعمدة إنارة وأكياس قمامة */
    for (var lx = Math.floor(x0 / 480) * 480 + 240; lx < x1 + 480; lx += 480) {
      var ls = lx - cx; if (ls < -60 || ls > W + 60) continue;
      rect(ls - 3, G - 230, 6, 230, '#0b0d10'); rect(ls - 3, G - 232, 40, 5, '#0b0d10'); rect(ls + 28, G - 228, 14, 5, '#d8c27a');
      if (((lx / 480) | 0) % 3 === 1) ctx.rotate(0);
    }
    for (var tx = Math.floor(x0 / 310) * 310 + 130; tx < x1 + 310; tx += 310) { var ts = tx - cx; if (ts > -40 && ts < W + 40) { ell(ts, G - 6, 18, 9, '#15171a'); ell(ts + 16, G - 4, 10, 6, '#1d1f22'); } }
    ctx.restore();
    if (flashSky > 0) { ctx.fillStyle = 'rgba(190,205,255,' + (flashSky * 0.25) + ')'; ctx.fillRect(sx0, 0, w, G); }
  }

  /* محطة الوقود */
  function drawGas(r, cx, sx0, w, x0, x1) {
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, w, H); ctx.clip();
    ctx.fillStyle = vgrad('gs' + r.id, 0, G, [[0, '#0a0c14'], [0.75, '#2a1c1c'], [1, '#4a2a1c']]); ctx.fillRect(sx0, 0, w, G);
    var off = ((cx * 0.1) % 700 + 700) % 700;
    ctx.globalAlpha = 0.5; ctx.drawImage(city, off, 20, 1000, 280, 0, 60, W, 320); ctx.globalAlpha = 1;
    var mid = midSkyline('gas', '#0c0d12', 'rgba(255,180,90,0.4)'), mo = ((cx * 0.4) % 1600 + 1600) % 1600;
    ctx.globalAlpha = 0.8; ctx.drawImage(mid, mo, 60, Math.min(1600 - mo, W), 280, 0, G - 250, Math.min(1600 - mo, W), 280);
    if (1600 - mo < W) ctx.drawImage(mid, 0, 60, W - (1600 - mo), 280, 1600 - mo, G - 250, W - (1600 - mo), 280);
    ctx.globalAlpha = 1;
    /* المتجر */
    if (r.store) {
      var ss = r.store - cx;
      rect(ss - 10, G - 200, 330, 200, '#171a1e'); rect(ss - 10, G - 204, 330, 8, '#0c0d10');
      rect(ss + 20, G - 150, 120, 80, '#07090c'); rect(ss + 24, G - 146, 112, 72, '#10161b');
      line(ss + 80, G - 150, ss + 80, G - 70, '#05060a', 3);
      rect(ss + 190, G - 120, 60, 120, '#0a0b0e'); rect(ss + 196, G - 114, 48, 114, '#1a1d21');
      rect(ss + 24, G - 74, 112, 4, '#2a2d30');
      for (var bi = 0; bi < 6; bi++) rect(ss + 30 + bi * 18, G - 100 + (bi % 3) * 10, 12, 24 - (bi % 2) * 6, ['#5a3b3b', '#3d5a45', '#4a4a30'][bi % 3]);
      line(ss + 24, G - 146, ss + 60, G - 100, 'rgba(255,255,255,0.12)', 1);
      rect(ss + 60, G - 235, 190, 30, '#1a1d1f'); rtl(r.storeName || 'محطة الأمل', ss + 155, G - 213, 'bold 20px ' + FONT, (Math.sin(t * 7) > 0.92 ? 'rgba(255,180,80,0.15)' : 'rgba(255,180,80,0.8)'));
    }
    /* المظلة */
    if (r.canopy) {
      var c0 = r.canopy[0] - cx, c1 = r.canopy[1] - cx;
      rect(c0, 88, c1 - c0, 22, '#23272b'); rect(c0, 110, c1 - c0, 5, '#0b0c0e'); rect(c0, 84, c1 - c0, 4, '#8a1c1c');
      ctx.fillStyle = 'rgba(210,200,160,0.5)'; for (var li = c0 + 40; li < c1; li += 90) ctx.fillRect(li, 113, 34, 3);
      for (var pc = r.canopy[0]; pc <= r.canopy[1]; pc += Math.max(220, (r.canopy[1] - r.canopy[0]) / 3)) { var ps = pc - cx; rect(ps - 8, 115, 16, G - 115, '#1b1e22'); rect(ps - 8, 115, 4, G - 115, 'rgba(255,255,255,0.05)'); }
    }
    /* لافتة الأسعار */
    if (r.pole) { var pl = r.pole - cx; rect(pl - 4, G - 330, 8, 330, '#0c0d10'); rect(pl - 34, G - 370, 68, 70, '#15181b'); rtl('وقود', pl, G - 340, 'bold 16px ' + FONT, 'rgba(255,190,90,0.7)'); rtl('٠٠٠', pl, G - 314, 'bold 22px ' + FONT, 'rgba(255,60,40,0.6)'); }
    rect(sx0, G - 14, w, 16, '#2a2c31'); rect(sx0, G + 2, w, H - G - 2, '#14161a');
    var rg = ctx.createLinearGradient(0, G, 0, H); rg.addColorStop(0, 'rgba(255,255,255,0.05)'); rg.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = rg; ctx.fillRect(sx0, G + 2, w, H - G);
    var rnd = rng(r.x0 + 3);
    for (var p = 0; p < 8; p++) { var px = r.x0 + rnd() * (r.x1 - r.x0) - cx; ell(px, G + 34 + rnd() * 60, 40 + rnd() * 50, 5, rnd() < 0.5 ? 'rgba(90,70,40,0.25)' : 'rgba(60,70,100,0.15)'); }
    ctx.restore();
  }

  /* الأنفاق */
  function drawTunnel(r, cx, sx0, w, x0, x1) {
    var tint = r.tint || '#1a2026', tint2 = r.tint2 || '#0e1216';
    ctx.fillStyle = vgrad('t' + r.id, 0, G, [[0, tint2], [0.5, tint], [1, '#222a30']]); ctx.fillRect(sx0, 0, w, G);
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, w, G); ctx.clip(); ctx.translate(-(cx % 256), 0); ctx.fillStyle = wallTex; ctx.fillRect(sx0 + (cx % 256) - 2, 0, w + 4, G); ctx.restore();
    /* أضلاع القوس */
    for (var rb = Math.floor(x0 / 240) * 240; rb < x1 + 240; rb += 240) {
      var rs = rb - cx; if (rs < -60 || rs > W + 60) continue;
      rect(rs - 10, 0, 20, G, 'rgba(0,0,0,0.38)'); rect(rs - 10, 0, 3, G, 'rgba(255,255,255,0.06)');
      rect(rs - 16, 58, 32, 10, '#0d1013');
    }
    /* سقف */
    rect(sx0, 0, w, 56, 'rgba(0,0,0,0.65)'); rect(sx0, 54, w, 4, '#07090b');
    /* أنابيب */
    for (var py = 84; py <= 124; py += 40) {
      rect(sx0, py, w, 11, '#14191d'); rect(sx0, py + 2, w, 2, 'rgba(255,255,255,0.07)');
      for (var jx = Math.floor(x0 / 170) * 170; jx < x1 + 170; jx += 170) { rect(jx - cx - 2, py - 3, 7, 17, '#0a0d0f'); }
    }
    /* كابلات متدلية */
    var rn = rng(r.x0 + 17);
    for (var k = 0; k < 18; k++) {
      var kx = r.x0 + rn() * (r.x1 - r.x0) - cx; if (kx < -20 || kx > W + 20) { rn(); continue; }
      var kl = 20 + rn() * 40; ctx.strokeStyle = '#070809'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx, 58); ctx.quadraticCurveTo(kx + 6, 58 + kl * 0.7, kx + 2 + Math.sin(t + k) * 1.2, 58 + kl); ctx.stroke();
    }
    /* رطوبة على الجدار */
    rect(sx0, G - 120, w, 2, 'rgba(60,90,100,0.16)');
    /* الأرضية والسكة */
    rect(sx0, G - 2, w, H - G + 2, '#0d1013');
    if (!r.noRails) {
      line(sx0, G + 26, sx0 + w, G + 26, '#3a3f43', 3); line(sx0, G + 56, sx0 + w, G + 56, '#3a3f43', 3);
      ctx.fillStyle = '#14171a'; for (var sl = Math.floor(x0 / 46) * 46; sl < x1; sl += 46) ctx.fillRect(sl - cx, G + 20, 14, 42);
    }
    var tg = ctx.createLinearGradient(0, G, 0, H); tg.addColorStop(0, 'rgba(120,150,170,0.08)'); tg.addColorStop(1, 'rgba(0,0,0,0.4)'); ctx.fillStyle = tg; ctx.fillRect(sx0, G, w, H - G);
    rect(sx0, G - 10, w, 10, 'rgba(255,255,255,0.04)');
    /* برك وتقطير */
    var rq = rng(r.x0 + 5);
    for (var pq = 0; pq < 9; pq++) {
      var px = r.x0 + rq() * (r.x1 - r.x0) - cx, pw = 30 + rq() * 60; if (px < -100 || px > W + 100) continue;
      ell(px, G + 8 + rq() * 18, pw, 4, 'rgba(70,110,130,0.2)');
      var dp = (t * 1.2 + pq * 0.37) % 1.2, dx = px + (pq % 3 - 1) * 14;
      if (dp < 0.8) { rect(dx, 60 + dp * (G + 6 - 60) / 0.8 * 0.99, 1.6, 4, 'rgba(160,200,220,0.5)'); } else { ctx.strokeStyle = 'rgba(160,200,220,' + (0.4 - (dp - 0.8)) + ')'; ctx.beginPath(); ctx.ellipse(dx, G + 7, (dp - 0.8) * 24, (dp - 0.8) * 4, 0, 0, 7); ctx.stroke(); }
    }
    if (r.flood) { ctx.fillStyle = 'rgba(40,70,90,0.45)'; ctx.fillRect(sx0, G - 22, w, 22 + (H - G) * 0.25); for (var wv = 0; wv < w; wv += 14) rect(sx0 + wv, G - 22 + Math.sin(t * 2 + (wv + cx) * 0.05) * 1.5, 8, 1, 'rgba(180,220,240,0.25)'); }
    if (r.label) sign(r.x0 + 90, 120, r.label, cx, '#2a2e2f');
  }

  /* ============ المنصات ============ */
  function drawPlatform(p, cx) {
    var sx = p.x - cx; if (sx > W + 20 || sx + p.w < -20) return;
    var top = p.y, hgt = G - top;
    switch (p.kind) {
      case 'bed':
        rect(sx, top, p.w, 10, '#c9cbc3'); rect(sx, top + 10, p.w, 8, '#4a5258');
        rect(sx + 4, top + 18, 6, hgt - 18, '#25292d'); rect(sx + p.w - 10, top + 18, 6, hgt - 18, '#25292d');
        rect(sx + p.w - 24, top - 7, 22, 8, '#d9dbd3'); rect(sx + 12, top + 1, 38, 9, 'rgba(110,15,15,0.5)');
        break;
      case 'gurney':
        rect(sx, top, p.w, 8, '#aeb2ab'); rect(sx + 3, top + 8, p.w - 6, 4, '#3d4449');
        rect(sx + 14, top + 12, 5, hgt - 12, '#32383c'); rect(sx + p.w - 19, top + 12, 5, hgt - 12, '#32383c');
        circ(sx + 16, G - 5, 5, '#16181a'); circ(sx + p.w - 16, G - 5, 5, '#16181a');
        break;
      case 'shelf':
        rect(sx, top, p.w, 7, '#3b4147'); rect(sx + 3, top + 7, 5, hgt - 7, '#2a2f33'); rect(sx + p.w - 8, top + 7, 5, hgt - 7, '#2a2f33');
        rect(sx + 3, top + hgt / 2, p.w - 6, 5, '#2f343a');
        break;
      case 'counter':
        rect(sx, top, p.w, 9, '#6a6f68'); rect(sx, top + 9, p.w, hgt - 9, '#2d3631');
        rect(sx + 8, top + 18, p.w - 16, hgt - 26, '#232b27');
        break;
      case 'crate':
        rect(sx, top, p.w, hgt, '#3b2f20'); ctx.strokeStyle = '#1f1710'; ctx.lineWidth = 3; ctx.strokeRect(sx + 2, top + 2, p.w - 4, hgt - 4);
        line(sx, top, sx + p.w, G, '#241b12', 3); line(sx + p.w, top, sx, G, '#241b12', 3);
        break;
      case 'vehicle':
        rect(sx, top, p.w, hgt - 14, '#b8bcb6'); rect(sx, top + 26, p.w, 10, '#8a1c1c');
        rect(sx + p.w - 52, top - 22, 52, 24, '#aeb2ac'); rect(sx + p.w - 44, top - 18, 34, 15, '#171c24');
        rect(sx + 10, top + 6, 70, 14, '#171c24');
        circ(sx + 32, G - 12, 14, '#0d0e10'); circ(sx + p.w - 32, G - 12, 14, '#0d0e10');
        rect(sx, top, p.w, hgt - 14, 'rgba(0,0,0,0.35)');
        break;
      case 'car': drawCar(p.car, cx); break;
      case 'dumpster':
        rect(sx, top, p.w, hgt - 6, '#243026'); rect(sx - 3, top - 5, p.w + 6, 7, '#1a221c'); rect(sx + 4, top + 12, p.w - 8, 3, 'rgba(0,0,0,0.35)');
        rect(sx + 6, G - 6, 8, 6, '#0b0c0d'); rect(sx + p.w - 14, G - 6, 8, 6, '#0b0c0d');
        break;
      case 'pipe':
        rect(sx, top, p.w, 14, '#2a2f33'); rect(sx, top + 2, p.w, 3, 'rgba(255,255,255,0.1)'); rect(sx + 10, top + 14, 6, hgt - 14, '#1b1f22'); rect(sx + p.w - 16, top + 14, 6, hgt - 14, '#1b1f22');
        break;
      case 'rubble':
        ctx.fillStyle = '#2a2c2e'; ctx.beginPath(); ctx.moveTo(sx, G); ctx.lineTo(sx + 12, top + 6); ctx.lineTo(sx + p.w - 14, top); ctx.lineTo(sx + p.w, G); ctx.fill();
        rect(sx + 14, top + 10, 20, 8, '#3a3d40'); rect(sx + p.w - 40, top + 4, 22, 9, '#1d1f21');
        break;
    }
  }

  /* السيارات المهجورة */
  var CARCOL = ['#6d1f1f', '#2d3f55', '#4a4d46', '#7a6a2a', '#35503d', '#5a5f66'];
  function drawCar(o, cx) {
    var x = o.x - cx; if (x < -o.w || x > W + o.w) return;
    var w = o.w, h = o.h, kind = o.kind || 'sedan';
    var seed = Math.abs((o.x * 7) | 0), col = o.col || (kind === 'taxi' ? '#c79a1c' : kind === 'van' ? '#6e7378' : CARCOL[seed % CARCOL.length]);
    var al = o.alarmT > 0, shake = al ? Math.sin(t * 90) * 0.8 : 0;
    ctx.save(); ctx.translate(x + shake, G);
    ell(0, 0, w / 2 + 6, 5, 'rgba(0,0,0,0.45)');
    var bodyH = h * (kind === 'van' ? 0.9 : 0.56), tireR = 15, hw = w / 2;
    var out = 'rgba(0,0,0,0.7)';
    /* الجسم السفلي */
    ctx.fillStyle = out; ctx.fillRect(-hw - 1, -bodyH - tireR + 6 - 1, w + 2, bodyH + 2);
    var bg = ctx.createLinearGradient(0, -bodyH - tireR, 0, -tireR + 6); bg.addColorStop(0, col); bg.addColorStop(1, '#000'); ctx.globalAlpha = 1;
    ctx.fillStyle = col; ctx.fillRect(-hw, -bodyH - tireR + 6, w, bodyH);
    ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(-hw, -tireR - 4, w, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(-hw, -bodyH - tireR + 6, w, 3);
    /* المقصورة */
    var cabH = h - bodyH - tireR + 6;
    if (kind === 'van') {
      ctx.fillStyle = '#10151a'; ctx.fillRect(hw - 56, -h + 6, 46, 22); ctx.fillRect(-hw + 14, -h + 6, 30, 22); ctx.fillRect(-hw + 54, -h + 6, 30, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(hw - 54, -h + 8, 10, 18);
    } else {
      ctx.fillStyle = out; ctx.beginPath(); ctx.moveTo(-hw + 34, -bodyH - tireR + 6); ctx.lineTo(-hw + 52, -h - 1); ctx.lineTo(hw - 46, -h - 1); ctx.lineTo(hw - 24, -bodyH - tireR + 6); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-hw + 36, -bodyH - tireR + 6); ctx.lineTo(-hw + 53, -h + 1); ctx.lineTo(hw - 47, -h + 1); ctx.lineTo(hw - 27, -bodyH - tireR + 6); ctx.fill();
      ctx.fillStyle = '#0f141a'; ctx.beginPath(); ctx.moveTo(-hw + 42, -bodyH - tireR + 4); ctx.lineTo(-hw + 56, -h + 5); ctx.lineTo(-4, -h + 5); ctx.lineTo(-4, -bodyH - tireR + 4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -bodyH - tireR + 4); ctx.lineTo(4, -h + 5); ctx.lineTo(hw - 50, -h + 5); ctx.lineTo(hw - 30, -bodyH - tireR + 4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-hw + 48, -h + 8); ctx.lineTo(-hw + 60, -bodyH - tireR + 4); ctx.stroke();
      ctx.strokeStyle = out; ctx.beginPath(); ctx.moveTo(0, -bodyH - tireR + 6); ctx.lineTo(0, -h + 3); ctx.stroke();
    }
    if (kind === 'taxi') { ctx.fillStyle = '#e8d87a'; ctx.fillRect(-12, -h - 9, 24, 9); ctx.fillStyle = '#1a1a10'; ctx.fillRect(-10, -h - 7, 20, 5); }
    /* الأضواء والمصدات */
    ctx.fillStyle = '#c8b46a'; ctx.fillRect(hw - 7, -bodyH - tireR + 14, 7, 8);
    ctx.fillStyle = '#6a1414'; ctx.fillRect(-hw, -bodyH - tireR + 14, 6, 8);
    ctx.fillStyle = '#17191c'; ctx.fillRect(-hw - 3, -tireR - 2, 8, 8); ctx.fillRect(hw - 5, -tireR - 2, 8, 8);
    /* عجلات */
    [-hw + 32, hw - 32].forEach(function (wx) { circ(wx, -tireR + 2, tireR, '#08090a'); circ(wx, -tireR + 2, 7, '#3b3f44'); circ(wx, -tireR + 2, 2.5, '#16181a'); });
    /* صدأ وتلف */
    if (o.rust !== false) { ctx.fillStyle = 'rgba(90,40,12,0.35)'; ctx.fillRect(-hw + 10, -tireR - 10, 24, 6); ctx.fillRect(hw - 50, -bodyH - tireR + 12, 14, 8); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(hw - 30, -bodyH - tireR + 6, 20, 4, 0, 0, 7); ctx.fill(); }
    /* إنذار */
    if (al) {
      var on = Math.floor(t * 6) % 2 === 0;
      ctx.fillStyle = on ? 'rgba(255,170,30,0.95)' : 'rgba(255,170,30,0.2)'; ctx.fillRect(hw - 7, -bodyH - tireR + 12, 8, 6); ctx.fillRect(-hw - 1, -bodyH - tireR + 12, 8, 6);
      if (on) { glow(ctx, hw, -bodyH - tireR + 14, 60, 'rgba(255,160,30,0.35)'); glow(ctx, -hw, -bodyH - tireR + 14, 60, 'rgba(255,160,30,0.35)'); }
    }
    ctx.restore();
  }

  /* ============ الأبواب ============ */
  function drawDoor(d, cx) {
    var sx = d.x - cx; if (sx < -80 || sx > W + 80) return;
    var top = G - 190, open = d.state === 'open', locked = d.state === 'locked';
    if (d.kind === 'chain') {
      rect(sx - 4, top, 8, 190, '#0b0c0e');
      if (!open) {
        rect(sx - 16, top - 4, 32, 8, '#0b0c0e'); for (var gy = top + 6; gy < G; gy += 18) line(sx - 18, gy, sx + 18, gy + 8, '#4a4f52', 2);
        for (var k = 0; k < 6; k++) { ctx.strokeStyle = '#7a7f82'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx - 16 + k * 6.4, G - 96 + (k % 2) * 3, 4, 2.5, 0, 0, 7); ctx.stroke(); }
        rect(sx - 8, G - 94, 16, 20, '#8a6d1c'); rect(sx - 4, G - 102, 8, 10, '#5a4510');
        glowDot(sx, G - 84, 'rgba(255,60,40,');
      } else { line(sx - 16, G - 94, sx - 30, G - 70, '#4a4f52', 3); line(sx + 16, G - 94, sx + 30, G - 80, '#4a4f52', 3); }
      return;
    }
    if (d.kind === 'bars') {
      rect(sx - 8, top - 10, 16, 200, '#0b0c0e');
      if (!open) {
        for (var bx = -34; bx <= 34; bx += 11) rect(sx + bx - 2, top, 4, 190, '#2a2f33');
        rect(sx - 40, top + 40, 80, 5, '#1c2024'); rect(sx - 40, top + 120, 80, 5, '#1c2024');
        rect(sx - 14, G - 120, 28, 22, '#111417'); var bl = Math.sin(t * 5) > 0; circ(sx - 6, G - 109, 3, bl ? '#e0302a' : '#4a1210'); circ(sx + 6, G - 109, 3, '#2a3a2a');
        glowDot(sx, G - 110, 'rgba(255,60,40,');
      } else { for (var bx2 = -34; bx2 <= -12; bx2 += 11) rect(sx + bx2 - 2, top, 4, 190, '#1a1d20'); rect(sx - 34, top, 14, 6, '#1a1d20'); }
      return;
    }
    if (d.kind === 'rubble') {
      if (!open) {
        ctx.fillStyle = '#25272a'; ctx.beginPath(); ctx.moveTo(sx - 60, G); ctx.lineTo(sx - 40, G - 100); ctx.lineTo(sx - 10, G - 160); ctx.lineTo(sx + 30, G - 140); ctx.lineTo(sx + 62, G - 80); ctx.lineTo(sx + 70, G); ctx.fill();
        rect(sx - 30, G - 90, 40, 18, '#3a3d40'); rect(sx + 10, G - 120, 34, 16, '#1c1d1f'); rect(sx - 8, G - 150, 22, 12, '#4a4d50');
        line(sx - 50, G - 30, sx + 50, G - 70, '#15161a', 5); line(sx - 40, G - 70, sx + 10, G - 150, '#2b2d30', 6);
        for (var rr = 0; rr < 4; rr++) rect(sx - 54 + rr * 30, G - 20 - rr * 6, 14, 8, 'rgba(120,125,130,0.35)');
        glowDot(sx, G - 100, 'rgba(255,150,60,');
      } else { ctx.fillStyle = '#25272a'; ctx.beginPath(); ctx.moveTo(sx - 60, G); ctx.lineTo(sx - 30, G - 24); ctx.lineTo(sx + 10, G - 16); ctx.lineTo(sx + 60, G); ctx.fill(); }
      return;
    }
    if (d.kind === 'shutter') {
      rect(sx - 18, top - 8, 36, 8, '#0b0c0e'); rect(sx - 18, top, 5, 190, '#0b0c0e'); rect(sx + 13, top, 5, 190, '#0b0c0e');
      var hgt = open ? 28 : 190; rect(sx - 13, top, 26, hgt, '#363c40');
      for (var sy = top + 4; sy < top + hgt; sy += 8) line(sx - 13, sy, sx + 13, sy, 'rgba(0,0,0,0.4)', 1.4);
      if (!open) { circ(sx, top + 70, 4, locked ? '#c0281f' : '#2f8f58'); }
      return;
    }
    rect(sx - 16, top - 8, 32, 8, '#0b0c0e');
    rect(sx - 16, top, 5, 190, '#0b0c0e'); rect(sx + 11, top, 5, 190, '#0b0c0e');
    if (open) { rect(sx + 11, top + 4, 5, 186, '#1b1f22'); return; }
    rect(sx - 11, top, 22, 190, '#2b3236'); rect(sx - 11, top, 22, 190, 'rgba(0,0,0,0.25)');
    rect(sx - 7, top + 20, 14, 34, '#0a0b0d');
    rect(sx + 3, G - 90, 5, 14, '#70777b');
    var lc = locked ? '#c0281f' : '#2f8f58';
    circ(sx, top + 70, 4, lc);
    ctx.fillStyle = 'rgba(' + (locked ? '200,40,30' : '47,143,88') + ',0.15)';
    ctx.beginPath(); ctx.arc(sx, top + 70, 14 + Math.sin(t * 4) * 2, 0, 7); ctx.fill();
  }

  /* ============ أيقونات العناصر ============ */
  function icon(key, x, y) {
    var c = ctx, bob = Math.sin(t * 3 + x) * 2;
    c.save(); c.translate(x, y - 10 + bob);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, 26);
    g.addColorStop(0, 'rgba(230,220,170,' + (0.22 + 0.1 * Math.sin(t * 4 + x)) + ')'); g.addColorStop(1, 'rgba(230,220,170,0)');
    c.fillStyle = g; c.fillRect(-26, -26, 52, 52);
    switch (key) {
      case 'pipe': line(-18, 5, 18, -6, '#8c9296', 5); line(-18, 5, -10, 3, '#5d6366', 7); break;
      case 'pistol': rect(-10, -4, 20, 6, '#1b1d20'); rect(-4, 1, 6, 9, '#1b1d20'); rect(8, -3, 6, 3, '#34383c'); break;
      case 'shotgun': rect(-20, -3, 40, 4, '#2a2d30'); rect(-20, -1, 14, 7, '#4a3523'); break;
      case 'bandage': rect(-9, -5, 18, 10, '#d8d3c8'); rect(-9, -1, 18, 2, '#a83030'); break;
      case 'medkit': rect(-12, -8, 24, 16, '#d6d6d2'); rect(-2, -6, 4, 12, '#b02424'); rect(-6, -2, 12, 4, '#b02424'); break;
      case 'battery': rect(-5, -8, 10, 16, '#c9a23a'); rect(-2, -11, 4, 3, '#8a6d22'); break;
      case 'bottle': rect(-4, -4, 8, 12, '#3f7a4f'); rect(-2, -10, 4, 7, '#3f7a4f'); break;
      case 'molotov': rect(-4, -4, 8, 12, '#7a4a1f'); rect(-2, -10, 4, 7, '#7a4a1f'); rect(-1, -14, 2, 5, '#d8d3c8'); break;
      case 'pistolAmmo': rect(-8, -3, 4, 8, '#b08a3a'); rect(-2, -3, 4, 8, '#b08a3a'); rect(4, -3, 4, 8, '#b08a3a'); break;
      case 'shells': rect(-8, -3, 6, 9, '#a83026'); rect(0, -3, 6, 9, '#a83026'); break;
      case 'fuel': rect(-9, -9, 18, 18, '#a82a22'); rect(-3, -13, 7, 5, '#702018'); rect(-6, -4, 12, 3, '#601a14'); break;
      case 'scrap': rect(-8, -3, 10, 6, '#6a6f72'); rect(-2, -7, 8, 6, '#8a8f92'); break;
      case 'cutter': line(-10, 8, 8, -8, '#c4392b', 4); line(2, -10, 12, -2, '#9aa0a3', 3); break;
      case 'valve': circ(0, 0, 9, '#8a6d1c'); circ(0, 0, 4, '#1b1d20'); break;
      default: rect(-8, -5, 16, 10, '#cfc7a8');
    }
    c.restore();
  }

  /* ============ الأجسام ============ */
  function drawObject(o, S, P, cx) {
    var sx = o.x - cx, wide = o.type === 'explosive' ? 200 : 90;
    if (sx < -wide || sx > W + wide) return;
    var by = o.y || G;
    switch (o.type) {
      case 'crate':
        if (o.kind === 'locker') {
          rect(sx - 20, by - 86, 40, 86, '#323a3e'); rect(sx - 20, by - 86, 40, 6, '#262c30');
          for (var i = 0; i < 4; i++) rect(sx - 12, by - 74 + i * 5, 24, 2, 'rgba(0,0,0,0.5)');
          if (S.searched[o.id]) rect(sx - 2, by - 86, 22, 86, '#1b2024');
        } else if (o.kind === 'box') {
          rect(sx - 24, by - 38, 48, 38, '#5a4a30'); ctx.strokeStyle = '#2a2014'; ctx.lineWidth = 2; ctx.strokeRect(sx - 23, by - 37, 46, 36); line(sx - 24, by - 38, sx + 24, by, '#2a2014', 2);
          if (S.searched[o.id]) rect(sx - 24, by - 38, 48, 8, '#2a2014');
        } else {
          rect(sx - 28, by - 36, 56, 5, '#2a2f33'); rect(sx - 26, by - 31, 52, 20, '#3d4448'); rect(sx - 24, by - 11, 4, 11, '#20262a'); rect(sx + 20, by - 11, 4, 11, '#20262a');
          if (!S.searched[o.id]) { rect(sx - 14, by - 48, 14, 12, '#7b6a45'); rect(sx + 2, by - 44, 12, 8, '#c8c2b0'); }
        }
        if (!S.searched[o.id]) glowDot(sx, by - 60);
        break;
      case 'note':
        if (!S.taken[o.id]) {
          ctx.save(); ctx.translate(sx, by - 92); ctx.rotate(-0.07);
          rect(-9, -12, 18, 24, '#d9d1ad'); rect(-9, -12, 18, 2, 'rgba(0,0,0,0.12)'); rect(-6, -7, 12, 1.5, '#6b6448'); rect(-6, -3, 12, 1.5, '#6b6448'); rect(-6, 1, 8, 1.5, '#6b6448'); rect(-6, 5, 10, 1.5, '#6b6448');
          circ(0, -12, 1.6, '#7a2a2a');
          ctx.restore(); glowDot(sx, by - 92);
        }
        break;
      case 'memory':
        if (!S.taken[o.id]) {
          var ic = o.icon || 'photo';
          ctx.save(); ctx.translate(sx, by - 96 + Math.sin(t * 2) * 2);
          if (ic === 'toy') { circ(0, -6, 7, '#a56a4a'); circ(-5, -12, 3.2, '#a56a4a'); circ(5, -12, 3.2, '#a56a4a'); rect(-5, 0, 10, 10, '#7a4a3a'); circ(-2, -7, 1, '#111'); circ(2, -7, 1, '#111'); }
          else if (ic === 'bracelet') { ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.stroke(); circ(0, -9, 3, '#e8527a'); }
          else if (ic === 'drawing') { rect(-12, -14, 24, 28, '#e5dcc0'); rect(-8, -8, 7, 7, '#c63'); rect(0, -3, 8, 8, '#36a'); line(-8, 8, 8, 8, '#2a2', 2); }
          else { rect(-13, -15, 26, 30, '#1a1512'); rect(-10, -12, 20, 24, '#3d3a34'); circ(-3, -4, 4, '#6b5d4d'); circ(4, -2, 3.2, '#6b5d4d'); rect(-6, 0, 6, 9, '#4b4540'); rect(2, 1, 5, 8, '#4b4540'); }
          ctx.restore(); glowDot(sx, by - 96, 'rgba(160,200,255,');
        }
        break;
      case 'pickup':
        if (o.corpse && !S.taken[o.id]) LH.chars.corpse(ctx, { type: 'cop', face: 1, def: {} }, sx, 'cop');
        if (!S.taken[o.id]) icon(o.give.weapon || Object.keys(o.give)[0], sx, by);
        break;
      case 'cabinet':
        rect(sx - 24, G - 120, 48, 120, '#2e3a36'); rect(sx - 20, G - 112, 40, 104, S.taken[o.id] ? '#101614' : '#1a2420');
        rect(sx - 2, G - 112, 4, 104, '#0c1010');
        if (!S.taken[o.id]) { rect(sx - 14, G - 70, 28, 4, '#2a2d30'); rect(sx - 14, G - 68, 10, 7, '#4a3523'); glowDot(sx, G - 60); }
        ctx.fillStyle = '#2f8f58'; ctx.fillRect(sx - 3, G - 142, 6, 18); ctx.fillRect(sx - 9, G - 136, 18, 6);
        break;
      case 'npc':
        if (S.flags.laylaDone && !S.flags.helped) break;
        eyesFrom(LH.chars.npc(ctx, sx, 'nurse', t), '#d8e0c8');
        if (!S.flags.laylaDone) glowDot(sx, G - 80);
        break;
      case 'trader':
        rect(sx + 36, G - 38, 64, 38, '#2c2a24'); rect(sx + 32, G - 42, 72, 6, '#46423a'); rect(sx + 44, G - 58, 18, 16, '#4a5a3a'); rect(sx + 70, G - 54, 14, 12, '#6a5a3a');
        line(sx + 100, G - 42, sx + 100, G - 110, '#1b1d20', 3);
        LH.chars.npc(ctx, sx, 'trader', t);
        glowDot(sx, G - 96, 'rgba(120,255,170,');
        break;
      case 'save': drawSave(o, sx, S); break;
      case 'generator':
        var on = S.flags.power, sh = on ? Math.sin(t * 60) * 0.7 : 0;
        rect(sx - 46 + sh, G - 78, 92, 78, '#2d3236'); rect(sx - 46 + sh, G - 78, 92, 8, '#1a1d20');
        rect(sx - 30 + sh, G - 62, 34, 30, '#0d0f11'); rect(sx + 12 + sh, G - 60, 26, 10, '#1a1d20');
        circ(sx + 28, G - 42, 5, on ? '#37c26d' : '#b3251c');
        rect(sx + 30, G - 100, 8, 24, '#1d2023');
        if (on) { ctx.fillStyle = 'rgba(80,80,80,' + (0.12 + 0.06 * Math.sin(t * 3)) + ')'; ctx.beginPath(); ctx.arc(sx + 34 + Math.sin(t) * 8, G - 120 - (t * 20 % 30), 14, 0, 7); ctx.fill(); }
        else glowDot(sx, G - 90);
        break;
      case 'exit': drawExit(o, sx, S); break;
      case 'warp': drawWarp(o, sx); break;
      case 'hide': drawHide(o, sx); break;
      case 'survivor': eyesFrom(LH.chars.npc(ctx, sx, o.kind || 'trader', t), '#d8e0c8'); break;
      case 'gascloud': drawGasCloud(o, sx); break;
      case 'explosive': drawExplosive(o, sx); break;
      case 'hazard': drawVent(o, sx); break;
    }
  }
  function eyesFrom(e, col) { if (e && col) eyes.push({ x: e.x, y: e.y, c: col, small: true }); }

  function drawSave(o, sx, S) {
    var used = S.flags['svd_' + o.id];
    if (o.kind === 'radio') {
      rect(sx - 28, G - 44, 56, 6, '#3a342a'); rect(sx - 24, G - 38, 5, 38, '#2a251d'); rect(sx + 19, G - 38, 5, 38, '#2a251d');
      rect(sx - 16, G - 66, 32, 22, '#2b2d26'); rect(sx - 12, G - 62, 16, 12, '#10140f'); circ(sx + 9, G - 56, 4, '#5c5f52'); circ(sx + 9, G - 56, 1.5, '#111');
      line(sx + 12, G - 66, sx + 22, G - 100, '#6a6d62', 2);
      var a = 0.45 + 0.35 * Math.sin(t * 3); rect(sx - 10, G - 58, 5, 2, 'rgba(120,255,170,' + a + ')');
      glowDot(sx, G - 86, 'rgba(120,255,170,');
    } else {
      rect(sx - 56, G - 44, 112, 9, '#c9cbc3'); rect(sx - 56, G - 35, 112, 8, '#434b51'); rect(sx - 50, G - 27, 6, 27, '#25292d'); rect(sx + 44, G - 27, 6, 27, '#25292d');
      rect(sx - 60, G - 78, 6, 78, '#25292d'); rect(sx - 52, G - 54, 24, 10, '#d9dbd3');
      rect(sx + 50, G - 64, 6, 64, '#25292d'); rect(sx - 60, G - 78, 6, 8, '#2f8f58');
      glowDot(sx, G - 86, 'rgba(120,255,170,');
    }
  }
  /* مدخل ممر: فتحة مقوّسة + لوحة واضحة بسهم واسم الوجهة */
  function drawWarp(o, sx) {
    rect(sx - 46, G - 150, 92, 150, '#0d1013'); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(sx - 34, G); ctx.lineTo(sx - 34, G - 108); ctx.quadraticCurveTo(sx, G - 150, sx + 34, G - 108); ctx.lineTo(sx + 34, G); ctx.fill();
    rect(sx - 42, G - 150, 8, 150, '#1b2024'); rect(sx + 34, G - 150, 8, 150, '#1b2024');
    var pul = 0.7 + 0.3 * Math.sin(t * 3 + o.x);
    var col = o.dir === 'back' ? '120,200,255' : '255,200,70';
    rect(sx - 52, G - 188, 104, 26, '#14181b'); ctx.strokeStyle = 'rgba(' + col + ',' + pul + ')'; ctx.lineWidth = 2; ctx.strokeRect(sx - 51, G - 187, 102, 24);
    ctx.fillStyle = 'rgba(' + col + ',' + pul + ')';
    var ax = o.dir === 'L' ? -38 : (o.dir === 'R' ? 38 : 0);
    if (o.dir === 'L' || o.dir === 'R') { var sg = o.dir === 'L' ? -1 : 1; ctx.beginPath(); ctx.moveTo(sx + ax + sg * 8, G - 175); ctx.lineTo(sx + ax - sg * 4, G - 183); ctx.lineTo(sx + ax - sg * 4, G - 167); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(sx - 38, G - 175); ctx.lineTo(sx - 28, G - 183); ctx.lineTo(sx - 28, G - 167); ctx.fill(); }
    rtl(o.label || '', sx + (o.dir === 'L' ? 8 : (o.dir === 'R' ? -8 : 6)), G - 169, 'bold 11px ' + FONT, 'rgba(' + col + ',' + pul + ')');
    glow(ctx, sx, G - 90, 80, 'rgba(' + col + ',' + (0.05 + 0.03 * pul) + ')');
    glowDot(sx, G - 60, o.dir === 'back' ? 'rgba(120,200,255,' : null);
  }
  /* مكان اختباء: خزانة / صندوق كبير / سلة غسيل */
  function drawHide(o, sx) {
    var hid = !!(LH.game.P().hidden && LH.game.P().hideObj === o);
    if (o.kind === 'box') {
      rect(sx - 34, G - 58, 68, 58, '#5a4a30'); ctx.strokeStyle = '#2a2014'; ctx.lineWidth = 2; ctx.strokeRect(sx - 33, G - 57, 66, 56);
      line(sx - 34, G - 58, sx + 34, G, '#2a2014', 2); line(sx + 34, G - 58, sx - 34, G, '#2a2014', 2); rect(sx - 24, G - 44, 48, 6, '#0a0805');
    } else {
      rect(sx - 28, G - 128, 56, 128, '#3a2a20'); rect(sx - 28, G - 128, 56, 6, '#241810'); rect(sx - 2, G - 122, 4, 122, '#1b120c');
      for (var i = 0; i < 5; i++) rect(sx - 20, G - 108 + i * 7, 16, 3, 'rgba(0,0,0,0.65)');
      circ(sx - 6, G - 62, 2.5, '#b0903a'); circ(sx + 6, G - 62, 2.5, '#b0903a');
    }
    if (hid) { var ey = o.kind === 'box' ? G - 41 : G - 105; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(sx - 8, ey, 4, 2); ctx.fillRect(sx + 4, ey, 4, 2); }
    else glowDot(sx, G - (o.kind === 'box' ? 80 : 150), 'rgba(120,200,255,');
  }
  /* سحابة غاز سامّ */
  function drawGasCloud(o, sx) {
    if (sx < -o.w || sx > W + o.w) return;
    for (var i = 0; i < 7; i++) {
      var gx = sx - o.w / 2 + ((i * 0.17 + t * 0.03 * (1 + i % 3)) % 1) * o.w, gy = G - 30 - (i % 4) * 22 - Math.sin(t * 0.8 + i) * 8, gr = 70 + (i % 3) * 25;
      var gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr); gg.addColorStop(0, 'rgba(120,170,60,0.28)'); gg.addColorStop(1, 'rgba(120,170,60,0)');
      ctx.fillStyle = gg; ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    if (Math.abs(LH.game.P().x - o.x) < o.w / 2 + 200) { rect(sx - o.w / 2 - 4, G - 40, 8, 40, '#4a4a1c'); ctx.fillStyle = 'rgba(230,220,60,0.8)'; ctx.fillRect(sx - o.w / 2 - 14, G - 80, 28, 22); rtl('خطر', sx - o.w / 2, G - 64, 'bold 12px ' + FONT, '#1a1a05'); }
  }
  function drawExit(o, sx, S) {
    var ok = !o.need || S.inv[o.need];
    if (o.kind === 'arch') {
      rect(sx - 60, G - 220, 120, 220, '#07080a'); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(sx - 44, G); ctx.lineTo(sx - 44, G - 150); ctx.quadraticCurveTo(sx, G - 220, sx + 44, G - 150); ctx.lineTo(sx + 44, G); ctx.fill();
      glow(ctx, sx, G - 90, 90, 'rgba(120,200,255,' + (0.08 + 0.04 * Math.sin(t * 2)) + ')');
      rect(sx - 52, G - 220, 6, 220, '#14171a'); rect(sx + 46, G - 220, 6, 220, '#14171a');
      if (ok) glowDot(sx, G - 110);
      return;
    }
    if (o.kind === 'door') {
      rect(sx - 40, G - 170, 80, 170, '#0b0c0e'); rect(sx - 34, G - 164, 68, 164, ok ? '#2f3a34' : '#2b2f33'); rect(sx - 28, G - 150, 56, 34, '#0a0c0e'); circ(sx + 22, G - 80, 4, ok ? '#2f8f58' : '#c0281f');
      if (ok) glowDot(sx, G - 100); return;
    }
    for (var gx = -70; gx <= 70; gx += 14) line(sx + gx, G - 230, sx + gx, G, '#050608', 5);
    line(sx - 70, G - 230, sx + 70, G - 230, '#050608', 8); line(sx - 70, G - 120, sx + 70, G - 120, '#050608', 5);
    line(sx - 70, G - 40, sx + 70, G - 40, '#050608', 5);
    if (!ok) { rect(sx - 10, G - 130, 20, 22, '#8a6d1c'); line(sx - 70, G - 122, sx + 70, G - 118, '#6a6a6a', 3); }
    else glowDot(sx, G - 120);
  }

  /* مضخات/براميل/صهريج */
  function drawExplosive(o, sx) {
    var st = o.state, k = o.kind || 'barrel', done = st === 'done';
    if (o._st && o._st !== 'done' && st === 'done') boomFlash = 1;
    o._st = st;
    var shake = st === 'fuse' ? Math.sin(t * 80) * 1.2 : 0;
    ctx.save(); ctx.translate(sx + shake, 0);
    if (k === 'pump') {
      var c1 = done ? '#1a1a1a' : '#a82a22';
      rect(-18, G - 92, 36, 92, '#0c0d10'); rect(-16, G - 90, 32, 88, done ? '#141414' : '#b8bcc0'); rect(-16, G - 66, 32, 8, c1); rect(-12, G - 86, 24, 18, '#0a1410'); if (!done) rect(-9, G - 83, 18, 10, 'rgba(255,60,40,0.7)');
      rect(-20, G - 6, 40, 6, '#1d2023'); line(16, G - 70, 28, G - 40, '#111', 4); rect(26, G - 44, 6, 14, '#222');
      if (!done) { rect(-14, G - 100, 28, 10, '#a82a22'); } else { ctx.fillStyle = 'rgba(30,30,30,0.7)'; ctx.fillRect(-20, G - 92, 40, 20); }
    } else if (k === 'tanker') {
      var w = o.w || 250, h = o.h || 110; var hw = w / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 0, hw + 6, 5, 0, 0, 7); ctx.fill();
      var tc = done ? '#17181a' : '#9aa0a2';
      rect(-hw, G - h + 14, w - 60, h - 38, '#0a0b0d'); ctx.fillStyle = tc; ctx.beginPath(); ctx.ellipse(-hw + (w - 60) / 2, G - h / 2 - 2, (w - 60) / 2 - 2, h / 2 - 16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-hw + 10, G - h / 2 + 4, w - 80, h / 2 - 20);
      if (!done) { rect(-hw + 20, G - h / 2 - 12, w - 100, 14, '#a82a22'); rtl('وقود', -hw + (w - 60) / 2, G - h / 2 - 1, 'bold 13px ' + FONT, '#e8e0d0'); rect(-hw + (w - 60) / 2 - 8, G - h + 12, 16, 7, '#555'); }
      rect(hw - 58, G - h * 0.7, 58, h * 0.7 - 20, done ? '#1d1c1b' : '#2d3f55'); rect(hw - 50, G - h * 0.64, 30, 28, '#10151a');
      [-hw + 30, -hw + 70, hw - 30].forEach(function (wx) { circ(wx, G - 14, 14, '#08090a'); circ(wx, G - 14, 6, '#3b3f44'); });
    } else {
      var bc = done ? '#1a1412' : '#8a2a1c';
      rect(-17, G - 52, 34, 52, '#0a0a0b'); rect(-15, G - 50, 30, 48, bc); rect(-15, G - 38, 30, 3, 'rgba(0,0,0,0.4)'); rect(-15, G - 16, 30, 3, 'rgba(0,0,0,0.4)'); rect(-15, G - 50, 30, 3, 'rgba(255,255,255,0.12)');
      if (!done) { ctx.fillStyle = '#e8c33a'; ctx.beginPath(); ctx.moveTo(-5, G - 34); ctx.lineTo(0, G - 44); ctx.lineTo(5, G - 34); ctx.lineTo(0, G - 28); ctx.fill(); }
    }
    if (st === 'fuse') { var on = Math.floor(t * 14) % 2; glow(ctx, 0, G - 60, 70, 'rgba(255,' + (on ? 90 : 40) + ',20,0.45)'); for (var i = 0; i < 3; i++) rect(Math.sin(t * 40 + i) * 8, G - 56 - Math.random() * 14, 2, 2, '#ffd45a'); }
    if (!done && st === 'idle' && (k === 'pump' || k === 'tanker')) glowDot(0, G - (k === 'tanker' ? 150 : 110), 'rgba(255,120,60,');
    ctx.restore();
  }
  /* فتحة بخار (مخاطر) */
  function drawVent(o, sx) {
    rect(sx - 10, G - 26, 20, 26, '#1d2024'); rect(sx - 14, G - 30, 28, 6, '#2a2e32'); rect(sx - 4, G - 70, 8, 40, '#2a2e32');
    if (o.warn) { for (var i = 0; i < 3; i++) ell(sx + Math.sin(t * 40 + i) * 3, G - 74 - i * 7, 4 + i, 3, 'rgba(230,235,240,0.25)'); rect(sx - 6, G - 2, 12, 2, 'rgba(255,200,60,0.6)'); }
    if (o.on) {
      for (var j = 0; j < 9; j++) { var p = (t * 2.2 + j * 0.11) % 1, yy = G - 74 - p * 130, rr = 8 + p * 26; ell(sx + Math.sin(t * 9 + j) * (3 + p * 14), yy, rr, rr * 1.2, 'rgba(235,240,245,' + (0.5 * (1 - p)) + ')'); }
    }
  }

  /* ============ الأعداء ============ */
  var EYE = { walker: '#c9b46a', runner: '#ff7a3a', brute: '#ff4a2a', screamer: '#a0ecff', crawler: '#ff5a2a', dropper: '#b6ff7a', tank: '#ff2a1a', mutant: '#38e1ff', warden: '#b6ff2a' };
  function drawEnemy(e, cx) {
    var x = e.x - cx; if (x < -160 || x > W + 160) return;
    var C = LH.chars;
    if (e.dead) {
      if (e.type === 'crawler' || e.type === 'dropper') {
        ctx.save(); ctx.translate(x, G); ell(0, -1, 34, 4, 'rgba(70,8,8,0.6)');
        ctx.fillStyle = e.type === 'crawler' ? '#3b3f3a' : '#46504c'; ctx.beginPath(); ctx.ellipse(0, -8, 26, 8, 0, 0, 7); ctx.fill(); circ(28, -6, 7, e.type === 'crawler' ? '#85927c' : '#5f6b66'); ctx.restore();
      } else C.corpse(ctx, e, x);
      return;
    }
    var eye;
    if (e.type === 'crawler') eye = C.crawler(ctx, e, cx);
    else if (e.type === 'dropper') { if (e.ceil && e.state === 'idle') { } eye = C.dropper(ctx, e, cx, t); }
    else if (e.def.boss) eye = C.boss(ctx, e, cx, t);
    else eye = C.zombie(ctx, e, cx, t);
    if (eye) {
      var active = e.state !== 'idle';
      eyes.push({ x: eye.x, y: eye.y, c: active ? (EYE[e.type] || '#ff5a2a') : (e.type === 'screamer' ? '#a0ecff' : '#c9b46a'), big: e.def.boss, small: false, hot: active });
    }
  }

  /* ============ علامات تحذير الزعيم (لتفادي الضربات) ============ */
  function drawTelegraph(e, cx) {
    if (e.dead || !e.def.boss || !e.awake) return;
    var x = e.x - cx, bs = e.bs, atk = e.atk, dur = { swing: 0.72, charge: 0.95, throw: 1.0, slam: 1.05, leap: 0.8, spit: 0.85, summon: 1.1, smash: 0.85 }[atk] || 1;
    var pr = bs === 'wind' ? LH.clamp(1 - e.t / (dur * 1.3), 0.1, 1) : 1;
    var pulse = 0.5 + 0.5 * Math.sin(t * 22), a = 0.18 + 0.3 * pr * (0.6 + 0.4 * pulse);
    ctx.save();
    if (bs === 'wind') {
      if (atk === 'charge') {
        var len = 520, d = e.face, g = ctx.createLinearGradient(x, 0, x + d * len, 0);
        g.addColorStop(0, 'rgba(255,40,30,' + a + ')'); g.addColorStop(1, 'rgba(255,40,30,0)');
        ctx.fillStyle = g; ctx.fillRect(Math.min(x, x + d * len), G - 4, len, 8);
        for (var i = 1; i < 6; i++) { var ax = x + d * i * 70, ah = 14; ctx.fillStyle = 'rgba(255,60,40,' + (a * (1 - i / 7)) + ')'; ctx.beginPath(); ctx.moveTo(ax, G - ah); ctx.lineTo(ax + d * 16, G); ctx.lineTo(ax, G + ah * 0.6); ctx.fill(); }
      } else if (atk === 'slam') {
        var sr = 70 + (1 - pr) * 30; ctx.strokeStyle = 'rgba(255,50,30,' + (a + 0.2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, G + 3, sr, 10, 0, 0, 7); ctx.stroke();
        ell(x, G + 3, sr * pr, 8 * pr, 'rgba(255,40,30,' + (a * 0.9) + ')');
      } else if (atk === 'throw' && e.tgx != null) {
        var tx = e.tgx - cx; ell(tx, G + 3, 36 * pr + 8, 7 * pr + 2, 'rgba(255,50,30,' + (a + 0.1) + ')'); ctx.strokeStyle = 'rgba(255,90,60,' + a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(tx, G + 3, 44, 9, 0, 0, 7); ctx.stroke();
      } else if (atk === 'leap' && e.tgx != null) {
        var lx = e.tgx - cx; ell(lx, G + 3, 70 * pr + 8, 11 * pr + 2, 'rgba(255,50,30,' + (a + 0.1) + ')'); ctx.strokeStyle = 'rgba(255,90,60,' + (a + 0.15) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(lx, G + 3, 78, 12, 0, 0, 7); ctx.stroke();
      } else if (atk === 'smash') {
        var hy = G - 85; ctx.fillStyle = 'rgba(255,60,30,' + (a * 0.8) + ')'; ctx.fillRect(x - 500, hy - 5, 1000, 10);
        rtl('⚠ انزل عن الصندوق!', x, G - e.def.h - 46, 'bold 18px ' + FONT, '#ff8a6a');
      } else if (atk === 'spit' && e.tgx != null) {
        ell(e.tgx - cx, G + 3, 40 * pr + 8, 8 * pr + 2, 'rgba(150,255,40,' + (a + 0.1) + ')');
      } else if (atk === 'summon') {
        ctx.strokeStyle = 'rgba(180,80,255,' + (a + 0.2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, G + 3, 60 + 60 * pr, 12, 0, 0, 7); ctx.stroke();
      } else if (atk === 'swing') {
        var rch = (e.def.reach || 90) + 30, dd = e.face;
        var sg = ctx.createLinearGradient(x, 0, x + dd * rch, 0); sg.addColorStop(0, 'rgba(255,40,30,' + (a * 0.9) + ')'); sg.addColorStop(1, 'rgba(255,40,30,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(x, G - 70); ctx.lineTo(x + dd * rch, G - 18); ctx.lineTo(x + dd * rch, G); ctx.lineTo(x, G); ctx.fill();
      }
      /* علامة تعجب فوق الرأس */
      ctx.fillStyle = 'rgba(255,60,40,' + (0.5 + 0.5 * pulse) + ')'; ctx.font = 'bold 26px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('!', x, G - e.def.h - 16); ctx.textAlign = 'left';
    } else if (bs === 'leap' && e.tgx != null) {
      var lx2 = e.tgx - cx; ell(lx2, G + 3, 80, 12, 'rgba(255,40,30,' + (0.3 + 0.25 * pulse) + ')');
    }
    ctx.restore();
  }

  /* ============ لاعب ============ */
  function drawPlayer(P, S, cx, game) {
    var C = LH.chars, wpn = game.curWeapon(), x = P.x - cx, eye;
    if (game.dead) {
      ctx.save(); ctx.translate(x, G - 6); eye = C.adamLying(ctx, P, S, t, -P.face * Math.PI / 2); ctx.restore();
      ell(x, G - 2, 40, 4, 'rgba(70,8,8,0.6)');
      return;
    }
    if (P.wake > 0) {
      var k = P.wake / 3.2;
      ctx.save();
      if (k > 0.25) { ctx.translate(x, G - 46); C.adamLying(ctx, P, S, t, -Math.PI / 2); }
      else { ctx.restore(); ctx.save(); C.adam(ctx, P, S, wpn, t); }
      ctx.restore(); return;
    }
    if (P.hidden) return;
    if (P.inv > 0 && Math.floor(P.inv * 20) % 2 === 0) ctx.globalAlpha = 0.55;
    eye = C.adam(ctx, P, S, wpn, t);
    ctx.globalAlpha = 1;
  }

  /* ============ جسيمات وقذائف ونار ============ */
  function drawFires(game, cx) {
    game.fires.forEach(function (f) {
      var sx = f.x - cx; if (sx < -f.r - 20 || sx > W + f.r + 20) return;
      var k = Math.min(1, f.t / 1.2), n = Math.floor(f.r / 7);
      for (var i = 0; i < n; i++) {
        var fx = sx - f.r + (i + 0.5) * (f.r * 2 / n), ph = t * 9 + i * 1.7, hh = (14 + 22 * Math.abs(Math.sin(ph * 0.6 + i))) * k * (1 - Math.abs(i - n / 2) / (n * 0.7));
        ctx.fillStyle = 'rgba(255,' + (90 + (i % 3) * 30) + ',20,' + (0.55 * k) + ')'; ctx.beginPath(); ctx.moveTo(fx - 5, G); ctx.quadraticCurveTo(fx + Math.sin(ph) * 4, G - hh * 0.6, fx + Math.sin(ph * 1.3) * 3, G - hh); ctx.quadraticCurveTo(fx + 3, G - hh * 0.5, fx + 5, G); ctx.fill();
        ctx.fillStyle = 'rgba(255,220,100,' + (0.5 * k) + ')'; ctx.beginPath(); ctx.moveTo(fx - 2.5, G); ctx.quadraticCurveTo(fx, G - hh * 0.4, fx + Math.sin(ph) * 2, G - hh * 0.55); ctx.quadraticCurveTo(fx + 1, G - hh * 0.3, fx + 2.5, G); ctx.fill();
      }
    });
  }
  function drawParts(game, cx) {
    var ps = game.parts;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], sx = p.x - cx, a = Math.max(0, p.life / p.max);
      if (p.k === 'tracer') { ctx.strokeStyle = 'rgba(255,235,170,' + a + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, p.y); ctx.lineTo(p.x2 - cx, p.y); ctx.stroke(); continue; }
      if (sx < -30 || sx > W + 30) continue;
      if (p.k === 'blood') ctx.fillStyle = 'rgba(120,10,10,' + a + ')';
      else if (p.k === 'glass') ctx.fillStyle = 'rgba(190,225,230,' + a + ')';
      else if (p.k === 'poison') ctx.fillStyle = 'rgba(90,230,80,' + a + ')';
      else if (p.k === 'spark') ctx.fillStyle = 'rgba(255,210,120,' + a + ')';
      else if (p.k === 'fire') { ctx.fillStyle = 'rgba(255,' + Math.floor(70 + 140 * a) + ',20,' + (a * 0.85) + ')'; ctx.beginPath(); ctx.arc(sx, p.y, p.s * (0.4 + a * 0.6), 0, 7); ctx.fill(); continue; }
      else if (p.k === 'smoke') { ctx.fillStyle = 'rgba(40,40,42,' + a * 0.5 + ')'; ctx.beginPath(); ctx.arc(sx, p.y, p.s * (1.6 - a * 0.6), 0, 7); ctx.fill(); continue; }
      else ctx.fillStyle = 'rgba(120,120,115,' + a * 0.5 + ')';
      ctx.fillRect(sx, p.y, p.s, p.s);
    }
    game.proj.forEach(function (b) {
      var bx = b.x - cx;
      if (b.kind === 'acid') { circ(b.x - cx, b.y, 9, '#8ade1c'); circ(b.x - cx - 2, b.y - 2, 4, '#e2ff9a'); } else if (b.kind === 'rock') {
        if (b.tx != null) { var ta = 0.25 + 0.2 * Math.sin(t * 24); ell(b.tx - cx, G + 3, 30, 6, 'rgba(255,50,30,' + ta + ')'); }
        ctx.save(); ctx.translate(bx, b.y); ctx.rotate(b.rot); ctx.fillStyle = '#05050a'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#5a5650'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#3a3733'; ctx.beginPath(); ctx.arc(3, -3, 5, 0, 7); ctx.fill(); ctx.restore();
        return;
      }
      ctx.save(); ctx.translate(bx, b.y); ctx.rotate(b.rot);
      var gl = b.kind === 'molotov' ? '#8a5a28' : '#4f8a5d';
      ctx.fillStyle = gl; ctx.fillRect(-3, -6, 6, 12); ctx.fillRect(-1.5, -10, 3, 5);
      if (b.kind === 'molotov') { ctx.fillStyle = '#e8e0cc'; ctx.fillRect(-1, -14, 2, 5); ctx.fillStyle = 'rgba(255,170,40,0.95)'; ctx.beginPath(); ctx.ellipse(0, -17 - Math.random() * 2, 3, 5, 0, 0, 7); ctx.fill(); }
      ctx.restore();
      if (b.kind === 'molotov') glow(ctx, bx, b.y - 14, 28, 'rgba(255,140,30,0.35)');
    });
    ctx.fillStyle = 'rgba(80,8,8,0.5)';
    game.stains.forEach(function (s) { var sx = s.x - cx; if (sx > -20 && sx < W + 20) { ctx.beginPath(); ctx.ellipse(sx, G + 2 + (s.w % 5), s.w, 2.5, 0, 0, 7); ctx.fill(); } });
  }
  function drawWaves(game, cx) {
    game.pools.forEach(function (p) {
      var al = Math.min(1, p.t);
      ell(p.x - cx, p.y, 34, 6, 'rgba(120,220,30,' + (0.65 * al) + ')'); ell(p.x - cx + Math.sin(p.t * 9) * 12, p.y - 6, 3, 3, 'rgba(220,255,150,' + al + ')');
    });
    game.waves.forEach(function (w) {
      var sx = w.x - cx, a = Math.min(1, w.t / 0.6);
      ctx.fillStyle = 'rgba(150,140,125,' + (0.5 * a) + ')'; ctx.beginPath(); ctx.moveTo(sx - w.dir * 30, G); ctx.quadraticCurveTo(sx - w.dir * 8, G - 26, sx + w.dir * 4, G - 30); ctx.lineTo(sx + w.dir * 10, G); ctx.fill();
      ctx.strokeStyle = 'rgba(255,60,40,' + (0.3 * a) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, G - 34); ctx.lineTo(sx, G + 4); ctx.stroke();
    });
    game.rings.forEach(function (r) {
      var rr = r.t * 520, a = Math.max(0, 1 - r.t / 1.1), sx = r.x - cx;
      ctx.strokeStyle = 'rgba(190,240,255,' + (0.55 * a) + ')'; ctx.lineWidth = 3 * a + 1; ctx.beginPath(); ctx.ellipse(sx, r.y, rr, rr * 0.55, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,240,255,' + (0.3 * a) + ')'; ctx.beginPath(); ctx.ellipse(sx, r.y, rr * 0.7, rr * 0.38, 0, 0, 7); ctx.stroke();
    });
  }

  /* ============ الإضاءة (طبقة ظلام بنصف الدقة) ============ */
  function lightAt(x, y, r, a) {
    var lx = x / 2, ly = y / 2, rr = r / 2;
    var g = dctx.createRadialGradient(lx, ly, 0, lx, ly, rr);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g; dctx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
  }
  function drawDarkness(game, S, P, cx) {
    var dw = dark.width, dh = dark.height;
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, dw, dh);
    dctx.fillStyle = '#000';
    for (var i = 0; i < L.rooms.length; i++) {
      var r = L.rooms[i];
      if (r.x1 < cx || r.x0 > cx + W) continue;
      dctx.globalAlpha = game.roomAmb(i);
      dctx.fillRect((r.x0 - cx) / 2, 0, (r.x1 - r.x0) / 2 + 1, dh);
    }
    dctx.globalAlpha = 1;
    dctx.globalCompositeOperation = 'destination-out';
    L.lights.forEach(function (l) {
      if (l.power && !S.flags.power) return;
      if (l.x < cx - 280 || l.x > cx + W + 280) return;
      var k = 1;
      if (l.flick) { var f = Math.sin(t * 23 + l.x) + Math.sin(t * 57 + l.x * 3); k = f > 1.45 ? 0.2 : 0.85 + 0.15 * Math.sin(t * 9 + l.x); }
      lightAt(l.x - cx, l.y, l.r, 0.9 * k);
    });
    /* نار وانفجارات وإنذارات وفتيل */
    game.fires.forEach(function (f) { lightAt(f.x - cx, G - 30, f.r * 3.2, 0.9 * Math.min(1, f.t / 1.2) * (0.85 + 0.15 * Math.sin(t * 20 + f.x))); });
    game.parts.forEach(function (p) { if (p.k === 'fire' && p.life > 0.2) lightAt(p.x - cx, p.y, 90, 0.5 * p.life / p.max); });
    game.cars.forEach(function (c) { if (c.alarmT > 0 && Math.floor(t * 6) % 2 === 0) lightAt(c.x - cx, G - 40, 190, 0.5); });
    game.expl.forEach(function (o) { if (o.state === 'fuse') lightAt(o.x - cx, G - 50, 150, 0.7); else if (o.state === 'idle' && (o.kind === 'pump' || o.kind === 'tanker')) lightAt(o.x - cx, G - 80, 70, 0.25); });
    game.proj.forEach(function (b) { if (b.kind === 'molotov') lightAt(b.x - cx, b.y, 120, 0.6); });
    L.objects.forEach(function (o) { if (o.type === 'save') lightAt(o.x - cx, G - 60, 120, 0.55); else if (o.type === 'trader') lightAt(o.x - cx, G - 60, 170, 0.8); });
    game.enemies.forEach(function (e) { if (e.def.boss && e.awake && !e.dead) lightAt(e.x - cx, G - 90, 140, 0.2); });
    /* ضوء ذاتي صغير حول اللاعب */
    var px = (P.x - cx) / 2, py = (P.y - 52) / 2;
    var pg = dctx.createRadialGradient(px, py, 0, px, py, 46);
    pg.addColorStop(0, 'rgba(0,0,0,0.55)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = pg; dctx.fillRect(px - 46, py - 46, 92, 92);
    if (game.flashActive()) {
      var d = P.faceVis >= 0 ? 1 : -1, len = 200, spread = 0.38, sx = px + d * 8, flick = (S.battery < 15 && Math.random() < 0.15) ? 0.3 : 1;
      var py2 = py + (P.crouch ? 8 : 0);
      [[1.0, 0.8], [1.5, 0.35]].forEach(function (cfg) {
        var sp = spread * cfg[0], g2 = dctx.createLinearGradient(sx, 0, sx + d * len, 0);
        g2.addColorStop(0, 'rgba(0,0,0,' + (cfg[1] * flick) + ')'); g2.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = g2; dctx.beginPath(); dctx.moveTo(sx, py2);
        dctx.lineTo(sx + d * len, py2 - Math.tan(sp) * len); dctx.lineTo(sx + d * len, py2 + Math.tan(sp) * len); dctx.closePath(); dctx.fill();
      });
    }
    dctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(dark, 0, 0, W, H);
  }

  /* ============ المطر والغبار ============ */
  function drawRain(cx, dt) {
    if (L.weather !== 'rain') return;
    var vis = [];
    for (var i = 0; i < L.rooms.length; i++) { var r = L.rooms[i]; if (OUT[r.theme] && r.x1 > cx && r.x0 < cx + W) vis.push([Math.max(0, r.x0 - cx), Math.min(W, r.x1 - cx)]); }
    if (!vis.length) return;
    ctx.save(); ctx.beginPath(); vis.forEach(function (v) { ctx.rect(v[0], 0, v[1] - v[0], H); }); ctx.clip();
    ctx.strokeStyle = 'rgba(170,190,220,0.28)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var k = 0, kn = R.lowfx ? rain.length >> 1 : rain.length; k < kn; k++) {
      var d = rain[k]; d.y += d.s * dt; d.x -= 120 * dt;
      if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 200); }
      if (d.x < 0) d.x += W + 200;
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 14);
    }
    ctx.stroke(); ctx.restore();
  }
  function drawMotes(cx, dt, indoor) {
    if (!indoor) return;
    ctx.fillStyle = 'rgba(220,230,210,0.22)';
    for (var i = 0, mn = R.lowfx ? 0 : motes.length; i < mn; i++) {
      var m = motes[i]; m.x += m.vx * dt; m.y += m.vy * dt * 0.5; m.p += dt;
      if (m.y > H - 70) m.y = 40; if (m.x < 0) m.x = W; if (m.x > W) m.x = 0;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(m.p * 1.5);
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function post(game, S, P, dt) {
    if (P.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(150,0,0,' + (P.hurtFlash * 0.7) + ')'; ctx.fillRect(0, 0, W, H);
      var eg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6); eg.addColorStop(0, 'rgba(160,0,0,0)'); eg.addColorStop(1, 'rgba(160,0,0,' + (P.hurtFlash * 1.2) + ')'); ctx.fillStyle = eg; ctx.fillRect(0, 0, W, H);
    }
    if (S.hp < 30 && !game.dead) { var hb = 0.5 + 0.5 * Math.sin(t * 7); var lg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.6); lg.addColorStop(0, 'rgba(120,0,0,0)'); lg.addColorStop(1, 'rgba(120,0,0,' + (0.18 + 0.16 * hb) + ')'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); }
    if (game.slow > 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, 0, W, H); var sg = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.55); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H); }
    if (boomFlash > 0) { ctx.fillStyle = 'rgba(255,230,170,' + (boomFlash * 0.55) + ')'; ctx.fillRect(0, 0, W, H); boomFlash = Math.max(0, boomFlash - dt * 3.2); }
    if (P.burn > 0) { var bg = ctx.createLinearGradient(0, H, 0, H * 0.4); bg.addColorStop(0, 'rgba(255,110,20,' + (0.3 + 0.1 * Math.sin(t * 25)) + ')'); bg.addColorStop(1, 'rgba(255,110,20,0)'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
    if (game.dead) { var k = Math.min(1, game.deadT / 1.4); ctx.fillStyle = 'rgba(40,0,0,' + (k * 0.65) + ')'; ctx.fillRect(0, 0, W, H); }
    if (P.wake > 0) {
      var wk = P.wake / 3.2, a = Math.min(1, wk * 1.1) * (0.75 + 0.25 * Math.sin(t * 9));
      ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0, Math.min(1, a)) + ')'; ctx.fillRect(0, 0, W, H);
    }
  }

  /* ============ رسم العالم ============ */
  R.world = function (dt) {
    var game = LH.game, S = game.S(), P = game.P(), cam = LH.cam;
    if (!S || !P) return;
    if (!L) L = game.level();
    if (!L) return;
    t += dt; eyes.length = 0;
    var ri = game.roomIndex(P.x), theme = L.rooms[ri].theme;
    if (L.weather === 'rain') {
      thunderT -= dt; if (thunderT <= 0) { thunderT = 6 + Math.random() * 12; flashSky = 1; if (OUT[theme]) setTimeout(function () { if (LH.audio.thunder) LH.audio.thunder(); }, 500); }
    }
    flashSky = Math.max(0, flashSky - dt * 3);
    var cx = Math.round(cam.x), sh = cam.shake;
    ctx.setTransform(R.qs, 0, 0, R.qs, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (sh > 0.3) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);

    for (var i = 0; i < L.rooms.length; i++) drawRoom(L.rooms[i], cx);
    L.platforms.forEach(function (p) { drawPlatform(p, cx); });
    L.objects.forEach(function (o) { drawObject(o, S, P, cx); });
    game.doors.forEach(function (d) { drawDoor(d, cx); });
    game.enemies.forEach(function (e) { drawTelegraph(e, cx); });
    drawFires(game, cx);
    game.enemies.forEach(function (e) { if (e.dead) drawEnemy(e, cx); });
    game.enemies.forEach(function (e) { if (!e.dead) drawEnemy(e, cx); });
    drawPlayer(P, S, cx, game);
    drawWaves(game, cx);
    drawParts(game, cx);
    drawDarkness(game, S, P, cx);
    eyes.forEach(function (e) {
      var rad = e.big ? 22 : (e.small ? 8 : 12);
      var g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, rad);
      g.addColorStop(0, e.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = e.hot ? 0.95 : 0.6; ctx.fillStyle = g; ctx.fillRect(e.x - rad, e.y - rad, rad * 2, rad * 2); ctx.globalAlpha = 1;
    });
    var fg = ctx.createLinearGradient(0, G - 60, 0, G + 20);
    fg.addColorStop(0, 'rgba(120,130,140,0)'); fg.addColorStop(1, 'rgba(120,130,140,0.07)');
    ctx.fillStyle = fg; ctx.fillRect(0, G - 60, W, 80);
    drawRain(cx, dt);
    drawMotes(cx, dt, !OUT[theme] && theme !== 'tunnel');
    ctx.restore();
    post(game, S, P, dt);
  };

  /* ---------- خلفية القائمة الرئيسية: لوحة مرعبة مرسومة بالكود ---------- */
  var menuSeed = [];
  for (var mi = 0; mi < 40; mi++) menuSeed.push(Math.random());
  function menuBuildings(base, col, off, n, hmin, hmax) {
    ctx.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var bx = i * (W * 0.62 / n) - 30 + off, bw = 70 + menuSeed[i] * 70, bh = hmin + menuSeed[i + 7] * (hmax - hmin);
      ctx.fillRect(bx, base - bh, bw, bh);
      if (menuSeed[i + 3] > 0.5) { ctx.beginPath(); ctx.moveTo(bx, base - bh); ctx.lineTo(bx + bw * 0.35, base - bh - 18); ctx.lineTo(bx + bw * 0.6, base - bh); ctx.fill(); }
    }
  }
  function menuTree(x, y, sc, flip) {
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * sc, sc); ctx.strokeStyle = '#030304'; ctx.lineCap = 'round';
    var br = function (x0, y0, ang, len, w, d) {
      if (d > 5) return; var x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      br(x1, y1, ang - 0.5 + menuSeed[(d * 3 + 1) % 30] * 0.2, len * 0.72, w * 0.66, d + 1); br(x1, y1, ang + 0.42 - menuSeed[(d * 5 + 2) % 30] * 0.2, len * 0.7, w * 0.66, d + 1);
    };
    br(0, 0, -Math.PI / 2, 120, 14, 0); ctx.restore();
  }
  function menuFace(fx, fy, sc) {
    var c = ctx, jaw = 22 + Math.sin(t * 1.4) * 8 + (Math.sin(t * 0.37) > 0.92 ? 16 : 0);
    c.save(); c.translate(fx, fy); c.scale(sc, sc);
    /* الكتفان */
    c.fillStyle = '#0b0d0c'; c.beginPath(); c.moveTo(-260, 260); c.quadraticCurveTo(-190, 120, -70, 120); c.lineTo(70, 120); c.quadraticCurveTo(190, 120, 260, 260); c.fill();
    /* الرقبة */
    var ng = c.createLinearGradient(-70, 0, 70, 0); ng.addColorStop(0, '#1d211d'); ng.addColorStop(0.5, '#4a5148'); ng.addColorStop(1, '#161a17');
    c.fillStyle = ng; c.fillRect(-62, 80, 124, 90);
    /* الرأس */
    var hg = c.createRadialGradient(-30, -50, 20, 0, 0, 170); hg.addColorStop(0, '#9aa593'); hg.addColorStop(0.55, '#6c7766'); hg.addColorStop(1, '#262c25');
    c.fillStyle = hg; c.beginPath(); c.moveTo(-105, -60); c.bezierCurveTo(-125, -170, 125, -170, 105, -60); c.bezierCurveTo(112, 20, 84, 78 + jaw * 0.3, 52, 108 + jaw * 0.6); c.lineTo(-52, 108 + jaw * 0.6); c.bezierCurveTo(-84, 78 + jaw * 0.3, -112, 20, -105, -60); c.fill();
    /* الشعر */
    c.fillStyle = '#0b0908'; c.beginPath(); c.moveTo(-112, -50); c.bezierCurveTo(-130, -190, 130, -190, 112, -50); c.lineTo(100, -88); c.lineTo(80, -66); c.lineTo(52, -102); c.lineTo(22, -76); c.lineTo(-6, -108); c.lineTo(-34, -78); c.lineTo(-66, -104); c.lineTo(-90, -70); c.fill();
    c.strokeStyle = '#0b0908'; c.lineWidth = 3; for (var h = 0; h < 9; h++) { c.beginPath(); c.moveTo(-100 + h * 25, -92); c.quadraticCurveTo(-104 + h * 25 + Math.sin(t + h) * 5, -60, -98 + h * 25, -40 + (h % 3) * 8); c.stroke(); }
    /* تجاويف العينين */
    [-44, 44].forEach(function (ex, i) {
      var og = c.createRadialGradient(ex, -22, 2, ex, -22, 36); og.addColorStop(0, '#000'); og.addColorStop(1, 'rgba(10,6,6,0.1)');
      c.fillStyle = og; c.beginPath(); c.ellipse(ex, -22, 33, 26, i ? 0.15 : -0.15, 0, 7); c.fill();
      var pe = 0.75 + 0.25 * Math.sin(t * 2.3 + i);
      var eg = c.createRadialGradient(ex, -20, 0, ex, -20, 22); eg.addColorStop(0, 'rgba(255,230,200,' + pe + ')'); eg.addColorStop(0.25, 'rgba(255,50,30,' + pe + ')'); eg.addColorStop(1, 'rgba(180,0,0,0)');
      c.fillStyle = eg; c.beginPath(); c.arc(ex, -20, 22, 0, 7); c.fill();
      c.fillStyle = '#050000'; c.beginPath(); c.arc(ex + Math.sin(t * 0.8) * 3, -20, 3.5, 0, 7); c.fill();
    });
    /* الحاجبان والتجاعيد */
    c.strokeStyle = 'rgba(15,18,14,0.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-82, -52); c.lineTo(-24, -42); c.moveTo(82, -52); c.lineTo(24, -42); c.stroke();
    c.lineWidth = 2; for (var k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-60 + k * 40, -118 + (k % 2) * 6); c.lineTo(-52 + k * 40, -100); c.stroke(); }
    /* الأنف */
    c.fillStyle = '#0a0b0a'; c.beginPath(); c.ellipse(-8, 22, 5, 10, 0.3, 0, 7); c.ellipse(10, 22, 5, 10, -0.3, 0, 7); c.fill();
    c.strokeStyle = 'rgba(15,18,14,0.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -16); c.lineTo(-6, 14); c.stroke();
    /* الفم */
    var my2 = 56; c.fillStyle = '#120405'; c.beginPath(); c.moveTo(-58, my2); c.quadraticCurveTo(0, my2 - 14, 58, my2); c.quadraticCurveTo(48, my2 + jaw + 18, 0, my2 + jaw + 26); c.quadraticCurveTo(-48, my2 + jaw + 18, -58, my2); c.fill();
    c.fillStyle = '#c9bf9a';
    for (var tI = 0; tI < 8; tI++) { var tx = -48 + tI * 13.7, th = 11 + ((tI * 7) % 5) * 2; c.beginPath(); c.moveTo(tx - 5, my2 - 6 + Math.abs(tI - 3.5) * 1.5); c.lineTo(tx + 5, my2 - 6 + Math.abs(tI - 3.5) * 1.5); c.lineTo(tx + 1, my2 - 6 + th); c.fill(); }
    for (var tJ = 0; tJ < 6; tJ++) { var tx2 = -34 + tJ * 13.5, th2 = 9 + ((tJ * 5) % 4) * 2, by = my2 + jaw + 16 - Math.abs(tJ - 2.5) * 2; c.beginPath(); c.moveTo(tx2 - 5, by); c.lineTo(tx2 + 5, by); c.lineTo(tx2 - 1, by - th2); c.fill(); }
    /* دم يسيل */
    c.fillStyle = '#6a0a0c';
    [[-30, my2 + jaw + 14, 50], [8, my2 + jaw + 22, 70], [34, my2 + jaw + 10, 38]].forEach(function (d, i) {
      var len = d[2] + Math.sin(t * 0.9 + i * 2) * 10; c.fillRect(d[0], d[1], 5, len); c.beginPath(); c.arc(d[0] + 2.5, d[1] + len, 4.5, 0, 7); c.fill();
    });
    c.beginPath(); c.moveTo(24, -112); c.lineTo(34, -112); c.lineTo(30, -48 + Math.sin(t) * 6); c.fill();
    c.fillStyle = 'rgba(100,10,10,0.55)'; c.beginPath(); c.ellipse(-72, 22, 18, 9, 0.4, 0, 7); c.fill();
    c.restore();
  }
  var menuAcc = 1;
  R.menu = function (dt) {
    t += dt; menuAcc += dt; if (menuAcc < 0.05) return; menuAcc = 0;
    var cx0 = W * 0.3, sway = Math.sin(t * 0.6) * 4, breathe = 1 + Math.sin(t * 1.1) * 0.012;
    ctx.setTransform(R.qs, 0, 0, R.qs, 0, 0);
    var sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#05080d'); sky.addColorStop(0.55, '#101820'); sky.addColorStop(1, '#0a0c0f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    /* قمر أحمر باهت */
    var mx = W * 0.44, my = H * 0.2, mg = ctx.createRadialGradient(mx, my, 6, mx, my, 150);
    mg.addColorStop(0, 'rgba(210,190,170,0.5)'); mg.addColorStop(0.3, 'rgba(130,60,50,0.18)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(mx - 160, my - 160, 320, 320);
    ctx.fillStyle = '#d8cbb8'; ctx.beginPath(); ctx.arc(mx, my, 24, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,100,90,0.5)'; ctx.beginPath(); ctx.arc(mx - 7, my - 4, 6, 0, 7); ctx.arc(mx + 8, my + 7, 4, 0, 7); ctx.fill();
    /* مدينة مدمّرة */
    menuBuildings(H * 0.78, '#0a0e13', 0, 9, 90, 210);
    menuBuildings(H * 0.86, '#06080b', 40, 8, 60, 150);
    ctx.fillStyle = 'rgba(255,190,90,0.5)';
    for (var wI = 0; wI < 9; wI++) if ((Math.sin(t * 0.7 + wI * 3.1) > 0.2)) ctx.fillRect(40 + wI * 61, H * (0.52 + (wI % 3) * 0.07), 5, 7);
    menuTree(W * 0.04, H * 0.92, 1.5, 1); menuTree(W * 0.56, H * 0.94, 1.3, -1);
    /* ضباب بعيد */
    for (var i = 0; i < 7; i++) {
      var fx = ((t * (9 + i * 3) + i * 230) % (W + 500)) - 250, fy = H * (0.5 + (i % 3) * 0.14);
      var fgr = ctx.createRadialGradient(fx, fy, 0, fx, fy, 280);
      fgr.addColorStop(0, 'rgba(120,135,145,0.1)'); fgr.addColorStop(1, 'rgba(120,135,145,0)');
      ctx.fillStyle = fgr; ctx.fillRect(0, 0, W, H);
    }
    /* زومبي بعيدون في الضباب */
    for (var z = 0; z < 5; z++) {
      var zx = W * (0.06 + z * 0.12) + Math.sin(t * 0.4 + z) * 6, zy = H * 0.84;
      ctx.save(); ctx.globalAlpha = 0.5; ctx.translate(zx, zy); ctx.scale(0.5, 0.5);
      LH.chars.zombie(ctx, { x: 0, def: {}, type: 'walker', state: 'idle', wdir: 0, face: 1, anim: t * 0.8 + z, hit: 0, burn: 0, windup: 0, stun: 0 }, 0, t);
      ctx.restore();
    }
    /* وجه الوحش الكبير */
    menuFace(cx0 + sway, H * 0.43, 1 + Math.sin(t * 1.1) * 0.012);
    /* ظلام من الأسفل + وهج أحمر + اهتزاز ضوء */
    var dg = ctx.createLinearGradient(0, H * 0.55, 0, H); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    var pulse = 0.14 + 0.06 * Math.sin(t * 1.3);
    var rg = ctx.createRadialGradient(cx0, H * 0.4, 0, cx0, H * 0.4, W * 0.4); rg.addColorStop(0, 'rgba(140,10,10,' + pulse + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    if (Math.sin(t * 7.3) * Math.sin(t * 3.1) > 0.97) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H); }
  };
  R.ctx = function () { return ctx; };
  R.size = function () { return { w: W, h: H }; };
  R.cityCanvas = function () { return city; };
  R.clear = function () { if (!ctx) return; ctx.setTransform(R.qs, 0, 0, R.qs, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); };
})();

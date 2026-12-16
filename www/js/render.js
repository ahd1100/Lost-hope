/* ============================================================
   LAST HOPE — render.js
   الرسم بالكامل برمجياً (Canvas 2D) بأسلوب مظلم واقعي:
   خلفيات متعددة الطبقات، إضاءة وكشاف، ضباب، مطر، حبيبات فيلم.
   لا توجد صور خارجية → حجم صغير وأداء جيد على الهواتف المتوسطة.
   ============================================================ */
(function () {
  'use strict';
  var L = LH.level, G = LH.GROUND;
  var R = LH.render = {};
  var cv, ctx, dark, dctx, grainPat, city, vig;
  var W = 960, H = 540, t = 0, flashSky = 0, thunderT = 8;
  var rain = [], eyes = [], grads = {};

  /* ---------- مولد أرقام عشوائية ثابت (لرسم المدينة ثابتاً) ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    dark = document.createElement('canvas'); dctx = dark.getContext('2d');
    makeGrain(); makeCity();
    for (var i = 0; i < 110; i++) rain.push({ x: Math.random() * 1400, y: Math.random() * 540, s: 700 + Math.random() * 500 });
    R.resize();
    window.addEventListener('resize', R.resize);
  };

  R.resize = function () {
    var vw = window.innerWidth, vh = window.innerHeight;
    W = Math.round(LH.clamp(540 * vw / vh, 800, 1280)); H = 540; LH.W = W;
    cv.width = W; cv.height = H;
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
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; }
    x.putImageData(d, 0, 0);
    grainPat = ctx.createPattern(c, 'repeat');
  }

  /* ---------- أفق المدينة المدمرة (يُرسم مرة واحدة) ---------- */
  function glow(c, x, y, r, col) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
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
    /* أعمدة دخان */
    for (var i = 0; i < 6; i++) {
      var sx = 150 + i * 290 + rnd() * 80, sg = c.createLinearGradient(0, 300, 0, 0);
      sg.addColorStop(0, 'rgba(30,25,25,0.6)'); sg.addColorStop(1, 'rgba(30,25,25,0)');
      c.fillStyle = sg; c.beginPath(); c.moveTo(sx, 300); c.quadraticCurveTo(sx - 30 + rnd() * 60, 150, sx + rnd() * 90 - 20, 0);
      c.lineTo(sx + 50, 0); c.quadraticCurveTo(sx + 40, 150, sx + 40, 300); c.fill();
    }
  }

  /* ---------- أدوات رسم ---------- */
  function vis(x, w, cx) { return x + w > cx - 40 && x < cx + W + 40; }
  function vgrad(key, y0, y1, stops) {
    if (grads[key]) return grads[key];
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return (grads[key] = g);
  }
  function line(x0, y0, x1, y1, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  function rect(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }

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
    line(sx + 6, wy + 6, sx + ww * 0.35, wy + wh * 0.3, 'rgba(255,255,255,0.15)', 1);   // شقوق زجاج
    line(sx + ww - 6, wy + wh - 8, sx + ww * 0.62, wy + wh * 0.62, 'rgba(255,255,255,0.12)', 1);
    var g = ctx.createLinearGradient(0, wy + wh, 0, G);
    g.addColorStop(0, 'rgba(150,170,210,0.09)'); g.addColorStop(1, 'rgba(150,170,210,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx + 6, wy + wh); ctx.lineTo(sx + ww - 6, wy + wh); ctx.lineTo(sx + ww + 70, G); ctx.lineTo(sx - 20, G); ctx.fill();
  }

  /* ---------- الغرف ---------- */
  function drawRoom(r, cx) {
    var x0 = Math.max(r.x0, cx), x1 = Math.min(r.x1, cx + W);
    if (x1 <= x0) return;
    var sx0 = x0 - cx, w = x1 - x0;
    if (r.theme === 'outdoor') { drawOutdoor(r, cx, sx0, w); return; }
    var pal = PAL[r.theme];
    ctx.fillStyle = vgrad('w' + r.id, 0, G, [[0, pal[0]], [1, pal[1]]]);
    ctx.fillRect(sx0, 0, w, G);
    rect(sx0, 0, w, 62, 'rgba(0,0,0,0.55)'); line(sx0, 62, sx0 + w, 62, 'rgba(0,0,0,0.6)', 3);
    /* الأرضية */
    rect(sx0, G - 2, w, H - G + 2, pal[2]);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var x = Math.floor(x0 / 90) * 90; x < x1; x += 90) { var s = x - cx; ctx.moveTo(s, G); ctx.lineTo(W / 2 + (s - W / 2) * 1.35, H); }
    ctx.moveTo(sx0, G + 34); ctx.lineTo(sx0 + w, G + 34); ctx.moveTo(sx0, G + 74); ctx.lineTo(sx0 + w, G + 74); ctx.stroke();
    rect(sx0, G - 10, w, 10, 'rgba(255,255,255,0.05)');

    switch (r.theme) {
      case 'room':
        windowAt(190, 110, 120, 150, cx); windowAt(640, 110, 120, 150, cx);
        monitorDecor(130, cx); curtain(520, cx); sign(880, 140, 'غرفة 12', cx);
        chair(840, cx);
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
        hazard(5216, cx);
        break;
    }
  }

  function sign(x, y, txt, cx, col) {
    var sx = x - cx; if (sx < -200 || sx > W + 50) return;
    rect(sx - 4, y - 18, 130, 26, col || '#222a2e'); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeRect(sx - 4, y - 18, 130, 26);
    ctx.fillStyle = 'rgba(230,230,220,0.8)'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.fillText(txt, sx + 61, y); ctx.direction = 'ltr';
  }
  function crossSign(x, y, cx) {
    var sx = x - cx; if (sx < -60 || sx > W + 20) return;
    ctx.fillStyle = '#2f8f58'; ctx.fillRect(sx - 4, y - 20, 12, 40); ctx.fillRect(sx - 18, y - 6, 40, 12);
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
    ctx.fillStyle = 'rgba(220,220,210,0.6)'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('' + n, sx + 42, G - 170); ctx.textAlign = 'left';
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
  function hazard(x, cx) {
    var sx = x - cx; if (sx < -60 || sx > W + 20) return;
    for (var i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#1a1a1a' : '#8a6d1c'; ctx.fillRect(sx - 30, G - 190 + i * 19, 12, 19); }
  }

  /* الساحة الخارجية */
  function drawOutdoor(r, cx, sx0, w) {
    ctx.save(); ctx.beginPath(); ctx.rect(sx0, 0, w, H); ctx.clip();
    var g = vgrad('sky', 0, G, [[0, '#060910'], [1, '#18202c']]);
    ctx.fillStyle = g; ctx.fillRect(sx0, 0, w, G);
    var off = ((cx * 0.2) % 1000 + 1000) % 1000;
    ctx.globalAlpha = 0.85; ctx.drawImage(city, off, 10, 800, 290, 0, 70, W, 380); ctx.globalAlpha = 1;
    /* واجهة المستشفى خلفاً */
    var hx = 6900 - cx * 0.6 + 0;
    ctx.fillStyle = '#0a0c10'; ctx.fillRect(hx - 520, 160, 900, 300);
    for (var i = 0; i < 12; i++) for (var j = 0; j < 3; j++) {
      var lit = ((i * 7 + j * 3) % 11) === 0;
      ctx.fillStyle = lit ? 'rgba(220,170,80,0.35)' : 'rgba(30,38,50,0.8)';
      ctx.fillRect(hx - 500 + i * 70, 190 + j * 80, 38, 44);
    }
    ctx.fillStyle = '#7a1414'; ctx.fillRect(hx - 100, 128, 14, 36); ctx.fillRect(hx - 111, 139, 36, 14);
    /* أرضية مبتلة */
    rect(sx0, G - 2, w, H - G + 2, '#0f1218');
    ctx.fillStyle = 'rgba(70,90,120,0.12)';
    for (var p = 0; p < 6; p++) { var px = 6800 + p * 230 - cx; ctx.beginPath(); ctx.ellipse(px, G + 22 + (p % 3) * 18, 50 + (p % 2) * 20, 5, 0, 0, 7); ctx.fill(); }
    /* سياج */
    ctx.strokeStyle = '#06070a'; ctx.lineWidth = 3;
    for (var fx = 6600; fx < 7900; fx += 26) { var fs = fx - cx; if (fs < -10 || fs > W + 10) continue; line(fs, G - 170, fs, G, '#06070a', 3); }
    line(sx0, G - 170, sx0 + w, G - 170, '#06070a', 4); line(sx0, G - 90, sx0 + w, G - 90, '#06070a', 3);
    /* أعمدة إنارة */
    [7000, 7780].forEach(function (lx) { var ls = lx - cx; rect(ls - 3, G - 250, 6, 250, '#0b0d10'); rect(ls - 26, G - 252, 30, 6, '#0b0d10'); });
    ctx.restore();
    if (flashSky > 0) { ctx.fillStyle = 'rgba(190,205,255,' + (flashSky * 0.35) + ')'; ctx.fillRect(sx0, 0, w, H); }
  }

  /* ---------- المنصات ---------- */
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
        ctx.fillStyle = '#16181a'; ctx.beginPath(); ctx.arc(sx + 16, G - 5, 5, 0, 7); ctx.arc(sx + p.w - 16, G - 5, 5, 0, 7); ctx.fill();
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
        ctx.fillStyle = '#0d0e10'; ctx.beginPath(); ctx.arc(sx + 32, G - 12, 14, 0, 7); ctx.arc(sx + p.w - 32, G - 12, 14, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx, top, p.w, hgt - 14);
        break;
    }
  }

  /* ---------- الأبواب ---------- */
  function drawDoor(d, cx) {
    var sx = d.x - cx; if (sx < -40 || sx > W + 40) return;
    var top = G - 190;
    rect(sx - 16, top - 8, 32, 8, '#0b0c0e');                       // عارضة علوية
    rect(sx - 16, top, 5, 190, '#0b0c0e'); rect(sx + 11, top, 5, 190, '#0b0c0e'); // إطار
    if (d.state === 'open') { rect(sx + 11, top + 4, 5, 186, '#1b1f22'); return; }
    rect(sx - 11, top, 22, 190, '#2b3236'); rect(sx - 11, top, 22, 190, 'rgba(0,0,0,0.25)');
    rect(sx - 7, top + 20, 14, 34, '#0a0b0d');
    rect(sx + 3, G - 90, 5, 14, '#70777b');
    var lc = d.state === 'locked' ? '#c0281f' : '#2f8f58';
    ctx.fillStyle = lc; ctx.beginPath(); ctx.arc(sx, top + 70, 4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(' + (d.state === 'locked' ? '200,40,30' : '47,143,88') + ',0.15)';
    ctx.beginPath(); ctx.arc(sx, top + 70, 14 + Math.sin(t * 4) * 2, 0, 7); ctx.fill();
  }

  /* ---------- أيقونات العناصر على الأرض ---------- */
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
      case 'pistolAmmo': rect(-8, -3, 4, 8, '#b08a3a'); rect(-2, -3, 4, 8, '#b08a3a'); rect(4, -3, 4, 8, '#b08a3a'); break;
      case 'shells': rect(-8, -3, 6, 9, '#a83026'); rect(0, -3, 6, 9, '#a83026'); break;
      case 'fuel': rect(-9, -9, 18, 18, '#a82a22'); rect(-3, -13, 7, 5, '#702018'); rect(-6, -4, 12, 3, '#601a14'); break;
      default: rect(-8, -5, 16, 10, '#cfc7a8');
    }
    c.restore();
  }

  /* ---------- الأجسام (صناديق، ملاحظات، ...) ---------- */
  function drawObject(o, S, P, cx) {
    var sx = o.x - cx; if (sx < -90 || sx > W + 90) return;
    var by = o.y || G;
    switch (o.type) {
      case 'crate':
        if (o.kind === 'locker') {
          rect(sx - 20, by - 86, 40, 86, '#323a3e'); rect(sx - 20, by - 86, 40, 6, '#262c30');
          for (var i = 0; i < 4; i++) rect(sx - 12, by - 74 + i * 5, 24, 2, 'rgba(0,0,0,0.5)');
          if (S.searched[o.id]) rect(sx - 2, by - 86, 22, 86, '#1b2024');
        } else {
          rect(sx - 28, by - 36, 56, 5, '#2a2f33'); rect(sx - 26, by - 31, 52, 20, '#3d4448'); rect(sx - 24, by - 11, 4, 11, '#20262a'); rect(sx + 20, by - 11, 4, 11, '#20262a');
          if (!S.searched[o.id]) { rect(sx - 14, by - 48, 14, 12, '#7b6a45'); rect(sx + 2, by - 44, 12, 8, '#c8c2b0'); }
        }
        if (!S.searched[o.id]) glowDot(sx, by - 60);
        break;
      case 'note':
        if (!S.taken[o.id]) {
          rect(sx - 8, by - 100, 16, 20, '#d7cfa8'); rect(sx - 5, by - 96, 10, 2, '#6b6448'); rect(sx - 5, by - 91, 10, 2, '#6b6448'); rect(sx - 5, by - 86, 7, 2, '#6b6448');
          glowDot(sx, by - 90);
        }
        break;
      case 'pickup':
        if (o.corpse && !S.taken[o.id]) drawCorpse(sx, 'cop');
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
        figure(sx, G, -1, t, { crouch: true, skin: '#c4a388', shirt: '#cfcfc7', pants: '#5d7f8c', hair: '#2a1a12', arm: 'idle', hurt: true });
        if (!S.flags.laylaDone) glowDot(sx, G - 80);
        break;
      case 'generator':
        var on = S.flags.power, sh = on ? Math.sin(t * 60) * 0.7 : 0;
        rect(sx - 46 + sh, G - 78, 92, 78, '#2d3236'); rect(sx - 46 + sh, G - 78, 92, 8, '#1a1d20');
        rect(sx - 30 + sh, G - 62, 34, 30, '#0d0f11'); rect(sx + 12 + sh, G - 60, 26, 10, '#1a1d20');
        ctx.fillStyle = on ? '#37c26d' : '#b3251c'; ctx.beginPath(); ctx.arc(sx + 28, G - 42, 5, 0, 7); ctx.fill();
        rect(sx + 30, G - 100, 8, 24, '#1d2023');
        if (on) { ctx.fillStyle = 'rgba(80,80,80,' + (0.12 + 0.06 * Math.sin(t * 3)) + ')'; ctx.beginPath(); ctx.arc(sx + 34 + Math.sin(t) * 8, G - 120 - (t * 20 % 30), 14, 0, 7); ctx.fill(); }
        else glowDot(sx, G - 90);
        break;
      case 'exit':
        for (var gx = -70; gx <= 70; gx += 14) line(sx + gx, G - 230, sx + gx, G, '#050608', 5);
        line(sx - 70, G - 230, sx + 70, G - 230, '#050608', 8); line(sx - 70, G - 120, sx + 70, G - 120, '#050608', 5);
        line(sx - 70, G - 40, sx + 70, G - 40, '#050608', 5);
        if (!S.inv.gatekey) { rect(sx - 10, G - 130, 20, 22, '#8a6d1c'); line(sx - 70, G - 122, sx + 70, G - 118, '#6a6a6a', 3); }
        else glowDot(sx, G - 120);
        break;
    }
  }
  function glowDot(x, y) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, 16);
    var a = 0.25 + 0.15 * Math.sin(t * 4 + x);
    g.addColorStop(0, 'rgba(240,230,160,' + a + ')'); g.addColorStop(1, 'rgba(240,230,160,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 16, y - 16, 32, 32);
  }

  /* ---------- الشخصيات ---------- */
  function limb(pts, w, col) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.stroke();
  }
  /* رسم شخصية بشرية/زومبي. y = القدم، face = ±1 */
  function figure(x, y, face, anim, o) {
    var c = ctx, sc = o.scale || 1;
    c.save(); c.translate(x, y); c.scale(face * sc, sc);
    c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 0, 19, 4, 0, 0, 7); c.fill();
    c.lineCap = 'round'; c.lineJoin = 'round';
    var walk = o.walk || 0, fr = o.freq || 9;
    var s1 = Math.sin(anim * fr) * walk, s2 = Math.sin(anim * fr + Math.PI) * walk;
    var cr = o.crouch ? 1 : 0, hipY = -(cr ? 22 : 36), shY = hipY - (cr ? 22 : 29), lean = (o.lean || 0) + (cr ? 7 : 0);
    var pants = o.pants, shade = 'rgba(0,0,0,0.35)';
    /* الساق الخلفية */
    limb([0, hipY, s2 * 9 + 2 + cr * 6, hipY / 2 + 3, s2 * 14, -Math.max(0, -s2) * 5], 8, pants); limb([0, hipY, s2 * 9 + 2 + cr * 6, hipY / 2 + 3, s2 * 14, -Math.max(0, -s2) * 5], 8, shade);
    /* الذراع الخلفية */
    var sax = lean - 1, say = shY + 4;
    if (o.arm === 'zombie') limb([sax, say, sax + 14, say + 5, sax + 26, say + 3 + Math.sin(anim * 4) * 2], 5, o.skin);
    else limb([sax, say, sax - s1 * 5, say + 14, sax - s1 * 8, say + 26], 5, o.shirt);
    /* الجذع */
    limb([0, hipY, lean, shY], 16, o.shirt);
    if (o.stripe) { limb([-6, hipY - 12, lean - 5, shY + 8], 2, o.stripe); limb([5, hipY - 12, lean + 6, shY + 8], 2, o.stripe); }
    if (o.vest) limb([0, hipY - 3, lean, shY + 4], 18, o.vest);
    if (o.blood) { c.fillStyle = 'rgba(100,10,10,0.6)'; c.fillRect(lean - 7, shY + 6, 7, 12); c.fillRect(-3, hipY - 6, 5, 7); }
    /* الساق الأمامية */
    limb([0, hipY, s1 * 9 + 2 + cr * 6, hipY / 2 + 3, s1 * 14, -Math.max(0, -s1) * 5], 8, pants);
    /* الرأس */
    var hx = lean + 2 + (o.headTilt || 0), hy = shY - 11;
    c.fillStyle = o.skin; c.beginPath(); c.arc(hx, hy, 8.5 * (o.headScale || 1), 0, 7); c.fill();
    if (o.hair) { c.fillStyle = o.hair; c.beginPath(); c.arc(hx - 1, hy - 1, 8.8 * (o.headScale || 1), Math.PI * 1.02, Math.PI * 1.95); c.fill(); }
    if (o.arm === 'zombie') {
      c.fillStyle = '#0a0606'; c.fillRect(hx + 2, hy - 3, 3, 3); c.fillRect(hx + 6, hy - 3, 2.5, 3); c.fillRect(hx + 3, hy + 3, 6, 2);
    } else { c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(hx + 4, hy - 2, 2.5, 2.5); }
    /* الذراع الأمامية + السلاح */
    var fx = lean + 1, fy = shY + 4;
    if (o.arm === 'zombie') {
      limb([fx, fy, fx + 14, fy + 7, fx + 28, fy + 4 + Math.sin(anim * 4 + 1) * 2], 6, o.skin);
      if (o.bigArm) { c.fillStyle = '#6b3b34'; c.beginPath(); c.arc(fx + 30, fy + 8, 13, 0, 7); c.fill(); c.fillStyle = '#d9d0c0'; for (var k = 0; k < 3; k++) { c.beginPath(); c.moveTo(fx + 24 + k * 6, fy - 2); c.lineTo(fx + 27 + k * 6, fy - 12); c.lineTo(fx + 30 + k * 6, fy - 2); c.fill(); } }
    } else if (o.weapon) {
      var a = 0, px = fx + 16, py = fy + 12, rec = o.recoil ? -3 : 0;
      if (o.swing > 0) { var pr = 1 - o.swing / 0.3; a = -1.3 + pr * 2.3; px = fx + Math.cos(a) * 22; py = fy + 6 + Math.sin(a) * 22; }
      limb([fx, fy, (fx + px) / 2, (fy + py) / 2 + 2, px + rec, py], 5, o.shirt);
      c.fillStyle = o.skin; c.beginPath(); c.arc(px + rec, py, 3, 0, 7); c.fill();
      if (o.weapon === 'pipe') { var ang = o.swing > 0 ? a - 0.9 : -0.9; limb([px, py, px + Math.cos(ang) * 30, py + Math.sin(ang) * 30], 4, '#8c9296'); }
      else if (o.weapon === 'pistol') { c.fillStyle = '#16181a'; c.fillRect(px + rec, py - 3, 15, 5); c.fillRect(px + rec, py, 5, 7); }
      else if (o.weapon === 'shotgun') { c.fillStyle = '#17191b'; c.fillRect(px - 8 + rec, py - 3, 34, 4); c.fillStyle = '#4a3523'; c.fillRect(px - 10 + rec, py - 2, 12, 6); }
      if (o.muzzle) {
        var mx = px + (o.weapon === 'shotgun' ? 28 : 16) + rec;
        var mg = c.createRadialGradient(mx, py - 1, 0, mx, py - 1, 22);
        mg.addColorStop(0, 'rgba(255,230,150,0.95)'); mg.addColorStop(1, 'rgba(255,140,40,0)');
        c.fillStyle = mg; c.fillRect(mx - 22, py - 23, 44, 44);
      }
    } else limb([fx, fy, fx + s1 * 5, fy + 14, fx + s1 * 8, fy + 26], 5, o.shirt);
    if (o.hit > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.55, o.hit * 4) + ')'; c.fillRect(-12, shY - 18, 28, -shY + 18 + 0); }
    c.restore();
  }

  function drawCrawler(e, cx) {
    var x = e.x - cx, c = ctx, f = e.face, an = e.anim * (e.state === 'chase' ? 9 : 3);
    c.save(); c.translate(x, G); c.scale(f, 1);
    c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 0, 28, 4, 0, 0, 7); c.fill();
    c.lineCap = 'round';
    limb([-6, -12, -20, -8, -34, -3], 6, '#222'); // ساق متبقية
    limb([4, -16, 14 + Math.sin(an) * 6, -6, 28 + Math.sin(an) * 8, -2], 5, '#85927c');
    limb([-14, -14, 8, -17, 20, -22], 14, '#3b3f3a');
    c.fillStyle = 'rgba(100,10,10,0.6)'; c.fillRect(-8, -22, 8, 6);
    limb([8, -20, 22 + Math.sin(an + 2) * 7, -10, 36 + Math.sin(an + 2) * 8, -3], 5, '#85927c');
    c.fillStyle = '#85927c'; c.beginPath(); c.arc(24, -26, 8, 0, 7); c.fill();
    c.fillStyle = '#0a0606'; c.fillRect(25, -29, 3, 3); c.fillRect(21, -28, 2.5, 3);
    if (e.hit > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, e.hit * 4) + ')'; c.fillRect(-20, -34, 56, 34); }
    c.restore();
  }

  function drawCorpse(sx, kind) {
    ctx.save(); ctx.translate(sx, G - 6); ctx.rotate(-Math.PI / 2 + 0.05); ctx.scale(1, 1);
    var pal = kind === 'cop' ? { skin: '#8d7e6c', shirt: '#1d2733', pants: '#171f2a', hair: '#1a1410' } : { skin: '#6d7a66', shirt: '#2b2e2a', pants: '#211f1c', hair: null };
    figure(0, 0, 1, 0, { skin: pal.skin, shirt: pal.shirt, pants: pal.pants, hair: pal.hair, arm: 'idle', blood: true });
    ctx.restore();
    ctx.fillStyle = 'rgba(70,8,8,0.6)'; ctx.beginPath(); ctx.ellipse(sx, G - 2, 34, 4, 0, 0, 7); ctx.fill();
  }

  var PAL_E = {
    walker: { skin: '#7f8f78', shirt: '#3a3e38', pants: '#262320', hair: null, arm: 'zombie', blood: true, headTilt: 2 },
    runner: { skin: '#74888e', shirt: '#2c3a42', pants: '#1d2328', hair: null, arm: 'zombie', blood: true, lean: 6 },
    tank:   { skin: '#7a5a52', shirt: '#2b2c33', pants: '#1c1d22', hair: null, arm: 'zombie', blood: true, vest: '#22252c', bigArm: true, headScale: 0.8, scale: 1.45 }
  };

  function drawEnemy(e, cx) {
    var x = e.x - cx; if (x < -120 || x > W + 120) return;
    if (e.dead) {
      if (e.type === 'crawler') {
        ctx.save(); ctx.translate(x, G); ctx.fillStyle = 'rgba(70,8,8,0.6)'; ctx.beginPath(); ctx.ellipse(0, -1, 34, 4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#3b3f3a'; ctx.fillRect(-26, -9, 50, 8); ctx.fillStyle = '#85927c'; ctx.beginPath(); ctx.arc(28, -6, 7, 0, 7); ctx.fill(); ctx.restore();
      } else {
        ctx.save(); ctx.translate(x, G - 6); ctx.rotate(-e.face * Math.PI / 2 + 0.05); ctx.scale(e.type === 'tank' ? 1.45 : 1, e.type === 'tank' ? 1.45 : 1);
        var pe = PAL_E[e.type], o = {}; for (var k in pe) o[k] = pe[k]; o.scale = 1; o.arm = 'idle';
        figure(0, 0, 1, 0, o); ctx.restore();
        ctx.fillStyle = 'rgba(70,8,8,0.6)'; ctx.beginPath(); ctx.ellipse(x, G - 2, e.type === 'tank' ? 60 : 38, 4, 0, 0, 7); ctx.fill();
      }
      return;
    }
    if (e.type === 'crawler') { drawCrawler(e, cx); if (e.state !== 'idle') eyes.push({ x: x + e.face * 24, y: G - 28, c: '#ff5a2a' }); return; }
    var pe2 = PAL_E[e.type], o2 = {}; for (var kk in pe2) o2[kk] = pe2[kk];
    var moving = e.state === 'chase' || e.state === 'alert' || e.state === 'charge' || (e.state === 'idle' && e.wdir !== 0);
    o2.walk = moving ? (e.type === 'runner' ? 0.9 : 0.55) : 0.05; o2.freq = e.type === 'runner' ? 16 : (e.type === 'tank' ? 6 : 6);
    o2.hit = e.hit;
    var yo = 0;
    if (e.type === 'tank' && e.state === 'windup') { yo = Math.sin(t * 60) * 1.5; ctx.save(); ctx.translate(yo, 0); }
    if (e.type === 'tank' && e.state === 'recover') o2.lean = 10;
    figure(x, G, e.face, e.anim, o2);
    if (e.type === 'tank' && e.state === 'windup') ctx.restore();
    var eyeY = G - (e.def.h - 12) * 1 + (e.type === 'tank' ? 4 : 0);
    eyes.push({ x: x + e.face * (e.type === 'tank' ? 16 : 6), y: eyeY, c: e.type === 'tank' ? '#ff2a1a' : (e.state === 'chase' ? '#ff5a2a' : '#c9b46a'), big: e.type === 'tank' });
  }

  function drawPlayer(P, S, cx, wk) {
    var x = P.x - cx, wpn = S.weapons[S.cur] || 'fists';
    if (game_dead()) {
      ctx.save(); ctx.translate(x, G - 6); ctx.rotate(-P.face * Math.PI / 2); figure(0, 0, 1, 0, playerOpt(P, wpn, 0)); ctx.restore();
      ctx.fillStyle = 'rgba(70,8,8,0.6)'; ctx.beginPath(); ctx.ellipse(x, G - 2, 40, 4, 0, 0, 7); ctx.fill();
      return;
    }
    if (wk > 0) {          // الاستيقاظ على السرير
      var k = wk / 3.2;
      ctx.save();
      if (k > 0.25) { ctx.translate(x, G - 70); ctx.rotate(-Math.PI / 2 * P.face); figure(0, 0, 1, 0, playerOpt(P, wpn, 0)); }
      else { figure(x, P.y, P.face, P.anim, playerOpt(P, wpn, 0)); }
      ctx.restore(); return;
    }
    if (P.inv > 0 && Math.floor(P.inv * 20) % 2 === 0) ctx.globalAlpha = 0.5;
    var o = playerOpt(P, wpn, P.moving && P.ground ? (P.running ? 1 : (P.crouch ? 0.4 : 0.7)) : 0);
    if (P.y < G - 2 && !P.ground) o.walk = 0.3;
    figure(x, P.y, P.face, P.anim, o);
    ctx.globalAlpha = 1;
  }
  function game_dead() { return LH.game.dead; }
  function playerOpt(P, wpn, walk) {
    return {
      skin: '#c9a27e', shirt: '#6e2323', pants: '#1f2a38', hair: '#1a120e', stripe: '#c8c4b0', arm: 'idle',
      weapon: wpn === 'fists' ? null : wpn, crouch: P.crouch, walk: walk, freq: P.running ? 15 : 10,
      swing: P.swing, muzzle: P.flash > 0, recoil: P.recoil > 0 && P.recoil > 0.07
    };
  }

  /* ---------- الجسيمات والقذائف ---------- */
  function drawParts(game, cx) {
    var ps = game.parts;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], sx = p.x - cx, a = Math.max(0, p.life / p.max);
      if (p.k === 'tracer') { ctx.strokeStyle = 'rgba(255,235,170,' + a + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, p.y); ctx.lineTo(p.x2 - cx, p.y); ctx.stroke(); continue; }
      if (sx < -10 || sx > W + 10) continue;
      if (p.k === 'blood') ctx.fillStyle = 'rgba(120,10,10,' + a + ')';
      else if (p.k === 'glass') ctx.fillStyle = 'rgba(190,225,230,' + a + ')';
      else ctx.fillStyle = 'rgba(120,120,115,' + a * 0.5 + ')';
      ctx.fillRect(sx, p.y, p.s, p.s);
    }
    game.proj.forEach(function (b) {
      ctx.save(); ctx.translate(b.x - cx, b.y); ctx.rotate(b.rot); ctx.fillStyle = '#4f8a5d'; ctx.fillRect(-3, -6, 6, 12); ctx.fillRect(-1.5, -10, 3, 5); ctx.restore();
    });
    ctx.fillStyle = 'rgba(80,8,8,0.5)';
    game.stains.forEach(function (s) { var sx = s.x - cx; if (sx > -20 && sx < W + 20) { ctx.beginPath(); ctx.ellipse(sx, G + 2 + (s.w % 5), s.w, 2.5, 0, 0, 7); ctx.fill(); } });
  }

  /* ---------- الإضاءة (طبقة ظلام بنصف الدقة) ---------- */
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
      if (l.x < cx - 260 || l.x > cx + W + 260) return;
      var k = 1;
      if (l.flick) { var f = Math.sin(t * 23 + l.x) + Math.sin(t * 57 + l.x * 3); k = f > 1.45 ? 0.2 : 0.85 + 0.15 * Math.sin(t * 9 + l.x); }
      var lx = (l.x - cx) / 2, ly = l.y / 2, rr = l.r / 2;
      var g = dctx.createRadialGradient(lx, ly, 0, lx, ly, rr);
      g.addColorStop(0, 'rgba(0,0,0,' + (0.9 * k) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g; dctx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
    });
    /* ضوء الكشاف */
    var px = (P.x - cx) / 2, py = (P.y - 52) / 2;
    var pg = dctx.createRadialGradient(px, py, 0, px, py, 46);
    pg.addColorStop(0, 'rgba(0,0,0,0.55)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = pg; dctx.fillRect(px - 46, py - 46, 92, 92);
    if (S.flash) {
      var d = P.face, len = 190, spread = 0.38, sx = px + d * 8, flick = (S.battery < 15 && Math.random() < 0.15) ? 0.3 : 1;
      [[1.0, 0.8], [1.5, 0.35]].forEach(function (cfg) {
        var sp = spread * cfg[0], g2 = dctx.createLinearGradient(sx, 0, sx + d * len, 0);
        g2.addColorStop(0, 'rgba(0,0,0,' + (cfg[1] * flick) + ')'); g2.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = g2; dctx.beginPath(); dctx.moveTo(sx, py);
        dctx.lineTo(sx + d * len, py - Math.tan(sp) * len); dctx.lineTo(sx + d * len, py + Math.tan(sp) * len); dctx.closePath(); dctx.fill();
      });
    }
    dctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(dark, 0, 0, W, H);
  }

  /* ---------- الأجواء الأمامية ---------- */
  function drawRain(cx, dt) {
    if (cx + W < 6620) return;
    var edge = 6600 - cx;
    ctx.strokeStyle = 'rgba(170,190,220,0.28)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var i = 0; i < rain.length; i++) {
      var d = rain[i]; d.y += d.s * dt; d.x -= 120 * dt;
      if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 200); }
      if (d.x < 0) d.x += W + 200;
      if (d.x < edge) continue;
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 14);
    }
    ctx.stroke();
  }

  function post(S, P, dt) {
    ctx.drawImage(vig, 0, 0);
    ctx.save(); ctx.globalAlpha = 0.9; ctx.translate(Math.random() * 128 | 0, Math.random() * 128 | 0);
    ctx.fillStyle = grainPat; ctx.fillRect(-128, -128, W + 128, H + 128); ctx.restore();
    if (P.hurtFlash > 0) { ctx.fillStyle = 'rgba(150,0,0,' + (P.hurtFlash * 0.7) + ')'; ctx.fillRect(0, 0, W, H); }
    if (S.hp < 30 && !LH.game.dead) { ctx.fillStyle = 'rgba(120,0,0,' + (0.10 + 0.07 * Math.sin(t * 6)) + ')'; ctx.fillRect(0, 0, W, H); }
    if (LH.game.dead) { var k = Math.min(1, LH.game.deadT / 1.4); ctx.fillStyle = 'rgba(40,0,0,' + (k * 0.65) + ')'; ctx.fillRect(0, 0, W, H); }
    if (P.wake > 0) {
      var wk = P.wake / 3.2, a = Math.min(1, wk * 1.1) * (0.75 + 0.25 * Math.sin(t * 9));
      ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0, Math.min(1, a)) + ')'; ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------- رسم العالم ---------- */
  R.world = function (dt) {
    var game = LH.game, S = game.S(), P = game.P(), cam = LH.cam;
    if (!S || !P) return;
    t += dt; eyes.length = 0;
    thunderT -= dt; if (thunderT <= 0) { thunderT = 6 + Math.random() * 12; flashSky = 1; if (P.x > 6000) setTimeout(LH.audio.thunder, 500); }
    flashSky = Math.max(0, flashSky - dt * 3);
    var cx = Math.round(cam.x), sh = cam.shake;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (sh > 0.3) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);

    for (var i = 0; i < L.rooms.length; i++) drawRoom(L.rooms[i], cx);
    /* سرير آدم في الغرفة الأولى */
    if (cx < 520) {
      var bx = 235 - cx;
      rect(bx, G - 52, 130, 9, '#c9cbc3'); rect(bx, G - 43, 130, 8, '#434b51'); rect(bx + 6, G - 35, 6, 35, '#25292d'); rect(bx + 118, G - 35, 6, 35, '#25292d');
      rect(bx - 6, G - 90, 6, 90, '#25292d'); rect(bx + 104, G - 62, 24, 10, '#d9dbd3');
    }
    L.platforms.forEach(function (p) { drawPlatform(p, cx); });
    L.objects.forEach(function (o) { drawObject(o, S, P, cx); });
    game.doors.forEach(function (d) { drawDoor(d, cx); });
    game.enemies.forEach(function (e) { drawEnemy(e, cx); });
    drawPlayer(P, S, cx, P.wake);
    drawParts(game, cx);
    drawDarkness(game, S, P, cx);
    /* عيون الأعداء المتوهجة فوق الظلام */
    eyes.forEach(function (e) {
      var g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.big ? 20 : 11);
      g.addColorStop(0, e.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.85; ctx.fillStyle = g; ctx.fillRect(e.x - 22, e.y - 22, 44, 44); ctx.globalAlpha = 1;
    });
    /* ضباب خفيف */
    var fg = ctx.createLinearGradient(0, G - 60, 0, G + 20);
    fg.addColorStop(0, 'rgba(120,130,140,0)'); fg.addColorStop(1, 'rgba(120,130,140,0.07)');
    ctx.fillStyle = fg; ctx.fillRect(0, G - 60, W, 80);
    drawRain(cx, dt);
    ctx.restore();
    post(S, P, dt);
  };

  /* ---------- خلفية القائمة الرئيسية ---------- */
  R.menu = function (dt) {
    t += dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var sc = Math.max(W / 1100, H / 300), off = (t * 6) % 600;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(city, off, 0, 1100, 300, 0, 0, 1100 * sc, 300 * sc);
    var g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* ضباب متحرك */
    for (var i = 0; i < 4; i++) {
      var fx = ((t * (8 + i * 3) + i * 300) % (W + 400)) - 200;
      var fgr = ctx.createRadialGradient(fx, H * (0.55 + i * 0.08), 0, fx, H * (0.55 + i * 0.08), 260);
      fgr.addColorStop(0, 'rgba(110,120,130,0.08)'); fgr.addColorStop(1, 'rgba(110,120,130,0)');
      ctx.fillStyle = fgr; ctx.fillRect(0, 0, W, H);
    }
    /* سياج وشخص صامت */
    ctx.fillStyle = '#000'; ctx.fillRect(0, H - 60, W, 60);
    ctx.drawImage(vig, 0, 0);
    ctx.save(); ctx.translate(Math.random() * 128 | 0, Math.random() * 128 | 0); ctx.fillStyle = grainPat; ctx.fillRect(-128, -128, W + 128, H + 128); ctx.restore();
  };

  /* ---------- مشاهد المقدمة ---------- */
  R.intro = function (tt, dt) {
    t += dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (tt < 3) {                                   // شاشة سوداء وتشويش
      for (var i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(200,200,200,' + (Math.random() * 0.08) + ')'; ctx.fillRect(0, Math.random() * H, W, 1 + Math.random() * 2); }
      var wv = 0.4 + 0.6 * Math.random(); ctx.strokeStyle = 'rgba(200,200,200,0.35)'; ctx.beginPath();
      for (var x = 0; x < W; x += 6) ctx.lineTo(x, H / 2 + (Math.random() - 0.5) * 80 * wv); ctx.stroke();
    } else if (tt < 11.5) {                         // المدينة المدمرة
      var k = Math.min(1, (tt - 3) / 1.5), sc = Math.max(W / 1100, H / 300) * (1 + (tt - 3) * 0.012);
      ctx.globalAlpha = k * (tt > 10.5 ? 11.5 - tt : 1);
      ctx.drawImage(city, 300, 0, 1100, 300, 0, 0, 1100 * sc, 300 * sc);
      var vg = ctx.createLinearGradient(0, H * 0.5, 0, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.9)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      if (tt > 6.5) {                               // موجة الراديو
        ctx.strokeStyle = 'rgba(120,230,150,0.7)'; ctx.lineWidth = 2; ctx.beginPath();
        for (var wx = 0; wx < 220; wx += 3) ctx.lineTo(W / 2 - 110 + wx, H - 70 + Math.sin(wx * 0.3 + t * 18) * (6 + 14 * Math.random()));
        ctx.stroke();
      }
    } else if (tt < 14.8) {                         // استيقاظ آدم: سقف المستشفى
      var ph = tt - 11.5, open = Math.min(1, ph / 2.2);
      rect(0, 0, W, H, '#161a1d');
      for (var j = 0; j < 4; j++) { rect(W * (0.15 + j * 0.22), 60 + (j % 2) * 30, 150, 46, '#222a2e'); }
      var flick = Math.random() < 0.15 ? 0.25 : 0.9;
      var lg = ctx.createRadialGradient(W * 0.5, 100, 0, W * 0.5, 100, 420); lg.addColorStop(0, 'rgba(210,230,210,' + (0.5 * flick) + ')'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      rect(W * 0.38, 90, 200, 16, 'rgba(240,255,240,' + flick + ')');
      var lid = (1 - open) * H * 0.52 * (0.85 + 0.15 * Math.sin(ph * 8));
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, lid); ctx.fillRect(0, H - lid, W, lid);
      ctx.drawImage(vig, 0, 0);
    } else {                                        // الشعار
      var gk = Math.min(1, (tt - 14.8) / 1.2);
      var gg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 360); gg.addColorStop(0, 'rgba(140,20,20,' + (0.35 * gk) + ')'); gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
    }
    ctx.save(); ctx.translate(Math.random() * 128 | 0, Math.random() * 128 | 0); ctx.fillStyle = grainPat; ctx.fillRect(-128, -128, W + 128, H + 128); ctx.restore();
  };
})();

/* ============================================================
   LAST HOPE — scenes.js
   لوحات الانتقال بين البوابات الرئيسية: خلفية كاملة لكل وجهة،
   آدم يمشي من المكان القديم إلى الجديد، وخريطة تقدم في الأعلى.
   ============================================================ */
(function () {
  'use strict';
  var SC = LH.scenes = {};
  var GY = 420;

  var STOPS = ['المستشفى', 'الشوارع', 'محطة الوقود', 'الأنفاق', 'الشارع الرئيسي', 'المدرسة', 'القبو'];
  var ORDER = { hospital: 0, streets: 1, gas: 2, tunnels: 3, mainst: 4, school: 5 };

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function glow(c, x, y, r, col, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function sky(c, W, H, cols) {
    var g = c.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, cols[0]); g.addColorStop(0.55, cols[1]); g.addColorStop(1, cols[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function moon(c, x, y) { glow(c, x, y, 110, '170,190,230', 0.28); circ(c, x, y, 26, '#d9dfe8'); circ(c, x - 8, y - 5, 6, '#c2cad8'); circ(c, x + 9, y + 8, 4, '#c2cad8'); }
  /* صف مباني مدمّرة مع تمرير بطيء */
  function skyline(c, W, seed, shift, base, minH, varH, col, winCol) {
    var r = rng(seed), x = -120 - shift;
    while (x < W + 120) {
      var w = 60 + r() * 90, h = minH + r() * varH, top = base - h, broken = r() < 0.4;
      if (broken) poly(c, [x, base, x, top, x + w * 0.35, top - 14, x + w * 0.5, top + 26, x + w * 0.8, top + 4, x + w, top + 22, x + w, base], col);
      else { rect(c, x, top, w, h, col); if (r() < 0.5) rect(c, x + w * 0.3, top - 12, w * 0.25, 12, col); }
      for (var wy = top + 30; wy < base - 16; wy += 24) for (var wx = x + 10; wx < x + w - 14; wx += 20) {
        var q = r();
        if (q < 0.07 && winCol) rect(c, wx, wy, 8, 11, winCol); else if (q < 0.4) rect(c, wx, wy, 8, 11, 'rgba(0,0,0,.45)');
      }
      x += w + 4 + r() * 14;
    }
  }
  function road(c, W, H, col, line) {
    rect(c, 0, GY, W, H - GY, col);
    rect(c, 0, GY, W, 4, 'rgba(255,255,255,.08)');
    if (line) for (var x = 20; x < W; x += 110) rect(c, x, GY + 36, 54, 5, line);
    var r = rng(91); for (var i = 0; i < 46; i++) rect(c, r() * W, GY + 8 + r() * 110, 3 + r() * 9, 2 + r() * 3, 'rgba(255,255,255,.05)');
  }
  function wreck(c, x, y, s, col) {
    poly(c, [x, y - 8 * s, x + 6 * s, y - 34 * s, x + 34 * s, y - 36 * s, x + 50 * s, y - 62 * s, x + 108 * s, y - 60 * s, x + 128 * s, y - 34 * s, x + 158 * s, y - 28 * s, x + 162 * s, y - 8 * s], col);
    poly(c, [x + 54 * s, y - 56 * s, x + 78 * s, y - 56 * s, x + 78 * s, y - 37 * s, x + 42 * s, y - 37 * s], '#1b2630');
    poly(c, [x + 84 * s, y - 56 * s, x + 105 * s, y - 55 * s, x + 118 * s, y - 37 * s, x + 84 * s, y - 37 * s], '#1b2630');
    [34, 126].forEach(function (wx) { circ(c, x + wx * s, y - 8 * s, 15 * s, '#050608'); circ(c, x + wx * s, y - 8 * s, 6 * s, '#3a3f45'); });
  }
  function flames(c, x, y, s, t) {
    glow(c, x, y - 20 * s, 130 * s, '255,120,30', 0.45);
    for (var i = 0; i < 7; i++) {
      var fx = x + (i - 3) * 11 * s, h = (26 + 20 * Math.abs(Math.sin(t * 6 + i * 2.1))) * s;
      poly(c, [fx - 9 * s, y, fx + Math.sin(t * 9 + i) * 5 * s, y - h, fx + 9 * s, y], i % 2 ? '#ff7a1c' : '#ffb13a');
    }
  }
  function sign(c, x, y, w, txt, bg, fg) {
    rect(c, x - w / 2, y, w, 34, bg); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; c.strokeRect(x - w / 2 + 3, y + 3, w - 6, 28);
    c.fillStyle = fg; c.font = 'bold 19px Cairo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.fillText(txt, x, y + 18, w - 12); c.direction = 'ltr'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  }
  function lamp(c, x, t, off) {
    rect(c, x, GY - 190, 6, 190, '#0a0c10'); rect(c, x - 30, GY - 192, 36, 7, '#0a0c10');
    var on = !off && Math.sin(t * 23 + x) < 0.93;
    if (on) { glow(c, x - 26, GY - 182, 80, '255,210,130', 0.45); poly(c, [x - 34, GY - 184, x - 18, GY - 184, x + 34, GY, x - 86, GY], 'rgba(255,210,130,.07)'); }
    rect(c, x - 34, GY - 185, 16, 5, on ? '#ffe2a8' : '#333');
  }
  function zombies(c, W, t, n, seed) {
    var r = rng(seed);
    for (var i = 0; i < n; i++) {
      var x = ((r() * W) + t * (4 + r() * 6)) % W, s = 0.95 + r() * 0.25, y = GY - 3, b = Math.sin(t * 2.4 + i) * 2, col = '#4f6b4a';
      circ(c, x + 6 * s, y - 76 * s + b, 10 * s, col);
      poly(c, [x - 9 * s, y - 68 * s + b, x + 12 * s, y - 66 * s + b, x + 8 * s, y - 32 * s, x - 9 * s, y - 32 * s], col);
      rect(c, x - 8 * s, y - 34 * s, 6 * s, 34 * s, col); rect(c, x + 3 * s, y - 34 * s, 6 * s, 34 * s, col);
      rect(c, x + 6 * s, y - 62 * s + b, 26 * s, 5 * s, col);
      circ(c, x + 10 * s, y - 77 * s + b, 1.6, '#ff6a3a');
    }
  }
  function hospitalFacade(c, x, t) {
    rect(c, x, GY - 250, 190, 250, '#7f93a8'); rect(c, x, GY - 258, 190, 10, '#a8bacd');
    for (var wy = 0; wy < 4; wy++) for (var wx = 0; wx < 4; wx++) rect(c, x + 16 + wx * 44, GY - 226 + wy * 40, 28, 24, (wx + wy * 3) % 7 === 2 ? '#c9a75a' : '#10151b');
    rect(c, x + 76, GY - 300, 40, 40, '#d8d5cc'); rect(c, x + 91, GY - 294, 10, 28, '#c0281f'); rect(c, x + 82, GY - 285, 28, 10, '#c0281f');
    rect(c, x + 62, GY - 72, 66, 72, '#07090c');
  }

  /* ---------- الوجهات ---------- */
  var DRAW = {
    /* المستشفى ← شوارع المدينة */
    hospital: function (c, W, H, t, gx) {
      sky(c, W, H, ['#2c3f7a', '#9a5a7c', '#ffa25c']); moon(c, W * 0.6, 118);
      skyline(c, W, 11, t * 3, GY, 110, 120, '#7a4a6a', '#ffd98a');
      skyline(c, W, 29, t * 8, GY, 60, 90, '#42304c', '#ffc368');
      road(c, W, H, '#4a4a58', '#f2d25a');
      wreck(c, W * 0.42, GY - 2, 1, '#b0392e'); flames(c, W * 0.42 + 138, GY - 30, 0.7, t);
      lamp(c, gx - 60, t); lamp(c, gx + 190, t + 2);
      sign(c, gx + 70, GY - 150, 190, 'شوارع المدينة', '#1f5b45', '#f1efe6'); rect(c, gx + 68, GY - 116, 5, 116, '#0a0c10');
      zombies(c, W, t, 4, 5);
      hospitalFacade(c, -70, t);
    },
    /* الشوارع ← محطة الوقود */
    streets: function (c, W, H, t, gx) {
      sky(c, W, H, ['#1d3568', '#4a5c94', '#e08a5a']); moon(c, W * 0.2, 112);
      skyline(c, W, 41, t * 3, GY, 60, 110, '#384070', '#ffd98a');
      road(c, W, H, '#474a57', null);
      var sx = gx - 130;
      glow(c, sx + 170, GY - 100, 260, '255,200,120', 0.26);
      rect(c, sx, GY - 200, 340, 34, '#b7372b'); rect(c, sx, GY - 168, 340, 6, '#f0e3c0');
      sign(c, sx + 170, GY - 200, 200, 'محطة الوقود', '#8e261d', '#fff1d0');
      [30, 304].forEach(function (p) { rect(c, sx + p, GY - 162, 10, 162, '#8b8f96'); });
      [80, 180].forEach(function (p) {
        rect(c, sx + p, GY - 70, 38, 70, '#c9c2ae'); rect(c, sx + p + 6, GY - 62, 26, 20, '#16241c'); rect(c, sx + p + 6, GY - 34, 26, 6, '#b7372b');
        c.strokeStyle = '#0a0a0a'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx + p + 38, GY - 48); c.quadraticCurveTo(sx + p + 62, GY - 30, sx + p + 40, GY - 8); c.stroke();
      });
      rect(c, W * 0.3, GY - 84, 150, 76, '#7a95a6'); rect(c, W * 0.3 + 150, GY - 62, 50, 54, '#56707f');
      [24, 70, 176].forEach(function (p) { circ(c, W * 0.3 + p, GY - 6, 14, '#050608'); });
      flames(c, W * 0.3 + 60, GY - 82, 1.1, t);
      lamp(c, W * 0.12, t);
      zombies(c, W, t, 3, 17);
    },
    /* محطة الوقود ← الأنفاق */
    gas: function (c, W, H, t, gx) {
      sky(c, W, H, ['#14325c', '#2f6488', '#86b8c4']); moon(c, W * 0.38, 116);
      skyline(c, W, 53, t * 3, GY, 90, 120, '#2c4a6a', '#d4f0ff');
      road(c, W, H, '#3f4a56', null);
      var x = gx - 60;
      rect(c, x, GY - 210, 260, 210, '#8a909c'); rect(c, x - 16, GY - 226, 292, 20, '#b4bac4');
      for (var by = GY - 196; by < GY; by += 18) rect(c, x, by, 260, 2, 'rgba(0,0,0,.3)');
      c.fillStyle = '#030406'; c.beginPath(); c.moveTo(x + 40, GY); c.lineTo(x + 40, GY - 100); c.arc(x + 130, GY - 100, 90, Math.PI, 0); c.lineTo(x + 220, GY); c.fill();
      for (var s = 0; s < 6; s++) rect(c, x + 52 + s * 10, GY - 10 - s * 12, 156 - s * 20, 4, 'rgba(120,200,255,' + (0.3 - s * 0.045) + ')');
      glow(c, x + 130, GY - 70, 110, '110,190,255', 0.2 + 0.08 * Math.sin(t * 7));
      sign(c, x + 130, GY - 216, 210, 'محطة الميناء', '#1d3f73', '#eef3ff');
      lamp(c, W * 0.2, t); wreck(c, W * 0.34, GY - 2, 0.85, '#d8a23a');
    },
    /* الأنفاق ← الشارع الرئيسي (طلوع الفجر) */
    tunnels: function (c, W, H, t, gx) {
      sky(c, W, H, ['#4f74c4', '#e08a96', '#ffd27a']);
      glow(c, W * 0.55, GY - 70, 280, '255,215,140', 0.75); circ(c, W * 0.55, GY - 70, 38, '#ffe1a0');
      skyline(c, W, 67, t * 3, GY, 130, 150, '#a06a82', '#fff0b8');
      skyline(c, W, 71, t * 8, GY, 70, 110, '#5c4266', null);
      road(c, W, H, '#575262', '#ffe070');
      var bx = gx - 40;
      rect(c, bx, GY - 108, 240, 92, '#a4552a'); rect(c, bx, GY - 108, 240, 10, '#c97a42');
      for (var i = 0; i < 6; i++) rect(c, bx + 14 + i * 37, GY - 90, 28, 32, i === 2 ? '#0a0c10' : '#27333f');
      [44, 190].forEach(function (p) { circ(c, bx + p, GY - 14, 17, '#060709'); circ(c, bx + p, GY - 14, 7, '#444a52'); });
      sign(c, gx + 80, GY - 190, 200, 'الشارع الرئيسي', '#22262e', '#ffd98a');
      rect(c, gx - 2, GY - 156, 5, 48, '#0a0c10'); rect(c, gx + 160, GY - 156, 5, 48, '#0a0c10');
      /* مخرج النفق خلف آدم */
      rect(c, -30, GY - 130, 170, 130, '#33343c'); rect(c, -30, GY - 142, 184, 14, '#4d4f59');
      rect(c, 20, GY - 108, 96, 108, '#05060a');
      for (var b = 0; b < 5; b++) { var yy = ((t * 9 + b * 47) % 90); circ(c, W * 0.2 + b * 90 + yy, 120 + b * 17 + Math.sin(t * 3 + b) * 6, 2, '#1a1420'); }
    },
    /* الشارع الرئيسي ← المدرسة القديمة */
    mainst: function (c, W, H, t, gx) {
      sky(c, W, H, ['#22356b', '#6a5a96', '#e8907a']); moon(c, W * 0.16, 108);
      skyline(c, W, 83, t * 3, GY, 40, 80, '#3a3766', null);
      road(c, W, H, '#474653', null);
      var x = gx - 190;
      rect(c, x, GY - 200, 420, 200, '#b8664a'); poly(c, [x - 14, GY - 200, x + 210, GY - 276, x + 434, GY - 200], '#7e3f31');
      for (var wy = 0; wy < 3; wy++) for (var wx = 0; wx < 8; wx++) if (!(wy === 2 && wx > 2 && wx < 5)) {
        var wxx = x + 20 + wx * 49, wyy = GY - 180 + wy * 56, lit = wx === 6 && wy === 0 && Math.sin(t * 5) < 0.8;
        rect(c, wxx, wyy, 30, 36, lit ? '#e6bc66' : '#11151c'); rect(c, wxx + 14, wyy, 2, 36, '#2c1d18');
      }
      circ(c, x + 210, GY - 228, 20, '#d8d0b8'); c.strokeStyle = '#222'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 210, GY - 228); c.lineTo(x + 210, GY - 242); c.moveTo(x + 210, GY - 228); c.lineTo(x + 220, GY - 224); c.stroke();
      rect(c, x + 170, GY - 86, 80, 86, '#160e0c'); rect(c, x + 208, GY - 86, 3, 86, '#7e3f31');
      sign(c, x + 210, GY - 124, 200, 'المدرسة القديمة', '#1d2a22', '#e8dfc4');
      for (var f = 0; f < W; f += 26) { if (f > gx - 20 && f < gx + 70) continue; rect(c, f, GY - 46, 5, 46, '#07090c'); poly(c, [f - 1, GY - 46, f + 2.5, GY - 55, f + 6, GY - 46], '#07090c'); }
      rect(c, 0, GY - 36, gx - 20, 4, '#07090c'); rect(c, gx + 72, GY - 36, W, 4, '#07090c');
      zombies(c, W, t, 2, 23);
    },
    /* المدرسة ← القبو الأخير */
    school: function (c, W, H, t, gx) {
      rect(c, 0, 0, W, H, '#4a3c36');
      for (var by = 70; by < GY; by += 30) for (var bx = (by / 30) % 2 ? -40 : 0; bx < W; bx += 80) rect(c, bx, by, 76, 26, '#6e5750');
      road(c, W, H, '#443833', null);
      rect(c, 0, 92, W, 12, '#3a3330'); for (var p = 60; p < W; p += 240) { rect(c, p, 86, 16, 24, '#4a4240'); }
      var x = gx - 20;
      glow(c, x + 80, GY - 70, 260, '255,190,100', 0.5);
      rect(c, x, GY - 180, 170, 180, '#4a3426'); rect(c, x + 12, GY - 168, 146, 168, '#f0bd6e');
      poly(c, [x + 12, GY - 168, x + 60, GY - 150, x + 60, GY, x + 12, GY], '#3a271c');
      [[88, 1], [118, 0.78], [142, 0.9]].forEach(function (k, i) {
        var px = x + k[0], s = k[1], b = Math.sin(t * 2 + i) * 1.5;
        circ(c, px, GY - 82 * s + b, 11 * s, '#3b2416'); rect(c, px - 11 * s, GY - 70 * s + b, 22 * s, 42 * s, '#3b2416'); rect(c, px - 9 * s, GY - 30 * s, 7 * s, 30 * s, '#3b2416'); rect(c, px + 2 * s, GY - 30 * s, 7 * s, 30 * s, '#3b2416');
      });
      sign(c, x + 85, GY - 224, 180, 'القبو الأخير', '#2a1c14', '#ffd98a');
      var r = rng(7); c.fillStyle = 'rgba(232,225,205,.55)'; c.font = 'bold 24px "Aref Ruqaa", serif'; c.textAlign = 'center'; c.direction = 'rtl';
      c.fillText('نحن هنا', W * 0.3, GY - 130); c.direction = 'ltr'; c.textAlign = 'left';
      for (var cr = 0; cr < 3; cr++) rect(c, W * 0.14 + cr * 44 + r() * 8, GY - 40 - (cr % 2) * 8, 40, 40 + (cr % 2) * 8, '#4a3320');
    }
  };

  /* عنوان كبير: من أين وإلى أين */
  function header(c, W, from) {
    rect(c, 0, 0, W, 92, '#0b0d14'); rect(c, 0, 92, W, 3, '#e0b64a');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.font = 'bold 38px Cairo, sans-serif';
    c.fillStyle = '#c9c4b8'; c.fillText(STOPS[from], W / 2 + 230, 40, 300);
    c.fillStyle = '#ffd15c'; c.fillText(STOPS[from + 1], W / 2 - 230, 40, 300);
    c.fillText('←', W / 2, 40);
    var n = STOPS.length;
    for (var i = 0; i < n; i++) rect(c, W / 2 + (n / 2 - 1 - i) * 46 + 4, 72, 38, 8, i <= from ? '#e0b64a' : (i === from + 1 ? '#e0443a' : '#3a3d48'));
    c.direction = 'ltr'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }

  SC.draw = function (c, W, H, key, t) {
    if (!DRAW[key]) key = 'hospital';
    var gx = W * 0.68, wp = LH.clamp((t - 0.8) / 5, 0, 1), e = wp * wp * (3 - 2 * wp) * 0.35 + wp * 0.65;
    c.save();
    DRAW[key](c, W, H, t, gx);
    /* آدم يمشي نحو وجهته */
    var x = W * 0.11 + (gx + 70 - W * 0.11) * e, alpha = wp > 0.88 ? Math.max(0, 1 - (wp - 0.88) / 0.12) : 1;
    c.fillStyle = 'rgba(0,0,0,' + 0.45 * alpha + ')'; c.beginPath(); c.ellipse(x, GY + 3, 36, 7, 0, 0, 7); c.fill();
    c.globalAlpha = alpha;
    LH.chars.rig(c, x, GY, { style: 'adam', pal: LH.chars.PAL_ADAM, face: 1, t: t, phase: t * 5.2, speed: wp > 0 && wp < 1 ? 0.55 : 0, arms: 'idle', kneePads: true, scale: 2.1 });
    c.globalAlpha = 1;
    header(c, W, ORDER[key]);
    c.restore();
  };
})();

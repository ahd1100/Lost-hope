/* ============================================================
   LAST HOPE — chars.js
   رسم الشخصيات: هيكل عظمي برمجي (IK للأرجل والأذرع)، مشية مرتبطة
   بالمسافة المقطوعة، ملابس وتفاصيل، زومبي متنوعون، زعماء.
   ============================================================ */
(function () {
  'use strict';
  var C = LH.chars = {};
  var G = LH.GROUND;
  var PI = Math.PI;

  /* ---------- ألوان ---------- */
  var hexCache = {};
  function parse(h) {
    if (hexCache[h]) return hexCache[h];
    var v = h.charAt(0) === '#' ? h.slice(1) : h;
    if (v.length === 3) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
    return (hexCache[h] = [parseInt(v.substr(0, 2), 16), parseInt(v.substr(2, 2), 16), parseInt(v.substr(4, 2), 16)]);
  }
  function mix(a, b, t) {
    var A = parse(a), B = parse(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }
  function dk(h, t) { return mix(h, '#000000', t); }
  function lt(h, t) { return mix(h, '#ffffff', t); }

  /* ---------- هندسة ---------- */
  function ik(hx, hy, fx, fy, l1, l2, dirS) {
    var dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 0.01;
    d = Math.min(d, l1 + l2 - 0.05);
    var a = Math.atan2(dy, dx), cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    var A = Math.acos(LH.clamp(cosA, -1, 1)), ang = a + dirS * A;
    var kx = hx + Math.cos(ang) * l1, ky = hy + Math.sin(ang) * l1;
    var ex = hx + (fx - hx) * (d / (Math.hypot(dx, dy) || 1)), ey = hy + (fy - hy) * (d / (Math.hypot(dx, dy) || 1));
    return [kx, ky, ex, ey];
  }
  function bone(c, x1, y1, x2, y2, w, col, outline) {
    c.lineCap = 'round';
    if (outline) { c.strokeStyle = outline; c.lineWidth = w + 2.4; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function bone2(c, x1, y1, kx, ky, x2, y2, w, col, outline) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (outline) { c.strokeStyle = outline; c.lineWidth = w + 2.4; c.beginPath(); c.moveTo(x1, y1); c.lineTo(kx, ky); c.lineTo(x2, y2); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(kx, ky); c.lineTo(x2, y2); c.stroke();
  }
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }

  /* ---------- الأسلحة في اليد ---------- */
  function weapon(c, w, hx, hy, ang, o) {
    c.save(); c.translate(hx, hy); c.rotate(ang);
    switch (w) {
      case 'knife':
        c.fillStyle = '#2a1d14'; c.fillRect(-5, -1.8, 8, 3.6);
        c.fillStyle = '#6b6f73'; c.fillRect(3, -3.2, 2, 6.4);
        c.fillStyle = '#c9ced2'; c.beginPath(); c.moveTo(5, -2.4); c.lineTo(20, -0.4); c.lineTo(5, 2.4); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(6, -1.5, 11, 0.9);
        break;
      case 'vsword':
        c.fillStyle = '#1d1410'; c.fillRect(-7, -1.9, 10, 3.8);
        c.fillStyle = '#7a6a2a'; c.fillRect(-9, -2.4, 3, 4.8);
        c.fillStyle = '#3b4a2c'; c.beginPath(); c.moveTo(3, -7); c.lineTo(7, -3); c.lineTo(7, 3); c.lineTo(3, 7); c.closePath(); c.fill();
        c.fillStyle = 'rgba(90,255,90,0.25)'; c.beginPath(); c.ellipse(23, 0, 21, 6.5, 0, 0, 7); c.fill();
        c.fillStyle = '#8fa39a'; c.beginPath(); c.moveTo(7, -3); c.lineTo(35, -2.6); c.lineTo(43, 0); c.lineTo(35, 2.6); c.lineTo(7, 3); c.closePath(); c.fill();
        c.fillStyle = '#4ee04e'; c.fillRect(8, -0.7, 27, 1.4);
        c.beginPath(); c.arc(30, 4.5 + (Date.now() % 900) / 150, 1.4, 0, 7); c.fill();
        break;
      case 'pipe':
        c.fillStyle = '#5d6468'; c.fillRect(-8, -2.4, 40, 4.8);
        c.fillStyle = '#9aa1a6'; c.fillRect(-8, -2.4, 40, 1.5);
        c.fillStyle = '#4a2a1a'; c.fillRect(30, -3, 4, 6);
        break;
      case 'pistol':
        c.fillStyle = '#17191b'; c.fillRect(-3, -3.5, 17, 5.5); c.fillRect(-2, 1, 5, 8);
        c.fillStyle = '#34383c'; c.fillRect(10, -3, 8, 3); c.fillStyle = '#5b6064'; c.fillRect(-2, -3.4, 14, 1);
        break;
      case 'shotgun':
        c.fillStyle = '#17191b'; c.fillRect(-2, -3, 40, 3.4); c.fillStyle = '#2d3033'; c.fillRect(2, 0, 28, 2.4);
        c.fillStyle = '#6a4528'; c.beginPath(); c.moveTo(-18, -2); c.lineTo(-2, -3.5); c.lineTo(0, 4); c.lineTo(-14, 7); c.closePath(); c.fill();
        c.fillStyle = '#4a3320'; c.fillRect(10, 1.5, 12, 3.4);
        break;
      case 'bottle': case 'molotov':
        c.fillStyle = '#3f7a4f'; c.fillRect(-2, -4.5, 12, 9); c.fillRect(9, -2.4, 9, 4.8);
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-1, -3.8, 10, 1.4);
        if (w === 'molotov') {
          c.fillStyle = '#d8d0b8'; c.fillRect(17, -1.4, 5, 2.8);
          var fl = 0.7 + Math.random() * 0.5; c.fillStyle = 'rgba(255,170,40,0.95)'; c.beginPath(); c.ellipse(24, -1, 6 * fl, 4 * fl, 0, 0, 7); c.fill();
          c.fillStyle = 'rgba(255,240,150,0.9)'; c.beginPath(); c.ellipse(23, -1, 3 * fl, 2 * fl, 0, 0, 7); c.fill();
        }
        break;
    }
    if (o && o.muzzle && (w === 'pistol' || w === 'shotgun')) {
      var mx = w === 'shotgun' ? 40 : 19, mg = c.createRadialGradient(mx, -1, 0, mx, -1, 26);
      mg.addColorStop(0, 'rgba(255,240,170,0.98)'); mg.addColorStop(0.4, 'rgba(255,170,60,0.7)'); mg.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = mg; c.fillRect(mx - 26, -27, 52, 52);
    }
    c.restore();
  }

  /* ---------- الهيكل العام ---------- */
  function rig(c, x, y, o) {
    var sc = o.scale || 1, fv = o.face === undefined ? 1 : o.face, pal = o.pal;
    var hit = o.hit > 0 ? Math.min(0.6, o.hit * 4) : 0, burn = o.burn > 0;
    function K(k) { var v = pal[k]; if (!v) return '#000'; if (hit) v = mix(v, '#ffffff', hit); else if (burn) v = mix(v, '#ff8a2a', 0.3); return v; }
    c.save(); c.translate(x, y); c.scale(fv * sc, sc);
    if (o.rot) c.rotate(o.rot);
    ell(c, 0, 0, 21 * (o.wide || 1), 4.2, 'rgba(0,0,0,0.42)');
    var cr = o.crouch || 0, sp = o.speed || 0, ph = o.phase || 0, t = o.t || 0, as = o.armScale || 1;
    var legL = o.legLen || 20, torsoL = o.torso || 28;
    var hipY = -(legL * 2 - 2) + cr * 14, bob = Math.abs(Math.sin(ph)) * 2.2 * sp;
    var lean = (o.lean || 0) * 8 + cr * 6 + (o.hunch || 0) + (o.leanAdd || 0);
    hipY -= bob * 0.7; if (o.squash) hipY += o.squash * 5;
    var shY = hipY - torsoL * (1 - cr * 0.08) + (o.squash ? o.squash * 3 : 0);
    var stride = o.stride != null ? o.stride : 22 * sp, lift = o.lift != null ? o.lift : 11 * sp;
    var out = o.outline || 'rgba(0,0,0,0.75)';
    var sway = o.sway || 0;

    /* حقيبة الظهر / عناصر خلفية */
    if (o.style === 'adam') {
      c.save(); c.translate(lean - 9, shY + 12); c.rotate(-0.1 + lean * 0.01);
      c.fillStyle = '#233229'; c.fillRect(-7, -4, 13, 21); c.fillStyle = '#16211a'; c.fillRect(-7, 9, 13, 8);
      c.fillStyle = '#c9c4b0'; c.fillRect(-2, 1, 4, 1.6); c.fillRect(-0.8, -0.3, 1.6, 5);
      c.restore();
    }
    if (o.longHair) {
      c.fillStyle = K('hair'); c.beginPath(); var hx0 = lean + 2, hy0 = shY - 12;
      c.moveTo(hx0 - 4, hy0 - 8); c.quadraticCurveTo(hx0 - 20, hy0 + 8, hx0 - 12 - Math.sin(t * 3) * 3, shY + 20); c.lineTo(hx0 - 2, shY + 6); c.lineTo(hx0 + 4, hy0); c.fill();
    }

    /* الساقان */
    var legs = [1, 0];
    legs.forEach(function (k) {
      var p = ph + (k ? PI : 0), fx = Math.sin(p) * stride, fy = -Math.max(0, Math.cos(p)) * lift;
      if (o.air) { fx = k ? -7 : 9; fy = k ? -8 : -16; }
      if (o.drag && k === 1) { fx = Math.sin(p) * stride * 0.45; fy = -Math.max(0, Math.cos(p)) * 2; }
      if (cr > 0.3 && sp < 0.1) { fx = k ? -5 : 8; fy = 0; }
      var pk = ik(0, hipY, fx, fy, legL, legL, -1);
      var pc = k ? dk(K('pants'), 0.28) : K('pants');
      bone2(c, 0, hipY, pk[0], pk[1], pk[2], pk[3] - 2, o.legW || 8.5, pc, out);
      if (o.torn && k === 0) { c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(pk[0] - 4, pk[1] + 6); c.lineTo(pk[0] + 4, pk[1] + 3); c.stroke(); }
      if (o.kneePads && k === 0) ell(c, pk[0] + 2, pk[1], 3.6, 4.2, '#161a22');
      var bc = k ? dk(K('boots'), 0.2) : K('boots');
      c.fillStyle = out; c.beginPath(); c.ellipse(fx + 3, fy - 1.6, 8, 4.4, 0, 0, 7); c.fill();
      c.fillStyle = bc; c.beginPath(); c.moveTo(fx - 4, fy - 7); c.lineTo(fx + 3, fy - 7); c.lineTo(fx + 11, fy - 2.4); c.lineTo(fx + 11, fy); c.lineTo(fx - 5, fy); c.closePath(); c.fill();
    });

    /* أهداف اليدين */
    var S = { x: lean, y: shY + 3 };
    var hn, hf, m = o.arms || 'idle';
    var aSw = Math.sin(ph + PI) * 10 * sp, aSf = Math.sin(ph) * 10 * sp;
    if (m === 'idle') { hn = [S.x + 2 + aSw, S.y + 24 - sp * 2]; hf = [S.x - 2 + aSf, S.y + 24 - sp * 2]; }
    else if (m === 'hang') { hn = [S.x + 4 + Math.sin(t * 1.7) * 2 + aSw * 0.4, S.y + 25]; hf = [S.x - 1 + Math.sin(t * 1.3) * 2 + aSf * 0.4, S.y + 23]; }
    else if (m === 'reach') { hn = [S.x + 27 * as, S.y + 3 + Math.sin(t * 5) * 2]; hf = [S.x + 22 * as, S.y + 9 + Math.sin(t * 5 + 1) * 2]; }
    else if (m === 'run') { hn = [S.x + 10 + aSw * 1.3, S.y + 15 + Math.abs(aSw) * 0.3]; hf = [S.x + 6 + aSf * 1.3, S.y + 15 + Math.abs(aSf) * 0.3]; }
    else if (m === 'scream') { hn = [S.x + 9, S.y - 19]; hf = [S.x + 2, S.y - 16]; }
    else if (m === 'raise') { hn = [S.x + 10, S.y - 46 * as]; hf = [S.x - 6, S.y - 38 * as]; }
    else if (m === 'slam') { hn = [S.x + 24, S.y + 36]; hf = [S.x + 15, S.y + 38]; }
    else if (m === 'back') { hn = [S.x - 18, S.y + 14]; hf = [S.x - 14, S.y + 18]; }
    else if (m === 'weapon') {
      var wp = o.weapon, recoil = o.recoil ? 4 : 0, sw = o.swingP;
      if (sw != null && sw >= 0) {
        var e = sw * sw * (3 - 2 * sw), a = -2.5 + e * 3.3;
        hn = [S.x + Math.cos(a) * 25, S.y + 3 + Math.sin(a) * 25]; hf = [S.x + 4, S.y + 16];
      } else if (o.throwP != null && o.throwP >= 0) {
        var a2 = -2.6 + o.throwP * 2.9; hn = [S.x + Math.cos(a2) * 24, S.y + Math.sin(a2) * 24]; hf = [S.x + 4, S.y + 16];
      } else if (wp === 'pistol') { hn = [S.x + 25 - recoil, S.y + 9]; hf = [S.x + 20 - recoil, S.y + 11]; }
      else if (wp === 'shotgun') { hn = [S.x + 23 - recoil, S.y + 9]; hf = [S.x + 36 - recoil, S.y + 8]; }
      else if (sp > 0.75) { hn = [S.x + 11 + aSw, S.y + 16]; hf = [S.x + 6 + aSf, S.y + 16]; }
      else { hn = [S.x + 15, S.y + 15 + Math.sin(t * 2) * 0.6]; hf = [S.x + 7, S.y + 18]; }
    }
    if (o.handN) hn = [S.x + o.handN[0], S.y + o.handN[1]];
    if (o.handF) hf = [S.x + o.handF[0], S.y + o.handF[1]];
    var a1 = 15 * as, a2 = 14 * as;
    var sleeve = K('shirt'), skin = K('skin'), sleeveShort = o.shortSleeve;

    function arm(h, far) {
      var ak = ik(S.x, S.y, h[0], h[1], a1, a2, 1);
      var sc2 = far ? dk(sleeve, 0.3) : sleeve, sk2 = far ? dk(skin, 0.2) : skin;
      var aw = (far ? 5.4 : 6) * (o.armW || 1);
      if (o.bigArm && !far) aw = 13;
      bone(c, S.x, S.y, ak[0], ak[1], aw, sleeveShort ? sk2 : sc2, out);
      bone(c, ak[0], ak[1], ak[2], ak[3], aw * 0.88, sk2, out);
      if (sleeveShort === false) bone(c, S.x, S.y, ak[0], ak[1], aw, sc2);
      if (o.bigArm && !far) {
        c.fillStyle = K('bone'); for (var i = 0; i < 3; i++) { var bx = ak[0] - 4 + i * 6, by = ak[1] - 5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 2, by - 11 - i * 2); c.lineTo(bx + 5, by); c.fill(); }
        if (pal.vein) { c.strokeStyle = pal.vein; c.lineWidth = 1.6; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4); c.beginPath(); c.moveTo(S.x + 3, S.y + 2); c.lineTo(ak[0] + 1, ak[1] - 2); c.lineTo(ak[2] - 3, ak[3] - 1); c.stroke(); c.globalAlpha = 1; }
      }
      if (!far || true) { c.fillStyle = sk2; c.beginPath(); c.arc(ak[2], ak[3], o.bigArm && !far ? 9 : 3.4, 0, 7); c.fill(); }
      return ak;
    }
    var farArmK = arm(hf, true);

    /* الجذع */
    var tw = o.torsoW || 8;
    c.fillStyle = out; c.beginPath(); c.moveTo(-tw + 0.2 - 1.3, hipY + 4); c.lineTo(lean - tw - 1 - 1.3, shY - 1); c.lineTo(lean + tw + 1 + 1.3, shY - 1); c.lineTo(tw + 1.3, hipY + 4); c.closePath(); c.fill();
    c.fillStyle = K('shirt'); c.beginPath(); c.moveTo(-tw + 0.2, hipY + 3); c.lineTo(lean - tw - 1, shY); c.lineTo(lean + tw + 1, shY); c.lineTo(tw, hipY + 3); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-tw + 1.5, hipY); c.lineTo(lean - tw, shY + 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tw - 1, hipY); c.lineTo(lean + tw, shY + 2); c.stroke();
    function tp(f, side) { return [lean * f + side * (tw + (1 - f) * 0 + f), hipY + (shY - hipY) * f]; }
    if (o.style === 'adam') {
      [0.3, 0.64].forEach(function (f) { var a = tp(f, -1), b = tp(f, 1); c.strokeStyle = '#d9d3b8'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
      c.fillStyle = '#d9d3b8'; c.fillRect(lean - 3, shY + 1, 3, 4);
      c.fillStyle = '#12161c'; c.fillRect(-tw, hipY + 1, tw * 2, 3.4); c.fillStyle = '#9a8e6a'; c.fillRect(1, hipY + 1.2, 3.4, 3);
      c.fillStyle = '#16140f'; c.beginPath(); c.moveTo(-3, hipY + 3); c.lineTo(-1, hipY + 14); c.lineTo(2, hipY + 14); c.lineTo(3, hipY + 3); c.fill();
      c.fillStyle = '#7c2424'; c.beginPath(); c.moveTo(lean - 5, shY - 1); c.lineTo(lean + 2, shY - 6); c.lineTo(lean + 8, shY - 1); c.lineTo(lean + 2, shY + 3); c.fill();
    } else if (o.style === 'nurse') {
      c.fillStyle = '#b02424'; c.fillRect(lean * 0.6 + 1, shY + 6, 7, 2.2); c.fillRect(lean * 0.6 + 3.4, shY + 3.6, 2.2, 7);
      c.fillStyle = 'rgba(110,20,20,0.55)'; c.beginPath(); c.ellipse(1, hipY + 7, 6, 8, 0, 0, 7); c.fill();
    } else if (o.style === 'trader') {
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-tw, hipY - 6, tw * 2, 4); c.fillStyle = '#7a6a4a'; c.fillRect(-tw + 1, shY + 12, 5, 6);
    } else if (o.torn !== undefined || o.style === 'zombie') {
      c.fillStyle = 'rgba(95,10,10,0.75)'; c.beginPath(); c.ellipse(lean * 0.4 + 2, shY + 14, 4.5, 6.2, 0.2, 0, 7); c.fill();
      c.strokeStyle = 'rgba(215,205,185,0.75)'; c.lineWidth = 1.1; for (var rb = 0; rb < 3; rb++) { c.beginPath(); c.moveTo(lean * 0.4 - 1, shY + 9 + rb * 3.2); c.lineTo(lean * 0.4 + 6, shY + 10 + rb * 3.2); c.stroke(); }
      c.fillStyle = K('shirt'); c.beginPath(); c.moveTo(-tw + 0.2, hipY + 3); var zx = -tw + 0.2;
      for (var zz = 0; zz < 5; zz++) { zx += (tw * 2) / 5; c.lineTo(zx, hipY + 3 + (zz % 2 ? 0 : 5 + (zz * 3) % 4)); } c.lineTo(tw, hipY + 3); c.lineTo(tw, hipY - 3); c.lineTo(-tw, hipY - 3); c.fill();
      if (o.blood) { c.fillStyle = 'rgba(90,8,8,0.55)'; c.fillRect(lean - 7, shY + 6, 6, 11); c.fillRect(-4, hipY - 5, 4, 7); }
    }
    if (o.vest) { c.fillStyle = o.vest; c.beginPath(); c.moveTo(-tw + 1, hipY + 1); c.lineTo(lean - tw, shY + 1); c.lineTo(lean + tw, shY + 1); c.lineTo(tw - 1, hipY + 1); c.fill(); c.fillStyle = '#b8a038'; c.fillRect(lean * 0.5 + 2, shY + 7, 4, 4); }

    /* الرأس */
    var hx = lean + 2 + (o.headDX || 0), hy = shY - 12 + (o.headDY || 0), hr = 8.6 * (o.headScale || 1);
    var tilt = (o.headTilt || 0);
    bone(c, lean, shY, hx - 1, hy + 4, 4.5, dk(skin, 0.15));
    c.save(); c.translate(hx, hy); c.rotate(tilt);
    c.fillStyle = out; c.beginPath(); c.arc(0, 0, hr + 1.3, 0, 7); c.fill();
    c.fillStyle = skin; c.beginPath(); c.arc(0, 0, hr, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.arc(-1.5, 1.5, hr, 0.5, PI * 1.2); c.fill();
    if (o.style === 'adam' || o.style === 'nurse' || o.style === 'trader') {
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(-1, hr * 0.25, hr * 0.95, hr * 0.7);
      c.fillStyle = '#f4f0e6'; c.beginPath(); c.ellipse(hr * 0.42, -1.2, 2.2, 1.7, 0, 0, 7); c.fill();
      c.fillStyle = '#14100c'; c.beginPath(); c.arc(hr * 0.5, -1.2, 1.1, 0, 7); c.fill();
      c.strokeStyle = K('hair'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(hr * 0.12, -4.2); c.lineTo(hr * 0.78, -3.8 - (o.brow || 0)); c.stroke();
      c.fillStyle = dk(skin, 0.15); c.beginPath(); c.moveTo(hr * 0.9, -0.5); c.lineTo(hr * 1.2, 2.2); c.lineTo(hr * 0.8, 2.4); c.fill();
      c.strokeStyle = 'rgba(60,20,16,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(hr * 0.4, 5.2); c.lineTo(hr * 0.85, 5); c.stroke();
      ell(c, -1.5, 1, 1.5, 2.2, dk(skin, 0.2));
      if (o.style === 'adam') {
        c.fillStyle = K('hair'); c.beginPath(); c.arc(-0.5, -0.8, hr + 0.8, PI * 0.98, PI * 1.98); c.lineTo(hr * 0.85, -4.6); c.lineTo(hr * 0.2, -2.6); c.lineTo(-hr * 0.7, -1); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(hr * 0.15, hr * 0.5, hr * 0.7, 3);
      } else if (o.style === 'nurse') {
        c.fillStyle = K('hair'); c.beginPath(); c.arc(-0.5, -0.8, hr + 0.8, PI * 0.9, PI * 2); c.fill(); ell(c, -hr - 3, -2, 4.4, 4.4, K('hair'));
      } else {
        c.fillStyle = '#3b3328'; c.beginPath(); c.arc(0, -1, hr + 1.4, PI * 1.0, PI * 2); c.fill(); c.fillStyle = '#2a2018'; c.fillRect(hr * 0.1, 3, hr * 0.9, 6);
      }
    } else {
      /* وجه زومبي */
      ell(c, hr * 0.38, -1.5, 3.1, 2.9, '#0b0505'); ell(c, -hr * 0.22, -1.2, 2.4, 2.3, '#0b0505');
      c.fillStyle = 'rgba(210,225,190,0.9)'; c.beginPath(); c.arc(hr * 0.42, -1.5, 1.1, 0, 7); c.fill();
      c.strokeStyle = 'rgba(30,12,8,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hr * 0.1, -5.4); c.lineTo(hr * 0.8, -4); c.stroke();
      var jaw = o.jaw == null ? 0.4 : o.jaw;
      c.fillStyle = '#120505'; c.beginPath(); c.ellipse(hr * 0.5, 4.6 + jaw * 2, 3.6, 1.4 + jaw * 4, 0, 0, 7); c.fill();
      c.fillStyle = '#d9d0b0'; for (var tz = 0; tz < 3; tz++) c.fillRect(hr * 0.5 - 2.5 + tz * 2.2, 3.2 + jaw * 0.6, 1.3, 1.8);
      c.fillStyle = 'rgba(100,10,10,0.7)'; c.fillRect(hr * 0.3, 6.5 + jaw * 3, 2, 4 + jaw * 3);
      if (o.scar) { c.strokeStyle = 'rgba(80,30,26,0.85)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3, -6); c.lineTo(3, 4); c.stroke(); }
      if (o.hairTufts) { c.strokeStyle = K('hair'); c.lineWidth = 1.2; for (var hs = 0; hs < 5; hs++) { c.beginPath(); c.moveTo(-5 + hs * 2.4, -hr + 1); c.lineTo(-7 + hs * 2.6 + Math.sin(t * 2 + hs), -hr - 4); c.stroke(); } }
      if (o.longHairFront) { c.fillStyle = K('hair'); c.beginPath(); c.arc(0, -1, hr + 1.2, PI * 0.95, PI * 2.05); c.lineTo(hr * 0.9, hr * 0.9); c.lineTo(-hr, hr * 0.7); c.fill(); }
    }
    c.restore();
    if (o.helmet) { c.fillStyle = o.helmet; c.beginPath(); c.arc(hx, hy - 1, hr + 1.4, PI * 1.02, PI * 1.98); c.fill(); }

    /* الذراع القريبة + السلاح */
    var nearK = arm(hn, false);
    if (m === 'weapon' && o.weapon) {
      var ang = Math.atan2(hn[1] - nearK[1], hn[0] - nearK[0]);
      if (o.weapon === 'pistol' || o.weapon === 'shotgun') ang = -(o.recoil ? 0.12 : 0.02);
      if ((o.weapon === 'bottle' || o.weapon === 'molotov') && o.throwP == null) ang = -0.6;
      if (o.swingP != null && o.swingP >= 0 && (o.weapon === 'knife' || o.weapon === 'pipe' || o.weapon === 'vsword')) {
        c.strokeStyle = o.weapon === 'vsword' ? 'rgba(110,255,110,0.45)' : 'rgba(235,240,245,0.28)'; c.lineWidth = 3; c.beginPath(); c.arc(S.x, S.y + 3, 26, -2.5, -2.5 + (o.swingP * o.swingP * (3 - 2 * o.swingP)) * 3.3); c.stroke();
      }
      weapon(c, o.weapon, hn[0], hn[1], ang, o);
    } else if (o.hold) {
      o.hold(c, hn[0], hn[1]);
    }
    if (o.burn) { for (var fi = 0; fi < 3; fi++) { var fx2 = lean + (fi - 1) * 6 + Math.sin(t * 20 + fi) * 2, fy2 = shY + 6 - Math.abs(Math.sin(t * 14 + fi * 2)) * 12; c.fillStyle = 'rgba(255,' + (140 + fi * 30) + ',40,0.75)'; c.beginPath(); c.ellipse(fx2, fy2 + 10, 3.4, 8, 0, 0, 7); c.fill(); } }
    var eyeX = hx + 3.5, eyeY = hy - 1.4;
    c.restore();
    return { x: x + fv * sc * eyeX, y: y + sc * eyeY };
  }
  C.rig = rig;

  /* ---------- آدم والشخصيات البشرية ---------- */
  var PAL_ADAM = { skin: '#c9a27e', hair: '#1c130d', shirt: '#7a2222', pants: '#1f2a3a', boots: '#101216' };
  C.PAL_ADAM = PAL_ADAM;
  C.adam = function (c, P, S, wpn, t, state) {
    var o = {
      style: 'adam', pal: PAL_ADAM, face: Math.sin(P.faceVis * Math.PI / 2), t: t, phase: P.phase, speed: P.ground ? Math.min(1, Math.abs(P.vx) / 255) : 0,
      crouch: P.crouch ? 1 : 0, lean: P.lean, arms: 'weapon', weapon: wpn, recoil: P.recoil > 0.07, muzzle: P.flash > 0,
      hit: P.hurtFlash > 0 ? P.hurtFlash : 0, burn: P.burn > 0, air: !P.ground, kneePads: true, squash: (P.landT > 0 ? P.landT * 3 : 0) + (P.turnT > 0 ? 0.35 * Math.sin((1 - P.turnT / 0.36) * Math.PI) : 0),
      brow: S.hp < 30 ? 1.5 : 0
    };
    if (P.swing > 0 && P.swingDur) o.swingP = 1 - P.swing / P.swingDur;
    if (P.throwAnim > 0) o.throwP = 1 - P.throwAnim / 0.3;
    if (S.hp < 30 && !P.moving) o.leanAdd = 2;
    if (P.reload > 0) { o.handF = [14, 12 + Math.sin(P.reload * 18) * 2]; }
    if (P.busy > 0) { o.arms = 'reach'; o.handN = [14, 20]; o.handF = [8, 22]; }
    return rig(c, P.x - LH.cam.x, P.y, o);
  };
  C.adamLying = function (c, P, S, t, rot) {
    var o = { style: 'adam', pal: PAL_ADAM, face: 1, t: t, arms: 'idle', rot: rot };
    return rig(c, 0, 0, o);
  };
  C.npc = function (c, x, kind, t, hurt) {
    if (kind === 'nurse') return rig(c, x, G, { style: 'nurse', pal: { skin: '#c4a388', hair: '#2a1a12', shirt: '#cfcfc7', pants: '#5d7f8c', boots: '#2a2a2a' }, face: -1, t: t, crouch: 0.85, arms: 'hang', longHair: false, handN: [12, 12], handF: [4, 16], hit: 0 });
    return rig(c, x, G, { style: 'trader', pal: { skin: '#b58f6a', hair: '#2a2018', shirt: '#4d5640', pants: '#3a3a30', boots: '#1d1a16' }, face: -1, t: t, arms: 'idle', phase: 0, helmet: null, scale: 1.02 });
  };

  /* ---------- الزومبي ---------- */
  var PAL_Z = {
    walker:   { skin: '#8a9a82', hair: '#2a2622', shirt: '#454a42', pants: '#2b2824', boots: '#17130f', vein: null },
    runner:   { skin: '#7d929a', hair: '#1a1f22', shirt: '#2a3841', pants: '#1c2227', boots: '#101215' },
    brute:    { skin: '#8a6e62', hair: '#1a1410', shirt: '#2a2c32', pants: '#1d1f24', boots: '#0f1013' },
    screamer: { skin: '#c4cbc4', hair: '#15110f', shirt: '#4a4048', pants: '#2a252b', boots: '#151215' }
  };
  C.zombie = function (c, e, cx, t) {
    var x = e.x - cx, def = e.def, ty = e.type;
    var moving = e.state === 'chase' || e.state === 'alert' || e.state === 'charge' || (e.state === 'idle' && e.wdir !== 0);
    var o = { pal: PAL_Z[ty], face: e.face, t: e.anim, phase: e.anim * (ty === 'runner' ? 13 : (ty === 'brute' ? 4.6 : 5.2)), speed: moving ? (ty === 'runner' ? 0.95 : 0.5) : 0.04,
      hit: e.hit, burn: e.burn > 0, blood: true, style: 'zombie', torn: true, drag: ty === 'walker', arms: moving ? 'reach' : 'hang', jaw: 0.35 + 0.3 * Math.sin(e.anim * 2.2 + x) };
    if (ty === 'walker') { o.hunch = 2.5; o.headTilt = 0.12 + Math.sin(e.anim * 1.3) * 0.1; o.hairTufts = true; o.shortSleeve = true; o.stride = moving ? 13 : 2; o.lift = moving ? 4 : 0; o.sway = 1; }
    if (ty === 'runner') { o.hunch = 12; o.lean = 0.8; o.arms = moving ? 'run' : 'hang'; o.headTilt = 0.2; o.shortSleeve = true; o.stride = moving ? 25 : 2; o.lift = moving ? 14 : 0; o.jaw = 0.8; o.crouch = moving ? 0.2 : 0; o.armScale = 1.05; }
    if (ty === 'brute') { o.scale = 1.22; o.wide = 1.4; o.torsoW = 11; o.legW = 11; o.armW = 1.55; o.vest = '#1f2127'; o.headScale = 0.72; o.scar = true; o.hunch = 5; o.stride = moving ? 15 : 2; o.lift = moving ? 6 : 0; o.shortSleeve = true; o.jaw = 0.6; }
    if (ty === 'screamer') { o.longHairFront = true; o.longHair = true; o.headTilt = e.windup > 0 ? -0.9 : -0.25; o.arms = e.windup > 0 ? 'scream' : 'hang'; o.jaw = e.windup > 0 ? 1.8 : 0.9; o.hunch = e.windup > 0 ? -4 : 1; o.speed = moving ? 0.7 : 0.05; o.stride = moving ? 18 : 2; o.shortSleeve = true; o.armScale = 1.1; o.torsoW = 6.5; o.legW = 7; o.hairTufts = false; }
    if (e.windup > 0 && ty !== 'screamer') { o.arms = 'raise'; o.armScale = ty === 'brute' ? 0.9 : 0.8; o.leanAdd = -4; }
    if (e.stun > 0) { o.headTilt = 0.5; o.leanAdd = -5; }
    if (def.elite) { o.pal = Object.assign({}, o.pal, { skin: '#7d6a5c', shirt: '#3b1717' }); o.scale = (o.scale || 1) * 1.08; o.armScale = (o.armScale || 1) * 1.1; }
    return rig(c, x, G, o);
  };

  C.crawler = function (c, e, cx) {
    var x = e.x - cx, f = e.face, an = e.anim * (e.state === 'chase' ? 9 : 3), a = Math.sin(an), b = Math.sin(an + PI);
    c.save(); c.translate(x, G); c.scale(f, 1);
    var hit = e.hit > 0 ? Math.min(0.6, e.hit * 4) : 0;
    function K(h) { return hit ? mix(h, '#ffffff', hit) : (e.burn > 0 ? mix(h, '#ff8a2a', 0.3) : h); }
    var out = 'rgba(0,0,0,0.75)';
    ell(c, 0, 0, 30, 4, 'rgba(0,0,0,0.4)');
    bone(c, -8, -12, -22, -7, 7, K('#222024'), out); bone(c, -22, -7, -36, -3 + a * 2, 6, K('#2a2622'), out);
    bone(c, -2, -15, 10 + b * 7, -6, 5, dk(K('#85927c'), 0.2), out); bone(c, 10 + b * 7, -6, 24 + b * 9, -1, 5, dk(K('#85927c'), 0.2), out);
    bone(c, -14, -15, 6, -19, 15, K('#3b3f3a'), out);
    c.fillStyle = 'rgba(100,10,10,0.7)'; c.fillRect(-9, -24, 8, 7);
    c.fillStyle = 'rgba(215,205,185,0.7)'; c.fillRect(-2, -22, 7, 1.2); c.fillRect(-2, -19.5, 7, 1.2);
    bone(c, 6, -21, 21 + a * 7, -9, 5.4, K('#85927c'), out); bone(c, 21 + a * 7, -9, 36 + a * 9, -2, 5.4, K('#85927c'), out);
    c.fillStyle = out; c.beginPath(); c.arc(25, -27, 9.4, 0, 7); c.fill();
    c.fillStyle = K('#85927c'); c.beginPath(); c.arc(25, -27, 8.2, 0, 7); c.fill();
    ell(c, 29, -29, 2.6, 2.5, '#0b0505'); ell(c, 23, -28.4, 2.1, 2.1, '#0b0505');
    c.fillStyle = '#120505'; c.beginPath(); c.ellipse(30, -23, 3.2, 1.6 + Math.abs(Math.sin(an * 0.5)) * 2.2, 0, 0, 7); c.fill();
    c.strokeStyle = '#2a2622'; c.lineWidth = 1.2; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(18 + i * 3, -34); c.lineTo(15 + i * 3.4, -39); c.stroke(); }
    c.restore();
    return { x: x + f * 30, y: G - 29 };
  };

  C.dropper = function (c, e, cx, t) {
    var x = e.x - cx, an = e.anim * (e.ceil ? 6 : 10), f = e.face;
    c.save();
    if (e.ceil) { c.translate(x, 66); c.scale(f, -1); } else { c.translate(x, G); c.scale(f, 1); if (e.dropT > 0) c.translate(0, -(e.dropT / 0.28) * (G - 70) * 1); }
    var hit = e.hit > 0 ? Math.min(0.6, e.hit * 4) : 0;
    function K(h) { return hit ? mix(h, '#ffffff', hit) : h; }
    var out = 'rgba(0,0,0,0.8)', sk = K('#5f6b66');
    for (var k = 0; k < 4; k++) {
      var s = Math.sin(an + k * 1.6), bx = -14 + k * 9;
      bone2(c, bx, -18, bx + (k < 2 ? -10 : 12) + s * 5, -30 - (k % 2) * 4, bx + (k < 2 ? -22 : 24) + s * 6, -2 + s * 3, 3.4, dk(sk, k % 2 ? 0.3 : 0), out);
    }
    c.fillStyle = out; c.beginPath(); c.ellipse(0, -20, 19, 12.5, 0, 0, 7); c.fill();
    c.fillStyle = K('#46504c'); c.beginPath(); c.ellipse(0, -20, 17.5, 11, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(95,10,10,0.6)'; c.beginPath(); c.ellipse(-5, -22, 6, 4, 0, 0, 7); c.fill();
    c.fillStyle = out; c.beginPath(); c.arc(17, -22, 9.4, 0, 7); c.fill(); c.fillStyle = sk; c.beginPath(); c.arc(17, -22, 8.2, 0, 7); c.fill();
    ell(c, 20, -24, 2.4, 2.3, '#0b0505'); ell(c, 15, -23.4, 2, 2, '#0b0505');
    c.fillStyle = '#120505'; c.beginPath(); c.ellipse(21, -18.5, 3.4, 2.2 + Math.abs(Math.sin(an * 0.4)) * 2, 0, 0, 7); c.fill();
    c.restore();
    if (e.ceil && Math.random() < 0.04) LH.game.parts.push({ k: 'dust', x: e.x, y: 80, vx: 0, vy: 90, life: 0.6, max: 0.6, s: 2 });
    return { x: x + f * 20, y: e.ceil ? 66 + 22 : (e.dropT > 0 ? 100 : G - 22) };
  };

  /* ---------- الزعماء ---------- */
  var PAL_TANK = { skin: '#7d5a52', hair: '#16100e', shirt: '#24262d', pants: '#1c1d22', boots: '#0e0f11', bone: '#d9d0c0', vein: '#ff4a32' };
  var PAL_MUT = { skin: '#8c9ea6', hair: '#10161a', shirt: '#cfd3cc', pants: '#2a3036', boots: '#14181b', bone: '#e6e9e4', vein: '#38e1ff' };
  var PAL_WARD = { skin: '#6f7a4e', hair: '#0c0e08', shirt: '#2b1416', pants: '#17120f', boots: '#0a0807', bone: '#e8dfc4', vein: '#b6ff2a' };
  C.boss = function (c, e, cx, t) {
    var ward = e.type === 'warden', mut = e.type === 'mutant', x = e.x - cx, bs = e.bs, atk = e.atk;
    var yoff = (bs === 'leap' && e.ly) ? e.ly : 0;
    var moving = bs === 'walk' || bs === 'charge';
    var o = { pal: mut ? PAL_MUT : PAL_TANK, face: e.face, t: e.anim, style: 'zombie', blood: true, hit: e.hit, burn: e.burn > 0,
      scale: mut ? 1.34 : 1.5, wide: 1.7, torsoW: mut ? 7 : 12, legW: mut ? 8 : 12, armW: mut ? 1.1 : 1.35, bigArm: true, shortSleeve: true,
      armScale: mut ? 1.5 : 1.0, legLen: mut ? 21 : 20, hunch: mut ? 14 : 9, headScale: mut ? 0.85 : 0.72, jaw: 0.6 + 0.4 * Math.sin(e.anim * 3),
      vest: mut ? null : '#1d1f26', scar: !mut, headTilt: 0.08, helmet: mut ? null : null,
      phase: e.anim * (e.phase2 ? 5.2 : 4), speed: moving ? (bs === 'charge' ? 1 : 0.4) : 0.03, stride: moving ? (bs === 'charge' ? 26 : 15) : 2, lift: moving ? (bs === 'charge' ? 12 : 5) : 0,
      arms: 'hang', drag: false };
    if (ward) { o.pal = PAL_WARD; o.scale = 2.05; o.wide = 1.9; o.torsoW = 13; o.legW = 12; o.armW = 1.6; o.armScale = 1.35; o.vest = '#3a3d42'; o.headScale = 0.66; }
    if (bs === 'walk') { o.arms = 'hang'; o.handN = [18, 30]; o.handF = [10, 26]; }
    if (bs === 'wind') {
      var pr = LH.clamp(1 - e.t / 0.9, 0, 1);
      if (atk === 'swing') { o.arms = 'raise'; o.handN = [10, -42 * pr]; o.handF = [-4, -30 * pr]; o.leanAdd = -6 * pr; }
      else if (atk === 'smash' || atk === 'summon') { o.arms = 'raise'; o.handN = [16, -46]; o.handF = [-12, -44]; o.headTilt = -0.45; o.jaw = 1.6; }
      else if (atk === 'spit') { o.headTilt = -0.5; o.jaw = 1.9; o.leanAdd = -7 * pr; o.handN = [18, 24]; o.handF = [10, 22]; }
      else if (atk === 'slam') { o.arms = 'raise'; o.handN = [8, -48]; o.handF = [-6, -42]; o.leanAdd = -8 * pr; o.headTilt = -0.2; }
      else if (atk === 'throw') { o.arms = 'raise'; o.handN = [10, -44]; o.handF = [-2, -40]; o.hold = function (cc, hx, hy) { cc.fillStyle = '#5a5650'; cc.beginPath(); cc.arc(hx + 3, hy - 9, 11, 0, 7); cc.fill(); cc.fillStyle = '#3a3733'; cc.beginPath(); cc.arc(hx + 6, hy - 11, 5, 0, 7); cc.fill(); }; o.leanAdd = -4; }
      else if (atk === 'charge' || atk === 'leap') { o.crouch = 0.55; o.arms = 'back'; o.leanAdd = 6; o.stride = 6; o.speed = 0.15; o.headDY = 4; }
    }
    if (bs === 'charge') { o.arms = 'back'; o.lean = 1.5; o.crouch = 0.2; o.leanAdd = 8; }
    if (bs === 'leap') { o.air = true; o.arms = 'raise'; o.handN = [20, -30]; o.handF = [14, -26]; }
    if (bs === 'rec') { o.arms = 'slam'; o.leanAdd = 3; o.headDY = 3; }
    if (bs === 'stun') { o.arms = 'hang'; o.handN = [8, 36]; o.handF = [2, 34]; o.leanAdd = 8; o.headTilt = 0.6; o.crouch = 0.5; o.headDY = 6; }
    if (ward) {
      /* هالة وأشواك عظمية وسلاسل ونواة متوهجة */
      var pu = 0.5 + 0.5 * Math.sin(t * (e.phase3 ? 12 : 5)), col = e.phase3 ? '255,60,30' : '150,255,40';
      var au = c.createRadialGradient(x, G - 85, 10, x, G - 85, 115); au.addColorStop(0, 'rgba(' + col + ',' + (0.18 + 0.12 * pu) + ')'); au.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = au; c.fillRect(x - 115, G - 200, 230, 230);
      c.fillStyle = '#d8cfae'; c.strokeStyle = '#000'; c.lineWidth = 1.5;
      for (var s = 0; s < 4; s++) { var bx = x - e.face * (14 + s * 7), by = G - 140 + s * 19; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - e.face * (30 - s * 3), by - 24); c.lineTo(bx + e.face * 2, by + 12); c.closePath(); c.fill(); c.stroke(); }
    }
    var eye = rig(c, x, G + yoff, o);
    if (ward) {
      c.fillStyle = 'rgba(' + col + ',' + (0.6 + 0.4 * pu) + ')'; c.beginPath(); c.arc(x + e.face * 8, G - 98 + yoff, 7 + 2 * pu, 0, 7); c.fill();
      c.strokeStyle = '#8d9096'; c.lineWidth = 3;
      for (var ch = 0; ch < 8; ch++) { c.beginPath(); c.ellipse(x - 26 + ch * 7.5, G - 80 + Math.sin(ch / 7 * Math.PI) * 14 + yoff, 5, 3, ch % 2 ? 0.9 : -0.3, 0, 7); c.stroke(); }
    }
    if (bs === 'stun') { for (var i = 0; i < 3; i++) { var a = t * 4 + i * 2.1; c.fillStyle = '#ffe36a'; c.beginPath(); c.arc(x + Math.cos(a) * 20, G - 150 * (mut ? 0.9 : 1) + Math.sin(a) * 6, 3, 0, 7); c.fill(); } }
    return eye;
  };

  /* ---------- جثة ---------- */
  C.corpse = function (c, e, sx, kind) {
    c.save(); c.translate(sx, G - 5);
    var big = e.def && e.def.boss, sc = big ? 1.5 : (e.type === 'brute' ? 1.2 : 1);
    c.rotate(-(e.face || 1) * PI / 2 + 0.05);
    var pal = kind === 'cop' ? { skin: '#8d7e6c', hair: '#1a1410', shirt: '#1d2733', pants: '#171f2a', boots: '#0b0c0e' } : (PAL_Z[e.type] || PAL_Z.walker);
    if (e.type === 'tank') pal = PAL_TANK; if (e.type === 'mutant') pal = PAL_MUT; if (e.type === 'warden') { pal = PAL_WARD; sc = 2.05; }
    rig(c, 0, 0, { pal: pal, face: 1, scale: sc, arms: 'idle', blood: true, style: 'zombie', torn: true, bigArm: big, vest: e.type === 'brute' ? '#1f2127' : null });
    c.restore();
    ell(c, sx, G - 1, 36 * sc, 4, 'rgba(70,8,8,0.6)');
  };
})();

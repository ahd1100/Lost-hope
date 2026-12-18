/* ============================================================
   LAST HOPE — story.js
   مشاهد القصة السينمائية (Canvas + نص عربي عبر DOM):
   - المقدمة (راديو + سرد آدم)
   - مشهد "آدم ينظر من البوابة" بين المراحل
   - مشاهد الذكريات (سارة) بلون قديم وعلبة موسيقى
   كل المشاهد مرسومة برمجياً ولها أصواتها (أنين، ريح، غربان، بوابة...).
   ============================================================ */
(function () {
  'use strict';
  var $ = LH.$;
  var S = LH.story = { active: false };
  var cv, c, W = 960, H = 540, st = null, prevScene = 'play', grain = null;

  /* ---------- مواصفات المشاهد ---------- */
  var SCENES = {
    hospital: { sky: ['#05070d', '#141a26', '#3a2420'], glow: '255,110,30', frame: 'gate', rain: true, horde: 5, sfx: ['moan', 'gust', 'crow', 'moan'], fog: 0.5 },
    streets:  { sky: ['#070a12', '#1d1820', '#4a2a22'], glow: '255,140,50', frame: 'fence', rain: true, horde: 7, sfx: ['crow', 'moan', 'metal', 'gust'], fog: 0.6, lamp: true },
    gas:      { sky: ['#0a0b12', '#2a1a1a', '#6a2e18'], glow: '255,120,40', frame: 'fence', rain: false, horde: 3, sfx: ['gust', 'moan', 'distantshot', 'metal'], fog: 0.4, fire: true },
    tunnels:  { sky: ['#020305', '#080b10', '#101820'], glow: '120,200,255', frame: 'door', rain: false, horde: 0, sfx: ['drip', 'rumble', 'skitter', 'moan'], fog: 0.7 },
    mainst:   { sky: ['#070a12', '#1a1a22', '#3a2a2a'], glow: '255,150,60', frame: 'gate', rain: true, horde: 2, sfx: ['gust', 'moan', 'crow', 'moan'], fog: 0.5, lamp: true },
    school:   { sky: ['#04060c', '#0c1018', '#161a22'], glow: '120,180,255', frame: 'door', rain: false, horde: 0, sfx: ['breath', 'drip', 'gust', 'moan'], fog: 0.6 },
    radio:    { sky: ['#030403', '#0a100c', '#101a14'], glow: '90,255,150', frame: 'none', rain: false, horde: 0, sfx: [], fog: 0.3, radio: true },
    city:     { sky: ['#06080f', '#1b1620', '#4a2a22'], glow: '255,120,40', frame: 'none', rain: true, horde: 4, sfx: ['moan', 'gust', 'crow'], fog: 0.5 }
  };

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  function init() {
    if (cv) return;
    cv = $('story-cv'); c = cv.getContext('2d');
    var g = document.createElement('canvas'); g.width = g.height = 96; var x = g.getContext('2d'), d = x.createImageData(96, 96);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 30; }
    x.putImageData(d, 0, 0); grain = c.createPattern(g, 'repeat');
    $('story').addEventListener('pointerdown', function (e) { if (e.target.id === 'story-skip') return; advance(); });
    $('story-skip').addEventListener('click', function (e) { e.stopPropagation(); LH.audio.click(); finish(true); });
    window.addEventListener('resize', fit);
  }
  function fit() {
    if (!cv) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    W = Math.round(LH.clamp(540 * vw / vh, 800, 1280)); H = 540; cv.width = W; cv.height = H;
  }

  /* ---------- مشغّل الصفحات ---------- */
  /* pages: [{ text, kind: 'radio'|'narr'|'adam'|'mem', scene, sfx, title }] */
  S.run = function (pages, opts, cb) {
    init(); fit();
    opts = opts || {};
    prevScene = LH.scene === 'story' ? prevScene : LH.scene;
    LH.scene = 'story'; S.active = true; LH.paused = true; LH.input.clear();
    var wasHud = !$('hud').classList.contains('hidden'), wasTouch = !$('touch').classList.contains('hidden');
    $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    ['menu', 'pause', 'inventory', 'note', 'dialog'].forEach(function (s) { $(s).classList.add('hidden'); });
    $('story').classList.remove('hidden');
    $('story').classList.toggle('mem', opts.mode === 'mem');
    st = { pages: pages, i: -1, t: 0, all: 0, opts: opts, cb: cb, wasHud: wasHud, wasTouch: wasTouch, typed: 0, full: false, wait: 0, fade: 1, out: 0, openT: 0, gateSound: false, sfxT: 2.5, finishing: false };
    $('story-title').style.opacity = 0; $('story-text').textContent = ''; $('story-hint').style.opacity = 0;
    $('story-skip').style.display = opts.noSkip ? 'none' : 'block';
    if (opts.titleText) { $('story-title').textContent = opts.titleText; setTimeout(function () { if (st) $('story-title').style.opacity = 1; }, 400); setTimeout(function () { $('story-title').style.opacity = 0; }, 3600); }
    if (opts.startFn) opts.startFn();
    nextPage();
  };

  function nextPage() {
    st.i++;
    if (st.i >= st.pages.length) { endSequence(); return; }
    var p = st.pages[st.i]; st.t = 0; st.typed = 0; st.full = false; st.wait = 0; st.kind = p.kind || 'narr';
    var el = $('story-text'); el.textContent = ''; el.className = 'k-' + st.kind; $('story-hint').style.opacity = 0;
    if (p.scene) st.scene = p.scene;
    if (p.sfx) fx(p.sfx);
    if (st.kind === 'radio') { LH.audio.radioBeep(); LH.audio.staticOn(true, 0.07); } else LH.audio.staticOn(false);
    if (p.fn) p.fn();
  }
  function fx(k) {
    var A = LH.audio;
    switch (k) {
      case 'musicBox': A.musicBox(8); break;
      case 'gate': A.gate(); break;
      case 'stinger': A.stinger(); break;
      case 'sigh': A.sigh(); break;
      case 'static': A.tvStatic(0.5); break;
      default: A.event(k);
    }
  }
  function advance() {
    if (!st || st.finishing) return;
    if (st.i < 0) return;
    if (!st.full) { st.typed = st.pages[st.i].text.length; completeText(); return; }
    nextPage();
  }
  function completeText() { var p = st.pages[st.i]; $('story-text').textContent = p.text; st.full = true; st.wait = 0; $('story-hint').style.opacity = 0.7; }
  function endSequence() {
    st.finishing = true; st.out = 0.0001;
  }
  function finish(skipped) {
    if (!st) return;
    var s = st; st = null; S.active = false;
    LH.audio.staticOn(false);
    $('story').classList.add('hidden'); $('story-text').textContent = ''; $('story-title').style.opacity = 0;
    LH.scene = prevScene || 'play';
    if (s.wasHud) $('hud').classList.remove('hidden');
    if (s.wasTouch) $('touch').classList.remove('hidden');
    if (s.opts.keepPaused !== true && LH.scene === 'play' && !s.opts.holdPause) LH.paused = false;
    LH.input.clear();
    if (s.cb) s.cb(!!skipped);
  }

  /* ---------- واجهات عامة ---------- */
  /* مقدمة اللعبة */
  S.intro = function (cb) {
    var I = LH.STORY.intro, pages = [];
    I.radio.forEach(function (t, i) { pages.push({ text: t, kind: 'radio', scene: 'radio' }); });
    pages[0].sfx = 'static';
    I.narr.forEach(function (t, i) { pages.push({ text: t, kind: 'narr', scene: 'city', sfx: ['gust', null, 'moan', 'sigh'][i] || null }); });
    S.run(pages, { titleText: 'RAVEN CITY — اليوم 47', mode: 'intro', holdPause: true, startFn: function () { LH.audio.init(); LH.audio.staticOn(true, 0.08); } }, cb);
  };
  /* مشهد البوابة بين المراحل */
  S.play = function (tr, cb) {
    var key = 'hospital';
    Object.keys(LH.STORY.transitions).forEach(function (k) { if (LH.STORY.transitions[k] === tr) key = k; });
    var pages = [{ text: tr.short || tr.lines[0], kind: 'adam', scene: key, sfx: SCENES[key].sfx[0] }];
    S.run(pages, { titleText: tr.title, mode: 'walk', holdPause: true, noSkip: false }, cb);
  };
  /* ذكرى */
  S.memory = function (id) {
    var m = LH.MEMORIES[id];
    var pages = m.lines.map(function (t, i) { return { text: t, kind: 'mem', scene: 'mem_' + id, sfx: i === 0 ? 'musicBox' : null }; });
    S.run(pages, { titleText: '❝ ' + m.title + ' ❞', mode: 'mem', keepPaused: false, startFn: function () { LH.audio.setTension(0); } }, function () { LH.paused = false; LH.input.clear(); });
  };

  /* ---------- الإطار ---------- */
  S.frame = function (dt) {
    if (!st) return;
    st.t += dt; st.all += dt; st.sfxT -= dt;
    var p = st.pages[st.i];
    if (p && !st.full) {
      var want = Math.min(p.text.length, Math.floor(st.t * (st.kind === 'radio' ? 22 : 30)));
      if (want !== st.typed) {
        if (st.kind === 'radio' && want % 2 === 0) LH.audio.typeTick();
        st.typed = want; $('story-text').textContent = p.text.slice(0, want);
        if (want >= p.text.length) { st.full = true; st.wait = 0; $('story-hint').style.opacity = 0.7; }
      }
    } else if (p && st.full && !st.finishing) {
      st.wait += dt;
      var hold = st.opts.mode === 'walk' ? 99 : Math.max(2.4, p.text.length * 0.07);
      if (st.opts.mode === 'mem') hold += 0.8;
      if (st.wait > hold) { nextPage(); }
    }
    if (st && st.opts.mode === 'walk' && !st.finishing) {
      var wp = LH.clamp((st.all - 1.0) / 3.8, 0, 1);
      if (wp > 0 && wp < 1 && (st.stepT = (st.stepT || 0) - dt) <= 0) { st.stepT = 0.46; LH.audio.step(false); }
      if (wp > 0.86 && !st.gateSound) { st.gateSound = true; LH.audio.gate(); }
      if (st.all > 5.6) endSequence();
    }
    if (st && st.openT > 0) {
      st.openT += dt;
      if (!st.gateSound && st.openT > 0.2 && st.opts.gateOpen) { st.gateSound = true; LH.audio.gate(); }
    }
    /* أصوات أجواء عشوائية أثناء المشهد */
    var sc = SCENES[st.scene];
    if (sc && sc.sfx.length && st.sfxT <= 0 && !st.finishing) { st.sfxT = 3 + Math.random() * 4; var ev = sc.sfx[Math.floor(Math.random() * sc.sfx.length)]; if (ev) LH.audio.event(ev); }
    if (st.finishing) {
      st.out += dt * 0.9;
      if (st.out >= 1) { finish(false); return; }
    }
    if (st.fade > 0) st.fade = Math.max(0, st.fade - dt * 0.8);
    draw(dt);
  };

  function draw(dt) {
    var key = st.scene || 'city', t = st.all;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (key.indexOf('mem_') === 0) drawMemory(key.slice(4), t);
    else drawScene(SCENES[key] || SCENES.city, key, t);
    /* حبيبات وتعتيم */
    c.save(); c.globalAlpha = 0.9; c.translate(Math.random() * 96 | 0, Math.random() * 96 | 0); c.fillStyle = grain; c.fillRect(-96, -96, W + 96, H + 96); c.restore();
    var a = Math.max(st.fade, st.out);
    if (a > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, a) + ')'; c.fillRect(0, 0, W, H); }
  }

  function glow(x, y, r, col, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function vignette(s) {
    var g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (s || 0.75) + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  var rainDrops = [];
  for (var ri = 0; ri < 140; ri++) rainDrops.push({ x: Math.random(), y: Math.random(), s: 0.9 + Math.random() * 0.8 });
  var horde = [];
  for (var hi = 0; hi < 9; hi++) horde.push({ x: Math.random(), v: (Math.random() - 0.5) * 0.004 + 0.0005, s: 0.7 + Math.random() * 0.6, p: Math.random() * 7 });

  /* ---------- مشهد "ينظر من البوابة" ---------- */
  function drawScene(d, key, t) {
    var g = c.createLinearGradient(0, 0, 0, H * 0.8); g.addColorStop(0, d.sky[0]); g.addColorStop(0.6, d.sky[1]); g.addColorStop(1, d.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    var city = LH.render.cityCanvas && LH.render.cityCanvas();
    if (d.frame === 'door') {
      drawCorridor(t);
    } else if (city && !d.radio) {
      var zoom = 1.12 + Math.min(t, 40) * 0.0035, sw = 1000 / zoom, ox = 400 + Math.sin(t * 0.06) * 60;
      c.globalAlpha = key === 'city' ? 0.85 : 0.8; c.drawImage(city, ox, 20, sw, 280 / zoom * 1.0, 0, H * 0.18, W, H * 0.62); c.globalAlpha = 1;
    }
    if (d.radio) drawRadio(t);
    if (d.fire) { var fl = 0.8 + 0.2 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23); glow(W * 0.72, H * 0.72, 260, '255,110,30', 0.5 * fl); glow(W * 0.72, H * 0.76, 90, '255,200,100', 0.4 * fl); }
    if (d.lamp) { var lf = Math.sin(t * 31) > 0.93 ? 0.2 : 1; glow(W * 0.78, H * 0.28, 130, '255,200,110', 0.35 * lf); c.fillStyle = '#05060a'; c.fillRect(W * 0.78 - 3, H * 0.28, 6, H * 0.56); c.fillRect(W * 0.78 - 30, H * 0.28 - 3, 34, 5); }
    /* الجثث المتحركة بعيداً */
    if (d.horde) {
      var gy = H * 0.76;
      for (var i = 0; i < d.horde; i++) {
        var h = horde[i]; h.x += h.v * 0.016; if (h.x > 1.05) h.x = -0.05; if (h.x < -0.05) h.x = 1.05;
        var hx = h.x * W, hs = 22 * h.s, bob = Math.sin(t * 2 + h.p) * 1.5;
        c.fillStyle = 'rgba(5,6,9,0.92)'; c.beginPath(); c.arc(hx, gy - hs * 3.1 + bob, hs * 0.32, 0, 7); c.fill();
        c.beginPath(); c.moveTo(hx - hs * 0.35, gy - hs * 2.8 + bob); c.lineTo(hx + hs * 0.35, gy - hs * 2.8 + bob); c.lineTo(hx + hs * 0.28, gy - hs * 1.3); c.lineTo(hx - hs * 0.28, gy - hs * 1.3); c.fill();
        c.fillRect(hx - hs * 0.28, gy - hs * 1.3, hs * 0.2, hs * 1.3 + Math.sin(t * 2 + h.p) * 2); c.fillRect(hx + hs * 0.08, gy - hs * 1.3, hs * 0.2, hs * 1.3 - Math.sin(t * 2 + h.p) * 2);
        c.fillRect(hx + hs * 0.2 * (h.v > 0 ? 1 : -1), gy - hs * 2.6 + bob, hs * 0.7 * (h.v > 0 ? 1 : -1), hs * 0.12);
        if (Math.sin(t * 0.7 + h.p * 3) > 0.9) { c.fillStyle = 'rgba(255,90,40,0.8)'; c.fillRect(hx + 2 * (h.v > 0 ? 1 : -1), gy - hs * 3.15 + bob, 2, 2); }
      }
    }
    /* أرض مبتلة */
    var gg = c.createLinearGradient(0, H * 0.78, 0, H); gg.addColorStop(0, '#07080b'); gg.addColorStop(1, '#020203'); c.fillStyle = gg; c.fillRect(0, H * 0.78, W, H * 0.22);
    if (d.glow && !d.radio) { var rg = c.createLinearGradient(0, H * 0.78, 0, H); rg.addColorStop(0, 'rgba(' + d.glow + ',0.14)'); rg.addColorStop(1, 'rgba(' + d.glow + ',0)'); c.fillStyle = rg; c.fillRect(0, H * 0.78, W, H * 0.22); }
    /* ضباب */
    for (var f = 0; f < 3; f++) { var fx = ((t * (6 + f * 3) + f * 300) % (W + 600)) - 300, fy = H * (0.6 + f * 0.1); var fg = c.createRadialGradient(fx, fy, 0, fx, fy, 300); fg.addColorStop(0, 'rgba(120,130,140,' + (0.1 * d.fog) + ')'); fg.addColorStop(1, 'rgba(120,130,140,0)'); c.fillStyle = fg; c.fillRect(0, 0, W, H); }
    /* مطر */
    if (d.rain) {
      c.strokeStyle = 'rgba(170,190,220,0.25)'; c.lineWidth = 1; c.beginPath();
      for (var k = 0; k < rainDrops.length; k++) { var r = rainDrops[k]; r.y += 0.014 * r.s; r.x -= 0.0012; if (r.y > 1) { r.y = -0.05; r.x = Math.random() * 1.1; } c.moveTo(r.x * W, r.y * H); c.lineTo(r.x * W - 3, r.y * H + 16); }
      c.stroke();
    }
    /* البرق */
    if (d.rain && Math.sin(t * 0.37) * Math.sin(t * 1.9) > 0.93) { c.fillStyle = 'rgba(190,205,255,0.12)'; c.fillRect(0, 0, W, H); }
    if (st.opts.mode === 'walk') { drawWalk(t, d); vignette(0.7); return; }
    var open = st.openT > 0 && st.opts.gateOpen ? Math.min(1, st.openT / 3.2) : 0;
    /* الإطار الأمامي (بوابة/سياج/باب) */
    if (d.frame === 'gate') drawGate(t, open);
    else if (d.frame === 'fence') drawFence(t, open);
    else if (d.frame === 'door') drawDoorFrame(t);
    /* آدم من الخلف */
    if (d.frame !== 'none') drawAdamBack(t, d, open);
    vignette(0.78);
  }

  /* آدم يمشي جانبياً (2D) ويدخل من البوابة */
  function drawWalk(t, d) {
    var gy = H * 0.84, gx = W * 0.74, wp = LH.clamp((t - 1.0) / 3.8, 0, 1), e = wp * wp * (3 - 2 * wp) * 0.4 + wp * 0.6;
    /* إطار البوابة/الباب من الجانب */
    c.fillStyle = '#050608'; c.fillRect(gx - 22, H * 0.18, 20, gy - H * 0.18); c.fillRect(gx + 150, H * 0.18, 20, gy - H * 0.18); c.fillRect(gx - 22, H * 0.18, 192, 16);
    var lit = d.glow || '120,200,255';
    var bg = c.createLinearGradient(0, H * 0.2, 0, gy); bg.addColorStop(0, 'rgba(' + lit + ',0.04)'); bg.addColorStop(1, 'rgba(' + lit + ',0.22)'); c.fillStyle = bg; c.fillRect(gx - 2, H * 0.18 + 16, 152, gy - H * 0.18 - 16);
    c.fillStyle = 'rgba(5,6,8,0.9)'; for (var b = 0; b < 6 && d.frame !== 'door'; b++) c.fillRect(gx + 8 + b * 26, H * 0.18 + 16, 5, gy - H * 0.18 - 16);
    var x = W * 0.1 + (gx + 70 - W * 0.1) * e, alpha = wp > 0.82 ? Math.max(0, 1 - (wp - 0.82) / 0.18) : 1;
    var open = wp > 0.55;
    c.save(); c.globalAlpha = alpha;
    LH.chars.rig(c, x, gy, { style: 'adam', pal: LH.chars.PAL_ADAM, face: 1, t: t, phase: t * 5.2, speed: wp > 0 && wp < 1 ? 0.55 : 0, arms: 'idle', kneePads: true, scale: 2.1 });
    c.restore();
    if (open) { c.fillStyle = 'rgba(0,0,0,0.0)'; }
    /* ضوء أمامي على الأرض */
    glow(gx + 70, gy, 200, lit, 0.12);
  }

  function drawGate(t, open) {
    var ang = open * 1.25;
    c.fillStyle = '#050608';
    c.fillRect(0, H * 0.04, W, 18); c.fillRect(0, H * 0.62, W, 12); c.fillRect(0, H * 0.9, W, 12);
    /* دعامتان */
    c.fillRect(W * 0.04, 0, 34, H); c.fillRect(W * 0.96 - 34, 0, 34, H);
    c.fillStyle = '#0b0c0f'; c.fillRect(W * 0.04 + 4, 0, 6, H); c.fillRect(W * 0.96 - 30, 0, 6, H);
    /* أحد جناحي البوابة يُفتح */
    for (var side = 0; side < 2; side++) {
      var x0 = side === 0 ? W * 0.04 + 34 : W * 0.96 - 34, dir = side === 0 ? 1 : -1, wd = (W * 0.92 - 68) / 2;
      c.save(); c.translate(x0, 0); c.transform(Math.cos(ang * (side ? 0.6 : 1)), 0, 0, 1, 0, 0);
      for (var b = 0; b <= 11; b++) { var bx = dir * (b * wd / 11); c.fillStyle = '#050608'; c.fillRect(bx - 4, 0, 8, H); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(bx - 4, 0, 2, H); c.fillStyle = '#050608'; c.beginPath(); c.moveTo(bx - 7, 4); c.lineTo(bx, -22); c.lineTo(bx + 7, 4); c.fill(); }
      c.restore();
    }
    /* سلسلة وقفل */
    if (open < 0.05) { c.strokeStyle = '#2a2d30'; c.lineWidth = 4; for (var l = 0; l < 7; l++) { c.beginPath(); c.ellipse(W / 2 - 40 + l * 13, H * 0.62 + 6 + (l % 2) * 3, 7, 4, 0, 0, 7); c.stroke(); } c.fillStyle = '#6b5316'; c.fillRect(W / 2 - 12, H * 0.62 + 14, 24, 28); c.fillStyle = '#3a2e0a'; c.fillRect(W / 2 - 5, H * 0.62 + 4, 10, 12); }
  }
  function drawFence(t, open) {
    c.save(); c.strokeStyle = 'rgba(5,6,8,0.95)'; c.lineWidth = 2.2;
    var sh = Math.sin(t * 0.7) * 1.2, step = 34;
    c.beginPath();
    for (var x = -H; x < W + H; x += step) { c.moveTo(x + sh, 0); c.lineTo(x + H * 0.4 + sh, H); c.moveTo(x + H * 0.4 + sh, 0); c.lineTo(x + sh, H); }
    c.stroke();
    c.fillStyle = '#050608'; c.fillRect(0, H * 0.02, W, 12); c.fillRect(0, H * 0.94, W, 14); c.fillRect(W * 0.05, 0, 16, H); c.fillRect(W * 0.95 - 16, 0, 16, H);
    c.fillRect(W * 0.5 - 8, 0, 16, H);
    c.restore();
    if (open > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(0.4, open) + ')'; }
  }
  function drawCorridor(t) {
    /* ممر نفق خلف الباب */
    var vx = W * 0.55, vy = H * 0.52;
    var g = c.createRadialGradient(vx, vy, 4, vx, vy, W * 0.6); g.addColorStop(0, 'rgba(120,200,255,0.5)'); g.addColorStop(0.15, 'rgba(60,110,140,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(60,80,95,0.4)'; c.lineWidth = 2; c.beginPath();
    for (var i = 0; i < 12; i++) { var a = (i / 12) * Math.PI * 2; c.moveTo(vx + Math.cos(a) * 30, vy + Math.sin(a) * 20); c.lineTo(vx + Math.cos(a) * W, vy + Math.sin(a) * H * 1.2); }
    c.stroke();
    for (var k = 1; k < 7; k++) { var s = k * k * 0.05 + ((t * 0.03) % 0.05); c.strokeStyle = 'rgba(70,95,110,' + (0.28 - k * 0.03) + ')'; c.strokeRect(vx - W * s, vy - H * s * 0.9, W * s * 2, H * s * 1.8); }
    var fl = Math.sin(t * 17) > 0.8 ? 0.3 : 1; glow(vx, vy, 60, '140,220,255', 0.5 * fl);
    if (Math.sin(t * 0.5) > 0.6) { c.fillStyle = 'rgba(3,4,6,0.9)'; c.beginPath(); c.ellipse(vx + 40, vy + 20, 7, 20, 0, 0, 7); c.fill(); }
  }
  function drawDoorFrame(t) {
    c.fillStyle = '#07090b'; c.fillRect(0, 0, W * 0.13, H); c.fillRect(W * 0.97, 0, W * 0.03, H); c.fillRect(0, 0, W, H * 0.1); c.fillRect(0, H * 0.94, W, H * 0.06);
    c.fillStyle = '#10151a'; c.fillRect(W * 0.13, 0, 14, H); c.fillRect(W * 0.13 + 14, H * 0.1, 8, H * 0.84);
    c.fillStyle = '#c0281f'; c.beginPath(); c.arc(W * 0.1, H * 0.4, 6, 0, 7); c.fill(); glow(W * 0.1, H * 0.4, 40, '255,50,40', 0.35 + 0.2 * Math.sin(t * 3));
    c.fillStyle = '#05070a'; c.fillRect(W * 0.08, H * 0.5, 26, 8);
  }
  function drawRadio(t) {
    var cx = W * 0.5, cy = H * 0.5;
    c.fillStyle = '#0a0d0b'; c.fillRect(cx - 150, cy - 70, 300, 140); c.strokeStyle = '#1a221d'; c.lineWidth = 4; c.strokeRect(cx - 150, cy - 70, 300, 140);
    c.fillStyle = '#05100a'; c.fillRect(cx - 120, cy - 50, 150, 70);
    c.strokeStyle = 'rgba(100,255,150,0.8)'; c.lineWidth = 2; c.beginPath();
    for (var x = 0; x < 150; x += 3) c.lineTo(cx - 120 + x, cy - 15 + Math.sin(x * 0.25 + t * 20) * (4 + 14 * Math.abs(Math.sin(t * 3 + x * 0.05))) * (0.4 + Math.random() * 0.6));
    c.stroke();
    c.fillStyle = '#1a1f1b'; c.beginPath(); c.arc(cx + 80, cy - 10, 26, 0, 7); c.fill(); c.fillStyle = '#0a0d0b'; c.beginPath(); c.arc(cx + 80, cy - 10, 18, 0, 7); c.fill();
    for (var a = 0; a < 6; a++) { c.fillStyle = '#2a312c'; c.fillRect(cx + 62, cy - 25 + a * 6, 36, 2); }
    c.strokeStyle = '#2a312c'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 120, cy - 70); c.lineTo(cx + 170, cy - 190); c.stroke();
    glow(cx - 45, cy - 15, 150, '90,255,150', 0.18 + 0.06 * Math.sin(t * 7));
    c.fillStyle = Math.floor(t * 2) % 2 ? '#3f1' : '#141'; c.beginPath(); c.arc(cx - 135, cy - 58, 3, 0, 7); c.fill();
  }

  /* آدم من الخلف ينظر إلى الخارج */
  function drawAdamBack(t, d, open) {
    var base = W * 0.28 + open * W * 0.42, ay = H * 0.56 + Math.sin(t * 1.6) * 2 - open * 6;
    var turn = Math.sin(t * 0.45) * 7 + open * 4;
    c.save(); c.translate(base, 0);
    var rim = d.glow ? 'rgba(' + d.glow + ',0.45)' : 'rgba(255,255,255,0.2)';
    /* حقيبة */
    c.fillStyle = '#07080a'; c.beginPath(); c.roundRect ? c.roundRect(-70, ay + 10, 140, 150, 14) : c.rect(-70, ay + 10, 140, 150); c.fill();
    c.fillStyle = '#0d0f12'; c.fillRect(-60, ay + 30, 120, 6); c.fillRect(-60, ay + 80, 120, 6);
    /* الجسم */
    c.fillStyle = '#0b0d11'; c.beginPath(); c.moveTo(-98, ay + 6); c.quadraticCurveTo(0, ay - 24, 98, ay + 6); c.lineTo(80, H + 10); c.lineTo(-80, H + 10); c.closePath(); c.fill();
    c.fillStyle = '#4a1818'; c.beginPath(); c.moveTo(-40, ay - 14); c.quadraticCurveTo(0, ay - 28, 40, ay - 14); c.lineTo(34, ay + 4); c.quadraticCurveTo(0, ay - 6, -34, ay + 4); c.closePath(); c.fill();
    /* ضوء الحافة */
    c.strokeStyle = rim; c.lineWidth = 3; c.beginPath(); c.moveTo(98, ay + 6); c.lineTo(82, H * 0.9); c.stroke();
    c.beginPath(); c.moveTo(-98, ay + 6); c.quadraticCurveTo(-60, ay - 12, -30, ay - 16); c.stroke();
    /* الذراع اليسرى متدلية */
    c.fillStyle = '#080a0d'; c.beginPath(); c.moveTo(-98, ay + 8); c.lineTo(-122, ay + 130); c.lineTo(-100, ay + 136); c.lineTo(-76, ay + 20); c.closePath(); c.fill();
    c.fillStyle = '#9a7a60'; c.beginPath(); c.arc(-111, ay + 138, 10, 0, 7); c.fill();
    /* الذراع اليمنى ممسكة بالقضيب */
    c.fillStyle = '#080a0d'; c.beginPath(); c.moveTo(98, ay + 6); c.lineTo(134, ay - 70); c.lineTo(154, ay - 62); c.lineTo(112, ay + 24); c.closePath(); c.fill();
    c.fillStyle = '#a58468'; c.beginPath(); c.arc(148, ay - 78, 11, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(137, ay - 80, 24, 4);
    /* الرأس */
    c.save(); c.translate(turn, 0);
    c.fillStyle = '#a58468'; c.fillRect(-14, ay - 30, 28, 22);
    c.fillStyle = '#0a0806'; c.beginPath(); c.ellipse(0, ay - 64, 34, 38, 0, 0, 7); c.fill();
    c.fillStyle = '#12100d'; c.beginPath(); c.ellipse(-4, ay - 70, 26, 28, 0.1, 0, 7); c.fill();
    c.fillStyle = '#7a6048'; c.beginPath(); c.ellipse(-33, ay - 58, 4, 9, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(33, ay - 58, 4, 9, 0, 0, 7); c.fill();
    c.strokeStyle = rim; c.lineWidth = 2; c.beginPath(); c.ellipse(0, ay - 64, 34, 38, 0, -1.2, 0.5); c.stroke();
    c.restore();
    c.restore();
  }

  /* ---------- مشاهد الذكريات ---------- */
  function sepia(strength) { c.fillStyle = 'rgba(120,80,40,' + (strength || 0.35) + ')'; c.globalCompositeOperation = 'multiply'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  function filmFx(t) {
    vignette(0.85);
    if (Math.random() < 0.05) { c.fillStyle = 'rgba(255,240,200,0.06)'; c.fillRect(0, 0, W, H); }
    c.strokeStyle = 'rgba(240,230,200,0.08)'; c.lineWidth = 1; var sx = (Math.sin(t * 3) * 0.5 + 0.5) * W; if (Math.random() < 0.4) { c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx + (Math.random() - 0.5) * 6, H); c.stroke(); }
  }
  function drawMemory(id, t) {
    var rnd = rng(11);
    if (id === 'm1') {         // الشاطئ
      var g = c.createLinearGradient(0, 0, 0, H * 0.55); g.addColorStop(0, '#d9b98a'); g.addColorStop(1, '#f0d9a8'); c.fillStyle = g; c.fillRect(0, 0, W, H * 0.55);
      glow(W * 0.7, H * 0.4, 220, '255,230,170', 0.9); c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(W * 0.7, H * 0.4, 30, 0, 7); c.fill();
      var sg = c.createLinearGradient(0, H * 0.55, 0, H * 0.72); sg.addColorStop(0, '#5a8896'); sg.addColorStop(1, '#8cb0b0'); c.fillStyle = sg; c.fillRect(0, H * 0.55, W, H * 0.17);
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; for (var w = 0; w < 5; w++) { c.beginPath(); for (var x = 0; x <= W; x += 14) c.lineTo(x, H * 0.57 + w * 14 + Math.sin(x * 0.03 + t * 1.5 + w) * 3); c.stroke(); }
      c.fillStyle = '#c9a874'; c.fillRect(0, H * 0.72, W, H * 0.28);
      /* طفلان يمسكان الأيدي */
      var bx = W * 0.42 + Math.sin(t * 0.3) * 4, by = H * 0.8;
      c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(bx, by - 120, 15, 0, 7); c.fill(); c.fillRect(bx - 14, by - 104, 28, 58); c.fillRect(bx - 12, by - 46, 10, 46); c.fillRect(bx + 2, by - 46, 10, 46); c.fillRect(bx + 14, by - 100, 8, 40);
      var sx2 = bx + 46; c.beginPath(); c.arc(sx2, by - 92, 12, 0, 7); c.fill(); c.beginPath(); c.arc(sx2 - 13, by - 96, 6, 0, 7); c.arc(sx2 + 13, by - 96, 6, 0, 7); c.fill();
      c.beginPath(); c.moveTo(sx2 - 12, by - 78); c.lineTo(sx2 + 12, by - 78); c.lineTo(sx2 + 18, by - 28); c.lineTo(sx2 - 18, by - 28); c.fill(); c.fillRect(sx2 - 9, by - 28, 7, 28); c.fillRect(sx2 + 2, by - 28, 7, 28); c.fillRect(sx2 - 22, by - 76, 8, 34);
      c.fillRect(bx + 20, by - 62, sx2 - bx - 24, 5);
      sepia(0.4);
    } else if (id === 'm2') {  // دفتر الرسم
      c.fillStyle = '#2a2018'; c.fillRect(0, 0, W, H);
      var pw = W * 0.46, px = W / 2 - pw / 2, py = H * 0.08, ph = H * 0.84;
      c.fillStyle = '#e7dec4'; c.fillRect(px, py, pw, ph); c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(px, py, 10, ph);
      c.strokeStyle = 'rgba(80,110,160,0.25)'; c.lineWidth = 1; for (var ln = py + 40; ln < py + ph; ln += 26) { c.beginPath(); c.moveTo(px + 14, ln); c.lineTo(px + pw - 10, ln); c.stroke(); }
      var prog = Math.min(1, t / 5);
      c.strokeStyle = '#2b3a8a'; c.lineWidth = 3; c.lineCap = 'round';
      var segs = [[0, -90, 0, -40], [0, -40, 0, 30], [0, -40, -30, 0], [0, -40, 30, -10], [0, 30, -20, 90], [0, 30, 20, 90], [-34, 4, -34, 40], [-48, 40, -20, 40], [-48, 4, -20, 4]];
      var n = prog * segs.length, mx = W / 2, my = H * 0.45;
      c.beginPath(); c.arc(mx, my - 112, 22 * Math.min(1, prog * 3), 0, 7); c.stroke();
      for (var s = 0; s < segs.length; s++) { var f = Math.max(0, Math.min(1, n - s)); if (f <= 0) break; var sg2 = segs[s]; c.beginPath(); c.moveTo(mx + sg2[0], my + sg2[1]); c.lineTo(mx + sg2[0] + (sg2[2] - sg2[0]) * f, my + sg2[1] + (sg2[3] - sg2[1]) * f); c.stroke(); }
      c.fillStyle = '#b32'; if (prog > 0.9) { c.font = 'bold 34px Aref Ruqaa, Amiri, serif'; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('بطلي', mx, my - 150); c.direction = 'ltr'; c.textAlign = 'left'; }
      sepia(0.25);
    } else if (id === 'm3') {  // السوار
      var bg = c.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.6); bg.addColorStop(0, '#5a4636'); bg.addColorStop(1, '#120c08'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      for (var b = 0; b < 14; b++) { var bxx = rnd() * W, byy = rnd() * H, br = 12 + rnd() * 34; glow(bxx + Math.sin(t * 0.3 + b) * 12, byy, br, '255,220,160', 0.08 + 0.05 * Math.sin(t + b)); }
      c.strokeStyle = '#d9d9dc'; c.lineWidth = 12; c.beginPath(); c.ellipse(W / 2, H / 2, 130, 90, -0.2, 0.15 * Math.PI, 1.85 * Math.PI); c.stroke();
      c.strokeStyle = '#8a8a90'; c.lineWidth = 4; c.beginPath(); c.ellipse(W / 2, H / 2, 130, 90, -0.2, 0.15 * Math.PI, 1.85 * Math.PI); c.stroke();
      var ga = (t * 0.6) % (Math.PI * 2); var gx = W / 2 + Math.cos(ga) * 130 * Math.cos(-0.2) - Math.sin(ga) * 90 * Math.sin(-0.2), gy = H / 2 + Math.cos(ga) * 130 * Math.sin(-0.2) + Math.sin(ga) * 90 * Math.cos(-0.2);
      glow(gx, gy, 50, '255,255,255', 0.8);
      c.fillStyle = '#e8527a'; c.beginPath(); c.arc(W / 2 + 118, H / 2 - 42, 9, 0, 7); c.fill();
      sepia(0.2);
    } else {                   // المسجّل
      c.fillStyle = '#050607'; c.fillRect(0, 0, W, H);
      var cx2 = W / 2, cy2 = H / 2;
      c.fillStyle = '#16191c'; c.fillRect(cx2 - 170, cy2 - 90, 340, 180); c.strokeStyle = '#2a2f33'; c.lineWidth = 3; c.strokeRect(cx2 - 170, cy2 - 90, 340, 180);
      c.fillStyle = '#0b0d0f'; c.fillRect(cx2 - 130, cy2 - 60, 260, 70);
      [-60, 60].forEach(function (rx) { c.save(); c.translate(cx2 + rx, cy2 - 25); c.rotate(t * (rx < 0 ? 2.2 : 1.6)); c.strokeStyle = '#8a8f93'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke(); for (var sp = 0; sp < 3; sp++) { c.rotate(Math.PI * 2 / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(20, 0); c.stroke(); } c.restore(); });
      c.fillStyle = '#d8d0b0'; c.fillRect(cx2 - 70, cy2 + 24, 140, 24); c.fillStyle = '#222'; c.font = '14px Special Elite, monospace'; c.textAlign = 'center'; c.fillText('FOR ADAM — EMT', cx2, cy2 + 40); c.textAlign = 'left';
      c.fillStyle = Math.floor(t * 2) % 2 ? '#f33' : '#511'; c.beginPath(); c.arc(cx2 + 140, cy2 - 70, 5, 0, 7); c.fill(); glow(cx2 + 140, cy2 - 70, 30, '255,50,40', 0.4);
      c.strokeStyle = 'rgba(120,230,255,0.8)'; c.lineWidth = 2; c.beginPath(); for (var wx = 0; wx < 320; wx += 3) c.lineTo(cx2 - 160 + wx, cy2 + 120 + Math.sin(wx * 0.2 + t * 14) * (3 + 22 * Math.random() * Math.abs(Math.sin(t * 1.3 + wx * 0.01)))); c.stroke();
      if (Math.random() < 0.2) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, Math.random() * H, W, 2 + Math.random() * 3); }
    }
    filmFx(t);
  }

  S.cancel = function () { if (st) finish(true); };
})();

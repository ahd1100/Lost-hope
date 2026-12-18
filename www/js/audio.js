/* ============================================================
   LAST HOPE — audio.js  (v0.2)
   كل الأصوات مولّدة برمجياً (WebAudio) بدون ملفات صوتية:
   طبقات أجواء لكل مرحلة (ريح، مطر، أنين، غربان، تقطير، صدى الأنفاق)،
   مؤثرات انفجار/نار/إنذار، علبة موسيقى للذكريات، أصوات انتقال التلفاز،
   وأصوات مخلوقات للقصة.
   ============================================================ */
(function () {
  'use strict';
  var A = LH.audio = { ctx: null, master: null, bus: null, noiseBuf: null, vol: 0.8, tension: 0, zone: 'room', amb: null };
  var tensGain = null, staticGain = null, staticTimer = null, reverb = null, revSend = null;
  var ambL = null, evtTimer = null, hum = null;

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var c = A.ctx = new AC();
    A.master = c.createGain(); A.master.gain.value = A.vol;
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
    A.master.connect(comp); comp.connect(c.destination);
    A.bus = A.master;
    var len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noiseBuf = b;
    /* صدى بسيط: ردّ دفعة مولّدة */
    var rl = Math.floor(c.sampleRate * 1.6), ib = c.createBuffer(2, rl, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var dd = ib.getChannelData(ch); for (var k = 0; k < rl; k++) dd[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / rl, 2.6); }
    reverb = c.createConvolver(); reverb.buffer = ib;
    revSend = c.createGain(); revSend.gain.value = 0.12; revSend.connect(reverb); reverb.connect(A.master);
    startAmbient();
  };
  A.setVolume = function (v) { A.vol = v; if (A.master) A.master.gain.value = v; };
  A.resume = function () { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); };

  /* ---------- لبنات أساسية ---------- */
  function tone(f, d, type, v, f2, delay, rev) {
    if (!A.ctx) return;
    var t = A.ctx.currentTime + (delay || 0);
    var o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + d);
    g.gain.setValueAtTime(v || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(A.master); if (rev) g.connect(revSend);
    o.start(t); o.stop(t + d + 0.03);
  }
  function noise(d, v, ftype, f0, f1, delay, rev, q) {
    if (!A.ctx) return;
    var t = A.ctx.currentTime + (delay || 0);
    var s = A.ctx.createBufferSource();
    s.buffer = A.noiseBuf; s.loop = true;
    var f = A.ctx.createBiquadFilter();
    f.type = ftype || 'lowpass'; if (q) f.Q.value = q;
    f.frequency.setValueAtTime(f0 || 1000, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d);
    var g = A.ctx.createGain();
    g.gain.setValueAtTime(v || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(A.master); if (rev) g.connect(revSend);
    s.start(t, Math.random()); s.stop(t + d + 0.03);
  }
  /* صوت بشري/وحش: حنجرة بمرشحات صوتية (formants) */
  function voice(f0, d, v, f1, opt) {
    if (!A.ctx) return; opt = opt || {};
    var c = A.ctx, t = c.currentTime + (opt.delay || 0);
    var o = c.createOscillator(); o.type = opt.type || 'sawtooth';
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1 || f0, t + d);
    var vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = opt.vib || 5; vg.gain.value = (opt.vibAmt || 6); vib.connect(vg); vg.connect(o.frequency);
    var fa = c.createBiquadFilter(); fa.type = 'bandpass'; fa.frequency.value = opt.f1 || 700; fa.Q.value = 5;
    var fb = c.createBiquadFilter(); fb.type = 'bandpass'; fb.frequency.value = opt.f2 || 1200; fb.Q.value = 6;
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.15, d * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(fa); o.connect(fb); fa.connect(g); fb.connect(g); g.connect(A.master); if (opt.rev !== false) g.connect(revSend);
    if (opt.noise) {
      var s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true; var nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = opt.f2 || 1200; nf.Q.value = 1.2;
      var ng = c.createGain(); ng.gain.setValueAtTime(opt.noise * v, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(nf); nf.connect(ng); ng.connect(A.master); s.start(t); s.stop(t + d + 0.05);
    }
    o.start(t); vib.start(t); o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
  }

  /* ---------- الأجواء ---------- */
  function loopNoise(ftype, freq, q, vol) {
    var c = A.ctx, s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
    var f = c.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q || 0.7;
    var g = c.createGain(); g.gain.value = vol || 0;
    s.connect(f); f.connect(g); g.connect(A.master); s.start();
    return { src: s, f: f, g: g };
  }
  function startAmbient() {
    var c = A.ctx;
    /* طنين منخفض */
    hum = c.createGain(); hum.gain.value = 0.07; hum.connect(A.master);
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(hum);
    [55, 82.4, 110.5].forEach(function (f, i) {
      var o = c.createOscillator(); o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      var g = c.createGain(); g.gain.value = i === 2 ? 0.25 : 0.6; o.connect(g); g.connect(lp); o.start();
    });
    var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    /* طبقة التوتر */
    tensGain = c.createGain(); tensGain.gain.value = 0; tensGain.connect(A.master);
    var o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 73.4;
    var o3 = c.createOscillator(); o3.type = 'sawtooth'; o3.frequency.value = 77.8;
    var lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 400;
    o2.connect(lp2); o3.connect(lp2); lp2.connect(tensGain); o2.start(); o3.start();
    /* طبقات الريح والمطر */
    ambL = { wind: loopNoise('bandpass', 380, 0.9, 0), rain: loopNoise('bandpass', 1600, 0.35, 0), room: loopNoise('lowpass', 160, 0.5, 0) };
    var wl = c.createOscillator(), wg = c.createGain(); wl.frequency.value = 0.11; wg.gain.value = 160; wl.connect(wg); wg.connect(ambL.wind.f.frequency); wl.start();
    if (A.amb) A.setAmbience(A.amb);
    scheduleEvent();
  }
  var PRESET = {
    indoor: { wind: 0.0, rain: 0.0, room: 0.05, hum: 0.07, ev: ['moan', 'creak', 'drip', 'thud', 'flicker'] },
    streets: { wind: 0.03, rain: 0.0, room: 0.0, hum: 0.03, ev: ['moan', 'crow', 'metal', 'distantshot', 'dog', 'gust'] },
    gas: { wind: 0.035, rain: 0.0, room: 0.0, hum: 0.04, ev: ['moan', 'crow', 'metal', 'creak', 'gust'] },
    tunnels: { wind: 0.02, rain: 0.0, room: 0.07, hum: 0.09, ev: ['drip', 'drip', 'moan', 'skitter', 'metal', 'rumble'] }
  };
  A.setAmbience = function (name) {
    A.amb = name || 'indoor';
    if (!A.ctx || !ambL) return;
    var p = PRESET[A.amb] || PRESET.indoor, t = A.ctx.currentTime;
    ambL.wind.g.gain.setTargetAtTime(p.wind, t, 1.2);
    ambL.room.g.gain.setTargetAtTime(p.room, t, 1.2);
    hum.gain.setTargetAtTime(p.hum, t, 1.5);
    A.preset = p;
  };
  /* المنطقة: مطر في الخارج، صدى أكبر في الأنفاق */
  A.setZone = function (theme) {
    A.zone = theme;
    if (!A.ctx || !ambL) return;
    var out = theme === 'outdoor' || theme === 'street' || theme === 'gas', t = A.ctx.currentTime;
    var rainy = out && LH.level && LH.level.weather === 'rain';
    ambL.rain.g.gain.setTargetAtTime(rainy ? 0.011 : 0, t, 0.8);
    if (revSend) revSend.gain.setTargetAtTime(theme === 'tunnel' ? 0.3 : (out ? 0.07 : 0.14), t, 0.5);
  };
  function scheduleEvent() {
    clearTimeout(evtTimer);
    evtTimer = setTimeout(function () {
      if (A.ctx && !LH.paused && A.preset) { A.event(A.preset.ev[Math.floor(Math.random() * A.preset.ev.length)]); }
      scheduleEvent();
    }, 3500 + Math.random() * 7000);
  }
  A.event = function (k) {
    switch (k) {
      case 'moan': A.distantMoan(); break;
      case 'creak': A.creak(); break;
      case 'drip': A.drip(0.6); break;
      case 'thud': noise(0.25, 0.12, 'lowpass', 220, 60, 0, true); break;
      case 'flicker': for (var i = 0; i < 4; i++) tone(100 + i * 20, 0.03, 'square', 0.03, 0, i * 0.05); break;
      case 'crow': A.crow(); break;
      case 'metal': tone(1800, 0.8, 'triangle', 0.025, 1200, 0, true); noise(0.4, 0.05, 'highpass', 4000, 2000, 0, true); break;
      case 'distantshot': noise(0.7, 0.12, 'lowpass', 900, 90, 0, true); tone(120, 0.4, 'square', 0.05, 50, 0, true); break;
      case 'dog': voice(520, 0.14, 0.05, 330, { f1: 800, f2: 1600, noise: 0.5 }); voice(480, 0.16, 0.05, 300, { f1: 800, f2: 1500, noise: 0.5, delay: 0.3 }); break;
      case 'gust': A.gust(); break;
      case 'skitter': for (var j = 0; j < 7; j++) noise(0.03, 0.05, 'highpass', 3500, 2500, j * 0.04 + Math.random() * 0.03, true); break;
      case 'rumble': noise(2.4, 0.2, 'lowpass', 160, 40, 0, true); break;
    }
  };

  A.setTension = function (x) {
    A.tension = x;
    if (tensGain && A.ctx) tensGain.gain.setTargetAtTime(x * 0.05, A.ctx.currentTime, 0.4);
  };

  /* تشويش الراديو */
  A.staticOn = function (on, vol) {
    if (!A.ctx) return;
    if (on && !staticGain) {
      var s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
      var f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.6;
      staticGain = A.ctx.createGain(); staticGain.gain.value = vol || 0.12;
      s.connect(f); f.connect(staticGain); staticGain.connect(A.master); s.start();
      staticGain._src = s; staticGain._v = vol || 0.12;
      staticTimer = setInterval(function () { if (staticGain) staticGain.gain.setTargetAtTime(Math.random() * 1.6 * staticGain._v, A.ctx.currentTime, 0.03); }, 90);
    } else if (!on && staticGain) {
      clearInterval(staticTimer);
      try { staticGain._src.stop(); } catch (e) {}
      staticGain.disconnect(); staticGain = null;
    }
  };

  /* ---------- مؤثرات اللاعب والقتال ---------- */
  A.step = function (loud) {
    var z = A.zone;
    if (z === 'tunnel') { noise(0.09, loud ? 0.12 : 0.06, 'lowpass', 700, 250, 0, true); tone(90, 0.05, 'sine', 0.03); }
    else if (z === 'street' || z === 'outdoor' || z === 'gas') noise(0.08, loud ? 0.12 : 0.05, 'bandpass', 1200, 500);
    else noise(0.07, loud ? 0.12 : 0.05, 'lowpass', 500, 200);
  };
  A.jump = function () { noise(0.08, 0.06, 'lowpass', 700, 300); };
  A.land = function () { noise(0.13, 0.16, 'lowpass', 400, 110); tone(70, 0.1, 'sine', 0.1, 40); };
  A.swing = function () { noise(0.14, 0.1, 'bandpass', 1400, 400, 0, false, 1.5); };
  A.stab = function () { noise(0.1, 0.22, 'highpass', 2400, 900); noise(0.14, 0.2, 'lowpass', 600, 120); tone(260, 0.08, 'sawtooth', 0.05, 120); };
  A.hit = function () { noise(0.13, 0.3, 'lowpass', 800, 150); tone(120, 0.13, 'square', 0.13, 50); tone(70, 0.2, 'sine', 0.14, 35); };
  A.hurt = function () { voice(210, 0.3, 0.11, 120, { f1: 600, f2: 1100, noise: 0.3 }); noise(0.15, 0.14, 'lowpass', 600, 200); };
  A.shot = function () {
    noise(0.05, 0.3, 'highpass', 3200, 1400);                 /* طقّة الإبرة */
    noise(0.16, 0.26, 'bandpass', 1100, 320, 0, false, 0.8);  /* جسم الطلقة */
    tone(150, 0.16, 'sine', 0.3, 42);                         /* دفعة منخفضة */
    noise(0.6, 0.1, 'lowpass', 1400, 180, 0.02, true);        /* صدى الغرفة */
    tone(2300, 0.04, 'triangle', 0.025, 1500, 0.01);          /* رنين معدني */
  };
  A.shotgun = function () {
    noise(0.06, 0.34, 'highpass', 2600, 1000);
    noise(0.3, 0.42, 'lowpass', 2400, 140, 0, false, 0.7);
    tone(85, 0.34, 'sine', 0.45, 26);
    noise(0.95, 0.16, 'lowpass', 1100, 120, 0.03, true);
    noise(0.04, 0.12, 'bandpass', 1800, 900, 0.5, false, 3);  /* ضخّ الماسورة */
    tone(420, 0.05, 'square', 0.05, 220, 0.52);
  };
  /* محرّك السيارة (يُحدَّث كل إطار) */
  var eng = null;
  A.engine = function (on, sp) {
    if (!A.ctx) return;
    var c = A.ctx;
    if (!on) { if (eng) { try { eng.g.gain.setTargetAtTime(0, c.currentTime, 0.2); eng.o1.stop(c.currentTime + 1); eng.o2.stop(c.currentTime + 1); } catch (e) {} eng = null; } return; }
    if (!eng) {
      var g = c.createGain(); g.gain.value = 0; var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      var o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square'; o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.bus); o1.start(); o2.start();
      eng = { g: g, o1: o1, o2: o2, lp: lp };
    }
    var f = 38 + sp * 0.11;
    eng.o1.frequency.setTargetAtTime(f, c.currentTime, 0.08); eng.o2.frequency.setTargetAtTime(f * 0.5, c.currentTime, 0.08);
    eng.lp.frequency.setTargetAtTime(380 + sp * 1.4, c.currentTime, 0.1); eng.g.gain.setTargetAtTime(0.07 + sp * 0.00012, c.currentTime, 0.15);
  };
  A.crash = function () { noise(0.4, 0.5, 'lowpass', 1800, 150); tone(90, 0.3, 'square', 0.3, 40); noise(0.2, 0.25, 'highpass', 3000, 1200, 0.05); };
  A.empty = function () { tone(1400, 0.03, 'square', 0.08); tone(900, 0.03, 'square', 0.05, 0, 0.05); };
  A.reload = function () { tone(500, 0.04, 'square', 0.1); noise(0.05, 0.1, 'highpass', 3000, 1500, 0.3); tone(350, 0.05, 'square', 0.1, 0, 0.35); tone(700, 0.04, 'square', 0.1, 0, 0.7); noise(0.06, 0.12, 'highpass', 3500, 1500, 0.72); };
  A.pickup = function () { tone(660, 0.08, 'triangle', 0.14); tone(990, 0.12, 'triangle', 0.14, 0, 0.07); };
  A.heal = function () { tone(440, 0.2, 'sine', 0.16, 660); tone(660, 0.25, 'sine', 0.14, 880, 0.15); noise(0.3, 0.05, 'highpass', 2500, 4000, 0.05); };
  A.door = function () { noise(0.4, 0.22, 'lowpass', 600, 140, 0, true); tone(90, 0.35, 'sawtooth', 0.08, 55); tone(300, 0.3, 'triangle', 0.03, 200, 0.05); };
  A.locked = function () { tone(180, 0.08, 'square', 0.1); tone(150, 0.1, 'square', 0.1, 0, 0.1); noise(0.05, 0.1, 'highpass', 3000, 2000); };
  A.glass = function () { noise(0.4, 0.3, 'highpass', 3000, 6500, 0, true); tone(2400, 0.15, 'triangle', 0.08, 1200); for (var i = 0; i < 4; i++) tone(3000 + Math.random() * 2000, 0.05, 'triangle', 0.04, 0, 0.1 + i * 0.07); };
  A.generator = function () { tone(60, 1.8, 'sawtooth', 0.25, 120); noise(1.8, 0.2, 'lowpass', 300, 900); tone(40, 2.2, 'sine', 0.2, 80); };
  A.paper = function () { noise(0.18, 0.12, 'highpass', 2500, 5500); noise(0.14, 0.09, 'bandpass', 3500, 1800, 0.12); };
  A.saveSfx = function () { tone(392, 0.5, 'triangle', 0.1, 0, 0, true); tone(523, 0.5, 'triangle', 0.1, 0, 0.18, true); tone(659, 0.9, 'triangle', 0.1, 0, 0.36, true); tone(784, 1.3, 'sine', 0.06, 0, 0.5, true); };
  A.click = function () { tone(520, 0.04, 'triangle', 0.09); };
  A.tab = function () { tone(700, 0.03, 'triangle', 0.07); tone(940, 0.04, 'triangle', 0.06, 0, 0.03); };
  A.bag = function () { noise(0.14, 0.14, 'lowpass', 1400, 300); noise(0.09, 0.1, 'highpass', 2500, 1500, 0.1); tone(220, 0.06, 'square', 0.04, 0, 0.05); };
  A.buy = function () { tone(1320, 0.07, 'triangle', 0.1); tone(1760, 0.18, 'triangle', 0.1, 0, 0.07); noise(0.05, 0.08, 'highpass', 5000, 3000, 0.02); };
  A.sell = function () { tone(880, 0.07, 'triangle', 0.1); tone(660, 0.16, 'triangle', 0.1, 0, 0.07); };
  A.deny = function () { tone(160, 0.14, 'sawtooth', 0.1, 110); };

  /* نار وانفجارات وإنذارات */
  A.fire = function () { noise(1.4, 0.28, 'bandpass', 900, 500, 0, true, 0.7); noise(0.9, 0.15, 'highpass', 3000, 6000); };
  A.fuse = function () { noise(0.5, 0.18, 'highpass', 3500, 6500); tone(2000, 0.4, 'sawtooth', 0.03, 3400); };
  A.explosion = function () {
    noise(1.8, 1.0, 'lowpass', 1800, 50, 0, true); noise(0.3, 0.7, 'highpass', 1500, 600);
    tone(70, 1.0, 'sine', 0.6, 22); tone(130, 0.5, 'sawtooth', 0.2, 35); noise(2.6, 0.25, 'lowpass', 400, 60, 0.15, true);
  };
  A.alarm = function () {
    for (var i = 0; i < 4; i++) { tone(980, 0.11, 'square', 0.06, 0, i * 0.2); tone(740, 0.11, 'square', 0.06, 0, i * 0.2 + 0.1); }
  };
  A.drip = function (v) { v = v == null ? 0.6 : v; tone(1400 + Math.random() * 500, 0.07, 'sine', 0.05 * v + 0.01, 700, 0, true); tone(900, 0.1, 'sine', 0.02 * v, 500, 0.09, true); };
  A.thunder = function () { noise(2.6, 0.55, 'lowpass', 500, 55, 0, true); noise(0.4, 0.3, 'bandpass', 1500, 300); };

  /* مخلوقات */
  A.groan = function (kind) {
    var base = kind === 'runner' ? 150 : kind === 'tank' || kind === 'mutant' ? 55 : kind === 'brute' ? 62 : kind === 'crawler' ? 110 : kind === 'screamer' ? 220 : 85;
    base *= 0.9 + Math.random() * 0.25;
    voice(base, 0.7 + Math.random() * 0.4, 0.1, base * 0.62, { f1: 500 + Math.random() * 200, f2: 900 + Math.random() * 300, noise: 0.35, vib: 4 + Math.random() * 3, vibAmt: 5 });
  };
  A.distantMoan = function () {
    if (!A.ctx) return; var b = 70 + Math.random() * 50;
    var c = A.ctx, t = c.currentTime;
    voice(b, 1.6, 0.05, b * 0.7, { f1: 450, f2: 800, noise: 0.5, vib: 3 });
  };
  A.roar = function () { voice(75, 1.2, 0.3, 38, { f1: 450, f2: 800, noise: 1.0, type: 'sawtooth' }); noise(1.0, 0.22, 'bandpass', 500, 120, 0, true); tone(45, 0.9, 'sine', 0.2, 28); };
  A.scream = function () { voice(820, 1.1, 0.16, 1500, { f1: 1200, f2: 2600, noise: 0.5, vib: 9, vibAmt: 35 }); voice(1000, 1.0, 0.06, 1700, { f1: 1500, f2: 3000, delay: 0.05, type: 'square' }); noise(1.1, 0.08, 'highpass', 3000, 5000, 0, true); };
  A.screamWind = function () { tone(500, 0.9, 'sawtooth', 0.05, 1100, 0, true); };
  A.crow = function () { for (var i = 0; i < 3; i++) voice(780 - i * 40, 0.17, 0.05, 520, { f1: 900, f2: 1600, noise: 0.8, delay: i * 0.26, type: 'sawtooth' }); };
  A.gust = function () { noise(2.4, 0.1, 'bandpass', 300, 900, 0, true, 0.8); };
  A.creak = function () { tone(180 + Math.random() * 120, 0.9, 'sawtooth', 0.035, 90 + Math.random() * 50, 0, true); noise(0.6, 0.03, 'bandpass', 700, 300, 0, true); };
  A.gate = function () { tone(200, 1.8, 'sawtooth', 0.06, 130, 0, true); noise(1.6, 0.08, 'bandpass', 900, 350, 0, true, 3); tone(1200, 1.2, 'triangle', 0.015, 800, 0.2, true); };
  A.chain = function () { for (var i = 0; i < 6; i++) { tone(2600 + Math.random() * 900, 0.04, 'triangle', 0.07, 0, i * 0.06); noise(0.03, 0.07, 'highpass', 5000, 3000, i * 0.06); } };
  A.heart = function () { tone(60, 0.12, 'sine', 0.3, 40); tone(55, 0.14, 'sine', 0.25, 38, 0.16); };
  A.stinger = function () { tone(110, 1.2, 'sawtooth', 0.12, 80, 0, true); tone(116, 1.2, 'sawtooth', 0.1, 76, 0, true); tone(740, 0.5, 'square', 0.04, 600, 0.02, true); noise(0.5, 0.2, 'lowpass', 1000, 80); };
  A.win = function () { tone(392, 0.4, 'triangle', 0.16); tone(523, 0.4, 'triangle', 0.16, 0, 0.25); tone(659, 0.8, 'triangle', 0.16, 0, 0.5); };

  /* ---------- القصة والقوائم ---------- */
  /* علبة موسيقى للذكريات */
  A.musicBox = function (dur) {
    var notes = [659, 784, 880, 784, 659, 587, 659, 523, 587, 659, 587, 523, 494, 523], n = Math.floor((dur || 6) / 0.42);
    for (var i = 0; i < n; i++) {
      var f = notes[i % notes.length] * (i >= notes.length * 2 ? 0.5 : 1);
      tone(f, 1.0, 'sine', 0.07, 0, i * 0.42, true); tone(f * 2.01, 0.5, 'sine', 0.025, 0, i * 0.42, true);
    }
  };
  /* انتقال التلفاز: إغلاق ثم فتح */
  A.tvOff = function () {
    noise(0.5, 0.35, 'highpass', 1500, 9000); tone(15000 > 8000 ? 7800 : 7800, 0.55, 'sine', 0.05, 90);
    tone(60, 0.5, 'sine', 0.3, 20); noise(0.18, 0.4, 'bandpass', 4000, 800, 0.35);
  };
  A.tvOn = function () {
    tone(120, 0.35, 'sawtooth', 0.14, 60); noise(0.9, 0.3, 'bandpass', 3000, 6000); tone(7800, 0.5, 'sine', 0.035, 7800, 0.05);
    tone(40, 0.4, 'sine', 0.3, 80); for (var i = 0; i < 6; i++) noise(0.06, 0.14, 'highpass', 2500, 5000, 0.25 + i * 0.11);
  };
  A.tvStatic = function (d) { noise(d || 0.6, 0.28, 'highpass', 1000, 6000); };
  A.menuHover = function () { tone(300, 0.05, 'triangle', 0.05); };
  A.menuSelect = function () { tone(180, 0.18, 'sawtooth', 0.12, 90); noise(0.12, 0.12, 'lowpass', 900, 200); };
  A.radioBeep = function () { tone(1000, 0.08, 'sine', 0.08); tone(1000, 0.08, 'sine', 0.08, 0, 0.14); };
  A.typeTick = function () { tone(1800 + Math.random() * 300, 0.012, 'square', 0.015); };
  A.sigh = function () { voice(190, 0.9, 0.05, 110, { f1: 500, f2: 900, noise: 1.2, rev: true }); };
  A.breath = function () { noise(0.7, 0.05, 'bandpass', 900, 500, 0, true); };
})();

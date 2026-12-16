/* ============================================================
   LAST HOPE — audio.js
   كل الأصوات مولّدة برمجياً (WebAudio) بدون ملفات صوتية:
   خفيفة على الذاكرة وتعمل دون إنترنت.
   ============================================================ */
(function () {
  'use strict';
  var A = LH.audio = { ctx: null, master: null, noiseBuf: null, vol: 0.8, tension: 0 };
  var ambGain = null, tensGain = null, staticGain = null, staticTimer = null;

  /* يجب استدعاؤها بعد أول لمسة من المستخدم (قيد المتصفحات) */
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    A.master = A.ctx.createGain();
    A.master.gain.value = A.vol;
    A.master.connect(A.ctx.destination);
    var len = A.ctx.sampleRate, b = A.ctx.createBuffer(1, len, A.ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noiseBuf = b;
    startAmbient();
  };

  A.setVolume = function (v) { A.vol = v; if (A.master) A.master.gain.value = v; };

  function tone(f, d, type, v, f2, delay) {
    if (!A.ctx) return;
    var t = A.ctx.currentTime + (delay || 0);
    var o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + d);
    g.gain.setValueAtTime(v || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(A.master);
    o.start(t); o.stop(t + d + 0.03);
  }
  function noise(d, v, ftype, f0, f1, delay) {
    if (!A.ctx) return;
    var t = A.ctx.currentTime + (delay || 0);
    var s = A.ctx.createBufferSource();
    s.buffer = A.noiseBuf; s.loop = true;
    var f = A.ctx.createBiquadFilter();
    f.type = ftype || 'lowpass';
    f.frequency.setValueAtTime(f0 || 1000, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d);
    var g = A.ctx.createGain();
    g.gain.setValueAtTime(v || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(A.master);
    s.start(t); s.stop(t + d + 0.03);
  }

  /* أجواء: طنين منخفض + طبقة توتر تعلو عند المطاردة */
  function startAmbient() {
    var c = A.ctx;
    ambGain = c.createGain(); ambGain.gain.value = 0.07; ambGain.connect(A.master);
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.connect(ambGain);
    [55, 82.4, 110.5].forEach(function (f, i) {
      var o = c.createOscillator(); o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      var g = c.createGain(); g.gain.value = i === 2 ? 0.25 : 0.6;
      o.connect(g); g.connect(lp); o.start();
    });
    var lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    tensGain = c.createGain(); tensGain.gain.value = 0; tensGain.connect(A.master);
    var o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 73.4;
    var o3 = c.createOscillator(); o3.type = 'sawtooth'; o3.frequency.value = 77.8;
    var lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 400;
    o2.connect(lp2); o3.connect(lp2); lp2.connect(tensGain); o2.start(); o3.start();
  }
  A.setTension = function (x) {
    A.tension = x;
    if (tensGain) tensGain.gain.setTargetAtTime(x * 0.05, A.ctx.currentTime, 0.4);
  };

  /* تشويش الراديو (للمقدمة) */
  A.staticOn = function (on) {
    if (!A.ctx) return;
    if (on && !staticGain) {
      var s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
      var f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.6;
      staticGain = A.ctx.createGain(); staticGain.gain.value = 0.12;
      s.connect(f); f.connect(staticGain); staticGain.connect(A.master); s.start();
      staticGain._src = s;
      staticTimer = setInterval(function () {
        if (staticGain) staticGain.gain.setTargetAtTime(Math.random() * 0.2, A.ctx.currentTime, 0.03);
      }, 90);
    } else if (!on && staticGain) {
      clearInterval(staticTimer);
      try { staticGain._src.stop(); } catch (e) {}
      staticGain.disconnect(); staticGain = null;
    }
  };

  /* المؤثرات */
  A.step = function (loud) { noise(0.07, loud ? 0.12 : 0.05, 'lowpass', 500, 200); };
  A.jump = function () { noise(0.08, 0.06, 'lowpass', 700, 300); };
  A.land = function () { noise(0.12, 0.14, 'lowpass', 400, 120); };
  A.swing = function () { noise(0.15, 0.1, 'bandpass', 900, 300); };
  A.hit = function () { noise(0.12, 0.28, 'lowpass', 800, 150); tone(120, 0.12, 'square', 0.12, 50); };
  A.hurt = function () { tone(220, 0.25, 'sawtooth', 0.18, 90); noise(0.15, 0.12, 'lowpass', 600, 200); };
  A.shot = function () { noise(0.3, 0.55, 'lowpass', 3500, 200); tone(180, 0.2, 'square', 0.25, 40); };
  A.shotgun = function () { noise(0.5, 0.8, 'lowpass', 2500, 120); tone(90, 0.35, 'square', 0.35, 30); };
  A.empty = function () { tone(1400, 0.03, 'square', 0.08); };
  A.reload = function () { tone(500, 0.04, 'square', 0.1); tone(350, 0.05, 'square', 0.1, 0, 0.35); tone(700, 0.04, 'square', 0.1, 0, 0.7); };
  A.pickup = function () { tone(660, 0.08, 'triangle', 0.14); tone(990, 0.12, 'triangle', 0.14, 0, 0.07); };
  A.heal = function () { tone(440, 0.2, 'sine', 0.16, 660); tone(660, 0.25, 'sine', 0.14, 880, 0.15); };
  A.door = function () { noise(0.35, 0.22, 'lowpass', 600, 150); tone(90, 0.3, 'sawtooth', 0.08, 60); };
  A.locked = function () { tone(180, 0.08, 'square', 0.1); tone(150, 0.1, 'square', 0.1, 0, 0.1); };
  A.glass = function () { noise(0.35, 0.3, 'highpass', 3000, 6000); tone(2400, 0.15, 'triangle', 0.08, 1200); };
  A.generator = function () { tone(60, 1.6, 'sawtooth', 0.25, 120); noise(1.6, 0.2, 'lowpass', 300, 900); };
  A.groan = function (kind) {
    var base = kind === 'runner' ? 150 : kind === 'tank' ? 55 : kind === 'crawler' ? 110 : 85;
    base *= 0.9 + Math.random() * 0.25;
    tone(base, 0.7, 'sawtooth', 0.09, base * 0.6);
    noise(0.6, 0.05, 'bandpass', base * 6, base * 3);
  };
  A.roar = function () { tone(70, 1.1, 'sawtooth', 0.3, 35); noise(1.0, 0.25, 'bandpass', 500, 120); };
  A.scream = function () { tone(900, 0.8, 'sawtooth', 0.12, 1400); tone(1000, 0.8, 'square', 0.06, 1500, 0.05); };
  A.heart = function () { tone(60, 0.12, 'sine', 0.3, 40); tone(55, 0.14, 'sine', 0.25, 38, 0.16); };
  A.click = function () { tone(520, 0.04, 'triangle', 0.09); };
  A.thunder = function () { noise(2.2, 0.5, 'lowpass', 500, 60); };
  A.win = function () { tone(392, 0.4, 'triangle', 0.16); tone(523, 0.4, 'triangle', 0.16, 0, 0.25); tone(659, 0.8, 'triangle', 0.16, 0, 0.5); };
})();

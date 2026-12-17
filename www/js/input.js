/* ============================================================
   LAST HOPE — input.js
   جويستيك عائم + أزرار قليلة قابلة للسحب والتخصيص + لوحة مفاتيح للتجربة.
   الأزرار: stick, crouch, jump, attack, interact, switch, bag, heal
   (الكشاف والتذخير ورمي الزجاجات: تلقائي أو من الشنطة/تبديل السلاح)
   ============================================================ */
(function () {
  'use strict';
  var I = LH.input = { held: {}, edge: {}, axis: 0, editing: false };
  var kb = { left: false, right: false, run: false }, stickAxis = 0;

  /* مواضع افتراضية (مركز الزر كنسبة مئوية من الشاشة) */
  var DEFAULT_LAYOUT = {
    stick:    { x: 13, y: 70 },  crouch: { x: 28, y: 87 },
    attack:   { x: 90, y: 72 },  jump:   { x: 77, y: 87 },
    interact: { x: 89, y: 43 },  switch: { x: 67, y: 71 },
    bag:      { x: 61, y: 89 },  heal:   { x: 76, y: 62 }
  };
  I.layout = {};

  I.press = function (a) {
    if (I.editing) return;
    if (a === 'left' || a === 'right' || a === 'run') { kb[a] = true; return; }
    if (a === 'crouch') { I.held.crouch = true; return; }
    I.edge[a] = true;
  };
  I.release = function (a) {
    if (a === 'left' || a === 'right' || a === 'run') kb[a] = false;
    else if (a === 'crouch') I.held.crouch = false;
  };
  I.take = function (a) { if (I.edge[a]) { I.edge[a] = false; return true; } return false; };
  I.clear = function () { I.held = {}; I.edge = {}; kb.left = kb.right = kb.run = false; stickAxis = 0; I.axis = 0; resetKnob(); };
  I.update = function () { I.axis = stickAxis !== 0 ? stickAxis : ((kb.right ? 1 : 0) - (kb.left ? 1 : 0)) * (kb.run ? 1 : 0.78); };

  var KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'run', ShiftRight: 'run',
    ArrowDown: 'crouch', KeyS: 'crouch', ControlLeft: 'crouchT', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    KeyJ: 'attack', KeyK: 'attack', KeyE: 'interact', KeyR: 'reload', KeyQ: 'switch', KeyF: 'flash', KeyH: 'heal',
    KeyG: 'throw', Escape: 'pause', KeyI: 'inv', Tab: 'inv', KeyC: 'crouchT'
  };

  /* ---------- الجويستيك ---------- */
  var stick, knob, stickId = null;
  function resetKnob() { if (knob) knob.style.transform = 'translate(-50%,-50%)'; }
  function stickMove(e) {
    var r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var maxR = r.width * 0.36, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1;
    var k = Math.min(1, maxR / d), kx = dx * k, ky = dy * k;
    knob.style.transform = 'translate(calc(-50% + ' + kx + 'px), calc(-50% + ' + ky + 'px))';
    stickAxis = LH.clamp(dx / maxR, -1, 1);
  }

  /* ---------- التخصيص ---------- */
  I.applyLayout = function () {
    var ids = Object.keys(DEFAULT_LAYOUT);
    ids.forEach(function (id) {
      var el = document.querySelector('[data-ctl="' + id + '"]'); if (!el) return;
      var p = I.layout[id] || DEFAULT_LAYOUT[id], d = DEFAULT_LAYOUT[id];
      el.style.left = (p.x != null ? p.x : d.x) + '%'; el.style.top = (p.y != null ? p.y : d.y) + '%';
      el.style.setProperty('--s', p.s || 1);
    });
  };
  I.sel = null; I.onSelect = null;
  I.select = function (id) {
    I.sel = id;
    Array.prototype.forEach.call(document.querySelectorAll('#touch [data-ctl]'), function (e) { e.classList.toggle('sel', e.getAttribute('data-ctl') === id); });
    if (I.onSelect) I.onSelect(id, id ? ((I.layout[id] && I.layout[id].s) || 1) : 1);
  };
  I.setScale = function (id, sc) {
    if (!id) return; var d = DEFAULT_LAYOUT[id], p = I.layout[id] || { x: d.x, y: d.y };
    p.s = Math.round(sc * 100) / 100; I.layout[id] = p; I.applyLayout(); I.saveLayout();
  };
  I.saveLayout = function () { LH.saveJSON('lh_layout', I.layout); };
  I.resetLayout = function () { I.layout = {}; LH.store.del('lh_layout'); I.applyLayout(); };
  I.setEditing = function (on) {
    I.editing = on; I.clear(); if (!on) I.select(null);
    document.getElementById('touch').classList.toggle('editing', on);
  };

  function bindDrag(el, id) {
    var dragging = false;
    el.addEventListener('pointerdown', function (e) {
      if (!I.editing) return;
      e.preventDefault(); dragging = true; try { el.setPointerCapture(e.pointerId); } catch (x) {}
      el.classList.add('drag'); I.select(id);
    });
    el.addEventListener('pointermove', function (e) {
      if (!I.editing || !dragging) return;
      var app = document.getElementById('app').getBoundingClientRect();
      var x = LH.clamp((e.clientX - app.left) / app.width * 100, 4, 96), y = LH.clamp((e.clientY - app.top) / app.height * 100, 6, 94);
      I.layout[id] = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, s: (I.layout[id] && I.layout[id].s) || 1 };
      el.style.left = x + '%'; el.style.top = y + '%';
    });
    var up = function () { if (dragging) { dragging = false; el.classList.remove('drag'); I.saveLayout(); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  I.init = function () {
    I.layout = LH.loadJSON('lh_layout', {}) || {};
    window.addEventListener('keydown', function (e) {
      var a = KEYS[e.code]; if (!a) return;
      if (LH.scene === 'play') e.preventDefault();
      if (!e.repeat) I.press(a);
    });
    window.addEventListener('keyup', function (e) { var a = KEYS[e.code]; if (a) I.release(a); });
    window.addEventListener('blur', I.clear);

    stick = document.getElementById('stick'); knob = document.getElementById('stick-knob');
    stick.addEventListener('pointerdown', function (e) {
      e.preventDefault(); LH.audio.init();
      if (I.editing) return;
      stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (x) {}
      stickMove(e);
    });
    stick.addEventListener('pointermove', function (e) { if (e.pointerId === stickId && !I.editing) stickMove(e); });
    var sup = function (e) { if (e.pointerId === stickId) { stickId = null; stickAxis = 0; resetKnob(); } };
    stick.addEventListener('pointerup', sup); stick.addEventListener('pointercancel', sup); stick.addEventListener('lostpointercapture', sup);
    bindDrag(stick, 'stick');

    var btns = document.querySelectorAll('#touch [data-act]');
    Array.prototype.forEach.call(btns, function (b) {
      var act = b.getAttribute('data-act'), id = b.getAttribute('data-ctl');
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (I.editing) return;
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
        b.classList.add('on'); LH.audio.init(); I.press(act);
      });
      var up = function () { b.classList.remove('on'); I.release(act); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      bindDrag(b, id);
    });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    I.applyLayout();
  };
})();

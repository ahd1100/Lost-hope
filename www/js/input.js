/* ============================================================
   LAST HOPE — input.js
   التحكم باللمس (أزرار على الشاشة) + لوحة المفاتيح للتجربة على الحاسوب.
   أزرار "الإمساك": left, right, run, crouch
   أزرار "الضغطة": jump, attack, interact, reload, switch, flash, heal, throw, pause, inv
   ============================================================ */
(function () {
  'use strict';
  var I = LH.input = { held: {}, edge: {} };
  var HOLD = { left: 1, right: 1, run: 1, crouch: 1 };

  I.press = function (a) { if (HOLD[a]) I.held[a] = true; else I.edge[a] = true; };
  I.release = function (a) { if (HOLD[a]) I.held[a] = false; };
  I.take = function (a) { if (I.edge[a]) { I.edge[a] = false; return true; } return false; };
  I.clear = function () { I.held = {}; I.edge = {}; };

  var KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'run', ShiftRight: 'run', ArrowDown: 'crouch', KeyS: 'crouch', ControlLeft: 'crouch',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    KeyJ: 'attack', KeyK: 'attack', KeyE: 'interact', KeyR: 'reload', KeyQ: 'switch',
    KeyF: 'flash', KeyH: 'heal', KeyG: 'throw', Escape: 'pause', KeyI: 'inv', Tab: 'inv'
  };

  I.init = function () {
    window.addEventListener('keydown', function (e) {
      var a = KEYS[e.code];
      if (!a) return;
      if (LH.scene === 'play') e.preventDefault();
      if (!e.repeat) I.press(a);
    });
    window.addEventListener('keyup', function (e) {
      var a = KEYS[e.code]; if (a) I.release(a);
    });
    window.addEventListener('blur', I.clear);

    /* أزرار اللمس: كل زر له data-act */
    var btns = document.querySelectorAll('#touch [data-act]');
    Array.prototype.forEach.call(btns, function (b) {
      var act = b.getAttribute('data-act');
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
        b.classList.add('on');
        LH.audio.init();
        I.press(act);
      });
      var up = function (e) { b.classList.remove('on'); I.release(act); };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
    });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };
})();

/* ============================================================
   LAST HOPE — main.js
   نقطة التشغيل: تحميل الإعدادات، حلقة اللعبة، اختيار المشهد.
   ============================================================ */
(function () {
  'use strict';
  LH.scene = 'boot';
  LH.paused = false;

  function boot() {
    LH.settings = Object.assign({ vol: 0.8, vib: true, bo: 0.7, bs: 1 }, LH.loadJSON('lh_settings', {}));
    LH.render.init(LH.$('game'));
    LH.input.init();
    LH.ui.init();
    LH.ui.applySettings();

    /* أول لمسة تفعّل الصوت (قيد المتصفحات) */
    var unlock = function () { LH.audio.init(); };
    document.addEventListener('pointerdown', unlock, { once: false });
    document.addEventListener('keydown', unlock, { once: false });

    LH.intro.start();
    var last = performance.now();
    function frame(ts) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
      switch (LH.scene) {
        case 'intro': LH.intro.update(dt); LH.render.intro(LH.intro.t, dt); break;
        case 'menu': LH.render.menu(dt); break;
        case 'play':
          if (!LH.paused) LH.game.update(dt);
          LH.render.world(LH.paused ? 0 : dt);
          break;
      }
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('error', function (e) {
    try { console.error('LH error:', e.message, e.filename, e.lineno); } catch (x) {}
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

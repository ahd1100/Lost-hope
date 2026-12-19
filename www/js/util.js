/* ============================================================
   LAST HOPE — util.js
   أدوات مساعدة عامة + التخزين المحلي (يعمل دون إنترنت)
   ============================================================ */
(function () {
  'use strict';
  var LH = window.LH = {};
  LH.VERSION = '0.3.2';
  LH.W = 960;          // عرض العالم المنطقي (يتغير حسب نسبة الشاشة)
  LH.H = 540;          // ارتفاع العالم المنطقي
  LH.GROUND = 450;     // مستوى الأرض (y لقدم الشخصية)

  LH.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  LH.lerp = function (a, b, t) { return a + (b - a) * t; };
  LH.rand = function (a, b) { return a + Math.random() * (b - a); };
  LH.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  LH.$ = function (id) { return document.getElementById(id); };

  /* التخزين: localStorage مع بديل في الذاكرة إن لم يتوفر */
  var mem = {};
  LH.store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return mem.hasOwnProperty(k) ? mem[k] : null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  };
  LH.loadJSON = function (k, def) {
    try { var s = LH.store.get(k); return s ? JSON.parse(s) : def; } catch (e) { return def; }
  };
  LH.saveJSON = function (k, v) { LH.store.set(k, JSON.stringify(v)); };

  LH.vibrate = function (ms) {
    if (LH.settings && LH.settings.vib && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
  };
})();

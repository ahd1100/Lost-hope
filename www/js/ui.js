/* ============================================================
   LAST HOPE — ui.js (v0.2)
   القائمة، HUD، الخريطة الصغيرة، الشنطة، المتجر، الأوراق، الإعدادات،
   تخصيص الأزرار، تأثير التلفاز، الحفظ، نهاية الفصل.
   ============================================================ */
(function () {
  'use strict';
  var $ = LH.$;
  var ui = LH.ui = {};
  var OVERLAYS = ['note', 'dialog', 'shop', 'inventory', 'pause', 'settings', 'collection', 'confirm', 'wires'];
  var cache = {}, lastMM = 0, subT = null, saveT = null, settingsFrom = 'menu', noteFrom = null, ecgTimer = null;

  function show(id) { $(id).classList.remove('hidden'); }
  function hide(id) { $(id).classList.add('hidden'); }
  function setTxt(id, v) { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
  function setW(id, v) { v = Math.round(LH.clamp(v, 0, 100)); if (cache[id] !== v) { cache[id] = v; $(id).style.width = v + '%'; } }
  function click() { LH.audio.click(); }
  function anyOverlay() { return OVERLAYS.some(function (o) { return !$(o).classList.contains('hidden'); }); }
  function S() { return LH.game.S(); }

  /* رسوم الذخيرة: طلقات مسدس نحاسية وخراطيش شوتغن */
  function bullet(x) {
    return '<g transform="translate(' + x + ' 0)"><path d="M0 14 C0 6 3 3 5 2 C7 3 10 6 10 14 Z" fill="#c8753c"/><path d="M2.5 12 C2.5 8 3.5 6 4.5 5" stroke="#f0b98a" stroke-width="1.3" fill="none"/>' +
      '<rect x="0" y="14" width="10" height="20" fill="#d9a93f"/><rect x="2" y="14" width="2.4" height="20" fill="#f6dc8c"/><rect x="0" y="34" width="10" height="2" fill="#8a6a1f"/><rect x="-.6" y="36" width="11.2" height="3" rx="1" fill="#c8982f"/></g>';
  }
  function shell(x) {
    return '<g transform="translate(' + x + ' 0)"><path d="M0 5 Q0 2 3 2 H11 Q14 2 14 5 V27 H0 Z" fill="#b8231c"/><rect x="2.5" y="4" width="2.6" height="23" fill="#e8604f"/>' +
      '<path d="M3.5 2 V6 M7 2 V7 M10.5 2 V6" stroke="#6e100c" stroke-width="1"/><rect x="0" y="27" width="14" height="10" fill="#d9a93f"/><rect x="2.5" y="27" width="2.6" height="10" fill="#f6dc8c"/><rect x="-.8" y="36" width="15.6" height="3.5" rx="1" fill="#b98a27"/></g>';
  }
  var ART = {
    pistolAmmo: '<svg class="ammo-ic" viewBox="0 0 40 40" aria-hidden="true">' + bullet(2) + bullet(15) + bullet(28) + '</svg>',
    shells: '<svg class="ammo-ic" viewBox="0 0 40 41" aria-hidden="true">' + shell(4) + shell(22) + '</svg>'
  };
  function setIcon(el, id, ic) { if (ART[id]) el.innerHTML = ART[id]; else el.textContent = ic; }

  /* ---------- الإعدادات ---------- */
  ui.applySettings = function () {
    var s = LH.settings, r = document.documentElement.style;
    r.setProperty('--bo', s.bo); r.setProperty('--bs', s.bs);
    LH.audio.setVolume(s.vol);
    $('s-vol').value = Math.round(s.vol * 100); $('s-bo').value = Math.round(s.bo * 100); $('s-bs').value = Math.round(s.bs * 100); $('s-vib').checked = !!s.vib; $('s-q').value = s.quality || 'auto';
  };
  function saveSettings() { LH.saveJSON('lh_settings', LH.settings); }

  /* ---------- التهيئة ---------- */
  ui.init = function () {
    $('ver').textContent = LH.VERSION;
    ['bold 20px Cairo', '400 20px Cairo', '700 20px "Reem Kufi"', '400 20px Amiri', '400 20px "Aref Ruqaa"', '400 20px "Special Elite"'].forEach(function (f) { try { document.fonts.load(f, 'أبجد abc'); } catch (e) {} });
    var mb = document.querySelectorAll('.mbtn');
    Array.prototype.forEach.call(mb, function (b) { b.addEventListener('pointerenter', function () { LH.audio.menuHover(); }); });
    $('m-new').onclick = function () { LH.audio.init(); click(); ui.newGame(); };
    $('m-continue').onclick = function () { LH.audio.init(); click(); leaveMenu(function () { ui.startGame(false); }); };
    $('m-settings').onclick = function () { LH.audio.init(); click(); openSettings('menu'); };
    $('m-collection').onclick = function () { LH.audio.init(); click(); ui.collection(); };
    $('m-exit').onclick = function () { click(); if (window.AndroidBridge && AndroidBridge.exitApp) AndroidBridge.exitApp(); else try { window.close(); } catch (e) {} };

    $('btn-pause').onclick = function () { click(); ui.pause(); };
    $('p-resume').onclick = function () { click(); closeOv('pause'); };
    $('p-restart').onclick = function () { click(); confirmBox('الرجوع إلى آخر نقطة حفظ؟ ستفقد التقدم بعدها.', function () { closeOv('pause'); LH.drive && LH.drive.stop && LH.drive.stop(); ui.startGame(false, true); }); };
    $('wr-cancel').onclick = function () { click(); closeOv('wires'); };
    $('p-settings').onclick = function () { click(); openSettings('pause'); };
    $('p-menu').onclick = function () { click(); LH.game.save(); closeOv('pause'); ui.toMenu(); };
    $('s-back').onclick = function () { click(); saveSettings(); hide('settings'); if (settingsFrom === 'pause') show('pause'); };
    $('s-vol').oninput = function () { LH.settings.vol = this.value / 100; LH.audio.setVolume(LH.settings.vol); };
    $('s-bo').oninput = function () { LH.settings.bo = this.value / 100; ui.applySettings(); };
    $('s-bs').oninput = function () { LH.settings.bs = this.value / 100; ui.applySettings(); };
    $('s-q').onchange = function () { LH.settings.quality = this.value; saveSettings(); if (LH.applyQuality) LH.applyQuality(); };
    $('s-vib').onchange = function () { LH.settings.vib = this.checked; };
    $('s-del').onclick = function () { click(); confirmBox('حذف التقدم المحفوظ نهائياً؟', function () { LH.game.deleteSave(); ui.refreshMenu(); LH.ui.toast('تم الحذف'); }); };
    $('s-edit').onclick = function () { click(); startEdit(); };
    $('c-back').onclick = function () { click(); hide('collection'); };
    $('note-close').onclick = function () { click(); closeNote(); };
    $('i-close').onclick = function () { click(); ui.closeInventory(); };
    $('shop-close').onclick = function () { click(); closeOv('shop'); };
    $('g-retry').onclick = function () { click(); hide('gameover'); ui.startGame(false, true); };
    $('g-menu').onclick = function () { click(); hide('gameover'); ui.toMenu(); };
    $('e-menu').onclick = function () { click(); hide('end'); ui.toMenu(); };
    Array.prototype.forEach.call(document.querySelectorAll('#inv-tabs button'), function (b) {
      b.onclick = function () { LH.audio.tab(); inv.tab = b.getAttribute('data-tab'); inv.sel = null; inv.combine = null; renderInv(); };
    });
    $('inv-flash').onclick = function () { LH.game.cycleFlash(); renderInv(); };
    $('inv-reload').onclick = function () { LH.game.reload(); renderInv(); };
    $('eb-size').oninput = function () { LH.input.setScale(LH.input.sel, this.value / 100); };
    $('eb-reset').onclick = function () { click(); LH.input.resetLayout(); $('eb-size').value = 100; };
    $('eb-done').onclick = function () { click(); endEdit(); };
    LH.input.onSelect = function (id, sc) {
      var N = { stick: 'الجويستيك', crouch: 'انحناء', jump: 'قفز', attack: 'إطلاق', interact: 'تفاعل', switch: 'تبديل السلاح', bag: 'الشنطة', heal: 'علاج' };
      $('eb-sel').textContent = id ? 'حجم: ' + N[id] : 'اختر زراً'; $('eb-size').value = Math.round(sc * 100);
    };
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Escape' && LH.scene !== 'play') ui.back();
      if ((e.code === 'KeyI' || e.code === 'Tab') && !$('inventory').classList.contains('hidden')) { e.preventDefault(); ui.closeInventory(); }
      if (e.code === 'Escape' && !$('inventory').classList.contains('hidden')) ui.closeInventory();
    });
  };

  /* ---------- القائمة ---------- */
  ui.refreshMenu = function () { $('m-continue').disabled = !LH.game.hasSave(); };
  ui.toMenu = function () {
    if (LH.drive && LH.drive.active) LH.drive.stop(); ui.driveMode(false);
    LH.scene = 'menu'; LH.paused = false; LH.input.clear();
    hide('hud'); hide('touch'); hide('gameover'); hide('end'); hide('story');
    OVERLAYS.forEach(hide);
    show('menu');
    LH.audio.setTension(0); LH.audio.setAmbience('indoor'); LH.audio.setZone('room'); LH.audio.staticOn(false);
    ui.refreshMenu();
    var pr = LH.loadJSON('lh_profile', null); $('who').textContent = pr && pr.name ? 'اللاعب: ' + pr.name : '';
  };
  /* ---------- الشعار وتسجيل الدخول ---------- */
  ui.boot = function () {
    LH.scene = 'menu'; hide('hud'); hide('touch');
    show('splash');
    var prof = LH.loadJSON('lh_profile', null);
    var finish = function () { ui.toMenu(); };
    setTimeout(function () {
      LH.loading.show(function () {
        if (prof && prof.name) finish(); else show('login');
      });
      hide('splash');
    }, 4000);
    var done = function (p) { LH.saveJSON('lh_profile', p); hide('login'); LH.audio.init(); finish(); };
    $('lg-google').onclick = function () { LH.audio.init(); click(); $('lg-note').textContent = 'الدخول بـ Google يحتاج اتصالاً بالإنترنت وسيتوفر في تحديث قادم. تابع كضيف أو أنشئ حساباً محلياً.'; };
    $('lg-guest').onclick = function () { LH.audio.init(); click(); done({ type: 'guest', name: 'ضيف' }); };
    $('lg-create').onclick = function () { LH.audio.init(); click(); show('lg-form'); $('lg-note').textContent = 'الحساب يُحفظ على هذا الجهاز.'; $('lg-name').focus(); };
    $('lg-ok').onclick = function () { var n = $('lg-name').value.trim(); if (!n) { $('lg-note').textContent = 'اكتب اسماً أولاً'; return; } click(); done({ type: 'local', name: n }); };
  };
  /* تعتيم قصير للانتقال بين الممرات */
  ui.fade = function (mid) {
    var f = $('fade'); LH.paused = true; f.classList.add('on');
    setTimeout(function () { mid(); setTimeout(function () { f.classList.remove('on'); LH.paused = false; LH.input.clear(); }, 350); }, 650);
  };
  /* ---------- لغز الأسلاك (مثل Among Us) ---------- */
  var WCOL = ['#e5322d', '#2f6fe8', '#f2c230', '#e84fb8'];
  ui.showWires = function (cb) {
    LH.paused = true; show('wires');
    var L = $('wr-l'), R = $('wr-r'), svg = $('wr-svg'); L.innerHTML = ''; R.innerHTML = ''; svg.innerHTML = '';
    var order = [0, 1, 2, 3].sort(function () { return Math.random() - 0.5; }), sel = null, done = 0;
    var box = $('wr-box'), bw = box.clientWidth || 480;
    function ty(i) { return 22 + i * 52; }
    for (var i = 0; i < 4; i++) {
      (function (i) {
        var a = document.createElement('div'); a.className = 'wr-t'; a.style.background = WCOL[i]; a.style.top = ty(i) + 'px'; L.appendChild(a);
        a.onclick = function () { LH.audio.click(); if (sel) sel.classList.remove('sel'); sel = a; a.classList.add('sel'); a._i = i; };
        var b = document.createElement('div'); b.className = 'wr-t'; b.style.background = WCOL[order[i]]; b.style.top = ty(i) + 'px'; R.appendChild(b);
        b.onclick = function () {
          if (!sel) return;
          var li = sel._i;
          if (order[i] === li) {
            LH.audio.pickup(); sel.classList.remove('sel'); sel.classList.add('done'); b.classList.add('done');
            var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            ln.setAttribute('x1', 40); ln.setAttribute('y1', ty(li) + 12); ln.setAttribute('x2', bw - 40); ln.setAttribute('y2', ty(i) + 12);
            ln.setAttribute('stroke', WCOL[li]); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-linecap', 'round'); svg.appendChild(ln);
            sel = null; done++;
            if (done === 4) { LH.audio.generator(); setTimeout(function () { closeOv('wires'); cb(); }, 600); }
          } else { LH.audio.deny(); b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); sel.classList.remove('sel'); sel = null; }
        };
      })(i);
    }
  };
  /* وضع القيادة: إخفاء عناصر المشي وتغيير أسماء الأزرار */
  var DRV_LBL = { jump: 'مسار ↑', crouch: 'مسار ↓', attack: 'نيترو' }, DRV_ORIG = {};
  ui.driveMode = function (on) {
    document.body.classList.toggle('drive', !!on);
    ['jump', 'crouch', 'attack'].forEach(function (k) {
      var b = document.querySelector('[data-ctl="' + k + '"] b'); if (!b) return;
      if (on) { DRV_ORIG[k] = DRV_ORIG[k] || b.textContent; b.textContent = DRV_LBL[k]; } else if (DRV_ORIG[k]) b.textContent = DRV_ORIG[k];
    });
  };
  /* انتقال هادئ: تعتيم بطيء ثم شاشة التحميل */
  ui.calmTransition = function (cb) {
    var f = $('fade'); LH.audio.init(); LH.audio.calmStart();
    f.classList.add('slow', 'on');
    setTimeout(function () {
      LH.loading.show(cb);
      hide('menu');
      f.classList.remove('on');
      setTimeout(function () { f.classList.remove('slow'); }, 1600);
    }, 1600);
  };
  var leaving = false;
  function leaveMenu(cb) {
    if (leaving) return;
    leaving = true;
    ui.calmTransition(function () { leaving = false; cb(); });
  }
  ui.newGame = function () {
    var go = function () {
      leaveMenu(function () {
        LH.game.deleteSave();
        LH.story.intro(function () { ui.startGame(true); });
      });
    };
    if (LH.game.hasSave()) confirmBox('بدء لعبة جديدة سيحذف تقدمك المحفوظ. متابعة؟', go); else go();
  };
  ui.startGame = function (isNew, atCheckpoint) {
    hide('menu'); hide('gameover'); hide('end'); hide('story');
    OVERLAYS.forEach(hide);
    LH.scene = 'play'; LH.paused = false;
    show('hud'); show('touch'); $('touch').classList.remove('editing');
    LH.input.applyLayout();
    cache = {};
    LH.game.start(isNew, atCheckpoint);
    LH.audio.init();
  };

  /* ---------- مؤثرات HUD ---------- */
  ui.toast = function (txt, cls) {
    var box = $('toasts');
    while (box.children.length > 3) box.removeChild(box.firstChild);
    var d = document.createElement('div'); d.className = 'toast' + (cls ? ' ' + cls : ''); d.textContent = txt; box.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2700);
  };
  ui.achievement = function (name) { ui.toast('🏆 إنجاز: ' + name, 'ach'); };
  ui.say = function (txt, ms) {
    var el = $('subtitle'); el.textContent = txt; el.style.display = 'block';
    clearTimeout(subT); subT = setTimeout(function () { el.style.display = 'none'; }, ms || 3000);
  };
  ui.room = function (name) {
    var el = $('room-name'); el.textContent = name; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    setTxt('mm-name', name);
  };
  ui.boss = function (on, ratio, name) {
    var b = $('boss');
    if (!on) { b.classList.add('hidden'); return; }
    b.classList.remove('hidden'); setTxt('boss-name', name); setW('boss-fill', ratio * 100);
  };
  ui.setPrompt = function (txt) {
    var p = $('prompt'), b = $('btn-interact');
    if (txt) { if (cache.prompt !== txt) { cache.prompt = txt; p.textContent = txt; } p.style.display = 'block'; b.classList.add('ready'); }
    else { cache.prompt = ''; p.style.display = 'none'; b.classList.remove('ready'); }
  };
  ui.saveFx = function (kind) {
    var el = $('savefx'); $('savefx-ic').textContent = kind === 'radio' ? '📻' : '🛏️';
    el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(saveT); saveT = setTimeout(function () { el.classList.add('hidden'); }, 2400);
  };

  ui.updateHud = function (force) {
    var s = S(); if (!s) return;
    var g = LH.game, W = LH.WEAPONS, w = g.curWeapon(), d = W[w];
    setW('hp-fill', s.hp); setTxt('hp-num', Math.round(s.hp));
    setW('st-fill', s.st); setW('bt-fill', s.battery);
    var mode = { auto: 'A', on: 'ON', off: '—' }[s.flashMode] || ''; setTxt('bt-num', mode);
    var wt = d.icon + ' ' + d.name;
    if (d.dur) wt += '  ' + (s.dur[w] > 0 ? s.dur[w] + ' / ' + d.dur : '(متضرّر)');
    else if (!d.melee && !d.thrown) wt += '  ' + s.loaded[w] + ' / ' + s.inv[d.ammo];
    else if (d.thrown) wt += '  ×' + s.inv[d.item];
    setTxt('hud-weapon', wt);
    setTxt('hud-day', 'اليوم ' + (s.day || 47) + '  ·  ⚙ ' + s.inv.scrap);
    var it = []; if (s.inv.bandage) it.push('🩹' + s.inv.bandage); if (s.inv.medkit) it.push('🧰' + s.inv.medkit); if (s.inv.battery) it.push('🔋' + s.inv.battery);
    setTxt('hud-items', it.join('  '));
    var ob = g.objective(); setTxt('hud-obj', ob ? '◈ ' + ob : '');
    var now = performance.now();
    if (force || now - lastMM > 90) { lastMM = now; drawMini(); }
  };

  /* ---------- الخريطة الصغيرة ---------- */
  var ROOMCOL = { room: '#2a3b44', corridor: '#33414a', ward: '#2f3e4a', pharmacy: '#2b4a3c', basement: '#2c2a38', outdoor: '#3a3a30', street: '#3a3438', gas: '#46382a', tunnel: '#23343c' };
  function drawMini() {
    var m = LH.game.mapInfo(), cv = $('mm'), c = cv.getContext('2d'), w = cv.width, h = cv.height, pad = 8, sc = (w - pad * 2) / m.w;
    c.clearRect(0, 0, w, h);
    var by = h * 0.42, bh = h * 0.34;
    m.rooms.forEach(function (r, i) {
      c.fillStyle = ROOMCOL[r.theme] || '#333'; c.fillRect(pad + r.x0 * sc + 1, by, (r.x1 - r.x0) * sc - 2, bh);
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.strokeRect(pad + r.x0 * sc + 1.5, by + .5, (r.x1 - r.x0) * sc - 3, bh - 1);
    });
    m.doors.forEach(function (d) { c.fillStyle = d.state === 'open' ? '#37c26d' : (d.state === 'locked' ? '#d33a2e' : '#e0b64a'); c.fillRect(pad + d.x * sc - 2, by - 5, 4, bh + 10); });
    c.font = '20px sans-serif'; c.textAlign = 'center';
    m.saves.forEach(function (x) { c.fillStyle = '#6fe89a'; c.beginPath(); c.arc(pad + x * sc, by + bh / 2, 5, 0, 7); c.fill(); });
    m.traders.forEach(function (x) { c.fillStyle = '#d8c58c'; c.beginPath(); c.arc(pad + x * sc, by + bh / 2, 5, 0, 7); c.fill(); c.fillStyle = '#000'; c.fillText('$', pad + x * sc, by + bh / 2 + 7); });
    m.exits.forEach(function (x) { c.fillStyle = '#e8e8e0'; c.fillRect(pad + x * sc - 1, by - 10, 2, bh + 14); c.fillStyle = '#c0281f'; c.fillRect(pad + x * sc + 1, by - 10, 10, 7); });
    var px = pad + m.px * sc, blink = Math.floor(performance.now() / 350) % 2;
    c.fillStyle = blink ? '#fff' : '#ffd36a'; c.beginPath(); c.moveTo(px, by - 6); c.lineTo(px - 6, by - 17); c.lineTo(px + 6, by - 17); c.fill();
    c.fillRect(px - 1.5, by, 3, bh);
  }

  /* ---------- نوافذ عامة ---------- */
  function openOv(id) { show(id); LH.paused = true; LH.input.clear(); }
  function closeOv(id) { hide(id); if (!anyOverlay() && LH.scene === 'play') { LH.paused = false; LH.input.clear(); } }
  ui.pause = function () {
    if (LH.scene !== 'play') { ui.back(); return; }
    if (!$('inventory').classList.contains('hidden')) { ui.closeInventory(); return; }
    var open = OVERLAYS.filter(function (o) { return !$(o).classList.contains('hidden'); });
    if (open.length) { ui.back(); return; }
    openOv('pause');
  };
  ui.back = function () {
    if (!$('confirm').classList.contains('hidden')) { hide('confirm'); return; }
    if (!$('settings').classList.contains('hidden')) { $('s-back').onclick(); return; }
    if (!$('collection').classList.contains('hidden')) { hide('collection'); return; }
    if (!$('note').classList.contains('hidden')) { closeNote(); return; }
    ['shop', 'dialog', 'pause'].forEach(function (o) { if (!$(o).classList.contains('hidden')) closeOv(o); });
    if (!$('inventory').classList.contains('hidden')) ui.closeInventory();
  };
  function confirmBox(txt, yes) {
    $('confirm-text').textContent = txt; show('confirm');
    $('cf-yes').onclick = function () { hide('confirm'); yes(); }; $('cf-no').onclick = function () { hide('confirm'); };
  }
  function openSettings(from) { settingsFrom = from; ui.applySettings(); hide('pause'); show('settings'); }

  /* ---------- تخصيص الأزرار ---------- */
  function startEdit() {
    hide('settings'); hide('menu'); hide('pause'); hide('hud');
    show('touch'); LH.input.applyLayout(); LH.input.setEditing(true); show('edit-bar'); LH.input.select(null);
    LH.paused = true;
  }
  function endEdit() {
    LH.input.setEditing(false); hide('edit-bar');
    if (settingsFrom === 'menu') { hide('touch'); show('menu'); } else { show('hud'); }
    show('settings'); LH.input.saveLayout();
  }

  /* ---------- الأوراق ---------- */
  var HAND = { n2: 1, n6: 1, s2: 1, s3: 1, t2: 1, h2: 1, k4: 1, k5: 1, k3: 1 };
  var STAMP = { n3: 'سرّي', t3: 'سرّي', n1: 'محظور', s1: 'عاجل', g2: 'رسمي' };
  ui.showNote = function (id, from) {
    var n = LH.NOTES[id]; if (!n) return;
    noteFrom = from || null;
    var p = $('paper'); p.className = 'paper ' + (HAND[id] ? 'hand' : 'doc');
    $('paper-from').textContent = HAND[id] ? n.from : 'من: ' + n.from;
    $('paper-date').textContent = n.date; $('paper-title').textContent = n.title; $('paper-text').textContent = n.text;
    var st = $('paper-stamp'); st.style.display = STAMP[id] && !HAND[id] ? 'block' : 'none'; st.textContent = STAMP[id] || '';
    p.scrollTop = 0; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
    LH.audio.paper(); openOv('note');
  };
  function closeNote() {
    hide('note');
    if (noteFrom === 'col') { noteFrom = null; show('collection'); return; }
    if (noteFrom === 'inv') { noteFrom = null; show('inventory'); return; }
    if (!anyOverlay() && LH.scene === 'play') { LH.paused = false; LH.input.clear(); }
  }

  /* ---------- الحوار (ليلى) ---------- */
  ui.showDialog = function () {
    var s = S(), can = s.inv.bandage > 0 || s.inv.medkit > 0;
    $('dlg-text').textContent = LH.DIALOG_LAYLA.intro;
    var box = $('dlg-choices'); box.innerHTML = '';
    function add(txt, fn, dis, cls) { var b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = txt; if (dis) b.disabled = true; b.onclick = function () { click(); fn(); }; box.appendChild(b); }
    add(can ? 'عالجها (تستهلك ضمادة أو علبة إسعاف)' : 'عالجها (لا تملك أدوات علاج)', function () { if (LH.game.laylaChoice('help')) closeOv('dialog'); }, !can);
    add('خذ البطاقة منها بالقوة (صراخها سيجذب الجميع)', function () { LH.game.laylaChoice('take'); closeOv('dialog'); }, false, 'danger');
    add('ابتعد', function () { closeOv('dialog'); });
    openOv('dialog');
  };

  /* ---------- المتجر ---------- */
  ui.showShop = function () {
    $('shop-line').textContent = LH.DIALOG_TRADER.intro; openOv('shop'); LH.audio.door(); renderShop();
  };
  function renderShop() {
    var s = S(), I = LH.ITEMS, buy = $('shop-buy'), sell = $('shop-sell');
    $('shop-scrap').textContent = s.inv.scrap; buy.innerHTML = ''; sell.innerHTML = '';
    Object.keys(I).forEach(function (k) {
      var it = I[k]; if (!it.price) return;
      var r = row(k, it, k + (it.pack > 1 ? ' ×' + it.pack : ''), it.price, 'شراء', s.inv.scrap >= it.price, function () { if (LH.game.buy(k)) { LH.audio.buy(); renderShop(); } else LH.audio.deny(); });
      buy.appendChild(r);
      if (!it.nosell && !it.key && s.inv[k] >= it.pack) {
        var half = Math.max(1, Math.floor(it.price / 2));
        sell.appendChild(row(k, it, '×' + s.inv[k], half, 'بيع', true, function () { if (LH.game.sell(k)) { LH.audio.sell(); renderShop(); } }));
      }
    });
    if (!sell.children.length) sell.innerHTML = '<div class="story" style="font-size:14px">لا تملك ما يُباع.</div>';
    ui.updateHud(true);
  }
  function row(k, it, sub, price, label, ok, fn) {
    var d = document.createElement('div'); d.className = 'srow' + (ok ? '' : ' off');
    d.innerHTML = '<span class="ic">' + (ART[k] || it.icon) + '</span><span class="nm">' + it.name + '<small></small></span><span class="pr">' + price + ' ⚙</span>';
    d.querySelector('small').textContent = sub.replace(/^[a-zA-Z]+/, '');
    var b = document.createElement('button'); b.className = 'btn small'; b.textContent = label; if (!ok) b.disabled = true; b.onclick = fn; d.appendChild(b);
    return d;
  }

  /* ---------- الشنطة ---------- */
  var inv = { tab: 'items', sel: null, combine: null };
  ui.showInventory = function () {
    inv.sel = null; inv.combine = null; LH.audio.bag(); openOv('inventory'); renderInv();
    clearInterval(ecgTimer); ecgTimer = setInterval(drawEcg, 40);
  };
  ui.closeInventory = function () { clearInterval(ecgTimer); closeOv('inventory'); };
  function entries() {
    var s = S(), out = [], W = LH.WEAPONS, I = LH.ITEMS;
    if (inv.tab === 'items') {
      Object.keys(I).forEach(function (k) { if (k !== 'scrap' && s.inv[k] > 0) out.push({ t: 'item', id: k, q: s.inv[k], ic: I[k].icon }); });
    } else if (inv.tab === 'weapons') {
      LH.game.weaponList().forEach(function (w) { var d = W[w]; out.push({ t: 'wep', id: w, q: d.thrown ? s.inv[d.item] : (d.dur ? s.dur[w] : (d.melee ? 0 : s.inv[d.ammo])), ic: d.icon, eq: LH.game.curWeapon() === w }); });
    } else {
      Object.keys(LH.NOTES).forEach(function (k) { if (LH.meta.notes[k]) out.push({ t: 'note', id: k, q: 0, ic: '📄' }); });
    }
    return out;
  }
  function renderInv() {
    var s = S(), list = entries(), grid = $('inv-grid'); grid.innerHTML = '';
    $('inv-scrap').textContent = s.inv.scrap;
    Array.prototype.forEach.call(document.querySelectorAll('#inv-tabs button'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === inv.tab); });
    var total = Math.max(20, Math.ceil(list.length / 5) * 5);
    for (var i = 0; i < total; i++) {
      var e = list[i], d = document.createElement('div'); d.className = 'slot' + (e ? '' : ' empty');
      if (e) {
        setIcon(d, e.id, e.ic);
        if (e.q > 0) { var q = document.createElement('span'); q.className = 'q'; q.textContent = e.q; d.appendChild(q); }
        if (e.eq) { var m = document.createElement('span'); m.className = 'e'; m.textContent = 'مجهّز'; d.appendChild(m); }
        if (inv.sel && inv.sel.id === e.id && inv.sel.t === e.t) d.classList.add('on');
        if (inv.combine && e.t === 'item' && partner(inv.combine, e.id)) d.classList.add('pick');
        (function (en) { d.onclick = function () { pickSlot(en); }; })(e);
      }
      grid.appendChild(d);
    }
    renderDetail();
    var fm = { auto: 'تلقائي', on: 'مشغّل', off: 'مطفأ' }[s.flashMode] || 'تلقائي';
    $('inv-flash').textContent = 'الكشاف: ' + fm + ' (' + Math.round(s.battery) + '%)';
    var w = LH.WEAPONS[LH.game.curWeapon()]; $('inv-reload').disabled = !!(w.melee || w.thrown);
    var hp = s.hp, st = $('ecg-state'); st.textContent = hp > 65 ? 'جيد' : (hp > 30 ? 'تنبيه' : 'خطر'); st.style.color = hp > 65 ? '#6fd08a' : (hp > 30 ? '#e0b64a' : '#e0443a');
  }
  function partner(a, b) { return LH.RECIPES.some(function (r) { return (r.a === a && r.b === b) || (r.a === b && r.b === a); }); }
  function pickSlot(e) {
    LH.audio.tab();
    if (inv.combine && e.t === 'item' && e.id !== inv.combine || (inv.combine && e.t === 'item' && e.id === inv.combine && S().inv[e.id] > 1 && partner(e.id, e.id))) {
      if (partner(inv.combine, e.id)) { LH.game.craft(inv.combine, e.id); inv.combine = null; renderInv(); ui.updateHud(true); return; }
    }
    inv.combine = null; inv.sel = e;
    if (e.t === 'note') { ui.showNote(e.id, 'inv'); hide('inventory'); }
    renderInv();
  }
  function renderDetail() {
    var e = inv.sel, acts = $('inv-acts'); acts.innerHTML = '';
    if (!e) { $('inv-big').textContent = '🎒'; $('inv-name').textContent = 'اختر غرضاً'; $('inv-desc').textContent = 'اضغط على أي غرض لرؤية تفاصيله واستخدامه.'; return; }
    var s = S(), it = e.t === 'wep' ? LH.WEAPONS[e.id] : (e.t === 'note' ? { name: LH.NOTES[e.id].title, icon: '📄', desc: 'ورقة وجدتها.' } : LH.ITEMS[e.id]);
    setIcon($('inv-big'), e.id, it.icon); $('inv-name').textContent = it.name;
    var desc = it.desc || '';
    if (e.t === 'wep') {
      var d = it;
      desc = d.melee ? 'سلاح أبيض — ' + (d.stealth ? 'اغتيال صامت من الخلف، هادئ جداً.' : 'يصدر ضجيجاً متوسطاً.') : (d.thrown ? 'سلاح رمي.' : 'ذخيرة في الخزنة: ' + s.loaded[e.id] + ' / ' + d.mag + ' — الاحتياطي: ' + s.inv[d.ammo]);
    }
    if (d && d.dur) desc = 'غنيمة سجّان القبو. ضرر ' + d.dmg + ' (الخنجر 20)، مدى طويل، وسمّ ينهش العدو ' + d.poison.t + ' ثوانٍ. المتانة: ' + s.dur[e.id] + ' / ' + d.dur + (s.dur[e.id] > 0 ? '' : ' — متضرّر، أدوات التصليح قادمة في تحديث لاحق.');
    $('inv-desc').textContent = desc;
    function act(txt, fn, cls) { var b = document.createElement('button'); b.className = 'btn small ' + (cls || ''); b.textContent = txt; b.onclick = function () { click(); fn(); }; acts.appendChild(b); }
    if (e.t === 'wep') act(e.eq ? 'مجهّز ✓' : 'تجهيز', function () { LH.game.equip(e.id); renderInv(); ui.updateHud(true); });
    else if (e.t === 'item') {
      var def = LH.ITEMS[e.id];
      if (def.use) act('استخدام', function () { LH.game.useItem(e.id); if (S().inv[e.id] <= 0) inv.sel = null; renderInv(); ui.updateHud(true); });
      if (LH.WEAPONS[e.id] && LH.WEAPONS[e.id].thrown) act('تجهيز', function () { LH.game.equip(e.id); renderInv(); ui.updateHud(true); });
      if (LH.RECIPES.some(function (r) { return r.a === e.id || r.b === e.id; })) act(inv.combine ? 'إلغاء الدمج' : 'دمج', function () { inv.combine = inv.combine ? null : e.id; renderInv(); }, 'danger');
    }
  }
  function drawEcg() {
    var cv = $('ecg'); if (!cv || cv.offsetParent === null) return;
    var c = cv.getContext('2d'), w = cv.width, h = cv.height, hp = S() ? S().hp : 100, t = performance.now() / 1000;
    var col = hp > 65 ? '#6fd08a' : (hp > 30 ? '#e0b64a' : '#e0443a'), rate = hp > 65 ? 1.1 : (hp > 30 ? 1.7 : 2.6);
    c.fillStyle = 'rgba(5,10,7,.28)'; c.fillRect(0, 0, w, h);
    drawEcg.x = ((drawEcg.x || 0) + 4) % w; var x = drawEcg.x, ph = (t * rate) % 1, y = h / 2;
    if (ph > 0.42 && ph < 0.46) y = h / 2 + 8; else if (ph >= 0.46 && ph < 0.5) y = h * 0.08; else if (ph >= 0.5 && ph < 0.54) y = h * 0.92; else if (ph >= 0.54 && ph < 0.57) y = h / 2; else if (ph > 0.72 && ph < 0.82) y = h / 2 - 6;
    var py = drawEcg.y == null ? y : drawEcg.y;
    c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 6; c.beginPath();
    if (x < 4) { c.moveTo(x, y); } else { c.moveTo(x - 4, py); c.lineTo(x, y); }
    c.stroke(); c.shadowBlur = 0; c.fillStyle = '#000'; c.fillRect((x + 10) % w, 0, 14, h); drawEcg.y = y;
  }

  /* ---------- المقتنيات ---------- */
  ui.collection = function () {
    var m = LH.meta, b = $('col-body'), h = '';
    h += '<div class="sec">الأوراق المكتشفة</div><div class="grid" id="col-notes"></div>';
    h += '<div class="sec">ذكريات سارة</div><div class="grid">';
    Object.keys(LH.MEMORIES).forEach(function (k) { var ok = m.mem[k], me = LH.MEMORIES[k]; h += '<div class="cell' + (ok ? '' : ' locked') + '"><span class="ic">' + (ok ? '🖼️' : '❔') + '</span><span><div class="nm">' + (ok ? me.title : '؟؟؟') + '</div><div class="ds">' + (ok ? me.lines[0] : 'لم تجدها بعد') + '</div></span></div>'; });
    h += '</div><div class="sec">الإنجازات</div><div class="grid">';
    Object.keys(LH.ACHS).forEach(function (k) { var ok = m.ach[k], a = LH.ACHS[k]; h += '<div class="cell' + (ok ? '' : ' locked') + '"><span class="ic">' + (ok ? '🏆' : '🔒') + '</span><span><div class="nm">' + a.name + '</div><div class="ds">' + a.desc + '</div></span></div>'; });
    h += '</div><div class="sec">إحصائيات</div><div class="stat"><span>مرات إنهاء الفصل</span><b>' + (m.wins || 0) + '</b></div><div class="stat"><span>إجمالي القتلى</span><b>' + (m.kills || 0) + '</b></div>';
    b.innerHTML = h;
    var nb = $('col-notes');
    Object.keys(LH.NOTES).forEach(function (k) {
      var ok = m.notes[k], n = LH.NOTES[k], d = document.createElement('div'); d.className = 'cell click' + (ok ? '' : ' locked');
      d.innerHTML = '<span class="ic">' + (ok ? '📄' : '❔') + '</span><span><div class="nm"></div><div class="ds"></div></span>';
      d.querySelector('.nm').textContent = ok ? n.title : '؟؟؟'; d.querySelector('.ds').textContent = ok ? n.from : 'لم تجدها بعد';
      if (ok) d.onclick = function () { hide('collection'); ui.showNote(k, 'col'); };
      nb.appendChild(d);
    });
    show('collection');
  };

  /* ---------- نهاية الموت / الفصل ---------- */
  ui.gameOver = function () {
    LH.paused = true; LH.audio.setTension(0); show('gameover'); hide('touch'); LH.audio.stinger();
  };
  ui.showEnd = function (st) {
    LH.paused = true; hide('touch'); hide('hud'); LH.audio.setTension(0);
    var m = Math.floor(st.time / 60);
    $('end-text').textContent = 'في القبو المظلم وجد آدم الناجين مختبئين وخائفين... لكن سارة ليست بينهم بعد. الحكاية لم تنتهِ.\n\nيتبع...';
    $('end-stats').innerHTML = '<div class="stat"><span>الأعداء المقتولون</span><b>' + st.kills + '</b></div><div class="stat"><span>الطلقات</span><b>' + st.shots + '</b></div><div class="stat"><span>اغتيالات صامتة</span><b>' + (st.stealth || 0) + '</b></div><div class="stat"><span>الوقت</span><b>' + m + ' دقيقة</b></div><div class="stat"><span>ليلى</span><b>' + (st.helped ? 'ساعدتها' : 'لم تساعدها') + '</b></div>';
    show('end');
  };
})();

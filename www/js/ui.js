/* ============================================================
   LAST HOPE — ui.js
   القوائم، الشاشات، الواجهة أثناء اللعب (HUD)، المقدمة السينمائية.
   كل النصوص العربية تُعرض عبر DOM ليظهر الشكل العربي الصحيح.
   ============================================================ */
(function () {
  'use strict';
  var $ = LH.$;
  var ui = LH.ui = {};
  var intro = LH.intro = { t: 0, active: false, typed: 0 };
  var sayTimer = null, lastPrompt = null, hudSig = '', roomTimer = null;
  var SCREENS = ['intro', 'menu', 'settings', 'collection', 'inventory', 'note', 'dialog', 'pause', 'gameover', 'end', 'confirm'];
  var settingsFrom = 'menu';

  ui.init = function () {
    $('ver').textContent = LH.VERSION;
    function on(id, fn) { $(id).addEventListener('click', function () { LH.audio.init(); LH.audio.click(); fn(); }); }

    on('m-new', function () {
      if (LH.game.hasSave()) ui.confirm('سيتم حذف التقدم المحفوظ والبدء من جديد. هل أنت متأكد؟', function () { ui.startGame(true); });
      else ui.startGame(true);
    });
    on('m-continue', function () { ui.startGame(false); });
    on('m-settings', function () { settingsFrom = 'menu'; ui.show('settings'); });
    on('m-collection', function () { ui.buildCollection(); ui.show('collection'); });
    on('m-exit', function () { ui.exitApp(); });

    on('s-back', function () { ui.show(settingsFrom); });
    on('s-del', function () { ui.confirm('حذف التقدم المحفوظ نهائياً؟', function () { LH.game.deleteSave(); ui.refreshMenu(); ui.show('settings'); ui.toastMenu('تم حذف التقدم'); }); });
    $('s-vol').addEventListener('input', function (e) { LH.settings.vol = e.target.value / 100; ui.applySettings(); });
    $('s-bo').addEventListener('input', function (e) { LH.settings.bo = e.target.value / 100; ui.applySettings(); });
    $('s-bs').addEventListener('input', function (e) { LH.settings.bs = e.target.value / 100; ui.applySettings(); });
    $('s-vib').addEventListener('change', function (e) { LH.settings.vib = e.target.checked; ui.applySettings(); });

    on('c-back', function () { ui.show('menu'); });
    on('i-close', function () { ui.resume(); });
    on('note-close', function () { ui.resume(); });
    on('p-resume', function () { ui.resume(); });
    on('p-settings', function () { settingsFrom = 'pause'; ui.show('settings'); });
    on('p-menu', function () { LH.game.save(); LH.paused = false; ui.toMenu(); });
    on('g-retry', function () { ui.hide('gameover'); LH.game.respawn(); LH.paused = false; });
    on('g-menu', function () { ui.toMenu(); });
    on('e-menu', function () { ui.toMenu(); });
    on('cf-no', function () { ui.show(ui._confirmBack || 'menu'); });
    on('cf-yes', function () { var f = ui._confirmYes; if (f) f(); });

    $('btn-pause').addEventListener('pointerdown', function (e) { e.preventDefault(); ui.pause(); });
    $('btn-inv').addEventListener('pointerdown', function (e) { e.preventDefault(); ui.showInventory(); });
    $('intro-skip').addEventListener('click', function () { intro.finish(); });

    document.addEventListener('visibilitychange', function () { if (document.hidden && LH.scene === 'play' && !LH.paused) ui.pause(); });
    ui.refreshMenu();
  };

  /* ---------- الإعدادات ---------- */
  ui.applySettings = function () {
    var s = LH.settings;
    LH.audio.setVolume(s.vol);
    document.documentElement.style.setProperty('--bo', s.bo);
    document.documentElement.style.setProperty('--bs', s.bs);
    $('s-vol').value = Math.round(s.vol * 100); $('s-bo').value = Math.round(s.bo * 100);
    $('s-bs').value = Math.round(s.bs * 100); $('s-vib').checked = !!s.vib;
    LH.saveJSON('lh_settings', s);
  };

  /* ---------- إدارة الشاشات ---------- */
  ui.show = function (name) {
    SCREENS.forEach(function (s) { $(s).classList.toggle('hidden', s !== name); });
  };
  ui.hide = function (name) { $(name).classList.add('hidden'); };
  ui.hideAll = function () { SCREENS.forEach(function (s) { $(s).classList.add('hidden'); }); };

  ui.refreshMenu = function () { $('m-continue').disabled = !LH.game.hasSave(); };
  ui.toastMenu = function (t) { ui.toast(t); };

  ui.exitApp = function () {
    try { if (window.AndroidBridge && window.AndroidBridge.exitApp) { window.AndroidBridge.exitApp(); return; } } catch (e) {}
    try { window.close(); } catch (e2) {}
    ui.confirm('لإغلاق اللعبة استخدم زر الرجوع/الصفحة الرئيسية في هاتفك.', function () { ui.show('menu'); });
  };

  ui.toMenu = function () {
    LH.scene = 'menu'; LH.audio.setTension(0);
    $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    ui.refreshMenu(); ui.show('menu');
  };

  ui.confirm = function (text, yes) {
    $('confirm-text').textContent = text; ui._confirmYes = yes;
    ui._confirmBack = LH.scene === 'play' ? 'pause' : (SCREENS.filter(function (s) { return !$(s).classList.contains('hidden'); })[0] || 'menu');
    ui.show('confirm');
  };

  ui.startGame = function (isNew) {
    LH.audio.init();
    ui.hideAll();
    $('hud').classList.remove('hidden');
    var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || /[?&]touch=1/.test(location.search);
    $('touch').classList.toggle('hidden', !touch);
    LH.scene = 'play';
    LH.game.start(isNew, false);
    $('toasts').innerHTML = ''; $('subtitle').style.display = 'none'; ui.boss(false, 0);
  };

  ui.pause = function () {
    if (LH.scene !== 'play' || LH.paused || LH.game.dead) return;
    LH.paused = true; LH.input.clear(); ui.show('pause');
  };
  ui.resume = function () {
    ui.hideAll(); LH.paused = false; LH.input.clear();
  };

  /* ---------- HUD ---------- */
  ui.updateHud = function (force) {
    var S = LH.game.S(), P = LH.game.P();
    if (!S || !P) return;
    var w = LH.game.curWeapon(), def = LH.WEAPONS[w];
    var wtxt = def.name;
    if (!def.melee) wtxt += '  ' + S.loaded[w] + ' / ' + S.inv[def.ammo];
    var items = '🩹' + S.inv.bandage + '  🧰' + S.inv.medkit + '  🍾' + S.inv.bottle + '  🔋' + S.inv.battery +
      (S.inv.keycard ? '  🔑' : '') + (S.inv.fuel ? '  ⛽' : '') + (S.inv.gatekey ? '  🗝️' : '');
    var obj = '◂ ' + LH.game.objective();
    var sig = [Math.round(S.hp), Math.round(S.st / 2), Math.round(S.battery), wtxt, items, obj, P.reload > 0 ? 1 : 0, S.flash ? 1 : 0].join('|');
    if (!force && sig === hudSig) return;
    hudSig = sig;
    $('hp-fill').style.width = Math.max(0, S.hp) + '%'; $('hp-num').textContent = Math.max(0, Math.round(S.hp));
    $('st-fill').style.width = S.st + '%';
    $('bt-fill').style.width = S.battery + '%'; $('bt-num').textContent = S.flash ? 'ON' : '';
    $('hud-weapon').textContent = (P.reload > 0 ? '⟳ ' : '') + wtxt;
    $('hud-items').textContent = items;
    $('hud-obj').textContent = obj;
  };

  ui.toast = function (text) {
    var box = $('toasts'); if (!box) return;
    var d = document.createElement('div'); d.className = 'toast'; d.textContent = text; box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2700);
  };
  ui.achievement = function (name) {
    var box = $('toasts'), d = document.createElement('div'); d.className = 'toast ach'; d.textContent = '🏆 إنجاز: ' + name; box.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2700);
    LH.audio.pickup();
  };
  ui.say = function (text, ms) {
    var el = $('subtitle'); el.textContent = text; el.style.display = 'block';
    clearTimeout(sayTimer); sayTimer = setTimeout(function () { el.style.display = 'none'; }, ms || 4000);
  };
  ui.room = function (name) {
    var el = $('room-name'); el.textContent = name; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  };
  ui.boss = function (show, ratio) {
    $('boss').classList.toggle('hidden', !show);
    if (show) $('boss-fill').style.width = Math.max(0, ratio * 100) + '%';
  };
  ui.setPrompt = function (txt) {
    if (txt === lastPrompt) return;
    lastPrompt = txt;
    var el = $('prompt'); el.textContent = txt; el.style.display = txt ? 'block' : 'none';
    $('btn-interact').classList.toggle('ready', !!txt);
  };

  /* ---------- ملاحظة / حوار ---------- */
  ui.showNote = function (id) {
    var n = LH.NOTES[id]; LH.paused = true; LH.input.clear();
    $('note-title').textContent = '📜 ' + n.title; $('note-text').textContent = n.text; ui.show('note');
  };
  ui.showDialog = function () {
    var S = LH.game.S(); LH.paused = true; LH.input.clear();
    $('dlg-text').textContent = LH.DIALOG_LAYLA.intro;
    var box = $('dlg-choices'); box.innerHTML = '';
    var canHelp = S.inv.bandage > 0 || S.inv.medkit > 0;
    function add(label, fn, dis) {
      var b = document.createElement('button'); b.className = 'btn'; b.textContent = label; if (dis) b.disabled = true;
      b.addEventListener('click', function () { LH.audio.click(); fn(); }); box.appendChild(b);
    }
    add(canHelp ? 'ساعدها (تستهلك ضمادة أو علبة إسعاف)' : 'ساعدها — تحتاج ضمادة أو علبة إسعاف', function () { if (LH.game.laylaChoice('help')) ui.resume(); }, !canHelp);
    add('خذ البطاقة بالقوة (ستصرخ وتجذب الأعداء)', function () { LH.game.laylaChoice('take'); ui.resume(); });
    add('ليس الآن', function () { ui.resume(); });
    ui.show('dialog');
  };

  ui.gameOver = function () { LH.paused = true; ui.show('gameover'); };

  ui.showEnd = function (st) {
    LH.paused = true; LH.audio.setTension(0);
    $('end-text').textContent = 'تفتح البوابة... وعلى قضبانها ورقة بخط سارة: "' + LH.NOTES.n6.text + '" — الأنفاق تنتظرك يا آدم. (المراحل التالية: شوارع المدينة، محطة الوقود، مركز الشرطة، المختبر، المنطقة العسكرية، الأنفاق)';
    var m = Math.floor(st.time / 60), s = Math.floor(st.time % 60);
    $('end-stats').innerHTML =
      '<div class="stat"><span>الأعداء المقتولون</span><span>' + st.kills + '</span></div>' +
      '<div class="stat"><span>الطلقات المستخدمة</span><span>' + st.shots + '</span></div>' +
      '<div class="stat"><span>الوقت</span><span>' + m + ' د ' + s + ' ث</span></div>' +
      '<div class="stat"><span>قرارك مع ليلى</span><span>' + (st.helped ? 'ساعدتها' : 'تخليت عنها') + '</span></div>';
    ui.show('end');
  };

  /* ---------- المخزون ---------- */
  ui.showInventory = function () {
    if (LH.scene !== 'play' || LH.game.dead) return;
    LH.paused = true; LH.input.clear(); ui.buildInventory(); ui.show('inventory');
  };
  ui.buildInventory = function () {
    var S = LH.game.S(), body = $('inv-body'); body.innerHTML = '';
    function sec(t) { var d = document.createElement('div'); d.className = 'sec'; d.textContent = t; body.appendChild(d); }
    function grid() { var g = document.createElement('div'); g.className = 'grid'; body.appendChild(g); return g; }
    function cell(g, ic, nm, ds, btn, cls) {
      var c = document.createElement('div'); c.className = 'cell' + (cls ? ' ' + cls : '');
      c.innerHTML = '<span class="ic">' + ic + '</span><div><div class="nm"></div><div class="ds"></div></div>';
      c.querySelector('.nm').textContent = nm; c.querySelector('.ds').textContent = ds;
      if (btn) { var b = document.createElement('button'); b.className = 'btn small'; b.textContent = btn.t; b.addEventListener('click', btn.f); c.appendChild(b); }
      g.appendChild(c);
    }
    sec('الأسلحة');
    var g1 = grid();
    cell(g1, '✊', 'اليدان', 'سلاح احتياطي', { t: 'تجهيز', f: function () { S.cur = -1; ui.buildInventory(); } }, S.cur === -1 || !S.weapons.length ? 'on' : '');
    S.weapons.forEach(function (w, i) {
      var d = LH.WEAPONS[w];
      cell(g1, w === 'pipe' ? '🔧' : (w === 'pistol' ? '🔫' : '💥'), d.name, d.melee ? 'قتال قريب' : 'مخزن ' + S.loaded[w] + '/' + d.mag,
        { t: 'تجهيز', f: function () { LH.game.equip(w); ui.buildInventory(); } }, S.cur === i ? 'on' : '');
    });
    sec('العناصر');
    var g2 = grid(), any = false;
    Object.keys(LH.ITEMS).forEach(function (k) {
      if (!S.inv[k]) return; any = true;
      var it = LH.ITEMS[k], btn = null;
      if (k === 'bandage' || k === 'medkit' || k === 'battery') btn = { t: 'استخدام', f: function () { LH.game.useItem(k); ui.buildInventory(); ui.updateHud(true); } };
      cell(g2, it.icon, it.name + ' × ' + S.inv[k], it.desc, btn);
    });
    if (!any) cell(g2, '∅', 'لا توجد عناصر', 'ابحث في الصناديق والغرف');
    sec('الصحة: ' + Math.round(S.hp) + ' / 100');
    ui.updateHud(true);
  };

  /* ---------- المقتنيات ---------- */
  ui.buildCollection = function () {
    var body = $('col-body'); body.innerHTML = '';
    var M = LH.meta;
    function sec(t) { var d = document.createElement('div'); d.className = 'sec'; d.textContent = t; body.appendChild(d); }
    sec('الملاحظات والأسرار');
    var g = document.createElement('div'); g.className = 'grid'; body.appendChild(g);
    Object.keys(LH.NOTES).forEach(function (k) {
      var c = document.createElement('div'), got = M.notes[k]; c.className = 'cell' + (got ? '' : ' locked');
      c.innerHTML = '<span class="ic">' + (got ? '📜' : '❔') + '</span><div><div class="nm"></div><div class="ds"></div></div>';
      c.querySelector('.nm').textContent = got ? LH.NOTES[k].title : '؟؟؟';
      c.querySelector('.ds').textContent = got ? LH.NOTES[k].text : 'لم تُكتشف بعد';
      g.appendChild(c);
    });
    sec('الأسلحة المكتشفة');
    var g2 = document.createElement('div'); g2.className = 'grid'; body.appendChild(g2);
    ['pipe', 'pistol', 'shotgun'].forEach(function (w) {
      var c = document.createElement('div'), got = M.weapons[w]; c.className = 'cell' + (got ? '' : ' locked');
      c.innerHTML = '<span class="ic">' + (w === 'pipe' ? '🔧' : (w === 'pistol' ? '🔫' : '💥')) + '</span><div class="nm"></div>';
      c.querySelector('.nm').textContent = got ? LH.WEAPONS[w].name : '؟؟؟'; g2.appendChild(c);
    });
    sec('الإنجازات');
    var g3 = document.createElement('div'); g3.className = 'grid'; body.appendChild(g3);
    Object.keys(LH.ACHS).forEach(function (k) {
      var c = document.createElement('div'), got = M.ach[k]; c.className = 'cell' + (got ? '' : ' locked');
      c.innerHTML = '<span class="ic">' + (got ? '🏆' : '🔒') + '</span><div><div class="nm"></div><div class="ds"></div></div>';
      c.querySelector('.nm').textContent = LH.ACHS[k].name; c.querySelector('.ds').textContent = LH.ACHS[k].desc; g3.appendChild(c);
    });
    sec('إحصائيات');
    var st = document.createElement('div'); st.innerHTML =
      '<div class="stat"><span>إجمالي القتلى</span><span>' + (M.kills || 0) + '</span></div>' +
      '<div class="stat"><span>مرات إنهاء المرحلة</span><span>' + (M.wins || 0) + '</span></div>' +
      '<div class="stat"><span>مرات الموت</span><span>' + (M.deaths || 0) + '</span></div>';
    body.appendChild(st);
  };

  /* ---------- المقدمة السينمائية ---------- */
  var RADIO = 'هنا إذاعة الطوارئ... إلى كل من يسمعنا... المدينة سقطت... لا تخرجوا ليلاً... النفق تحت محطة الميناء... هو الأمل الأخير...';
  intro.start = function () {
    intro.t = 0; intro.active = true; intro.typed = 0; LH.scene = 'intro';
    ui.hideAll(); ui.show('intro');
    $('intro-title').style.opacity = 0; $('intro-logo').style.opacity = 0; $('intro-sub').textContent = '';
    LH.audio.staticOn(true);
  };
  intro.update = function (dt) {
    if (!intro.active) return;
    intro.t += dt;
    var t = intro.t, sub = $('intro-sub'), title = $('intro-title'), logo = $('intro-logo');
    if (t < 3) sub.textContent = '〰 ...تشويش... 〰';
    else if (t < 6.5) { sub.textContent = ''; title.textContent = 'RAVEN CITY — DAY 47'; title.style.opacity = 1; }
    else if (t < 11.5) {
      title.style.opacity = t > 10.5 ? 0 : 1;
      var n = Math.min(RADIO.length, Math.floor((t - 6.5) * 22));
      if (n !== intro.typed) { intro.typed = n; sub.textContent = '📻 ' + RADIO.slice(0, n); }
    }
    else if (t < 14.8) {
      if (t > 11.6) LH.audio.staticOn(false);
      title.style.opacity = 0; sub.textContent = t > 12.6 ? '...آه... رأسي... أين أنا؟' : '';
    }
    else if (t < 18) { sub.textContent = ''; logo.style.opacity = 1; }
    else intro.finish();
  };
  intro.finish = function () {
    if (!intro.active) return;
    intro.active = false; LH.audio.staticOn(false);
    $('intro-logo').style.opacity = 0; $('intro-title').style.opacity = 0;
    ui.toMenu();
  };
})();

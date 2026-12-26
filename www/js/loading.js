/* ============================================================
   LAST HOPE — loading.js
   شاشة التحميل: صور من اللعبة تتبدل مع نصائح، مدتها 3 إلى 5 ثوانٍ.
   ============================================================ */
(function () {
  'use strict';
  var $ = LH.$;
  var L = LH.loading = { active: false };

  var SHOTS = ['streets', 'gas', 'hospital', 'tunnels', 'mainst', 'school'].map(function (n) { return 'img/load/' + n + '.jpg'; });
  var TIPS = [
    'هاجم الزومبي من الخلف بالخنجر: اغتيال صامت لا يلفت أحداً.',
    'صوت الشوتغن يُسمع من بعيد. استعمله فقط عند الضرورة.',
    'ارمِ زجاجة فارغة لتبعد الأعداء عن طريقك.',
    'ادمج قماشاً مع كحول طبي لتصنع ضمادة.',
    'ادمج الكحول مع زجاجة لتصنع زجاجة حارقة.',
    'حين يشتد الخطر ابحث عن مكان للاختباء.',
    'احفظ تقدمك عند السرير أو الراديو.',
    'أغراضك لا تتجدد بعد الموت. وفّر ذخيرتك.',
    'حقنة المهدئ نادرة: تعيد الصحة والتحمل والكشاف كاملة.',
    'فتّش جيداً، فالموارد تشتري لك ما تحتاجه من سمير.'
  ];
  var bag = [];
  function nextTip() {
    if (!bag.length) bag = TIPS.slice().sort(function () { return Math.random() - 0.5; });
    return bag.pop();
  }

  /* تحميل الصور مسبقاً حتى لا تظهر الشاشة فارغة */
  SHOTS.forEach(function (s) { var i = new Image(); i.src = s; });

  L.show = function (cb) {
    if (L.active) return;
    L.active = true;
    var el = $('loading'), a = $('ld-a'), b = $('ld-b'), tip = $('ld-tip'), bar = $('ld-fill');
    var ms = 3500 + Math.random() * 1200, order = SHOTS.slice().sort(function () { return Math.random() - 0.5; }), i = 0, front = a, back = b;
    a.style.backgroundImage = 'url(' + order[0] + ')'; a.className = 'ld-bg on'; b.className = 'ld-bg';
    tip.textContent = nextTip();
    bar.style.transition = 'none'; bar.style.width = '0%';
    el.classList.remove('hidden', 'out'); void el.offsetWidth;
    bar.style.transition = 'width ' + (ms / 1000) + 's linear'; bar.style.width = '100%';
    var swap = setInterval(function () {
      i++; back.style.backgroundImage = 'url(' + order[i % order.length] + ')';
      back.className = 'ld-bg on'; front.className = 'ld-bg';
      var t = front; front = back; back = t;
      tip.textContent = nextTip();
    }, 1700);
    setTimeout(function () {
      clearInterval(swap);
      if (cb) cb();
      el.classList.add('out');
      setTimeout(function () { el.classList.add('hidden'); L.active = false; }, 600);
    }, ms);
  };
})();

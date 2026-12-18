/* ============================================================
   LAST HOPE — levels.js
   خرائط المراحل (مستشفى...). كل مرحلة كائن بيانات واحد.
   حقول المرحلة:
     rooms: غرف/مناطق (theme يحدد الرسم)  doors: أبواب/حواجز
     platforms: منصات يمكن القفز عليها   objects: عناصر تفاعلية
     enemies: الأعداء                    lights: مصادر إضاءة
     triggers: عبارات تظهر عند المرور     checkpoints: حفظ تلقائي
   أنواع objects: pickup | crate | note | memory | npc | trader | cabinet |
                  generator | exit | save | car | explosive | hazard
   ============================================================ */
(function () {
  'use strict';
  var G = LH.GROUND, P = G - 85;

  /* يضيف سقوف السيارات كمنصات ويسجل المرحلة */
  LH.defLevel = function (d) {
    d.platforms = d.platforms || [];
    d.objects.forEach(function (o) {
      if (o.type === 'car') {
        o.w = o.w || 150; o.h = o.h || 58;
        d.platforms.push({ x: o.x - o.w / 2, w: o.w, y: G - o.h, kind: 'car', car: o });
      }
    });
    /* نقاط الحفظ التلقائي أقل: كل ثانية نقطة فقط (الحفظ اليدوي بالأسرّة والراديو يبقى) */
    d.checkpoints = (d.checkpoints || []).filter(function (x, i) { return i % 2 === 1; });
    LH.levels[d.id] = d;
    return d;
  };

  /* ================= المرحلة 1: المستشفى ================= */
  LH.defLevel({
    id: 'hospital', name: 'مستشفى Raven', width: 7900, spawn: 300, next: 'streets', ambience: 'indoor',
    arena: [6700, 7850], weather: 'rain', bossDrop: 'gatekey', bossSay: 'سقط الحارس... وقع منه مفتاح البوابة.',
    rooms: [
      { id: 'A', x0: 0,    x1: 1000, name: 'غرفة المرضى',   amb: 0.4,  theme: 'room' },
      { id: 'B', x0: 1000, x1: 2400, name: 'الممر الرئيسي', amb: 0.42, theme: 'corridor' },
      { id: 'C', x0: 2400, x1: 3800, name: 'جناح المرضى',   amb: 0.45, theme: 'ward' },
      { id: 'D', x0: 3800, x1: 5200, name: 'الصيدلية',      amb: 0.38, theme: 'pharmacy' },
      { id: 'E', x0: 5200, x1: 6600, name: 'قبو المولد',    amb: 0.93, theme: 'basement', power: 0.5 },
      { id: 'F', x0: 6600, x1: 7900, name: 'ساحة المستشفى', amb: 0.22, theme: 'outdoor' }
    ],
    doors: [
      { id: 'd1', x: 1000, state: 'closed' },
      { id: 'd2', x: 2400, state: 'closed' },
      { id: 'd3', x: 3800, state: 'locked', need: 'keycard' },
      { id: 'd4', x: 5200, state: 'closed' },
      { id: 'd5', x: 6600, state: 'locked', need: 'power' }
    ],
    platforms: [
      { x: 1480, w: 130, y: P, kind: 'gurney' }, { x: 2000, w: 130, y: P, kind: 'gurney' },
      { x: 2620, w: 120, y: P, kind: 'bed' },    { x: 2900, w: 120, y: P, kind: 'bed' },
      { x: 3180, w: 120, y: P, kind: 'bed' },    { x: 3450, w: 100, y: P, kind: 'shelf' },
      { x: 4330, w: 150, y: P, kind: 'counter' },{ x: 4720, w: 150, y: P, kind: 'counter' },
      { x: 5650, w: 100, y: P, kind: 'crate' },  { x: 6100, w: 110, y: P, kind: 'crate' },
      { x: 7080, w: 170, y: P, kind: 'vehicle' },{ x: 7500, w: 90,  y: P, kind: 'crate' }
    ],
    objects: [
      { id: 'sv1',   type: 'save', x: 300,  kind: 'bed' },
      { id: 'm1',    type: 'memory', x: 470, mem: 'm1', label: 'صورة' },
      { id: 'pipe',  type: 'pickup', x: 600, give: { weapon: 'pipe' }, label: 'أنبوب حديدي' },
      { id: 'c1',    type: 'crate',  x: 760, kind: 'locker', give: { bandage: 1, bottle: 1, rag: 1 } },
      { id: 'n1',    type: 'note',   x: 380, note: 'n1' },
      { id: 'c2',    type: 'crate',  x: 1280, kind: 'cart', give: { bandage: 1, pistolAmmo: 2, scrap: 3 } },
      { id: 'n2',    type: 'note',   x: 1700, note: 'n2' },
      { id: 'pistol',type: 'pickup', x: 1850, give: { weapon: 'pistol', pistolAmmo: 6 }, label: 'مسدس الشرطي', corpse: true },
      { id: 'c3',    type: 'crate',  x: 2250, kind: 'cart', give: { alcohol: 1, bottle: 1, scrap: 2 } },
      { id: 'sv2',   type: 'save', x: 2340, kind: 'radio' },
      { id: 'c4',    type: 'crate',  x: 2800, kind: 'locker', give: { medkit: 1, scrap: 3 } },
      { id: 'c5',    type: 'crate',  x: 3100, kind: 'cart', give: { bandage: 2, pistolAmmo: 3 } },
      { id: 'bat1',  type: 'pickup', x: 3490, y: P, give: { battery: 1 }, label: 'بطارية' },
      { id: 'n3',    type: 'note',   x: 3300, note: 'n3' },
      { id: 'layla', type: 'npc',    x: 3640 },
      { id: 'bot1',  type: 'pickup', x: 4200, give: { bottle: 3 }, label: 'زجاجات' },
      { id: 'bat2',  type: 'pickup', x: 4300, give: { battery: 1 }, label: 'بطارية' },
      { id: 'shotgun', type: 'cabinet', x: 4440, give: { weapon: 'shotgun', shells: 4 } },
      { id: 'med2',  type: 'pickup', x: 4780, y: P, give: { medkit: 1 }, label: 'علبة إسعاف' },
      { id: 'n4',    type: 'note',   x: 4950, note: 'n4' },
      { id: 'sv3',   type: 'save', x: 5130, kind: 'bed' },
      { id: 'n5',    type: 'note',   x: 5350, note: 'n5' },
      { id: 'fuel',  type: 'pickup', x: 5520, give: { fuel: 1 }, label: 'وقود' },
      { id: 'bat3',  type: 'pickup', x: 5700, y: P, give: { battery: 1 }, label: 'بطارية' },
      { id: 'c6',    type: 'crate',  x: 5900, kind: 'locker', give: { shells: 3, bandage: 1, scrap: 4 } },
      { id: 'bat4',  type: 'pickup', x: 6150, y: P, give: { battery: 1 }, label: 'بطارية' },
      { id: 'gen',   type: 'generator', x: 6420 },
      { id: 'sv4',   type: 'save', x: 6680, kind: 'radio' },
      { id: 'c7',    type: 'crate',  x: 6900, kind: 'cart', give: { medkit: 1, shells: 3, pistolAmmo: 4, scrap: 5 } },
      { id: 'exit',  type: 'exit',   x: 7780, need: 'gatekey' }
    ],
    enemies: [
      { id: 'e1', type: 'walker',  x: 1450 }, { id: 'e2', type: 'walker', x: 1950 }, { id: 'e3', type: 'crawler', x: 2200 },
      { id: 'e4', type: 'walker',  x: 2750 }, { id: 'e5', type: 'walker', x: 3050 }, { id: 'e6', type: 'runner', x: 3450 },
      { id: 'e7', type: 'crawler', x: 4100 }, { id: 'e8', type: 'crawler', x: 4550 }, { id: 'e9', type: 'walker', x: 4850 },
      { id: 'e16', type: 'screamer', x: 4980 },
      { id: 'e10', type: 'runner', x: 5100 }, { id: 'e11', type: 'runner', x: 5650 }, { id: 'e12', type: 'walker', x: 5950 },
      { id: 'e13', type: 'runner', x: 6050 }, { id: 'e14', type: 'crawler', x: 6250 }, { id: 'e15', type: 'walker', x: 6900 },
      { id: 'boss', type: 'tank',  x: 7350 }
    ],
    lights: [
      { x: 250, y: 120, r: 190 }, { x: 700, y: 120, r: 170, flick: true },
      { x: 1250, y: 120, r: 190, flick: true }, { x: 1750, y: 120, r: 180 }, { x: 2250, y: 120, r: 190, flick: true },
      { x: 2700, y: 120, r: 190 }, { x: 3200, y: 120, r: 190, flick: true }, { x: 3650, y: 120, r: 200 },
      { x: 4100, y: 120, r: 200 }, { x: 4600, y: 120, r: 200, flick: true }, { x: 5050, y: 120, r: 190 },
      { x: 6420, y: 360, r: 110, flick: true },
      { x: 5500, y: 120, r: 220, flick: true, power: true }, { x: 5950, y: 120, r: 220, power: true }, { x: 6300, y: 120, r: 220, flick: true, power: true },
      { x: 7780, y: 300, r: 170 }, { x: 7000, y: 140, r: 170, flick: true }
    ],
    triggers: [
      { id: 't1', x: 120,  text: '...أين أنا؟ هذا مستشفى... لماذا الجميع صامت؟' },
      { id: 't2', x: 430,  text: 'اليوم السابع والأربعون؟! يجب أن أجد سارة... أختي.' },
      { id: 't3', x: 1060, text: 'نصيحة: الانحناء يجعلك أهدأ. هم يسمعون كل شيء، والركض يصرخ بصوتٍ عالٍ. خنجري صامت... واغتيال من الخلف يقتل فوراً.' },
      { id: 't4', x: 2080, text: 'هناك شيء يزحف تحت العربات... أطلق وأنت منحنٍ أو استخدم السكين.' },
      { id: 't5', x: 2480, text: 'أسمع بكاءً... أحدهم ما زال حياً هنا.' },
      { id: 't6', x: 3050, text: '[راديو] ...إلى كل من يسمعنا... النفق تحت محطة الميناء... هو الأمل الأخير...' },
      { id: 't7', x: 3900, text: 'الصيدلية... ربما أجد سلاحاً أو دواءً هنا.' },
      { id: 't8', x: 5260, text: 'الظلام دامس... الكشاف يعمل تلقائياً هنا، لكن البطارية لن تدوم.' },
      { id: 't9', x: 6700, text: 'مطر... أول هواء نقي منذ أسابيع. لكن ذلك الشيء عند البوابة... انتبه لحركاته: كل ضربة لها إشارة تحذير.' }
    ],
    checkpoints: [1050, 2450, 3850, 5250, 6650],
    objective: function (S, P, g) {
      if (g.killed('boss')) return 'افتح بوابة المستشفى واخرج';
      if (S.flags.power) return 'اهزم الحارس عند البوابة';
      if (P.x > 5200) return 'خذ الوقود وشغّل المولد في القبو';
      if (g.doorState('d3') === 'open') return 'اجتز الصيدلية وتقدّم';
      if (S.inv.keycard) return 'افتح باب الصيدلية بالبطاقة';
      if (P.x > 2400) return 'احصل على بطاقة الدخول (الناجية في الجناح)';
      if (P.x > 1000) return 'اجتز الممر الرئيسي';
      return 'اخرج من الغرفة وابحث عن سارة';
    }
  });
})();

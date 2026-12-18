/* LAST HOPE — levels3.js (v0.3): الشارع الرئيسي + المدرسة القديمة */
(function () {
  'use strict';
  var G = LH.GROUND, P = G - 85;

  /* ===== المرحلة 5: الشارع الرئيسي (مشي ثم قيادة) ===== */
  LH.defLevel({
    id: 'mainst', name: 'الشارع الرئيسي', width: 6600, spawn: 250, next: 'school', ambience: 'streets', weather: 'rain',
    rooms: [
      { id: 'M1', x0: 0,    x1: 2200, name: 'مخرج الأنفاق',   amb: 0.34, theme: 'street', sky0: '#12151c', sky1: '#1d222b', sky2: '#262c34' },
      { id: 'M2', x0: 2200, x1: 4400, name: 'ساحة الساعة',    amb: 0.3,  theme: 'street', sky0: '#14100f', sky1: '#241a19', sky2: '#30201e' },
      { id: 'M3', x0: 4400, x1: 6600, name: 'موقف السيارات',  amb: 0.36, theme: 'street', sky0: '#101419', sky1: '#1a2027', sky2: '#242a31', store: true, storeName: 'مركز المدينة' }
    ],
    doors: [],
    platforms: [
      { x: 1000, w: 120, y: P, kind: 'dumpster' }, { x: 2900, w: 130, y: P, kind: 'crate' },
      { x: 3600, w: 110, y: P, kind: 'dumpster' }, { x: 5200, w: 120, y: P, kind: 'crate' }
    ],
    objects: [
      { id: 'msv1', type: 'save', x: 200, kind: 'radio' },
      { id: 'mn1',  type: 'note', x: 480, note: 'h1' },
      { id: 'mh1',  type: 'hide', x: 760, kind: 'box' },
      { id: 'mp1',  type: 'crate', x: 1250, kind: 'box', give: { bandage: 2, pistolAmmo: 4, scrap: 3 } },
      { id: 'mc1',  type: 'car', x: 1650, kind: 'sedan', alarm: true, loot: { shells: 3 } },
      { id: 'mh2',  type: 'hide', x: 2050, kind: 'box' },
      { id: 'msv2', type: 'save', x: 2260, kind: 'bed' },
      { id: 'mp2',  type: 'crate', x: 2500, kind: 'locker', give: { medkit: 1, alcohol: 1, bottle: 2 } },
      { id: 'mx1',  type: 'explosive', kind: 'barrel', x: 3000, r: 150, h: 60, w: 34 },
      { id: 'mx2',  type: 'explosive', kind: 'barrel', x: 3380, r: 150, h: 60, w: 34 },
      { id: 'mn2',  type: 'note', x: 3200, note: 'h2' },
      { id: 'mc2',  type: 'car', x: 3800, kind: 'van', w: 190, h: 70, loot: { medkit: 1, pistolAmmo: 4 } },
      { id: 'mh3',  type: 'hide', x: 4250, kind: 'box' },
      { id: 'msv3', type: 'save', x: 4460, kind: 'radio' },
      { id: 'mp3',  type: 'crate', x: 4700, kind: 'locker', give: { syringe: 1, shells: 4, bandage: 1 } },
      { id: 'mp4',  type: 'crate', x: 5300, kind: 'box', give: { bandage: 2, pistolAmmo: 5, scrap: 4 } },
      { id: 'mc3',  type: 'car', x: 6150, kind: 'sedan' },
      { id: 'mdrv', type: 'drivecar', x: 6150 }
    ],
    enemies: [
      { id: 'me1', type: 'walker', x: 900 }, { id: 'me2', type: 'walker', x: 1200 }, { id: 'me3', type: 'runner', x: 1500 }, { id: 'me4', type: 'crawler', x: 1800 },
      { id: 'me5', type: 'brute', x: 2000 }, { id: 'me6', type: 'walker', x: 2350 }, { id: 'me7', type: 'walker', x: 2550 }, { id: 'me8', type: 'runner', x: 2750 },
      { id: 'me9', type: 'screamer', x: 3000 }, { id: 'me10', type: 'walker', x: 3150 }, { id: 'me11', type: 'runner', x: 3350 }, { id: 'me12', type: 'brute', x: 3550 },
      { id: 'me13', type: 'crawler', x: 3750 }, { id: 'me14', type: 'walker', x: 3950 }, { id: 'me15', type: 'walker', x: 4150 }, { id: 'me16', type: 'runner', x: 4600 },
      { id: 'me17', type: 'brute', x: 4900 }, { id: 'me18', type: 'walker', x: 5200 }, { id: 'me19', type: 'runner', x: 5500 }, { id: 'me20', type: 'brute', x: 5800 }
    ],
    lights: [
      { x: 300, y: 130, r: 200, flick: true }, { x: 1200, y: 130, r: 190 }, { x: 2300, y: 130, r: 200, flick: true },
      { x: 3200, y: 130, r: 220 }, { x: 4100, y: 130, r: 190, flick: true }, { x: 4800, y: 130, r: 200 }, { x: 6100, y: 130, r: 240 }
    ],
    triggers: [
      { id: 'mt1', x: 150,  text: 'الشارع الرئيسي... الزومبي في كل مكان. لا حاجة للقتال: يمكنني الاختباء في الصناديق.' },
      { id: 'mt2', x: 2300, text: 'الساحة تعجّ بهم. الصناديق الكبيرة والخزائن مكان آمن لأتخفّى فيه حتى يبتعدوا.' },
      { id: 'mt3', x: 3900, text: 'براميل وقود... انفجار واحد قد يخلّصني من نصف الساحة.' },
      { id: 'mt4', x: 5900, text: 'سيارتي القديمة! لو انطلقتُ بها سأصل إلى المدرسة. لكن يبدو أن شيئاً ضخماً يتبعني...' }
    ],
    checkpoints: [1050, 2260, 3400, 4460],
    objective: function (S, P, g) {
      if (P.x > 4400) return 'اصعد إلى السيارة في آخر الموقف';
      if (P.x > 2200) return 'اعبر الساحة (اختبئ أو قاتل)';
      return 'اعبر الشارع نحو الساحة';
    }
  });

  /* ===== المرحلة 6: المدرسة القديمة ===== */
  LH.defLevel({
    id: 'school', name: 'المدرسة القديمة', width: 10400, spawn: 250, next: null, ambience: 'indoor', weather: 'rain',
    arena: [8900, 10350], bossDrop: 'cellkey', bossSay: 'سقط حارس القبو... وسقط منه مفتاح غرفة الناجين.',
    rooms: [
      { id: 'K0', x0: 0,    x1: 1200,  name: 'بوابة المدرسة',   amb: 0.3,  theme: 'street', sky0: '#0f1218', sky1: '#1a1f27', sky2: '#222830' },
      { id: 'K1', x0: 1200, x1: 3200,  name: 'صالة الاستقبال',  amb: 0.5,  theme: 'room' },
      { id: 'K2', x0: 3200, x1: 5600,  name: 'الصفوف',          amb: 0.58, theme: 'ward' },
      { id: 'K3', x0: 5600, x1: 7900,  name: 'الباحة',          amb: 0.3,  theme: 'outdoor' },
      { id: 'K4', x0: 7900, x1: 10400, name: 'القبو',           amb: 0.82, theme: 'basement' }
    ],
    doors: [
      { id: 'kd0', x: 1200, state: 'locked', need: 'puzzle', kind: 'bars' },
      { id: 'kd1', x: 3300, state: 'locked', need: 'classkey', kind: 'default' },
      { id: 'kd2', x: 5600, state: 'closed' },
      { id: 'kd3', x: 7900, state: 'locked', need: 'basekey', kind: 'shutter' },
      { id: 'kd4', x: 10200, state: 'locked', need: 'cellkey', kind: 'shutter' }
    ],
    platforms: [
      { x: 600, w: 110, y: P, kind: 'crate' },
      { x: 1700, w: 120, y: P, kind: 'counter' }, { x: 2500, w: 120, y: P, kind: 'shelf' },
      { x: 3800, w: 110, y: P, kind: 'shelf' }, { x: 4500, w: 120, y: P, kind: 'shelf' }, { x: 5100, w: 110, y: P, kind: 'shelf' },
      { x: 6200, w: 120, y: P, kind: 'dumpster' }, { x: 7000, w: 130, y: P, kind: 'crate' },
      { x: 8500, w: 110, y: P, kind: 'crate' }, { x: 9500, w: 130, y: P, kind: 'crate' }
    ],
    objects: [
      { id: 'ksv0', type: 'save', x: 180, kind: 'radio' },
      { id: 'kn0',  type: 'note', x: 420, note: 'k1' },
      { id: 'kp0',  type: 'crate', x: 800, kind: 'box', give: { bandage: 1, pistolAmmo: 3, scrap: 2 } },
      /* الاستقبال */
      { id: 'ksv1', type: 'save', x: 1290, kind: 'bed' },
      { id: 'kt',   type: 'trader', x: 1520 },
      { id: 'kh1',  type: 'hide', x: 1950, kind: 'closet' },
      { id: 'kp1',  type: 'crate', x: 2250, kind: 'cart', give: { bandage: 2, shells: 3, scrap: 3 } },
      { id: 'kv1',  type: 'pickup', x: 2750, give: { classkey: 1 }, label: 'مفتاح الصفوف' },
      { id: 'kn1',  type: 'note', x: 2600, note: 'k2' },
      { id: 'kg1',  type: 'gascloud', x: 3050, w: 280 },
      /* الصفوف */
      { id: 'kh2',  type: 'hide', x: 3560, kind: 'closet' },
      { id: 'kp2',  type: 'crate', x: 3950, kind: 'locker', give: { medkit: 1, pistolAmmo: 4, alcohol: 1 } },
      { id: 'kn2',  type: 'note', x: 4300, note: 'k3' },
      { id: 'kh3',  type: 'hide', x: 4650, kind: 'closet' },
      { id: 'ksv2', type: 'save', x: 4900, kind: 'radio' },
      { id: 'kp3',  type: 'crate', x: 5250, kind: 'locker', give: { shells: 4, bandage: 2, bottle: 2 } },
      { id: 'kg2',  type: 'gascloud', x: 5400, w: 280 },
      /* الباحة */
      { id: 'kx1',  type: 'explosive', kind: 'barrel', x: 6300, r: 150, h: 60, w: 34 },
      { id: 'kx2',  type: 'explosive', kind: 'barrel', x: 6700, r: 150, h: 60, w: 34 },
      { id: 'kh4',  type: 'hide', x: 6050, kind: 'box' },
      { id: 'kc1',  type: 'car', x: 6900, kind: 'van', w: 190, h: 70, loot: { medkit: 1, shells: 3 } },
      { id: 'kv2',  type: 'pickup', x: 7250, give: { basekey: 1 }, label: 'مفتاح القبو' },
      { id: 'kn3',  type: 'note', x: 6500, note: 'k4' },
      { id: 'kp4',  type: 'crate', x: 7500, kind: 'locker', give: { syringe: 1, medkit: 1, pistolAmmo: 5 } },
      { id: 'kg3',  type: 'gascloud', x: 7750, w: 280 },
      /* القبو */
      { id: 'ksv3', type: 'save', x: 8050, kind: 'bed' },
      { id: 'kp5',  type: 'crate', x: 8250, kind: 'locker', give: { medkit: 2, shells: 5, pistolAmmo: 8 } },
      { id: 'kh5',  type: 'hide', x: 8500, kind: 'closet' },
      { id: 'kn4',  type: 'note', x: 8700, note: 'k5' },
      { id: 'ksp',  type: 'survivor', x: 10320, kind: 'trader', say: 'ناجٍ: "أغلق الباب... أرجوك... هو ما زال في الأعلى!"' },
      { id: 'kexit', type: 'exit', x: 10240, need: 'cellkey', kind: 'door', msg: 'الباب الأخير مقفل... المفتاح مع حارس القبو.' }
    ],
    enemies: [
      { id: 'ke1', type: 'walker', x: 700 }, { id: 'ke2', type: 'walker', x: 1000 },
      { id: 'ke3', type: 'walker', x: 1800 }, { id: 'ke4', type: 'runner', x: 2300 }, { id: 'ke5', type: 'crawler', x: 2650 },
      { id: 'ke6', type: 'walker', x: 3600 }, { id: 'ke7', type: 'runner', x: 3900 }, { id: 'ke8', type: 'dropper', x: 4150 },
      { id: 'ke9', type: 'screamer', x: 4400 }, { id: 'ke10', type: 'brute', x: 4700 }, { id: 'ke11', type: 'dropper', x: 5000 }, { id: 'ke12', type: 'crawler', x: 5300 },
      { id: 'ke13', type: 'walker', x: 5900 }, { id: 'ke14', type: 'runner', x: 6200 }, { id: 'ke15', type: 'brute', x: 6500 }, { id: 'ke16', type: 'walker', x: 6800 },
      { id: 'ke17', type: 'screamer', x: 7100 }, { id: 'ke18', type: 'runner', x: 7400 },
      { id: 'ke19', type: 'dropper', x: 8200 }, { id: 'ke20', type: 'crawler', x: 8450 }, { id: 'ke21', type: 'walker', x: 8650 },
      { id: 'boss', type: 'mutant', x: 9750, name: 'حارس القبو', hpMul: 1.6, dmgMul: 1.15 }
    ],
    lights: [
      { x: 300, y: 130, r: 200, flick: true }, { x: 1500, y: 150, r: 220 }, { x: 2400, y: 150, r: 200, flick: true },
      { x: 3600, y: 150, r: 190 }, { x: 4600, y: 150, r: 180, flick: true }, { x: 6000, y: 140, r: 220 }, { x: 6900, y: 140, r: 200 },
      { x: 8100, y: 150, r: 150, flick: true }, { x: 9000, y: 150, r: 130 }, { x: 10300, y: 250, r: 160 }
    ],
    triggers: [
      { id: 'kt1', x: 120,  text: 'مدرستنا القديمة... البوابة الحديدية مقفلة وكهرباؤها مقطوعة. ربما أصلح لوحة الأسلاك.' },
      { id: 'kt2', x: 1350, text: 'صالة الاستقبال. ناجٍ يبيع ويشتري هنا — استعد قبل النزول إلى القبو.' },
      { id: 'kt3', x: 3000, text: 'غاز سام يتسرّب إلى الممر! اعبر بسرعة... والسعال يجذب الزومبي.' },
      { id: 'kt4', x: 3400, text: 'الصفوف... يمكنني الاختباء في الخزائن حين يشتد الخطر.' },
      { id: 'kt5', x: 5700, text: 'الباحة... كم لعبنا هنا أنا وسارة. الآن تملؤها أشباح.' },
      { id: 'kt6', x: 8000, text: 'القبو... أسمع أنفاساً مرتجفة خلف الباب في الآخر. وشيئاً ضخماً يحرسه.' }
    ],
    checkpoints: [1290, 2800, 4900, 6900],
    objective: function (S, P, g) {
      if (g.killed('boss')) return 'خذ المفتاح وافتح باب الناجين';
      if (P.x > 7900) return 'اهزم حارس القبو';
      if (P.x > 5600) return S.inv.basekey ? 'انزل إلى القبو' : 'ابحث عن مفتاح القبو في الباحة';
      if (P.x > 3300) return 'اعبر الصفوف نحو الباحة';
      if (P.x > 1200) return S.inv.classkey ? 'افتح باب الصفوف' : 'ابحث عن مفتاح الصفوف في الاستقبال';
      return 'أصلح لوحة أسلاك البوابة';
    }
  });
})();

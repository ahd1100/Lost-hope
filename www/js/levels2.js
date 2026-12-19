/* LAST HOPE — levels2.js : الشوارع، محطة الوقود، الأنفاق */
(function () {
  'use strict';
  var G = LH.GROUND, P = G - 85;

  /* ===== المرحلة 2: شوارع المدينة ===== */
  LH.defLevel({
    id: 'streets', name: 'شوارع المدينة', width: 6800, spawn: 250, next: 'gas', ambience: 'streets', weather: 'rain',
    rooms: [
      { id: 'S1', x0: 0,    x1: 1700, name: 'شارع الميناء',  amb: 0.3,  theme: 'street', sky0: '#161a22', sky1: '#232a33', sky2: '#2d343c' },
      { id: 'S2', x0: 1700, x1: 3400, name: 'التقاطع',       amb: 0.32, theme: 'street', sky0: '#14171e', sky1: '#20262e', sky2: '#2a3037' },
      { id: 'S3', x0: 3400, x1: 5200, name: 'السوق المهجور', amb: 0.4,  theme: 'street', sky0: '#12151b', sky1: '#1c2128', sky2: '#262b32', store: true, storeName: 'سوبرماركت' },
      { id: 'S4', x0: 5200, x1: 6800, name: 'الحاجز',        amb: 0.34, theme: 'street', sky0: '#15181f', sky1: '#21262d', sky2: '#2b3036' }
    ],
    doors: [
      { id: 'sd1', x: 3400, state: 'closed' },
      { id: 'sd2', x: 5200, state: 'locked', need: 'cutter', kind: 'chain' }
    ],
    platforms: [
      { x: 900, w: 110, y: P, kind: 'dumpster' }, { x: 2200, w: 120, y: P, kind: 'crate' },
      { x: 3800, w: 110, y: P, kind: 'dumpster' }, { x: 4500, w: 120, y: P, kind: 'crate' },
      { x: 5800, w: 120, y: P, kind: 'dumpster' }
    ],
    objects: [
      { id: 'ssv1', type: 'save', x: 200, kind: 'radio' },
      { id: 'sn1',  type: 'note', x: 420, note: 's1' },
      { id: 'sc1',  type: 'car', x: 700,  kind: 'sedan', alarm: true, loot: { bandage: 1, pistolAmmo: 3 } },
      { id: 'sp1',  type: 'crate', x: 1150, kind: 'box', give: { bottle: 2, rag: 1, scrap: 2 } },
      { id: 'sc2',  type: 'car', x: 1500, kind: 'van', w: 190, h: 70, loot: { medkit: 1 } },
      { id: 'ssv2', type: 'save', x: 1760, kind: 'bed' },
      { id: 'sc3',  type: 'car', x: 2000, kind: 'sedan', alarm: true },
      { id: 'sn2',  type: 'note', x: 2500, note: 's2' },
      { id: 'sc4',  type: 'car', x: 2800, kind: 'taxi', loot: { cutter: 1 } },
      { id: 'sn3',  type: 'note', x: 2950, note: 's3' },
      { id: 'sp2',  type: 'crate', x: 3250, kind: 'box', give: { shells: 3, bandage: 1 } },
      { id: 'sm2',  type: 'memory', x: 3600, mem: 'm2', icon: 'drawing', label: 'رسمة' },
      { id: 'sc5',  type: 'car', x: 4100, kind: 'sedan', alarm: true, loot: { pistolAmmo: 4 } },
      { id: 'sp3',  type: 'crate', x: 4400, kind: 'locker', give: { medkit: 1, alcohol: 1, scrap: 3 } },
      { id: 'ssv3', type: 'save', x: 5130, kind: 'radio' },
      { id: 'sc6',  type: 'car', x: 5500, kind: 'van', w: 190, h: 70, loot: { shells: 3 } },
      { id: 'sp4',  type: 'crate', x: 6000, kind: 'box', give: { bandage: 2, bottle: 2 } },
      { id: 'sexit', type: 'exit', x: 6700, kind: 'arch', msg: '' }
    ],
    enemies: [
      { id: 'se1', type: 'walker', x: 1100 }, { id: 'se2', type: 'walker', x: 1650 }, { id: 'se3', type: 'runner', x: 2300 },
      { id: 'se4', type: 'walker', x: 2650 }, { id: 'se5', type: 'crawler', x: 3050 }, { id: 'se6', type: 'walker', x: 3700 },
      { id: 'se7', type: 'runner', x: 4000 }, { id: 'se8', type: 'screamer', x: 4600 }, { id: 'se9', type: 'brute', x: 4800 },
      { id: 'se10', type: 'walker', x: 5500 }, { id: 'se11', type: 'runner', x: 5950 }, { id: 'se12', type: 'brute', x: 6300 }
    ],
    lights: [
      { x: 300, y: 130, r: 200, flick: true }, { x: 1100, y: 130, r: 190 }, { x: 2000, y: 150, r: 150, flick: true },
      { x: 2900, y: 130, r: 190 }, { x: 3700, y: 140, r: 200, flick: true }, { x: 4600, y: 140, r: 200 },
      { x: 5400, y: 130, r: 190, flick: true }, { x: 6700, y: 280, r: 180 }
    ],
    triggers: [
      { id: 'st1', x: 120,  text: 'المدينة... كانت تضج بالحياة. الآن لا يسمع غير المطر.' },
      { id: 'st2', x: 650,  text: 'السيارات المهجورة غطاء جيد، لكن إنذاراتها قد توقظ كل من حولها. لا تلمسها بلا داعٍ.' },
      { id: 'st3', x: 2000, text: 'يمكن تشغيل إنذار سيارة عمداً لسحب الزومبي بعيداً عنك... سلاح ذو حدّين.' },
      { id: 'st4', x: 4300, text: 'صراخ من بعيد... شيء ما سيجمعهم كلهم. كن مستعداً.' },
      { id: 'st5', x: 5250, text: 'سلسلة ضخمة على البوابة. أحتاج قاطعاً... ربما في سيارة الأجرة.' }
    ],
    checkpoints: [1760, 3450, 5150],
    objective: function (S, P, g) {
      if (P.x > 5200) return 'تقدّم نحو المحطة عبر الحاجز';
      if (S.inv.cutter) return 'اقطع السلسلة عند الحاجز';
      if (P.x > 3400) return 'ابحث عن قاطع في سيارة الأجرة';
      return 'اعبر شوارع المدينة نحو الميناء';
    }
  });

  /* ===== المرحلة 3: محطة الوقود ===== */
  LH.defLevel({
    id: 'gas', name: 'محطة الوقود', width: 6000, spawn: 250, next: 'tunnels', ambience: 'gas',
    rooms: [
      { id: 'G1', x0: 0,    x1: 1800, name: 'الطريق السريع', amb: 0.3,  theme: 'gas', pole: true },
      { id: 'G2', x0: 1800, x1: 4000, name: 'محطة الوقود',   amb: 0.28, theme: 'gas', canopy: [2200, 3500], store: true, storeName: 'محطة المرفأ' },
      { id: 'G3', x0: 4000, x1: 6000, name: 'خلف المحطة',    amb: 0.36, theme: 'gas' }
    ],
    doors: [
      { id: 'gd1', x: 1800, state: 'closed' },
      { id: 'gd2', x: 4000, state: 'locked', need: 'explosion', kind: 'rubble' }
    ],
    platforms: [
      { x: 700, w: 110, y: P, kind: 'crate' }, { x: 1500, w: 140, y: P, kind: 'vehicle' },
      { x: 4500, w: 120, y: P, kind: 'crate' }, { x: 5200, w: 110, y: P, kind: 'dumpster' }
    ],
    objects: [
      { id: 'gsv1', type: 'save', x: 200, kind: 'radio' },
      { id: 'gt',   type: 'trader', x: 1100 },
      { id: 'gn1',  type: 'note', x: 480, note: 'g1' },
      { id: 'gp1',  type: 'crate', x: 1300, kind: 'box', give: { bandage: 1, pistolAmmo: 3, scrap: 3 } },
      { id: 'gsv2', type: 'save', x: 1860, kind: 'bed' },
      { id: 'gx1',  type: 'explosive', kind: 'pump', x: 2300, r: 170, h: 90, w: 40 },
      { id: 'gx2',  type: 'explosive', kind: 'pump', x: 2500, r: 170, h: 90, w: 40 },
      { id: 'gx3',  type: 'explosive', kind: 'barrel', x: 3000, r: 150, h: 60, w: 34 },
      { id: 'gm3',  type: 'memory', x: 2750, mem: 'm3', icon: 'bracelet', label: 'سوار' },
      { id: 'gn2',  type: 'note', x: 3200, note: 'g2' },
      { id: 'gx4',  type: 'explosive', kind: 'tanker', x: 3750, r: 260, h: 110, w: 190 },
      { id: 'gp2',  type: 'crate', x: 3300, kind: 'locker', give: { medkit: 1, shells: 3, alcohol: 1 } },
      { id: 'gsv3', type: 'save', x: 3940, kind: 'radio' },
      { id: 'gp3',  type: 'crate', x: 4400, kind: 'box', give: { bandage: 2, pistolAmmo: 4, scrap: 4 } },
      { id: 'gp4',  type: 'crate', x: 5000, kind: 'locker', give: { medkit: 1, shells: 4, bottle: 2 } },
      { id: 'gexit', type: 'exit', x: 5900, kind: 'gate' }
    ],
    enemies: [
      { id: 'ge1', type: 'walker', x: 900 }, { id: 'ge2', type: 'runner', x: 1400 }, { id: 'ge3', type: 'walker', x: 2100 },
      { id: 'ge4', type: 'walker', x: 2350 }, { id: 'ge5', type: 'walker', x: 2600 }, { id: 'ge6', type: 'crawler', x: 2900 },
      { id: 'ge7', type: 'walker', x: 3150 }, { id: 'ge8', type: 'runner', x: 3400 }, { id: 'ge9', type: 'walker', x: 3650 },
      { id: 'ge10', type: 'brute', x: 4500 }, { id: 'ge11', type: 'screamer', x: 4800 }, { id: 'ge12', type: 'runner', x: 5100 },
      { id: 'ge13', type: 'crawler', x: 5400 }, { id: 'ge14', type: 'brute', x: 5700 }
    ],
    lights: [
      { x: 300, y: 130, r: 200, flick: true }, { x: 1100, y: 140, r: 200 }, { x: 2400, y: 150, r: 260, flick: true },
      { x: 3000, y: 150, r: 240 }, { x: 3800, y: 140, r: 200, flick: true }, { x: 4600, y: 140, r: 190 },
      { x: 5900, y: 280, r: 180 }
    ],
    triggers: [
      { id: 'gt1', x: 150,  text: 'محطة وقود... رائحة البنزين في كل مكان. يوجد ناجٍ هناك.' },
      { id: 'gt2', x: 2000, text: 'مضخات ووقود متسرّب. رصاصة واحدة قد تشعل المكان... ابقَ بعيداً عن الانفجار.' },
      { id: 'gt3', x: 3600, text: 'الشاحنة الصهريج... لو انفجرت ستفتح الحطام. لكن عليّ الابتعاد جيداً.' }
    ],
    checkpoints: [1860, 3940],
    objective: function (S, P, g) {
      if (g.doorState('gd2') === 'open') return 'تابع نحو مدخل الأنفاق';
      if (P.x > 1800) return 'فجّر الصهريج لفتح الطريق (من مسافة آمنة)';
      return 'اتجه إلى محطة الوقود';
    }
  });

  /* ===== المرحلة 4: الأنفاق ===== */
  LH.defLevel({
    id: 'tunnels', name: 'الأنفاق', width: 7200, spawn: 250, next: null, ambience: 'tunnels',
    arena: [5500, 7150], bossDrop: 'labkey', bossSay: 'سقط المتحور... وسقط من جسده مفتاح قديم.',
    rooms: [
      { id: 'T1', x0: 0,    x1: 1900, name: 'مدخل النفق',    amb: 0.9,  theme: 'tunnel', label: 'محطة الميناء' },
      { id: 'T2', x0: 1900, x1: 2250, name: 'مفرق الطرق',    amb: 0.92, theme: 'tunnel', label: 'مفرق' },
      { id: 'T3', x0: 2250, x1: 3400, name: 'الممر الأيسر',  amb: 0.94, theme: 'tunnel', label: 'صيانة' },
      { id: 'T4', x0: 3400, x1: 5300, name: 'الممر الأيمن',  amb: 0.93, theme: 'tunnel', flood: true, label: 'خط القطار' },
      { id: 'T5', x0: 5300, x1: 7200, name: 'غرفة التحكم',   amb: 0.9,  theme: 'tunnel', label: 'المختبر' }
    ],
    doors: [
      { id: 'td0', x: 2250, state: 'locked', need: 'explosion', kind: 'rubble' },
      { id: 'td1', x: 3400, state: 'locked', need: 'explosion', kind: 'rubble' },
      { id: 'td2', x: 5300, state: 'locked', need: 'valve', kind: 'shutter' }
    ],
    platforms: [
      { x: 700, w: 110, y: P, kind: 'crate' }, { x: 1400, w: 140, y: P, kind: 'pipe' },
      { x: 2600, w: 120, y: P, kind: 'crate' }, { x: 4100, w: 130, y: P, kind: 'crate' },
      { x: 4700, w: 130, y: P, kind: 'rubble' }, { x: 6000, w: 120, y: P, kind: 'crate' }
    ],
    objects: [
      { id: 'tsv1', type: 'save', x: 200, kind: 'radio' },
      { id: 'tn1',  type: 'note', x: 450, note: 't1' },
      { id: 'tp1',  type: 'crate', x: 1000, kind: 'locker', give: { battery: 2, bandage: 1 } },
      { id: 'tsv2', type: 'save', x: 1850, kind: 'bed' },
      { id: 'tw1',  type: 'warp', x: 2000, to: 2320, label: 'الممر الأيسر', dir: 'L', msg: 'الممر الأيسر... رائحة زيت وصدأ.' },
      { id: 'tw2',  type: 'warp', x: 2130, to: 3580, label: 'الممر الأيمن', dir: 'R', msg: 'الممر الأيمن... أسمع ماءً يتدفق.' },
      { id: 'tn2',  type: 'note', x: 2500, note: 't2' },
      { id: 'tp2',  type: 'crate', x: 2800, kind: 'locker', give: { medkit: 1, shells: 3, pistolAmmo: 4 } },
      { id: 'tm4',  type: 'memory', x: 3000, mem: 'm4', icon: 'toy', label: 'مسجّل صوت' },
      { id: 'tv',   type: 'pickup', x: 3250, give: { valve: 1 }, label: 'مقبض الصمام' },
      { id: 'tw3',  type: 'warp', x: 3340, to: 2100, label: 'عودة إلى المفرق', dir: 'back', msg: 'عدت إلى المفرق.' },
      { id: 'tw4',  type: 'warp', x: 3490, to: 2100, label: 'عودة إلى المفرق', dir: 'back', msg: 'عدت إلى المفرق... المقبض في ممر الصيانة (اليسار).' },
      { id: 'tp3',  type: 'crate', x: 3900, kind: 'cart', give: { bandage: 2, shells: 3, scrap: 4 } },
      { id: 'tn3',  type: 'note', x: 4400, note: 't3' },
      { id: 'tsv3', type: 'save', x: 5230, kind: 'radio' },
      { id: 'tp4',  type: 'crate', x: 5600, kind: 'locker', give: { medkit: 2, pistolAmmo: 6, shells: 4 } },
      { id: 'tsv4', type: 'save', x: 5450, kind: 'bed' },
      { id: 'texit', type: 'exit', x: 7080, need: 'labkey', kind: 'door', msg: 'الباب مقفل... المفتاح مع المتحور.' }
    ],
    enemies: [
      { id: 'te1', type: 'walker', x: 900 }, { id: 'te2', type: 'dropper', x: 1250 }, { id: 'te3', type: 'crawler', x: 1600 },
      { id: 'te4', type: 'dropper', x: 2650 }, { id: 'te5', type: 'walker', x: 2850 }, { id: 'te6', type: 'runner', x: 3100 },
      { id: 'te7', type: 'walker', x: 3800 }, { id: 'te8', type: 'dropper', x: 4000 }, { id: 'te9', type: 'screamer', x: 4300 },
      { id: 'te10', type: 'runner', x: 4600 }, { id: 'te11', type: 'crawler', x: 4900 },
      { id: 'te12', type: 'dropper', x: 5700 },
      { id: 'boss', type: 'mutant', x: 6500 }
    ],
    lights: [
      { x: 250, y: 150, r: 150, flick: true }, { x: 1100, y: 150, r: 90, flick: true }, { x: 2050, y: 150, r: 100 },
      { x: 3300, y: 200, r: 90, flick: true }, { x: 5250, y: 150, r: 120, flick: true }, { x: 7080, y: 280, r: 150 }
    ],
    triggers: [
      { id: 'tt1', x: 120,  text: 'الأنفاق... لا ضوء هنا. الكشاف رفيقي الوحيد.' },
      { id: 'tt2', x: 1200, text: 'شيء ما يتحرك فوق رأسي... في السقف! انظر دائماً للأعلى.' },
      { id: 'tt3', x: 1750, text: 'مفرق طرق! أمامي مدخلان بلوحات مضيئة: الأصفر على اليسار (الصيانة) وعلى اليمين (خط القطار).' },
      { id: 'tt5', x: 2400, text: 'ممر الصيانة... ابحث عن مقبض الصمام ثم عُد من اللوحة الزرقاء.' },
      { id: 'tt6', x: 3550, text: 'خط القطار. البوابة الحديدية في آخره تحتاج مقبض الصمام الذي وجدته.' },
      { id: 'tt4', x: 5350, text: 'خلف هذا الباب رائحة موت... هذا المكان الذي بدأ فيه كل شيء.' }
    ],
    checkpoints: [1850, 5230],
    objective: function (S, P, g) {
      if (g.killed('boss')) return 'خذ المفتاح وافتح الباب الأخير';
      if (P.x > 5300) return 'اهزم المتحور';
      if (S.inv.valve) return 'ركّب المقبض على بوابة الفيضان في الممر الأيمن';
      if (P.x > 3400) return 'تقدّم إلى البوابة الحديدية وركّب المقبض';
      if (P.x > 1900) return 'ابحث عن مقبض الصمام في ممر الصيانة (اليسار)';
      return 'تقدّم داخل النفق';
    }
  });
})();

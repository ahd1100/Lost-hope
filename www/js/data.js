/* ============================================================
   LAST HOPE — data.js
   كل بيانات اللعبة: الأسلحة، الأعداء، العناصر، الملاحظات، الإنجازات
   وخريطة مرحلة المستشفى. عدّل هنا لإضافة محتوى جديد دون لمس المنطق.
   ============================================================ */
(function () {
  'use strict';
  var G = LH.GROUND;

  /* ---------- الأسلحة ---------- */
  LH.WEAPONS = {
    fists:   { name: 'اليدان',      melee: true, dmg: 8,  range: 46, cd: 0.45, noise: 90,  stam: 6 },
    pipe:    { name: 'أنبوب حديدي', melee: true, dmg: 28, range: 64, cd: 0.55, noise: 140, stam: 10 },
    pistol:  { name: 'مسدس',        melee: false, dmg: 34, range: 720, cd: 0.38, noise: 720, mag: 8, reload: 1.2, ammo: 'pistolAmmo' },
    shotgun: { name: 'شوتغن',       melee: false, dmg: 14, range: 290, cd: 0.95, noise: 950, mag: 2, reload: 1.7, ammo: 'shells', pellets: 6 }
  };

  /* ---------- العناصر ---------- */
  LH.ITEMS = {
    bandage:    { name: 'ضمادة',          icon: '🩹', desc: 'تعالج 25 نقطة صحة' },
    medkit:     { name: 'علبة إسعاف',     icon: '🧰', desc: 'تعالج 60 نقطة صحة' },
    battery:    { name: 'بطارية',         icon: '🔋', desc: 'تشحن الكشاف' },
    bottle:     { name: 'زجاجة تشتيت',    icon: '🍾', desc: 'ارمِها لجذب الأعداء بعيداً عنك' },
    pistolAmmo: { name: 'رصاص مسدس',      icon: '🔹', desc: 'ذخيرة المسدس' },
    shells:     { name: 'خراطيش شوتغن',   icon: '🟥', desc: 'ذخيرة الشوتغن' },
    keycard:    { name: 'بطاقة الصيدلية', icon: '🔑', desc: 'تفتح باب الصيدلية' },
    fuel:       { name: 'وقود المولد',    icon: '⛽', desc: 'يشغّل مولد القبو' },
    gatekey:    { name: 'مفتاح البوابة',  icon: '🗝️', desc: 'يفتح بوابة المستشفى' }
  };

  /* ---------- الأعداء ----------
     h: الارتفاع، w: العرض، sight: مدى الرؤية، hear: مضاعف السمع */
  LH.ENEMIES = {
    walker:  { name: 'Walker',  hp: 60,  speed: 48,  dmg: 14, w: 26, h: 74, sight: 230, hear: 1.0, reach: 38, wind: 0.45, cd: 1.1 },
    runner:  { name: 'Runner',  hp: 40,  speed: 150, dmg: 10, w: 24, h: 72, sight: 300, hear: 1.35, reach: 36, wind: 0.25, cd: 0.8 },
    crawler: { name: 'Crawler', hp: 35,  speed: 78,  dmg: 9,  w: 40, h: 36, sight: 200, hear: 1.1, reach: 40, wind: 0.35, cd: 1.0 },
    tank:    { name: 'الحارس المتحور', hp: 440, speed: 52, dmg: 34, w: 46, h: 112, sight: 520, hear: 1.0, reach: 64, wind: 0.6, cd: 1.6 }
  };

  /* ---------- الملاحظات (المقتنيات) ---------- */
  LH.NOTES = {
    n1: { title: 'لوحة الطوارئ', text: 'اليوم 3 — وصلت أولى الحالات بحمّى شديدة وعضّات غريبة. الإدارة ترفض إغلاق المستشفى وتقول إن الأمر "تحت السيطرة".' },
    n2: { title: 'ورقة ممرضة', text: 'لا تفتحوا غرف العزل! سمعنا خدشاً على الأبواب طوال الليل. المريض رقم 14 لم يعد يتنفس... لكن عينيه ما زالتا مفتوحتين.' },
    n3: { title: 'سجل العدوى', text: 'العدوى ليست فيروساً عادياً. المصدر مختبر تحت المدينة، مشروع اسمه "الأمل الأخير". مدخله من أنفاق محطة الميناء.' },
    n4: { title: 'ملاحظة الصيدلي', text: 'نقلت مضادات الحيوية إلى المخزن الخلفي. من يجدني فليعلم: الكهرباء مقطوعة منذ اليوم 12، والمولد في القبو يحتاج وقوداً.' },
    n5: { title: 'تحذير القبو', text: 'بوابة الطوارئ لا تفتح إلا بالكهرباء. الحارس أُصيب بشيء... لا تقترب منه وهو يتنفس بتلك الطريقة.' },
    n6: { title: 'رسالة سارة', text: 'آدم، إن وجدت هذه الورقة فأنا حيّة. ذهبت إلى الأنفاق تحت محطة الميناء. لا تتأخر... ولا تثق بالجنود.' }
  };

  /* ---------- الإنجازات ---------- */
  LH.ACHS = {
    first_kill: { name: 'الدم الأول',     desc: 'اقتل أول عدو' },
    melee10:    { name: 'يد من حديد',     desc: 'اقتل 10 أعداء بالسلاح الأبيض' },
    all_notes:  { name: 'جامع الأسرار',   desc: 'اجمع ملاحظات المستشفى كلها' },
    helped:     { name: 'إنسانيّ',         desc: 'ساعد ليلى' },
    boss:       { name: 'سقوط الحارس',    desc: 'اهزم الحارس المتحور' },
    ghost:      { name: 'شبح المستشفى',   desc: 'أنهِ المرحلة دون إطلاق رصاصة' }
  };

  /* ---------- خريطة مرحلة المستشفى ---------- */
  var P = G - 85; // ارتفاع المنصات القياسي (قفزة واحدة)

  LH.level = {
    width: 7900,
    rooms: [
      { id: 'A', x0: 0,    x1: 1000, name: 'غرفة المرضى',      amb: 0.4, theme: 'room' },
      { id: 'B', x0: 1000, x1: 2400, name: 'الممر الرئيسي',    amb: 0.42, theme: 'corridor' },
      { id: 'C', x0: 2400, x1: 3800, name: 'جناح المرضى',      amb: 0.45, theme: 'ward' },
      { id: 'D', x0: 3800, x1: 5200, name: 'الصيدلية',         amb: 0.38, theme: 'pharmacy' },
      { id: 'E', x0: 5200, x1: 6600, name: 'قبو المولد',       amb: 0.93, theme: 'basement' },
      { id: 'F', x0: 6600, x1: 7900, name: 'ساحة المستشفى',    amb: 0.22, theme: 'outdoor' }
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
    /* type: pickup (يُلتقط تلقائياً) | crate (تفتيش) | note | npc | cabinet | generator | exit */
    objects: [
      { id: 'pipe',  type: 'pickup', x: 560, give: { weapon: 'pipe' }, label: 'أنبوب حديدي' },
      { id: 'c1',    type: 'crate',  x: 760, kind: 'locker', give: { bandage: 1, bottle: 1 } },
      { id: 'n1',    type: 'note',   x: 380, note: 'n1' },
      { id: 'c2',    type: 'crate',  x: 1280, kind: 'cart', give: { bandage: 1, pistolAmmo: 2 } },
      { id: 'n2',    type: 'note',   x: 1700, note: 'n2' },
      { id: 'pistol',type: 'pickup', x: 1850, give: { weapon: 'pistol', pistolAmmo: 6 }, label: 'مسدس الشرطي', corpse: true },
      { id: 'c3',    type: 'crate',  x: 2250, kind: 'cart', give: { bandage: 1, bottle: 1 } },
      { id: 'c4',    type: 'crate',  x: 2800, kind: 'locker', give: { medkit: 1 } },
      { id: 'c5',    type: 'crate',  x: 3100, kind: 'cart', give: { bandage: 2, pistolAmmo: 3 } },
      { id: 'bat1',  type: 'pickup', x: 3490, y: P, give: { battery: 1 }, label: 'بطارية' },
      { id: 'n3',    type: 'note',   x: 3300, note: 'n3' },
      { id: 'layla', type: 'npc',    x: 3640 },
      { id: 'bot1',  type: 'pickup', x: 4200, give: { bottle: 3 }, label: 'زجاجات' },
      { id: 'bat2',  type: 'pickup', x: 4300, give: { battery: 1 }, label: 'بطارية' },
      { id: 'shotgun', type: 'cabinet', x: 4440, give: { weapon: 'shotgun', shells: 4 } },
      { id: 'med2',  type: 'pickup', x: 4780, y: P, give: { medkit: 1 }, label: 'علبة إسعاف' },
      { id: 'n4',    type: 'note',   x: 4950, note: 'n4' },
      { id: 'n5',    type: 'note',   x: 5350, note: 'n5' },
      { id: 'fuel',  type: 'pickup', x: 5520, give: { fuel: 1 }, label: 'وقود' },
      { id: 'bat3',  type: 'pickup', x: 5700, y: P, give: { battery: 1 }, label: 'بطارية' },
      { id: 'c6',    type: 'crate',  x: 5900, kind: 'locker', give: { shells: 3, bandage: 1 } },
      { id: 'bat4',  type: 'pickup', x: 6150, y: P, give: { battery: 1 }, label: 'بطارية' },
      { id: 'gen',   type: 'generator', x: 6420 },
      { id: 'c7',    type: 'crate',  x: 6900, kind: 'cart', give: { medkit: 1, shells: 3, pistolAmmo: 4 } },
      { id: 'exit',  type: 'exit',   x: 7780 }
    ],
    enemies: [
      { id: 'e1', type: 'walker',  x: 1450 },
      { id: 'e2', type: 'walker',  x: 1950 },
      { id: 'e3', type: 'crawler', x: 2200 },
      { id: 'e4', type: 'walker',  x: 2750 },
      { id: 'e5', type: 'walker',  x: 3050 },
      { id: 'e6', type: 'runner',  x: 3450 },
      { id: 'e7', type: 'crawler', x: 4100 },
      { id: 'e8', type: 'crawler', x: 4550 },
      { id: 'e9', type: 'walker',  x: 4850 },
      { id: 'e10', type: 'runner', x: 5100 },
      { id: 'e11', type: 'runner', x: 5650 },
      { id: 'e12', type: 'walker', x: 5950 },
      { id: 'e13', type: 'runner', x: 6050 },
      { id: 'e14', type: 'crawler', x: 6250 },
      { id: 'e15', type: 'walker', x: 6900 },
      { id: 'boss', type: 'tank',  x: 7350 }
    ],
    lights: [
      { x: 250, y: 120, r: 190, flick: false }, { x: 700, y: 120, r: 170, flick: true },
      { x: 1250, y: 120, r: 190, flick: true }, { x: 1750, y: 120, r: 180, flick: false }, { x: 2250, y: 120, r: 190, flick: true },
      { x: 2700, y: 120, r: 190, flick: false }, { x: 3200, y: 120, r: 190, flick: true }, { x: 3650, y: 120, r: 200, flick: false },
      { x: 4100, y: 120, r: 200, flick: false }, { x: 4600, y: 120, r: 200, flick: true }, { x: 5050, y: 120, r: 190, flick: false },
      { x: 6420, y: 360, r: 110, flick: true },
      { x: 5500, y: 120, r: 220, flick: true, power: true }, { x: 5950, y: 120, r: 220, flick: false, power: true }, { x: 6300, y: 120, r: 220, flick: true, power: true },
      { x: 7780, y: 300, r: 170, flick: false }, { x: 7000, y: 140, r: 170, flick: true }
    ],
    triggers: [
      { id: 't1', x: 200,  text: '...أين أنا؟ هذا مستشفى... لماذا الجميع صامت؟' },
      { id: 't2', x: 430,  text: 'اليوم السابع والأربعون؟! يجب أن أجد سارة... أختي.' },
      { id: 't3', x: 1060, text: 'نصيحة: الانحناء يجعلك أهدأ. هم يسمعون كل شيء، والركض يصرخ بصوتٍ عالٍ.' },
      { id: 't4', x: 2080, text: 'هناك شيء يزحف تحت العربات... أطلق وأنت منحنٍ أو استخدم الأنبوب.' },
      { id: 't5', x: 2480, text: 'أسمع بكاءً... أحدهم ما زال حياً هنا.' },
      { id: 't6', x: 3050, text: '[راديو] ...إلى كل من يسمعنا... النفق تحت محطة الميناء... هو الأمل الأخير...' },
      { id: 't7', x: 3900, text: 'الصيدلية... ربما أجد سلاحاً أو دواءً هنا.' },
      { id: 't8', x: 5260, text: 'الظلام دامس... استخدم الكشاف، لكن البطارية لن تدوم.' },
      { id: 't9', x: 6700, text: 'مطر... أول هواء نقي منذ أسابيع. لكن ذلك الشيء عند البوابة...' }
    ],
    checkpoints: [1050, 2450, 3850, 5250, 6650]
  };

  /* ---------- حوار ليلى ---------- */
  LH.DIALOG_LAYLA = {
    intro: 'ليلى (ممرضة): "ابتعد! ...آه، أنت مسعف؟ أرجوك... ساقي مجروحة وأنزف. أملك بطاقة الصيدلية، فيها الدواء والسلاح الوحيد في المبنى."'
  };
})();

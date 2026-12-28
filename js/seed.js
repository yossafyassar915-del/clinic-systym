/* بيانات تجريبية بتتولد حوالين تاريخ النهارده. عند عميل حقيقي: استخدم "ابدأ على نضيف" من الإعدادات */
const TABLES = 'patients leads campaigns services staff appts visits rx labs teeth skin plans packages redeems invoices payments installments expenses accounts transfers insurers claims items moves pos suppliers suppays assets attendance payroll advances tasks followups surveys complaints users audit faq unknown'.split(' ');
function blank() {
  const d = { seq: {}, settings: {}, units: JSON.parse(JSON.stringify(CONFIG.units)), user: '', made: today(), touched: 0 };
  for (const t of TABLES) d[t] = [];
  return d;
}
function baseData() {
  DB.users = [['U1', 'محمود الشاذلي', 'owner', ''], ['U2', 'هبة منصور', 'manager', 'dental'], ['U3', 'ريهام سعد', 'desk', ''], ['U4', 'د. نهى البدري', 'doctor', 'beauty'], ['U5', 'عماد رزق', 'finance', ''], ['U6', 'سيد جابر', 'store', '']].map(([id, name, role, unit]) => ({ id, name, role, unit, active: true }));
  DB.user = 'U1';
  DB.accounts = [{ id: 'cash', name: 'الخزنة', type: 'نقدي', opening: 60000 }, { id: 'visa', name: 'ماكينة الفيزا', type: 'بنك', opening: 0 }, { id: 'wallet', name: 'محفظة موبايل', type: 'محفظة', opening: 5000 }, { id: 'bank', name: 'الحساب البنكي', type: 'بنك', opening: 240000 }];
  DB.faq = FAQ0.map((f, i) => ({ id: 'F' + (i + 1), q: f[0], a: f[1], go: f[2] }));
}
function emptyDB() {
  DB = blank(); baseData();
  DB.users = DB.users.slice(0, 1); DB.users[0].name = 'مدير النظام';
  DB.accounts.forEach(a => a.opening = 0); DB.touched = 1; V++;
}

function seed() {
  DB = blank(); DB.seeding = 1; baseData();
  const t = today(), month1 = t.slice(0, 8) + '01';
  let s0 = 20261;
  const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)], ch = p => rnd() < p;
  const phone = () => '0190' + ri(1000000, 9999999);           // أرقام وهمية بكود غير مستخدم
  const M = 'أحمد محمد محمود كريم عمر يوسف مصطفى خالد طارق حسام وائل شريف هاني إسلام عمرو سامح رامي أيمن باسم مروان'.split(' '), W = 'سارة مريم نورهان ياسمين هدى منى دينا رانيا إيمان شيماء آية سلمى ندى فاطمة هبة مي رضوى أميرة نرمين لبنى'.split(' '), L = 'عبدالله السيد حسن إبراهيم فتحي الجندي شعبان رمضان المصري عطية زكي البنا سالم نصار الشريف غانم فهمي حلمي صبري عوض'.split(' ');
  const person = () => { const g = ch(.42) ? 'ذكر' : 'أنثى'; return { name: pick(g === 'ذكر' ? M : W) + ' ' + pick(M) + ' ' + pick(L), gender: g, phone: phone() }; };

  /* الموردين والأصناف */
  DB.suppliers = [['S1', 'المتحدة لمستلزمات الأسنان', 'أسنان'], ['S2', 'ديرما لاين للتجميل', 'تجميل'], ['S3', 'فيزيو تك', 'علاج طبيعي'], ['S4', 'النور للمستهلكات الطبية', 'مستهلكات']].map(([id, name, cat]) => ({ id, name, cat, phone: phone(), terms: 'آجل 30 يوم', active: true }));
  DB.items = [
    ['I1', 'كومبوزيت حشو', 'dental', 'سرنجة', 420, 8, 'S1', 26], ['I2', 'بنج موضعي', 'dental', 'كارتريدج', 22, 60, 'S1', 260], ['I3', 'مادة قياس مطاطية', 'dental', 'عبوة', 650, 3, 'S1', 14],
    ['I4', 'مبارد عصب', 'dental', 'طقم', 180, 10, 'S1', 58], ['I5', 'مادة تبييض', 'dental', 'كيت', 900, 3, 'S1', 13], ['I6', 'زرعة تيتانيوم', 'dental', 'قطعة', 3200, 3, 'S1', 12],
    ['I7', 'فيلر 1 مل', 'beauty', 'سرنجة', 1900, 5, 'S2', 34], ['I8', 'بوتوكس 100 وحدة', 'beauty', 'فيال', 2600, 3, 'S2', 22], ['I9', 'جل تبريد ليزر', 'beauty', 'لتر', 90, 6, 'S2', 30], ['I10', 'سيروم ميزو', 'beauty', 'أمبول', 210, 10, 'S2', 62], ['I11', 'محلول تقشير', 'beauty', 'عبوة', 480, 3, 'S2', 14],
    ['I12', 'جل موجات صوتية', 'physio', 'لتر', 70, 6, 'S3', 30], ['I13', 'لاصق كينيزيو', 'physio', 'رول', 130, 10, 'S3', 48], ['I14', 'أقطاب كهربائية', 'physio', 'طقم', 85, 15, 'S3', 80], ['I15', 'علبة إبر جافة', 'physio', 'علبة', 160, 5, 'S3', 24],
    ['I16', 'جوانتي طبي', '', 'علبة', 145, 15, 'S4', 84], ['I17', 'كمامات', '', 'علبة', 60, 12, 'S4', 60], ['I18', 'مطهر أسطح', '', 'لتر', 95, 8, 'S4', 32],
  ].map(([id, name, unit, uom, cost, min, supplier, q0]) => ({ id, name, unit, uom, cost, min, supplier, q0, active: true, expiry: addD(t, ri(120, 500)) }));
  DB.items[4].expiry = addD(t, 24); DB.items[10].expiry = addD(t, 38);

  /* الخدمات، وكل خدمة معاها الخامات اللي بتستهلكها */
  const u = (...a) => a.map(([id, qty]) => ({ id, qty })), gl = ['I16', .04], mk = ['I17', .04];
  DB.services = [
    ['V1', 'كشف أسنان', 'dental', 250, 30, u(gl, mk)], ['V2', 'حشو كومبوزيت', 'dental', 900, 60, u(['I1', .25], ['I2', 1], gl)], ['V3', 'علاج عصب', 'dental', 2200, 90, u(['I4', 1], ['I2', 2], gl)], ['V4', 'تنظيف وتلميع', 'dental', 600, 30, u(['I18', .1], gl)],
    ['V5', 'تبييض أسنان', 'dental', 3000, 60, u(['I5', 1], gl)], ['V6', 'تاج زيركون', 'dental', 3800, 60, u(['I3', .3], ['I2', 1], gl)], ['V7', 'زراعة سن', 'dental', 11000, 90, u(['I6', 1], ['I2', 3], gl)], ['V8', 'خلع سن', 'dental', 500, 30, u(['I2', 2], gl)],
    ['V9', 'استشارة تجميل', 'beauty', 350, 30, u(gl)], ['V10', 'ليزر إزالة شعر', 'beauty', 850, 60, u(['I9', .15], gl)], ['V11', 'حقن فيلر', 'beauty', 4500, 60, u(['I7', 1], gl)], ['V12', 'حقن بوتوكس', 'beauty', 3500, 30, u(['I8', .5], gl)], ['V13', 'ميزوثيرابي', 'beauty', 1100, 30, u(['I10', 1], gl)], ['V14', 'تقشير كيميائي', 'beauty', 1300, 60, u(['I11', .15], gl)],
    ['V15', 'تقييم علاج طبيعي', 'physio', 300, 30, u(gl)], ['V16', 'جلسة علاج طبيعي', 'physio', 400, 60, u(['I12', .08], ['I14', .2])], ['V17', 'جلسة إبر جافة', 'physio', 500, 30, u(['I15', .1], gl)], ['V18', 'تأهيل إصابات ملاعب', 'physio', 650, 60, u(['I13', .3], ['I12', .08])],
  ].map(([id, name, unit, price, dur, uses]) => ({ id, name, unit, price, dur, uses, active: true }));

  DB.staff = [['T1', 'د. كريم فؤاد', 'أخصائي تركيبات', 'dental', 9000, 25, 'doctor'], ['T2', 'د. سلمى رأفت', 'أخصائي علاج جذور', 'dental', 9000, 25, 'doctor'], ['T3', 'د. نهى البدري', 'أخصائي جلدية وتجميل', 'beauty', 10000, 20, 'doctor'], ['T4', 'د. ياسر عوني', 'طبيب ليزر', 'beauty', 8000, 20, 'doctor'], ['T5', 'د. طارق مصيلحي', 'استشاري علاج طبيعي', 'physio', 9000, 30, 'doctor'], ['T6', 'د. منة حجازي', 'أخصائي تأهيل', 'physio', 7000, 30, 'doctor'],
    ['T7', 'هبة منصور', 'مدير عيادة', 'dental', 12000, 0, ''], ['T8', 'ريهام سعد', 'استقبال', '', 6500, 0, ''], ['T9', 'أسماء شوقي', 'استقبال', '', 6500, 0, ''], ['T10', 'عماد رزق', 'محاسب', '', 9500, 0, ''], ['T11', 'سيد جابر', 'أمين مخزن', '', 6500, 0, ''], ['T12', 'نجلاء حمدي', 'تمريض', 'dental', 6000, 0, ''], ['T13', 'وفاء علي', 'تمريض', 'beauty', 6000, 0, ''], ['T14', 'سعاد حسن', 'نظافة', '', 4500, 0, '']
  ].map(([id, name, job, unit, base, rate, type]) => ({ id, name, job, unit, base, rate, type, phone: phone(), hire: addD(t, -ri(200, 1500)), active: true }));
  DB.insurers = [['N1', 'الأمان للرعاية الصحية', 70], ['N2', 'كير للخدمات الطبية', 60]].map(([id, name, cover]) => ({ id, name, cover, phone: phone(), days: 30, active: true }));
  DB.campaigns = [['C1', 'عرض ليزر الشتاء', 'انستجرام', 'beauty', 24000, 18000], ['C2', 'ابتسامة جديدة', 'فيسبوك', 'dental', 20000, 16500], ['C3', 'وداعا لألم الظهر', 'جوجل', 'physio', 16000, 12500], ['C4', 'رشح صديق', 'ترشيحات', '', 8000, 6000]].map(([id, name, channel, unit, budget, cost]) => ({ id, name, channel, unit, budget, cost, start: addD(t, -70), end: addD(t, 20), active: true }));

  /* المرضى */
  for (let i = 0; i < 150; i++) {
    const c = ch(.55) ? pick(DB.campaigns) : null;
    add('patients', { ...person(), birth: iso(new Date(ri(1960, 2006), ri(0, 11), ri(1, 28))), campaign: c?.id || '', source: c ? c.channel : pick(['زيارة مباشرة', 'ترشيح طبيب', 'خرائط جوجل']), insurer: ch(.2) ? pick(['N1', 'N2']) : '', allergy: ch(.09) ? pick(['بنسلين', 'لاتكس', 'أسبرين']) : '', chronic: ch(.12) ? pick(['سكر', 'ضغط', 'ربو']) : '', notes: '', created: addD(t, -(ch(.25) ? ri(0, 29) : ri(31, 78))) });
  }
  const pts = DB.patients, byU = { dental: pts.filter((_, i) => i % 5 < 2), beauty: pts.filter((_, i) => i % 5 === 2 || i % 5 === 1), physio: pts.filter((_, i) => i % 5 > 2) };

  /* المشتريات */
  for (const [n, d] of [[0, -78], [1, -38]]) for (const s of DB.suppliers) {
    const lines = DB.items.filter(i => i.supplier === s.id).map(i => ({ id: i.id, qty: Math.ceil(i.q0 * (n ? .38 : .5)), price: i.cost }));
    receive(add('pos', { supplier: s.id, date: addD(t, d - 3), lines, status: 'sent' }), addD(t, d));
  }
  for (const s of DB.suppliers) add('suppays', { supplier: s.id, date: addD(t, -34), amount: Math.round(supBal(s.id) * .72 / 100) * 100, account: 'bank' });
  add('pos', { supplier: 'S2', date: addD(t, -2), lines: [{ id: 'I8', qty: 6, price: 2600 }, { id: 'I11', qty: 4, price: 480 }], status: 'sent' });
  add('pos', { supplier: 'S1', date: addD(t, -1), lines: [{ id: 'I1', qty: 12, price: 420 }], status: 'draft' });

  /* الباقات والأقساط */
  for (let i = 0; i < 24; i++) {
    const ph = i % 2, sv = get('services', ph ? 'V16' : 'V10'), total = ph ? 10 : 6, p = byU[ph ? 'physio' : 'beauty'][i], price = Math.round(sv.price * total * .8), d = addD(t, -ri(20, 70)), doc = ph ? pick(['T5', 'T6']) : 'T4';
    if (d < p.created) p.created = d;
    const inv = mkInvoice({ patient: p.id, unit: sv.unit, doctor: doc, date: d, lines: [{ id: sv.id, name: `باقة ${total} جلسات ${sv.name}`, qty: 1, price }] }), due = price - inv.ins, half = i % 4 === 0, first = half ? Math.round(due / 2) : due;
    pay(inv, first, pick(['cash', 'visa']), d);
    add('packages', { patient: p.id, service: sv.id, unit: sv.unit, total, used: 0, price, date: d, expires: addD(d, i % 6 === 0 ? 85 : 180), invoice: inv.id });
    if (half) { const rest = due - first, a = Math.round(rest / 3); for (let k = 0; k < 3; k++) add('installments', { invoice: inv.id, patient: p.id, unit: sv.unit, no: k + 1, base: first, amount: k < 2 ? a : rest - 2 * a, due: addM(d, k + 1) }); }
  }

  /* المواعيد: 75 يوم فاتوا + النهارده + 10 أيام جايين */
  const vn = Math.min(Math.max(mins(nowT()), 14 * 60 + 30), 18 * 60 + 30), docs = DB.staff.filter(s => s.type === 'doctor');
  const dx = { dental: ['تسوس ضرس سفلي', 'التهاب لثة', 'التهاب عصب', 'كسر في التاج'], beauty: ['بشرة مختلطة مع آثار حبوب', 'خطوط تعبيرية', 'نمو شعر كثيف'], physio: ['آلام أسفل الظهر', 'خشونة ركبة', 'تيبس رقبة', 'تمزق أربطة كاحل'] };
  const W8 = { dental: 'V1 V1 V1 V2 V2 V2 V3 V3 V4 V4 V6 V8 V5 V7'.split(' '), beauty: 'V9 V9 V10 V10 V10 V13 V13 V14 V12 V11'.split(' '), physio: 'V15 V16 V16 V16 V16 V17 V18 V18'.split(' ') };
  const rxT = { physio: 'مرهم مسكن موضعي: مرتين يوميا\nكمادات دافئة: 15 دقيقة مساء', dental: 'غسول فم: مرتين يوميا بعد الأكل', beauty: 'واقي شمس: كل 3 ساعات نهارا\nكريم مرطب: مساء' };
  for (let d = -75; d <= 10; d++) {
    const date = addD(t, d); if (pd(date).getDay() === 5 && d) continue;
    for (const doc of docs) {
      let m = 12 * 60 + ri(0, 3) * 30; const n = d > 1 ? ri(0, 3) : d === 0 ? ri(5, 6) : ri(1, 4);
      for (let k = 0; k < n && m < 20 * 60 + 30; k++) {
        let sid = pick(W8[doc.unit]); if (doc.id === 'T4' && ch(.6)) sid = 'V10';
        const s = get('services', sid); const pool = byU[doc.unit].filter(x => x.created <= date); let p = pick(pool.length ? pool : byU[doc.unit]);
        const pk = (sid === 'V10' || sid === 'V16') && ch(.6) && DB.packages.find(x => x.service === sid && x.used < x.total && x.date <= date && x.expires >= date && !(x.last && days(x.last, date) < 5));
        if (pk) { p = get('patients', pk.patient); pk.last = date; }
        const past = d < 0 || (!d && m + s.dur <= vn), r = rnd();
        const status = past ? (r < .07 ? 'noshow' : r < .13 ? 'cancelled' : 'todo') : d ? (d <= 2 && ch(.5) ? 'confirmed' : 'booked') : m <= vn ? 'inroom' : m <= vn + 40 ? 'waiting' : ch(.6) ? 'confirmed' : 'booked';
        const a = add('appts', { patient: p.id, unit: doc.unit, doctor: doc.id, service: sid, date, time: tm(m), dur: s.dur, status, note: '' });
        if (status === 'waiting' || status === 'inroom') a.arrived = tm(m - 10);
        if (status === 'inroom') a.entered = tm(m);
        if (status === 'todo') {
          const disc = !pk && ch(.1) ? Math.round(s.price * .1) : 0, cov = doc.unit !== 'beauty' && p.insurer ? get('insurers', p.insurer).cover : 0, net = (pk ? 0 : s.price) - disc, own = net - Math.round(net * cov / 100);
          finish(a, { usePkg: !!pk, pkgObj: pk || null, discount: disc, paid: pk ? 0 : r < .93 ? own : Math.round(own / 2), account: pick(['cash', 'cash', 'visa', 'wallet']), complaint: 'شكوى أولية', diagnosis: pick(dx[doc.unit]), plan: s.name, meds: ch(.18) ? rxT[doc.unit] : '', next: ch(.035) ? addD(date, ri(9, 20)) : '' }, date);
        }
        m += s.dur + ri(0, 3) * 30;
      }
    }
  }
  DB.packages.forEach(k => delete k.last);
  for (const x of DB.tasks) if (x.due < addD(t, -2)) { x.done = true; x.doneAt = x.due; }
  const firstA = {}; for (const a of DB.appts) if (!(firstA[a.patient] < a.date)) firstA[a.patient] = a.date;
  for (const p of pts) if (firstA[p.id] < p.created) p.created = firstA[p.id];
  for (const x of DB.packages) { const p = get('patients', x.patient); if (x.date < p.created) p.created = x.date; }

  /* التأمين والمصروفات */
  for (const c of DB.claims) { const g = days(c.date, t); if (g > 33 && ch(.93)) Object.assign(c, { status: 'paid', paidOn: addD(c.date, 32), account: 'bank' }); else if (g > 9) c.status = 'sent'; }
  const ex = (date, cat, unit, amount, account, note, campaign = '') => date <= t && date >= addD(t, -78) ? add('expenses', { date, cat, unit, amount, account, note, campaign }) : null;
  for (let k = 2; k >= 0; k--) {
    const m = addM(month1, -k), at = n => addD(m, n - 1);
    ex(at(1), 'إيجار', 'dental', 14000, 'bank', 'إيجار الشهر'); ex(at(1), 'إيجار', 'beauty', 14000, 'bank', 'إيجار الشهر'); ex(at(1), 'إيجار', 'physio', 11000, 'bank', 'إيجار الشهر');
    ex(at(6), 'كهرباء ومياه', '', ri(5200, 7400), 'cash', ''); ex(at(8), 'إنترنت وتليفون', '', 1150, 'wallet', ''); ex(at(15), 'نظافة', '', ri(900, 1600), 'cash', 'مواد نظافة'); ex(at(20), 'ضيافة', '', ri(700, 1300), 'cash', '');
  }
  for (const c of DB.campaigns) { const a = Math.round(c.cost * .6); ex(addD(t, -62), 'تسويق', c.unit, a, 'visa', c.name, c.id); ex(addD(t, -21), 'تسويق', c.unit, c.cost - a, 'visa', c.name, c.id); delete c.cost; }

  /* الحضور والرواتب */
  for (let d = -58; d <= 0; d++) {
    const date = addD(t, d); if (pd(date).getDay() === 5) continue;
    for (const s of DB.staff) { const r = rnd(), z = r < .02 ? 'غائب' : r < .07 ? 'متأخر' : 'حاضر'; add('attendance', { staff: s.id, date, status: z, in: z === 'غائب' ? '' : tm(690 + (z === 'متأخر' ? ri(20, 60) : ri(-10, 8))), out: z === 'غائب' || !d ? '' : tm(22 * 60 - ri(0, 40)) }); }
  }
  const lm = addM(month1, -1).slice(0, 7);
  for (const s of DB.staff) add('payroll', { ...paySlip(s, lm), date: month1, account: 'bank' });
  if (+t.slice(8) > 5) add('advances', { staff: 'T9', date: addD(month1, 3), amount: 1000, account: 'cash', settled: '' });

  /* علاقات العملاء */
  const stg = ['جديد', 'تم التواصل', 'مهتم', 'حجز', 'خسارة'];
  for (let i = 0; i < 26; i++) {
    const c = pick(DB.campaigns), un = c.unit || pick(['dental', 'beauty', 'physio']), s = i < 8 ? 0 : i < 14 ? 1 : i < 19 ? 2 : i < 23 ? 3 : 4, pr = person(), cr = addD(t, -ri(s ? 2 : 0, s ? 25 : 3)); let pid = '';
    if (s === 3) { const p = pts[100 + i]; pid = p.id; pr.name = p.name; pr.phone = p.phone; p.campaign = c.id; p.source = c.channel; }
    add('leads', { name: pr.name, phone: pr.phone, unit: un, campaign: c.id, stage: stg[s], value: pick([850, 2200, 3000, 4000, 4500]), next: s < 3 ? addD(t, ri(-1, 4)) : '', note: pick(['بيسأل عن السعر', 'عايز موعد مسائي', 'محتاج استشارة الأول', 'قارن مع عيادة تانية']), created: cr, patient: pid });
  }
  const dn = DB.visits.filter(v => v.date > addD(t, -50)), vs = () => pick(dn);
  for (let i = 0; i < 46; i++) { const v = vs(), sc = pick([5, 5, 5, 5, 4, 4, 4, 3, 2]); add('surveys', { patient: v.patient, unit: v.unit, doctor: v.doctor, date: v.date, score: sc, comment: sc > 4 ? pick(['تعامل ممتاز', 'المكان نضيف والميعاد مظبوط', 'الدكتور شرح كل حاجة', '']) : sc === 4 ? pick(['كويس بس استنيت شوية', '']) : 'الانتظار كان طويل' }); }
  for (const [tx, d, s] of [['استنيت 50 دقيقة بعد ميعادي', -4, 'مفتوحة'], ['الفاتورة فيها بند ماخدتوش', -1, 'جاري الحل'], ['محدش رد على التليفون يوم السبت', -9, 'اتحلت']]) { const v = vs(); add('complaints', { patient: v.patient, unit: v.unit, date: addD(t, d), text: tx, status: s, owner: 'T7', fix: s === 'اتحلت' ? 'اعتذرنا وضفنا خط تاني' : '' }); }
  for (let i = 0; i < 14; i++) { const v = vs(); add('followups', { patient: v.patient, unit: v.unit, date: addD(t, -ri(0, 14)), kind: pick(['مكالمة', 'واتساب']), result: pick(['رد وهيحجز', 'مردش', 'حالته تمام', 'طلب نكلمه بعدين']), by: pick(['ريهام سعد', 'أسماء شوقي']) }); }

  /* الطبي */
  for (const p of byU.dental.slice(0, 30)) for (let k = ri(3, 6); k--;) add('teeth', { patient: p.id, tooth: pick([11, 12, 14, 16, 17, 21, 24, 26, 27, 31, 34, 36, 37, 41, 44, 46, 47]), status: pick(['تسوس', 'حشو', 'حشو', 'علاج عصب', 'تاج', 'مخلوع', 'زرعة']), date: addD(t, -ri(3, 60)), doctor: pick(['T1', 'T2']), note: '' });
  for (const [i, ty, d1, d2, s, c] of [[2, 'تاج زيركون', -9, -2, 'عند المعمل', 900], [5, 'تاج زيركون', -4, 3, 'عند المعمل', 900], [8, 'طقم متحرك', -20, -12, 'استلم', 1800], [11, 'كوبري 3 وحدات', -1, 6, 'عند المعمل', 2600]]) add('labs', { patient: byU.dental[i].id, unit: 'dental', doctor: 'T1', type: ty, lab: 'معمل الدقة', sent: addD(t, d1), due: addD(t, d2), status: s, cost: c, exp: s === 'استلم' ? ex(addD(t, d2), 'معامل خارجية', 'dental', c, 'cash', ty).id : '' });
  DB.assets = [['D1', 'جهاز ليزر ديود', 'beauty', 380000, -84, 90], ['D2', 'وحدة أسنان 1', 'dental', 165000, -40, 120], ['D3', 'وحدة أسنان 2', 'dental', 165000, -126, 120], ['D4', 'جهاز أشعة بانوراما', 'dental', 420000, -60, 180], ['D5', 'جهاز موجات تصادمية', 'physio', 210000, -30, 120], ['D6', 'جهاز تنبيه كهربي', 'physio', 38000, -100, 180]].map(([id, name, unit, cost, l, every]) => ({ id, name, unit, cost, last: addD(t, l), every, bought: addD(t, -ri(300, 1100)), state: 'شغال' }));
  for (const v of DB.visits.filter(v => v.service === 'V10' && v.date > addD(t, -60))) add('skin', { patient: v.patient, doctor: v.doctor, date: v.date, area: pick(['الذراعين', 'الساقين', 'الوجه', 'الظهر']), asset: 'D1', skin: pick(['III', 'IV', 'IV', 'V']), energy: ri(12, 22), shots: ri(180, 900), note: '' });
  byU.physio.slice(0, 11).forEach(p => { const pn = ri(7, 9), sc = [], n = ri(4, 7); for (let k = 0; k < n; k++) sc.push({ date: addD(t, -42 + k * 6), pain: Math.max(1, pn - k + (ch(.25) ? 1 : 0)), rom: Math.min(100, 45 + k * 8 + ri(0, 4)) }); add('plans', { patient: p.id, unit: 'physio', doctor: pick(['T5', 'T6']), dx: pick(dx.physio), goal: 'رجوع للنشاط اليومي بدون ألم', start: addD(t, -42), total: 12, scores: sc, exercises: 'إطالة صباحية 10 دقائق\nتمرين تقوية 3 × 12' }); });
  for (const [ti, w, d, pr, un, ref] of [['تأكيد مواعيد بكره', 'T8', 0, 'عالية', '', 'appts'], ['جرد مخزن الأسنان', 'T11', 2, 'عادية', 'dental', 'items'], ['مراجعة مطالبات التأمين', 'T10', 1, 'عالية', '', 'insurance'], ['تجديد رخصة الدفاع المدني', 'T7', -1, 'عالية', '', '']]) add('tasks', { title: ti, who: w, due: addD(t, d), prio: pr, unit: un, ref, done: false });
  DB.items.forEach(i => { delete i.q0; });

  /* نخلي أصناف قريبة من النفاد عشان التنبيهات تبان، ونغطي أي عجز برصيد افتتاحي */
  for (const i of DB.items) if (stock(i.id) < i.min * 1.2) add('moves', { item: i.id, qty: Math.ceil(i.min * 2.4 - stock(i.id)), date: addD(t, -78), type: 'in', ref: 'رصيد افتتاحي', unit: i.unit, cost: i.cost });
  for (const [id, k] of [['I7', 3], ['I2', 41], ['I16', 9]]) if (stock(id) > k) add('moves', { item: id, qty: r2(k - stock(id)), date: addD(t, -3), type: 'adjust', ref: 'تسوية جرد', unit: get('items', id).unit, cost: 0 });
  /* إيداع أغلب النقدية في البنك */
  for (const k of ['cash', 'visa', 'wallet']) { const b = Math.floor(bal(k) * .8 / 1000) * 1000; if (b > 0) add('transfers', { date: addD(t, -1), from: k, to: 'bank', amount: b, note: 'إيداع' }); }
  delete DB.seeding; V++;
}

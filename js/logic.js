/* منطق النشاط: هنا الترابط بين الأقسام كلها */
const STAT = { booked: ['محجوز', 'info'], confirmed: ['مؤكد', 'info'], waiting: ['في الانتظار', 'warn'], inroom: ['داخل الكشف', 'warn'], done: ['تم', 'ok'], noshow: ['لم يحضر', 'bad'], cancelled: ['ملغي', 'bad'] };
const live = a => a.status !== 'cancelled' && a.status !== 'noshow';
const sTag = s => tag(...STAT[s]);

/* ---- الفواتير ---- */
const payMap = () => memo('pay', () => { const m = {}; for (const p of DB.payments) m[p.invoice] = (m[p.invoice] || 0) + p.amount; return m; });
const iNet = i => i.void ? 0 : sum(i.lines, l => l.qty * l.price) - (i.discount || 0);
const iPaid = i => r2(payMap()[i.id] || 0);
const iDue = i => i.void ? 0 : r2(iNet(i) - (i.ins || 0) - iPaid(i));
const invs = () => DB.invoices.filter(i => !i.void && inU(i));
const debt = pid => sum(DB.invoices.filter(i => i.patient === pid), iDue);
const iStat = i => i.void ? tag('ملغاة') : iDue(i) <= 0 ? tag('مدفوعة', 'ok') : iPaid(i) > 0 ? tag('مدفوعة جزئيا', 'warn') : tag('غير مدفوعة', 'bad');
const points = pid => Math.floor(sum(DB.payments.filter(p => p.patient === pid), p => p.amount) / set('pointsPer')) - sum(DB.redeems.filter(r => r.patient === pid), r => r.points);

function mkInvoice({ patient, unit, doctor, date = today(), lines, discount = 0, appt }) {
  const p = get('patients', patient), sub = sum(lines, l => l.qty * l.price);
  if (discount > sub) stop('الخصم أكبر من قيمة الفاتورة');
  if (!DB.seeding && !boss() && discount > sub * set('maxDiscount') / 100) stop(`أقصى خصم ليك ${set('maxDiscount')}%. محتاج موافقة مدير`);
  const net = sub - discount, insurer = unit !== 'beauty' ? get('insurers', p?.insurer) : null, ins = insurer ? Math.round(net * insurer.cover / 100) : 0;
  const i = add('invoices', { patient, unit, doctor, date, lines, discount, ins, insurer: insurer?.id || '', appt: appt || '' });
  if (ins) add('claims', { insurer: insurer.id, invoice: i.id, patient, unit, amount: ins, date, status: 'pending' });
  return i;
}
function pay(i, amount, account, date = today()) {
  if (!amount) stop('اكتب المبلغ'); if (!DB.seeding && amount > iDue(i) + .01) stop('المبلغ أكبر من المتبقي على الفاتورة: ' + money(iDue(i)));
  return add('payments', { invoice: i.id, patient: i.patient, unit: i.unit, date, amount, account, by: DB.seeding ? 'الاستقبال' : me().name });
}
/* الأقساط بتتحسب لوحدها من المدفوع على الفاتورة، من الأقدم للأحدث */
function instState(x) { const i = get('invoices', x.invoice); if (!i || i.void) return { left: 0 }; const before = sum(DB.installments.filter(y => y.invoice === x.invoice && y.no < x.no), y => y.amount), c = Math.max(0, Math.min(x.amount, iPaid(i) - x.base - before)); return { left: r2(x.amount - c), late: x.amount - c > .01 && x.due < today() }; }

/* ---- المخزون ---- */
const stockMap = () => memo('stk', () => { const m = {}; for (const x of DB.moves) m[x.item] = (m[x.item] || 0) + x.qty; return m; });
const stock = id => r2(stockMap()[id] || 0);
const useRate = id => { const f = addD(today(), -30); return -sum(DB.moves.filter(m => m.item === id && m.type === 'use' && m.date >= f), m => m.qty) / 30; };
function consume(svc, qty, ref, unit, date = today()) { for (const u of svc?.uses || []) { const it = get('items', u.id); if (it) add('moves', { item: u.id, qty: -u.qty * qty, date, type: 'use', ref, unit, cost: it.cost }); } }
function receive(po, date = today()) {
  for (const l of po.lines) { const it = get('items', l.id), old = DB.seeding ? 0 : Math.max(0, stock(l.id)); if (!DB.seeding) it.cost = r2((old * it.cost + l.qty * l.price) / (old + l.qty)); add('moves', { item: l.id, qty: l.qty, date, type: 'in', ref: po.id, unit: it.unit, cost: l.price }); }
  po.status = 'received'; po.received = date;
}
const poTotal = p => sum(p.lines, l => l.qty * l.price);
const supBal = id => sum(DB.pos.filter(p => p.supplier === id && p.status === 'received'), poTotal) - sum(DB.suppays.filter(p => p.supplier === id), p => p.amount);

/* ---- الحجز ---- */
function clash(doctor, date, time, dur, except) { const a = mins(time), b = a + dur; return DB.appts.find(x => x.doctor === doctor && x.date === date && x.id !== except && live(x) && mins(x.time) < b && a < mins(x.time) + x.dur); }
function freeSlots(doctor, date, dur = 30, n = 6) { const out = [], from = date === today() ? mins(nowT()) : 0; for (let m = set('open') * 60; m + dur <= set('close') * 60 && out.length < n; m += 30) if (m >= from && !clash(doctor, date, tm(m), dur)) out.push(tm(m)); return out; }
const activePkg = (pid, sid) => DB.packages.find(k => k.patient === pid && k.service === sid && k.used < k.total && k.expires >= today());

/* إنهاء الكشف: أهم عملية في السيستم. بتعمل سجل طبي + فاتورة + صرف خامات + روشتة + مهمة متابعة + تحصيل */
function finish(ap, v, date = ap.date) {
  const s = get('services', ap.service), x = get('services', v.extra), k = v.usePkg && activeOr(v, ap);
  const vis = add('visits', { appt: ap.id, patient: ap.patient, doctor: ap.doctor, unit: ap.unit, service: ap.service, date, complaint: v.complaint || '', diagnosis: v.diagnosis || '', plan: v.plan || '' });
  const lines = []; if (k) k.used++; else lines.push({ id: s.id, name: s.name, qty: 1, price: v.price ?? s.price }); if (x) lines.push({ id: x.id, name: x.name, qty: 1, price: x.price });
  let i = null; if (lines.length) { i = mkInvoice({ patient: ap.patient, unit: ap.unit, doctor: ap.doctor, date, lines, discount: v.discount || 0, appt: ap.id }); if (v.paid) pay(i, v.paid, v.account, date); }
  else if (v.paid || v.discount) stop('الجلسة من الباقة ومدفوعة مقدما، فمفيش تحصيل أو خصم عليها');
  consume(s, 1, ap.id, ap.unit, date); if (x) consume(x, 1, ap.id, ap.unit, date);
  if (v.meds) add('rx', { patient: ap.patient, doctor: ap.doctor, unit: ap.unit, date, meds: v.meds });
  if (v.next) add('tasks', { title: `متابعة ${nm('patients', ap.patient)} بعد ${s.name}`, unit: ap.unit, due: v.next, prio: 'عادية', who: '', done: false, ref: 'patient-' + ap.patient });
  Object.assign(ap, { status: 'done', visit: vis.id, invoice: i?.id || '', pkg: k?.id || '' }); return i;
}
const activeOr = (v, ap) => v.pkgObj || activePkg(ap.patient, ap.service);

/* ---- الخزنة: كل الحركات من كل الأقسام في كشف واحد ---- */
const ledger = () => memo('led', () => [
  ...DB.payments.map(p => ({ date: p.date, acc: p.account, amt: p.amount, t: p.amount < 0 ? 'رد مبلغ' : 'تحصيل', d: nm('patients', p.patient), unit: p.unit, go: 'invoice-' + p.invoice })),
  ...DB.claims.filter(c => c.status === 'paid').map(c => ({ date: c.paidOn, acc: c.account, amt: c.amount, t: 'تحصيل تأمين', d: nm('insurers', c.insurer), unit: c.unit, go: 'insurance' })),
  ...DB.expenses.map(x => ({ date: x.date, acc: x.account, amt: -x.amount, t: 'مصروف', d: x.cat + (x.note ? ': ' + x.note : ''), unit: x.unit, go: 'expenses' })),
  ...DB.suppays.map(x => ({ date: x.date, acc: x.account, amt: -x.amount, t: 'سداد مورد', d: nm('suppliers', x.supplier), go: 'suppliers' })),
  ...DB.payroll.map(x => ({ date: x.date, acc: x.account, amt: -x.net, t: 'راتب', d: nm('staff', x.staff), unit: get('staff', x.staff)?.unit, go: 'payroll' })),
  ...DB.advances.map(x => ({ date: x.date, acc: x.account, amt: -x.amount, t: 'سلفة', d: nm('staff', x.staff), go: 'payroll' })),
  ...DB.transfers.flatMap(x => [{ date: x.date, acc: x.from, amt: -x.amount, t: 'تحويل', d: 'إلى ' + nm('accounts', x.to), go: 'treasury' }, { date: x.date, acc: x.to, amt: x.amount, t: 'تحويل', d: 'من ' + nm('accounts', x.from), go: 'treasury' }]),
].sort((a, b) => b.date.localeCompare(a.date)));
const bal = id => (get('accounts', id)?.opening || 0) + sum(ledger().filter(l => l.acc === id), l => l.amt);

/* ---- الرواتب والعمولات ---- */
const comm = (sid, m) => { const s = get('staff', sid); return Math.round(sum(DB.invoices.filter(i => i.doctor === sid && i.date.startsWith(m)), iNet) * (s.rate || 0) / 100); };
function paySlip(s, m, bonus = 0) {
  const at = DB.attendance.filter(a => a.staff === s.id && a.date.startsWith(m)), abs = at.filter(a => a.status === 'غائب').length, late = at.filter(a => a.status === 'متأخر').length;
  const deduct = Math.round(abs * s.base / 30 + late * set('lateFine')), advance = sum(DB.advances.filter(a => a.staff === s.id && !a.settled && a.date.slice(0, 7) <= m), a => a.amount), c = comm(s.id, m);
  return { staff: s.id, month: m, base: s.base, comm: c, abs, late, deduct, advance, bonus, net: Math.max(0, s.base + c + bonus - deduct - advance) };
}
/* ---- قائمة الدخل: إيراد - خامات - مصروفات - رواتب ---- */
function pl(m, u = UF) {
  const ok = r => u ? r.unit === u : true, rev = sum(DB.invoices.filter(i => i.date.startsWith(m) && ok(i)), iNet);
  const mat = sum(DB.moves.filter(x => (x.type === 'use' || x.type === 'waste' || x.type === 'adjust') && x.date.startsWith(m) && ok(x)), x => -x.qty * x.cost);
  const ex = {}; for (const x of DB.expenses) if (x.date.startsWith(m) && ok(x)) ex[x.cat] = (ex[x.cat] || 0) + x.amount;
  const run = DB.payroll.filter(p => p.month === m), st_ = DB.staff.filter(s => ok(s)); let sal, est = false;
  if (run.length) sal = sum(run.filter(p => st_.some(s => s.id === p.staff)), p => p.base + p.comm + p.bonus - p.deduct);
  else { est = true; const d = m === today().slice(0, 7) ? new Date().getDate() / new Date(+m.slice(0, 4), +m.slice(5), 0).getDate() : 1; sal = sum(st_.filter(s => s.active), s => s.base * d + comm(s.id, m)); if (m > today().slice(0, 7)) sal = 0; }
  const exT = sum(Object.values(ex)); return { rev, mat, ex, exT, sal: Math.round(sal), est, net: Math.round(rev - mat - exT - sal) };
}
const campCost = id => sum(DB.expenses.filter(x => x.campaign === id), x => x.amount);
const campRev = id => { const ps = new Set(DB.patients.filter(p => p.campaign === id).map(p => p.id)); return sum(DB.invoices.filter(i => ps.has(i.patient)), iNet); };
const lastVisit = () => memo('lv', () => { const m = {}; for (const v of DB.visits) if (!(m[v.patient] > v.date)) m[v.patient] = v.date; return m; });

/* ---- التنبيهات والاقتراحات: بتتحسب من البيانات لحظيا ---- */
const alerts = () => {
  const t = today(), a = [], push = (k, sev, text, sub, go, unit) => a.push({ k, sev, text, sub, go, unit });
  for (const i of DB.items) { const s = stock(i.id); if (s <= i.min) push('مخزون', s <= 0 ? 'bad' : 'warn', `${i.name}: الرصيد ${nf(s)} ${i.uom}`, `حد الطلب ${i.min}`, 'items', i.unit); if (i.expiry && s > 0 && days(t, i.expiry) <= 45) push('صلاحية', days(t, i.expiry) < 0 ? 'bad' : 'warn', `${i.name}: ${days(t, i.expiry) < 0 ? 'منتهي الصلاحية' : 'صلاحيته تنتهي ' + fd(i.expiry)}`, `الرصيد ${nf(s)}`, 'items', i.unit); }
  for (const x of DB.installments) { const s = instState(x); if (s.late) push('أقساط', 'bad', `قسط متأخر على ${nm('patients', x.patient)}: ${money(s.left)}`, `مستحق ${fd(x.due)}`, 'invoice-' + x.invoice, x.unit); }
  for (const x of DB.tasks) if (!x.done && x.due < t) push('مهام', 'warn', x.title, `كانت مستحقة ${fd(x.due)}`, 'tasks', x.unit);
  for (const x of DB.assets) { const d = days(t, addD(x.last, x.every)); if (d <= 7) push('صيانة', d < 0 ? 'bad' : 'warn', `${x.name}: ${d < 0 ? 'الصيانة متأخرة ' + -d + ' يوم' : 'صيانة خلال ' + d + ' يوم'}`, nm('units', x.unit), 'assets', x.unit); }
  for (const x of DB.labs) if (x.status !== 'استلم' && x.due < t) push('معامل', 'warn', `${x.type} لـ ${nm('patients', x.patient)} اتأخر عند ${x.lab}`, `كان ميعاده ${fd(x.due)}`, 'labs', x.unit);
  for (const x of DB.claims) if (x.status === 'sent' && days(x.date, t) > 30) push('تأمين', 'warn', `مطالبة ${nm('insurers', x.insurer)} لم تتحصل: ${money(x.amount)}`, `من ${fd(x.date)}`, 'insurance', x.unit);
  for (const x of DB.complaints) if (x.status !== 'اتحلت' && days(x.date, t) > 2) push('شكاوى', 'bad', `شكوى مفتوحة من ${nm('patients', x.patient)}`, x.text, 'complaints', x.unit);
  return a.filter(inU).filter(x => can(x.go.split('-')[0])).sort((x, y) => (x.sev === 'bad' ? 0 : 1) - (y.sev === 'bad' ? 0 : 1));
};
function insights() {
  const t = today(), o = [], lv = lastVisit();
  const run = DB.items.filter(inU).map(i => ({ i, d: useRate(i.id) > 0 ? stock(i.id) / useRate(i.id) : 999 })).filter(x => x.d < 14).sort((a, b) => a.d - b.d);
  if (run.length && can('purchases')) o.push(['warn', `${run.length} صنف هيخلص خلال أسبوعين بمعدل الاستهلاك الحالي`, 'أقربهم ' + run[0].i.name + (run[0].d < 1 ? ' (خلص أو على وشك)' : ` بعد ${Math.floor(run[0].d)} يوم`), btn('اعمل أمر شراء', 'autopo', '', 's')]);
  const laps = DB.patients.filter(p => lv[p.id] && days(lv[p.id], t) > 45 && !DB.appts.some(a => a.patient === p.id && a.date >= t && live(a)));
  if (laps.length && can('followups')) o.push(['info', `${laps.length} ${T('client')} ماجاش من أكتر من 45 يوم ومعندوش موعد جاي`, 'رسالة متابعة ممكن ترجع جزء منهم', btn('شوف القايمة', 'lapsed', '', 's')]);
  const tm1 = addD(t, 1), risk = DB.appts.filter(a => a.date === tm1 && live(a) && a.status !== 'confirmed' && inU(a) && DB.appts.filter(x => x.patient === a.patient && x.status === 'noshow').length);
  if (risk.length && can('appts')) o.push(['warn', `${risk.length} موعد بكره لناس سبق ماحضرتش`, 'كلمهم النهارده للتأكيد', lnk('مواعيد بكره', 'appts', 's')]);
  if (can('campaigns')) { const c = DB.campaigns.filter(inU).map(c => ({ c, r: campRev(c.id) / (campCost(c.id) || 1), x: campCost(c.id) })).filter(c => c.x > 0).sort((a, b) => b.r - a.r); if (c.length > 1) o.push(['ok', `أعلى حملة عائد: ${c[0].c.name}`, `كل جنيه رجع ${c[0].r.toFixed(1)}، والأقل ${c.at(-1).c.name} رجع ${c.at(-1).r.toFixed(1)}`, lnk('الحملات', 'campaigns', 's')]); }
  const pk = DB.packages.filter(k => k.used < k.total && k.expires >= t && days(t, k.expires) <= 30 && inU(k));
  if (pk.length && can('packages')) o.push(['warn', `${pk.length} باقة هتنتهي خلال شهر وفيها جلسات باقية`, 'كلم أصحابها يكملوا جلساتهم', lnk('الباقات', 'packages', 's')]);
  return o;
}

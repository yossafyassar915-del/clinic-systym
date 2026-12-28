/* المالية */
const accF = (o = {}) => ({ k: 'account', l: 'الحساب', t: 'select', req: 1, o: () => DB.accounts.map(a => [a.id, a.name]), ...o });
const enough = (acc, amount, extra = 0) => { if (amount > bal(acc) + extra) stop(`رصيد ${nm('accounts', acc)} ${money(bal(acc))} مايكفيش`); };
const byDate = (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id);

/* ---- الفواتير ---- */
ACT.newinv = pid => form({
  title: 'فاتورة جديدة', ok: 'إصدار', val: { patient: pid },
  fields: [F_CLIENT(), { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: oDoc }, { k: 'discount', l: 'خصم', t: 'number' }, { k: 'lines', l: 'البنود', t: 'lines', req: 1, o: () => DB.services.filter(s => s.active && inU(s)).map(s => [s.id, s.name]), price: id => get('services', id)?.price }, { k: 'paid', l: 'المدفوع الآن', t: 'number' }, accF()],
  submit(v) {
    let i; const u = get('staff', v.doctor).unit; if (v.lines.some(l => get('services', l.id).unit !== u)) stop('كل البنود لازم تكون من نفس عيادة ' + nm('staff', v.doctor));
    commit('إصدار فاتورة ' + nm('patients', v.patient), () => { i = mkInvoice({ patient: v.patient, unit: u, doctor: v.doctor, discount: v.discount, lines: v.lines.map(l => ({ ...l, name: nm('services', l.id) })) }); for (const l of v.lines) consume(get('services', l.id), l.qty, i.id, u); if (v.paid) pay(i, v.paid, v.account); });
    go('invoice-' + i.id);
  } });
pg('invoices', 'fin', 'الفواتير', () => {
  const I = invs(), M = I.filter(i => i.date.startsWith(today().slice(0, 7)));
  return head('الفواتير', '', btn('فاتورة جديدة', 'newinv', '', 'p')) + kpis([['فواتير الشهر', money(sum(M, iNet)), M.length + ' فاتورة'], ['غير محصل من ' + T('clients'), money(sum(I, iDue))], ['متوسط الفاتورة', money(sum(M, iNet) / (M.length || 1))]]) +
  list('invoices', { rows: DB.invoices.filter(inU).sort(byDate), tabs: [['all', 'الكل'], ['due', 'عليها باقي', i => iDue(i) > 0], ['disc', 'عليها خصم', i => i.discount > 0]], q: i => i.id + ' ' + nm('patients', i.patient) + ' ' + get('patients', i.patient)?.phone, ph: 'رقم الفاتورة أو الاسم', click: i => `data-go="invoice-${i.id}"`, cols: [['الفاتورة', i => i.id + `<small>${fd(i.date)}</small>`], [T('client'), i => cName(i.patient)], ['العيادة', i => uTag(i.unit)], ['الصافي', i => money(iNet(i)), 1], ['الباقي', i => iDue(i) > 0 ? `<b class="t-bad">${money(iDue(i))}</b>` : '-', 1], ['الحالة', iStat]] });
});
pg('invoice', 'fin', 'تفاصيل الفاتورة', id => {
  const i = get('invoices', id); if (!i) return head('الفاتورة مش موجودة', '', lnk('كل الفواتير', 'invoices', 'p'));
  const p = get('patients', i.patient), py = DB.payments.filter(x => x.invoice === id), ins = DB.installments.filter(x => x.invoice === id), due = iDue(i), mv = DB.moves.filter(m => m.type === 'use' && m.ref === (i.appt || i.id));
  return head('فاتورة ' + i.id, `${fdl(i.date)}، <a href="#patient-${p.id}">${e(p.name)}</a>`, (due > 0 ? btn('تحصيل', 'pay', id, 'p') + (ins.length ? '' : btn('تقسيط الباقي', 'split', id)) : '') + (iPaid(i) > 0 && canDel() ? btn('رد مبلغ', 'refund', id) : '') + (!i.void && !iPaid(i) && canDel() ? btn('إلغاء الفاتورة', 'voidinv', id, 'd') : '') + (self === top ? btn('طباعة', 'print') : btn('نسخ كنص', 'cpinv', id))) +
  `<div class="cols"><div><h2>البنود</h2>${simple(['البند', 'الكمية', 'السعر', 'الإجمالي'], i.lines.map(l => [e(l.name), l.qty, money(l.price), money(l.qty * l.price)]))}<dl style="margin-top:14px">${i.discount ? `<dt>الخصم</dt><dd>${money(-i.discount)}</dd>` : ''}<dt>الصافي</dt><dd>${money(iNet(i))}</dd>${i.ins ? `<dt>على ${e(nm('insurers', i.insurer))}</dt><dd>${money(i.ins)}</dd>` : ''}<dt>المدفوع</dt><dd>${money(iPaid(i))}</dd><dt>الباقي</dt><dd class="num" style="font-size:22px">${money(due)}</dd><dt>الحالة</dt><dd>${iStat(i)} ${uTag(i.unit)}</dd><dt>${T('provider')}</dt><dd>${e(nm('staff', i.doctor))}</dd></dl></div>
  <div><h2>الدفعات</h2>${py.length ? simple(['التاريخ', 'المبلغ', 'الحساب', 'استلم'], py.map(x => [fd(x.date), money(x.amount), e(nm('accounts', x.account)), e(x.by)])) : '<p class="mut">لسه مفيش دفعات</p>'}${ins.length ? `<h2 style="margin-top:18px">الأقساط</h2>${simple(['القسط', 'مستحق', 'المبلغ', 'الحالة'], ins.map(x => { const s = instState(x); return [x.no, fd(x.due), money(x.amount), s.left <= 0 ? tag('مدفوع', 'ok') : s.late ? tag('متأخر ' + money(s.left), 'bad') : tag('باقي ' + money(s.left), 'warn')]; }))}` : ''}${mv.length && boss() ? `<h2 style="margin-top:18px">الخامات المصروفة</h2>${simple(['الصنف', 'الكمية', 'التكلفة'], mv.map(m => [e(nm('items', m.item)), r2(-m.qty), money(-m.qty * m.cost)]))}` : ''}</div></div>`;
}, { hide: 1, par: 'invoices' });
ACT.print = () => window.print();
ACT.cpinv = id => { const i = get('invoices', id); copy([set('name'), 'فاتورة ' + i.id + ' بتاريخ ' + fd(i.date), nm('patients', i.patient), ...i.lines.map(l => `${l.name} × ${l.qty}: ${money(l.qty * l.price)}`), 'الصافي: ' + money(iNet(i)), 'المدفوع: ' + money(iPaid(i)), 'الباقي: ' + money(iDue(i))].join('\n')); };
ACT.pay = id => { const i = get('invoices', id); form({ title: 'تحصيل من ' + nm('patients', i.patient), ok: 'تحصيل', note: 'الباقي ' + money(iDue(i)), fields: [{ k: 'amount', l: 'المبلغ', t: 'number', req: 1, def: iDue(i) }, accF()], submit: v => commit(`تحصيل ${money(v.amount)} من ${nm('patients', i.patient)}`, () => pay(get('invoices', id), v.amount, v.account)) }); };
ACT.refund = id => {
  const i = get('invoices', id);
  form({ title: 'رد مبلغ', ok: 'رد', note: `المدفوع ${money(iPaid(i))}. المبلغ هيخرج من الحساب ويتخصم من قيمة الفاتورة`, fields: [{ k: 'amount', l: 'المبلغ', t: 'number', req: 1, min: 1 }, accF()],
    submit(v) { if (v.amount > iPaid(i)) stop('أكبر من المدفوع'); enough(v.account, v.amount); commit('رد مبلغ ' + money(v.amount), () => { const y = get('invoices', id); add('payments', { invoice: id, patient: y.patient, unit: y.unit, date: today(), amount: -v.amount, account: v.account, by: me().name }); y.discount = (y.discount || 0) + v.amount; }); } });
};
ACT.voidinv = id => commit('إلغاء فاتورة ' + id, () => {
  if (DB.packages.some(k => k.invoice === id && k.used)) stop('الباقة اتستخدم منها جلسات'); if (DB.claims.some(c => c.invoice === id && c.status === 'paid')) stop('التأمين دفع حصته في الفاتورة دي');
  get('invoices', id).void = 1; DB.packages = DB.packages.filter(k => k.invoice !== id); DB.claims = DB.claims.filter(c => c.invoice !== id); DB.installments = DB.installments.filter(c => c.invoice !== id);
});
ACT.split = id => form({ title: 'تقسيط الباقي', note: 'الباقي ' + money(iDue(get('invoices', id))), fields: [{ k: 'n', l: 'عدد الأقساط', t: 'number', req: 1, min: 2, def: 3 }, { k: 'first', l: 'أول قسط', t: 'date', req: 1, def: () => addM(today(), 1) }],
  submit(v) { if (v.n > 24 || v.n % 1) stop('من 2 لـ 24 قسط'); commit('تقسيط فاتورة ' + id, () => { const i = get('invoices', id), d = iDue(i), a = Math.floor(d / v.n), b = iPaid(i); for (let k = 0; k < v.n; k++) add('installments', { invoice: id, patient: i.patient, unit: i.unit, no: k + 1, base: b, amount: k < v.n - 1 ? a : r2(d - a * (v.n - 1)), due: addM(v.first, k) }); }); } });
pg('payments', 'fin', 'التحصيلات', () => {
  const t = today(), X = DB.payments.filter(inU), D = X.filter(p => p.date === t);
  return head('التحصيلات', 'كل مبلغ دخل، ومين استلمه وعلى أنهي حساب') + kpis([['النهارده', money(sum(D, p => p.amount))], ...DB.accounts.slice(0, 3).map(a => [e(a.name), money(sum(D.filter(p => p.account === a.id), p => p.amount)), 'النهارده'])]) +
  list('payments', { rows: X.sort(byDate), tabs: [['d', 'النهارده', p => p.date === t], ['m', 'الشهر', p => p.date.startsWith(t.slice(0, 7))], ['a', 'الكل']], q: p => nm('patients', p.patient) + p.invoice, click: p => `data-go="invoice-${p.invoice}"`, cols: [['الإيصال', p => p.id + `<small>${fd(p.date)}</small>`], [T('client'), p => e(nm('patients', p.patient))], ['المبلغ', p => `<b class="${p.amount < 0 ? 't-bad' : ''}">${money(p.amount)}</b>`, 1], ['الحساب', p => e(nm('accounts', p.account))], ['الفاتورة', p => p.invoice], ['استلم', p => e(p.by)]] });
});
pg('installments', 'fin', 'الأقساط', () => {
  const R = DB.installments.filter(inU).map(x => ({ x, s: instState(x) })).filter(r => r.s.left > 0).sort((a, b) => a.x.due.localeCompare(b.x.due));
  return head('الأقساط', 'أي تحصيل على الفاتورة بيقفل الأقساط من الأقدم للأحدث') + kpis([['متأخر', `<span class="t-bad">${money(sum(R.filter(r => r.s.late), r => r.s.left))}</span>`], ['مستحق خلال 30 يوم', money(sum(R.filter(r => !r.s.late && days(today(), r.x.due) <= 30), r => r.s.left))], ['إجمالي الباقي', money(sum(R, r => r.s.left))]]) +
  list('installments', { rows: R, tabs: [['all', 'الكل'], ['late', 'متأخرة', r => r.s.late]], q: r => nm('patients', r.x.patient), cols: [[T('client'), r => cName(r.x.patient)], ['القسط', r => 'رقم ' + r.x.no, 1], ['مستحق', r => fd(r.x.due), 1], ['الباقي منه', r => money(r.s.left), 1], ['الحالة', r => r.s.late ? tag('متأخر', 'bad') : tag('قادم', 'info')]], acts: r => btn('تحصيل', 'payinst', r.x.id, 's p') + (can('followups') ? btn('تواصل', 'follow', r.x.patient, 's') : '') });
});
ACT.payinst = id => { const x = get('installments', id); ACT.pay(x.invoice); fv('amount').value = instState(x).left; };

/* ---- المصروفات والخزنة ---- */
const CATS = ['إيجار', 'كهرباء ومياه', 'إنترنت وتليفون', 'تسويق', 'صيانة', 'نظافة', 'ضيافة', 'معامل خارجية', 'أدوات مكتبية', 'أخرى'];
crud('expenses', 'مصروف', () => [{ k: 'cat', l: 'البند', t: 'select', req: 1, o: oL(CATS) }, { k: 'amount', l: 'المبلغ', t: 'number', req: 1, min: 1 }, { k: 'date', l: 'التاريخ', t: 'date', req: 1, def: today }, accF(), { k: 'unit', l: T('unit'), t: 'select', none: 'مشترك', o: oU }, { k: 'campaign', l: 'خاص بحملة', t: 'select', o: () => DB.campaigns.map(c => [c.id, c.name]) }, { k: 'note', l: 'ملاحظة', w: 1 }], { check: (v, r) => enough(v.account, v.amount, r?.account === v.account ? r.amount : 0) });
pg('expenses', 'fin', 'المصروفات', () => {
  const m = today().slice(0, 7), X = DB.expenses.filter(inU), M = X.filter(x => x.date.startsWith(m));
  return head('المصروفات', '', btn('مصروف جديد', 'ed_expenses', '', 'p')) + `<div class="sec"><h2>مصروفات ${fm(m)}: ${money(sum(M, x => x.amount))}</h2>${hbars(Object.entries(group(M, x => x.cat)).map(([k, v]) => [k, sum(v, x => x.amount)]).sort((a, b) => b[1] - a[1]))}</div>` +
  list('expenses', { rows: X.sort(byDate), q: x => x.cat + ' ' + x.note, click: x => cRow('ed_expenses', x.id), cols: [['البند', x => e(x.cat) + `<small>${e(x.note)}</small>`], ['التاريخ', x => fd(x.date), 1], ['المبلغ', x => money(x.amount), 1], ['العيادة', x => uTag(x.unit)], ['الحساب', x => e(nm('accounts', x.account))]] });
});
pg('treasury', 'fin', 'الخزنة والحسابات', () => head('الخزنة والحسابات', 'الرصيد محسوب من كل حركة في السيستم، مش رقم بيتكتب باليد', btn('تحويل بين حسابين', 'transfer', '', 'p')) + kpis([...DB.accounts.map(a => [e(a.name), `<span class="${bal(a.id) < 0 ? 't-bad' : ''}">${money(bal(a.id))}</span>`]), ['الإجمالي', money(sum(DB.accounts, a => bal(a.id)))]]) +
  list('treasury', { rows: ledger(), tabs: [['all', 'كل الحركات'], ['in', 'داخل', l => l.amt > 0], ['out', 'خارج', l => l.amt < 0], ['day', 'النهارده', l => l.date === today()]], q: l => l.t + ' ' + l.d + ' ' + nm('accounts', l.acc), click: l => can(l.go.split('-')[0]) ? `data-go="${l.go}"` : '', cols: [['الحركة', l => l.t + `<small>${e(l.d)}</small>`], ['التاريخ', l => fd(l.date), 1], ['المبلغ', l => `<b class="${l.amt < 0 ? 't-bad' : 't-ok'}">${money(l.amt)}</b>`, 1], ['الحساب', l => e(nm('accounts', l.acc))]] }));
ACT.transfer = () => form({ title: 'تحويل بين حسابين', ok: 'تحويل', fields: [accF({ k: 'from', l: 'من' }), accF({ k: 'to', l: 'إلى', def: 'bank' }), { k: 'amount', l: 'المبلغ', t: 'number', req: 1, min: 1 }, { k: 'note', l: 'ملاحظة' }], submit(v) { if (v.from === v.to) stop('اختار حسابين مختلفين'); enough(v.from, v.amount); commit('تحويل ' + money(v.amount), () => add('transfers', { date: today(), ...v })); } });

/* ---- التأمين ---- */
crud('insurers', 'شركة تأمين', () => [{ k: 'name', l: 'الشركة', req: 1 }, { k: 'cover', l: 'نسبة التحمل %', t: 'number', req: 1 }, { k: 'phone', l: 'التليفون', t: 'tel' }, { k: 'days', l: 'مهلة السداد (يوم)', t: 'number', def: 30 }, { k: 'active', l: 'العقد ساري', t: 'check', def: true }], { check: v => { if (v.cover > 100) stop('النسبة لحد 100'); }, used: r => DB.claims.some(c => c.insurer === r.id) ? 'عليها مطالبات. أوقف العقد بدل الحذف' : '' });
const CS = { pending: ['لم ترسل', 'warn'], sent: ['مرسلة', 'info'], paid: ['محصلة', 'ok'], rejected: ['مرفوضة', 'bad'] };
pg('insurance', 'fin', 'التأمين والمطالبات', () => {
  const C = DB.claims.filter(inU), S = s => money(sum(C.filter(c => c.status === s), c => c.amount));
  return head('التأمين والمطالبات', 'كل فاتورة لحد مؤمن عليه بتعمل مطالبة لوحدها', btn('شركة جديدة', 'ed_insurers') + (C.some(c => c.status === 'pending') ? btn('إرسال كل المعلق', 'claimall', '', 'p') : '')) + kpis([['لم ترسل', S('pending')], ['في انتظار السداد', S('sent')], ['اتحصل', S('paid')]]) +
  `<div class="sec"><h2>الشركات المتعاقدة</h2>${simple(['الشركة', 'التحمل', 'المستحق عليها', ''], DB.insurers.map(i => [e(i.name), i.cover + '%', money(sum(C.filter(c => c.insurer === i.id && (c.status === 'pending' || c.status === 'sent')), c => c.amount)), btn('تعديل', 'ed_insurers', i.id, 's')]))}</div>` +
  list('insurance', { rows: C.sort(byDate), tabs: [['open', 'مفتوحة', c => c.status === 'pending' || c.status === 'sent'], ['paid', 'محصلة', c => c.status === 'paid'], ['all', 'الكل']], q: c => nm('patients', c.patient) + nm('insurers', c.insurer) + c.invoice, cols: [['المطالبة', c => c.invoice + `<small>${fd(c.date)}</small>`], [T('client'), c => e(nm('patients', c.patient))], ['الشركة', c => e(nm('insurers', c.insurer))], ['المبلغ', c => money(c.amount), 1], ['الحالة', c => tag(...CS[c.status])]], acts: c => c.status === 'pending' ? btn('اتبعتت', 'claim', c.id + '|sent', 's') : c.status === 'sent' ? btn('اتحصلت', 'claimpaid', c.id, 's p') + btn('اترفضت', 'claim', c.id + '|rejected', 's') : '' });
});
ACT.claim = a => { const [id, s] = a.split('|'); commit('مطالبة تأمين: ' + CS[s][0], () => { const c = get('claims', id); c.status = s; if (s === 'rejected') get('invoices', c.invoice).ins = 0; }); };
ACT.claimall = () => commit('إرسال مطالبات التأمين', () => DB.claims.forEach(c => { if (c.status === 'pending' && inU(c)) c.status = 'sent'; }));
ACT.claimpaid = id => form({ title: 'تحصيل مطالبة', note: money(get('claims', id).amount), ok: 'تحصيل', fields: [accF({ def: 'bank' })], submit: v => commit('تحصيل مطالبة تأمين', () => Object.assign(get('claims', id), { status: 'paid', paidOn: today(), account: v.account })) });

/* ---- الأرباح والخسائر ---- */
pg('pl', 'fin', 'الأرباح والخسائر', () => {
  const s = st('pl'), cur = today().slice(0, 7); s.m ||= cur;
  const x = pl(s.m), pv = pl(addM(s.m + '-01', -1).slice(0, 7)), ms = [1, 0].map(k => addM(cur + '-01', -k).slice(0, 7)), R = (l, v, b) => `<tr><td class="name">${b ? `<b>${l}</b>` : l}</td><td class="n">${b ? `<b>${money(v)}</b>` : money(v)}</td><td class="n mut">${x.rev ? pct(Math.abs(v) / x.rev * 100) : '-'}</td></tr>`;
  return head(`${x.net >= 0 ? 'ربح' : 'خسارة'} ${fm(s.m)}: ${money(Math.abs(x.net))}`, UF ? `${e(unit(UF).name)} بدون المصروفات والرواتب المشتركة` : 'المجموعة كلها', `<div class="seg">${ms.map(m => `<button data-act="plm" data-a="${m}" aria-pressed="${m === s.m}">${fm(m)}</button>`).join('')}</div>`) +
  kpis([['الإيراد', money(x.rev), pv.rev ? `الشهر السابق ${money(pv.rev)}` : ''], ['هامش الربح', x.rev ? (x.net < 0 ? '\u200e-' : '') + pct(Math.abs(x.net) / x.rev * 100) : '-'], ['خامات من الإيراد', x.rev ? pct(x.mat / x.rev * 100) : '-']]) +
  `<div class="cols"><div><h2>قائمة الدخل</h2><table><thead><tr><th>البند</th><th>المبلغ</th><th>من الإيراد</th></tr></thead><tbody>${R('صافي الإيراد', x.rev, 1)}${R('خامات مستهلكة', -x.mat)}${R('مجمل الربح', x.rev - x.mat, 1)}${Object.entries(x.ex).sort((a, b) => b[1] - a[1]).map(([k, v]) => R(e(k), -v)).join('')}${R('رواتب وعمولات' + (x.est ? ' (تقديري لحد الصرف)' : ''), -x.sal)}</tbody><tfoot>${R('صافي الربح', x.net, 1)}</tfoot></table></div>${UF ? '' : `<div><h2>مساهمة كل ${T('unit')}</h2>${simple([T('unit'), 'الإيراد', 'المساهمة'], units().map(u => { const y = pl(s.m, u.id); return [uTag(u.id), money(y.rev), `<b class="${y.net < 0 ? 't-bad' : 't-ok'}">${money(y.net)}</b>`]; }))}<p class="mut" style="margin-top:8px">قبل خصم المصروفات والرواتب المشتركة.</p></div>`}</div>`;
});
ACT.plm = m => { st('pl').m = m; render(); };

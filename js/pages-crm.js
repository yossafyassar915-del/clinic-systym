/* علاقات العملاء */
const STG = ['جديد', 'تم التواصل', 'مهتم', 'حجز', 'خسارة'];
crud('leads', 'عميل محتمل', () => [{ k: 'name', l: 'الاسم', req: 1 }, { k: 'phone', l: 'الموبايل', t: 'tel', req: 1 }, { k: 'unit', l: T('unit'), t: 'select', req: 1, o: oU }, { k: 'campaign', l: 'الحملة', t: 'select', o: () => DB.campaigns.map(c => [c.id, c.name]) }, { k: 'stage', l: 'المرحلة', t: 'select', req: 1, o: oL(STG) }, { k: 'value', l: 'القيمة المتوقعة', t: 'number' }, { k: 'next', l: 'ميعاد التواصل الجاي', t: 'date' }, { k: 'note', l: 'ملاحظات', t: 'area' }], { new: () => ({ created: today(), patient: '' }) });
pg('leads', 'crm', 'العملاء المحتملون', () => {
  const L = DB.leads.filter(inU), won = L.filter(l => l.stage === 'حجز').length, end = won + L.filter(l => l.stage === 'خسارة').length, t = today(), open = L.filter(l => STG.indexOf(l.stage) < 3);
  return head('العملاء المحتملون', 'من أول رسالة لحد ما يحجز ويبقى له ملف', btn('إضافة', 'ed_leads', '', 'p')) + kpis([['مفتوحين', open.length], ['قيمة متوقعة', money(sum(open, l => l.value))], ['نسبة التحويل', end ? pct(won / end * 100) : '-', 'من اللي اتقفلوا'], ['محتاجين تواصل النهارده', open.filter(l => l.next && l.next <= t).length]]) +
  `<div class="kan">${STG.map((s, i) => { const r = L.filter(l => l.stage === s); return `<section><h3>${s}<span>${r.length}</span></h3>${r.slice(0, 15).map(l => `<article><b>${e(l.name)}</b><p>${e(l.phone)}، ${money(l.value)}</p><p>${e(l.note)}</p>${uTag(l.unit)} ${i < 3 && l.next && l.next <= t ? tag('تواصل النهارده', 'bad') : ''}<div class="btns">${i < 2 ? btn('انقل: ' + STG[i + 1], 'stage', l.id, 's') : ''}${i < 3 ? btn('احجز له', 'leadbook', l.id, 's p') : ''}${l.patient ? lnk('الملف', 'patient-' + l.patient, 's') : btn('تعديل', 'ed_leads', l.id, 's')}</div></article>`).join('')}</section>`; }).join('')}</div>`;
});
ACT.stage = id => commit('نقل مرحلة: ' + nm('leads', id), () => { const l = get('leads', id); l.stage = STG[STG.indexOf(l.stage) + 1]; l.next = addD(today(), 2); });
ACT.leadbook = id => bookForm(null, { date: addD(today(), 1), patient: '' }, get('leads', id));

crud('campaigns', 'حملة', () => [{ k: 'name', l: 'اسم الحملة', req: 1 }, { k: 'channel', l: 'القناة', req: 1, t: 'select', o: oL(['فيسبوك', 'انستجرام', 'تيك توك', 'جوجل', 'ترشيحات', 'أوفلاين']) }, { k: 'unit', l: T('unit'), t: 'select', none: 'الكل', o: oU }, { k: 'budget', l: 'الميزانية', t: 'number' }, { k: 'start', l: 'من', t: 'date', def: today }, { k: 'end', l: 'لحد', t: 'date' }, { k: 'active', l: 'شغالة', t: 'check', def: true }], { used: c => DB.patients.some(p => p.campaign === c.id) || DB.expenses.some(p => p.campaign === c.id) ? 'الحملة مرتبطة ببيانات. أوقفها بدل الحذف' : '' });
pg('campaigns', 'crm', 'الحملات والعائد', () => {
  const R = DB.campaigns.filter(inU).map(c => ({ ...c, cost: campCost(c.id), rev: campRev(c.id), L: DB.leads.filter(l => l.campaign === c.id).length, N: DB.patients.filter(p => p.campaign === c.id).length })).sort((a, b) => b.rev - a.rev);
  return head('الحملات والعائد', 'الصرف من المصروفات، والإيراد من فواتير الناس اللي جم من الحملة', btn('حملة جديدة', 'ed_campaigns', '', 'p')) + kpis([['صرفنا', money(sum(R, r => r.cost))], ['إيراد جه منها', money(sum(R, r => r.rev))], ['تكلفة جذب ' + T('client'), money(sum(R, r => r.cost) / (sum(R, r => r.N) || 1))]]) + `<div class="sec"><h2>الإيراد لكل حملة</h2>${hbars(R.map(r => [r.name, r.rev]))}</div>` +
  list('campaigns', { rows: R, click: r => cRow('ed_campaigns', r.id), cols: [['الحملة', r => e(r.name) + `<small>${e(r.channel)}</small>`], ['الميزانية', r => `${money(r.cost)} من ${money(r.budget)}${prog(r.cost, r.budget)}`], ['محتملين', r => r.L, 1], [T('clients'), r => r.N, 1], ['الإيراد', r => money(r.rev), 1], ['العائد', r => r.cost ? `<b>${(r.rev / r.cost).toFixed(1)}×</b>` : '-', 1], ['الحالة', r => r.active ? tag('شغالة', 'ok') : tag('متوقفة')]] });
});

/* الرسائل الجاهزة: عدل النصوص هنا لكل عميل */
const MSG = {
  'تذكير بموعد': p => { const a = DB.appts.filter(a => a.patient === p.id && a.date >= today() && live(a) && a.status !== 'done').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]; return a ? `أهلا ${p.name}، بنفكرك بموعدك ${fdl(a.date)} الساعة ${t12(a.time)} في ${unit(a.unit).name}. رد بكلمة "تأكيد" لو مناسب.` : `أهلا ${p.name}، حابب نحجز لك موعد قريب؟`; },
  'وحشتنا': p => `أهلا ${p.name}، بقالنا فترة ماشفناكش في ${set('name')}. تحب نحجز لك متابعة الأسبوع ده؟`,
  'بعد الزيارة': p => `أهلا ${p.name}، بنطمن عليك بعد زيارتك. لو عندك أي سؤال ابعت لنا هنا.`,
  'تذكير بسداد': p => `أهلا ${p.name}، باقي على حسابك ${money(debt(p.id))}. تقدر تسدد عندنا أو بالمحفظة.`,
};
ACT.follow = pid => {
  const p = get('patients', pid);
  form({ title: 'تواصل مع ' + (p?.name || T('client')), val: { patient: pid }, ok: 'سجل المتابعة', fields: [F_CLIENT(), { k: 'kind', l: 'الطريقة', t: 'select', req: 1, o: oL(['مكالمة', 'واتساب', 'رسالة']) }, { k: 'result', l: 'النتيجة', t: 'select', req: 1, o: oL(['رد وهيحجز', 'مردش', 'حالته تمام', 'طلب نكلمه بعدين', 'مش مهتم']) }, { k: 'again', l: 'نكلمه تاني يوم', t: 'date' }],
    init() { if (!p) return; $('.fg').insertAdjacentHTML('beforeend', `<div class="f w"><span>رسالة جاهزة</span><div class="btns">${Object.keys(MSG).map(k => btn(k, 'msg', pid + '|' + k, 's')).join('')}</div><textarea id="msgbox" aria-label="نص الرسالة" style="margin-top:8px"></textarea><div class="btns" id="msgb" style="margin-top:8px"></div></div>`); ACT.msg(pid + '|وحشتنا'); },
    submit: v => commit('متابعة ' + nm('patients', v.patient), () => { const u = DB.appts.filter(a => a.patient === v.patient).at(-1)?.unit || ''; add('followups', { patient: v.patient, unit: u, date: today(), kind: v.kind, result: v.result, by: me().name }); if (v.again) add('tasks', { title: 'كلم ' + nm('patients', v.patient) + ' تاني', unit: u, due: v.again, prio: 'عادية', who: '', done: false, ref: 'patient-' + v.patient }); }) });
};
ACT.msg = a => { const [id, k] = a.split('|'), p = get('patients', id); $('#msgbox').value = MSG[k](p); $('#msgb').innerHTML = wa(p.phone, $('#msgbox').value) + btn('نسخ الرسالة', 'cpmsg', '', 's'); };
ACT.cpmsg = () => copy($('#msgbox').value);
ACT.lapsed = () => { Object.assign(st('followups'), { tab: 'lost' }); if (location.hash === '#followups') render(); else go('followups'); };
pg('followups', 'crm', 'المتابعة والتواصل', () => {
  const lv = lastVisit(), t = today(), t1 = addD(t, 1), tb = st('followups').tab || 'rem', ps = unitPatients(), next = new Set(DB.appts.filter(a => a.date >= t && live(a)).map(a => a.patient)), lk = {};
  for (const f of DB.followups) if (!(lk[f.patient]?.date > f.date)) lk[f.patient] = f;
  const S = {
    rem: ['مواعيد بكره محتاجة تأكيد', () => DB.appts.filter(a => a.date === t1 && a.status === 'booked' && inU(a)).map(a => [a.patient, `بكره ${t12(a.time)}`])],
    lost: ['مجوش من 45 يوم', () => DB.patients.filter(p => lv[p.id] && days(lv[p.id], t) > 45 && (!ps || ps.has(p.id)) && !next.has(p.id)).map(p => [p.id, `آخر زيارة من ${days(lv[p.id], t)} يوم`])],
    debt: ['مديونيات', () => Object.entries(group(DB.invoices.filter(i => iDue(i) > 0 && inU(i)), i => i.patient)).map(([p, x]) => [p, 'عليه ' + money(sum(x, iDue))])] };
  return head('المتابعة والتواصل', 'السيستم بيجهز لك مين تكلمه النهارده وبرسالة جاهزة', btn('تسجيل متابعة', 'follow', '', 'p')) + `<div class="tabs" style="margin-bottom:12px">${[...Object.entries(S).map(([k, v]) => [k, v[0]]), ['log', 'سجل التواصل']].map(([k, l]) => `<button data-act="tab" data-a="followups|${k}" aria-pressed="${tb === k}">${l}</button>`).join('')}</div>` +
  (tb === 'log' ? list('flog', { rows: DB.followups.filter(inU).sort((a, b) => b.date.localeCompare(a.date)), q: f => nm('patients', f.patient) + f.result, cols: [[T('client'), f => cName(f.patient)], ['التاريخ', f => fd(f.date), 1], ['الطريقة', f => e(f.kind)], ['النتيجة', f => e(f.result)], ['بواسطة', f => e(f.by)]] })
    : list('fl' + tb, { rows: S[tb][1](), q: r => nm('patients', r[0]), empty: 'مفيش حد محتاج تواصل هنا.', cols: [[T('client'), r => cName(r[0])], ['السبب', r => r[1]], ['آخر تواصل', r => lk[r[0]] ? `${fd(lk[r[0]].date)}<small>${e(lk[r[0]].result)}</small>` : 'لسه']], acts: r => btn('تواصل', 'follow', r[0], 's p') }));
});

pg('loyalty', 'crm', 'نقاط الولاء', () => {
  const R = DB.patients.map(p => ({ p, n: points(p.id) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n), lv = n => n >= 100 ? ['ذهبي', 'warn'] : n >= 40 ? ['فضي', ''] : ['برونزي', 'u3'];
  return head('نقاط الولاء', `كل ${set('pointsPer')} ${e(set('currency'))} مدفوعة بنقطة، والنقطة بخصم 5 ${e(set('currency'))}`) + kpis([['أعضاء', R.length], ['نقاط متاحة', nf(sum(R, r => r.n))], ['نقاط مستبدلة', nf(sum(DB.redeems, r => r.points))]]) + list('loyalty', { rows: R, q: r => r.p.name + r.p.phone, cols: [['الاسم', r => cName(r.p.id)], ['النقاط', r => nf(r.n), 1], ['تساوي', r => money(r.n * 5), 1], ['المستوى', r => tag(...lv(r.n))]], acts: r => btn('استبدال', 'redeem', r.p.id, 's') });
});
ACT.redeem = id => {
  const inv = DB.invoices.filter(i => i.patient === id && iDue(i) > 0); if (!inv.length) stop('مفيش فاتورة مفتوحة عليه نستخدم فيها النقاط');
  form({ title: 'استبدال نقاط ' + nm('patients', id), fields: [{ k: 'inv', l: 'الفاتورة', t: 'select', req: 1, o: () => inv.map(i => [i.id, `${i.id}: باقي ${money(iDue(i))}`]) }, { k: 'n', l: 'عدد النقاط', t: 'number', req: 1, min: 1, def: Math.min(points(id), Math.floor(iDue(inv[0]) / 5)) }],
    submit(v) { const i = get('invoices', v.inv); if (v.n > points(id)) stop('معاه ' + points(id) + ' نقطة بس'); if (v.n * 5 > iDue(i)) stop('قيمة النقاط أكبر من المتبقي'); commit('استبدال نقاط ' + nm('patients', id), () => { add('redeems', { patient: id, points: v.n, date: today(), invoice: v.inv }); get('invoices', v.inv).discount += v.n * 5; }); } });
};

const stars = n => `<span class="stars" aria-label="${n} من 5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
crud('surveys', 'تقييم', () => [F_CLIENT(), { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: oDoc }, { k: 'score', l: 'التقييم', t: 'select', req: 1, o: () => [5, 4, 3, 2, 1].map(x => [x, x + ' من 5']) }, { k: 'comment', l: 'التعليق', t: 'area' }], { new: v => ({ date: today(), unit: get('staff', v.doctor).unit }), after: n => { n.score = +n.score; if (n.score <= 2) add('complaints', { patient: n.patient, unit: n.unit, date: today(), text: 'تقييم منخفض: ' + (n.comment || 'بدون تعليق'), status: 'مفتوحة', owner: '', fix: '' }); } });
pg('surveys', 'crm', 'تقييمات الخدمة', () => {
  const S = DB.surveys.filter(inU), a = x => sum(x, s => +s.score) / (x.length || 1);
  return head('تقييمات الخدمة', 'أي تقييم 2 أو أقل بيفتح شكوى لوحده', btn('تسجيل تقييم', 'ed_surveys', '', 'p')) + kpis([['المتوسط', a(S).toFixed(1) + ' من 5', S.length + ' تقييم'], ['راضين (4 و 5)', pct(S.filter(s => s.score > 3).length / (S.length || 1) * 100)]]) + `<div class="sec"><h2>متوسط كل ${T('provider')}</h2>${hbars(Object.entries(group(S, s => s.doctor)).map(([d, x]) => [nm('staff', d), a(x), 'u' + unit(get('staff', d).unit).c]).sort((x, y) => y[1] - x[1]), v => v.toFixed(1))}</div>` +
  list('surveys', { rows: S.sort((x, y) => y.date.localeCompare(x.date)), tabs: [['all', 'الكل'], ['low', 'محتاجة اهتمام', s => s.score <= 3]], cols: [[T('client'), s => cName(s.patient)], ['التقييم', s => stars(+s.score)], ['التعليق', s => e(s.comment) || '-'], [T('provider'), s => e(nm('staff', s.doctor))], ['التاريخ', s => fd(s.date), 1]] });
});
crud('complaints', 'شكوى', () => [F_CLIENT(), { k: 'unit', l: T('unit'), t: 'select', req: 1, o: oU }, { k: 'text', l: 'الشكوى', t: 'area', req: 1 }, { k: 'owner', l: 'المسؤول', t: 'select', o: () => DB.staff.filter(s => s.active).map(s => [s.id, s.name]) }, { k: 'status', l: 'الحالة', t: 'select', req: 1, o: oL(['مفتوحة', 'جاري الحل', 'اتحلت']) }, { k: 'fix', l: 'الحل', t: 'area' }], { new: () => ({ date: today() }), check: v => { if (v.status === 'اتحلت' && !v.fix) stop('اكتب الحل قبل ما تقفل الشكوى'); }, after: n => n.owner && add('tasks', { title: 'حل شكوى ' + nm('patients', n.patient), unit: n.unit, due: addD(today(), 1), prio: 'عالية', who: n.owner, done: false, ref: 'complaints' }) });
pg('complaints', 'crm', 'الشكاوى', () => head('الشكاوى', 'لو حددت مسؤول، بتتفتح له مهمة تلقائيا', btn('شكوى جديدة', 'ed_complaints', '', 'p')) + list('complaints', { rows: DB.complaints.filter(inU).sort((a, b) => b.date.localeCompare(a.date)), tabs: [['open', 'مفتوحة', x => x.status !== 'اتحلت'], ['all', 'الكل']], q: x => nm('patients', x.patient) + x.text, click: x => cRow('ed_complaints', x.id), cols: [['الشكوى', x => e(x.text)], [T('client'), x => cName(x.patient)], ['العيادة', x => uTag(x.unit)], ['المسؤول', x => e(nm('staff', x.owner)) || '-'], ['من', x => days(x.date, today()) + ' يوم', 1], ['الحالة', x => tag(x.status, x.status === 'اتحلت' ? 'ok' : x.status === 'مفتوحة' ? 'bad' : 'warn')]] }));

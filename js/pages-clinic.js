/* صفحات العيادات */
const cName = (id, sub = '') => { const p = get('patients', id); return p ? `${e(p.name)}${p.allergy ? ' ' + tag('حساسية ' + p.allergy, 'bad') : ''}<small>${sub || e(p.phone)}</small>` : '-'; };
const age = b => b ? Math.floor(days(b, today()) / 365.25) + ' سنة' : '';
const wa = (ph, m) => `<a class="b s" target="_blank" rel="noopener" href="https://wa.me/2${e(ph)}?text=${encodeURIComponent(m)}">واتساب</a>`;
const docsOf = u => () => DB.staff.filter(s => s.unit === u && s.type === 'doctor' && s.active).map(s => [s.id, s.name]);
const F_CLIENT = () => ({ k: 'patient', l: T('client'), t: 'client', req: 1 });

/* ---- الحجز ---- */
const newPatient = o => add('patients', { gender: '', birth: '', insurer: '', allergy: '', chronic: '', notes: '', source: o.campaign ? get('campaigns', o.campaign).channel : 'زيارة مباشرة', campaign: '', created: today(), ...o });
ACT.book = a => {
  const [doctor = '', date = '', time = '', patient = '', service = ''] = (a || '').split('|');
  bookForm(null, { doctor, date: date || today(), time, patient, service, note: '' });
};
function bookForm(r, val, lead) {
  form({
    title: r ? 'تعديل موعد' : 'حجز موعد', val, ok: r ? 'حفظ' : 'احجز',
    fields: [
      { ...F_CLIENT(), loose: !r, txt: lead?.name, h: r ? '' : 'اسم جديد؟ اكتبه هنا واكتب الموبايل تحت وهيتفتح له ملف' }, !r && { k: 'phone', l: 'موبايل (للجديد بس)', t: 'tel', def: lead?.phone },
      { k: 'service', l: 'الخدمة', t: 'select', req: 1, none: 'اختر', o: () => DB.services.filter(s => s.active && inU(s)).map(s => [s.id, `${s.name} (${s.dur} د)`]) },
      { k: 'doctor', l: T('provider'), t: 'select', req: 1, none: 'اختر', o: oDoc }, { k: 'date', l: 'التاريخ', t: 'date', req: 1 }, { k: 'time', l: 'الساعة', t: 'time', req: 1 }, { k: 'note', l: 'ملاحظات', w: 1 }],
    init() {
      const h = document.createElement('div'); h.className = 'f w sug'; h.id = 'slots'; $('.fg').append(h);
      const up = () => {
        const d = fv('doctor').value, s = get('services', fv('service').value);
        if (s && d && get('staff', d).unit !== s.unit) { h.innerHTML = '<span class="t-bad">الخدمة دي مش في نفس العيادة</span>'; return; }
        h.innerHTML = d && fv('date').value ? '<span class="mut" style="width:100%">أقرب أوقات فاضية</span>' + (freeSlots(d, fv('date').value, s?.dur || 30).map(x => `<button type="button" data-act="slot" data-a="${x}">${t12(x)}</button>`).join('') || '<span class="mut">اليوم مليان</span>') : '';
      };
      for (const k of ['doctor', 'service', 'date']) fv(k).addEventListener('change', up); up();
    },
    submit(v) {
      const s = get('services', v.service), d = get('staff', v.doctor);
      if (s.unit !== d.unit) stop(`${d.name} مش بيقدم ${s.name}`);
      if (v.date < today() && !r) stop('التاريخ ده فات');
      if (mins(v.time) < set('open') * 60 || mins(v.time) + s.dur > set('close') * 60) stop(`مواعيد العمل من ${t12(p2(set('open')) + ':00')} لـ ${t12(p2(set('close') % 24) + ':00')}`);
      const c = clash(v.doctor, v.date, v.time, s.dur, r?.id); if (c) stop(`${d.name} عنده ${nm('patients', c.patient)} الساعة ${t12(c.time)}. اختار وقت من الأوقات الفاضية`);
      if (!v.patient && (!v.patientTxt || !v.phone)) stop('اختار من القايمة، أو اكتب الاسم والموبايل لو جديد');
      commit((r ? 'تعديل موعد ' : 'حجز موعد ') + (v.patient ? nm('patients', v.patient) : v.patientTxt), () => {
        let pid = v.patient;
        if (!pid) pid = (DB.patients.find(p => p.phone === v.phone) || newPatient({ name: v.patientTxt, phone: v.phone, campaign: lead?.campaign || '' })).id;
        if (lead) Object.assign(get('leads', lead.id), { stage: 'حجز', patient: pid, next: '' });
        const o = { patient: pid, unit: s.unit, doctor: v.doctor, service: v.service, date: v.date, time: v.time, dur: s.dur, note: v.note };
        if (r) Object.assign(get('appts', r.id), o); else add('appts', { ...o, status: 'booked' });
      });
    },
  });
}
ACT.slot = t => { fv('time').value = t; };
ACT.appt = id => {
  const a = get('appts', id), p = get('patients', a.patient), s = get('services', a.service), k = activePkg(a.patient, a.service), B = [], d = debt(p.id);
  if (a.status === 'booked') B.push(btn('تأكيد الموعد', 'setst', id + '|confirmed'));
  if ((a.status === 'booked' || a.status === 'confirmed') && a.date <= today()) B.push(btn('وصل', 'setst', id + '|waiting', 'p'));
  if (a.status === 'waiting') B.push(btn('دخل الكشف', 'setst', id + '|inroom', 'p'));
  if (a.status === 'inroom' || a.status === 'waiting') B.push(btn('إنهاء وفاتورة', 'finish', id, a.status === 'inroom' ? 'p' : ''));
  if (['booked', 'confirmed', 'waiting'].includes(a.status)) B.push(btn('تعديل', 'edappt', id), btn('لم يحضر', 'setst', id + '|noshow'), btn('إلغاء الموعد', 'setst', id + '|cancelled', 'd'));
  if (!live(a)) B.push(btn('إعادة للحجز', 'reopen', id));
  if (a.invoice && can('invoice')) B.push(lnk('الفاتورة', 'invoice-' + a.invoice));
  if (can('patient')) B.push(lnk('الملف الكامل', 'patient-' + p.id));
  sheet(p.name, `<dl><dt>الحالة</dt><dd>${sTag(a.status)} ${uTag(a.unit)}</dd><dt>الموعد</dt><dd>${fdl(a.date)}، ${t12(a.time)} (${a.dur} دقيقة)</dd><dt>الخدمة</dt><dd>${e(s.name)}، ${money(s.price)}</dd><dt>${T('provider')}</dt><dd>${e(nm('staff', a.doctor))}</dd><dt>الموبايل</dt><dd>${e(p.phone)}</dd>${p.allergy ? `<dt>حساسية</dt><dd class="t-bad">${e(p.allergy)}</dd>` : ''}${p.chronic ? `<dt>مرض مزمن</dt><dd>${e(p.chronic)}</dd>` : ''}${k && a.status !== 'done' ? `<dt>باقة فعالة</dt><dd>باقي ${k.total - k.used} من ${k.total} جلسات</dd>` : ''}${d > 0 && can('invoices') ? `<dt>مديونية</dt><dd class="t-bad">${money(d)}</dd>` : ''}${a.note ? `<dt>ملاحظات</dt><dd>${e(a.note)}</dd>` : ''}</dl>`, B.join(''));
};
ACT.edappt = id => { const a = get('appts', id); bookForm(a, a); };
ACT.setst = x => {
  const [id, s] = x.split('|'); $('#dlg').close();
  commit(`${nm('patients', get('appts', id).patient)}: ${STAT[s][0]}`, () => { const a = get('appts', id); a.status = s; if (s === 'waiting') a.arrived = nowT(); if (s === 'inroom') a.entered = nowT(); });
};
ACT.reopen = id => { const a = get('appts', id); if (clash(a.doctor, a.date, a.time, a.dur, id)) stop('الوقت ده اتحجز لحد تاني. اعمل حجز جديد'); ACT.setst(id + '|booked'); };
ACT.finish = id => {
  const a = get('appts', id), s = get('services', a.service), k = activePkg(a.patient, a.service), p = get('patients', a.patient), ins = a.unit !== 'beauty' ? get('insurers', p.insurer) : null, own = n => ins ? n - Math.round(n * ins.cover / 100) : n;
  form({
    title: 'إنهاء كشف ' + p.name, ok: 'إنهاء وتسجيل', note: `الخامات هتتصرف من المخزن والفاتورة والعمولة هتتسجل تلقائيا.${ins ? ` ${e(ins.name)} هتتحمل ${ins.cover}%.` : ''}`,
    fields: [
      { k: 'complaint', l: 'الشكوى' }, { k: 'diagnosis', l: 'التشخيص', req: 1 }, { k: 'plan', l: 'اللي اتعمل والخطة', t: 'area', def: s.name },
      k && { k: 'usePkg', l: `اخصم جلسة من الباقة (باقي ${k.total - k.used})`, t: 'check', def: true, w: 1 },
      { k: 'extra', l: 'خدمة إضافية', t: 'select', o: () => DB.services.filter(x => x.unit === a.unit && x.id !== s.id && x.active).map(x => [x.id, `${x.name}: ${money(x.price)}`]) },
      { k: 'discount', l: 'خصم (مبلغ)', t: 'number', def: 0 }, { k: 'paid', l: 'المدفوع الآن', t: 'number', def: k ? 0 : own(s.price), h: `سعر ${s.name}: ${money(s.price)}` }, { k: 'account', l: 'طريقة الدفع', t: 'select', req: 1, o: o_('accounts') },
      { k: 'meds', l: 'روشتة (كل دوا في سطر)', t: 'area' }, { k: 'next', l: 'ميعاد المتابعة', t: 'date' }],
    init() { const re = () => { const x = get('services', fv('extra').value); fv('paid').value = own(Math.max(0, (fv('usePkg')?.checked ? 0 : s.price) + (x?.price || 0) - (+fv('discount').value || 0))); }; for (const f of ['extra', 'discount', 'usePkg']) fv(f)?.addEventListener('input', re); },
    submit(v) { let i; allergyStop(p, v.meds); commit('إنهاء كشف ' + p.name, () => { i = finish(get('appts', id), v, today()); }); if (i && can('invoice')) go('invoice-' + i.id); },
  });
};
const allergyStop = (p, meds) => { if (p.allergy && norm(meds).includes(norm(p.allergy))) stop(`انتبه: عنده حساسية من ${p.allergy}. راجع الروشتة`); };

/* ---- جدول المواعيد ---- */
pg('calendar', 'clinic', 'جدول المواعيد', () => {
  const s = st('calendar'); s.d ||= today();
  const ds = DB.staff.filter(x => x.type === 'doctor' && x.active && inU(x)), o = set('open'), c = set('close'), day = DB.appts.filter(a => a.date === s.d && inU(a));
  return head(fdl(s.d), `${day.filter(live).length} موعد. دوس على أي وقت فاضي للحجز`, btn('السابق', 'cald', '-1') + btn('النهارده', 'cald', '0') + btn('التالي', 'cald', '1') + `<input class="in" type="date" id="cal-d" style="width:auto" value="${s.d}" aria-label="اختر التاريخ">` + btn('حجز جديد', 'book', '|' + s.d, 'p')) +
  (ds.length ? `<div class="scroll" style="max-height:74vh;overflow:auto"><div class="cal" style="grid-template-columns:58px repeat(${ds.length},minmax(140px,1fr));--w:${58 + ds.length * 140}px"><div class="h"></div>${ds.map(d => `<div class="h u${unit(d.unit).c}">${e(d.name)}<small>${e(unit(d.unit).short)}</small></div>`).join('')}
  <div>${Array.from({ length: c - o }, (_, i) => `<div class="tm">${t12(p2(o + i) + ':00').replace(':00', '')}</div>`).join('')}</div>
  ${ds.map(d => `<div class="dc u${unit(d.unit).c}">${Array.from({ length: (c - o) * 2 }, (_, i) => { const t = tm(o * 60 + i * 30); return `<button class="sl" data-act="book" data-a="${d.id}|${s.d}|${t}" aria-label="حجز ${e(d.name)} ${t12(t)}"></button>`; }).join('')}${day.filter(a => a.doctor === d.id && a.status !== 'cancelled').map(a => `<button class="ap ${a.status === 'done' ? 'done' : a.status === 'noshow' ? 'off' : ''}" style="top:${(mins(a.time) - o * 60) / 30 * 28}px;height:${a.dur / 30 * 28 - 2}px" data-act="appt" data-a="${a.id}"><b>${e(nm('patients', a.patient))}</b>${a.dur > 30 ? e(nm('services', a.service)) + '<br>' + STAT[a.status][0] : ''}</button>`).join('')}</div>`).join('')}</div></div>` : `<div class="empty">ضيف ${T('provider')} من صفحة الموظفين عشان الجدول يظهر.</div>`);
});
ACT.cald = n => { const s = st('calendar'); s.d = +n ? addD(s.d, +n) : today(); render(); };

pg('appts', 'clinic', 'كل الحجوزات', () => {
  const t = today(), t1 = addD(t, 1), back = ['past', 'miss'].includes(st('appts').tab) ? -1 : 1;
  return head('كل الحجوزات', '', btn('حجز جديد', 'book', '', 'p')) + list('appts', {
    rows: DB.appts.filter(inU).sort((a, b) => back * (a.date + a.time).localeCompare(b.date + b.time)),
    tabs: [['today', 'النهارده', a => a.date === t], ['tom', 'بكره', a => a.date === t1], ['next', 'الجاي', a => a.date > t], ['past', 'السابق', a => a.date < t], ['miss', 'لم يحضر', a => a.status === 'noshow']],
    q: a => nm('patients', a.patient) + ' ' + get('patients', a.patient)?.phone + ' ' + nm('staff', a.doctor) + ' ' + nm('services', a.service), ph: 'اسم، موبايل، طبيب، خدمة', click: a => cRow('appt', a.id), empty: 'مفيش مواعيد في الفترة دي. احجز أول موعد.',
    cols: [[T('client'), a => cName(a.patient)], ['الموعد', a => `${fd(a.date)}، ${t12(a.time)}`, 1], ['الخدمة', a => e(nm('services', a.service))], [T('provider'), a => e(nm('staff', a.doctor))], ['العيادة', a => uTag(a.unit)], ['الحالة', a => sTag(a.status)]] });
});
pg('queue', 'clinic', 'صالة الانتظار', () => {
  const d = DB.appts.filter(a => a.date === today() && inU(a)).sort((a, b) => a.time.localeCompare(b.time)), c = [['لسه ماوصلش', ['booked', 'confirmed']], ['في الانتظار', ['waiting']], ['داخل الكشف', ['inroom']], ['خلص', ['done']]], w = d.filter(a => a.arrived && a.entered), avg = w.length ? sum(w, a => mins(a.entered) - mins(a.arrived)) / w.length : 0;
  return head('صالة الانتظار', avg > 0 ? `متوسط الانتظار النهارده ${Math.round(avg)} دقيقة` : 'حرك كل حالة من الوصول للكشف للفاتورة', btn('حجز فوري', 'book', '', 'p')) + `<div class="kan">${c.map(([t, ss], i) => { const r = d.filter(a => ss.includes(a.status)); return `<section><h3>${t}<span>${r.length}</span></h3>${r.slice(0, 12).map(a => `<article><b>${e(nm('patients', a.patient))}</b><p>${t12(a.time)}، ${e(nm('staff', a.doctor))}</p><p>${e(nm('services', a.service))}</p>${uTag(a.unit)}<div class="btns">${i === 0 ? btn('وصل', 'setst', a.id + '|waiting', 's p') : i === 1 ? btn('دخل', 'setst', a.id + '|inroom', 's p') : i === 2 ? btn('إنهاء وفاتورة', 'finish', a.id, 's p') : ''}${btn('التفاصيل', 'appt', a.id, 's')}</div></article>`).join('') || '<p class="mut" style="padding:6px">فاضي</p>'}${r.length > 12 ? `<p class="mut">و ${r.length - 12} كمان</p>` : ''}</section>`; }).join('')}</div>`;
});

/* ---- المرضى ---- */
crud('patients', 'ملف', () => [{ k: 'name', l: 'الاسم', req: 1 }, { k: 'phone', l: 'الموبايل', t: 'tel', req: 1 }, { k: 'gender', l: 'النوع', t: 'select', o: oL(['ذكر', 'أنثى']) }, { k: 'birth', l: 'تاريخ الميلاد', t: 'date' }, { k: 'campaign', l: 'جه من حملة', t: 'select', o: () => DB.campaigns.map(c => [c.id, c.name]) }, { k: 'insurer', l: 'شركة التأمين', t: 'select', o: () => DB.insurers.filter(i => i.active).map(i => [i.id, i.name]) }, { k: 'allergy', l: 'حساسية' }, { k: 'chronic', l: 'أمراض مزمنة' }, { k: 'notes', l: 'ملاحظات', t: 'area' }],
  { new: v => ({ source: v.campaign ? get('campaigns', v.campaign).channel : 'زيارة مباشرة', created: today() }), check: (v, r) => { const x = DB.patients.find(p => p.phone === v.phone && p.id !== r?.id); if (x) stop('الموبايل ده مسجل باسم ' + x.name); }, used: p => DB.appts.some(a => a.patient === p.id) || DB.invoices.some(i => i.patient === p.id) ? 'الملف عليه مواعيد أو فواتير فمينفعش يتحذف' : '' });
pg('patients', 'clinic', () => T('clients'), () => {
  const lv = lastVisit(), ps = unitPatients(), m = addD(today(), -30), db = group(DB.invoices, i => i.patient), D = p => sum(db[p.id] || [], iDue), fin = can('invoices');
  return head(T('clients'), '', btn('ملف جديد', 'ed_patients', '', 'p')) + list('patients', {
    rows: DB.patients.filter(p => !ps || ps.has(p.id)).sort((a, b) => b.created.localeCompare(a.created)),
    tabs: [['all', 'الكل'], ['new', 'جديد آخر 30 يوم', p => p.created >= m], ...(fin ? [['debt', 'عليهم مديونية', p => D(p) > 0]] : []), ['lost', 'مجوش من 45 يوم', p => lv[p.id] && days(lv[p.id], today()) > 45]],
    q: p => p.name + ' ' + p.phone + ' ' + p.id, ph: 'الاسم أو الموبايل أو الكود', click: p => `data-go="patient-${p.id}"`,
    cols: [['الاسم', p => cName(p.id, e(p.id))], ['الموبايل', p => e(p.phone), 1], ['المصدر', p => e(p.source)], ['آخر زيارة', p => fd(lv[p.id]) || '-', 1], ...(fin ? [['المديونية', p => D(p) > 0 ? `<b class="t-bad">${money(D(p))}</b>` : '-', 1]] : []), ['التأمين', p => e(nm('insurers', p.insurer)) || '-']] });
});
const unitPatients = () => UF ? new Set([...DB.appts, ...DB.packages, ...DB.invoices].filter(a => a.unit === UF).map(a => a.patient)) : null;
pg('patient', 'clinic', 'الملف الكامل', id => {
  const p = get('patients', id); if (!p) return head('الملف مش موجود', '', lnk('كل ' + T('clients'), 'patients', 'p'));
  const f = k => DB[k].filter(x => x.patient === id).sort((a, b) => (b.date || '').localeCompare(a.date || '')), fin = can('invoices'), inv = f('invoices'), up = DB.appts.filter(a => a.patient === id && a.date >= today() && live(a) && a.status !== 'done').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), tab = st('patient').tab || 'log', ns = DB.appts.filter(a => a.patient === id && a.status === 'noshow').length, pk = f('packages');
  const L = [...f('visits').map(v => [v.date, 'كشف', `${e(nm('services', v.service))}، ${e(nm('staff', v.doctor))}<small>${e(v.diagnosis)}</small>`, v.unit]), ...(fin ? inv.map(i => [i.date, 'فاتورة', `<a href="#invoice-${i.id}">${i.id}</a> بقيمة ${money(iNet(i))} ${iStat(i)}`, i.unit]) : []), ...f('rx').map(r => [r.date, 'روشتة', e(r.meds).replace(/\n/g, '<br>'), r.unit]), ...f('followups').map(r => [r.date, 'متابعة', `${e(r.kind)}: ${e(r.result)}`, r.unit]), ...f('complaints').map(r => [r.date, 'شكوى', e(r.text), r.unit]), ...f('surveys').map(r => [r.date, 'تقييم', `${r.score} من 5 ${e(r.comment)}`, r.unit])].sort((a, b) => b[0].localeCompare(a[0]));
  const body = tab === 'pk' ? (pk.length ? simple(['الباقة', 'الاستخدام', 'تنتهي'], pk.map(k => [e(nm('services', k.service)), `${k.used} من ${k.total}${prog(k.used, k.total)}`, fd(k.expires)])) : '<div class="empty">مفيش باقات.</div>')
    : tab === 'up' ? (up.length ? simple(['الموعد', 'الخدمة', T('provider'), ''], up.map(a => [`${fdl(a.date)}، ${t12(a.time)}`, e(nm('services', a.service)), e(nm('staff', a.doctor)), btn('فتح', 'appt', a.id, 's')])) : '<div class="empty">مفيش مواعيد جاية.</div>')
    : L.length ? simple(['التاريخ', 'النوع', 'التفاصيل', 'العيادة'], L.slice(0, 40).map(x => [fd(x[0]), x[1], x[2], uTag(x[3])])) : '<div class="empty">الملف جديد ولسه مفيش زيارات.</div>';
  return head(p.name, [p.id, p.gender, age(p.birth), e(p.phone)].filter(Boolean).join('، '), btn('احجز موعد', 'book', `|||${id}`, 'p') + btn('تعديل', 'ed_patients', id) + (can('packages') ? btn('بيع باقة', 'sellpkg', id) : '') + (can('followups') ? btn('تواصل', 'follow', id) : '')) +
  (p.allergy || p.chronic ? `<p class="pane t-bad" style="margin-bottom:16px"><b>انتبه:</b> ${[p.allergy && 'حساسية من ' + e(p.allergy), p.chronic && 'مرض مزمن: ' + e(p.chronic)].filter(Boolean).join('، ')}</p>` : '') +
  kpis([['الزيارات', f('visits').length, ns ? 'لم يحضر ' + ns + ' مرة' : 'ملتزم بمواعيده'], ...(fin ? [['إجمالي التعامل', money(sum(inv, iNet))], ['المديونية', `<span class="${debt(id) > 0 ? 't-bad' : ''}">${money(debt(id))}</span>`]] : []), ['نقاط الولاء', nf(points(id))], ['المصدر', e(p.source), e(nm('campaigns', p.campaign))]]) +
  (p.notes ? `<p style="margin-bottom:12px">${e(p.notes)}</p>` : '') + `<div class="bar"><div class="tabs">${[['log', 'كل التاريخ'], ['up', `المواعيد الجاية (${up.length})`], ['pk', `الباقات (${pk.length})`]].map(([k, l]) => `<button data-act="tab" data-a="patient|${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div><span class="grow"></span>${can('dental') ? btn('مخطط الأسنان', 'opent', id, 's') : ''}</div>` + body;
}, { hide: 1, par: 'patients' });
ACT.opent = id => { st('dental').pid = id; go('dental'); };

pg('visits', 'clinic', 'السجل الطبي', () => head('السجل الطبي', 'كل كشف بيتسجل هنا لوحده لما الموعد يخلص') + list('visits', { rows: DB.visits.filter(inU).sort((a, b) => b.date.localeCompare(a.date)), q: v => nm('patients', v.patient) + ' ' + v.diagnosis + ' ' + nm('staff', v.doctor), ph: 'اسم أو تشخيص', click: v => cRow('visit', v.id), cols: [[T('client'), v => cName(v.patient)], ['التاريخ', v => fd(v.date), 1], ['التشخيص', v => e(v.diagnosis)], ['الإجراء', v => e(nm('services', v.service))], [T('provider'), v => e(nm('staff', v.doctor))], ['العيادة', v => uTag(v.unit)]] }));
ACT.visit = id => { const v = get('visits', id); form({ title: 'كشف ' + nm('patients', v.patient), val: v, note: `${fdl(v.date)}، ${e(nm('staff', v.doctor))}`, fields: [{ k: 'complaint', l: 'الشكوى', w: 1 }, { k: 'diagnosis', l: 'التشخيص', w: 1, req: 1 }, { k: 'plan', l: 'اللي اتعمل والخطة', t: 'area' }], submit: x => commit('تعديل سجل طبي', () => Object.assign(get('visits', id), x)) }); };

/* ---- مخطط الأسنان ---- */
const TS = { 'سليم': 'light-dark(#fff,#6d756f)', 'تسوس': '#c4401a', 'حشو': '#1475a8', 'علاج عصب': '#8a4fbf', 'تاج': '#d9a400', 'مخلوع': 'none', 'زرعة': '#2d8f5b' };
pg('dental', 'clinic', 'مخطط الأسنان', () => {
  const s = st('dental'); s.pid ||= DB.teeth[0]?.patient; const p = get('patients', s.pid);
  if (!p) return head('مخطط الأسنان', '', btn('اختار ' + T('client'), 'pickt', '', 'p')) + '<div class="empty">اختار ملف عشان يظهر المخطط بتاعه.</div>';
  const h = DB.teeth.filter(t => t.patient === p.id).sort((a, b) => a.date.localeCompare(b.date)), cur = {}; for (const x of h) cur[x.tooth] = x.status;
  const tooth = (n, dn) => { const c = cur[n] || 'سليم', out = c === 'مخلوع' ? 'stroke-dasharray="3 3"' : ''; return `<button class="${dn ? 'dn' : ''}" data-act="tooth" data-a="${p.id}|${n}" aria-label="سن ${n}: ${c}">${dn ? '' : n}<svg viewBox="0 0 40 60"><path d="${n % 10 > 5 ? 'M8 34 6 5q3-5 7 3l5 20h4l5-20q4-8 7-3l-2 29' : 'M11 34 17 6q3-6 6 0l6 28'}" fill="${c === 'مخلوع' ? 'none' : 'light-dark(#efe9dc,#4a4a40)'}" stroke="var(--mut)" ${out}/><path d="M6 36q14-6 28 0 3 12-3 20-11 5-22 0-6-8-3-20z" fill="${TS[c]}" stroke="var(--mut)" ${out}/></svg>${dn ? n : ''}</button>`; };
  const row = (a, b, dn) => [...Array(8)].map((_, i) => tooth(a * 10 + 8 - i, dn)).join('') + [...Array(8)].map((_, i) => tooth(b * 10 + i + 1, dn)).join('');
  return head('مخطط الأسنان', `${e(p.name)}. دوس على أي سن وسجل حالته`, btn('اختار ' + T('client'), 'pickt') + lnk('الملف الكامل', 'patient-' + p.id)) +
  `<div class="key">${Object.entries(TS).map(([k, c]) => `<span style="--k:${c === 'none' ? 'repeating-linear-gradient(45deg,var(--mut) 0 2px,transparent 2px 4px)' : k === 'سليم' ? 'var(--line)' : c}">${k}</span>`).join('')}</div><div class="scroll pane sec"><div class="teeth" dir="ltr">${row(1, 2)}${row(4, 3, 1)}</div></div>` +
  `<div class="sec"><h2>تاريخ العلاج</h2>${h.length ? simple(['السن', 'الحالة', 'التاريخ', T('provider'), 'ملاحظة'], h.slice().reverse().map(x => [x.tooth, e(x.status), fd(x.date), e(nm('staff', x.doctor)), e(x.note) || '-'])) : '<div class="empty">كل الأسنان مسجلة سليمة.</div>'}</div>`;
});
ACT.pickt = () => form({ title: 'اختار ' + T('client'), ok: 'فتح', fields: [F_CLIENT()], submit: v => { st('dental').pid = v.patient; render(); } });
ACT.tooth = a => { const [p, n] = a.split('|'); form({ title: 'سن رقم ' + n, fields: [{ k: 'status', l: 'الحالة', t: 'select', req: 1, o: oL(Object.keys(TS)) }, { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: docsOf('dental') }, { k: 'note', l: 'ملاحظة', w: 1 }], submit: v => commit(`تسجيل سن ${n}: ${v.status}`, () => add('teeth', { patient: p, tooth: +n, date: today(), ...v })) }); };

/* ---- التجميل ---- */
crud('skin', 'جلسة جهاز', () => [F_CLIENT(), { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: docsOf('beauty') }, { k: 'date', l: 'التاريخ', t: 'date', req: 1, def: today }, { k: 'area', l: 'المنطقة', req: 1 }, { k: 'asset', l: 'الجهاز', t: 'select', req: 1, o: () => DB.assets.filter(a => a.unit === 'beauty').map(a => [a.id, a.name]) }, { k: 'skin', l: 'نوع البشرة', t: 'select', req: 1, o: oL(['I', 'II', 'III', 'IV', 'V', 'VI']) }, { k: 'energy', l: 'الطاقة (جول)', t: 'number' }, { k: 'shots', l: 'عدد النبضات', t: 'number', req: 1 }, { k: 'note', l: 'رد فعل الجلد وملاحظات', t: 'area' }]);
pg('beauty', 'clinic', 'جلسات التجميل', () => head('جلسات التجميل', 'إعدادات كل جلسة محفوظة، والنبضات بتتجمع على عداد الجهاز', btn('تسجيل جلسة', 'ed_skin', '', 'p')) + kpis([['جلسات آخر 30 يوم', DB.skin.filter(s => s.date > addD(today(), -30)).length], ...DB.assets.filter(a => a.unit === 'beauty').map(a => [e(a.name), nf(sum(DB.skin.filter(s => s.asset === a.id && s.date >= a.last), s => s.shots)), 'نبضة منذ آخر صيانة'])]) + list('skin', { rows: DB.skin.slice().sort((a, b) => b.date.localeCompare(a.date)), q: s => nm('patients', s.patient) + ' ' + s.area, click: s => cRow('ed_skin', s.id), cols: [[T('client'), s => cName(s.patient)], ['التاريخ', s => fd(s.date), 1], ['المنطقة', s => e(s.area)], ['نوع البشرة', s => e(s.skin)], ['الطاقة', s => s.energy + ' جول', 1], ['النبضات', s => nf(s.shots), 1]] }));

/* ---- العلاج الطبيعي ---- */
crud('plans', 'خطة علاج', () => [F_CLIENT(), { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: docsOf('physio') }, { k: 'total', l: 'عدد الجلسات', t: 'number', req: 1, min: 1, def: 12 }, { k: 'dx', l: 'التشخيص', req: 1, w: 1 }, { k: 'goal', l: 'الهدف', w: 1 }, { k: 'exercises', l: 'تمارين البيت', t: 'area' }], { new: () => ({ unit: 'physio', start: today(), scores: [] }) });
const painLine = s => { const X = i => 290 - i * 280 / Math.max(1, s.length - 1), Y = v => 66 - v * 5.8; return `<svg viewBox="0 0 300 74" style="width:100%" role="img" aria-label="منحنى الألم"><line x1="6" x2="294" y1="66" y2="66" stroke="var(--line)"/><polyline fill="none" stroke="var(--u3)" stroke-width="2.5" points="${s.map((x, i) => X(i) + ',' + Y(x.pain)).join(' ')}"/>${s.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.pain)}" r="4" fill="var(--u3)"><title>${fd(x.date)}: ألم ${x.pain}</title></circle>`).join('')}</svg>`; };
pg('physio', 'clinic', 'خطط العلاج الطبيعي', () => head('خطط العلاج الطبيعي', 'كل قياس بيبين الألم بينزل ولا لأ', btn('خطة جديدة', 'ed_plans', '', 'p')) + `<div class="cols">${DB.plans.map(p => { const s = p.scores, a = s[0], z = s.at(-1); return `<div class="pane"><h2>${e(nm('patients', p.patient))}</h2><p class="mut">${e(p.dx)}، ${e(nm('staff', p.doctor))}</p>${z ? `<p style="margin:8px 0 2px">الألم من ${a.pain} لـ <b class="${z.pain < a.pain ? 't-ok' : 't-bad'}">${z.pain}</b>، ومدى الحركة ${z.rom}%</p>${painLine(s)}` : '<p class="mut">لسه مفيش قياسات</p>'}<p class="mut">${s.length} من ${p.total} جلسات</p>${prog(s.length, p.total, 'u3')}<div class="btns" style="margin-top:12px">${btn('سجل قياس', 'score', p.id, 's p')}${btn('تعديل الخطة', 'ed_plans', p.id, 's')}</div></div>`; }).join('') || '<div class="empty">مفيش خطط لسه.</div>'}</div>`);
ACT.score = id => form({ title: 'قياس جديد', fields: [{ k: 'pain', l: 'درجة الألم من 0 لـ 10', t: 'number', req: 1 }, { k: 'rom', l: 'مدى الحركة %', t: 'number', req: 1 }], submit(v) { if (v.pain > 10 || v.rom > 100) stop('الألم لحد 10 ومدى الحركة لحد 100'); commit('تسجيل قياس علاج طبيعي', () => get('plans', id).scores.push({ date: today(), ...v })); } });

/* ---- الروشتات والمعامل ---- */
crud('rx', 'روشتة', () => [F_CLIENT(), { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: oDoc }, { k: 'meds', l: 'الأدوية (كل دوا في سطر: الاسم والجرعة)', t: 'area', req: 1 }], { new: v => ({ date: today(), unit: get('staff', v.doctor).unit }), check: v => allergyStop(get('patients', v.patient), v.meds) });
pg('rx', 'clinic', 'الروشتات', () => head('الروشتات', 'لو اتكتب اسم مادة مسجلة عنده كحساسية، الحفظ بيقف. الفحص بالاسم بس، والمراجعة مسؤولية الطبيب', btn('روشتة جديدة', 'ed_rx', '', 'p')) + list('rx', { rows: DB.rx.filter(inU).sort((a, b) => b.date.localeCompare(a.date)), q: r => nm('patients', r.patient) + ' ' + r.meds, click: r => cRow('ed_rx', r.id), cols: [[T('client'), r => cName(r.patient)], ['التاريخ', r => fd(r.date), 1], ['الأدوية', r => e(r.meds).replace(/\n/g, '<br>')], [T('provider'), r => e(nm('staff', r.doctor))]] }));
crud('labs', 'طلب معمل', () => [F_CLIENT(), { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: oDoc }, { k: 'type', l: 'المطلوب', req: 1 }, { k: 'lab', l: 'اسم المعمل', req: 1 }, { k: 'due', l: 'ميعاد الاستلام', t: 'date', req: 1 }, { k: 'cost', l: 'التكلفة', t: 'number', req: 1 }], { new: v => ({ sent: today(), status: 'عند المعمل', unit: get('staff', v.doctor).unit, exp: '' }) });
pg('labs', 'clinic', 'المعامل والأشعة', () => head('طلبات المعامل والأشعة', 'لما تستلم الطلب، تكلفته بتنزل مصروف على العيادة', btn('طلب جديد', 'ed_labs', '', 'p')) + list('labs', { rows: DB.labs.filter(inU).sort((a, b) => a.due.localeCompare(b.due)), tabs: [['open', 'مفتوحة', x => x.status !== 'استلم'], ['all', 'الكل']], q: x => nm('patients', x.patient) + x.type + x.lab, cols: [['الطلب', x => e(x.type) + `<small>${e(x.lab)}</small>`], [T('client'), x => e(nm('patients', x.patient))], ['الاستلام', x => fd(x.due), 1], ['التكلفة', x => money(x.cost), 1], ['الحالة', x => x.status === 'استلم' ? tag('استلم', 'ok') : x.due < today() ? tag('متأخر', 'bad') : tag('عند المعمل', 'warn')]], acts: x => x.status === 'استلم' ? '' : btn('استلمنا', 'labin', x.id, 's p') + btn('تعديل', 'ed_labs', x.id, 's') }));
ACT.labin = id => { const x = get('labs', id); form({ title: 'استلام ' + x.type, fields: [{ k: 'cost', l: 'التكلفة النهائية', t: 'number', req: 1, def: x.cost }, { k: 'account', l: 'اتدفع من', t: 'select', req: 1, o: o_('accounts') }], submit: v => commit('استلام طلب معمل: ' + x.type, () => { const y = get('labs', id), n = add('expenses', { date: today(), cat: 'معامل خارجية', unit: y.unit, amount: v.cost, account: v.account, note: y.type + ' ' + nm('patients', y.patient), campaign: '' }); Object.assign(y, { status: 'استلم', cost: v.cost, exp: n.id }); }) }); };

/* ---- الباقات ---- */
ACT.sellpkg = pid => form({
  title: 'بيع باقة جلسات', ok: 'بيع وإصدار فاتورة', val: { patient: pid },
  fields: [F_CLIENT(), { k: 'service', l: 'الخدمة', t: 'select', req: 1, o: () => DB.services.filter(s => s.active && inU(s)).map(s => [s.id, `${s.name}: ${money(s.price)}`]) }, { k: 'doctor', l: T('provider'), t: 'select', req: 1, o: oDoc }, { k: 'total', l: 'عدد الجلسات', t: 'number', req: 1, min: 1, def: 6 }, { k: 'price', l: 'سعر الباقة كلها', t: 'number', req: 1 }, { k: 'months', l: 'صالحة كام شهر', t: 'number', req: 1, min: 1, def: 6 }, { k: 'paid', l: 'المدفوع الآن', t: 'number' }, { k: 'account', l: 'طريقة الدفع', t: 'select', req: 1, o: o_('accounts') }],
  init() { const re = () => { fv('price').value = Math.round((get('services', fv('service').value)?.price || 0) * fv('total').value * .8); }; fv('service').addEventListener('change', re); fv('total').addEventListener('input', re); re(); },
  submit(v) {
    const s = get('services', v.service); if (get('staff', v.doctor).unit !== s.unit) stop(`${nm('staff', v.doctor)} مش بيقدم ${s.name}`); let i;
    commit('بيع باقة ' + s.name, () => { i = mkInvoice({ patient: v.patient, unit: s.unit, doctor: v.doctor, lines: [{ id: s.id, name: `باقة ${v.total} جلسات ${s.name}`, qty: 1, price: v.price }] }); if (v.paid) pay(i, v.paid, v.account); add('packages', { patient: v.patient, service: s.id, unit: s.unit, total: v.total, used: 0, price: v.price, date: today(), expires: addM(today(), v.months), invoice: i.id }); });
    if (can('invoice')) go('invoice-' + i.id);
  } });
pg('packages', 'clinic', 'باقات الجلسات', () => {
  const t = today(), k = DB.packages.filter(inU), on = k.filter(x => x.used < x.total && x.expires >= t);
  return head('باقات الجلسات', 'الجلسة بتتخصم لوحدها لما الموعد يخلص', btn('بيع باقة', 'sellpkg', '', 'p')) + kpis([['باقات فعالة', on.length], ['جلسات لسه مستحقة', sum(on, x => x.total - x.used), 'التزام عليك تقدمه'], ['قيمتها', money(sum(on, x => (x.total - x.used) * x.price / x.total))]]) + list('packages', { rows: k.sort((a, b) => a.expires.localeCompare(b.expires)), tabs: [['on', 'فعالة', x => x.used < x.total && x.expires >= t], ['soon', 'تنتهي قريب', x => x.used < x.total && x.expires >= t && days(t, x.expires) <= 30], ['all', 'الكل']], q: x => nm('patients', x.patient), click: x => `data-go="patient-${x.patient}"`, cols: [[T('client'), x => cName(x.patient)], ['الباقة', x => e(nm('services', x.service))], ['الجلسات', x => `${x.used} من ${x.total}${prog(x.used, x.total)}`], ['السعر', x => money(x.price), 1], ['تنتهي', x => fd(x.expires), 1]] });
});

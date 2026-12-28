/* =====================================================================
   المساعد: بيفهم أسئلة الموظفين، ويرد من بيانات السيستم الفعلية، وينفذ أوامر بعد تأكيد.
   النسخة دي بتشتغل بقواعد ومطابقة كلمات على الجهاز نفسه من غير إنترنت.
   لربطه بنموذج ذكاء اصطناعي حقيقي: عدل الدالة askAI تحت، ونادي سيرفر خاص بيك
   (مفتاح الـ API لازم يفضل على السيرفر، مش هنا).
   ===================================================================== */
const askAI = null; // مثال: async (q) => (await fetch('/api/assistant', { method: 'POST', body: JSON.stringify({ q }) })).text()

/* قاعدة المعرفة الأولية: السؤال بصيغ مختلفة / الإجابة / الصفحة */
const FAQ0 = [
  ['إزاي أعدل سعر خدمة / تغيير سعر الكشف / تعديل الأسعار', 'افتح الخدمات والأسعار\nدوس على الخدمة\nغير السعر واحفظ\nالسعر الجديد بيمشي على الفواتير الجاية بس', 'services'],
  ['إزاي أحجز موعد / أعمل حجز جديد', 'افتح جدول المواعيد ودوس على الوقت الفاضي قدام الطبيب\nاكتب الاسم أو الموبايل، ولو جديد اكتب موبايله\nاختار الخدمة واحجز', 'calendar'],
  ['إزاي أأجل أو أغير موعد / تعديل ميعاد / نقل موعد', 'دوس على الموعد من الجدول\nاختار تعديل\nغير التاريخ أو الساعة واحفظ', 'calendar'],
  ['إزاي ألغي موعد', 'دوس على الموعد\nاختار إلغاء الموعد\nلو غلطت دوس تراجع في الرسالة اللي بتظهر تحت', 'appts'],
  ['إزاي أعمل فاتورة / إصدار فاتورة', 'الأفضل تدوس "إنهاء وفاتورة" على الموعد والفاتورة بتطلع لوحدها\nلو من غير موعد: افتح الفواتير ودوس فاتورة جديدة', 'invoices'],
  ['إزاي أعمل خصم على الفاتورة / خصم', 'الخصم بيتكتب وإنت بتنهي الكشف أو بتعمل الفاتورة\nلو أعلى من الحد المسموح لازم مدير هو اللي يعمله', 'invoices'],
  ['إزاي أرجع فلوس / رد مبلغ / استرجاع', 'افتح الفاتورة\nدوس رد مبلغ واكتب المبلغ والحساب\nالمبلغ بيخرج من الخزنة ويتخصم من الإيراد', 'invoices'],
  ['إزاي أقسط فاتورة / تقسيط', 'افتح الفاتورة اللي عليها باقي\nدوس تقسيط الباقي\nاختار عدد الأقساط وأول ميعاد', 'installments'],
  ['إزاي أضيف موظف أو طبيب / موظف جديد', 'افتح الموظفون ودوس موظف جديد\nلو طبيب اختار النوع طبيب وحدد عيادته ونسبة العمولة\nهيظهر في جدول المواعيد فورا', 'staff'],
  ['إزاي أضيف مستخدم أو أغير الصلاحيات / صلاحيات موظف', 'افتح المستخدمون والصلاحيات\nأضف المستخدم أو عدله وحدد دوره وعيادته', 'users'],
  ['إزاي أصرف الرواتب / صرف المرتبات', 'راجع الحضور والسلف الأول\nافتح الرواتب واختار الشهر\nراجع الأرقام ودوس اعتماد وصرف', 'payroll'],
  ['العمولة بتتحسب إزاي / حساب عمولة الطبيب', 'نسبة كل طبيب مضروبة في صافي فواتيره في الشهر بعد الخصم\nالنسبة نفسها بتتعدل من ملف الموظف', 'commissions'],
  ['إزاي أعمل جرد / تعديل رصيد المخزون / تسوية مخزون', 'افتح أصناف المخزون ودوس حركة يدوية\nاختار جرد واكتب العدد الموجود فعلا\nالسيستم بيسجل الفرق لوحده', 'items'],
  ['إزاي أطلب بضاعة من المورد / أمر شراء جديد', 'افتح أوامر الشراء\nدوس اقتراح تلقائي للناقص، أو أمر جديد\nلما البضاعة توصل دوس استلام', 'purchases'],
  ['إزاي أبيع باقة جلسات / باقة ليزر', 'افتح باقات الجلسات ودوس بيع باقة\nالفاتورة بتطلع لوحدها\nومع كل موعد السيستم بيخصم جلسة', 'packages'],
  ['إزاي أسجل مصروف / إضافة مصروف', 'افتح المصروفات ودوس مصروف جديد\nاختار البند والحساب اللي اتدفع منه', 'expenses'],
  ['إزاي أغير اسم السيستم أو اللون / تخصيص السيستم / تغيير اللوجو', 'افتح الإعدادات والتخصيص\nغير الاسم واللون والمسميات والصفحات الظاهرة\nدوس حفظ', 'setup'],
  ['إزاي آخد نسخة احتياطية / باك أب', 'افتح الإعدادات والتخصيص\nانزل لقسم البيانات\nدوس على النسخة الاحتياطية واحفظ الملف في مكان آمن', 'setup'],
  ['إزاي أضيف سؤال للمساعد / تعليم البوت', 'افتح قاعدة معرفة المساعد\nدوس سؤال جديد واكتب السؤال والإجابة\nالمساعد هيرد بيها فورا', 'faq'],
  ['إزاي أعرف مين عدل حاجة / مين مسح / سجل التعديلات', 'افتح سجل العمليات\nهتلاقي كل عملية ومين عملها وإمتى', 'audit'],
  ['إزاي أحصل من شركة التأمين / مطالبات التأمين', 'المطالبة بتتعمل لوحدها مع فاتورة أي حد مؤمن عليه\nابعتها للشركة ودوس اتبعتت\nلما الفلوس توصل دوس اتحصلت', 'insurance'],
  ['إزاي أسجل حضور الموظفين / بصمة', 'افتح الحضور والانصراف\nدوس حضور أو انصراف قدام الاسم\nالتأخير بيتحسب لوحده', 'attendance'],
];

/* ---------- فهم السؤال ---------- */
const STOP = new Set('في من علي عن ايه اي كام ده دي ديت اللي هو هي انا عايز عاوز محتاج ممكن لو سمحت ازاي كيف هل ما مين فين امتي يا بتاع بتاعه بتاعت كل قد عند عندنا لنا اعرف وريني قولي هات اعمل اللى او ولا'.split(' '));
const strip = w => { for (const p of ['وال', 'بال', 'لل', 'ال']) if (w.startsWith(p) && w.length - p.length >= 3) return w.slice(p.length); return w; };
const SYN = { دكتور: 'طبيب', دكتوره: 'طبيب', دكاتره: 'طبيب', اطباء: 'طبيب', مرتبات: 'رواتب', قبض: 'رواتب', فلوسي: 'فلوس', ميعاد: 'موعد', مواعيد: 'موعد' }; // مرادفات: زود عليها براحتك
const toks = s => norm(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(' ').filter(Boolean).map(strip).map(w => SYN[w] || w);
const lev1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
const sim = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a))) || (Math.min(a.length, b.length) >= 5 && lev1(a, b));

function understand(q) {
  const t = toks(q), raw = norm(q), has = (...w) => w.some(x => x.includes(' ') ? raw.includes(norm(x)) : t.some(y => sim(y, strip(norm(x))))), all = name => { const n = toks(name).filter(x => x.length > 1); return n.length && n.every(x => t.some(y => sim(y, x))) ? n.length : 0; };
  const best = (rows, f) => rows.map(r => [r, f(r)]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const T0 = today(), m = T0.slice(0, 7); let from = null, to = T0, when = '';
  if (has('امبارح', 'أمس')) { from = to = addD(T0, -1); when = 'امبارح'; } else if (has('بكره', 'بكرا', 'غدا')) { from = to = addD(T0, 1); when = 'بكره'; } else if (has('النهارده', 'انهارده', 'اليوم')) { from = T0; when = 'النهارده'; } else if (raw.includes('الشهر اللي فات') || raw.includes('الشهر الماضي')) { from = addM(m + '-01', -1); to = addD(m + '-01', -1); when = 'الشهر اللي فات'; } else if (has('الأسبوع', 'اسبوع')) { from = addD(T0, -6); when = 'آخر 7 أيام'; } else if (has('الشهر', 'شهر')) { from = m + '-01'; when = 'الشهر ده'; }
  const isDoc = /(^| )(د|دكتور|دكتوره|طبيب)( |$)/.test(raw.replace(/\./g, ' '));
  const code = raw.match(/p\d{4}/)?.[0].toUpperCase(), ph = raw.match(/\d{9,11}/)?.[0];
  const patient = get('patients', code) || (ph && DB.patients.find(p => p.phone.includes(ph))) || best(DB.patients, p => { const n = toks(p.name); if (n.length < 2) return 0; const c = n.filter(x => t.includes(x)).length; return c >= 2 && t.includes(n[0]) ? c : 0; });
  const staff = best(DB.staff, s => { const n = toks(s.name.replace('د.', '')), c = n.filter(x => t.includes(x)).length; return t.includes(n[0]) && (c > 1 || (isDoc && s.type === 'doctor')) ? c : 0; });
  const service = best(DB.services.filter(s => s.active), s => all(s.name)) || best(DB.services.filter(s => s.active), s => { const n = toks(s.name); return n.length > 1 && t.some(y => y.length > 3 && sim(y, n.at(-1)) && !['طبيعي', 'اسنان', 'تجميل'].includes(n.at(-1))) ? 1 : t.some(y => y.length > 3 && sim(y, n[0]) && !['علاج', 'جلسه', 'حقن', 'كشف'].includes(n[0])) ? .5 : 0; });
  const item = best(DB.items, i => { const n = toks(i.name).filter(x => x.length > 2 && !/^\d/.test(x)); return n.length && t.some(y => sim(y, n[0])) ? n.filter(x => t.some(y => sim(y, x))).length : 0; });
  const un = has('أسنان') ? 'dental' : has('تجميل') ? 'beauty' : raw.includes('طبيعي') ? 'physio' : '';
  const num = (raw.replace(/(\d),(\d)/g, '$1$2').replace(/p\d{4}/, '').match(/\d+(\.\d+)?/g) || []).map(Number).filter(n => String(n).length < 9);
  return { q, raw, t, has, patient, staff, service, item, unit: unit(un) ? un : '', from, to, when, num, how: has('ازاي', 'إزاي', 'كيف', 'طريقة', 'خطوات') };
}
const ans = (h, ...b) => ({ h, b: b.filter(Boolean) });
const L_ = (l, p) => can(p.split('-')[0]) ? lnk(l, p, 's') : '';
const rowsT = (h, r) => `<div class="scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x => `<tr>${x.map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
let PEND = null;

/* كل نية: [الصفحة المطلوبة للصلاحية، شرط، رد] */
const INTENTS = [
  /* ---- أوامر ---- */
  ['services', u => u.has('غير', 'عدل', 'خلي', 'زود', 'ارفع', 'نزل') && u.has('سعر') && u.service && u.num.length && !u.how, u => { if (!boss()) return ans('تعديل الأسعار محتاج مدير أو مالك.'); const n = u.num.at(-1), s = u.service; PEND = { l: `تعديل سعر ${s.name} لـ ${money(n)}`, f: () => { get('services', s.id).price = n; } }; return ans(`سعر <b>${e(s.name)}</b> دلوقتي ${money(s.price)}. أغيره لـ <b>${money(n)}</b>؟`, btn('أيوه، غيره', 'botok', '', 's p')); }],
  ['tasks', u => u.has('مهمة', 'فكرني', 'ذكرني') && u.has('ضيف', 'أضف', 'سجل', 'اعمل', 'فكرني', 'ذكرني', 'جديدة') && !u.how, u => { const x = u.q.replace(/^.*?(مهمة جديدة|مهمه جديده|مهمة|مهمه|فكرني|ذكرني)\s*:?\s*/, '').replace(/\s+(بكره|بكرة|بكرا|النهارده|انهارده)$/, '').trim(); if (x.length < 3) return ans('اكتب المهمة نفسها، مثلا: ضيف مهمة نكلم المورد بكره'); const d = u.when === 'بكره' ? u.to : today(); PEND = { l: 'مهمة جديدة: ' + x, f: () => add('tasks', { title: x, due: d, prio: 'عادية', who: '', unit: UF, done: false, ref: '' }) }; return ans(`أضيف مهمة <b>${e(x)}</b> بميعاد ${fdl(d)}؟`, btn('ضيفها', 'botok', '', 's p')); }],
  ['expenses', u => u.has('مصروف', 'صرفنا', 'دفعنا') && u.num.length && !u.how, u => { const c = CATS.find(c => toks(c).some(x => u.t.some(y => sim(x, y)))) || 'أخرى'; return ans(`هفتح لك مصروف ${e(c)} بمبلغ ${money(u.num[0])}، راجعه واحفظ.`, btn('افتح المصروف', 'botexp', c + '|' + u.num[0], 's p')); }],
  ['purchases', u => u.has('اطلب', 'أطلب', 'جهز') && u.has('ناقص', 'النواقص', 'بضاعة', 'شراء') && !u.how, () => ans('هجهز أوامر شراء لكل صنف وصل حد الطلب أو هيخلص خلال أسبوعين، متوزعة على الموردين كمسودات.', btn('جهزها', 'autopo', '', 's p'))],
  ['calendar', u => u.has('احجز', 'حجز') && !u.how && (u.patient || u.staff || u.service) && !u.has('كام', 'عدد'), u => { const s = u.service, d = u.staff?.type === 'doctor' ? u.staff : s && DB.staff.find(x => x.type === 'doctor' && x.unit === s.unit && x.active), dt = u.from && u.from >= today() ? u.from : today(), f = d && freeSlots(d.id, dt, s?.dur || 30, 1)[0]; return ans(`جهزت الحجز${u.patient ? ' لـ <b>' + e(u.patient.name) + '</b>' : ''}${s ? '، ' + e(s.name) : ''}${d ? ' مع ' + e(d.name) : ''}${f ? `، أقرب وقت فاضي ${fd(dt)} الساعة ${t12(f)}` : ''}. راجعه وأكد.`, btn('افتح الحجز', 'book', [d?.id || '', dt, f || '', u.patient?.id || '', s?.id || ''].join('|'), 's p')); }],
  ['invoices', u => u.has('حصل', 'تحصيل') && u.patient && !u.how, u => { const i = DB.invoices.find(i => i.patient === u.patient.id && iDue(i) > 0); return i ? ans(`على ${e(u.patient.name)} ${money(debt(u.patient.id))}. أقدم فاتورة مفتوحة ${i.id}.`, btn('حصل', 'pay', i.id, 's p')) : ans(`${e(u.patient.name)} مفيش عليه أي مبالغ.`); }],
  /* ---- أسئلة عن شخص ---- */
  ['patients', u => u.patient && !u.how, u => { const p = u.patient, n = DB.appts.filter(a => a.patient === p.id && a.date >= today() && live(a) && a.status !== 'done').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0], v = DB.visits.filter(x => x.patient === p.id).at(-1), d = debt(p.id); return ans(`<b>${e(p.name)}</b>، ${e(p.phone)}<ul><li>${v ? `آخر زيارة ${fd(v.date)}: ${e(nm('services', v.service))}، ${e(v.diagnosis)}` : 'لسه مفيش زيارات'}</li><li>${n ? `الموعد الجاي ${fdl(n.date)} الساعة ${t12(n.time)} مع ${e(nm('staff', n.doctor))}` : 'مفيش موعد جاي'}</li>${can('invoices') ? `<li>${d > 0 ? 'عليه ' + money(d) : 'مفيش عليه مديونية'}</li>` : ''}${p.allergy ? `<li class="t-bad">حساسية من ${e(p.allergy)}</li>` : ''}</ul>`, L_('افتح الملف', 'patient-' + p.id), btn('احجز له', 'book', '|||' + p.id, 's')); }],
  ['calendar', u => u.has('فاضي', 'متاح', 'أقرب') && !u.how && (u.staff || u.service || u.unit || u.has('موعد', 'ميعاد', 'وقت')), u => { const dt = u.from && u.from >= today() ? u.from : today(), ds = u.staff ? [u.staff] : DB.staff.filter(s => s.type === 'doctor' && s.active && inU(s) && (!(u.service?.unit || u.unit) || s.unit === (u.service?.unit || u.unit))); return ans(`أقرب أوقات فاضية ${u.when || 'النهارده'}:` + rowsT([T('provider'), 'الأوقات'], ds.map(d => [e(d.name), freeSlots(d.id, dt, u.service?.dur || 30, 4).map(t => btn(t12(t), 'book', `${d.id}|${dt}|${t}||${u.service?.id || ''}`, 's')).join(' ') || 'مليان'])), L_('الجدول', 'calendar')); }],
  /* ---- المالية ---- */
  ['pl', u => u.has('ربح', 'أرباح', 'كسبنا', 'خسارة', 'مكسب') && !u.how, u => { const m = (u.when === 'الشهر اللي فات' ? u.from : today()).slice(0, 7), x = pl(m, u.unit || UF); return ans(`${x.net >= 0 ? 'صافي ربح' : 'صافي خسارة'} ${fm(m)}${u.unit ? ' لـ' + unit(u.unit).name : ''}: <b>${money(Math.abs(x.net))}</b> من إيراد ${money(x.rev)}.${x.est ? ' الرواتب تقديرية لأنها لسه ماتصرفتش.' : ''}`, L_('قائمة الدخل', 'pl')); }],
  ['reports', u => u.has('أعلى', 'أكتر', 'أحسن', 'أفضل', 'مبيعا') && u.has('خدمة', 'خدمات') && !u.how, u => { const o = {}; for (const i of invs()) if (i.date >= (u.from || addD(today(), -29)) && i.date <= u.to) for (const l of i.lines) o[l.name] = (o[l.name] || 0) + l.qty * l.price; return ans(`أعلى الخدمات ${u.when || 'آخر 30 يوم'}:` + rowsT(['الخدمة', 'القيمة قبل الخصم'], Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => [e(x[0]), money(x[1])])), L_('التقارير', 'reports')); }],
  ['commissions', u => u.has('عمولة', 'عمولات') || (u.has('أعلى', 'أكتر', 'أحسن') && u.has('طبيب', 'دكتور', 'دكاترة')), u => { const m = (u.when === 'الشهر اللي فات' ? u.from : today()).slice(0, 7); return ans(`عمولات ${fm(m)}:` + rowsT([T('provider'), 'الإيراد', 'العمولة'], DB.staff.filter(s => u.staff ? s.id === u.staff.id : s.type === 'doctor' && inU(s)).map(s => [e(s.name), sum(DB.invoices.filter(i => i.doctor === s.id && i.date.startsWith(m)), iNet), comm(s.id, m)]).sort((a, b) => b[1] - a[1]).map(x => [x[0], money(x[1]), money(x[2])])), L_('العمولات', 'commissions')); }],
  ['payroll', u => u.has('رواتب', 'مرتبات', 'مرتب', 'راتب') && !u.how, u => { const m = (u.when === 'الشهر اللي فات' ? u.from : today()).slice(0, 7), run = DB.payroll.filter(p => p.month === m), R = run.length ? run : DB.staff.filter(s => s.active).map(s => paySlip(s, m)); if (u.staff) { const r = R.find(r => r.staff === u.staff.id); if (r) return ans(`صافي ${e(u.staff.name)} في ${fm(m)}: <b>${money(r.net)}</b> (أساسي ${money(r.base)}، عمولة ${money(r.comm)}، خصم ${money(r.deduct)}، سلف ${money(r.advance)}).`, L_('الرواتب', 'payroll')); } return ans(`رواتب ${fm(m)}: <b>${money(sum(R, r => r.net))}</b> لـ ${R.length} موظف. ${run.length ? 'اتصرفت.' : 'لسه ماتصرفتش.'}`, L_('الرواتب', 'payroll')); }],
  ['installments', u => u.has('قسط', 'أقساط', 'متأخرات') && !u.how, () => { const R = DB.installments.filter(inU).map(x => ({ x, s: instState(x) })).filter(r => r.s.late); return ans(R.length ? `${R.length} قسط متأخر بإجمالي <b>${money(sum(R, r => r.s.left))}</b>:` + rowsT([T('client'), 'المبلغ', 'كان مستحق'], R.slice(0, 6).map(r => [e(nm('patients', r.x.patient)), money(r.s.left), fd(r.x.due)])) : 'مفيش أقساط متأخرة.', L_('الأقساط', 'installments')); }],
  ['invoices', u => u.has('مديونية', 'مديونيات', 'ديون', 'باقي', 'متبقي') || /عليه(م)? (فلوس|حساب)|مين عليه/.test(u.raw), () => { const g = Object.entries(group(invs().filter(i => iDue(i) > 0), i => i.patient)).map(([p, x]) => [p, sum(x, iDue)]).sort((a, b) => b[1] - a[1]); return ans(g.length ? `${g.length} عليهم إجمالي <b>${money(sum(g, x => x[1]))}</b>. أكبرهم:` + rowsT([T('client'), 'الباقي'], g.slice(0, 6).map(x => [`<a href="#patient-${x[0]}">${e(nm('patients', x[0]))}</a>`, money(x[1])])) : 'مفيش مديونيات.', L_('الفواتير', 'invoices')); }],
  ['treasury', u => u.has('خزنة', 'خزينة', 'رصيد', 'سيولة', 'كاش', 'بنك') && !u.item && !u.how, () => ans(`إجمالي السيولة <b>${money(sum(DB.accounts, a => bal(a.id)))}</b>` + rowsT(['الحساب', 'الرصيد'], DB.accounts.map(a => [e(a.name), money(bal(a.id))])), L_('الخزنة', 'treasury'))],
  ['expenses', u => u.has('مصروف', 'مصروفات', 'مصاريف') && !u.how, u => { const f = u.from || today().slice(0, 7) + '-01', X = DB.expenses.filter(x => inU(x) && x.date >= f && x.date <= u.to && (!u.unit || x.unit === u.unit)); return ans(`مصروفات ${u.when || 'الشهر ده'}: <b>${money(sum(X, x => x.amount))}</b>` + rowsT(['البند', 'المبلغ'], Object.entries(group(X, x => x.cat)).map(([k, v]) => [k, sum(v, x => x.amount)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => [e(x[0]), money(x[1])])), L_('المصروفات', 'expenses')); }],
  ['insurance', u => u.has('تأمين', 'مطالبات') && !u.how, () => { const C = DB.claims.filter(c => inU(c) && (c.status === 'sent' || c.status === 'pending')); return ans(`مستحق على شركات التأمين <b>${money(sum(C, c => c.amount))}</b> في ${C.length} مطالبة، منهم ${C.filter(c => c.status === 'pending').length} لسه ماتبعتتش.`, L_('التأمين', 'insurance')); }],
  ['payments', u => u.has('إيراد', 'إيرادات', 'دخل', 'مبيعات', 'تحصيل', 'حصلنا', 'دخلنا') && !u.how, u => { const f = u.from || today().slice(0, 7) + '-01', ok = r => inU(r) && r.date >= f && r.date <= u.to && (!u.unit || r.unit === u.unit), I = DB.invoices.filter(i => ok(i) && (!u.staff || i.doctor === u.staff.id)), ids = new Set(I.map(i => i.id)), R = DB.payments.filter(p => ok(p) && (!u.staff || ids.has(p.invoice))); return ans(`${u.when || 'الشهر ده'}${u.unit ? ' في ' + unit(u.unit).name : ''}${u.staff ? ' لـ ' + e(u.staff.name) : ''}: فواتير بـ <b>${money(sum(I, iNet))}</b>، واتحصل فعلا <b>${money(sum(R, p => p.amount))}</b>.`, L_('التحصيلات', 'payments'), L_('التقارير', 'reports')); }],
  /* ---- المخزون ---- */
  ['items', u => u.has('ناقص', 'نواقص', 'خلص', 'هيخلص', 'مخزون') && !u.item && !u.how, () => { const I = DB.items.filter(i => inU(i) && (stock(i.id) <= i.min || (useRate(i.id) > 0 && stock(i.id) / useRate(i.id) < 14))); return ans(I.length ? `${I.length} صنف محتاج طلب:` + rowsT(['الصنف', 'الرصيد', 'يكفي'], I.map(i => [e(i.name), stock(i.id) + ' ' + e(i.uom), useRate(i.id) > 0 ? Math.max(0, Math.floor(stock(i.id) / useRate(i.id))) + ' يوم' : '-'])) : 'المخزون كله فوق حد الطلب.', can('purchases') && I.length ? btn('جهز أوامر الشراء', 'autopo', '', 's p') : '', L_('المخزون', 'items')); }],
  ['items', u => u.has('صلاحية', 'منتهي'), () => { const I = DB.items.filter(i => inU(i) && i.expiry).sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 5); return ans('أقرب صلاحيات:' + rowsT(['الصنف', 'تنتهي', 'الرصيد'], I.map(i => [e(i.name), fd(i.expiry), stock(i.id)])), L_('المخزون', 'items')); }],
  ['services', u => u.service && !u.how && (u.has('سعر', 'بكام', 'تكلفة', 'مدة') || (u.t.length <= 3 && !u.has('رصيد', 'مخزون', 'كمية', 'باقي'))), u => { const s = u.service; return ans(`<b>${e(s.name)}</b>: ${money(s.price)}، ومدتها ${s.dur} دقيقة.${boss() ? ` تكلفة خاماتها ${money(svcCost(s))}.` : ''}`, L_('الخدمات', 'services'), can('calendar') ? btn('احجز', 'book', '||||' + s.id, 's') : ''); }],
  ['services', u => u.has('سعر', 'أسعار', 'بكام') && !u.how && !u.has('غير', 'عدل'), u => { const k = u.t.filter(x => x.length > 2 && !STOP.has(x) && !['سعر', 'اسعار', 'بكام'].includes(x)), A = DB.services.filter(s => s.active && inU(s)), M = A.filter(s => (u.unit && s.unit === u.unit) || toks(s.name).some(x => k.some(y => sim(x, y)))); return ans('الأسعار الحالية:' + rowsT(['الخدمة', 'السعر'], (M.length ? M : A).slice(0, 10).map(s => [e(s.name), money(s.price)])), L_('كل الخدمات', 'services')); }],
  ['items', u => u.item && !u.how, u => { const i = u.item, r = useRate(i.id), s = stock(i.id); return ans(`رصيد <b>${e(i.name)}</b>: ${s} ${e(i.uom)}، وحد الطلب ${i.min}.${r > 0 ? ` بمعدل الاستهلاك الحالي يكفي ${Math.max(0, Math.floor(s / r))} يوم.` : ''} المورد: ${e(nm('suppliers', i.supplier))}.`, L_('المخزون', 'items')); }],
  /* ---- التشغيل ---- */
  ['appts', u => (u.has('موعد', 'مواعيد', 'ميعاد', 'حجوزات', 'حجز', 'جدول') || (u.staff && u.has('عنده', 'عندها', 'مين'))) && !u.how, u => { const f = u.from || today(), A = DB.appts.filter(a => inU(a) && a.date >= f && a.date <= u.to && live(a) && (!u.staff || a.doctor === u.staff.id) && (!u.unit || a.unit === u.unit)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); return ans(`${A.length} موعد ${u.when || 'النهارده'}${u.staff ? ' مع ' + e(u.staff.name) : ''}${u.unit ? ' في ' + unit(u.unit).name : ''}${A.length ? '، ' + A.filter(a => a.status === 'done').length + ' منهم خلصوا' : ''}.` + (A.length && f === u.to ? rowsT(['الساعة', T('client'), 'الخدمة', 'الحالة'], A.slice(0, 8).map(a => [t12(a.time), e(nm('patients', a.patient)), e(nm('services', a.service)), STAT[a.status][0]])) + (A.length > 8 ? `<p class="mut">و ${A.length - 8} كمان</p>` : '') : ''), L_('كل الحجوزات', 'appts')); }],
  ['queue', u => u.has('انتظار', 'منتظر', 'مستني'), () => { const A = DB.appts.filter(a => a.date === today() && a.status === 'waiting' && inU(a)); return ans(A.length ? `${A.length} في الانتظار: ${A.map(a => e(nm('patients', a.patient))).join('، ')}.` : 'صالة الانتظار فاضية دلوقتي.', L_('صالة الانتظار', 'queue')); }],
  ['reports', u => u.has('لم يحضر', 'محضرش', 'مجاش', 'غياب') && !u.has('موظف', 'موظفين'), u => { const f = u.from || addD(today(), -29), A = DB.appts.filter(a => inU(a) && a.date >= f && a.date <= u.to && a.date <= today()), n = A.filter(a => a.status === 'noshow').length; return ans(`نسبة عدم الحضور ${u.when || 'آخر 30 يوم'}: <b>${pct(n / (A.length || 1) * 100)}</b> (${n} من ${A.length}).`, L_('المتابعة', 'followups')); }],
  ['attendance', u => u.has('حضور', 'غايب', 'غائب', 'متأخر', 'غياب') && !u.how, () => { const A = DB.attendance.filter(a => a.date === today()), f = s => A.filter(a => a.status === s).map(a => e(nm('staff', a.staff))).join('، ') || 'محدش'; return ans(`حضور النهارده: ${A.filter(a => a.status !== 'غائب').length} من ${DB.staff.filter(s => s.active).length}.<ul><li>غائب: ${f('غائب')}</li><li>متأخر: ${f('متأخر')}</li></ul>`, L_('الحضور', 'attendance')); }],
  ['campaigns', u => u.has('حملة', 'حملات', 'إعلان', 'إعلانات', 'تسويق') && !u.how, () => ans('عائد الحملات:' + rowsT(['الحملة', 'الصرف', 'الإيراد', 'العائد'], DB.campaigns.filter(inU).map(c => [c, campCost(c.id), campRev(c.id)]).sort((a, b) => b[2] / (b[1] || 1) - a[2] / (a[1] || 1)).map(([c, x, r]) => [e(c.name), money(x), money(r), x ? (r / x).toFixed(1) + '×' : '-'])), L_('الحملات', 'campaigns'))],
  ['leads', u => u.has('محتمل', 'محتملين', 'ليد', 'ليدز') && !u.how, () => ans('العملاء المحتملون: ' + STG.map(s => `${s} ${DB.leads.filter(l => l.stage === s && inU(l)).length}`).join('، ') + '.', L_('افتحهم', 'leads'))],
  ['suppliers', u => u.has('مورد', 'موردين') && !u.how, () => ans('المستحق للموردين:' + rowsT(['المورد', 'المبلغ'], DB.suppliers.map(s => [e(s.name), money(supBal(s.id))])), L_('الموردون', 'suppliers'))],
  ['complaints', u => u.has('شكوى', 'شكاوى', 'شكاوي') && !u.how, () => { const C = DB.complaints.filter(c => c.status !== 'اتحلت' && inU(c)); return ans(C.length ? `${C.length} شكوى مفتوحة:<ul>${C.map(c => `<li>${e(nm('patients', c.patient))}: ${e(c.text)}</li>`).join('')}</ul>` : 'مفيش شكاوى مفتوحة.', L_('الشكاوى', 'complaints')); }],
  ['tasks', u => u.has('مهمة', 'مهام') && !u.how, () => { const K = DB.tasks.filter(x => !x.done && inU(x)).sort((a, b) => a.due.localeCompare(b.due)); return ans(K.length ? `${K.length} مهمة مفتوحة:<ul>${K.slice(0, 6).map(x => `<li>${e(x.title)} (${fd(x.due)})</li>`).join('')}</ul>` : 'مفيش مهام مفتوحة.', L_('المهام', 'tasks')); }],
  ['alerts', u => u.has('تنبيه', 'تنبيهات', 'مشاكل', 'مشكلة') || u.raw.includes('ايه المهم'), () => { const A = alerts(); return ans(A.length ? `${A.length} تنبيه، أهمهم:<ul>${A.slice(0, 5).map(a => `<li>${e(a.text)}</li>`).join('')}</ul>` : 'مفيش تنبيهات. كله تمام.', L_('كل التنبيهات', 'alerts')); }],
  ['patients', u => u.has('مريض', 'مرضى', 'عميل', 'عملاء') && u.has('كام', 'عدد', 'جديد', 'جداد'), u => { const f = u.from || addD(today(), -29); return ans(`عندنا ${DB.patients.length} ملف، منهم ${DB.patients.filter(p => p.created >= f).length} جديد ${u.when || 'آخر 30 يوم'}.`, L_(T('clients'), 'patients')); }],
];

function findFaq(u) {
  const t = u.t.filter(x => !STOP.has(x) && x.length > 1); if (!t.length) return null; let b = null;
  for (const f of DB.faq) for (const v of f.q.split('/')) { const k = toks(v).filter(x => !STOP.has(x) && x.length > 1); if (!k.length) continue; const c = k.filter(x => t.some(y => sim(x, y))).length, s = c / k.length * .6 + c / t.length * .4; if (!b || s > b.s) b = { f, s }; }
  return b;
}
function reply(q) {
  const u = understand(q); PEND = null;
  if (/^(اهلا|سلام|السلام|ازيك|صباح|مساء|هاي|مرحبا)/.test(u.raw) && u.t.length < 5) return ans(`أهلا ${e(me().name)}. اسألني عن أي رقم أو مكان في السيستم، أو اديني أمر زي "احجز" أو "ضيف مهمة".`);
  if (/^(شكرا|تسلم|تمام|ماشي)/.test(u.raw)) return ans('العفو. أنا موجود لو احتجت حاجة تانية.');
  const fq = findFaq(u), faqA = x => ans(`<ol>${x.f.a.split('\n').filter(Boolean).map(l => `<li>${e(l)}</li>`).join('')}</ol>${P[x.f.go] && !can(x.f.go) ? '<p class="mut">الصفحة دي مش ضمن صلاحياتك، اطلبها من المدير.</p>' : ''}`, P[x.f.go] ? L_('افتح ' + title(P[x.f.go]), x.f.go) : '');
  if (fq && (u.how ? fq.s >= .5 : fq.s >= .85)) return faqA(fq);
  let denied = false;
  for (const [p, test, run] of INTENTS) if (test(u)) { if (can(p)) return run(u); denied = true; }
  if (denied) return ans('المعلومة دي مش ضمن صلاحيات دورك (' + role().name + '). اطلبها من المدير.');
  if (fq && fq.s >= .5) return faqA(fq);
  const t = u.t.filter(x => !STOP.has(x) && x.length > 2), pages = Object.values(P).filter(p => !p.hide && can(p.id)).map(p => [p, toks(title(p)).filter(x => t.some(y => sim(x, y))).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (pages.length) return ans('أقرب صفحات للي بتدور عليه:', ...pages.map(([p]) => L_(title(p), p.id)));
  if (!DB.unknown.some(x => x.q === q)) { DB.unknown.unshift({ id: 'K' + Date.now(), q, by: me().name }); DB.unknown.length = Math.min(30, DB.unknown.length); save(); }
  return ans('السؤال ده لسه ماعرفش إجابته، وسجلته في قاعدة المعرفة عشان المدير يكتب رده. جرب صيغة أقصر، أو اسأل عن مواعيد أو فواتير أو مخزون.', L_('قاعدة المعرفة', 'faq'));
}

/* ---------- الواجهة ---------- */
let CHAT = [];
const SUG = () => [['payments', 'إيراد النهارده كام؟'], ['calendar', 'أقرب ميعاد فاضي بكره'], ['invoices', 'مين عليه فلوس؟'], ['items', 'إيه الناقص في المخزون؟'], ['services', 'سعر الفيلر كام؟'], ['pl', 'كسبنا كام الشهر ده؟'], ['tasks', 'ضيف مهمة نكلم معمل الدقة بكره'], ['services', 'إزاي أعدل سعر خدمة؟'], ['campaigns', 'أنهي حملة جابت عائد أكتر؟'], ['queue', 'مين مستني دلوقتي؟']].filter(x => can(x[0])).slice(0, 7);
const chatHTML = () => `<div class="chat" id="chat" aria-live="polite">${CHAT.length ? CHAT.map(m => m.me ? `<div class="msg me">${e(m.me)}</div>` : `<div class="msg">${m.h}${m.b.length ? `<div class="btns">${m.b.join('')}</div>` : ''}</div>`).join('') : `<div class="msg">أهلا ${e(me().name)}. بجاوب من بيانات السيستم الفعلية، وبوصلك للمكان اللي عايزه، وبنفذ أوامر بعد تأكيدك.</div>`}</div>
<div class="sug" style="margin:14px 0">${SUG().map(s => `<button type="button" data-act="ask" data-a="${e(s[1])}">${s[1]}</button>`).join('')}</div>
<form class="ask" id="askf"><input class="in" id="askq" autocomplete="off" placeholder="اسأل أو اكتب أمر" aria-label="سؤالك"><button class="b p">إرسال</button></form>`;
async function ask(q) {
  q = q.trim(); if (!q) return; CHAT.push({ me: q }); let r;
  try { r = askAI ? ans(e(await askAI(q))) : reply(q); } catch (x) { console.error(x); r = ans('حصلت مشكلة وأنا بدور على الإجابة. جرب صيغة تانية.'); }
  CHAT.push(r); CHAT = CHAT.slice(-40); drawChat();
}
function drawChat() { const b = $('#chatbox'); if (b) { b.innerHTML = chatHTML(); $$('.msg', b).at(-1)?.scrollIntoView({ block: 'nearest' }); if (matchMedia('(hover:hover)').matches) $('#askq').focus(); } }
ACT.chat = () => { if (location.hash === '#assistant') return $('#askq').focus(); sheet('المساعد الذكي', `<div id="chatbox">${chatHTML()}</div>`); $('#askq').focus(); };
ACT.ask = q => ask(q);
ACT.botok = () => { const p = PEND; if (!p) stop('الأمر ده اتنفذ أو انتهى. اكتبه تاني'); PEND = null; commit(p.l, p.f); CHAT.push(ans('تم: ' + e(p.l) + '.')); drawChat(); };
ACT.botexp = a => { const [c, n] = a.split('|'); ACT.ed_expenses(''); fv('cat').value = c; fv('amount').value = n; };
pg('assistant', 'home', 'المساعد الذكي', () => head('المساعد الذكي', 'اسأل بالعامية عن أي رقم أو خطوة، أو اديني أمر أنفذه', CHAT.length ? btn('محادثة جديدة', 'newchat') : '') + `<div id="chatbox">${chatHTML()}</div>`);
ACT.newchat = () => { CHAT = []; render(); };

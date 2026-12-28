/* لوحة التحكم، والقائمة، والتنقل، والتشغيل */
const IC = { home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', crm: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M17 14c3 .5 5 2.500 5 6', clinic: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 12.500v5M9.500 15h5', fin: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 9v0M18 15v0', stock: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8', hr: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7', admin: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', bot: 'M4 5h16v11h-9l-5 4v-4H4zM9 10v1M15 10v1', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', find: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21', menu: 'M4 7h16M4 12h16M4 17h16', plus: 'M12 5v14M5 12h14' };
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;

pg('dashboard', 'home', 'لوحة التحكم', () => {
  const t = today(), A = DB.appts.filter(a => a.date === t && inU(a)), L = A.filter(live), P_ = DB.payments.filter(p => p.date === t && inU(p)), o = set('open') * 60, c = set('close') * 60, W = c - o, cash = sum(P_, p => p.amount), fin = can('payments'), ds = DB.staff.filter(s => s.type === 'doctor' && s.active && inU(s)), m = t.slice(0, 7), al = alerts();
  const pos = a => `inset-inline-start:${(mins(a.time) - o) / W * 100}%;width:calc(${a.dur / W * 100}% - 2px)`;
  const wait = L.filter(a => a.status === 'waiting').length;
  const M = invs().filter(i => i.date.startsWith(m)), dys = Array.from({ length: 30 }, (_, i) => addD(t, i - 29)), by = group(invs().filter(i => i.date >= dys[0]), i => i.date), us = units().filter(u => !UF || u.id === UF), mx = Math.max(1, ...dys.map(d => sum(by[d] || [], iNet))), tot30 = sum(dys, d => sum(by[d] || [], iNet));
  const quick = [['calendar', btn('حجز موعد', 'book', '', 'p')], ['queue', lnk('صالة الانتظار', 'queue')], ['expenses', btn('مصروف جديد', 'ed_expenses')]].filter(x => can(x[0])).map(x => x[1]).join('');
  return head('أهلا ' + me().name, fdl(t), quick) +
  (can('calendar') ? `<section class="day"><header><h2>${L.length} موعد النهارده، خلص منهم ${L.filter(a => a.status === 'done').length}</h2><p>${wait ? wait + ' في الانتظار دلوقتي' : 'مفيش حد في الانتظار'}${fin ? '، واتحصل ' + money(cash) : ''}</p></header>${ds.length ? `<div class="scroll"><div class="lanes"><div class="hrs">${Array.from({ length: W / 60 }, (_, i) => `<span>${t12(tm(o + i * 60)).replace(':00', '')}</span>`).join('')}</div>${ds.map(d => `<div class="lane l${unit(d.unit).c}"><b>${e(d.name)}</b><div class="tr" style="height:44px;--h:${W / 60}">${A.filter(a => a.doctor === d.id && a.status !== 'cancelled').map(a => `<button style="top:6px;${pos(a)}" class="${a.status === 'done' ? 'done' : a.status === 'noshow' ? 'off' : a.status === 'inroom' || a.status === 'waiting' ? 'now' : ''}" data-act="appt" data-a="${a.id}" title="${e(nm('patients', a.patient))}، ${t12(a.time)}، ${e(nm('services', a.service))}، ${STAT[a.status][0]}">${e(nm('patients', a.patient))}</button>`).join('')}</div></div>`).join('')}</div></div>` : '<p>ضيف الأطباء من صفحة الموظفين عشان اليوم يظهر هنا.</p>'}</section>` : '') +
  kpis([...(can('pl') ? [['إيراد الشهر', money(sum(M, iNet))], +t.slice(8) < 10 ? ['صافي الشهر السابق', money(pl(addM(t, -1).slice(0, 7)).net), 'بعد كل المصروفات'] : ['صافي الشهر', money(pl(m).net), 'بعد كل المصروفات']] : []), ...(can('invoices') ? [['لسه ماتحصلش', money(sum(invs(), iDue))]] : []), ...(can('treasury') ? [['السيولة', money(sum(DB.accounts, a => bal(a.id)))]] : []), ...(can('patients') ? [[T('clients') + ' الجداد', DB.patients.filter(p => p.created >= addD(t, -29)).length, 'آخر 30 يوم']] : []), ...(can('items') ? [['أصناف محتاجة طلب', DB.items.filter(i => inU(i) && stock(i.id) <= i.min).length]] : [])]) +
  `<div class="cols">${can('reports') ? `<div><h2>إيراد آخر 30 يوم: ${money(tot30)}</h2><div class="key">${us.map(u => `<span class="u${u.c}">${e(u.short)}</span>`).join('')}</div><div class="colch" role="img" aria-label="الإيراد اليومي">${dys.map(d => `<div title="${fdl(d)}: ${money(sum(by[d] || [], iNet))}">${us.map(u => { const v = sum((by[d] || []).filter(i => i.unit === u.id), iNet); return v > 0 ? `<i class="u${u.c}" style="height:${v / mx * 100}%"></i>` : ''; }).join('')}</div>`).join('')}</div><div class="xax"><span>${fd(dys[0])}</span><span>أعلى يوم ${money(mx)}</span><span>${fd(t)}</span></div></div>` : ''}
  <div><h2>السيستم بيقترح عليك</h2><div class="ins">${insights().map(([k, a, b, x]) => `<div class="${k}"><span></span><p>${e(a)}<small>${e(b)}</small></p>${x}</div>`).join('') || '<p class="mut">مفيش اقتراحات دلوقتي.</p>'}</div></div>
  <div><h2>تنبيهات ${can('alerts') && al.length ? lnk('الكل (' + al.length + ')', 'alerts', 's') : ''}</h2><div class="ins">${al.slice(0, 6).map(a => `<div class="${a.sev}"><span></span><p>${e(a.text)}<small>${e(a.sub)}</small></p>${lnk('افتح', a.go, 's')}</div>`).join('') || '<p class="mut">كله تمام.</p>'}</div></div></div>
  <p class="mut">كل الأسماء والأرقام هنا بيانات تجريبية.</p>`;
});

/* ---------- الهيكل ---------- */
let cur = 'dashboard', arg = '', booted = false;
function shell() {
  const act = P[cur]?.par || cur, grp = P[cur]?.g, n = can('alerts') ? alerts().length : 0;
  document.documentElement.style.setProperty('--pri', set('primary'));
  document.title = title(P[cur]) + ' - ' + set('name');
  const open = new Set($$('#side details[open]').map(d => d.dataset.g)); open.add(grp); const sy = $('#side').scrollTop;
  $('#side').innerHTML = `<div class="brand"><span class="logo">${e(set('name').replace(/^(مجموعة|عيادات|عيادة|شركة|محل)\s+/g, '').replace(/^(عيادات|عيادة)\s+/, '')[0] || 'ن')}</span><div><b>${e(set('name'))}</b><small>${e(set('tagline'))}</small></div></div>` + Object.entries(G).map(([g, l]) => { const ps = Object.values(P).filter(p => p.g === g && !p.hide && can(p.id)); if (g === 'home') ps.sort((a, b) => (b.id === 'dashboard') - (a.id === 'dashboard')); return ps.length ? `<details data-g="${g}" ${open.has(g) ? 'open' : ''}><summary>${ic(g)}${g === 'clinic' ? e(T('units')) : l}</summary><nav>${ps.map(p => `<a href="#${p.id}" ${p.id === act ? 'aria-current="page"' : ''}>${e(title(p))}${p.id === 'alerts' && n ? `<i>${n}</i>` : ''}</a>`).join('')}</nav></details>` : ''; }).join('');
  $('#side').scrollTop = sy;
  $('#top').innerHTML = `<button class="ib" id="burger" data-act="menu" aria-label="القائمة">${ic('menu')}</button><button class="ib" data-act="find" aria-label="بحث في كل السيستم">${ic('find')}<span class="txt">بحث في كل السيستم</span></button><span class="grow"></span>
  ${me().unit ? uTag(me().unit) : `<div class="seg" role="group" aria-label="${e(T('unit'))}">${[['', 'الكل'], ...units().map(u => [u.id, u.short])].map(([k, l]) => `<button data-act="unit" data-a="${k}" aria-pressed="${UF === k}">${e(l)}</button>`).join('')}</div>`}
  ${can('alerts') ? `<a class="ib" href="#alerts" aria-label="التنبيهات: ${n}" style="color:inherit">${ic('bell')}${n ? `<i>${n}</i>` : ''}</a>` : ''}<button class="ib" data-act="who" aria-label="المستخدم الحالي">${ic('hr')}<span class="txt">${e(me().name)}</span></button>`;
  $('#bn').innerHTML = [['dashboard', 'الرئيسية', 'home'], ['calendar', 'المواعيد', 'clinic'], ['patients', T('clients'), 'crm'], ['invoices', 'الفواتير', 'fin'], ['items', 'المخزون', 'stock'], ['tasks', 'المهام', 'admin']].filter(x => can(x[0])).slice(0, 4).map(([p, l, i]) => `<a href="#${p}" ${p === act ? 'aria-current="page"' : ''}>${ic(i)}${e(l)}</a>`).join('') + `<a href="#assistant" ${act === 'assistant' ? 'aria-current="page"' : ''}>${ic('bot')}المساعد</a>`;
  $('#fab').innerHTML = ic('bot') + 'اسأل المساعد'; $('#fab').hidden = cur === 'assistant'; $('#fab').style.display = cur === 'assistant' ? 'none' : '';
}
function render() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'dashboard', i = h.indexOf('-'), id = i < 0 ? h : h.slice(0, i), a = i < 0 ? '' : h.slice(i + 1), moved = id !== cur || a !== arg;
  if (moved && P[id]) { if (P[id].hide && st(id)) ST[id] = {}; }
  cur = P[id] ? id : 'dashboard'; arg = a;
  const f = document.activeElement, fid = f?.id, sel = f?.selectionStart, sc = $$('#main .scroll').map(x => [x.scrollLeft, x.scrollTop]);
  shell();
  try { $('#main').innerHTML = can(cur) ? P[cur].r(arg) : head('الصفحة دي مش ضمن صلاحياتك', 'دورك الحالي: ' + role().name, lnk('الرئيسية', 'dashboard', 'p')); }
  catch (x) { console.error(cur, x); $('#main').innerHTML = head('الصفحة دي ماقدرتش تفتح', e(x.message), lnk('الرئيسية', 'dashboard', 'p')); }
  if (moved || !booted) { booted = true; $('.lane .now')?.scrollIntoView({ inline: 'center', block: 'nearest' }); scrollTo(0, 0); $('#app').classList.remove('nav'); } else $$('#main .scroll').forEach((x, k) => { if (sc[k]) [x.scrollLeft, x.scrollTop] = sc[k]; });
  if (fid && !$('#dlg').open) { const n = document.getElementById(fid); if (n) { n.focus(); try { n.setSelectionRange(sel, sel); } catch { /* حقول التاريخ */ } } }
}
ACT.menu = () => $('#app').classList.toggle('nav');
ACT.unit = u => { UF = u; for (const k in ST) ST[k].p = 0; render(); };
ACT.who = () => sheet('المستخدم الحالي', `<p class="mut" style="margin-bottom:12px">للعرض التجريبي: ادخل بأي دور وشوف الصلاحيات بتتغير. النسخة الفعلية بتحتاج كلمة سر وسيرفر.</p>${simple(['الاسم', 'الدور', ''], DB.users.filter(u => u.active).map(u => [e(u.name), CONFIG.roles[u.role].name + (u.unit ? '، ' + e(unit(u.unit).short) : ''), u.id === DB.user ? tag('إنت هنا', 'ok') : btn('ادخل', 'as', u.id, 's')]))}`);
/* بحث شامل */
ACT.find = () => { sheet('بحث في كل السيستم', '<input class="in" id="gq" type="search" autocomplete="off" placeholder="اسم، موبايل، رقم فاتورة، صنف، أو صفحة" aria-label="بحث"><div id="gr" style="margin-top:12px"></div>'); $('#gq').focus(); };
function gsearch(q) {
  const k = norm(q); if (k.length < 2) { $('#gr').innerHTML = ''; return; } const R = [], push = (p, rows, f) => { if (can(p)) for (const r of rows.slice(0, 6)) R.push(f(r)); }, m = s => norm(s).includes(k);
  push('dashboard', Object.values(P).filter(p => !p.hide && can(p.id) && m(title(p))), p => [title(p), 'صفحة', p.id]);
  push('patient', DB.patients.filter(p => m(p.name + ' ' + p.phone + ' ' + p.id)), p => [p.name, 'ملف، ' + p.phone, 'patient-' + p.id]);
  push('invoice', DB.invoices.filter(p => m(p.id)), p => [p.id, 'فاتورة ' + nm('patients', p.patient), 'invoice-' + p.id]);
  for (const [c, p, l] of [['items', 'items', 'صنف'], ['services', 'services', 'خدمة'], ['staff', 'staff', 'موظف'], ['suppliers', 'suppliers', 'مورد'], ['leads', 'leads', 'عميل محتمل']]) push(p, DB[c].filter(x => m(x.name)), x => [x.name, l, p, x.name]);
  $('#gr').innerHTML = R.length ? `<div class="ins">${R.slice(0, 14).map(r => `<div><p>${e(r[0])}<small>${e(r[1])}</small></p>${btn('افتح', 'gopen', r[2] + '|' + (r[3] || ''), 's')}</div>`).join('')}</div>` : '<p class="mut">مفيش نتيجة. جرب جزء من الاسم أو الموبايل.</p>';
}
ACT.gopen = a => { const [p, q] = a.split('|'); $('#dlg').close(); if (q) Object.assign(st(p), { q, tab: '', p: 0 }); if (location.hash === '#' + p) render(); else go(p); };

/* ---------- الأحداث ---------- */
document.addEventListener('click', ev => {
  if (ev.target.id === 'shade') return $('#app').classList.remove('nav');
  const a = ev.target.closest('a[href^="#"]'); if (a) { if ($('#dlg').open) $('#dlg').close(); $('#app').classList.remove('nav'); return; }
  if (ev.target.closest('a')) return;
  const b = ev.target.closest('[data-act],[data-go]'); if (!b) return;
  if (b.dataset.go) return go(b.dataset.go);
  try { const r = ACT[b.dataset.act](b.dataset.a || '', b); r?.catch?.(x => toast(x.message, 0, 1)); }
  catch (x) { if (!x.user) console.error(x); const er = $('#dlg[open] .err'); if (er) er.textContent = x.message; else { if ($('#dlg').open) $('#dlg').close(); toast(x.message, 0, 1); } }
});
let qT;
document.addEventListener('input', ev => {
  const x = ev.target;
  if (x.dataset.q) { Object.assign(st(x.dataset.q), { q: x.value, p: 0 }); clearTimeout(qT); qT = setTimeout(render, 160); }
  else if (x.id === 'gq') gsearch(x.value); else if (x.closest?.('.lines')) lineTotals();
});
document.addEventListener('change', async ev => {
  const x = ev.target;
  if (x.id === 'cal-d' && x.value) { st('calendar').d = x.value; render(); }
  else if (x.id === 'att-d' && x.value) { st('attendance').d = x.value; render(); }
  else if (x.matches('.ln select') && FORM) { const f = FORM.fields.find(f => 'f-' + f.k === x.closest('.lines').id), p = f.price?.(x.value); if (p != null) $$('input', x.closest('.ln'))[1].value = p; lineTotals(); }
  else if (x.id === 'restore' && x.files[0]) { try { const d = JSON.parse(await x.files[0].text()); if (!TABLES.every(t => Array.isArray(d[t])) || !d.users.length || !d.units?.length) throw 0; DB = d; V++; UNDO = null; UF = me().unit || ''; save(); render(); toast('رجعت النسخة الاحتياطية'); } catch { toast('الملف ده مش نسخة احتياطية سليمة', 0, 1); } }
});
document.addEventListener('submit', ev => { if (ev.target.id === 'askf') ask($('#askq').value); });
addEventListener('hashchange', render);
$('#dlg').addEventListener('click', ev => { if (ev.target.id === 'dlg' && !FORM) $('#dlg').close(); });

/* ---------- التشغيل ---------- */
DB = load();
/* لو البيانات تجريبية ومحدش عدل فيها، نجددها بتاريخ النهارده عشان العرض يفضل حي */
if (!DB || !TABLES.every(t => DB[t]) || (!DB.touched && DB.made !== today())) { seed(); save(); }
UF = me().unit || ''; render();

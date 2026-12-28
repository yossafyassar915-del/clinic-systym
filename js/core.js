/* النواة: التخزين، التراجع، النماذج، الجداول. مش محتاج تعدلها عند التخصيص */
let DB, V = 0, UF = '', UNDO = null;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sum = (a, f = x => x) => a.reduce((t, x) => t + (+f(x) || 0), 0);
const r2 = n => Math.round(n * 100) / 100;
const nf = n => { n = Math.round(+n || 0); return (n < 0 ? '\u200e-' : '') + Math.abs(n).toLocaleString('en-US'); };
const money = n => nf(n) + ' ' + set('currency');
const pct = n => Math.round(n || 0) + '%';
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => iso(new Date());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const [y, m, d] = s.split('-').map(Number), last = new Date(y, m - 1 + n + 1, 0).getDate(); return iso(new Date(y, m - 1 + n, Math.min(d, last))); };
const days = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const nowT = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const tm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const t12 = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + p2(m) + (h < 12 ? ' ص' : ' م'); };
const DF = (o) => new Intl.DateTimeFormat('ar-EG-u-nu-latn', o);
const dS = DF({ day: 'numeric', month: 'short' }), dL = DF({ weekday: 'long', day: 'numeric', month: 'long' }), dM = DF({ month: 'long', year: 'numeric' });
const fd = s => s ? dS.format(pd(s)) : '', fdl = s => dL.format(pd(s)), fm = m => dM.format(pd(m + '-01'));
const group = (a, f) => { const m = {}; for (const x of a) (m[f(x)] ??= []).push(x); return m; };
const memoC = {}, memo = (k, f) => { const c = memoC[k]; if (c && c.v === V) return c.x; const x = f(); memoC[k] = { v: V, x }; return x; };

/* ---------- قاعدة البيانات ---------- */
const set = k => DB?.settings?.[k] ?? CONFIG[k];
const T = k => ({ ...CONFIG.terms, ...DB?.settings?.terms })[k];
const get = (c, id) => id ? DB[c].find(x => x.id === id) : undefined;
const nm = (c, id) => get(c, id)?.name ?? '';
const PRE = { patients: 'P', invoices: 'INV', appts: 'A', payments: 'RC', pos: 'PO', leads: 'L' };
function add(c, o) { const n = DB.seq[c] = (DB.seq[c] || 1000) + 1; o = { id: (PRE[c] || c.slice(0, 3).toUpperCase()) + n, ...o }; DB[c].push(o); V++; return o; }
function save() { try { localStorage.setItem(CONFIG.key, JSON.stringify(DB)); return true; } catch { return false; } }
function load() { try { return JSON.parse(localStorage.getItem(CONFIG.key)); } catch { return null; } }
const stop = m => { throw Object.assign(new Error(m), { user: 1 }); };
/* كل تعديل بيعدي من هنا: يتسجل في سجل العمليات، ويتحفظ، وينفع يتراجع عنه، ولو حصل خطأ يرجع زي ما كان */
function commit(label, fn) {
  const snap = JSON.stringify(DB); let r;
  try { V++; r = fn(); V++; } catch (x) { DB = JSON.parse(snap); V++; throw x; }
  DB.audit.unshift({ id: 'G' + Date.now() + Math.random().toString(36).slice(2, 5), at: today() + ' ' + nowT(), user: me().name, act: label });
  DB.audit.length = Math.min(DB.audit.length, 400); DB.touched = 1; UNDO = snap;
  const ok = save(); render(); toast(ok ? label : label + '. تنبيه: المتصفح مانع الحفظ الدائم', 1); return r;
}
let tT; function toast(m, undo, bad) { const t = $('#toast'); t.innerHTML = `<span>${e(m)}</span>` + (undo ? '<button data-act="undo">تراجع</button>' : ''); t.style.background = bad ? 'var(--bad)' : ''; clearTimeout(tT); tT = setTimeout(() => t.innerHTML = '', undo ? 8000 : 4500); }

/* ---------- المستخدم والصلاحيات ---------- */
const me = () => get('users', DB.user) || DB.users[0];
const role = () => CONFIG.roles[me().role];
const can = p => { const r = role(); return (r.pages === '*' ? !(r.no || []).includes(p) : r.pages.includes(p)) && !set('hidden').includes(p); };
const canDel = () => !!role().del, boss = () => !!role().boss;
const units = () => DB.units, unit = id => DB.units.find(u => u.id === id);
const inU = r => !UF || !r.unit || r.unit === UF;
const uTag = id => { const u = unit(id); return u ? `<span class="tag u${u.c}">${e(u.short)}</span>` : '<span class="tag">مشترك</span>'; };
const tag = (t, k = '') => `<span class="tag ${k}">${e(t)}</span>`;

/* ---------- الصفحات ---------- */
const P = {}, ACT = {}, ST = {};
const G = { home: 'الرئيسية', crm: 'علاقات العملاء', clinic: 'العيادات', fin: 'المالية', stock: 'المخزون والمشتريات', hr: 'الموظفين', admin: 'الإدارة' };
const pg = (id, g, t, r, o = {}) => P[id] = { id, g, t, r, ...o };
const st = id => ST[id] ??= { q: '', tab: '', p: 0 };
const title = p => typeof p.t === 'function' ? p.t() : p.t;
const go = h => { location.hash = h; };
const btn = (l, act, a = '', c = '') => `<button type="button" class="b ${c}" data-act="${act}" data-a="${e(a)}">${l}</button>`;
const lnk = (l, h, c = '') => `<a class="b ${c}" href="#${e(h)}">${l}</a>`;
const head = (t, sub = '', b = '') => `<div class="head"><div><h1>${e(t)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="btns">${b}</div></div>`;
const kpis = a => `<div class="kpis">${a.map(([l, v, s]) => `<div><span>${l}</span><div class="num">${v}</div>${s ? `<small>${s}</small>` : ''}</div>`).join('')}</div>`;
const hbars = (rows, f = money) => { const m = Math.max(1, ...rows.map(r => r[1])); return rows.length ? rows.map(([l, v, k]) => `<div class="hb"><span>${e(l)}</span><div><i class="${k || ''}" style="width:${Math.max(0, v / m * 100)}%"></i></div><b>${f(v)}</b></div>`).join('') : '<p class="mut">لا توجد بيانات في الفترة دي</p>'; };
const prog = (v, m, k = '') => `<div class="prog ${k}"><i style="width:${Math.min(100, v / (m || 1) * 100)}%"></i></div>`;
const simple = (h, rows, f = '') => `<div class="scroll"><table class="stack"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${h[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody>${f}</table></div>`;

/* جدول عام ببحث وتبويبات وصفحات وتصدير */
const LISTS = {};
function list(id, o) {
  LISTS[id] = o; const s = st(id); let rows = o.rows;
  const tabs = o.tabs || [], cur = tabs.find(t => t[0] === (s.tab || tabs[0]?.[0]));
  if (cur?.[2]) rows = rows.filter(cur[2]);
  if (s.q && o.q) { const k = norm(s.q); rows = rows.filter(r => norm(o.q(r)).includes(k)); }
  o.out = rows; const n = o.per || 15, pages = Math.max(1, Math.ceil(rows.length / n)); s.p = Math.min(s.p, pages - 1);
  const v = rows.slice(s.p * n, s.p * n + n);
  return `<div class="bar">${o.q ? `<input class="in" type="search" id="q-${id}" data-q="${id}" value="${e(s.q)}" placeholder="${e(o.ph || 'بحث')}" aria-label="بحث">` : ''}
  ${tabs.length ? `<div class="tabs">${tabs.map(t => `<button data-act="tab" data-a="${id}|${t[0]}" aria-pressed="${t === cur}">${t[1]}</button>`).join('')}</div>` : ''}<span class="grow"></span>${rows.length ? btn(self === top ? 'تصدير Excel' : 'نسخ لـ Excel', 'export', id, 's') : ''}</div>
  ${v.length ? `<div class="scroll"><table class="stack"><thead><tr>${o.cols.map(c => `<th>${c[0]}</th>`).join('')}${o.acts ? '<th></th>' : ''}</tr></thead><tbody>${v.map(r => `<tr ${o.click ? o.click(r) : ''}>${o.cols.map(c => `<td data-l="${c[0]}" class="${c[2] ? 'n' : ''}">${c[1](r)}</td>`).join('')}${o.acts ? `<td data-l=""><div class="btns">${o.acts(r)}</div></td>` : ''}</tr>`).join('')}</tbody></table></div>
  <div class="pager">${pages > 1 ? `${btn('السابق', 'pageno', id + '|-1', 's')}<span>صفحة ${s.p + 1} من ${pages}</span>${btn('التالي', 'pageno', id + '|1', 's')}` : ''}<span>${nf(rows.length)} سجل</span></div>` : `<div class="empty">${e(s.q ? 'مفيش نتيجة للبحث ده. جرب كلمة أقصر.' : o.empty || 'مفيش سجلات هنا لسه.')}</div>`}`;
}
const cRow = (act, id) => `data-act="${act}" data-a="${id}"`;
const stripH = h => { const d = document.createElement('div'); d.innerHTML = String(h).replace(/<(small|br|div)/g, ' <$1'); return d.textContent.replace(/\s+/g, ' ').trim(); };
Object.assign(ACT, {
  tab(a) { const [i, t] = a.split('|'); Object.assign(st(i), { tab: t, p: 0 }); render(); },
  pageno(a) { const [i, d] = a.split('|'); st(i).p = Math.max(0, st(i).p + +d); render(); },
  undo() { if (!UNDO) return; DB = JSON.parse(UNDO); UNDO = null; V++; save(); render(); toast('رجعنا زي ما كان'); },
  close() { $('#dlg').close(); },
  async export(id) {
    const o = LISTS[id], rows = [o.cols.map(c => c[0]), ...o.out.map(r => o.cols.map(c => stripH(c[1](r)).replace(/\u200e/g, '').replace(/^(-?[\d,]+) \S+$/, (m, n) => m.endsWith(set('currency')) ? n.replace(/,/g, '') : m)))];
    if (self === top) download(id + '.csv', '\ufeff' + rows.map(r => r.map(c => `"${c.replace(/^[=+@]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
    else await copy(rows.map(r => r.join('\t')).join('\n'), 'اتنسخ. افتح Excel واعمل لصق');
  },
});
function download(n, txt, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
async function copy(txt, m = 'اتنسخ') { try { await navigator.clipboard.writeText(txt); toast(m); } catch { sheet('انسخ النص', `<textarea class="in" style="min-height:240px">${e(txt)}</textarea>`); } }

/* ---------- النوافذ والنماذج ---------- */
let FORM = null;
function sheet(t, body, foot = '') { FORM = null; openD(`<div class="dh"><h2>${e(t)}</h2><button class="ib" data-act="close" aria-label="إغلاق">✕</button></div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ''}`); }
function openD(h) { const d = $('#dlg'); d.innerHTML = h; if (!d.open) d.showModal(); d.scrollTop = 0; }
const opt = (o, v) => o.map(([a, b]) => `<option value="${e(a)}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${e(b)}</option>`).join('');
function field(f, v) {
  const id = 'f-' + f.k, val = v ?? (typeof f.def === 'function' ? f.def() : f.def) ?? '', w = f.w || f.t === 'area' || f.t === 'lines' ? ' w' : '';
  const L = `<span>${e(f.l)}${f.req ? ' *' : ''}</span>`, H = f.h ? `<small>${e(f.h)}</small>` : '';
  if (f.t === 'check') return `<label class="f c${w}"><input type="checkbox" id="${id}" ${val ? 'checked' : ''}><span>${e(f.l)}</span></label>`;
  if (f.t === 'select') return `<label class="f${w}">${L}<select id="${id}">${f.req && !f.none ? '' : `<option value="">${e(f.none || 'بدون')}</option>`}${opt(f.o(), val)}</select>${H}</label>`;
  if (f.t === 'area') return `<label class="f w">${L}<textarea id="${id}">${e(val)}</textarea>${H}</label>`;
  if (f.t === 'client') { const p = get('patients', val); return `<label class="f w">${L}<input id="${id}" list="dl" autocomplete="off" value="${p ? e(`${p.name} · ${p.id}`) : e(f.txt || '')}" placeholder="اكتب الاسم أو الموبايل">${H}<datalist id="dl">${DB.patients.map(p => `<option value="${e(p.name)} · ${p.id}">${e(p.phone)}</option>`).join('')}</datalist></label>`; }
  if (f.t === 'lines') return `<div class="f w lines" id="${id}">${L}${(val.length ? val : [{}]).map(x => lineRow(f, x)).join('')}<div style="display:flex;justify-content:space-between;align-items:center"><button type="button" class="b s" data-act="addline" data-a="${f.k}">سطر جديد</button><b id="${id}-t"></b></div></div>`;
  return `<label class="f${w}">${L}<input id="${id}" type="${f.t || 'text'}" value="${e(val)}" ${f.t === 'number' ? `inputmode="decimal" step="any" min="${f.min ?? 0}"` : ''} ${f.t === 'tel' ? 'dir="ltr" style="text-align:right"' : ''}>${H}</label>`;
}
const lineRow = (f, x) => `<div class="ln"><select aria-label="الصنف">${`<option value="">اختر</option>` + opt(f.o(), x.id)}</select><input type="number" min="0" step="any" value="${x.qty ?? 1}" aria-label="الكمية">${f.noPrice ? '<span></span>' : `<input type="number" min="0" step="any" value="${x.price ?? ''}" aria-label="السعر">`}<button type="button" class="ib" data-act="delline" aria-label="حذف السطر">✕</button></div>`;
function form(o) {
  o.fields = o.fields.filter(Boolean); const v = o.val || {};
  openD(`<form id="frm" novalidate><div class="dh"><h2>${e(o.title)}</h2><button type="button" class="ib" data-act="close" aria-label="إغلاق">✕</button></div><div class="db">${o.note ? `<p class="mut" style="margin-bottom:12px">${o.note}</p>` : ''}<div class="fg">${o.fields.map(f => field(f, v[f.k])).join('')}</div><p class="err" role="alert"></p></div><div class="df"><button class="b p">${e(o.ok || 'حفظ')}</button><button type="button" class="b" data-act="close">إلغاء</button><span class="grow"></span>${o.del && canDel() ? `<button type="button" class="b d" data-act="fdel">حذف</button>` : ''}</div></form>`);
  FORM = o; lineTotals(); o.init?.();
}
const fv = k => $('#f-' + k);
function readForm(o) {
  const v = {};
  for (const f of o.fields) {
    const el = fv(f.k);
    if (f.t === 'check') { v[f.k] = el.checked; continue; }
    if (f.t === 'lines') { v[f.k] = $$('.ln', el).map(r => { const i = $$('input', r); return { id: $('select', r).value, qty: +i[0].value || 0, price: +i[1]?.value || 0 }; }).filter(x => x.id && x.qty > 0); if (f.req && !v[f.k].length) stop('ضيف سطر واحد على الأقل في: ' + f.l); continue; }
    let x = el.value.trim();
    if (f.t === 'client') { v[f.k + 'Txt'] = x; const m = x.match(/· (P\d+)$/); x = m && get('patients', m[1]) ? m[1] : ''; if (f.req && !x && !f.loose) { el.focus(); stop('اختار الاسم من القايمة اللي بتظهر وإنت بتكتب'); } }
    else if (f.req && x === '') { el.focus(); stop('محتاجين: ' + f.l); }
    if (f.t === 'number') { if (x !== '' && (isNaN(+x) || +x < (f.min ?? 0))) { el.focus(); stop('رقم غير صحيح في: ' + f.l); } x = x === '' ? 0 : +x; }
    v[f.k] = x;
  }
  return v;
}
function lineTotals() { if (!FORM) return; for (const f of FORM.fields) if (f.t === 'lines' && !f.noPrice) { const el = fv(f.k); $('#f-' + f.k + '-t').textContent = 'الإجمالي ' + money(sum($$('.ln', el), r => { const i = $$('input', r); return i[0].value * i[1].value; })); } }
ACT.addline = k => { const f = FORM.fields.find(f => f.k === k), r = $$('.ln', fv(k)).pop(); if (r) r.insertAdjacentHTML('afterend', lineRow(f, {})); else $('span', fv(k)).insertAdjacentHTML('afterend', lineRow(f, {})); };
ACT.delline = (a, el) => { el.closest('.ln').remove(); lineTotals(); };
ACT.fdel = () => { const o = FORM; sheet('تأكيد الحذف', `<p>هتحذف: <b>${e(o.delName || o.title)}</b>. تقدر تتراجع مباشرة بعد الحذف.</p>`, btn('احذف', 'fdel2', '', 'p') + btn('إلغاء', 'close')); ACT.fdel2 = () => { o.del(); $('#dlg').close(); }; };
document.addEventListener('submit', ev => { ev.preventDefault(); if (ev.target.id !== 'frm' || !FORM) return; const o = FORM; try { const v = readForm(o); $('#dlg').close(); try { o.submit(v); } catch (x) { $('#dlg').showModal(); throw x; } } catch (x) { if (!x.user) console.error(x); $('.err').textContent = x.user ? x.message : 'حصل خطأ غير متوقع: ' + x.message; $('.err').scrollIntoView({ block: 'nearest' }); } });

/* إدارة بسيطة لأي جدول: إضافة وتعديل وحذف */
function crud(c, one, fields, o = {}) {
  ACT['ed_' + c] = id => { const r = get(c, id); form({ title: (r ? 'تعديل ' : 'إضافة ') + one, fields: fields(r), val: r || o.def?.(), delName: r?.name || r?.title || r?.id,
    submit: v => { commit((r ? 'تعديل ' : 'إضافة ') + one + (v.name ? ': ' + v.name : ''), () => { o.check?.(v, r); if (r) Object.assign(get(c, id), v); else { const n = add(c, { ...o.new?.(v), ...v }); o.after?.(n); } }); },
    del: r && !o.noDel ? () => commit('حذف ' + one, () => { const why = o.used?.(r); if (why) stop(why); DB[c] = DB[c].filter(x => x.id !== id); }) : null }); };
}
const o_ = (c, f = x => x.name) => () => DB[c].filter(x => x.active !== false && x.active !== 0 && inU(x)).map(x => [x.id, f(x)]);
const oU = () => units().map(u => [u.id, u.name]);
const oDoc = () => DB.staff.filter(s => s.type === 'doctor' && s.active && inU(s)).map(s => [s.id, `${s.name} (${unit(s.unit).short})`]);
const oL = a => () => a.map(x => [x, x]);
/* توحيد الكتابة العربية للبحث والمساعد */
const norm = s => String(s ?? '').toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim();

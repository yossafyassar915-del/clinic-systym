/* =====================================================================
   ملف التخصيص: ده الملف اللي بتعدله لكل عميل جديد
   بعد أي تعديل هنا: افتح السيستم > الإعدادات > ابدأ ببيانات تجريبية جديدة
   ===================================================================== */
const CONFIG = {
  key: 'clinic-suite-v1',                 // مفتاح التخزين: غيره لكل عميل عشان البيانات ماتتلخبطش
  name: 'مجموعة عيادات نسمة',
  tagline: 'أسنان، تجميل، علاج طبيعي',
  currency: 'ج.م',
  primary: '#0e6b78',                     // لون السيستم الأساسي
  open: 12, close: 22,                    // ساعات العمل
  maxDiscount: 15,                        // أقصى نسبة خصم من غير موافقة مدير
  lateFine: 50,                           // خصم التأخير لليوم
  pointsPer: 100,                         // كل كام جنيه = نقطة ولاء

  // المسميات: محل ملابس مثلا يخلي client = "عميل" و provider = "بائع"
  terms: { client: 'مريض', clients: 'المرضى', provider: 'طبيب', providers: 'الأطباء', unit: 'عيادة', units: 'العيادات' },

  // الأقسام أو الفروع
  units: [
    { id: 'dental', name: 'عيادة الأسنان', short: 'أسنان', c: 1, rooms: 3 },
    { id: 'beauty', name: 'عيادة التجميل', short: 'تجميل', c: 2, rooms: 2 },
    { id: 'physio', name: 'عيادة العلاج الطبيعي', short: 'علاج طبيعي', c: 3, rooms: 4 },
  ],

  // صفحات مخفية افتراضيا (مثال: ['dental','physio'] لنشاط غير طبي)
  hidden: [],

  // الأدوار وصلاحياتها: '*' = كل الصفحات
  roles: {
    owner:   { name: 'مالك المجموعة', pages: '*', del: 1, boss: 1 },
    manager: { name: 'مدير عيادة', pages: '*', no: ['users', 'setup', 'payroll'], del: 1, boss: 1 },
    desk:    { name: 'استقبال', pages: ['dashboard','assistant','tasks','alerts','leads','followups','surveys','complaints','calendar','appts','queue','patients','patient','packages','loyalty','invoices','invoice','payments','installments','services'] },
    doctor:  { name: 'طبيب', pages: ['dashboard','assistant','tasks','calendar','appts','queue','patients','patient','visits','dental','beauty','physio','rx','labs','packages','services'] },
    finance: { name: 'محاسب', pages: ['dashboard','assistant','tasks','alerts','patients','patient','invoices','invoice','payments','installments','expenses','treasury','insurance','pl','suppliers','purchases','payroll','commissions','reports'], del: 1 },
    store:   { name: 'أمين مخزن', pages: ['dashboard','assistant','tasks','alerts','items','moves','purchases','suppliers','assets'] },
  },
};

/* ===== نسخة معاينة — بيانات تجريبية بالكامل =====
   لا يوجد أي اتصال بحساب حقيقي أو Firestore. البيانات هنا وهمية للعرض فقط. */
(function () {
  var KEY = 'myfinanceassistant56_html_local_v1';
  var D = '2026-12-';

  function perms() { return { accounts: true, transactions: true, budgets: true, goals: true, assets: true, liabilities: true, reports: true, members: true }; }

  var me = { id: 'm-me', name: 'أحمد', email: 'demo@family.test', role: 'owner', firebaseUid: 'demo-uid', allowance: 20000, permissions: perms() };
  var wife = { id: 'm-w', name: 'سارة', email: 'sara@family.test', role: 'زوجة', allowance: 8000, permissions: perms() };
  var son = { id: 'm-s', name: 'يوسف', email: 'youssef@family.test', role: 'ابن', permissions: { accounts: false, transactions: true, budgets: false, goals: true, assets: false, liabilities: false, reports: false, members: false } };
  var girl = { id: 'm-g', name: 'مريم', email: 'mariam@family.test', role: 'ابنة', permissions: { accounts: false, transactions: true, budgets: false, goals: false, assets: false, liabilities: false, reports: false, members: false } };

  var wallets = [
    { id: 'w-cash', name: 'الكاش', kind: 'cash', currency: 'EGP', opening: 6500 },
    { id: 'w-bank', name: 'البنك الأهلي', kind: 'bank', currency: 'EGP', opening: 48200 },
    { id: 'w-inst', name: 'محفظة إنستاباي', kind: 'wallet', currency: 'EGP', opening: 3150 },
    { id: 'w-usd', name: 'مدخرات بالدولار', kind: 'bank', currency: 'USD', opening: 420 },
    { id: 'w-sav', name: 'مدخرات العيلة', kind: 'savings', isSavings: true, currency: 'EGP', opening: 63900 }
  ];

  function tx(id, type, title, category, amount, walletId, date, extra) {
    var o = { id: id, type: type, title: title, category: category, amount: amount, currency: 'EGP', walletId: walletId, date: date, note: '' };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }

  var familyTx = [
    tx('t01', 'income', 'راتب ديسمبر', 'راتب', 24500, 'w-bank', D + '01', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t02', 'expense', 'إيجار الشقة', 'سكن', 6000, 'w-bank', D + '02', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t03', 'expense', 'سوبر ماركت الأسبوع', 'أكل وشرب', 1840, 'w-cash', D + '03', { by: 'sara@family.test', byName: 'سارة' }),
    tx('t04', 'expense', 'بنزين العربية', 'مواصلات', 950, 'w-cash', D + '05', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t05', 'expense', 'فاتورة الكهرباء', 'فواتير', 610, 'w-inst', D + '07', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t06', 'expense', 'مصاريف المدرسة', 'تعليم', 3200, 'w-bank', D + '08', { by: 'sara@family.test', byName: 'سارة' }),
    tx('t07', 'income', 'شغل فريلانس', 'دخل إضافي', 4200, 'w-inst', D + '10', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t08', 'expense', 'دواء الشهر', 'صحة', 780, 'w-cash', D + '11', { by: 'sara@family.test', byName: 'سارة' }),
    tx('t09', 'expense', 'طلبات أكل برّه', 'مطاعم', 640, 'w-inst', D + '12', { by: 'youssef@family.test', byName: 'يوسف' }),
    tx('t10', 'expense', 'هدوم الشتاء', 'ملابس', 2450, 'w-bank', D + '14', { by: 'sara@family.test', byName: 'سارة' }),
    tx('t11', 'expense', 'صيانة التكييف', 'صيانة', 900, 'w-cash', D + '16', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t12', 'expense', 'كورس إنجليزي', 'تعليم', 1500, 'w-inst', D + '18', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t13', 'expense', 'سوبر ماركت', 'أكل وشرب', 1260, 'w-cash', D + '20', { by: 'sara@family.test', byName: 'سارة' }),
    tx('t14', 'income', 'بيع موبايل قديم', 'دخل إضافي', 3000, 'w-cash', D + '21', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t15', 'expense', 'إنترنت المنزل', 'فواتير', 380, 'w-inst', D + '22', { by: 'demo@family.test', byName: 'أحمد' }),
    tx('t16', 'expense', 'خروجة العيلة', 'ترفيه', 720, 'w-cash', D + '24', { by: 'sara@family.test', byName: 'سارة' }),
    tx('t17', 'expense', 'بقالة ونضافه', 'أكل وشرب', 540, 'w-cash', D + '25', { by: 'mariam@family.test', byName: 'مريم' }),
    tx('t18', 'expense', 'صيدلية', 'صحة', 260, 'w-cash', D + '26', { by: 'demo@family.test', byName: 'أحمد' })
  ];

  var family = {
    id: 'family', name: 'عائلة عبدالله', type: 'family', joinCode: 'DEMO24', houseBudget: 9000,
    members: [me, wife, son, girl],
    wallets: wallets,
    transactions: familyTx,
    budgets: [
      { id: 'b1', category: 'أكل وشرب', limit: 6000 },
      { id: 'b2', category: 'مواصلات', limit: 2500 },
      { id: 'b3', category: 'ترفيه', limit: 1500 },
      { id: 'b4', category: 'تعليم', limit: 5000 },
      { id: 'b5', category: 'فواتير', limit: 2200 }
    ],
    bills: [
      { id: 'bl1', name: 'إيجار الشقة', amount: 6000, day: 1, paidMonth: '2026-12' },
      { id: 'bl2', name: 'فاتورة الكهرباء', amount: 610, day: 20, paidMonth: '2026-12' },
      { id: 'bl3', name: 'إنترنت المنزل', amount: 380, day: 22, paidMonth: '2026-12' },
      { id: 'bl4', name: 'اشتراك النادي', amount: 900, day: 28, paidMonth: '' },
      { id: 'bl5', name: 'قسط التأمين', amount: 1250, day: 30, paidMonth: '' }
    ],
    goals: [
      { id: 'g1', name: 'عمرة العيلة', target: 60000, saved: 21500 },
      { id: 'g2', name: 'لابتوب جديد', target: 35000, saved: 12400 },
      { id: 'g3', name: 'طوارئ ٣ شهور', target: 45000, saved: 30000 }
    ],
    assets: [
      { id: 'a1', name: 'سبائك ذهب ٢١', type: 'gold', kind: 'gold', karat: 21, value: 96000, cost: 78000 },
      { id: 'a2', name: 'أرض ٦ أكتوبر', type: 'land', value: 850000, cost: 620000 },
      { id: 'a3', name: 'عربية تويوتا', type: 'car', value: 420000, cost: 480000 },
      { id: 'a4', name: 'مدخرات بالدولار', type: 'cash', value: 21000, cost: 19000 }
    ],
    liabilities: [
      { id: 'l1', name: 'قرض العربية', balance: 120000, due: '2027-06-01' },
      { id: 'l2', name: 'تقسيط التكييف', balance: 8600, due: '2027-02-01' }
    ],
    chat: [
      { id: 'c1', who: 'sara@family.test', name: 'سارة', text: 'جبت حاجات البيت النهاردة، سجلتها في الأكل والشرب 👍', ts: '2026-12-25T18:20:00' },
      { id: 'c2', who: 'demo@family.test', name: 'أحمد', text: 'تمام. فاضل النادي والقسط آخر الشهر.', ts: '2026-12-25T18:31:00' },
      { id: 'c3', who: 'youssef@family.test', name: 'يوسف', text: 'أنا صرفت ٦٤٠ على الأكل برّه، مسجلها.', ts: '2026-12-25T19:02:00' },
      { id: 'c4', who: 'demo@family.test', name: 'أحمد', text: 'خدت بالك من ميزانية الترفيه؟ خلصنا ٧٠٪ منها.', ts: '2026-12-25T19:10:00' },
      { id: 'c5', who: 'mariam@family.test', name: 'مريم', text: 'ممكن نزوّد ميزانية الأكل شوية؟', ts: '2026-12-26T10:15:00' },
      { id: 'c6', who: 'sara@family.test', name: 'سارة', text: 'أنا معاها، الأسعار زادت فعلاً.', ts: '2026-12-26T10:22:00' }
    ],
    statuses: [],
    groups: []
  };

  var personal = {
    id: 'personal', name: 'مساحتي الشخصية', type: 'personal', joinCode: 'PERS09',
    members: [me],
    wallets: [{ id: 'w-p', name: 'محفظتي', kind: 'cash', currency: 'EGP', opening: 2800 }],
    transactions: [
      tx('p1', 'expense', 'قهوة', 'مطاعم', 65, 'w-p', D + '24'),
      tx('p2', 'income', 'مصروف شخصي', 'دخل إضافي', 1500, 'w-p', D + '22')
    ],
    budgets: [{ id: 'pb1', category: 'مطاعم', limit: 800 }],
    bills: [], goals: [{ id: 'pg1', name: 'ساعة جديدة', target: 12000, saved: 3500 }],
    assets: [], liabilities: [], chat: [], statuses: [], groups: []
  };

  var DB = {
    version: 1,
    activeSpace: 'family',
    spaces: [personal, family],
    settings: {
      theme: 'light', language: 'ar', baseCurrency: 'EGP',
      rates: { USD: 50, EUR: 54, SAR: 13.3, AED: 13.6, GBP: 64 },
      gold21: 4300, silverGram: 55, ratesUpdatedAt: Date.now()
    },
    profile: { name: 'أحمد', email: 'demo@family.test', status: 'نسخة معاينة' },
    notifications: [
      { id: 'n1', text: 'فاتورة النادي مستحقة يوم ٢٨', read: false, ts: Date.now() - 3600e3 },
      { id: 'n2', text: 'ميزانية الترفيه وصلت ٧٠٪', read: true, ts: Date.now() - 86400e3 }
    ],
    directChats: [],
    alarms: []
  };

  try { localStorage.setItem(KEY, JSON.stringify(DB)); localStorage.setItem('onb_done', '1'); } catch (e) {}
  window.__DEMO__ = true;
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.register) {
      navigator.serviceWorker.register = function () { return Promise.reject(new Error('demo')); };
    }
  } catch (e) {}
})();

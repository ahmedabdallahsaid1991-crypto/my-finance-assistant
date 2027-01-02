// اختبارات حسابات الفلوس في My Finance Assistant
// التشغيل: node tools/test.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const F = require('../js/mfa-finance.js');

let pass = 0, fail = 0;
function eq(name, got, want, eps) {
  const ok = (typeof want === 'number' && typeof got === 'number' && eps !== undefined)
    ? Math.abs(got - want) <= eps
    : JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; } else { fail++; console.log('FAIL:', name, '\n  got :', JSON.stringify(got), '\n  want:', JSON.stringify(want)); }
}

const R = { USD: 50, EUR: 54, SAR: 13.3 };

// ---- rate ----
eq('rate EGP = 1 حتى لو الأسعار فيها رقم', F.rate({ EGP: 99 }, 'EGP'), 1);
eq('rate USD', F.rate(R, 'USD'), 50);
eq('rate عملة مش موجودة = 1', F.rate(R, 'JPY'), 1);
eq('rate بدون أسعار = 1', F.rate(null, 'USD'), 1);
eq('rate سعر غلط (صفر) = 1', F.rate({ USD: 0 }, 'USD'), 1);

// ---- convert ----
eq('تحويل نفس العملة', F.convert(300, 'EGP', 'EGP', R), 300);
eq('دولار لجنيه', F.convert(10, 'USD', 'EGP', R), 500);
eq('جنيه لدولار', F.convert(500, 'EGP', 'USD', R), 10);
eq('دولار لريال', F.convert(10, 'USD', 'SAR', R), 10 * 50 / 13.3, 1e-9);
eq('مبلغ نص', F.convert('12.5', 'USD', 'EGP', R), 625);
eq('مبلغ غلط = صفر', F.convert('abc', 'USD', 'EGP', R), 0);
eq('undefined = صفر', F.convert(undefined, 'USD', 'EGP', R), 0);
eq('بدون to = العملة الأساسية (جنيه)', F.convert(2, 'USD', undefined, R), 100);

// ---- walletBalance ----
const W1 = { id: 'w1', opening: 1000 }, W2 = { id: 'w2', opening: 200 }, W3 = { id: 'w3', opening: 0 };
const sp = {
  wallets: [W1, W2, W3],
  transactions: [
    { id: 't1', type: 'income', amount: 500, walletId: 'w1' },
    { id: 't2', type: 'expense', amount: 150, walletId: 'w1' },
    { id: 't3', type: 'transfer', amount: 300, walletId: 'w1', toWalletId: 'w2' },
    { id: 't4', type: 'expense', amount: 50, walletId: 'w2' },
    { id: 't5', type: 'income', amount: 200, walletId: 'w1', currency: 'USD' },
    { id: 't6', type: 'transfer', amount: 100, walletId: 'w2', toWalletId: 'w3' },
    { id: 't7', type: 'transfer', amount: 25, walletId: 'w3', toWalletId: 'w1' }
  ]
};
eq('رصيد محفظة: افتتاحي + دخل - مصروف + تحويلات', F.walletBalance(sp, W1), 1000 + 500 - 150 - 300 + 200 + 25);
eq('رصيد محفظة 2', F.walletBalance(sp, W2), 200 + 300 - 50 - 100);
eq('رصيد محفظة 3', F.walletBalance(sp, W3), 0 + 100 - 25);
eq('مجموع أرصدة المحافظ ثابت مع التحويلات (رقمياً)', F.walletBalance(sp, W1) + F.walletBalance(sp, W2) + F.walletBalance(sp, W3), 1000 + 200 + 500 - 150 - 50 + 200);
eq('محفظة فاضية', F.walletBalance(sp, { id: 'none' }), 0);
eq('بدون محفظة = صفر', F.walletBalance(sp, null), 0);

// ---- totals ----
const tx = [
  { type: 'income', amount: 1000, currency: 'EGP', date: '2026-12-05' },
  { type: 'income', amount: 10, currency: 'USD', date: '2026-12-06' },
  { type: 'expense', amount: 200, currency: 'EGP', date: '2026-12-05' },
  { type: 'expense', amount: 2, currency: 'USD', date: '2026-12-07' },
  { type: 'transfer', amount: 500, currency: 'EGP', date: '2026-12-05' },
  { type: 'expense', amount: 75, date: '2026-11-30' },
  { type: 'expense', amount: 30, currency: 'EGP', date: '2026-12-07' },
  { type: 'income', amount: 999, currency: 'EGP' }
];
eq('كل الفترات: التحويل مش دخل ولا مصروف', F.totals(tx, { rates: R, base: 'EGP' }), { income: 1000 + 500 + 999, expense: 200 + 100 + 75 + 30 });
eq('شهر 2026-12', F.totals(tx, { period: 'month', month: '2026-12', rates: R, base: 'EGP' }), { income: 1500, expense: 330 });
eq('شهر 2026-11', F.totals(tx, { period: 'month', month: '2026-11', rates: R, base: 'EGP' }), { income: 0, expense: 75 });
eq('يوم 2026-12-07', F.totals(tx, { period: 'today', today: '2026-12-07', rates: R, base: 'EGP' }), { income: 0, expense: 130 });
eq('قائمة فاضية', F.totals([], { rates: R, base: 'EGP' }), { income: 0, expense: 0 });
eq('حركات فيها null', F.totals([null, { type: 'income', amount: 5, date: '2026-12-01' }], { rates: R, base: 'EGP' }), { income: 5, expense: 0 });
eq('عملة أساسية مختلفة', F.totals([{ type: 'expense', amount: 100, currency: 'EGP', date: '2026-12-01' }], { rates: R, base: 'USD' }), { income: 0, expense: 2 });

// ---- totalBase ----
const sp2 = {
  wallets: [
    { id: 'a', currency: 'EGP', opening: 1000 },
    { id: 'b', currency: 'USD', opening: 20 },
    { id: 'c', currency: 'SAR', opening: 0 }
  ],
  transactions: [
    { type: 'income', amount: 1000, walletId: 'a' },
    { type: 'transfer', amount: 500, walletId: 'a', toWalletId: 'c' },
    { type: 'expense', amount: 10, walletId: 'b' }
  ]
};
eq('إجمالي الثروة بالجنيه', F.totalBase(sp2, R, 'EGP'), (2000 - 500) + 10 * 50 + 500 * 13.3, 1e-6);
eq('إجمالي بدون محافظ', F.totalBase({ wallets: [] }, R, 'EGP'), 0);

// ---- budgetSpent ----
const bt = {
  transactions: [
    { type: 'expense', category: 'أكل', amount: 100, currency: 'EGP', date: '2026-12-02' },
    { type: 'expense', category: 'أكل', amount: 4, currency: 'USD', date: '2026-12-09' },
    { type: 'expense', category: 'أكل', amount: 50, currency: 'EGP', date: '2026-11-29' },
    { type: 'expense', category: 'مواصلات', amount: 80, currency: 'EGP', date: '2026-12-03' },
    { type: 'income', category: 'أكل', amount: 900, currency: 'EGP', date: '2026-12-04' },
    { type: 'transfer', category: 'أكل', amount: 300, currency: 'EGP', date: '2026-12-05' },
    { type: 'expense', category: 'أكل', amount: 10, currency: 'EGP' }
  ]
};
eq('مصروف الميزانية: تصنيف + شهر + تحويل عملة', F.budgetSpent(bt, 'أكل', '2026-12', R, 'EGP'), 300);
eq('مصروف الميزانية شهر تاني', F.budgetSpent(bt, 'أكل', '2026-11', R, 'EGP'), 50);
eq('مصروف الميزانية تصنيف مش موجود', F.budgetSpent(bt, 'صحة', '2026-12', R, 'EGP'), 0);
eq('مصروف الميزانية بعملة أساسية تانية', F.budgetSpent(bt, 'أكل', '2026-12', R, 'USD'), 6);

// ---- budgetPct ----
eq('نسبة الميزانية', F.budgetPct(1000, 400), 40);
eq('نسبة الميزانية فوق الحد', F.budgetPct(1000, 1200), 120);
eq('نسبة الميزانية الحد صفر ومفيش مصروف', F.budgetPct(0, 0), 0);
eq('نسبة الميزانية الحد صفر وفيه مصروف', F.budgetPct(0, 50), 100);

// ---- dailyAllowance ----
eq('المسموح اليومي: الفاضل على الأيام', F.dailyAllowance(3000, 500, 1000, 10), { left: 1500, daily: 150 });
eq('المسموح اليومي: كسر بيتقص', F.dailyAllowance(1000, 0, 0, 3), { left: 1000, daily: 333 });
eq('المسموح اليومي: خلص خلاص', F.dailyAllowance(1000, 900, 500, 10), { left: -400, daily: 0 });
eq('المسموح اليومي: مفيش ميزانية', F.dailyAllowance(0, 100, 0, 10), { left: -100, daily: null });
eq('المسموح اليومي: أيام صفر تتحسب يوم', F.dailyAllowance(100, 0, 0, 0), { left: 100, daily: 100 });

// ================= حسابات التقارير والتخطيط والمساعد الذكي =================
const I = require('../js/mfa-insights.js');

// ---- بيانات تجريبية ----
const space = {
  wallets: [{ id: 'w1', currency: 'EGP', opening: 2000 }],
  transactions: [
    { type: 'income', amount: 5000, currency: 'EGP', date: '2026-12-01', category: 'راتب', title: 'راتب', walletId: 'w1' },
    { type: 'expense', amount: 300, currency: 'EGP', date: '2026-12-02', category: 'أكل', title: 'سوبر', walletId: 'w1' },
    { type: 'expense', amount: 10, currency: 'USD', date: '2026-12-03', category: 'أكل', title: 'مطعم', walletId: 'w1' },
    { type: 'expense', amount: 200, currency: 'EGP', date: '2026-12-04', category: 'مواصلات', title: 'تاكسي', walletId: 'w1' },
    { type: 'expense', amount: 150, currency: 'EGP', date: '2026-12-05', category: 'مواصلات', title: 'مترو', walletId: 'w1' },
    { type: 'expense', amount: 50, currency: 'EGP', date: '2026-12-06', category: 'ترفيه', title: 'سينما', walletId: 'w1' },
    { type: 'transfer', amount: 1000, currency: 'EGP', date: '2026-12-07', category: 'أكل', title: 'تحويل', walletId: 'w1' },
    { type: 'income', amount: 2000, currency: 'EGP', date: '2026-11-01', category: 'راتب', walletId: 'w1' },
    { type: 'expense', amount: 400, currency: 'EGP', date: '2026-11-20', category: 'أكل', title: 'بقالة', walletId: 'w1' },
    { type: 'expense', amount: 100, currency: 'EGP', date: '2026-10-10', category: 'أكل', title: 'خضار', walletId: 'w1' },
    null,
    { type: 'expense', amount: 999, currency: 'EGP', category: 'أكل' }
  ],
  budgets: [
    { category: 'أكل', limit: 700 },
    { category: 'مواصلات', limit: 1000 },
    { category: 'ترفيه', limit: 100 },
    { category: 'صحة', limit: 0 }
  ]
};

// ---- monthReport ----
const mr = I.monthReport(space, '2026-12', R, 'EGP');
eq('تقرير الشهر: الدخل', mr.income, 5000);
eq('تقرير الشهر: المصروف (بتحويل العملة ومن غير التحويلات وبدون تاريخ)', mr.expense, 300 + 500 + 200 + 150 + 50);
eq('تقرير الشهر: الصافي', mr.net, 5000 - 1200);
eq('تقرير الشهر: أعلى تصنيف', mr.top[0], { category: 'أكل', amount: 800 });
eq('تقرير الشهر: ترتيب أعلى 3 تصنيفات', mr.top.map(c => c.category), ['أكل', 'مواصلات', 'ترفيه']);
eq('تقرير الشهر: أكبر مصروف', mr.biggest, { amount: 500, title: 'مطعم' });
eq('تقرير الشهر: الميزانيات اللي اتخطّت الحد', mr.overBudgets, [{ category: 'أكل', spent: 800, limit: 700 }]);
eq('تقرير الشهر: شهر مفيهوش حركات = null', I.monthReport(space, '2026-09', R, 'EGP'), null);
eq('تقرير الشهر: مساحة فاضية = null', I.monthReport({}, '2026-12', R, 'EGP'), null);
eq('تقرير الشهر: شهر 2026-11', { inc: I.monthReport(space, '2026-11', R, 'EGP').income, exp: I.monthReport(space, '2026-11', R, 'EGP').expense }, { inc: 2000, exp: 400 });
eq('تقرير الشهر: عملة أساسية USD', I.monthReport(space, '2026-12', R, 'USD').expense, (300 + 500 + 200 + 150 + 50) / 50);
eq('تقرير الشهر: من غير ميزانيات', I.monthReport({ transactions: space.transactions }, '2026-12', R, 'EGP').overBudgets, []);

// ---- budgetLines ----
const bl = I.budgetLines(space, '2026-12', R, 'EGP');
eq('أسطر الميزانيات: عدد', bl.length, 4);
eq('أسطر الميزانيات: أكل فوق الحد', bl[0], { category: 'أكل', spent: 800, limit: 700, pct: 114, flag: 'over' });
eq('أسطر الميزانيات: مواصلات تمام', bl[1], { category: 'مواصلات', spent: 350, limit: 1000, pct: 35, flag: 'ok' });
eq('أسطر الميزانيات: ترفيه في النص', bl[2], { category: 'ترفيه', spent: 50, limit: 100, pct: 50, flag: 'mid' });
eq('أسطر الميزانيات: حد صفر', bl[3], { category: 'صحة', spent: 0, limit: 0, pct: 0, flag: 'ok' });
eq('أسطر الميزانيات: قربت تخلص (80%)', I.budgetLines({ transactions: space.transactions, budgets: [{ category: 'أكل', limit: 1000 }] }, '2026-12', R, 'EGP')[0].flag, 'near');
eq('أسطر الميزانيات: من غير ميزانيات', I.budgetLines({}, '2026-12', R, 'EGP'), []);

// ---- goalLines ----
const gl = I.goalLines([{ name: 'سيارة', saved: 300, target: 1200 }, { name: 'بدون هدف', saved: 50 }, { name: 'هدف صفر', target: 0 }]);
eq('أسطر الأهداف: نسبة هدف', gl[0], { name: 'سيارة', saved: 300, target: 1200, pct: 25 });
eq('أسطر الأهداف: بدون هدف', gl[1], { name: 'بدون هدف', saved: 50, target: 0, pct: 0 });
eq('أسطر الأهداف: هدف صفر', gl[2], { name: 'هدف صفر', saved: 0, target: 0, pct: 0 });
eq('أسطر الأهداف: فاضية', I.goalLines(null), []);

// ---- prevMonthKey / compareMonths ----
eq('الشهر اللي فات: شهر عادي', I.prevMonthKey('2026-12'), '2026-11');
eq('الشهر اللي فات: يناير يرجع لسنة قبلها', I.prevMonthKey('2026-01'), '2025-12');
const cm = I.compareMonths(space.transactions, '2026-12', R, 'EGP');
eq('مقارنة الشهرين: الشهر الحالي', cm.current, { income: 5000, expense: 1200 });
eq('مقارنة الشهرين: الشهر اللي فات', cm.prev, { income: 2000, expense: 400 });
eq('مقارنة الشهرين: فرق الدخل', cm.incomeDelta, 3000);
eq('مقارنة الشهرين: فرق المصروف', cm.expenseDelta, 800);
eq('مقارنة الشهرين: أسماء الشهور', [cm.currentMonth, cm.prevMonth], ['2026-12', '2026-11']);
eq('مقارنة الشهرين: سنة جديدة', I.compareMonths(space.transactions, '2026-01', R, 'EGP').prevMonth, '2025-12');

// ---- summary ----
const space3 = {
  wallets: [{ id: 'a', currency: 'EGP', opening: 1000 }],
  transactions: [
    { type: 'income', amount: 500, currency: 'EGP', date: '2026-12-01', walletId: 'a' },
    { type: 'expense', amount: 200, currency: 'EGP', date: '2026-12-02', walletId: 'a' }
  ],
  assets: [{ value: 5000 }, { value: 200 }],
  liabilities: [{ balance: 700 }]
};
eq('ملخص الشهر: الأرقام', I.summary(space3, '2026-12', R, 'EGP'), { income: 500, expense: 200, net: 300, wallets: 1300, wealth: 5800, debts: 700 });
eq('ملخص الشهر: من غير بيانات', I.summary({}, '2026-12', R, 'EGP'), { income: 0, expense: 0, net: 0, wallets: 0, wealth: 0, debts: 0 });
eq('ملخص الشهر: شهر مفيهوش حركات', I.summary(space3, '2026-09', R, 'EGP').net, 0);

// ---- emergencyTarget ----
const emSpace = {
  transactions: [
    { type: 'expense', amount: 600, currency: 'EGP', date: '2026-10-05' },
    { type: 'expense', amount: 900, currency: 'EGP', date: '2026-11-10' },
    { type: 'expense', amount: 300, currency: 'EGP', date: '2026-12-01' },
    { type: 'expense', amount: 10, currency: 'USD', date: '2026-12-02' },
    { type: 'transfer', amount: 5000, currency: 'EGP', date: '2026-12-03' },
    { type: 'income', amount: 9999, currency: 'EGP', date: '2026-12-04' }
  ]
};
const em = I.emergencyTarget(emSpace, R, 'EGP');
eq('صندوق الطوارئ: متوسط آخر 3 شهور بعد التحويل', em.avg, (600 + 900 + 800) / 3, 1e-9);
eq('صندوق الطوارئ: الهدف الافتراضي (6 شهور)', em.target, 4600);
eq('صندوق الطوارئ: المدخر والنسبة', [em.saved, em.pct], [0, 0]);
eq('صندوق الطوارئ: شهور مخصصة ومكتمل', (function(){ var x = I.emergencyTarget({ transactions: emSpace.transactions, emergencyFund: { months: 3, saved: 2300 } }, R, 'EGP'); return [x.months, x.target, x.pct]; })(), [3, 2300, 100]);
eq('صندوق الطوارئ: من غير مصاريف', I.emergencyTarget({}, R, 'EGP'), { avg: 0, months: 6, target: 0, saved: 0, pct: 0 });
eq('صندوق الطوارئ: عملة أساسية USD', I.emergencyTarget({ transactions: [{ type: 'expense', amount: 100, currency: 'EGP', date: '2026-12-01' }], emergencyFund: { months: 4, saved: 2 } }, R, 'USD').target, 8);

// ---- التخطيط ----
eq('خطة السنة: توفير', I.yearPlan(15000, 10000, 36000), { monthly: 5000, yearly: 24000 });
eq('خطة السنة: عجز', I.yearPlan(10000, 12000, 12000), { monthly: -2000, yearly: -36000 });
eq('خطة السنة: مدخلات نص', I.yearPlan('15000', '10000', '36000'), { monthly: 5000, yearly: 24000 });
eq('خطة السنة: من غير مدخلات', I.yearPlan(), { monthly: 0, yearly: 0 });
eq('قيمة الذهب: جرامات × سعر', I.goldValue(10, 4200.5), 42005);
eq('قيمة الذهب: كسر', I.goldValue('2.5', 4000), 10000);
eq('قيمة الذهب: صفر', I.goldValue(null, 4000), 0);
eq('الادخار الشهري لهدف', I.savingsPerMonth(100000, 0, 24), 100000 / 24, 1e-9);
eq('الادخار الشهري: مدخر جزء من الهدف', I.savingsPerMonth(100000, 40000, 12), 5000);
eq('الادخار الشهري: الهدف اكتمل = صفر', I.savingsPerMonth(50000, 60000, 12), 0);
eq('الادخار الشهري: مدة صفر = null', I.savingsPerMonth(100000, 0, 0), null);
eq('الادخار الشهري: مدة سالبة = null', I.savingsPerMonth(100000, 0, -3), null);
eq('قاعدة 50/30/20', I.rule502030(10000), { needs: 5000, wants: 3000, savings: 2000 });
eq('قاعدة 50/30/20: دخل صفر', I.rule502030(), { needs: 0, wants: 0, savings: 0 });
eq('حد القسط: 30% من 15000', I.installmentCap(15000, 30), 4500);
eq('حد القسط: نص', I.installmentCap('5000', '20'), 1000);
eq('حد القسط: دخل صفر', I.installmentCap(0, 30), 0);

// ---- المساعد الذكي: قراءة أمر المصروف ----
eq('المساعد: صرفت 200 أكل', I.classifyExpense('صرفت 200 أكل'), { amount: 200, category: 'أكل' });
eq('المساعد: اكل بدون همزة', I.classifyExpense('صرفت 80 اكل'), { amount: 80, category: 'أكل' });
eq('المساعد: مواصلات', I.classifyExpense('صرفت 150 مواصلات'), { amount: 150, category: 'مواصلات' });
eq('المساعد: قهوة', I.classifyExpense('قهوة 60'), { amount: 60, category: 'قهوة' });
eq('المساعد: شاي', I.classifyExpense('شاي 25'), { amount: 25, category: 'قهوة' });
eq('المساعد: سوبر ماركت', I.classifyExpense('سوبر 450'), { amount: 450, category: 'سوبر ماركت' });
eq('المساعد: علاج', I.classifyExpense('دواء 90'), { amount: 90, category: 'علاج' });
eq('المساعد: وقود', I.classifyExpense('بنزين 300'), { amount: 300, category: 'وقود' });
eq('المساعد: تصنيف افتراضي', I.classifyExpense('صرفت 75 حاجة'), { amount: 75, category: 'عام' });
eq('المساعد: فاصلة في المبلغ', I.classifyExpense('صرفت 1,250 أكل'), { amount: 1250, category: 'أكل' });
eq('المساعد: بدون رقم', I.classifyExpense('صرفت أكل'), { amount: 0, category: 'أكل' });
eq('المساعد: نص فاضي', I.classifyExpense(''), { amount: 0, category: 'عام' });

// ---- المساعد الذكي: النصائح ----
const tips1 = I.tips(space, '2026-12', R, 'EGP');
eq('نصائح: الترتيب', tips1.map(x => x.type), ['top', 'budget', 'surplus']);
eq('نصائح: أعلى تصنيف', tips1[0], { type: 'top', category: 'أكل', amount: 800 });
eq('نصائح: ميزانية قربت تخلص', tips1[1], { type: 'budget', category: 'أكل', pct: 114 });
eq('نصائح: فايض', tips1[2], { type: 'surplus', diff: 3800 });
const tips2 = I.tips({ transactions: [{ type: 'expense', amount: 500, currency: 'EGP', date: '2026-12-01', category: 'أكل' }, { type: 'income', amount: 100, currency: 'EGP', date: '2026-12-02' }] }, '2026-12', R, 'EGP');
eq('نصائح: عجز', tips2.map(x => x.type), ['top', 'deficit']);
eq('نصائح: قيمة العجز', tips2[1], { type: 'deficit', diff: 400 });
eq('نصائح: ميزانية عند 80% بالظبط', I.tips({ transactions: [{ type: 'expense', amount: 800, currency: 'EGP', date: '2026-12-01', category: 'أكل' }], budgets: [{ category: 'أكل', limit: 1000 }] }, '2026-12', R, 'EGP').map(x => x.type), ['top', 'budget']);
eq('نصائح: مفيش بيانات = مستقر', I.tips({}, '2026-12', R, 'EGP'), [{ type: 'stable' }]);
eq('نصائح: شهر تاني ما بيتحسبش', I.tips({ transactions: [{ type: 'expense', amount: 500, currency: 'EGP', date: '2026-11-01' }] }, '2026-12', R, 'EGP'), [{ type: 'stable' }]);

// ---- mfa-errors.js (تسجيل أخطاء محلي) ----
const __errStore = {};
global.localStorage = {
  getItem: function (k) { return (k in __errStore) ? __errStore[k] : null; },
  setItem: function (k, v) { __errStore[k] = String(v); },
  removeItem: function (k) { delete __errStore[k]; }
};
const E = require('../js/mfa-errors.js');
eq('أخطاء: list افتراضياً فاضية', E.list(), []);
E.report('error', 'boom', { source: 'a.js', line: 10, col: 2, stack: 's' });
eq('أخطاء: بعد report واحد', E.list().length, 1);
eq('أخطاء: رسالة محفوظة', E.list()[0].m, 'boom');
eq('أخطاء: kind محفوظ', E.list()[0].k, 'error');
E.clear();
eq('أخطاء: بعد clear فاضية', E.list().length, 0);
// MAX = 50
for (var i = 0; i < 60; i++) E.report('manual', 'msg' + i);
eq('أخطاء: حد 50', E.list().length, 50);
eq('أخطاء: آخر رسالة هي الأحدث', E.list()[49].m, 'msg59');

console.log(pass + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);

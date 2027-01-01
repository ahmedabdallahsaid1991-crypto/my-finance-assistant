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

console.log(pass + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);

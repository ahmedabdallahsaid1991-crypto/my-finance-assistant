/* My Finance Assistant — حسابات الفلوس النقية (من غير DOM ولا Firebase)
   كل الدوال هنا بتاخد البيانات كمعاملات وترجّع أرقام. التطبيق بينده عليها
   من app-core.js، والاختبارات في tools/test.mjs بتفحصها لوحدها. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MfaFinance = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  /* سعر العملة مقابل الجنيه. EGP = 1، وأي عملة مش موجودة أو غلط = 1. */
  function rate(rates, code) {
    if (code === 'EGP') return 1;
    return Number(rates && rates[code]) || 1;
  }

  /* تحويل مبلغ من عملة لعملة. العملة الافتراضية = الأساسية (EGP). */
  function convert(amount, from, to, rates) {
    to = to || 'EGP';
    return num(amount) * rate(rates, from) / rate(rates, to);
  }

  /* رصيد محفظة: الافتتاحي + الدخل − المصروف + التحويلات الداخلة − الخارجة. */
  function walletBalance(space, w) {
    if (!w) return 0;
    var txs = (space && space.transactions) || [];
    var opening = num(w.opening), changes = 0, incoming = 0, outgoing = 0;
    txs.forEach(function (t) {
      if (!t) return;
      if (t.walletId === w.id && t.type !== 'transfer') {
        changes += t.type === 'income' ? num(t.amount) : -num(t.amount);
      }
      if (t.type === 'transfer' && t.toWalletId === w.id) incoming += num(t.amount);
      if (t.type === 'transfer' && t.walletId === w.id) outgoing += num(t.amount);
    });
    return opening + changes + incoming - outgoing;
  }

  /* إجمالي الدخل والمصروف بالعملة الأساسية.
     period: 'all' | 'month' | 'today'. التحويلات مش دخل ولا مصروف. */
  function totals(transactions, opts) {
    opts = opts || {};
    var period = opts.period || 'all';
    var rates = opts.rates || {};
    var base = opts.base || 'EGP';
    var list = (transactions || []).filter(function (t) { return t && !t.transfer; });
    if (period === 'month') {
      var m = String(opts.month || '').slice(0, 7);
      list = list.filter(function (t) { return String(t.date || '').slice(0, 7) === m; });
    } else if (period === 'today') {
      list = list.filter(function (t) { return t.date === opts.today; });
    }
    var income = 0, expense = 0;
    list.forEach(function (t) {
      var v = convert(t.amount, t.currency, base, rates);
      if (t.type === 'income') income += v;
      else if (t.type === 'expense') expense += v;
    });
    return { income: income, expense: expense };
  }

  /* مجموع أرصدة كل المحافظ بالعملة الأساسية. */
  function totalBase(space, rates, base) {
    var wallets = (space && space.wallets) || [];
    var sum = 0;
    wallets.forEach(function (w) {
      sum += convert(walletBalance(space, w), w && w.currency, base || 'EGP', rates);
    });
    return sum;
  }

  /* المصروف على تصنيف في شهر معين (YYYY-MM) بالعملة الأساسية.
     المصروفات بس، من غير التحويلات. */
  function budgetSpent(space, category, month, rates, base) {
    var txs = (space && space.transactions) || [];
    var m = String(month || '');
    var sum = 0;
    txs.forEach(function (t) {
      if (!t || t.type !== 'expense' || t.transfer) return;
      if (t.category !== category) return;
      if (String(t.date || '').indexOf(m) !== 0) return;
      sum += convert(t.amount, t.currency, base || 'EGP', rates);
    });
    return sum;
  }

  /* نسبة استهلاك الميزانية. الحد صفر: 100% لو فيه مصروف، وغير كده 0%. */
  function budgetPct(limit, spent) {
    limit = num(limit); spent = num(spent);
    if (limit > 0) return spent / limit * 100;
    return spent ? 100 : 0;
  }

  /* المسموح صرفه في اليوم: الفاضل من الميزانية بعد المصروف والمحجوز للفواتير ÷ الأيام. */
  function dailyAllowance(allowance, spent, reserve, days) {
    var allow = num(allowance), d = Math.max(1, num(days) || 1);
    var left = allow - num(spent) - num(reserve);
    return {
      left: left,
      daily: allow > 0 ? Math.max(0, Math.floor(left / d)) : null
    };
  }

  return {
    rate: rate,
    convert: convert,
    walletBalance: walletBalance,
    totals: totals,
    totalBase: totalBase,
    budgetSpent: budgetSpent,
    budgetPct: budgetPct,
    dailyAllowance: dailyAllowance
  };
});

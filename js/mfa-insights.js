/* My Finance Assistant — حسابات التقارير والتخطيط والمساعد الذكي (من غير DOM ولا Firebase)
   كل الدوال هنا بتاخد البيانات كمعاملات وترجّع أرقام أو كائنات. التطبيق بينده عليها
   من app-core.js وapp-main.js، والاختبارات في tools/test.mjs بتفحصها لوحدها. */
(function (root, factory) {
  var F = (typeof module === 'object' && module.exports) ? require('./mfa-finance.js') : root.MfaFinance;
  var api = factory(F);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MfaInsights = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (F) {
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function conv(amount, currency, rates, base) {
    return F.convert(amount, currency, base || 'EGP', rates || {});
  }

  /* ---------- 1) التقارير ---------- */

  /* تقرير شهر (YYYY-MM): الدخل والمصروف والصافي وأعلى التصنيفات وأكبر مصروف
     والميزانيات اللي اتخطّت حدّها. بيرجّع null لو مفيش حركات في الشهر. */
  function monthReport(space, key, rates, base) {
    var txs = (space && space.transactions) || [];
    var tx = txs.filter(function (t) {
      return t && !t.transfer && (t.type === 'income' || t.type === 'expense') &&
        String(t.date || '').slice(0, 7) === key;
    });
    if (!tx.length) return null;
    var inc = 0, exp = 0, cats = {}, big = null;
    tx.forEach(function (t) {
      var v = conv(t.amount, t.currency, rates, base);
      if (t.type === 'income') { inc += v; return; }
      exp += v;
      var c = t.category || 'أخرى';
      cats[c] = (cats[c] || 0) + v;
      if (!big || v > big.amount) big = { amount: v, title: t.title || c };
    });
    var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; })
      .slice(0, 3).map(function (c) { return { category: c, amount: cats[c] }; });
    var over = [];
    ((space && space.budgets) || []).forEach(function (b) {
      var lim = num(b && b.limit);
      if (!(lim > 0) || !b.category) return;
      var sp = cats[b.category] || 0;
      if (sp > lim) over.push({ category: b.category, spent: sp, limit: lim });
    });
    return {
      key: key, income: inc, expense: exp, net: inc - exp,
      cats: cats, top: top, biggest: big, overBudgets: over
    };
  }

  /* تقرير الشهر كملف CSV يفتح على إكسل. بيرجّع نص فاضي لو مفيش تقرير. */
  function reportCsv(r, key, base) {
    if (!r) return '';
    function q(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
    function r2(v) { return Math.round(num(v) * 100) / 100; }
    var rows = [];
    rows.push(['تقرير شهر', key || r.key || '', 'العملة', base || 'EGP']);
    rows.push(['البند', 'القيمة']);
    rows.push(['الدخل', r2(r.income)]);
    rows.push(['المصروف', r2(r.expense)]);
    rows.push(['الصافي', r2(r.net)]);
    if (r.biggest) rows.push(['أكبر مصروف', r.biggest.title || '', r2(r.biggest.amount)]);
    rows.push([]);
    rows.push(['أعلى التصنيفات', 'المبلغ']);
    (r.top || []).forEach(function (c) { rows.push([c.category, r2(c.amount)]); });
    if ((r.overBudgets || []).length) {
      rows.push([]);
      rows.push(['ميزانيات اتخطّت حدّها', 'المصروف', 'الحد']);
      r.overBudgets.forEach(function (b) { rows.push([b.category, r2(b.spent), r2(b.limit)]); });
    }
    return rows.map(function (row) { return row.map(q).join(','); }).join('\n');
  }

  /* أسطر الميزانيات للشهر: المصروف والحد والنسبة والحالة.
     الحالة: over (100% أو أكتر) · near (80%+) · mid (50%+) · ok. */
  function budgetLines(space, month, rates, base) {
    var budgets = (space && space.budgets) || [];
    return budgets.map(function (b) {
      var spent = F.budgetSpent(space, b.category, month, rates, base || 'EGP');
      var limit = num(b.limit);
      var pct = limit ? Math.round(spent / limit * 100) : 0;
      var flag = pct >= 100 ? 'over' : pct >= 80 ? 'near' : pct >= 50 ? 'mid' : 'ok';
      return { category: b.category, spent: spent, limit: limit, pct: pct, flag: flag };
    });
  }

  /* أسطر الأهداف: المدخر والهدف والنسبة (%). */
  function goalLines(goals) {
    return (goals || []).filter(Boolean).map(function (g) {
      var saved = num(g.saved), target = num(g.target);
      return {
        name: g.name, saved: saved, target: target,
        pct: target ? Math.round(saved / target * 100) : 0
      };
    });
  }

  /* مقارنة شهر بشهر اللي فات (دخل ومصروف). */
  function prevMonthKey(key) {
    var y = Number(String(key).slice(0, 4)), m = Number(String(key).slice(5, 7)) - 1;
    if (!m) { m = 12; y--; }
    return y + '-' + String(m).padStart(2, '0');
  }
  function compareMonths(transactions, currentMonth, rates, base) {
    var prev = prevMonthKey(currentMonth);
    var cur = F.totals(transactions, { period: 'month', month: currentMonth, rates: rates, base: base });
    var old = F.totals(transactions, { period: 'month', month: prev, rates: rates, base: base });
    return {
      currentMonth: currentMonth, prevMonth: prev,
      current: cur, prev: old,
      incomeDelta: cur.income - old.income,
      expenseDelta: cur.expense - old.expense
    };
  }

  /* ملخص الشهر للمساعد: دخل ومصروف وصافي ورصيد المحافظ وصافي الثروة والديون. */
  function summary(space, month, rates, base) {
    var t = F.totals(space && space.transactions, { period: 'month', month: month, rates: rates, base: base });
    var wallets = F.totalBase(space, rates, base);
    var assets = 0, debts = 0;
    ((space && space.assets) || []).forEach(function (a) { assets += num(a && a.value); });
    ((space && space.liabilities) || []).forEach(function (a) { debts += num(a && a.balance); });
    return {
      income: t.income, expense: t.expense, net: t.income - t.expense,
      wallets: wallets, wealth: wallets + assets - debts, debts: debts
    };
  }

  /* هدف صندوق الطوارئ: متوسط مصروف آخر 3 شهور (من غير التحويلات) × عدد الشهور. */
  function emergencyTarget(space, rates, base) {
    var byMonth = {};
    ((space && space.transactions) || []).forEach(function (x) {
      if (!x || x.type !== 'expense' || x.transfer) return;
      var m = String(x.date || '').slice(0, 7);
      if (!m) return;
      byMonth[m] = (byMonth[m] || 0) + conv(x.amount, x.currency, rates, base);
    });
    var months = Object.keys(byMonth).sort().slice(-3);
    var avg = months.length ? months.reduce(function (a, m) { return a + byMonth[m]; }, 0) / months.length : 0;
    var ef = (space && space.emergencyFund) || {};
    var count = num(ef.months) || 6;
    var target = Math.round(avg * count);
    var saved = num(ef.saved);
    return {
      avg: avg, months: count, target: target, saved: saved,
      pct: target > 0 ? Math.min(100, 100 * saved / target) : 0
    };
  }

  /* ---------- 1-ب) توقع آخر الشهر ومقارنة السنة ---------- */

  function daysInMonth(year, month) { return new Date(year, month, 0).getDate(); }

  /* توقع آخر الشهر: المصروف لحد اليوم + (متوسط اليوم × الأيام الباقية).
     لو الشهر خلص بيرجع المصروف الفعلي. بيرجّع null لو مفيش صرف/دخل في الشهر. */
  function forecastMonth(space, key, todayStr, rates, base) {
    var r = monthReport(space, key, rates, base);
    if (!r) return null;
    var today = String(todayStr || new Date().toISOString().slice(0, 10)).slice(0, 10);
    var y = Number(String(key).slice(0, 4)), m = Number(String(key).slice(5, 7));
    if (!(y > 0) || !(m > 0)) return null;
    var dim = daysInMonth(y, m);
    var inMonth = today.slice(0, 7) === key;
    var day = inMonth ? Number(today.slice(8, 10)) : dim;
    day = Math.min(dim, Math.max(1, day));
    var avg = r.expense / day;
    var proj = inMonth ? r.expense + avg * (dim - day) : r.expense;
    return {
      key: key, soFar: r.expense, income: r.income, daysPassed: day, daysInMonth: dim,
      avgPerDay: avg, projectedExpense: proj, projectedNet: r.income - proj,
      leftToSpend: Math.max(0, r.income - proj)
    };
  }

  /* مقارنة سنة بسنة: إجمالي الدخل والمصروف والصافي للسنة والسنة اللي قبلها. */
  function yearCompare(space, year, rates, base) {
    var y = Number(year) || new Date().getFullYear();
    function tot(yy) {
      var inc = 0, exp = 0;
      ((space && space.transactions) || []).forEach(function (t) {
        if (!t || t.transfer || (t.type !== 'income' && t.type !== 'expense')) return;
        if (String(t.date || '').slice(0, 4) !== String(yy)) return;
        var v = conv(t.amount, t.currency, rates, base);
        if (t.type === 'income') inc += v; else exp += v;
      });
      return { income: inc, expense: exp };
    }
    var cur = tot(y), prev = tot(y - 1);
    return {
      year: y, income: cur.income, expense: cur.expense, net: cur.income - cur.expense,
      prevYear: y - 1, prevIncome: prev.income, prevExpense: prev.expense,
      incomeDelta: cur.income - prev.income, expenseDelta: cur.expense - prev.expense
    };
  }

  /* تذكيرات الفواتير: الفواتير اللي لسه ما اتسددتش الشهر ده وميعادها فات أو قرّب.
     daysLeft سالب = فاتت، صفر = النهارده، موجب = فاضل كام يوم. */
  function billReminders(space, todayStr, daysAhead) {
    var ahead = daysAhead == null ? 3 : num(daysAhead);
    var today = String(todayStr || new Date().toISOString().slice(0, 10)).slice(0, 10);
    var key = today.slice(0, 7), y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
    if (!(y > 0) || !(m > 0)) return [];
    var todayDay = Number(today.slice(8, 10));
    var dim = daysInMonth(y, m);
    var out = [];
    ((space && space.bills) || []).forEach(function (b) {
      if (!b || b.paidMonth === key) return;
      var day = Math.max(1, Math.min(dim, num(b.day) || 1));
      var diff = day - todayDay;
      if (diff > ahead) return;
      out.push({
        id: b.id, name: b.name || 'فاتورة', amount: num(b.amount), currency: b.currency || '',
        daysLeft: diff, dueDate: key + '-' + String(day).padStart(2, '0')
      });
    });
    out.sort(function (a, b) { return a.daysLeft - b.daysLeft; });
    return out;
  }

  /* ---------- 2) التخطيط ---------- */

  /* خطة السنة: (دخل - مصروف) × 12 - مصاريف سنوية. */
  function yearPlan(income, expense, annual) {
    var monthly = num(income) - num(expense);
    return { monthly: monthly, yearly: monthly * 12 - num(annual) };
  }

  /* قيمة الذهب: الجرامات × سعر الجرام. */
  function goldValue(grams, price) {
    return num(grams) * num(price);
  }

  /* الادخار الشهري المطلوب لهدف. المدة صفر أو أقل = null. */
  function savingsPerMonth(target, saved, months) {
    var n = num(months);
    if (!(n > 0)) return null;
    return Math.max(0, num(target) - num(saved)) / n;
  }

  /* قاعدة 50/30/20: احتياجات / رغبات / ادخار وسداد ديون. */
  function rule502030(income) {
    var v = num(income);
    return { needs: v * 0.5, wants: v * 0.3, savings: v * 0.2 };
  }

  /* الحد التقديري لقيمة القسط: نسبة من الدخل. */
  function installmentCap(income, ratePct) {
    return num(income) * num(ratePct) / 100;
  }

  /* ---------- 3) المساعد الذكي ---------- */

  /* قراءة أمر مصروف زي «صرفت 200 أكل»: المبلغ والتصنيف. */
  function classifyExpense(text) {
    var raw = String(text || '');
    var m = raw.match(/(\d[\d,\.]*)/);
    var amount = m ? Number(m[1].replace(/,/g, '')) : 0;
    var q = raw.toLowerCase();
    var cat = 'عام';
    if (q.indexOf('أكل') >= 0 || q.indexOf('اكل') >= 0) cat = 'أكل';
    else if (q.indexOf('مواصلات') >= 0 || q.indexOf('مواصلة') >= 0) cat = 'مواصلات';
    else if (q.indexOf('قهوة') >= 0 || q.indexOf('شاي') >= 0) cat = 'قهوة';
    else if (q.indexOf('سوبر') >= 0 || q.indexOf('ماركت') >= 0) cat = 'سوبر ماركت';
    else if (q.indexOf('علاج') >= 0 || q.indexOf('دواء') >= 0 || q.indexOf('صيدلية') >= 0) cat = 'علاج';
    else if (q.indexOf('بنزين') >= 0 || q.indexOf('وقود') >= 0) cat = 'وقود';
    return { amount: amount, category: cat };
  }

  /* نصائح من بيانات الشهر: شكلها { type, ... } والتطبيق هو اللي بيكتب الكلام. */
  function tips(space, month, rates, base) {
    var out = [];
    var txs = (space && space.transactions) || [];
    var cats = {};
    txs.forEach(function (x) {
      if (!x || x.type !== 'expense' || x.transfer) return;
      if (String(x.date || '').slice(0, 7) !== month) return;
      var c = x.category || 'عام';
      cats[c] = (cats[c] || 0) + conv(x.amount, x.currency, rates, base);
    });
    var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; })[0];
    if (top) out.push({ type: 'top', category: top, amount: cats[top] });

    budgetLines(space, month, rates, base).forEach(function (b) {
      if (b.limit && b.spent >= b.limit * 0.8) out.push({ type: 'budget', category: b.category, pct: b.pct });
    });

    var t = F.totals(txs, { period: 'month', month: month, rates: rates, base: base });
    if (t.income > 0 && t.income - t.expense < 0) out.push({ type: 'deficit', diff: t.expense - t.income });
    if (t.income > 0 && t.income - t.expense > 0) out.push({ type: 'surplus', diff: t.income - t.expense });
    if (!out.length) out.push({ type: 'stable' });
    return out;
  }

  return {
    monthReport: monthReport,
    reportCsv: reportCsv,
    budgetLines: budgetLines,
    goalLines: goalLines,
    prevMonthKey: prevMonthKey,
    compareMonths: compareMonths,
    summary: summary,
    emergencyTarget: emergencyTarget,
    yearPlan: yearPlan,
    goldValue: goldValue,
    savingsPerMonth: savingsPerMonth,
    rule502030: rule502030,
    installmentCap: installmentCap,
    forecastMonth: forecastMonth,
    yearCompare: yearCompare,
    billReminders: billReminders,
    classifyExpense: classifyExpense,
    tips: tips
  };
});

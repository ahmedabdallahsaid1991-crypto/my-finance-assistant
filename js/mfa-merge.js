/* My Finance Assistant — دمج تعديلات مساحة العيلة بين الأجهزة (من غير DOM ولا Firebase)
   الفكرة: بدل ما آخر جهاز يحفظ يكسب ويغطي على التاني، بندمج العناصر بالـ id:
   - عنصر موجود على جهاز وفي السحابة: النسخة الأحدث (حسب وقت المساحة) هي اللي تكسب.
   - عنصر مضاف على جهاز ومش موجود في السحابة: بيتضاف (إلا لو السحابة مسحته بعد آخر مزامنة).
   - عنصر في السحابة ومش عندنا: بيتضاف (إلا لو إحنا مسحناه بعد آخر مزامنة).
   - المسح بيتسجل في خريطة _del { مجموعة: { id: وقت المسح } } عشان ما يرجعش تاني من جهاز تاني.
   الاختبارات في tools/test.mjs. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MfaMerge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var COLLS = ['transactions', 'wallets', 'budgets', 'bills', 'goals', 'assets', 'liabilities',
    'recurring', 'gam3eya', 'shopping', 'auditLog'];
  var KEEP_DEL_MS = 90 * 24 * 3600 * 1000;   /* بنمسح أثر المسح بعد 90 يوم */

  function arr(v) { return Array.isArray(v) ? v : []; }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function keyOf(x) { return (x && x.id != null && x.id !== '') ? String(x.id) : null; }

  /* أثر المسح: بنضم الخريطتين وبناخد أحدث وقت لكل عنصر. */
  function mergeDel(a, b, now) {
    var out = {}, t = now || Date.now();
    [a, b].forEach(function (d) {
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach(function (c) {
        var m = d[c];
        if (!m || typeof m !== 'object') return;
        var keep = {};
        Object.keys(m).forEach(function (id) {
          var ts = num(m[id]);
          if (!ts) return;
          if (ts > t - KEEP_DEL_MS) keep[id] = Math.max(num(d[c] && d[c][id]), ts);
        });
        if (!Object.keys(keep).length) return;
        out[c] = out[c] || {};
        Object.keys(keep).forEach(function (id) { out[c][id] = Math.max(out[c][id] || 0, keep[id]); });
      });
    });
    return out;
  }

  /* تسجيل المسح: بتستقبل خرايط { id: json } قبل وبعد التعديل (نفس شكل snapOf في app-extras). */
  function deletionsOf(prevSnap, curSnap, ts) {
    var out = {};
    if (!prevSnap || !curSnap) return out;
    Object.keys(prevSnap).forEach(function (c) {
      var a = prevSnap[c] || {}, b = curSnap[c] || {};
      if (!a || typeof a !== 'object' || !b || typeof b !== 'object') return;
      Object.keys(a).forEach(function (id) {
        if (!(id in b)) { (out[c] = out[c] || {})[id] = ts; }
      });
    });
    return out;
  }

  /* دمج عناصر مجموعة واحدة.
     localMs/remoteMs: وقت آخر تعديل لكل نسخة. remoteMs=0 يعني مفيش وقت معروف. */
  function mergeList(localList, remoteList, localMs, remoteMs, del, localDel) {
    var L = arr(localList), R = arr(remoteList), out = [], seen = {}, stats = { fromLocal: 0, fromRemote: 0, kept: 0, deleted: 0 };
    var lmap = {}, rmap = {}, order = [];
    L.forEach(function (x) { var k = keyOf(x); if (k == null) return; if (!(k in lmap)) order.push(k); lmap[k] = x; });
    R.forEach(function (x) { var k = keyOf(x); if (k == null) return; if (!(k in rmap) && !(k in lmap)) order.push(k); rmap[k] = x; });
    order.forEach(function (k) {
      var l = lmap[k], r = rmap[k];
      var ld = localDel && localDel[k] ? num(localDel[k]) : 0;
      var rd = del && del[k] ? num(del[k]) : 0;
      if (l && !r) {
        /* موجود عندنا بس: لو السحابة مسحته بعد آخر تعديل عندنا يبقى اتمسح */
        if (rd > localMs && rd > 0) { stats.deleted++; return; }
        out.push(l); stats.fromLocal++; return;
      }
      if (r && !l) {
        /* موجود في السحابة بس: لو إحنا مسحناه بعد آخر مزامنة يبقى اتمسح */
        if (ld > remoteMs) { stats.deleted++; return; }
        out.push(r); stats.fromRemote++; return;
      }
      if (!l || !r) return;
      if (JSON.stringify(l) === JSON.stringify(r)) { out.push(l); stats.kept++; return; }
      /* نفس العنصر واتعدّل في المكانين: الأحدث هو اللي يكسب */
      var lt = num(l._at) || localMs, rt = num(r._at) || remoteMs;
      var li = num(l._at), ri = num(r._at);
      var pickLocal = (li || ri) ? (li > ri || (li === ri && lt >= rt)) : (localMs >= remoteMs);
      out.push(pickLocal ? l : r);
      if (pickLocal) stats.fromLocal++; else stats.fromRemote++;
    });
    /* عناصر من غير id: بنحطها كلها من غير تكرار حرفي */
    var extra = {};
    L.concat(R).forEach(function (x) {
      if (keyOf(x) != null) return;
      var j = JSON.stringify(x); if (extra[j]) return; extra[j] = 1; out.push(x);
    });
    return { list: out, stats: stats };
  }

  /* دمج كل مجموعات المساحة. بيرجّع { space, stats } حيث space فيه المجموعات المدمجة و_del بس. */
  function mergeSpace(local, remote, remoteMs, now) {
    local = local || {}; remote = remote || {};
    var localMs = num(local.updatedAt), rm = num(remoteMs);
    var del = mergeDel(local._del, remote._del, now);
    var space = { _del: del }, stats = { fromLocal: 0, fromRemote: 0, kept: 0, deleted: 0 };
    COLLS.forEach(function (c) {
      if (!Array.isArray(local[c]) && !Array.isArray(remote[c])) return;
      var ld = (local._del && local._del[c]) || {};
      var res = mergeList(local[c], remote[c], localMs, rm, del[c] || {}, ld);
      space[c] = res.list;
      stats.fromLocal += res.stats.fromLocal;
      stats.fromRemote += res.stats.fromRemote;
      stats.kept += res.stats.kept;
      stats.deleted += res.stats.deleted;
    });
    return { space: space, stats: stats };
  }

  return {
    COLLS: COLLS, KEEP_DEL_MS: KEEP_DEL_MS,
    mergeDel: mergeDel, deletionsOf: deletionsOf, mergeList: mergeList, mergeSpace: mergeSpace
  };
});

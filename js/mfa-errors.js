/* My Finance Assistant — تسجيل أخطاء الواجهة (محلي بس)
   بيلتقط أخطاء JavaScript غير المتوقعة وأخطاء الوعود (Promises)،
   ويحتفظ بآخر 50 خطأ على الجهاز (localStorage: mfa_err_log).
   لا إرسال لسيرفر — التطبيق يعمل على GitHub Pages + Firebase (Firestore) بس. */
(function () {
  if (typeof window !== 'undefined' && window.__mfaErrReady) return;
  if (typeof window !== 'undefined') window.__mfaErrReady = true;

  var KEY = 'mfa_err_log', MAX = 50;
  var busy = false;

  function hasWindow() { return typeof window !== 'undefined'; }
  function ls() {
    if (hasWindow() && window.localStorage) return window.localStorage;
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
    return null;
  }

  function readKey(k) {
    try { var s = ls(); if (!s) return []; var a = JSON.parse(s.getItem(k) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function writeKey(k, a) {
    try { var s = ls(); if (s) s.setItem(k, JSON.stringify(a)); } catch (e) {}
  }
  function build() {
    try {
      if (!hasWindow() || !window.document) return '';
      var m = window.document.querySelector('meta[name="app-build"]');
      return m ? (m.getAttribute('content') || '') : '';
    } catch (e) { return ''; }
  }
  function clean(v, n) {
    return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  }
  function report(kind, msg, extra) {
    if (busy) return;
    busy = true;
    try {
      extra = extra || {};
      var e = {
        k: clean(kind, 20) || 'error',
        m: clean(msg, 300) || 'error',
        s: clean(extra.source, 160),
        l: Number(extra.line) || 0,
        c: Number(extra.col) || 0,
        st: clean(extra.stack, 700),
        p: (hasWindow() && window.location) ? clean(window.location.pathname, 120) : '',
        b: build(),
        t: Date.now()
      };
      var log = readKey(KEY);
      log.push(e);
      writeKey(KEY, log.slice(-MAX));
    } catch (err) {}
    finally { busy = false; }
  }
  function list() { return readKey(KEY); }
  function clear() { writeKey(KEY, []); }
  function flush() { /* لا إرسال: كل شيء محلي */ }

  if (hasWindow()) {
    window.addEventListener('error', function (ev) {
      try {
        if (ev && ev.target && ev.target !== window) return;
        var er = ev && ev.error;
        report('error', (er && er.message) || (ev && ev.message) || 'script error', {
          source: ev && ev.filename, line: ev && ev.lineno, col: ev && ev.colno, stack: er && er.stack
        });
      } catch (e) {}
    }, true);
    window.addEventListener('unhandledrejection', function (ev) {
      try {
        var r = ev && ev.reason;
        report('promise', (r && (r.message || r)) || 'unhandled rejection', { stack: r && r.stack });
      } catch (e) {}
    });
    window.mfaErrReport = function (msg, extra) { report('manual', msg, extra || {}); };
    window.mfaErrLogList = list;
    window.mfaErrFlush = flush;
    window.mfaErrClear = clear;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { report: report, list: list, clear: clear, flush: flush };
  }
})();
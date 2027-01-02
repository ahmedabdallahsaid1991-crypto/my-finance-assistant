/* My Finance Assistant — تحميل الملفات التقيلة بعد أول رسم للصفحة (7.9.109)
   اليوميات (app-daily) والمتنافسون (app-muna) والقرآن (app-quran) مش محتاجينهم
   عشان شاشة الدخول أو لوحة التحكم تظهر، فبنأجل تحميلهم لبعد حدث load.
   لو حد فتح صفحة المتنافسين قبل ما يخلص التحميل، بنستنى ونكمّل. */
(function () {
  'use strict';
  var FILES = ['js/app-daily.js', 'js/app-muna.js', 'js/app-quran.js'];
  var V = '?v=' + String(window.__MFA_BUILD_ID || '');
  window.__MFA_featuresReady = new Promise(function (resolve) {
    function paint() {
      try {
        var a = document.activeElement;
        var typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT');
        if (!typing && window.__MFA_appShown && typeof window.render === 'function') window.render();
      } catch (e) {}
    }
    function loadNext(i) {
      if (i >= FILES.length) { paint(); resolve(true); return; }
      var s = document.createElement('script');
      s.src = './' + FILES[i] + V;
      s.async = false;
      s.onload = function () { loadNext(i + 1); };
      s.onerror = function () { loadNext(i + 1); };
      document.head.appendChild(s);
    }
    function start() { setTimeout(function () { loadNext(0); }, 0); }
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
  });

  function wrap() {
    var g = window.goPage;
    if (typeof g !== 'function' || g.__mfaLazyWrapped) return !!g;
    window.goPage = function (p) {
      var self = this, args = arguments;
      if (p === 'munafisun' && window.__MFA_featuresReady) {
        return window.__MFA_featuresReady.then(function () { return g.apply(self, args); });
      }
      return g.apply(self, args);
    };
    window.goPage.__mfaLazyWrapped = true;
    return true;
  }
  if (!wrap()) {
    var tries = 0;
    var t = setInterval(function () { if (wrap() || ++tries > 50) clearInterval(t); }, 100);
  }
})();

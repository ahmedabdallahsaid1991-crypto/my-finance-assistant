/* ===== طبقة الواجهة الجديدة (تصميم وتخطيط فقط) — لا تغيّر أي وظيفة ===== */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  // 1) شريط المعاينة
  function wireDemoBar() {
    var x = document.getElementById('demoBarX');
    var bar = document.getElementById('demoBar');
    if (x && bar) x.onclick = function () { bar.style.display = 'none'; };
  }

  // 2) تابات أفقية على التابلت مبنية من نفس أزرار القائمة الجانبية
  function buildTabs() {
    var side = document.getElementById('sideNav');
    if (!side || document.getElementById('appTabs')) return;
    var nav = document.createElement('nav');
    nav.className = 'app-tabs';
    nav.id = 'appTabs';
    nav.setAttribute('aria-label', 'التنقل الرئيسي');
    var html = '';
    side.querySelectorAll('button[data-page]').forEach(function (b) {
      var ico = b.querySelector('.ico');
      var label = b.textContent.replace(ico ? ico.textContent : '', '').trim();
      html += '<button type="button" data-page="' + b.dataset.page + '">' +
        '<span class="ico">' + (ico ? ico.textContent : '') + '</span>' +
        '<span class="lbl">' + label + '</span></button>';
    });
    nav.innerHTML = html;
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-page]');
      if (!b) return;
      if (typeof window.goPage === 'function') window.goPage(b.dataset.page);
      syncTabs(b.dataset.page);
      var s = nav.querySelector('button.active');
      if (s) s.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    var main = document.querySelector('main');
    if (main) main.insertBefore(nav, main.firstChild);
  }

  function syncTabs(p) {
    var nav = document.getElementById('appTabs');
    if (!nav) return;
    if (!p) {
      var active = document.querySelector('#sideNav button.active');
      p = active ? active.dataset.page : 'dashboard';
    }
    nav.querySelectorAll('button[data-page]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.page === p);
    });
    document.body.classList.toggle('page-munafisun', p === 'munafisun');
  }

  // 3) إخفاء شاشة الدخول (نسخة عرض بدون حساب)
  function showApp() {
    var a = document.getElementById('authScreen');
    if (a) a.style.display = 'none';
    document.body.classList.add('mfa-ready', 'demo-mode');
    var shell = document.querySelector('.shell');
    if (shell) shell.style.display = '';
  }

  function moreSheetMuna() {
    var more = document.getElementById('moreSheet');
    if (!more || more.querySelector('[data-muna-more]')) return;
    var grid = more.querySelector('.more-grid');
    if (!grid) return;
    var b = document.createElement('button');
    b.setAttribute('data-muna-more', '1');
    b.innerHTML = '<span style="font-size:16px">🕌</span>المتنافسون';
    b.addEventListener('click', function () {
      try { window.goPage('munafisun'); } catch (e) {}
      try { window.toggleMoreSheet(false); } catch (e) {}
    });
    grid.appendChild(b);
  }

  function relocateVoice() {
    var v = document.getElementById('mfaVoiceBtn');
    var acts = document.querySelector('.mfa-head .top-actions');
    var bar = document.getElementById('bottomBar');
    if (!v || !acts || !bar) return;
    var mobile = window.innerWidth <= 700;
    if (mobile && !acts.contains(v)) acts.insertBefore(v, acts.firstChild);
    else if (!mobile && acts.contains(v)) bar.appendChild(v);
  }

  function paint() {
    showApp();
    wireDemoBar();
    buildTabs();
    moreSheetMuna();
    relocateVoice();
    try { if (typeof window.render === 'function') window.render(); } catch (e) {}
    syncTabs();
    // أي إعادة رسم لاحقة تحافظ على التاب النشط
    var t = document.getElementById('pageTitle');
    if (t && window.MutationObserver) {
      new MutationObserver(function () { syncTabs(); }).observe(t, { childList: true, characterData: true, subtree: true });
    }
    // عنوان الحالة في نسخة العرض
    var cs = document.getElementById('cloudStatus');
    if (cs) { cs.textContent = 'نسخة معاينة'; cs.className = 'pill green'; }
    // فتح صفحة مباشرة من الهاش (لينك المعاينة)
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (h && typeof window.goPage === 'function') { try { window.goPage(h); } catch (e) {} }
    // منع أي اتصال شبكي في نسخة العرض
    window.refreshRates = function () { try { if (window.toast) toast('نسخة معاينة — الأسعار تجريبية'); } catch (e) {} };
  }

  ready(function () {
    paint();
    // بعض الشاشات تُرسم بعد load
    window.addEventListener('load', function () { showApp(); syncTabs(); relocateVoice(); });
    window.addEventListener('resize', function () { relocateVoice(); });
    if (window.MutationObserver) {
      var t = null;
      var again = function () { clearTimeout(t); t = setTimeout(relocateVoice, 150); };
      var view = document.getElementById('view');
      var bar = document.getElementById('bottomBar');
      if (view) new MutationObserver(again).observe(view, { childList: true });
      if (bar) new MutationObserver(again).observe(bar, { childList: true });
      again(); setTimeout(again, 800); setTimeout(again, 2000);
    }
    setTimeout(function () { showApp(); syncTabs(); }, 400);
  });

  // الحفاظ على التاب النشط عند التنقل من أي مكان
  window.addEventListener('click', function (e) {
    var b = e.target.closest('[data-page],[data-bnav]');
    if (!b) return;
    var p = b.dataset.page || b.dataset.bnav;
    setTimeout(function () { syncTabs(p); }, 30);
  }, true);
})();

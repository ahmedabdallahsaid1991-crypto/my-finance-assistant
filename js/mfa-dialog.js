/* My Finance Assistant 7.9.105 — نوافذ التطبيق
   بديل نوافذ المتصفح (alert / confirm / prompt): نفس شكل التطبيق،
   وبترجّع Promise عشان الكود يستنى رد المستخدم.
   window.mfaConfirm(message, opts)            -> Promise<boolean>
   window.mfaPrompt(message, defaultValue, opts)-> Promise<string|null>
   window.mfaAlert(message, opts)              -> Promise<true>
   opts: { title, ok, cancel, danger, value } */
(function () {
  function openDialog(kind, message, opts) {
    return new Promise(function (resolve) {
      opts = opts || {};
      var prev = document.getElementById('mfaDlg');
      if (prev) prev.remove();
      var lastFocus = document.activeElement;
      var wrap = document.createElement('div');
      wrap.className = 'modal show mfa-dlg';
      wrap.id = 'mfaDlg';
      wrap.setAttribute('data-kind', kind);
      var titleId = 'mfaDlgTitle';
      var title = opts.title || (kind === 'confirm' ? 'تأكيد' : kind === 'prompt' ? 'إدخال' : 'تنبيه');
      wrap.innerHTML =
        '<div class="dialog mfa-dlg-box" role="' + (kind === 'alert' ? 'alertdialog' : 'dialog') + '" aria-modal="true" aria-labelledby="' + titleId + '">' +
          '<div class="dialog-head"><h2 id="' + titleId + '"></h2><button type="button" class="btn icon" data-act="x" aria-label="إغلاق">×</button></div>' +
          '<div class="mfa-dlg-msg"></div>' +
          (kind === 'prompt' ? '<input type="text" class="field mfa-dlg-input" autocomplete="off" spellcheck="false">' : '') +
          '<div class="mfa-dlg-actions">' +
            (kind !== 'alert' ? '<button type="button" class="btn" data-act="cancel"></button>' : '') +
            '<button type="button" class="btn ' + (opts.danger ? 'danger-solid' : 'primary') + '" data-act="ok"></button>' +
          '</div>' +
        '</div>';
      wrap.querySelector('h2').textContent = title;
      wrap.querySelector('.mfa-dlg-msg').textContent = String(message == null ? '' : message);
      var box = wrap.querySelector('.mfa-dlg-box');
      var inp = wrap.querySelector('.mfa-dlg-input');
      var okBtn = wrap.querySelector('[data-act="ok"]');
      var cancelBtn = wrap.querySelector('[data-act="cancel"]');
      var xBtn = wrap.querySelector('[data-act="x"]');
      okBtn.textContent = opts.ok || (kind === 'alert' ? 'حسنًا' : kind === 'prompt' ? 'حفظ' : 'موافق');
      if (cancelBtn) cancelBtn.textContent = opts.cancel || 'إلغاء';
      if (inp) { inp.value = opts.value || ''; inp.setAttribute('aria-label', title); }
      var closed = false;
      function close(result) {
        if (closed) return;
        closed = true;
        document.removeEventListener('keydown', onKey, true);
        wrap.remove();
        try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
        resolve(result);
      }
      function dismiss() { close(kind === 'alert' ? true : kind === 'prompt' ? null : false); }
      function submit() { close(kind === 'prompt' ? inp.value : true); }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dismiss(); return; }
        if (e.key === 'Enter') {
          if (document.activeElement === cancelBtn) { e.preventDefault(); e.stopPropagation(); dismiss(); return; }
          e.preventDefault(); e.stopPropagation(); submit(); return;
        }
        if (e.key === 'Tab') {
          var f = [].slice.call(box.querySelectorAll('button,input'));
          if (!f.length) return;
          var i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      }
      xBtn.onclick = dismiss;
      if (cancelBtn) cancelBtn.onclick = dismiss;
      okBtn.onclick = submit;
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) dismiss(); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(wrap);
      setTimeout(function () { try { (inp || okBtn).focus(); } catch (e) {} }, 30);
    });
  }

  window.mfaConfirm = function (message, opts) {
    return openDialog('confirm', message, opts);
  };
  window.mfaPrompt = function (message, defaultValue, opts) {
    if (defaultValue && typeof defaultValue === 'object') { opts = defaultValue; defaultValue = opts.value; }
    opts = opts || {};
    var o = {};
    for (var k in opts) o[k] = opts[k];
    o.value = defaultValue == null ? '' : String(defaultValue);
    return openDialog('prompt', message, o);
  };
  window.mfaAlert = function (message, opts) {
    return openDialog('alert', message, opts);
  };

  /* أزرار في صفحة الإعدادات بتحتاج تأكيد قبل التنفيذ (كانت بتستخدم confirm الجافاسكربت) */
  window.__MFA_logoutAsk = async function () {
    var ok = await window.mfaConfirm('تسجيل الخروج من حسابك؟', { title: 'تسجيل الخروج', ok: 'خروج', cancel: 'رجوع', danger: true });
    if (ok && window.__MFA_signOut) window.__MFA_signOut();
  };
  window.__MFA_resetCloudAsk = async function () {
    var ok = await window.mfaConfirm('هتمسح بيانات حسابك ده من السحابة وتبدأ نضيف؟ حساب الدخول نفسه هيفضل موجود وهتدخل بيه عادي.', { title: 'مسح البيانات السحابية', ok: 'امسح', cancel: 'إلغاء', danger: true });
    if (!ok) return;
    if (window.__MFA_resetCloudData) {
      window.__MFA_resetCloudData().then(function () {
        try { localStorage.removeItem(KEY); } catch (e) {}
        toast('اتمسحت بياناتك السحابية ✅');
        setTimeout(function () { location.reload(); }, 600);
      });
    } else {
      try { localStorage.removeItem(KEY); } catch (e) {}
      location.reload();
    }
  };
})();

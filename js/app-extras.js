/* ---- block @9799 ---- */
/* ===== extras: سجل التعديلات + قائمة مشتريات + تقرير شهري + تذكير النسخ الاحتياطي + حالة المزامنة ===== */
(function(){
  'use strict';
  var G = (typeof window !== 'undefined') ? window : globalThis;
  var HAS_DOM = (typeof document !== 'undefined' && !!document.addEventListener);

  function S(){ try{ return current(); }catch(e){ return null; } }
  function rid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function myName(){ try{ return (db.profile && (db.profile.name || db.profile.email)) || 'أنا'; }catch(e){ return 'أنا'; } }
  function E(x){
    try{ return esc(x); }catch(e){
      return String(x == null ? '' : x).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; });
    }
  }
  function M(a, c){ try{ return money(a, c); }catch(e){ return String(Math.round(a * 100) / 100); } }
  function B(a, c){ try{ return toBase(a, c); }catch(e){ return Number(a) || 0; } }
  function two(n){ return ('0' + n).slice(-2); }

  /* ---------- 1) سجل التعديلات ---------- */
  var COLLS = {
    transactions: { n: 'حركة',    t: function(x){ return (x.title || x.category || '') + ' ' + M(x.amount, x.currency); } },
    wallets:      { n: 'محفظة',   t: function(x){ return x.name; } },
    budgets:      { n: 'ميزانية', t: function(x){ return x.category || x.name; } },
    bills:        { n: 'فاتورة',  t: function(x){ return x.name || x.title; } },
    goals:        { n: 'هدف',     t: function(x){ return x.name; } },
    assets:       { n: 'أصل',     t: function(x){ return x.name; } },
    liabilities:  { n: 'دين',     t: function(x){ return x.name; } },
    recurring:    { n: 'حركة متكررة', t: function(x){ return x.title || x.name; } },
    shopping:     { n: 'مشتريات', t: function(x){ return x.text; } }
  };
  var snaps = {};
  function snapOf(s){
    var o = {};
    Object.keys(COLLS).forEach(function(k){
      var m = {};
      (s[k] || []).forEach(function(x){ if(x && x.id) m[x.id] = JSON.stringify(x); });
      o[k] = m;
    });
    return o;
  }
  function parse(j){ try{ return JSON.parse(j); }catch(e){ return {}; } }
  function scan(){
    var s = S(); if(!s || !s.id) return;
    var cur = snapOf(s), prev = snaps[s.id];
    snaps[s.id] = cur;
    if(!prev) return;
    var out = [], dels = [];
    Object.keys(COLLS).forEach(function(k){
      var a = prev[k] || {}, b = cur[k] || {}, c = COLLS[k];
      Object.keys(b).forEach(function(id){
        if(!(id in a)) out.push({ k: k, a: 'add',  x: c.t(parse(b[id])) });
        else if(a[id] !== b[id]) out.push({ k: k, a: 'edit', x: c.t(parse(b[id])) });
      });
      Object.keys(a).forEach(function(id){ if(!(id in b)){ out.push({ k: k, a: 'del', x: c.t(parse(a[id])) }); dels.push([k, id]); } });
    });
    if(!out.length || out.length > 25) return;       // كتير أوي = مزامنة/استعادة، مش تعديل يدوي
    /* 7.9.109: المسح بيتسجل عشان ما يرجعش تاني من جهاز تاني وقت الدمج */
    if(dels.length && G.MfaMerge){
      try{
        var tnow = Date.now();
        s._del = s._del || {};
        dels.forEach(function(pr){ (s._del[pr[0]] = s._del[pr[0]] || {})[pr[1]] = tnow; });
        s._del = G.MfaMerge.mergeDel(s._del, null, tnow);
      }catch(e){}
    }
    var who = myName(), t = Date.now();
    s.auditLog = s.auditLog || [];
    out.forEach(function(e){ s.auditLog.push({ id: rid(), t: t, who: who, k: e.k, a: e.a, x: String(e.x || '').slice(0, 80) }); });
    if(s.auditLog.length > 300) s.auditLog = s.auditLog.slice(-300);
  }

  /* ---------- 3) التقرير الشهري ---------- */
  function prevKey(){
    var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1);
    return d.getFullYear() + '-' + two(d.getMonth() + 1);
  }
  function monthReport(s, key){
    var r = window.MfaInsights.monthReport(s, key, (db.settings && db.settings.rates) || {}, (db.settings && db.settings.baseCurrency) || 'EGP');
    if(!r) return null;
    var p = key.split('-');
    var lines = ['📊 تقرير شهر ' + p[1] + '/' + p[0],
      '💰 الدخل: ' + M(r.income), '💸 المصروف: ' + M(r.expense), '📈 الصافي: ' + M(r.net)];
    if(r.top.length) lines.push('🏷️ أعلى المصروفات: ' + r.top.map(function(c){ return c.category + ' (' + M(c.amount) + ')'; }).join('، '));
    if(r.biggest) lines.push('🔝 أكبر مصروف: ' + r.biggest.title + ' (' + M(r.biggest.amount) + ')');
    if(r.overBudgets.length) lines.push('⚠️ ميزانيات اتخطّت حدّها: ' + r.overBudgets.map(function(b){ return b.category + ' (' + M(b.spent) + ' من ' + M(b.limit) + ')'; }).join('، '));
    return { key: key, lines: lines, text: lines.join('\n') };
  }
  function fallbackCopy(t){
    try{
      var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('اتنسخ التقرير ✅');
    }catch(e){ toast('مش قادر أنسخ — جرّب تاني'); }
  }
  function copyText(t){
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(t).then(function(){ toast('اتنسخ التقرير ✅'); }, function(){ fallbackCopy(t); });
        return;
      }
    }catch(e){}
    fallbackCopy(t);
  }
  function postReportToChat(s, r){
    s.familyChat = s.familyChat || [];
    s.familyChat.push({ id: rid(), who: 'النظام', whoEmail: '', text: r.lines.join(' • '),
      time: new Date().toLocaleString('en-GB'), type: 'system' });
  }
  function auto(){
    try{
      var s = S(); if(!s || !db.profile || !db.profile.email || s.status === 'pending') return;
      var pk = prevKey();
      if(s.type === 'family'){
        if(!isOwner(s) || s.lastMonthlyReport === pk) return;
        var r = monthReport(s, pk);
        s.lastMonthlyReport = pk;
        if(r) postReportToChat(s, r);
        persist();
      } else {
        var k = 'mfa_mr_' + s.id;
        if(localStorage.getItem(k) === pk) return;
        localStorage.setItem(k, pk);
        if(monthReport(s, pk)) toast('📊 تقرير الشهر اللي فات جاهز — من القايمة ← تقرير الشهر');
      }
    }catch(e){}
  }

  /* ---------- 4) تذكير النسخ الاحتياطي ---------- */
  var WEEK = 7 * 24 * 3600 * 1000;
  function lastBackup(){ try{ return Number(localStorage.getItem('mfa_last_backup')) || 0; }catch(e){ return 0; } }
  function hasData(){ try{ return (db.spaces || []).some(function(s){ return s && (s.transactions || []).length > 0; }); }catch(e){ return false; } }
  function hideBanner(){ var b = HAS_DOM && document.getElementById('mfaXbk'); if(b) b.style.display = 'none'; }
  function backupCheck(){
    try{
      if(!HAS_DOM || !db.profile || !db.profile.email || !hasData()) return;
      var last = lastBackup();
      if(!last){ localStorage.setItem('mfa_last_backup', String(Date.now())); return; }   // مهلة أسبوع أول مرة
      if(Date.now() - last < WEEK) return;
      if(localStorage.getItem('mfa_backup_snooze') === new Date().toISOString().slice(0, 10)) return;
      var b = document.getElementById('mfaXbk');
      if(!b){
        b = document.createElement('div'); b.id = 'mfaXbk';
        b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:76px;z-index:99980;background:var(--panel,#16203a);color:var(--text,#fff);border:1px solid var(--line,#2a3550);border-radius:14px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);direction:rtl;font-size:14px';
        b.innerHTML = '<div style="margin-bottom:8px">🛟 عدّى أسبوع من آخر نسخة احتياطية. نزّل نسخة دلوقتي عشان بياناتك تبقى في أمان.</div>' +
          '<button type="button" data-bk="now" style="border:0;border-radius:10px;padding:8px 14px;margin-left:8px;cursor:pointer">📥 نزّل نسخة</button>' +
          '<button type="button" data-bk="later" style="border:0;border-radius:10px;padding:8px 14px;cursor:pointer">بعدين</button>';
        b.addEventListener('click', function(e){
          var a = e.target && e.target.getAttribute && e.target.getAttribute('data-bk');
          if(a === 'now'){ try{ exportBackup(); }catch(_){} hideBanner(); }
          else if(a === 'later'){ try{ localStorage.setItem('mfa_backup_snooze', new Date().toISOString().slice(0, 10)); }catch(_){} hideBanner(); }
        });
        document.body.appendChild(b);
      }
      b.style.display = 'block';
    }catch(e){}
  }
  if(typeof G.exportBackup === 'function'){
    var _eb = G.exportBackup;
    G.exportBackup = function(){
      var r = _eb.apply(this, arguments);
      try{ localStorage.setItem('mfa_last_backup', String(Date.now())); hideBanner(); }catch(e){}
      return r;
    };
  }

  /* ---------- 5) حالة المزامنة وحجم مساحة العيلة ---------- */
  var FS_LIMIT = 1048576, FS_SAFE = 1000000;
  function famBytes(s){
    try{
      var p = JSON.parse(JSON.stringify(s));
      p.familyChat = (s.familyChat || []).slice(-60); delete p.chat;
      if(s.archiveEnabled && G.__MFA_arch){ p.transactions = G.__MFA_arch.group(p.transactions, G.__MFA_arch.cutoff(Date.now(), 12)).recent; }
      return new Blob([JSON.stringify(p)]).size;
    }catch(e){ return 0; }
  }
  function lastSyncAt(){ var a = Number(G.__MFA_lastSync) || 0; try{ a = a || Number(localStorage.getItem('mfa_last_sync')) || 0; }catch(e){} return a; }
  function ago(t){
    if(!t) return 'لسه ما حصلتش مزامنة على الجهاز ده';
    var m = Math.round((Date.now() - t) / 60000);
    if(m < 1) return 'من أقل من دقيقة';
    if(m < 60) return 'من ' + m + ' دقيقة';
    var h = Math.round(m / 60); if(h < 48) return 'من ' + h + ' ساعة';
    return 'من ' + Math.round(h / 24) + ' يوم';
  }
  /* 7.9.109: تنبيه مبكر (من 60%) على شكل شريط فيه أزرار: نسخة احتياطية / حالة المزامنة / بعدين.
     ولو الأرشفة مفعّلة والحجم عدّى 70% بنشغّل نقل القديم تلقائيًا عشان المساحة تفضل تحت الحد. */
  function sizeWarn(){
    try{
      var s = S(); if(!s || s.type !== 'family' || s.status === 'pending') return;
      var b = famBytes(s), pct = Math.round(b / FS_LIMIT * 100);
      var el = document.getElementById('mfaXsz');
      if(pct < 60){ if(el) el.style.display = 'none'; return; }
      if(s.archiveEnabled && pct >= 70 && s.joinCode){ try{ archiveSync(s.joinCode); }catch(_){} }
      var day = new Date().toISOString().slice(0, 10);
      if(localStorage.getItem('mfa_size_warn') === day){ if(el) el.style.display = 'none'; return; }
      if(!el){
        el = document.createElement('div'); el.id = 'mfaXsz';
        el.style.cssText = 'position:fixed;left:10px;right:10px;bottom:140px;z-index:99981;background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:14px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);direction:rtl;font-size:13.5px;line-height:1.8';
        document.body.appendChild(el);
      }
      var k = pct + '|' + (s.archiveEnabled ? 1 : 0);
      if(el.getAttribute('data-k') !== k){
        el.setAttribute('data-k', k);
        el.innerHTML = '<div style="margin-bottom:8px">⚠️ مساحة العيلة وصلت <b>' + pct + '%</b> من حد المزامنة. ' +
          (pct >= 80 ? 'نزّل نسخة احتياطية وفعّل الأرشفة قبل ما المزامنة توقف.' : 'نزّل نسخة احتياطية قبل ما تكبر.') + '</div>' +
          '<button type="button" data-sz="bk" style="border:0;border-radius:10px;padding:8px 14px;margin-left:8px;cursor:pointer">📥 نزّل نسخة</button>' +
          '<button type="button" data-sz="sync" style="border:0;border-radius:10px;padding:8px 14px;margin-left:8px;cursor:pointer">🔄 حالة المزامنة</button>' +
          '<button type="button" data-sz="later" style="border:0;border-radius:10px;padding:8px 14px;cursor:pointer">بعدين</button>';
        el.onclick = function(e){
          var a = e.target && e.target.getAttribute && e.target.getAttribute('data-sz');
          if(!a) return;
          if(a === 'bk'){ try{ exportBackup(); }catch(_){} return; }
          if(a === 'later'){ try{ localStorage.setItem('mfa_size_warn', day); }catch(_){} el.style.display = 'none'; return; }
          el.style.display = 'none'; try{ open('sync'); }catch(_){}
        };
      }
      el.style.display = 'block';
    }catch(e){}
  }

  /* ---------- 4-ب) تذكير الفواتير المستحقة (7.9.109) ---------- */
  function billReminderCheck(){
    try{
      if(!HAS_DOM) return;
      var s = S(); if(!s || s.status === 'pending') return;
      var today = new Date().toISOString().slice(0, 10);
      var due = window.MfaInsights.billReminders(s, today, 3);
      var b = document.getElementById('mfaXrem');
      if(!due.length || localStorage.getItem('mfa_bill_rem_snooze') === today){ if(b) b.style.display = 'none'; return; }
      if(!b){
        b = document.createElement('div'); b.id = 'mfaXrem';
        b.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99983;background:var(--panel,#16203a);color:var(--text,#fff);border:1px solid var(--line,#2a3550);border-radius:14px;padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);direction:rtl;font-size:13.5px;line-height:1.8';
        b.addEventListener('click', function(e){
          var a = e.target && e.target.getAttribute && e.target.getAttribute('data-rem');
          if(a === 'open'){ try{ goPage('bills'); }catch(_){} b.style.display = 'none'; }
          else if(a === 'later'){ try{ localStorage.setItem('mfa_bill_rem_snooze', today); }catch(_){} b.style.display = 'none'; }
        });
        document.body.appendChild(b);
      }
      var key = today + '|' + due.map(function(x){ return x.id; }).join(',');
      if(b.getAttribute('data-k') !== key){
        b.setAttribute('data-k', key);
        b.innerHTML = '<div style="margin-bottom:8px">🔔 فواتير مستحقة: ' + due.map(function(x){
          var when = x.daysLeft < 0 ? ('فاتت من ' + Math.abs(x.daysLeft) + ' يوم') : x.daysLeft === 0 ? 'النهارده' : ('فاضل ' + x.daysLeft + ' يوم');
          return '<b>' + E(x.name) + '</b> (' + M(x.amount) + (x.currency ? ' ' + E(x.currency) : '') + ') — ' + when;
        }).join('، ') + '</div>' +
        '<button type="button" data-rem="open" style="border:0;border-radius:10px;padding:8px 14px;margin-left:8px;cursor:pointer">🧾 افتح الفواتير</button>' +
        '<button type="button" data-rem="later" style="border:0;border-radius:10px;padding:8px 14px;cursor:pointer">بعدين</button>';
      }
      b.style.display = 'block';
    }catch(e){}
  }

  /* ---------- 6) الأرشفة: الحركات الأقدم من 12 شهر في مستندات شهرية ---------- */
  G.__MFA_archFetched = G.__MFA_archFetched || {};
  var arcLast = {}, arcBusy = {};
  function targetOf(code){
    try{ return (db.spaces || []).find(function(x){ return x.joinCode === code; }) || S(); }catch(e){ return S(); }
  }
  function archBanner(show){
    if(!HAS_DOM) return;
    var b = document.getElementById('mfaXar');
    if(!show){ if(b) b.style.display = 'none'; return; }
    if(!b){
      b = document.createElement('div'); b.id = 'mfaXar';
      b.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99985;background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;border-radius:12px;padding:8px 12px;font-size:12.5px;font-weight:700;direction:rtl';
      b.textContent = '⏳ بنحمّل أرشيف الحركات القديمة... الأرصدة والتقارير مؤقتة لحد ما يخلص.';
      document.body.appendChild(b);
    }
    b.style.display = 'block';
  }
  // Old transactions that live only on this device must survive an incoming (trimmed) cloud copy.
  function keepLocalOld(space, code){
    if(!space || !space.archiveEnabled || !space.archiveCutoff) return;
    var t = targetOf(code); if(!t) return;
    var have = {}; space.transactions = space.transactions || [];
    space.transactions.forEach(function(x){ if(x && x.id) have[x.id] = 1; });
    (t.transactions || []).forEach(function(x){
      if(x && x.id && !have[x.id] && String(x.date || '') < space.archiveCutoff){ space.transactions.push(x); have[x.id] = 1; }
    });
  }
  function archiveSync(code){
    var A = G.__MFA_arch;
    if(!A || typeof G.firebaseArchiveFetch !== 'function') return Promise.resolve(false);
    if(arcBusy[code]) return arcBusy[code];
    arcBusy[code] = G.firebaseArchiveFetch(code).then(function(docs){
      var s = targetOf(code); if(!s) return false;
      var seen = G.__MFA_archSeen(code), changed = false;
      docs.forEach(function(d){
        var local = A.monthOf(s.transactions, d.month);
        var res = A.mergeMonth(local, d.txs, seen[d.month]);
        if(A.canon(local) !== A.canon(res)){
          s.transactions = (s.transactions || []).filter(function(t){ return !(t && String(t.date || '').slice(0, 7) === d.month); }).concat(res);
          changed = true;
        }
        if(A.hash(A.canon(res)) === A.hash(A.canon(d.txs))) seen[d.month] = A.hash(A.canon(d.txs));
      });
      G.__MFA_archSetSeen(code, seen);
      G.__MFA_archFetched[code] = true; arcLast[code] = Date.now();
      archBanner(false);
      if(changed){ try{ var cur = S(); if(cur && cur.id) snaps[cur.id] = snapOf(cur); }catch(e){} persist(); }
      return true;
    }).catch(function(e){
      try{ console.warn('[archive]', e); }catch(_){}
      arcLast[code] = Date.now() - 540000;       // try again in about a minute
      return false;
    }).then(function(r){ delete arcBusy[code]; return r; });
    return arcBusy[code];
  }
  function archiveSoon(space, code){
    if(!space || !space.archiveEnabled || !code) return;
    if(!G.__MFA_archFetched[code]) archBanner(true);
    if(arcBusy[code]) return;
    if(!arcLast[code] || Date.now() - arcLast[code] > 600000) archiveSync(code);
  }
  async function enableArchive(){
    var s = S();
    if(!s || s.type !== 'family' || !isOwner(s)) return toast('الأرشفة بيفعّلها مالك العيلة بس');
    if(!(await mfaConfirm('تفعيل الأرشفة؟\n\n• الحركات الأقدم من 12 شهر هتتنقل لمستندات منفصلة في السحابة وتفضل ظاهرة في التطبيق زي ما هي.\n• القرار ده مش بيرجع.\n• لازم تكون حدّثت التطبيق على كل أجهزة العيلة الأول.\n• هننزّل نسخة احتياطية تلقائيًا قبل ما نبدأ.\n\nتكمل؟',{title:'تفعيل الأرشفة',ok:'فعّل الأرشفة'}))) return;
    try{ exportBackup(); }catch(e){}
    var code = s.joinCode;
    archiveSync(code).then(function(ok){
      if(!ok) return toast('تعذر تحميل الأرشيف دلوقتي — جرّب تاني بعد شوية');
      s.archiveEnabled = true; persist();
      try{ G.firebaseSyncFamilySpace && G.firebaseSyncFamilySpace(); }catch(e){}
      toast('🗄️ اتفعّلت الأرشفة'); setTimeout(refresh, 4000);
    });
  }

  /* ---------- الواجهة (لوحة كاملة الشاشة) ---------- */
  var kind = null;
  var VERB = { add: '➕ أضاف', edit: '✏️ عدّل', del: '🗑️ حذف' };
  function box(){
    var p = document.getElementById('mfaXp'); if(p) return p;
    p = document.createElement('div'); p.id = 'mfaXp';
    p.style.cssText = 'position:fixed;inset:0;z-index:99990;background:var(--bg,var(--panel,#0b1220));color:var(--text,#fff);display:none;flex-direction:column;direction:rtl';
    p.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line,#2a3550)"><b id="mfaXt" style="flex:1;font-size:17px"></b><button id="mfaXc" type="button" style="border:0;border-radius:10px;padding:8px 14px;font-size:15px;cursor:pointer">✕ إغلاق</button></div><div id="mfaXb" style="flex:1;overflow:auto;padding:14px;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))"></div>';
    document.body.appendChild(p);
    p.querySelector('#mfaXc').onclick = close;
    p.addEventListener('click', onClick);
    p.addEventListener('keydown', function(e){ if(e.key === 'Enter' && e.target && e.target.id === 'mfaXin'){ e.preventDefault(); addItem(); } });
    return p;
  }
  function open(k){ kind = k; box().style.display = 'flex'; draw(); try{ document.getElementById('mfaXb').scrollTop = 0; }catch(e){} }
  function close(){ kind = null; var p = document.getElementById('mfaXp'); if(p) p.style.display = 'none'; }
  function refresh(){
    if(!kind) return;
    var a = document.activeElement;
    if(a && a.tagName === 'INPUT' && a.closest && a.closest('#mfaXp')) return;
    draw();
  }
  var rowCss = 'display:flex;align-items:center;gap:8px;padding:10px 4px;border-bottom:1px solid var(--line,#2a3550)';
  var btnCss = 'border:0;border-radius:10px;padding:8px 12px;font-size:14px;cursor:pointer';
  function draw(){
    var p = box(), b = p.querySelector('#mfaXb'), t = p.querySelector('#mfaXt'), s = S();
    if(!s){ b.innerHTML = ''; return; }
    if(kind === 'audit'){
      t.textContent = '📜 سجل التعديلات';
      var log = (s.auditLog || []).slice().reverse().slice(0, 150);
      b.innerHTML = log.length ? log.map(function(e){
        var c = COLLS[e.k] || { n: '' };
        return '<div style="' + rowCss + ';flex-direction:column;align-items:flex-start;gap:2px">' +
          '<div><b>' + E(e.who) + '</b> ' + (VERB[e.a] || '') + ' ' + E(c.n) + ': ' + E(e.x) + '</div>' +
          '<small style="opacity:.65">' + E(new Date(e.t).toLocaleString('en-GB')) + '</small></div>';
      }).join('') : '<p style="opacity:.7">مفيش تعديلات متسجلة لسه. أي إضافة أو تعديل أو حذف هتظهر هنا باسم اللي عملها.</p>';
    } else if(kind === 'shop'){
      t.textContent = '🛒 قائمة المشتريات';
      var items = s.shopping || [];
      var h = '<div style="display:flex;gap:8px;margin-bottom:10px"><input id="mfaXin" type="text" maxlength="80" placeholder="اكتب الحاجة المطلوبة..." style="flex:1;padding:10px;border-radius:10px;font-size:15px"><button type="button" data-act="add" style="' + btnCss + '">➕ إضافة</button></div>';
      h += items.length ? items.map(function(it){
        return '<div style="' + rowCss + '"><input type="checkbox" data-act="tg" data-id="' + E(it.id) + '"' + (it.done ? ' checked' : '') + ' style="width:20px;height:20px">' +
          '<span style="flex:1;' + (it.done ? 'text-decoration:line-through;opacity:.55' : '') + '">' + E(it.text) + (it.by ? ' <small style="opacity:.6">— ' + E(it.by) + '</small>' : '') + '</span>' +
          '<button type="button" data-act="pay" data-id="' + E(it.id) + '" style="' + btnCss + '" title="سجّل كمصروف">💸</button>' +
          '<button type="button" data-act="rm" data-id="' + E(it.id) + '" style="' + btnCss + '" title="حذف">🗑️</button></div>';
      }).join('') : '<p style="opacity:.7">القائمة فاضية. أضف اللي محتاج تشتريه، وكل أفراد العيلة هيشوفوه.</p>';
      if(items.some(function(i){ return i.done; })) h += '<div style="margin-top:12px"><button type="button" data-act="clear" style="' + btnCss + '">🧹 مسح المخلّص</button></div>';
      b.innerHTML = h;
    } else if(kind === 'sync'){
      t.textContent = '🔄 حالة المزامنة';
      var fam = s.type === 'family', bytes = famBytes(s), pct = Math.min(100, Math.round(bytes / FS_LIMIT * 100));
      var n = (s.transactions || []).length, avg = n ? Math.max(120, Math.round(bytes / Math.max(n, 1))) : 231;
      var left = Math.max(0, Math.floor((FS_SAFE - bytes) / 231));
      var col = pct >= 85 ? '#ef4444' : pct >= 60 ? '#f59e0b' : '#22c55e';
      var h3 = '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin-bottom:12px;line-height:1.9">' +
        '<div>📍 المساحة: <b>' + E(s.name || '') + '</b> (' + (fam ? 'عيلة' : 'شخصية') + ')</div>' +
        '<div>🕒 آخر مزامنة ناجحة: <b>' + E(fam ? ago(lastSyncAt()) : 'المساحة الشخصية بتتحفظ على حسابك تلقائيًا') + '</b></div>' +
        '<div>📦 الحجم: <b>' + Math.round(bytes / 1024) + ' كيلوبايت</b> من 1024 (' + pct + '%)</div>' +
        '<div style="height:12px;border-radius:8px;background:var(--line,#2a3550);overflow:hidden;margin:6px 0"><div style="height:100%;width:' + pct + '%;background:' + col + '"></div></div>' +
        '<div>🧾 عدد الحركات: <b>' + n + '</b>' + (fam ? ' — تقريبًا تقدر تسجّل <b>' + left + '</b> حركة كمان' : '') + '</div></div>';
      if(fam && pct >= 85) h3 += '<p style="color:#ef4444"><b>⚠️ قربت من الحد.</b> نزّل نسخة احتياطية دلوقتي، وبلّغ المطوّر يفعّل أرشفة السنين القديمة قبل ما المزامنة توقف.</p>';
      else if(fam && pct >= 60) h3 += '<p style="color:#f59e0b">الحجم بدأ يكبر. خلّي بالك وخد نسخة احتياطية دورية.</p>';
      else if(fam) h3 += '<p style="opacity:.75">الحجم تمام.</p>';
      if(fam){
        var A = G.__MFA_arch, cut = A ? A.cutoff(Date.now(), 12) : '';
        var oldN = (s.transactions || []).filter(function(x){ return x && String(x.date || '') < cut; }).length;
        h3 += '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin:12px 0;line-height:1.9"><b>🗄️ أرشفة الحركات القديمة</b><br>';
        if(s.archiveEnabled){
          h3 += 'مفعّلة. الحركات الأقدم من <b>' + E(cut) + '</b> (' + oldN + ' حركة عندك) محفوظة في الأرشيف بدل مستند العيلة، وبتفضل ظاهرة في التطبيق. ' +
                (G.__MFA_archFetched[s.joinCode] ? '✅ الأرشيف متحمّل على الجهاز.' : '⏳ الأرشيف بيتحمّل...');
        } else if(isOwner(s)){
          h3 += '<span style="opacity:.8">لما الحجم يكبر، تقدر تنقل الحركات الأقدم من 12 شهر لمستندات منفصلة من غير ما يضيع منها حاجة. مش بترجع، وبتحتاج إن كل أجهزة العيلة تكون محدّثة.</span><br>' +
                '<button type="button" data-act="arch" style="' + btnCss + ';margin-top:6px">🗄️ فعّل الأرشفة</button>';
        } else {
          h3 += '<span style="opacity:.8">مش مفعّلة. مالك العيلة هو اللي يقدر يفعّلها.</span>';
        }
        h3 += '</div>';
      }
      h3 += '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (fam ? '<button type="button" data-act="syncnow" style="' + btnCss + '">🔄 زامن دلوقتي</button>' : '') +
        '<button type="button" data-act="bk" style="' + btnCss + '">📥 نسخة احتياطية</button></div>';
      b.innerHTML = h3;
    } else if(kind === 'report'){
      t.textContent = '📊 تقرير الشهر';
      var pk = prevKey(), r = monthReport(s, pk), cm = monthReport(s, new Date().toISOString().slice(0, 7));
      var _rates = (db.settings && db.settings.rates) || {}, _base = (db.settings && db.settings.baseCurrency) || 'EGP';
      var _today = new Date().toISOString().slice(0, 10), _curKey = _today.slice(0, 7);
      var fc = window.MfaInsights.forecastMonth(s, _curKey, _today, _rates, _base);
      var yc = window.MfaInsights.yearCompare(s, Number(_today.slice(0, 4)), _rates, _base);
      function deltaTxt(v){ return (v > 0 ? '▲ +' : v < 0 ? '▼ −' : '') + (v === 0 ? '0' : M(Math.abs(v))); }
      var h2 = '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin-bottom:12px"><b>🔮 توقع آخر الشهر الحالي</b>' +
        (fc ? '<div style="margin-top:8px;line-height:1.9">المصروف لحد اليوم: <b>' + M(fc.soFar) + '</b><br>المتوسط اليومي: <b>' + M(fc.avgPerDay) + '</b><br>المتوقع لآخر الشهر: <b>' + M(fc.projectedExpense) + '</b><br>المتوقع يفضل لك: <b>' + M(fc.leftToSpend) + '</b></div>'
          : '<p style="opacity:.7">مفيش صرف/دخل الشهر ده لسه.</p>') + '</div>';
      h2 += '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin-bottom:12px"><b>📆 سنة ' + yc.year + ' مقابل ' + yc.prevYear + '</b>' +
        '<div style="margin-top:8px;line-height:1.9">الدخل: <b>' + M(yc.income) + '</b> (' + deltaTxt(yc.incomeDelta) + ')<br>المصروف: <b>' + M(yc.expense) + '</b> (' + deltaTxt(yc.expenseDelta) + ')<br>الصافي: <b>' + M(yc.net) + '</b></div></div>';
      [r, cm].forEach(function(x, i){
        h2 += '<div style="padding:12px;border:1px solid var(--line,#2a3550);border-radius:12px;margin-bottom:12px"><b>' + (i ? 'الشهر الحالي (لحد دلوقتي)' : 'الشهر اللي فات') + '</b>' +
          (x ? '<div style="white-space:pre-wrap;margin-top:8px;line-height:1.9">' + E(x.text) + '</div>'
            + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'
            + '<button type="button" data-act="copyrep" data-rkey="' + E(x.key) + '" style="' + btnCss + '">📋 انسخ التقرير</button>'
            + '<button type="button" data-act="sharerep" data-rkey="' + E(x.key) + '" style="' + btnCss + '">📤 شارك</button>'
            + '<button type="button" data-act="csvrep" data-rkey="' + E(x.key) + '" style="' + btnCss + '">💾 نزّل CSV</button></div>'
            : '<p style="opacity:.7">مفيش حركات في الشهر ده.</p>') + '</div>';
      });
      if(s.type === 'family' && r) h2 += '<button type="button" data-act="send" style="' + btnCss + '">📨 ابعت تقرير الشهر اللي فات لشات العيلة</button>';
      b.innerHTML = h2;
    }
  }
  function addItem(){
    var s = S(), inp = document.getElementById('mfaXin'); if(!s || !inp) return;
    var v = String(inp.value || '').trim(); if(!v) return;
    s.shopping = s.shopping || [];
    s.shopping.push({ id: rid(), text: v.slice(0, 80), done: false, by: myName(), t: Date.now() });
    inp.value = ''; persist(); draw();
    var n = document.getElementById('mfaXin'); if(n) n.focus();
  }
  async function payItem(id){
    var s = S(); if(!s) return;
    var it = (s.shopping || []).find(function(x){ return x.id === id; }); if(!it) return;
    var ans = await mfaPrompt('المبلغ اللي اتصرف على "' + it.text + '":', '', {title:'تسجيل مشترى',ok:'سجّل'});
    if(ans === null) return;
    var amt = Number(String(ans || '').replace(/[^\d.]/g, ''));
    if(!(amt > 0)) return;
    var w = (s.wallets || []).find(function(x){ return !(x.isSavings || x.kind === 'savings'); }) || (s.wallets || [])[0];
    if(!w) return toast('مفيش محفظة تسجّل عليها المصروف');
    s.transactions.push({ id: rid(), type: 'expense', title: it.text, amount: amt, currency: w.currency || 'EGP',
      walletId: w.id, category: 'أخرى', date: new Date().toISOString().slice(0, 10), note: 'من قائمة المشتريات',
      by: String((db.profile && db.profile.email) || '').toLowerCase(), byName: myName() });
    it.done = true; persist(); draw(); toast('اتسجّل كمصروف ✅');
  }
  function onClick(e){
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if(!el) return;
    var a = el.getAttribute('data-act'), id = el.getAttribute('data-id'), s = S(); if(!s) return;
    if(a === 'add') return addItem();
    if(a === 'tg'){ var it = (s.shopping || []).find(function(x){ return x.id === id; }); if(it){ it.done = !!el.checked; persist(); draw(); } return; }
    if(a === 'rm'){ s.shopping = (s.shopping || []).filter(function(x){ return x.id !== id; }); persist(); draw(); return; }
    if(a === 'clear'){ s.shopping = (s.shopping || []).filter(function(x){ return !x.done; }); persist(); draw(); return; }
    if(a === 'pay') return payItem(id);
    if(a === 'syncnow'){ try{ G.firebaseSyncFamilySpace && G.firebaseSyncFamilySpace(); toast('بحاول أزامن...'); setTimeout(refresh, 3000); }catch(_){} return; }
    if(a === 'arch') return enableArchive();
    if(a === 'bk'){ try{ exportBackup(); }catch(_){} return; }
    if(a === 'send'){ var r = monthReport(s, prevKey()); if(r){ postReportToChat(s, r); s.lastMonthlyReport = r.key; persist(); toast('اتبعت لشات العيلة ✅'); } return; }
    if(a === 'copyrep' || a === 'sharerep' || a === 'csvrep'){
      var key = el.getAttribute('data-rkey'), rep = monthReport(s, key); if(!rep) return;
      if(a === 'csvrep'){
        try{
          var base = (db.settings && db.settings.baseCurrency) || 'EGP';
          var csv = '\ufeff' + window.MfaInsights.reportCsv(rep, key, base);
          download(new Blob([csv], {type:'text/csv;charset=utf-8'}), 'my-finance-report-' + key + '.csv');
          toast('تم تنزيل التقرير ✅');
        }catch(_){ toast('مش قادر أنزل الملف على المتصفح ده'); }
        return;
      }
      if(a === 'sharerep' && navigator.share){
        try{ navigator.share({title:'تقرير شهر ' + key, text: rep.text}).catch(function(){}); return; }catch(_){}
      }
      copyText(rep.text);
      return;
    }
  }

  /* ---------- ربط القوايم ---------- */
  var ITEMS = [['audit', '📜', 'سجل التعديلات'], ['shop', '🛒', 'قائمة المشتريات'], ['report', '📊', 'تقرير الشهر'], ['sync', '🔄', 'حالة المزامنة']];
  function inject(){
    if(!HAS_DOM) return;
    [['.more-grid', 0], ['.top-dropdown-grid', 0], ['#sideNav', 1]].forEach(function(spec){
      var host = document.querySelector(spec[0]);
      if(!host || host.querySelector('[data-mfax]')) return;
      ITEMS.forEach(function(it){
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-mfax', it[0]);
        b.innerHTML = spec[1] ? '<span class="ico">' + it[1] + '</span>' + it[2] : it[1] + ' ' + it[2];
        host.appendChild(b);
      });
    });
  }

  /* ---------- تركيب كل ده على التطبيق ---------- */
  var _p = persist;
  persist = function(){
    try{ scan(); }catch(e){}
    var r = _p.apply(this, arguments);
    try{ if(HAS_DOM) refresh(); }catch(e){}
    return r;
  };
  if(typeof G.__MFA_applyFamilySpace === 'function'){
    var _a = G.__MFA_applyFamilySpace;
    G.__MFA_applyFamilySpace = function(space, code){
      try{ keepLocalOld(space, code); }catch(e){}
      var r = _a.apply(this, arguments);
      try{ archiveSoon(space, code); }catch(e){}
      try{ var s = S(); if(s && s.id) snaps[s.id] = snapOf(s); }catch(e){}
      try{ if(HAS_DOM) refresh(); }catch(e){}
      return r;
    };
  }
  try{ var s0 = S(); if(s0 && s0.id) snaps[s0.id] = snapOf(s0); }catch(e){}

  if(HAS_DOM){
    document.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('[data-mfax]') : null; if(!b) return;
      e.preventDefault(); e.stopPropagation();
      try{ toggleMoreSheet(false); }catch(_){}
      try{ toggleTopMenu(false); }catch(_){}
      open(b.getAttribute('data-mfax'));
    }, true);
    inject(); setInterval(inject, 4000);
    setTimeout(auto, 25000); setInterval(auto, 300000);
    setTimeout(backupCheck, 12000); setInterval(backupCheck, 600000);
    setTimeout(sizeWarn, 30000); setInterval(sizeWarn, 1800000);
    setTimeout(billReminderCheck, 8000); setInterval(billReminderCheck, 600000);
  }
  G.__mfaX = { archiveSync: archiveSync, keepLocalOld: keepLocalOld, enableArchive: enableArchive, famBytes: famBytes, ago: ago, scan: scan, monthReport: monthReport, prevKey: prevKey, snapOf: snapOf, snaps: snaps, auto: auto, sizeWarn: sizeWarn, billReminderCheck: billReminderCheck, open: open };
})();
;


/* ---- block @fixes-7.9.87 ---- */
/* ===== 7.9.87: رقم الإصدار قبل الدخول + سياسة الخصوصية + تغيير كلمة المرور + تحديث النسخة ===== */
(function(){
  'use strict';

  /* 1) رقم الإصدار ظاهر على شاشة الدخول */
  function paintAuthBuild(){
    try{
      var el=document.getElementById('authBuildNote');
      if(!el) return;
      el.textContent='الإصدار '+String(window.__MFA_VERSION||'')+' · '+String(window.__MFA_BUILD_ID||'');
    }catch(e){}
  }
  paintAuthBuild();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paintAuthBuild);
  setTimeout(paintAuthBuild,800); setTimeout(paintAuthBuild,3000);

  /* 2) سياسة الخصوصية والبيانات */
  window.__MFA_showPrivacy = function(){
    var html=''
      +'<div style="line-height:1.95;font-size:14px">'
      +'<p><b>بياناتك بتتخزن فين</b><br>كل حركاتك وميزانياتك ومحافظك وأهدافك وأصولك وشات العيلة بتتخزن في حسابك على Firebase Firestore (خدمة تخزين من جوجل)، ونسخة على المتصفح عشان التطبيق يفتح من غير نت.</p>'
      +'<p><b>مين يقدر يشوفها</b><br>أنت، وأي فرد تدعوه لمساحة العيلة. الشات الخاص بينك وبين فرد بيظهر للاتنين بس. مفيش حد تالت بيشوف بياناتك.</p>'
      +'<p><b>كلمة المرور</b><br>كلمة المرور بتتحفظ عند Firebase Auth مش في التطبيق، ومش بنقدر نشوفها. استخدم كلمة مرور قوية ومتشاركهاش.</p>'
      +'<p><b>خدمات خارجية</b><br>التطبيق بينده على: Firebase (تخزين ودخول)، خطوط جوجل (شكل الخط)، وDaleelak (أسعار الذهب والعملات). الخدمات دي بتشوف عنوان الإنترنت بتاعك زي أي موقع بتفتحه.</p>'
      +'<p><b>مفيش بيع للبيانات</b><br>مفيش مشاركة أو بيع لأي بياناتك مع أي جهة لأي غرض تجاري.</p>'
      +'<p><b>حذف البيانات</b><br>من الإعدادات: «حذف الحساب نهائيًا» بيمسح حسابك وبياناتك السحابية. «امسح بياناتي السحابية» بيمسح البيانات وبيسيب الحساب.</p>'
      +'<p class="muted tiny">ملاحظة: التطبيق مش بنك ومش بيحفظ فلوس؛ هو دفتر حسابات ومساحة للعيلة. أي حد يعرف بريدك وكلمة مرورك يقدر يدخل، فخلي كلمة المرور لنفسك.</p>'
      +'</div>';
    try{ if(window.modal) return modal('🔒 سياسة الخصوصية والبيانات', html); }catch(e){}
    if(window.mfaAlert) window.mfaAlert('سياسة الخصوصية والبيانات: بياناتك بتتخزن على Firebase Firestore ونسخة على المتصفح، ويشوفها أنت وأفراد عيلتك المدعوون بس. كلمة المرور عند Firebase مش عند التطبيق.', {title:'سياسة الخصوصية'});
  };

  /* 3) تغيير كلمة المرور من جوه التطبيق */
  window.__MFA_changePassModal = function(){
    if(!window.__MFA_appShown){ try{ toast('ادخل الأول'); }catch(e){} return; }
    var html=''
      +'<div class="form-grid">'
      +'<label>كلمة المرور الحالية<input id="cpOld" class="field" type="password" dir="ltr" autocomplete="current-password"></label>'
      +'<label>كلمة المرور الجديدة (٦ أحرف على الأقل)<input id="cpNew" class="field" type="password" dir="ltr" autocomplete="new-password"></label>'
      +'<label>تأكيد كلمة المرور الجديدة<input id="cpNew2" class="field" type="password" dir="ltr" autocomplete="new-password"></label>'
      +'</div>'
      +'<p id="cpMsg" class="muted tiny" style="margin:10px 0"></p>'
      +'<button class="btn primary" id="cpSave">حفظ كلمة المرور</button>'
      +'<p class="muted tiny" style="margin-top:10px">لو نسيت كلمة المرور الحالية، اخرج واستخدم «نسيت كلمة المرور؟» في شاشة الدخول — هيبعتلك رابط على بريدك.</p>';
    try{ modal('🔑 تغيير كلمة المرور', html); }catch(e){ return; }
    var btn=document.getElementById('cpSave');
    if(!btn) return;
    btn.addEventListener('click', function(){
      var o=(document.getElementById('cpOld')||{}).value||'';
      var n=(document.getElementById('cpNew')||{}).value||'';
      var n2=(document.getElementById('cpNew2')||{}).value||'';
      var msg=document.getElementById('cpMsg');
      function say(t,cls){ if(msg){ msg.textContent=t; msg.className=cls||'muted tiny'; } }
      if(!o){ return say('اكتب كلمة المرور الحالية','negative'); }
      if(n.length<6){ return say('كلمة المرور الجديدة لازم ٦ أحرف على الأقل','negative'); }
      if(n!==n2){ return say('التأكيد مش مطابق لكلمة المرور الجديدة','negative'); }
      if(!window.__MFA_updatePassword){ return say('مش قادر أوصل لخدمة الدخول دلوقتي — جرّب بعد شوية','negative'); }
      btn.disabled=true; say('بنجرب كلمة المرور الحالية...');
      window.__MFA_updatePassword(o,n).then(function(){
        say('تم تغيير كلمة المرور ✅ استخدم الجديدة من المرة الجاية','positive');
        btn.textContent='تم ✅';
        setTimeout(function(){ try{ closeModal(); }catch(e){} },1600);
      }).catch(function(e){
        btn.disabled=false;
        var c=(e&&e.code)||'';
        var t=c==='auth/wrong-password'||c==='auth/invalid-credential'?'كلمة المرور الحالية غلط'
             :c==='auth/weak-password'?'كلمة المرور الجديدة ضعيفة — ٦ أحرف على الأقل'
             :c==='auth/too-many-requests'?'محاولات كتير — استنى شوية وجرب تاني'
             :c==='auth/requires-recent-login'?'لازم تسجل خروج وتدخل تاني قبل التغيير'
             :c==='auth/network-request-failed'?'النت وقع — جرّب تاني'
             :'تعذر تغيير كلمة المرور'+(c?(' ('+c+')'):'');
        say(t,'negative');
      });
    });
  };

  /* 4) تحديث النسخة: الـservice worker الجديد بياخد السيطرة → إعادة تحميل واحدة بس */
  try{
    if('serviceWorker' in navigator && navigator.serviceWorker){
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function(){
        if(!hadController) return;               /* أول تثبيت: مفيش إعادة تحميل */
        var k='mfa_sw_reload_'+String(window.__MFA_BUILD_ID||'');
        try{ if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k,'1'); }catch(e){}
        try{ location.reload(); }catch(e){}
      });
    }
  }catch(e){}
})();


/* ---- block @google-7.9.88 ---- */
/* زرار «الدخول بجوجل» بيظهر بس لو المزوّد متفعّل في الكود (GOOGLE_SIGNIN_ENABLED) */
(function(){
  'use strict';
  if(!window.__MFA_GOOGLE_ENABLED) return;
  function show(){
    try{ var w=document.getElementById('googleWrap'); if(w && w.style.display==='none') w.style.display='block'; }catch(e){}
  }
  show();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', show);
  setTimeout(show, 500); setTimeout(show, 2000);
  window.__MFA_googleSignIn = function(){
    var msg=document.getElementById('authMsg');
    try{
      if(window.firebaseSignIn){ window.firebaseSignIn(); return; }
    }catch(e){}
    if(msg){ msg.textContent='مش قادر أفتح جوجل دلوقتي — ادخل بالبريد وكلمة المرور'; msg.className='negative'; }
  };
})();

/* ---- IOU ledger (دفتر ديون بين أفراد العائلة) ---- */
function iouCard(s){
  try{
    var list = s.ioUs || [];
    var open = list.filter(function(x){ return !x.settled; });
    var html = open.map(function(x){
      return '<div class="item"><div class="item-main"><b>'+esc(x.from||'')+' → '+esc(x.to||'')+'</b><small>'+money(x.amount||0)+' · '+esc(x.note||'')+'</small></div><button class="btn small" onclick="window.__MFA_settleIOU && window.__MFA_settleIOU(\''+x.id+'\')">✅ تسوية</button></div>';
    }).join('') || '<small class="muted">مفيش ديون مفتوحة.</small>';
    var settled = list.filter(function(x){ return x.settled; }).length;
    return '<div class="card section"><h3>📒 دفتر الديون (IOU) — '+open.length+' مفتوح · '+settled+' مسوّى</h3>'+html+
      '<div class="form-grid" style="margin-top:10px"><label>من<input class="field" id="iouFrom" placeholder="اسم الدائن"></label><label>إلى<input class="field" id="iouTo" placeholder="اسم المدين"></label><label>المبلغ<input class="field" type="number" id="iouAmt"></label><label>ملاحظة<input class="field" id="iouNote"></label></div>'+
      '<button class="btn primary section" onclick="window.__MFA_addIOU && window.__MFA_addIOU()">＋ إضافة دين</button></div>';
  }catch(e){ return ''; }
}
window.__MFA_addIOU = function(){
  var s = current();
  if(!s) return;
  var from = ($('iouFrom')||{}).value||''; var to = ($('iouTo')||{}).value||''; var amt = Number(($('iouAmt')||{}).value)||0; var note = ($('iouNote')||{}).value||'';
  if(!from||!to||!(amt>0)){ toast('أكمل الحقول (من/إلى/مبلغ)'); return; }
  s.ioUs = s.ioUs || [];
  s.ioUs.push({id:'iou_'+Date.now(), from:from, to:to, amount:amt, note:note, settled:false, date:new Date().toISOString().slice(0,10)});
  persist(); toast('تمت إضافة الدين ✅');
};
window.__MFA_settleIOU = function(id){
  var s = current();
  if(!s||!s.ioUs) return;
  var it = s.ioUs.filter(function(x){ return x.id===id; })[0];
  if(it){ it.settled=true; it.settledAt=new Date().toISOString().slice(0,10); }
  persist(); toast('تمت التسوية ✅');
};

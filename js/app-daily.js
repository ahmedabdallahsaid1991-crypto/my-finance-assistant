/* ---- block @4026 ---- */
/* ===== 7.9.34: one number per person - المسموح تصرفه النهاردة ===== */
(function(){
  function num(x){ return Number(x)||0; }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(num(x))); } }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function base(x){ try{ return toBase(x.amount,x.currency); }catch(e){ return num(x.amount); } }
  function month(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function daysLeft(){
    var d=new Date();
    var last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    return Math.max(1,last-d.getDate()+1);
  }
  function memberKey(m){ return String((m&&(m.email||m.id))||''); }
  function spentOf(s,m){
    var mm=month(), em=String((m&&m.email)||'').toLowerCase(), nm=String((m&&m.name)||'').trim();
    if(!em && !nm) return 0;
    return (s.transactions||[]).filter(function(t){
      if(!t||t.type!=='expense'||String(t.date||'').slice(0,7)!==mm) return false;
      if(em && String(t.by||'').toLowerCase()===em) return true;
      if(!t.by && nm && String(t.byName||'').trim()===nm) return true;
      return false;
    }).reduce(function(a,t){ return a+base(t); },0);
  }
  /* الالتزامات اللي لسه عليها الدور قبل آخر الشهر بتتحجز من الفاضي قبل ما نقسم على الأيام */
  window.__mfaBillsReserve=function(s){
    s=s||S(); if(!s) return 0;
    var now=new Date(), mk=month();
    var last=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
    var today=now.getDate();
    return (s.bills||[]).filter(function(b){
      if(!b) return false;
      if(String(b.paidMonth||'')===mk) return false;
      var day=Math.max(1,Math.min(last,Number(b.day)||1));
      return day>=today;
    }).reduce(function(a,b){ return a+base(b); },0);
  };
  window.__mfaDaily=function(s,m){
    s=s||S(); m=m||{};
    var allow=num(m.allowance), spent=spentOf(s,m), reserve=window.__mfaBillsReserve(s);
    var left=allow-spent-reserve, days=daysLeft();
    return {allow:allow,spent:spent,reserve:reserve,left:left,days:days,daily:allow>0?Math.max(0,Math.floor(left/days)):null};
  };
  function meMember(s){
    try{ var me=myMember(s); if(me) return me; }catch(e){}
    var em=String((db.profile&&db.profile.email)||'').toLowerCase();
    var hit=(s.members||[]).filter(function(m){ return String(m.email||'').toLowerCase()===em; })[0];
    if(hit) return hit;
    return (s.members||[]).filter(function(m){ return m.role==='owner'; })[0]||(s.members||[])[0]||null;
  }

  /* ---- set a member's monthly budget in one tap ---- */
  window.__mfaSetAllow=function(key,name){
    var s=S(); if(!s) return;
    var m=(s.members||[]).filter(function(x){ return memberKey(x)===String(key); })[0];
    if(!m) return;
    var label=String(name||m.name||'العضو');
    try{
      simpleModal('ميزانية '+label+' الشهرية',
        '<p class="muted tiny" style="margin:0 0 10px">اكتب المبلغ اللي مسموح لـ'+esc(label)+' يصرفه في الشهر. هنقسم الفاضل منه على أيام الشهر ونطلع رقم النهاردة.</p>'
        +'<label>الميزانية الشهرية<input id="allowInput" class="field" type="number" inputmode="numeric" min="0" value="'+(num(m.allowance)||'')+'" placeholder="مثال: 8000"></label>',
        function(){
          var el=document.getElementById('allowInput');
          var v=Math.max(0,Number(el&&el.value)||0);
          m.allowance=v;
          try{ persist(); }catch(e){}
          try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
          try{ closeModal(); }catch(e){}
          try{ render(); }catch(e){}
          try{ toast(v?('تم حفظ ميزانية '+label+' ✅'):'تم مسح الميزانية'); }catch(e){}
        });
    }catch(e){}
  };

  /* ---- home screen: one number ---- */
  window.__mfaDailyCard=function(s){
    s=s||S(); if(!s) return '';
    var m=meMember(s);
    if(!m) return '';
    var d=window.__mfaDaily(s,m);
    var key=memberKey(m), name=String(m.name||'أنت');
    var head='<div class="mfa-daily-head"><h3>المسموح تصرفه النهاردة</h3><span class="mfa-daily-who">'+esc(name)+'</span></div>';
    if(d.daily===null){
      return '<div class="card section mfa-daily mfa-daily-empty">'+head
        +'<p class="mfa-daily-none">لسه مفيش ميزانية شهرية محددة ليك، فمفيش رقم أقدر أطلعه.</p>'
        +'<button class="btn primary" onclick="__mfaSetAllow(\''+esc(key)+'\',\''+esc(name)+'\')">حدد ميزانيتك الشهرية</button>'
        +'<p class="mfa-daily-foot">أول ما تحددها هقسم الفاضل منها على أيام الشهر وأقولك تصرف كام النهاردة.</p></div>';
    }
    var over=d.left<0;
    return '<div class="card section mfa-daily'+(over?' mfa-daily-over':'')+'">'+head
      +'<div class="mfa-daily-num">'+M(d.daily)+'</div>'
      +'<p class="mfa-daily-foot">فاضل من ميزانية الشهر '+M(d.left)+' على '+d.days+' '+((d.days>=2&&d.days<=10)?'أيام':'يوم')+' — ميزانيتك '+M(d.allow)+' وصرفت '+M(d.spent)+'.'
      +(over?' خلصت ميزانية الشهر ✅':'')+'</p>'
      +'<button class="btn small" onclick="__mfaSetAllow(\''+esc(key)+'\',\''+esc(name)+'\')">تعديل الميزانية</button></div>';
  };

  /* ---- family view: one row per member ---- */
  /* ---- the house's own money: shared bills + untagged expenses ---- */
  window.__mfaHouse=function(s){
    s=s||S();
    var mm=month();
    var shared=(s.transactions||[]).filter(function(t){
      if(!t||t.type!=='expense'||String(t.date||'').slice(0,7)!==mm) return false;
      if(t.source) return t.source==='family';
      var by=String(t.by||'').trim(), bn=String(t.byName||'').trim();
      if(t.house===1 || by==='house') return true;
      if(bn==='البيت' || bn==='بيت' || bn==='البيت (مش باسم حد)') return true;
      return !by && !bn;                       // nobody's name on it = the house's
    });
    var spent=shared.reduce(function(a,t){ return a+base(t); },0);
    var budget=num(s.houseBudget);
    var left=budget-spent, days=daysLeft();
    return {spent:spent,budget:budget,left:left,days:days,daily:budget>0?Math.max(0,Math.floor(left/days)):null,count:shared.length};
  };
  window.__mfaSetHouseBudget=function(){
    var s=S(); if(!s) return;
    try{
      simpleModal('ميزانية البيت الشهرية',
        '<p class="muted tiny" style="margin:0 0 10px">دي فلوس البيت: الإيجار والفواتير وأي مصروف مش متسجل باسم حد. ميزانية كل فرد تفضل لوحدها ومش بتتأثر بيها.</p>'
        +'<label>ميزانية البيت في الشهر<input id="houseBudgetInput" class="field" type="number" inputmode="numeric" min="0" value="'+(num(s.houseBudget)||'')+'" placeholder="مثال: 9000"></label>',
        function(){
          var el=document.getElementById('houseBudgetInput');
          s.houseBudget=Math.max(0,Number(el&&el.value)||0);
          try{ persist(); }catch(e){}
          try{ if(window.firebaseMarkDirty) window.firebaseMarkDirty(); }catch(e){}
          try{ closeModal(); }catch(e){}
          try{ render(); }catch(e){}
          try{ toast(s.houseBudget?'تم حفظ ميزانية البيت ✅':'تم مسح ميزانية البيت'); }catch(e){}
        });
    }catch(e){}
  };

  window.__mfaDailyFamilyCard=function(s){
    s=s||S(); if(!s) return '';
    var members=(s.members||[]).filter(Boolean);
    var house=window.__mfaHouse(s);
    var houseRow='<div class="mfa-drow mfa-drow-house"><div class="mfa-drow-main"><b>فلوس البيت 🏠</b>'
      +'<small>الإيجار والفواتير وأي مصروف من غير اسم حد — بتتخصم من البيت، مش من حد</small>'
      +'<small class="muted">'+(house.daily===null
          ? ('مصروف البيت الشهر ده '+M(house.spent)+' في '+house.count+' حركة — ومفيش ميزانية للبيت محددة')
          : ('مصروف البيت الشهر ده '+M(house.spent)+' من ميزانية '+M(house.budget)+' — فاضل '+M(house.left)+' على '+house.days+' '+((house.days>=2&&house.days<=10)?'أيام':'يوم')))+'</small></div>'
      +'<div class="mfa-drow-side">'+(house.daily===null
          ? '<span class="mfa-row-none">لسه مفيش ميزانية للبيت</span>'
          : '<b class="mfa-row-num'+(house.left<0?' over':'')+'">'+M(house.daily)+'</b>')
      +'<button class="btn small" onclick="__mfaSetHouseBudget()">'+(house.daily===null?'حدد':'تعديل')+'</button></div></div>';
    var rows=members.map(function(m){
      var d=window.__mfaDaily(s,m), key=memberKey(m), name=String(m.name||'عضو');
      var rel=String(m.rel||'').trim()||(m.role==='owner'?'رب الأسرة':m.role==='admin'?'مدير':'عضو');
      var noAcc=(!m.email)?' · من غير حساب':'';
      var value=d.daily===null
        ? '<span class="mfa-row-none">لسه مفيش ميزانية ليه</span>'
        : '<b class="mfa-row-num'+(d.left<0?' over':'')+'">'+M(d.daily)+'</b>';
      var sub=d.daily===null
        ? 'حدد ميزانيته عشان يطلع رقمه'
        : ('فاضل له '+M(d.left)+' من ميزانيته '+M(d.allow)+' على '+d.days+' '+((d.days>=2&&d.days<=10)?'أيام':'يوم')+' — دي فلوسه هو');
      return '<div class="mfa-drow"><div class="mfa-drow-main"><b>'+esc(name)+'</b><small>'+esc(rel)+noAcc+'</small><small class="muted">'+esc(sub)+'</small></div>'
        +'<div class="mfa-drow-side">'+value
        +'<button class="btn small" onclick="__mfaSetAllow(\''+esc(key)+'\',\''+esc(name)+'\')">'+(d.daily===null?'حدد':'تعديل')+'</button></div></div>';
    }).join('');
    return '<div class="card section mfa-daily-family"><div class="row between wrap"><div><div class="mfa-daily-title">المسموح تصرفه النهاردة</div>'
      +'<p class="muted tiny" style="margin:4px 0 0">لكل واحد رقمه من ميزانيته هو — والبيت ليه رقمه من فلوس البيت. فاتورة البيت مش بتقلل رقم حد.</p></div>'
      +'<span class="pill">'+members.length+' أفراد + البيت</span></div>'
      +'<div class="mfa-dlist">'+houseRow+'</div>'
      +'<div class="mfa-split">كل فرد لوحده</div>'
      +'<div class="mfa-dlist">'+rows+'</div></div>';
  };
})();
;

/* ---- block @4197 ---- */
(function(){
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{
        var card=document.querySelector('.mfa-daily-family');
        if(card){
          var det=card.closest?card.closest('details.acc'):null;
          if(det&&det.parentNode){ det.parentNode.insertBefore(card,det); det.parentNode.removeChild(det); }
          if(card.parentNode&&card.parentNode.firstElementChild!==card) card.parentNode.insertBefore(card,card.parentNode.firstChild);
        }
      }catch(e){}
      return out;
    };
    window.render.__mfaDailyWrapped=1;
  }
})();
;

/* ---- block @4217 ---- */
/* ===== 7.9.36: مدخرات العيلة للكل، وتحويشتي للفرد ===== */
(function(){
  function num(x){ return Number(x)||0; }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(num(x))); } }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function isFam(s){ return !!(s&&s.type==='family'); }
  window.__mfaSavingsLabel=function(s){ return isFam(s||S())?'مدخرات العيلة':'تحويشتي'; };
  function pot(s){
    s=s||S()||{};
    var ws=(s.wallets||[]).filter(function(w){ return w&&(w.isSavings||w.kind==='savings'); });
    var raw=ws.reduce(function(a,w){ return a+(typeof walletBalance==='function'?walletBalance(s,w):num(w.opening)); },0);
    var mm=(function(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } })();
    var gap=(s.transactions||[]).filter(function(t){ return t&&Number(t.uncovered)>0&&String(t.date||'').slice(0,7)===mm; })
      .reduce(function(a,t){ return a+Number(t.uncovered); },0);
    return {total:Math.max(0,raw),raw:raw,short:raw<0?-raw:0,uncovered:gap,wallets:ws,goals:(s.goals||[])};
  }
  window.__mfaPot=pot;

  window.__mfaSavingsCard=function(s){
    s=s||S(); if(!s) return '';
    var label=window.__mfaSavingsLabel(s), p=pot(s);
    var saved=p.goals.reduce(function(a,g){ return a+num(g.saved); },0);
    var target=p.goals.reduce(function(a,g){ return a+num(g.target); },0);
    var rows=p.goals.map(function(g){
      var sv=num(g.saved), tg=num(g.target), pct=tg?Math.min(100,Math.round(sv/tg*100)):0;
      return '<div class="mfa-pot-goal"><div class="row between"><b>'+esc(g.name)+'</b><small class="muted">'+M(sv)+' من '+M(tg)+' ('+pct+'%)</small></div>'
        +'<div class="mfa-pot-bar"><i style="width:'+pct+'%"></i></div></div>';
    }).join('');
    return '<div class="card section mfa-pot"><div class="row between wrap"><div>'
      +'<div class="mfa-pot-title">'+(isFam(s)?'💰 ':'🪙 ')+label+'</div>'
      +'<p class="muted tiny" style="margin:4px 0 0">'+(isFam(s)?'فلوس العيلة كلها في مكان واحد — كل فرد يشوفها.':'فلوسك انت لوحدك — مش بتتخلط مع فلوس البيت.')+'</p></div>'
      +(isFam(s)?'<span class="pill">للعيلة كلها</span>':'<span class="pill">شخصي</span>')+'</div>'
      +'<div class="mfa-pot-num">'+M(p.total)+'</div>'
      +'<p class="mfa-pot-foot">'+(p.goals.length?('فيها '+p.goals.length+' هدف — محوّش '+M(saved)+' من '+M(target)+'.'):'')+(p.goals.length?'':'')+'</p>'
      +((p.short>0)?('<p class="mfa-pot-warn">⚠️ اتصرف من المدخرات أكتر من اللي فيها بـ '+M(p.short)+' — الرقم اللي فوق هو المتاح فعلاً (صفر)، والفرق لازم يتغطى من دخل أو يتسجل دين.</p>'):'')
      +((p.uncovered>0)?('<p class="mfa-pot-warn">فيه حركات الشهر ده مش مغطاة بـ '+M(p.uncovered)+' — شوفها في الحركات.</p>'):'')
      +(rows?'<div class="mfa-pot-list">'+rows+'</div>':'')
      +'</div>';
  };

  /* savings page (الأهداف) gets the pot on top and the right words */
  var _goals=window.goals;
  if(typeof _goals==='function'){
    window.goals=function(s){
      var out=_goals.apply(this,arguments);
      try{
        var label=window.__mfaSavingsLabel(s);
        out=String(out).replace('خططك وأهدافك المستقبلية', isFam(s)?('خطط العيلة وأهدافها — كلها من '+label):('خططك وأهدافك — كلها من '+label));
      }catch(e){}
      return window.__mfaSavingsCard(s)+out;
    };
  }
  /* savings wallets say whose money they are */
  var _wallets=window.wallets;
  if(typeof _wallets==='function'){
    window.wallets=function(s){
      var out=String(_wallets.apply(this,arguments));
      var pref=isFam(s)?'💰 مدخرات العيلة: ':'💰 تحويشتي: ';
      return out.split('💰 ادخار: ').join(pref);
    };
  }
  /* the family view carries the shared pot next to the household line */
  var _fam=window.__mfaDailyFamilyCard;
  if(typeof _fam==='function'){
    window.__mfaDailyFamilyCard=function(s){
      var out=_fam.apply(this,arguments);
      try{
        var p=pot(s);
        var row='<div class="mfa-drow mfa-drow-pot"><div class="mfa-drow-main"><b>مدخرات العيلة 💰</b>'
          +'<small>فلوس العيلة المحوّشة — كل فرد يشوفها، والأهداف كلها تحتها</small>'
          +'<small class="muted">'+(p.goals.length?('فيها '+p.goals.length+' هدف — محوّش '+M(p.goals.reduce(function(a,g){return a+num(g.saved);},0))+' من '+M(p.goals.reduce(function(a,g){return a+num(g.target);},0))):'مفيش أهداف مسجلة تحتها')
          +((window.__mfaPotSpent&&window.__mfaPotSpent(s,'family'))?(' · اتخصم منها الشهر ده '+M(window.__mfaPotSpent(s,'family'))):'')
          +((p.short>0)?(' · ⚠️ اتصرف أكتر من اللي فيها بـ '+M(p.short)+' (مش مغطى)'):'')
          +((p.uncovered>0)?(' · حركات مش مغطاة '+M(p.uncovered)):'')+'</small></div>'
          +'<div class="mfa-drow-side"><b class="mfa-row-num">'+M(p.total)+'</b><button class="btn small" onclick="__mfaGoGoals()">افتح</button></div></div>';
        out=String(out).replace('<div class="mfa-split">', row+'<div class="mfa-split">');
      }catch(e){}
      return out;
    };
  }
  window.__mfaGoGoals=function(){ try{ goPage('goals'); }catch(e){} };
  /* the assistant speaks the same words */
  var _sa=window.smartAssistant;
  if(typeof _sa==='function'){
    window.smartAssistant=function(text){
      var t=String(text||'');
      var isSavings=/حوشت|تحويش|مدخرات|ادخار|اهداف|أهداف|هدف/.test(t);
      var isWrite=/^\s*(ادخرت|حوشت)\s*\d/.test(t);
      if(isSavings && !isWrite){
        var s=S(); var label=window.__mfaSavingsLabel(s), p=pot(s);
        if(!p.goals.length) return 'مفيش أهداف تحت '+label+' لسه. '+label+' دلوقتي '+M(p.total)+'.';
        return label+' دلوقتي '+M(p.total)+' وفيها '+p.goals.length+' هدف:\n'
          +p.goals.map(function(g){ var sv=num(g.saved), tg=num(g.target); return '• '+g.name+': '+M(sv)+' من '+M(tg)+' ('+(tg?Math.round(sv/tg*100):0)+'%)'; }).join('\n')
          +(isFam(s)?'\nدي فلوس العيلة كلها، مش فلوس حد لوحده.':'\nدي فلوسك انت لوحدك.');
      }
      return _sa.apply(this,arguments);
    };
  }
})();
;

/* ---- block @4320 ---- */
/* ===== 7.9.36b: every expense has a source — البيت ولا تحويشة مين ===== */
(function(){
  function num(x){ return Number(x)||0; }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(num(x))); } }
  function S(){ try{ return current(); }catch(e){ return null; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function key(m){ return 'm:'+String((m&&(m.email||m.id))||''); }
  function members(s){ return (s.members||[]).filter(Boolean); }
  function memberByKey(s,k){ var kk=String(k||''); return members(s).filter(function(m){ return key(m)===kk; })[0]; }

  /* the pot a source points at, created the first time it is needed */
  window.__mfaPotWallet=function(s,src){
    s=s||S(); if(!s||!src||src==='unassigned') return null;
    var cur=(s.wallets||[])[0]?((s.wallets||[])[0].currency||'EGP'):'EGP';
    var w=(s.wallets||[]).filter(function(x){ return x&&x.potKey===src; })[0];
    if(w) return w;
    var name= src==='family' ? '💰 مدخرات الأسرة' : ('💰 تحويشة '+((memberByKey(s,src)||{}).name||'فرد'));
    w={id:uid(),name:name,kind:'savings',isSavings:true,potKey:src,currency:cur,opening:0};
    s.wallets=s.wallets||[]; s.wallets.push(w);
    return w;
  };
  window.__mfaSrcName=function(s,src){
    if(src==='family') return 'مدخرات الأسرة';
    var m=memberByKey(s,src);
    return 'تحويشة '+(m?String(m.name||'فرد'):'فرد');
  };

  /* ---- the chooser inside the add-expense form ---- */
  function catNow(){
    var c=document.getElementById('txCategory');
    var v=(c&&c.value)||'';
    var n=document.getElementById('txCategoryNew');
    if(n&&String(n.value||'').trim()) v=String(n.value).trim();
    return String(v||'').trim();
  }
  function remembered(cat){
    try{ var m=(db.settings&&db.settings.srcByCat)||{}; return m[cat]||''; }catch(e){ return ''; }
  }
  function remember(cat,src){
    try{ db.settings=db.settings||{}; db.settings.srcByCat=db.settings.srcByCat||{}; if(cat) db.settings.srcByCat[cat]=src; }catch(e){}
  }
  function paint(){
    var s=S(); if(!s) return;
    var box=document.getElementById('mfaSrcBox'); if(!box) return;
    var type=(document.getElementById('txType')||{}).value;
    box.style.display = type==='expense' ? 'block' : 'none';
    if(type!=='expense') return;
    var chips=document.getElementById('mfaSrcChips'); if(!chips) return;
    if(!window.__mfaTxTouched){ window.__mfaTxSrc=remembered(catNow()); }
    var cur=window.__mfaTxSrc||'';
    var pots={};
    (s.wallets||[]).forEach(function(w){ if(w&&w.potKey) pots[w.potKey]=w; });
    var html='';
    if(pots['family']) html+='<button type="button" class="mfa-src-chip'+(cur==='family'?' on':'')+'" data-src="family">مدخرات الأسرة</button>';
    members(s).forEach(function(m){ var k=key(m); if(!pots[k]) return; html+='<button type="button" class="mfa-src-chip'+(cur===k?' on':'')+'" data-src="'+esc(k)+'">تحويشة '+esc(String(m.name||'فرد'))+'</button>'; });
    if(!html) html='<span class="muted tiny">مفيش مصدر متسجل للحركة دي، وده عادي ومش مطلوب دلوقتي. محتاج.</span>';
    chips.innerHTML=html;
    var note=document.getElementById('mfaSrcNote');
    if(note){
      if(cur==='family') note.textContent='هيتخصم من مدخرات الأسرة ✅ — ده اختيارك في الفئة دي قبل كده، تقدر تغيّره.';
      else if(cur) note.textContent='هيتخصم من '+window.__mfaSrcName(s,cur)+' ✅ — ده اختيارك في الفئة دي قبل كده، تقدر تغيّره.';
      else note.textContent='لسه مختارتش — لو حفظت من غير ما تحدد، هيتسجل من غير مصدر وأسألك بعدها.';
    }
  }
  window.__mfaSrcPaint=paint;
  document.addEventListener('click',function(e){
    var b=(e.target&&e.target.closest)?e.target.closest('[data-src],[data-pick]'):null;
    if(!b) return;
    if(b.hasAttribute('data-src')){ window.__mfaTxSrc=b.getAttribute('data-src'); window.__mfaTxTouched=1; paint(); return; }
    var src=b.getAttribute('data-pick'), id=window.__mfaAskTx;
    var s2=S(); if(!s2) return;
    var tx=(s2.transactions||[]).filter(function(x){ return x.id===id; })[0];
    if(tx) applySource(s2,tx,src);
    try{ closeModal(); }catch(e){}
    try{ toast('اتربط بـ'+window.__mfaSrcName(s2,src)+' ✅'); }catch(e){}
  },false);
  function build(){
    var body=document.getElementById('modalBody'); if(!body) return;
    if(document.getElementById('mfaSrcBox')) { paint(); return; }
    var type=(document.getElementById('txType')||{}).value;
    if(!document.getElementById('txType')) return;
    var box=document.createElement('div');
    box.id='mfaSrcBox'; box.className='mfa-src';
    box.innerHTML='<div class="mfa-src-q">أخصمها من مدخرات الأسرة ولا من تحويشة مين؟</div><div class="mfa-src-chips" id="mfaSrcChips"></div><div class="mfa-src-note" id="mfaSrcNote"></div>';
    var anchor=document.getElementById('saveTx');
    if(anchor&&anchor.parentNode&&anchor.parentNode.parentNode) anchor.parentNode.parentNode.insertBefore(box,anchor.parentNode);
    else body.appendChild(box);
    window.__mfaTxSrc='';
    var t=document.getElementById('txTitle'), c=document.getElementById('txCategory'), n=document.getElementById('txCategoryNew');
    window.__mfaTxTouched=0;
    if(c) c.addEventListener('change',function(){ window.__mfaTxTouched=0; paint(); });
    if(n) n.addEventListener('input',function(){ window.__mfaTxTouched=0; paint(); });
    if(t) t.addEventListener('input',function(){ paint(); });
    paint();
  }

  var _newTx=window.newTx;
  if(typeof _newTx==='function'){
    window.newTx=function(){
      var out=_newTx.apply(this,arguments);
      try{
        build();
        var t=document.getElementById('txType');
        if(t){
          var prev=t.onchange;
          t.onchange=function(){ if(typeof prev==='function') prev.apply(this,arguments); paint(); };
        }
        var save=document.getElementById('saveTx');
        if(save){
          var orig=save.onclick;
          save.onclick=function(){
            var type=(document.getElementById('txType')||{}).value;
            var s0=S(); var before=(s0&&s0.transactions?s0.transactions.length:0);
            var src=window.__mfaTxSrc||'';
            var r=typeof orig==='function'?orig.apply(this,arguments):undefined;
            try{
              var s=S();
              if(type!=='expense'||!s) return r;
              var list=s.transactions||[];
              if(list.length<=before) return r;                    // the save was refused by validation
              var tx=list[list.length-1];
              applySource(s,tx,src);
              if(!src){
                var _pots2={}; (s.wallets||[]).forEach(function(w){ if(w&&w.potKey) _pots2[w.potKey]=w; });
                if(Object.keys(_pots2).length) askLater(tx.id);
              }
            }catch(e){}
            return r;
          };
        }
      }catch(e){}
      return out;
    };
  }

  function pullFrom(s,pot,pay,amount,label,link){
    if(!pot||!pay||amount<=0||pot.id===pay.id||pot.currency!==pay.currency) return 0;
    var avail=Math.max(0,walletBalance(s,pot));
    var take=Math.min(amount,avail);
    if(take<=0) return 0;
    s.transactions.push({id:uid(),type:'transfer',transfer:true,title:label,amount:take,currency:pay.currency,walletId:pot.id,toWalletId:pay.id,date:today(),note:'سحب من المصدر عشان المصروف',sourceLink:link});
    return take;
  }
  function applySource(s,tx,src){
    tx.source=src||'unassigned';
    if(src) remember(String(tx.category||''),src);
    var pay=(s.wallets||[]).filter(function(w){ return w.id===tx.walletId; })[0];
    var amount=Number(tx.amount)||0;
    if(src&&pay){
      var pot=window.__mfaPotWallet(s,src);
      var fromPot=0, fromFam=0;
      if(pot&&pot.id!==pay.id){
        fromPot=pullFrom(s,pot,pay,amount,'من '+pot.name,tx.id);
        var short=amount-fromPot;
        if(short>0){
          var fam=(src==='family')?null:window.__mfaPotWallet(s,'family');
          if(fam&&fam.id!==pay.id&&fam.id!==pot.id) fromFam=pullFrom(s,fam,pay,short,'تغطية من مدخرات الأسرة',tx.id);
        }
      } else if(src==='family'&&pot){
        fromPot=pullFrom(s,pot,pay,amount,'من '+pot.name,tx.id);
      }
      var uncovered=Math.max(0,amount-fromPot-fromFam);
      tx.fromPot=fromPot; tx.fromFamily=fromFam; tx.uncovered=uncovered;
      var parts=[];
      if(fromPot>0) parts.push((src==='family'?'مدخرات الأسرة':'تحويشة '+(window.__mfaSrcName(s,src).replace('تحويشة ','')))+' '+M(fromPot));
      if(fromFam>0) parts.push('مدخرات الأسرة '+M(fromFam));
      if(uncovered>0) parts.push('فاضل '+M(uncovered)+' مش مغطى');
      if(parts.length) tx.split='اتدفعت من: '+parts.join(' + ');
    }
    try{ persist(); }catch(e){}
    try{ render(); }catch(e){}
  }

  /* asked once, after the fact, for anything saved without a source */
  function askLater(txId){
    var s=S(); if(!s) return;
    try{ var old=document.getElementById('mfaAskBd'); if(old) old.remove(); }catch(e){}
    var _pots={}; (s.wallets||[]).forEach(function(w){ if(w&&w.potKey) _pots[w.potKey]=w; });
    var chips='';
    if(_pots['family']) chips+='<button type="button" class="mfa-src-chip" data-pick="family">مدخرات الأسرة</button>';
    chips+=members(s).filter(function(m){ return _pots[key(m)]; }).map(function(m){ return '<button type="button" class="mfa-src-chip" data-pick="'+esc(key(m))+'">تحويشة '+esc(String(m.name||'فرد'))+'</button>'; }).join('');
    if(!chips) chips='<p class="muted tiny" style="margin:6px 0">مفيش مصدر متسجل لسه، وده مش مطلوب دلوقتي.</p>';
    var bd=document.createElement('div');
    bd.id='mfaAskBd'; bd.className='mfa-ask-bd';
    bd.innerHTML='<div class="mfa-ask"><b>المصروف ده اتحسب من أنهي مصدر؟</b>'
      +'<p>سجلناه من غير مصدر، ومش هنختار بدالك. اختار مرة واحدة وهنربطه بالبوت الصح.</p>'
      +'<div class="mfa-src-chips" id="mfaAskChips">'+chips+'</div>'
      +'<button type="button" class="btn small" id="mfaAskSkip">سيبه من غير مصدر</button></div>';
    document.body.appendChild(bd);
    [].forEach.call(bd.querySelectorAll('[data-pick]'),function(btn){
      btn.onclick=function(){
        var src=btn.getAttribute('data-pick');
        var s2=S(); var tx=(s2.transactions||[]).filter(function(x){ return x.id===txId; })[0];
        if(tx) applySource(s2,tx,src);
        try{ bd.remove(); }catch(e){}
        try{ toast('اتربط بـ'+window.__mfaSrcName(s2,src)+' ✅'); }catch(e){}
      };
    });
    var sk=bd.querySelector('#mfaAskSkip');
    if(sk) sk.onclick=function(){ try{ bd.remove(); }catch(e){} };
  }
  window.__mfaAskSource=askLater;

  /* what came out of each pot this month, visible on the pot itself */
  window.__mfaPotSpent=function(s,src){
    var mm=(function(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } })();
    var pot=window.__mfaPotWallet(s,src);
    var out=0;
    if(pot){
      out=(s.transactions||[]).filter(function(t){
        return t&&t.type==='transfer'&&t.walletId===pot.id&&String(t.date||'').slice(0,7)===mm;
      }).reduce(function(a,t){ var v=Number(t.amount)||0; try{ v=toBase(t.amount,t.currency); }catch(e){} return a+v; },0);
    }
    var direct=(s.transactions||[]).filter(function(t){
      return t&&t.type==='expense'&&t.source===src&&String(t.date||'').slice(0,7)===mm;
    }).reduce(function(a,t){ var v=Number(t.amount)||0; try{ v=toBase(t.amount,t.currency); }catch(e){} return a+v; },0);
    return Math.max(out,direct);
  };
})();
;

/* ---- block @4542 ---- */
/* ===== 7.9.38: قول المصروف بصوتك ===== */
(function(){
  var AR='٠١٢٣٤٥٦٧٨٩';
  var WORDS={ 'مية':100,'ميه':100,'مئه':100,'الف':1000,'ألف':1000,'الفين':2000,'ألفين':2000,'تلاته':3,'ثلاثه':3,'عشره':10,'عشرة':10,'عشرين':20,'خمسه':5,'خمسين':50,'ميتين':200,'مئتين':200,'تلاتين':30,'اربعين':40,'ستين':60,'سبعين':70,'تمانين':80,'تسعين':90,'مليون':1000000 };
  function norm(x){
    var t=String(x==null?'':x);
    t=t.replace(/[٠-٩]/g,function(c){return String(AR.indexOf(c));});
    t=t.replace(/[\u064B-\u0652\u0640]/g,'');
    t=t.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
    t=t.replace(/[؟?!.,،؛:;'"«»]/g,' ');
    return t.replace(/\s+/g,' ').trim().toLowerCase();
  }
  function num(t){
    var m=t.match(/(\d+(?:[.,]\d+)?)/);
    if(m) return Math.round(parseFloat(m[1].replace(',','.')))||0;
    var total=0, hit=false;
    t.split(' ').forEach(function(w){
      var k=w.replace(/^(ب|و|ال)/,'');
      if(WORDS[k]!==undefined){ total+=WORDS[k]; hit=true; }
    });
    return hit?total:0;
  }
  function cats(){
    try{ return categoryList(); }catch(e){ return []; }
  }
  function bills(){ try{ return (current().bills||[]); }catch(e){ return []; } }
  function pickCategory(t){
    var list=cats().map(function(c){ return {c:c,n:norm(c)}; });
    var found=null;
    list.forEach(function(x){
      x.n.split(' ').forEach(function(w){ if(w.length>2 && t.indexOf(w)>=0) found=found||x.c; });
    });
    if(found) return found;
    var alias=[['اكل','غدا|غداء|فطار|فطور|عشا|عشاء|مطعم|مطاعم|قهوه|كافيه|اكل|أكل'],['بقاله','سوبر|ماركت|بقاله|خضار|لحمه|فراخ'],['مواصلات','بنزين|وقود|تاكسي|اوبر|مترو|اتوبيس|مواصله'],['فواتير','كهربا|كهرباء|مياه|ميه|نت|انترنت|فاتوره'],['صحه','دوا|صيدليه|دكتور|علاج'],['ملابس','هدوم|ملابس|جزمة|حزام'],['تعليم','مدرسه|مدارس|دروس|كتب']];
    for(var i=0;i<alias.length;i++){
      var rx=new RegExp(alias[i][1]);
      if(rx.test(t)){
        var want=alias[i][0];
        var hit=list.filter(function(x){ return x.n.indexOf(norm(want))>=0; })[0];
        if(hit) return hit.c;
        var any=list.filter(function(x){ return rx.test(x.n); })[0];
        if(any) return any.c;
        var food=list.filter(function(x){ return /مطاعم|قهوه|بقاله|اكل/.test(x.n); })[0];
        if(want==='اكل'&&food) return food.c;
      }
    }
    return '';
  }
  function pickSource(t){
    try{
      if(/مدخرات الاسره|مدخرات العيله|من البيت|فلوس البيت/.test(t)) return 'family';
      var ms=(current().members||[]);
      for(var i=0;i<ms.length;i++){
        var nm=norm(ms[i].name||'');
        if(nm && t.indexOf(nm)>=0) return 'm:'+String(ms[i].email||ms[i].id||'');
      }
    }catch(e){}
    return '';
  }
  window.__mfaVoiceParse=function(text){
    var t=norm(text);
    var out={raw:String(text||''),amount:num(t),title:'',category:'',source:pickSource(t),kind:'expense'};
    if(/قبضت|استلمت|دخل|مرتب/.test(t)) out.kind='income';
    var b=bills().filter(function(x){ var n=norm(x.name||''); return n.split(' ').some(function(w){ return w.length>2 && t.indexOf(w)>=0; }); })[0];
    if(b){ out.title=b.name; out.category='فواتير والتزامات'; out.billId=b.id; }
    if(!out.title){
      var m=t.match(/(?:علي|علا|في|عشان)\s+([^0-9]{3,30})/);
      out.title = m? m[1].trim() : (t.replace(/\d+/g,'').replace(/(صرفت|دفعت|خدت|اشتريت|قبضت|استلمت|جنيه|ج\.م|علي|علا|في|بـ|تحويشه|مدخرات|الاسره)/g,'').replace(/\s+/g,' ').trim());
    }
    out.title=String(out.title||'').slice(0,40);
    out.category=pickCategory(t)||'';
    return out;
  };
  /* ---- the button ---- */
  function supported(){
    return !!(window.SpeechRecognition||window.webkitSpeechRecognition);
  }
  function fill(p){
    try{
      newTx();
      setTimeout(function(){
        var ti=document.getElementById('txTitle'), am=document.getElementById('txAmount'), ca=document.getElementById('txCategory'), ty=document.getElementById('txType');
        if(ty&&p.kind){ ty.value=p.kind; if(ty.onchange) ty.onchange(); }
        if(ti&&p.title) ti.value=p.title;
        if(am&&p.amount) am.value=p.amount;
        if(ca&&p.category){ ca.value=p.category; if(ca.onchange) ca.onchange(); }
        if(window.__mfaTxSrc!==undefined&&p.source){ window.__mfaTxSrc=p.source; window.__mfaTxTouched=1; if(window.__mfaSrcPaint) window.__mfaSrcPaint(); }
        try{ toast('راجع البيانات ودوس حفظ ✅'); }catch(e){}
      },260);
    }catch(e){}
  }
  window.__mfaVoiceFill=fill;
  window.__mfaVoiceStart=function(){
    if(!supported()){
      try{ toast('المتصفح ده مش بيدعم التسجيل بالصوت — اكتبها بالطريقة العادية وهسجلها زي أي مصروف.'); }catch(e){}
      try{ newTx(); }catch(e){}
      return;
    }
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    var r=new SR(); r.lang='ar-EG'; r.interimResults=false; r.maxAlternatives=1;
    var btn=document.getElementById('mfaVoiceBtn');
    if(btn) btn.classList.add('on');
    try{ toast('بتسمعك… قول المصروف'); }catch(e){}
    r.onresult=function(ev){
      var txt=(ev.results&&ev.results[0]&&ev.results[0][0]&&ev.results[0][0].transcript)||'';
      if(btn) btn.classList.remove('on');
      if(!txt) { try{ toast('مسمعتش حاجة — جرّب تاني'); }catch(e){} return; }
      fill(window.__mfaVoiceParse(txt));
    };
    r.onerror=function(e){
      if(btn) btn.classList.remove('on');
      var m=(e&&e.error)==='not-allowed'?'لازم تسمح للميكروفون من إعدادات المتصفح':'مش قادر أسمع دلوقتي';
      try{ toast(m+' — اكتب المصروف عادي وهسجله.'); }catch(x){}
      try{ newTx(); }catch(x){}
    };
    r.onend=function(){ if(btn) btn.classList.remove('on'); };
    try{ r.start(); }catch(e){ if(btn) btn.classList.remove('on'); try{ newTx(); }catch(x){} }
  };
  var b=document.createElement('button');
  b.id='mfaVoiceBtn'; b.type='button'; b.setAttribute('aria-label','سجل مصروف بصوتك');
  var micSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>';
  function micPaint(mobile){
    b.innerHTML = mobile ? ('<span class="ico">'+micSvg+'</span>') : micSvg;
    b.className = mobile ? 'bb-item' : 'btn icon';
    b.title = 'سجل مصروف بصوتك';
    b.setAttribute('aria-label','سجل مصروف بصوتك');
  }
  var fabOrig = null;
  function fabDock(){
    try{
      /* 7.9.104: زر + بقى عايم فوق الشريط السفلي بدل ما يزحمه */
      var fab = document.getElementById('fabMain');
      if(!fab) return;
      if(fabOrig===null) fabOrig = fab.innerHTML;
      if(fab.parentNode!==document.body){
        fab.innerHTML = fabOrig;
        document.body.appendChild(fab);
      }
    }catch(e){}
  }
  function micDock(){
    try{
      var mobile = window.matchMedia('(max-width:700px)').matches;
      if(mobile){
        /* 7.9.104: المايك اتنقل لشيت «المزيد» عشان الشريط السفلي يفضل ٥ أزرار بس */
        var grid = document.querySelector('#moreSheet .more-grid');
        if(grid && b.parentNode!==grid){
          b.className = '';
          b.innerHTML = micSvg + 'سجّل بالصوت';
          b.title = 'سجّل مصروف بصوتك';
          b.setAttribute('aria-label','سجّل مصروف بصوتك');
          grid.insertBefore(b, grid.children[2] || null);
        }
        fabDock();
        return;
      }
      var host = document.querySelector('.mfa-head .top-actions')||document.querySelector('.top-actions');
      if(host && b.parentNode!==host){
        if(host.querySelector('#quickAdd')) host.insertBefore(b, host.querySelector('#quickAdd'));
        else host.appendChild(b);
        micPaint(false);
      }
      fabDock();
    }catch(e){}
  }
  b.onclick=function(){ try{ if(window.toggleMoreSheet) toggleMoreSheet(false); }catch(e){} window.__mfaVoiceStart(); };
  document.body.appendChild(b);
  micDock();
  window.addEventListener('resize', micDock);
  setInterval(micDock, 1200);
})();
;

/* ---- block @4710 ---- */
/* ===== 7.9.51: إشعارات توصل للموبايل والتطبيق مقفول ===== */
(function(){
  var DATA_CACHE='mfa-alerts-data';
  function on(){ try{ return localStorage.getItem('mfa_alerts')==='1'; }catch(e){ return false; } }
  function setOn(v){ try{ localStorage.setItem('mfa_alerts',v?'1':'0'); }catch(e){} }
  function perm(){ try{ return ('Notification' in window)?Notification.permission:'unsupported'; }catch(e){ return 'unsupported'; } }
  function hasPeriodic(){ try{ return 'serviceWorker' in navigator && 'periodicSync' in (window.ServiceWorkerRegistration.prototype||{}); }catch(e){ return false; } }
  function installed(){ try{ return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true; }catch(e){ return false; } }
  function esc(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function M(x){ try{ return money(x); }catch(e){ return String(Math.round(Number(x)||0)); } }

  function snapshot(){
    var s=null; try{ s=current(); }catch(e){}
    if(!s) return null;
    var mm=(function(){ try{ return monthKey(); }catch(e){ return new Date().toISOString().slice(0,7); } })();
    var today=(function(){ try{ return today(); }catch(e){ return new Date().toISOString().slice(0,10); } })();
    var bills=(s.bills||[]).map(function(b){ return {id:b.id,name:b.name,amount:Number(b.amount)||0,day:Number(b.day)||0,paid:String(b.paidMonth||'').slice(0,7)===mm}; });
    var budgets=(s.budgets||[]).map(function(b){
      var spent=0; try{ spent=window.MfaFinance.budgetSpent(s,b.category,mm,(db&&db.settings&&db.settings.rates)||{},(db&&db.settings&&db.settings.baseCurrency)||'EGP'); }catch(e){ spent=Number(b.spent)||0; }
      return {category:b.category,limit:Number(b.limit)||0,spent:spent};
    });
    var me=null;
    try{
      var m=(typeof myMember==='function'?myMember(s):null)||(s.members||[])[0];
      if(m&&window.__mfaDaily){ var d=window.__mfaDaily(s,m); me={key:String(m.email||m.id||''),name:m.name,daily:d.daily}; }
    }catch(e){}
    var since=Date.now()-24*3600*1000;
    var bigTx=(s.transactions||[]).filter(function(t){
      if(t.type!=='expense') return false;
      var v=Number(t.amount)||0;
      if(v<1000) return false;
      var d=new Date(String(t.date||'')+'T12:00:00').getTime();
      return !isNaN(d)&&d>=since;
    }).slice(-5).map(function(t){ return {id:t.id,amount:Number(t.amount)||0,category:t.category||'',who:t.byName||''}; });
    return {alertsOn:on(),month:mm,dayKey:today,bills:bills,budgets:budgets,me:me,bigTx:bigTx};
  }
  function writeSnapshot(){
    var snap=snapshot(); if(!snap) return Promise.resolve();
    if(!('caches' in window)) return Promise.resolve();
    return caches.open(DATA_CACHE).then(function(c){
      return c.put('./mfa-snapshot.json',new Response(JSON.stringify(snap),{headers:{'Content-Type':'application/json'}}));
    }).catch(function(){});
  }
  window.__mfaWriteSnapshot=writeSnapshot;
  function sw(){ return ('serviceWorker' in navigator)?navigator.serviceWorker.ready:Promise.reject(new Error('no sw')); }
  function post(type){ try{ sw().then(function(r){ if(r.active) r.active.postMessage({type:type}); }); }catch(e){} }

  /* على الآيفون مفيش إشعارات لموقع في التاب: لازم يكون مثبّت على الشاشة الرئيسية */
  function iosNeedsInstall(){ try{ var ios=/iPad|iPhone|iPod/.test(navigator.userAgent||''); if(!ios) return false;
    var inst=window.matchMedia('(display-mode: standalone)').matches || navigator.standalone===true; return !inst; }catch(e){ return false; } }
  window.__mfaAlertsEnable=function(){
    if(iosNeedsInstall()){ try{ if(window.__mfaIosInstall) window.__mfaIosInstall(); }catch(e){} return; }
    if(!('Notification' in window)){ try{ toast('المتصفح ده مش بيدعم الإشعارات.'); }catch(e){} return; }
    Notification.requestPermission().then(function(p){
      if(p!=='granted'){ try{ toast('من غير إذن الإشعارات مش هتوصل — تقدر تسمح بيها من إعدادات الموقع في كروم.'); }catch(e){} paint(); return; }
      setOn(true); writeSnapshot();
      if(hasPeriodic()){
        sw().then(function(r){ return r.periodicSync.register('mfa-alerts',{minInterval:6*3600*1000}); })
          .then(function(){ try{ toast('اتفعلت ✅ هنبلغك باللي يهمك.'); }catch(e){} paint(); })
          .catch(function(){ try{ toast('اتفعلت، بس كروم رفض يفعّل الفحص الدوري — الإشعارات هتوصلك لما تفتح التطبيق.'); }catch(e){} paint(); });
      } else {
        try{ toast('اتفعلت — بس المتصفح ده مش بيدعم الفحص في الخلفية، فهنبلّغك أول ما تفتح التطبيق.'); }catch(e){}
        paint();
      }
    }).catch(function(){ try{ toast('مش قادر أطلب إذن الإشعارات.'); }catch(e){} });
  };
  window.__mfaAlertsDisable=function(){
    setOn(false);
    try{ sw().then(function(r){ return r.periodicSync&&r.periodicSync.unregister?r.periodicSync.unregister('mfa-alerts'):null; }); }catch(e){}
    try{ toast('اتقفلت — مش هتوصلك إشعارات.'); }catch(e){}
    paint();
  };
  window.__mfaAlertsTest=function(){
    if(iosNeedsInstall()){ try{ if(window.__mfaIosInstall) window.__mfaIosInstall(); }catch(e){} return; }
    if(!('Notification' in window)){ try{ toast('المتصفح ده مش بيدعم الإشعارات.'); }catch(e){} return; }
    Notification.requestPermission().then(function(p){
      if(p!=='granted'){ try{ toast('لازم تسمح بالإشعارات الأول.'); }catch(e){} return; }
      setOn(true); writeSnapshot().then(function(){ post('mfa-test'); try{ toast('بعتنا إشعار تجريبي — استنى ثانية.'); }catch(e){} paint(); });
    });
  };
  function paint(){
    var box=document.getElementById('mfaAlertsCard'); if(!box) return;
    var p=perm(), isOn=on();
    var state = p==='granted' ? (isOn?'شغالة ✅':'مقفولة') : (p==='denied'?'مرفوضة من المتصفح':'لسه ما اتطلبتش');
    var line = hasPeriodic() ? (installed()?'التطبيق متثبت — كروم يقدر يوقّظه في الخلفية.':'ثبّت التطبيق على الشاشة الرئيسية عشان يشتغل والتطبيق مقفول.')
                             : 'المتصفح ده مش بيدعم الفحص في الخلفية — الإشعارات هتوصلك لما تفتح التطبيق.';
    var s=document.getElementById('mfaAlertsState'); if(s) s.textContent=state;
    var l=document.getElementById('mfaAlertsLine'); if(l) l.textContent=line;
    var b=document.getElementById('mfaAlertsToggle'); if(b){ b.textContent=isOn?'اقفل الإشعارات':'فعّل الإشعارات'; b.className='btn '+(isOn?'':'primary'); b.onclick=isOn?window.__mfaAlertsDisable:window.__mfaAlertsEnable; }
  }
  window.__mfaAlertsCard=function(){
    return '<div class="card section" id="mfaAlertsCard"><div class="row between wrap"><h3 style="margin:0">🔔 إشعارات على الموبايل</h3><span class="pill" id="mfaAlertsState">…</span></div>'
      +'<p class="muted tiny" style="margin:8px 0 10px;line-height:1.8">هنبلّغك بأربع حاجات بس: فاتورة قرب ميعادها · ميزانية قربت تخلص · مصروف كبير حد في العيلة سجله · المسموح تصرفه النهاردة بقى قليل.</p>'
      +'<p class="muted tiny" id="mfaAlertsLine" style="margin:0 0 12px"></p>'
      +'<div class="row wrap" style="gap:8px"><button class="btn" id="mfaAlertsToggle" onclick="__mfaAlertsEnable()">فعّل الإشعارات</button>'
      +'<button class="btn" onclick="__mfaAlertsTest()">جرّب إشعار</button></div>'
      +'<p class="muted tiny" style="margin-top:10px">مجاني بالكامل، من غير أي خدمة مدفوعة أو مفتاح.</p></div>';
  };
  var _set=window.settings;
  if(typeof _set==='function'){
    window.settings=function(){
      var out=_set.apply(this,arguments);
      try{ setTimeout(paint,0); }catch(e){}
      return window.__mfaAlertsCard()+out;
    };
  }
  /* keep the snapshot fresh for the service worker */
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{ if(on()) setTimeout(writeSnapshot,50); }catch(e){}
      return out;
    };
  }
  document.addEventListener('DOMContentLoaded',function(){ setTimeout(function(){ if(on()) writeSnapshot(); },1500); });
})();
;

/* ---- block @4830 ---- */
/* ===== 7.9.51: ميزانية يومي/أسبوعي/شهري/سنوي + مقارنة الفترات ===== */
(function(){
  var PERIODS=[['day','اليوم'],['week','الأسبوع'],['month','الشهر'],['year','السنة']];
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function pad(n){return (n<10?'0':'')+n;}
  function dstr(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
  function dparse(s){var p=String(s||'').split('-');return new Date(num(p[0])||1970,(num(p[1])||1)-1,num(p[2])||1);}
  function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);}
  function todayD(){var t;try{t=today();}catch(e){t=new Date().toISOString().slice(0,10);}return dparse(t);}
  function startWeek(d){var w=d.getDay();return addDays(d,-((w+1)%7));} /* الأسبوع من السبت */
  function daysInMonth(d){return new Date(d.getFullYear(),d.getMonth()+1,0).getDate();}
  function win(period,ref){
    ref=ref||todayD();
    if(period==='day') return [ref,ref];
    if(period==='week') return [startWeek(ref),ref];
    if(period==='month') return [new Date(ref.getFullYear(),ref.getMonth(),1),ref];
    return [new Date(ref.getFullYear(),0,1),ref];
  }
  function periodStart(period,ref){
    if(period==='day') return ref;
    if(period==='week') return startWeek(ref);
    if(period==='month') return new Date(ref.getFullYear(),ref.getMonth(),1);
    return new Date(ref.getFullYear(),0,1);
  }
  /* نفس عدد الأيام من بداية الفترة اللي فاتت - مش آخر أيامها */
  function pairWin(period,ref){
    ref=ref||todayD();
    var curStart=periodStart(period,ref);
    var elapsed=Math.round((ref-curStart)/86400000)+1;
    var prevStart;
    if(period==='day') prevStart=addDays(curStart,-1);
    else if(period==='week') prevStart=addDays(curStart,-7);
    else if(period==='month') prevStart=new Date(curStart.getFullYear(),curStart.getMonth()-1,1);
    else prevStart=new Date(curStart.getFullYear()-1,0,1);
    var prevFull=totalDays(period,addDays(prevStart,1));
    var n=Math.max(1,Math.min(elapsed,prevFull));
    return {n:n,curFrom:curStart,curTo:addDays(curStart,n-1),prevFrom:prevStart,prevTo:addDays(prevStart,n-1),elapsed:elapsed};
  }
  function totalDays(period,ref){
    ref=ref||todayD();
    if(period==='day') return 1;
    if(period==='week') return 7;
    if(period==='month') return daysInMonth(ref);
    return (new Date(ref.getFullYear(),11,31)-new Date(ref.getFullYear(),0,1))/86400000+1;
  }
  function baseOf(t){try{return toBase(t.amount,t.currency);}catch(e){return num(t.amount);}}
  function expIn(s,from,to){
    var a=dstr(from),b=dstr(to);
    return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date&&t.date>=a&&t.date<=b;});
  }
  function totalOf(l){return l.reduce(function(a,t){return a+baseOf(t);},0);}
  function byCat(l){var m={};l.forEach(function(t){var c=String(t.category||'أخرى');m[c]=(m[c]||0)+baseOf(t);});return m;}
  function dayLbl(d){return d.getDate()+' '+MONTHS[d.getMonth()];}
  function rangeLbl(a,b){
    if(dstr(a)===dstr(b)) return dayLbl(a);
    if(a.getMonth()===b.getMonth()&&a.getFullYear()===b.getFullYear()) return a.getDate()+'–'+dayLbl(b);
    return dayLbl(a)+' – '+dayLbl(b);
  }

  /* ---------- حدود الصرف: أربع فترات ---------- */
  function limitsCard(s){
    var L=(s.periodLimits||{});
    var tiles=PERIODS.map(function(p){
      var key=p[0],w=win(key),spent=totalOf(expIn(s,w[0],w[1])),lim=num(L[key]);
      var pct=lim>0?spent/lim*100:0,left=lim-spent;
      var cls=pct>=100?'red':pct>=80?'gold':'green';
      var body;
      if(lim>0){
        var elapsed=(Math.round((w[1]-w[0])/86400000)+1);
        var daysLeft;
        if(key==='day') daysLeft=0;
        else if(key==='week') daysLeft=Math.max(0,7-elapsed);
        else if(key==='month') daysLeft=Math.max(0,daysInMonth(w[1])-w[1].getDate());
        else { var _eoy=new Date(w[1].getFullYear(),11,31); daysLeft=Math.max(0,Math.round((_eoy-w[1])/86400000)); }
        var foot=left>=0?('فاضل '+M(left)):('تجاوزت بـ '+M(-left));
        if(key!=='day'&&daysLeft>0&&left>0) foot+=' على '+daysLeft+' يوم';
        body='<div class="plim-v">'+M(spent)+'</div>'
          +'<div class="plim-l">من '+M(lim)+'</div>'
          +'<div class="progress"><i style="width:'+Math.min(100,pct).toFixed(0)+'%;'+(pct>=80?'background:linear-gradient(90deg,#f59e0b,#ef4444)':'')+'"></i></div>'
          +'<div class="plim-f '+(left<0?'negative':'')+'">'+foot+'</div>'
          +'<button class="btn small plim-b" onclick="__mfaSetPeriodLimit(\''+key+'\')">تعديل</button>';
      } else {
        body='<div class="plim-v">'+M(spent)+'</div>'
          +'<div class="plim-l">صرفت في '+p[1]+' · مفيش حد محدد</div>'
          +'<button class="btn small primary plim-b" onclick="__mfaSetPeriodLimit(\''+key+'\')">حدد المبلغ</button>';
      }
      return '<div class="plim-t"><div class="plim-h"><span>'+p[1]+'</span>'+(lim>0?'<span class="pill '+cls+'">'+pct.toFixed(0)+'%</span>':'')+'</div>'+body+'</div>';
    }).join('');
    var monthLim=num(L.month);
    return '<div class="card section"><div class="row between wrap"><div><b>حدود صرف البيت</b><div class="muted tiny">حدد سقف اليوم والأسبوع والشهر والسنة - وده غير ميزانية كل فرد اللي تحت.</div></div>'
      +(monthLim>0?'<button class="btn small" onclick="__mfaFillFromMonth()">املا الباقي من ميزانية الشهر</button>':'')
      +'</div><div class="plim-grid section">'+tiles+'</div>'
      +'<p class="muted tiny" style="margin:2px 0 0">الأسبوع من السبت للجمعة. الأرقام كلها بالعملة الأساسية وبتحسب المصاريف المسجلة بس.</p></div>';
  }

  /* ---------- مقارنة الفترات ---------- */
  function barsHtml(s,period){
    var now=todayD(),rows=[];
    var count=period==='day'?7:period==='week'?6:period==='month'?6:5;
    for(var i=count-1;i>=0;i--){
      var ref=now,lbl='',w;
      if(period==='day'){ ref=addDays(now,-i); w=[ref,ref]; lbl=String(ref.getDate()); }
      else if(period==='week'){ var ws=startWeek(now); ref=addDays(ws,-7*i); w=[ref,addDays(ref,6)]; lbl=ref.getDate()+'/'+(ref.getMonth()+1); }
      else if(period==='month'){ ref=new Date(now.getFullYear(),now.getMonth()-i,1); w=[ref,new Date(ref.getFullYear(),ref.getMonth()+1,0)]; lbl=MONTHS[ref.getMonth()].slice(0,4); }
      else { ref=new Date(now.getFullYear()-i,0,1); w=[ref,new Date(ref.getFullYear(),11,31)]; lbl=String(ref.getFullYear()); }
      rows.push({lbl:lbl,val:totalOf(expIn(s,w[0],w[1])),now:i===0});
    }
    var max=rows.reduce(function(a,r){return Math.max(a,r.val);},0)||1;
    return rows.map(function(r){
      return '<div class="cmp-row'+(r.now?' now':'')+'"><span class="cmp-lbl">'+esc(r.lbl)+'</span><span class="cmp-bar"><i style="width:'+Math.max(2,r.val/max*100).toFixed(0)+'%"></i></span><b class="cmp-val">'+M(r.val)+'</b></div>';
    }).join('');
  }

  function whyHtml(curL,prevL,totalDelta){
    var c=byCat(curL),p=byCat(prevL),keys={};
    Object.keys(c).forEach(function(k){keys[k]=1;});Object.keys(p).forEach(function(k){keys[k]=1;});
    var rows=Object.keys(keys).map(function(k){return {cat:k,cur:num(c[k]),prev:num(p[k]),d:num(c[k])-num(p[k])};});
    if(!rows.length) return '';
    var up=rows.filter(function(r){return r.d>0.5;}).sort(function(a,b){return b.d-a.d;}).slice(0,2);
    var down=rows.filter(function(r){return r.d<-0.5;}).sort(function(a,b){return a.d-b.d;}).slice(0,2);
    function rowHtml(r){ return '<div class="cmp-why"><b>'+esc(r.cat)+'</b><span class="tiny muted">كان '+M(r.prev)+' · بقى '+M(r.cur)+'</span><b class="'+(r.d>0?'negative':'positive')+'">'+(r.d>0?'+':'')+M(r.d)+'</b></div>'; }
    var list='';
    if(up.length) list+='<div class="cmp-why-h">زاد:</div>'+up.map(rowHtml).join('');
    if(down.length) list+='<div class="cmp-why-h">قل:</div>'+down.map(rowHtml).join('');
    if(!list) list='<p class="muted tiny" style="margin:10px 0 0">الفرق موزّع على حاجات صغيرة كتير، مفيش بند واحد هو السبب.</p>';
    var biggest=curL.slice().sort(function(a,b){return baseOf(b)-baseOf(a);})[0];
    var big='';
    if(biggest){
      var prevHas=prevL.some(function(t){return String(t.category||'أخرى')===String(biggest.category||'أخرى');});
      big='<p class="muted tiny" style="margin:8px 0 0">أكبر مصروف لوحده: <b>'+esc(biggest.title||biggest.category||'مصروف')+'</b> '+M(baseOf(biggest))+(prevHas?'':' · ومكانش موجود في الفترة اللي فاتت')+'</p>';
    }
    return list+big;
  }

  function compareCard(s){
    var period=window.__mfaCmp||'month';
    var now=todayD(),P=pairWin(period,now),w=[P.curFrom,P.curTo],pw=[P.prevFrom,P.prevTo];
    var curL=expIn(s,w[0],w[1]),prevL=expIn(s,pw[0],pw[1]);
    var cur=totalOf(curL),prev=totalOf(prevL),diff=cur-prev;
    var noPrev=(prev===0&&cur>0);
    var pct=prev>0?(diff/prev*100):0;
    var name=({day:'النهارده',week:'الأسبوع ده',month:'الشهر ده',year:'السنة دي'})[period];
    var pill=noPrev?'':(diff>0.5?'<span class="pill red">+'+pct.toFixed(0)+'%</span>':diff<-0.5?'<span class="pill green">'+pct.toFixed(0)+'%</span>':'<span class="pill">زي بعضه</span>');
    var sentence;
    if(cur===0&&prev===0) sentence='مفيش مصاريف مسجلة في الفترتين.';
    else if(noPrev) sentence='مفيش مصاريف مسجلة في الفترة اللي فاتت، فمفيش مقارنة — ده أول '+({day:'يوم',week:'أسبوع',month:'شهر',year:'سنة'})[period]+' فيه بيانات.';
    else if(Math.abs(diff)<1) sentence=name+' مصروفه زي الفترة اللي فاتت تقريباً.';
    else if(diff>0) sentence=name+' أعلى من الفترة اللي فاتت بـ '+M(diff)+'.';
    else sentence=name+' أوفر من الفترة اللي فاتت بـ '+M(-diff)+'.';
    var full=totalDays(period,now);
    var note='';
    if(period==='day') note='مقارنة النهارده (لسه شغال) بأمس كامل.';
    else if(P.n<full) note=name.replace(' ده','').replace(' دي','')+' لسه مكمّلش — بنقارن أول '+P.n+' يوم من الفترتين، مش الفترة كاملة.';
    var seg=PERIODS.map(function(p){
      return '<button class="btn small '+(p[0]===period?'primary':'')+'" onclick="__mfaCmpSet(\''+p[0]+'\')">'+p[1]+'</button>';
    }).join('');
    return '<div class="card section"><div><b>مقارنة الفترات</b><div class="muted tiny">قارن يوم بيوم، أسبوع بأسبوع، شهر بشهر، وسنة بسنة - ونقولك الفرق جاي من إيه.</div></div>'
      +'<div class="row wrap section" style="gap:6px">'+seg+'</div>'
      +'<div class="row between wrap" style="margin-top:12px;align-items:flex-end"><div><div class="muted tiny">'+esc(name)+' · '+esc(rangeLbl(w[0],w[1]))+'</div><div class="stat-value" style="margin:2px 0 0">'+M(cur)+'</div></div>'
      +'<div style="text-align:left"><div class="tiny muted">'+esc(rangeLbl(pw[0],pw[1]))+'</div><div style="font-weight:700">'+M(prev)+' '+pill+'</div></div></div>'
      +'<p style="margin:10px 0 0;font-size:13.5px;font-weight:600">'+sentence+'</p>'
      +(note?'<p class="muted tiny" style="margin:4px 0 0">'+note+'</p>':'')
      +(noPrev?'':whyHtml(curL,prevL,diff))
      +'<div class="section"><div class="muted tiny" style="margin-bottom:4px">آخر '+(period==='day'?'٧ أيام':period==='week'?'٦ أسابيع':period==='month'?'٦ شهور':'٥ سنين')+'</div>'+barsHtml(s,period)+'</div></div>';
  }

  window.__mfaBudgetSections=function(s){
    if(!s) return '';
    return limitsCard(s)+compareCard(s);
  };
  window.__mfaCmpSet=function(p){ window.__mfaCmp=p; try{ render(); }catch(e){} };
  window.__mfaSetPeriodLimit=function(key){
    var s=S(); if(!s) return;
    var label=({day:'اليوم',week:'الأسبوع',month:'الشهر',year:'السنة'})[key]||key;
    var cur=num((s.periodLimits||{})[key]);
    try{
      simpleModal('حد صرف '+label,
        '<p class="muted tiny" style="margin:0 0 10px">اكتب أقصى مبلغ تحب تصرفه في '+label+'. سيب الرقم فاضي لو عايز تلغي الحد.</p>'
        +'<label>المبلغ<input id="plimInput" class="field" type="number" inputmode="numeric" min="0" value="'+(cur||'')+'" placeholder="مثال: 500"></label>'
        +'<button id="saveSimple" class="btn primary section">حفظ الحد</button>',
        function(){
          var el=document.getElementById('plimInput');
          var v=Math.max(0,num(el&&el.value));
          s.periodLimits=s.periodLimits||{};
          s.periodLimits[key]=v;
          try{ persist(); }catch(e){}
          try{ closeModal(); }catch(e){}
          try{ render(); }catch(e){}
          try{ toast(v?('تم حفظ حد '+label+' ✅ '+M(v)):('اتشال حد '+label)); }catch(e){}
        });
    }catch(e){}
  };
  window.__mfaFillFromMonth=function(){
    var s=S(); if(!s) return;
    var m=num((s.periodLimits||{}).month);
    if(m<=0) return;
    s.periodLimits=s.periodLimits||{};
    var filled=[];
    if(!num(s.periodLimits.day)){ s.periodLimits.day=Math.round(m/30); filled.push('اليوم '+M(s.periodLimits.day)); }
    if(!num(s.periodLimits.week)){ s.periodLimits.week=Math.round(m/30*7); filled.push('الأسبوع '+M(s.periodLimits.week)); }
    if(!num(s.periodLimits.year)){ s.periodLimits.year=Math.round(m*12); filled.push('السنة '+M(s.periodLimits.year)); }
    try{ persist(); }catch(e){}
    try{ render(); }catch(e){}
    try{ toast(filled.length?('امتلأ: '+filled.join(' · ')):'التلاتة التانيين متحددين بالفعل'); }catch(e){}
  };

  /* style */
  var css=document.createElement('style');
  css.textContent='.plim-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
    +'.plim-t{border:1px solid var(--line);border-radius:16px;padding:11px 12px;background:var(--panel2);display:flex;flex-direction:column;min-height:128px}'
    +'.plim-h{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:700}'
    +'.plim-v{font-size:18px;font-weight:800;margin:6px 0 0;font-variant-numeric:tabular-nums}'
    +'.plim-l{font-size:11px;color:var(--muted2,#888);margin:1px 0 0}'
    +'.plim-t .progress{height:6px;margin:7px 0 5px}'
    +'.plim-f{font-size:11.5px;font-weight:600}'
    +'.plim-b{margin-top:auto;width:100%;padding-top:7px}'
    +'.cmp-row{display:flex;align-items:center;gap:8px;margin:6px 0}'
    +'.cmp-lbl{font-size:11px;color:var(--muted2,#888);min-width:48px;text-align:right}'
    +'.cmp-bar{flex:1;height:7px;background:var(--line);border-radius:30px;overflow:hidden}'
    +'.cmp-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--blue),var(--cyan));border-radius:30px}'
    +'.cmp-row.now .cmp-bar i{background:linear-gradient(90deg,#f59e0b,#ef4444)}'
    +'.cmp-val{font-size:11.5px;font-variant-numeric:tabular-nums;min-width:66px;text-align:left}'
    +'.cmp-why-h{font-size:12.5px;font-weight:700;margin:12px 0 4px}'
    +'.cmp-why{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:12.5px}'
    +'.cmp-why b:first-child{min-width:70px}';
  try{ document.head.appendChild(css); }catch(e){}

  /* right after the page renders, keep the month picker alive and the sections fresh */
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){
      var out=_r.apply(this,arguments);
      try{
        var el=document.getElementById('budgetMonth');
        if(el&&!el.dataset.cmpWired){ el.dataset.cmpWired='1'; el.onchange=function(){ try{ budgetMonth=el.value||budgetMonth; render(); }catch(e){} }; }
      }catch(e){}
      return out;
    };
  }
  var _b=window.budgets;
  if(typeof _b==='function'){
    window.budgets=function(s){
      var out=_b.apply(this,arguments);
      try{ return window.__mfaBudgetSections(s||S())+out; }catch(e){ return out; }
    };
  }
})();
;

/* ---- block @5084 ---- */
/* ===== 7.9.51: المساعد بيسجل المصروف فعلاً + أرقام متسقة ومسمّاة ===== */
(function(){
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function M(x){try{return money(x);}catch(e){return String(Math.round(num(x)));} }
  function S(){try{return current();}catch(e){return null;}}
  function base(t){try{return toBase(t.amount,t.currency);}catch(e){return num(t.amount);}}
  function mk(){try{return monthKey();}catch(e){return new Date().toISOString().slice(0,7);}}
  function tstr(){try{return today();}catch(e){return new Date().toISOString().slice(0,10);}}
  function normAr(x){
    var s=String(x||'');
    s=s.replace(/[\u0660-\u0669]/g,function(c){return String(c.charCodeAt(0)-0x0660);});
    s=s.replace(/[\u06F0-\u06F9]/g,function(c){return String(c.charCodeAt(0)-0x06F0);});
    s=s.replace(/[\u064B-\u0652\u0670\u0640]/g,'');
    s=s.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
    return s.replace(/\s+/g,' ').trim();
  }
  function meEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function membersOf(s){return (s&&s.members||[]).filter(Boolean);}
  function meMember(s){
    var em=meEmail();
    var hit=membersOf(s).filter(function(m){return String(m.email||'').toLowerCase()===em&&em;})[0];
    if(hit) return hit;
    return membersOf(s).filter(function(m){return m.role==='owner';})[0]||membersOf(s)[0]||null;
  }
  function mineToday(s){var d=tstr();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===d&&isMine(t);}).reduce(function(a,t){return a+base(t);},0);}
  function mineMonth(s){var m=mk();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&String(t.date||'').slice(0,7)===m&&isMine(t);}).reduce(function(a,t){return a+base(t);},0);}
  function isMine(t){
    var em=meEmail(), me=meMember(S());
    var by=String(t.by||'').toLowerCase();
    if(em&&by===em) return true;
    if(!by&&me&&String(t.byName||'').trim()&&String(t.byName||'').trim()===String(me.name||'').trim()) return true;
    return false;
  }
  function houseMonth(s){ return num(s&&s.periodLimits&&s.periodLimits.month)||num(s&&s.houseBudget); }
  function daysLeftMonth(){
    var d=new Date(), last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    return Math.max(1,last-d.getDate()+1);
  }
  function monthSpent(s){var m=mk();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&String(t.date||'').slice(0,7)===m;}).reduce(function(a,t){return a+base(t);},0);}
  function todaySpentAll(s){var d=tstr();return (s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===d;}).reduce(function(a,t){return a+base(t);},0);}
  function dayCap(s){return num((s&&s.periodLimits||{}).day);}

  /* ---------- 1) المساعد بيسجل المصروف اللي بيكتبه ---------- */
  function writeIntent(text){
    var s=S(); if(!s) return null;
    var raw=String(text||'').trim(); if(!raw) return null;
    var q=normAr(raw);
    if(/(كام|قد ايه|فاضل|باقي|متبقي|هيتبقي|لو صرفت|لو دفعت)/.test(q)) return null;
    var m=q.match(/(\d+(?:[.,]\d+)?)/);
    if(!m) return null;
    var verb=(q.match(/^(صرفت|دفعت|اشتريت|شريت|سجلت|حجزت|قبضت|استلمت)/)||[])[1];
    if(!verb) return null;
    var amt=Number(String(m[1]).replace(',','.'));
    if(!(amt>0)) return null;
    var rest=q.replace(m[1],' ').replace(/^(صرفت|دفعت|اشتريت|شريت|سجلت|حجزت|قبضت|استلمت)/,'').replace(/\s+/g,' ').trim();
    var isIncome=/^(قبضت|استلمت)$/.test(verb);
    /* التصنيف: أول تصنيف موجود عندك بيتطابق، وإلا كلامك زي ما هو */
    var cats={}; (s.transactions||[]).forEach(function(t){ if(t&&t.category) cats[t.category]=1; });
    var cat=null;
    Object.keys(cats).forEach(function(c){ if(!cat&&rest&&normAr(c)&&rest.indexOf(normAr(c))>=0) cat=c; });
    if(!cat){
      var groups=[
        [/اكل|طعام|مطعم|مطاعم|قهوه|فطار|غدا|غداء|عشا|عشاء|سوبر|بقاله|ماركت|خضار|فاكهه|لحم|فراخ|سمك|جبن|مخبز|اكل وشرب/,/طعام|اكل|مطعم|بقاله|سوبر|خضار|فاكهه|جبن/],
        [/مواصلات|بنزين|وقود|تاكسي|اوبر|مترو|اتوبيس|قطر|مشاوير|توك توك/,/مواصلات|بنزين|وقود|تاكسي/],
        [/فواتير|كهربا|كهرباء|غاز|مياه|ميه|نت|انترنت|تليفون|موبايل|اشتراك/,/فواتير|كهربا|مياه|غاز|نت|اشتراك/],
        [/تعليم|مدارس|مدرسه|دروس|كتب|جامعه|حضانه|سنه دراسيه/,/تعليم|مدارس|دروس|جامعه/],
        [/صحه|صحة|علاج|دوا|دواء|صيدليه|دكتور|مستشفي|تحاليل|اسنان/,/صحه|علاج|دوا|صيدليه|مستشفي/],
        [/ملابس|هدوم|جزمه|حزام|شنطه/,/ملابس|هدوم/],
        [/ترفيه|سينما|خروج|فسح|لعبه|لعبة/,/ترفيه|فسح/],
        [/ايجار|إيجار|سكن|شقه|شقة/,/ايجار|سكن/],
        [/تسوق|مشتريات|شرا/,/تسوق|مشتريات/],
        [/راتب|مرتب|دخل|قبض/,/راتب|دخل/]
      ];
      for(var gi=0;gi<groups.length;gi++){
        if(groups[gi][0].test(rest)){
          var hit=Object.keys(cats).filter(function(c){ return groups[gi][1].test(normAr(c)); })[0];
          cat=hit||groups[gi][1].source.split('|')[0];
          break;
        }
      }
    }
    if(!cat) cat=(cats['أخرى']?'أخرى':(cats['عام']?'عام':(isIncome?'دخل':'أخرى')));
    var title=rest||cat;
    var w=(s.wallets||[]).filter(function(x){return x&&!x.isSavings;})[0]||(s.wallets||[])[0];
    if(!w) return 'أضف محفظة الأول عشان أقدر أسجل.';
    var tx={id:(typeof uid==='function'?uid():('t'+Date.now())),type:isIncome?'income':'expense',title:title,category:cat,amount:amt,currency:w.currency||'EGP',walletId:w.id,date:tstr(),note:'مسجل من المساعد: '+raw};
    var me=meMember(s);
    if(me){ tx.byName=String(me.name||''); if(me.email) tx.by=String(me.email); }
    s.transactions=s.transactions||[]; s.transactions.push(tx);
    try{ persist(); }catch(e){}
    if(isIncome){
      return 'تم ✅ سجلت دخل '+M(amt)+' ('+cat+') في محفظة '+String(w.name||'')+'.';
    }
    var todayTot=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===tstr();}).reduce(function(a,t){return a+base(t);},0);
    var line='تم ✅ سجلت '+M(amt)+' على '+cat+' من محفظة '+String(w.name||'')+'.';
    line+='\nمصروف النهاردة بقى '+M(todayTot)+' للبيت كله'+(mineToday(s)?('، ومنه لك '+M(mineToday(s))):'')+'.';
    /* سؤال المصدر زي الفورم بالظبط: بنستخدم اللي اخترته قبل كده، ولو مفيش بنسأل بعد الحفظ */
    var remembered=''; try{ remembered=((db.settings&&db.settings.srcByCat)||{})[cat]||''; }catch(e){}
    try{
      setTimeout(function(){
        var chat=document.getElementById('floatChatPanel');
        var chatOpen=!!(chat&&chat.style.display&&chat.style.display!=='none');
        if(chatOpen) return;                       /* مش بنغطي الشات - بيسأل لما يفتح الحركات */
        if(window.__mfaAskSource) window.__mfaAskSource(tx.id);
        if(remembered){
          var chip=document.querySelector('#mfaAskChips [data-pick="'+remembered+'"]');
          if(chip) chip.click();
        }
      },350);
    }catch(e){}
    if(remembered) line+='\nهيتربط بمصدرك المعتاد في الفئة دي (اختيارك قبل كده).';
    else line+='\nمحددتش مصدر — تقدر تحدده من صفحة الحركات.';
    return line;
  }
  window.__mfaWriteExpense=writeIntent;

  /* ---------- 2) إجابات المساعد: مين صرف أكتر / المسموح تصرفه ---------- */
  function whoSpentAnswer(s){
    var m=mk();
    var list=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&String(t.date||'').slice(0,7)===m;});
    if(!list.length) return 'مفيش مصاريف مسجلة الشهر ده لسه، فمفيش حد صرف أكتر.';
    var by={};
    list.forEach(function(t){
      var nm=String(t.byName||'').trim();
      if(!nm){ var mem=membersOf(s).filter(function(x){return String(x.email||'').toLowerCase()===String(t.by||'').toLowerCase()&&String(t.by||'');})[0]; nm=mem?String(mem.name||''):''; }
      if(!nm) nm='البيت (من غير اسم)';
      by[nm]=(by[nm]||0)+base(t);
    });
    var keys=Object.keys(by).sort(function(a,b){return by[b]-by[a];});
    var tot=list.reduce(function(a,t){return a+base(t);},0);
    var lines=keys.slice(0,4).map(function(k,i){ return (i+1)+') '+k+' '+M(by[k])+' ('+Math.round(by[k]/tot*100)+'%)'; });
    return 'أكتر واحد صرف الشهر ده: '+keys[0]+' بـ'+M(by[keys[0]])+' من '+M(tot)+'.\n'+lines.join('\n');
  }
  function allowedAnswer(s){
    var me=meMember(s);
    var d=window.__mfaDaily?window.__mfaDaily(s,me||{}):null;
    var hm=houseMonth(s), spentAll=monthSpent(s);
    var dc=dayCap(s), ts=todaySpentAll(s);
    var out='';
    if(dc>0){
      var dl=dc-ts;
      out='مسموحلك تصرف النهاردة '+M(Math.max(0,dl))+' — ده حد اليوم اللي إنت محدده ('+M(dc)+') وصرفت النهاردة '+M(ts)+(dl<0?('، يعني تجاوزت بـ '+M(-dl)):('، فاضل '+M(dl)))+'.';
      if(d&&d.daily!==null) out+='\nوللعلم ميزانيتك الشخصية الشهرية '+M(d.allow)+'، فاضل منها '+M(d.left)+' على '+d.days+' يوم.';
      else if(hm>0) out+='\nوللعلم ميزانية البيت الشهرية '+M(hm)+'، فاضل منها '+M(hm-spentAll)+'.';
      return out;
    }
    if(d&&d.daily!==null){
      out='مسموحلك تصرف النهاردة '+M(d.daily)+'.\nميزانيتك الشخصية الشهرية '+M(d.allow)+'، صرفت منها '+M(d.spent)+'، فاضل '+M(d.left)+' على '+d.days+' يوم.';
    } else if(hm>0){
      var left=hm-spentAll, days=daysLeftMonth();
      out='مفيش ميزانية شخصية متحددة ليك، فبنحسب على ميزانية البيت: '+M(hm)+' في الشهر.\nصرفت البيت '+M(spentAll)+'، فاضل '+M(left)+' على '+days+' يوم'+(left>0?('، يعني حوالي '+M(Math.floor(left/days))+' في اليوم'):'')+'.';
    } else {
      out='مفيش ميزانية متحددة لحد الآن — لا شخصية ولا للبيت. حدد واحدة من صفحة الميزانيات وأنا أحسبلك رقم النهاردة.';
    }
    if(d&&d.daily!==null&&hm>0) out+='\nوللعلم ميزانية البيت الشهرية '+M(hm)+' وصرفت منها '+M(spentAll)+'.';
    return out;
  }
  function budgetAnswer(s){
    var hm=houseMonth(s), spentAll=monthSpent(s), me=meMember(s), left=hm-spentAll;
    var d=window.__mfaDaily?window.__mfaDaily(s,me||{}):null;
    var out='ميزانية الشهر للبيت: '+(hm>0?(M(hm)+' — صرفت '+M(spentAll)+'، فاضل '+M(left)+' على '+daysLeftMonth()+' يوم.'):'لسه مش متحددة.');
    if(d&&d.allow>0) out+='\nميزانيتك الشخصية: '+M(d.allow)+'، صرفت منها '+M(d.spent)+'، فاضل '+M(d.left)+'.';
    else out+='\nمفيش ميزانية شخصية متحددة ليك، فبنحسب على ميزانية البيت.';
    return out;
  }
  function specialAnswer(text){
    var s=S(); if(!s) return null;
    var q=normAr(text);
    if(!q) return null;
    if(/(مين|منو|مين اللي).*(صرف|يصرف|بيصرف)|اكتر واحد صرف|مين صرف اكتر/.test(q)||/^(مين صرف)/.test(q)) return whoSpentAnswer(s);
    if(/المسموح.*(اصرف|تصرف|صرف)|اقدر اصرف كام|اصرف كام النهارده|مسموحلي اصرف/.test(q)) return allowedAnswer(s);
    if(/ميزانيتي|ميزانيه الشهر|ميزانية البيت|فاضل من ميزانيتي|الحد الشهري/.test(q)) return budgetAnswer(s);
    return null;
  }

  /* ---------- 3) «صرفت» رقمين: نقول كل رقم بيشمل إيه ---------- */
  function augment(text,answer){
    if(typeof answer!=='string'||!answer) return answer;
    var s=S(); if(!s) return answer;
    var q=normAr(text);
    if(!/صرفت|مصروف/.test(q)) return answer;
    if(/البيت كله|لوحدك/.test(answer)) return answer;
    var mine=0,total=0,label='';
    if(/النهارده|اليوم/.test(q)){
      var d=tstr();
      var list=(s.transactions||[]).filter(function(t){return t&&t.type==='expense'&&!t.transfer&&t.date===d;});
      total=list.reduce(function(a,t){return a+base(t);},0); mine=mineToday(s); label='النهاردة';
    } else if(/الشهر|شهر/.test(q)){
      total=monthSpent(s); mine=mineMonth(s); label='الشهر ده';
    } else return answer;
    if(!total) return answer;
    return answer+'\n(الرقم ده للبيت كله '+label+': '+M(total)+'. إنت لوحدك صرفت '+M(mine)+'.)';
  }

  /* ---------- 4) «ميزانية» بقت رقم واحد: ميزانية البيت ---------- */
  var _dailyCard=window.__mfaDailyCard;
  if(typeof _dailyCard==='function'){
    window.__mfaDailyCard=function(s){
      var out=_dailyCard.apply(this,arguments);
      try{
        s=s||S(); if(!s) return out;
        var me=meMember(s);
        var dc=dayCap(s);
        if(dc>0){
          var ts=todaySpentAll(s), dl=dc-ts, over=dl<0;
          return '<div class="card section mfa-daily'+(over?' mfa-daily-over':'')+'"><div class="mfa-daily-head"><h3>المسموح تصرفه النهاردة</h3><span class="mfa-daily-who">حد اليوم</span></div>'
            +'<div class="mfa-daily-num">'+M(over?0:dl)+'</div>'
            +'<p class="mfa-daily-foot">حد اليوم اللي إنت محدده '+M(dc)+'، وصرفت النهاردة '+M(ts)+' — '+(over?('تجاوزت بـ '+M(-dl)):('فاضل '+M(dl)))+'.'
            +(me&&num(me.allowance)>0?(' ميزانيتك الشخصية الشهرية '+M(num(me.allowance))+' وصرفت منها '+M(num(me.spent))+' فاضل '+M(num(me.allowance)-num(me.spent))+'.'):'')
            +'</p>'
            +'<button class="btn small" onclick="__mfaSetPeriodLimit(\'day\')">عدّل حد اليوم</button></div>';
        }
        if(me&&num(me.allowance)>0) return out;          /* عنده ميزانية شخصية - سيبها زي ما هي */
        var hm=houseMonth(s);
        if(!(hm>0)) return out;                          /* مفيش حاجة نعرضها */
        var spent=monthSpent(s), reserve=(window.__mfaBillsReserve?window.__mfaBillsReserve(s):0), left=hm-spent-reserve, days=daysLeftMonth();
        var daily=Math.max(0,Math.floor(left/days));
        var over=left<0;
        return '<div class="card section mfa-daily'+(over?' mfa-daily-over':'')+'"><div class="mfa-daily-head"><h3>المسموح تصرفه النهاردة</h3><span class="mfa-daily-who">ميزانية البيت</span></div>'
          +'<div class="mfa-daily-num">'+M(over?0:daily)+'</div>'
          +'<p class="mfa-daily-foot">محسوبة على ميزانية البيت الشهرية '+M(hm)+': صرفت منها '+M(spent)
          +(reserve>0?('، ومحجوز لالتزامات لسه جايه قبل آخر الشهر '+M(reserve)):'')
          +'، فاضل '+M(left)+' على '+days+' يوم.'
          +(over?' خلصت ميزانية الشهر ✅':'')
          +' مفيش ميزانية شخصية متحددة ليك، ولو حددت واحدة هتبقى هي الرقم اللي فوق.</p>'
          +'<div class="row wrap" style="gap:6px"><button class="btn small" onclick="__mfaSetAllow(\''+esc(String(me.email||me.id)) +'\',\''+esc(String(me.name||'أنت'))+'\')">حدد ميزانيتك الشخصية</button>'
          +'<button class="btn small" onclick="__mfaSetPeriodLimit(\'month\')">عدّل ميزانية الشهر</button></div></div>';
      }catch(e){ return out; }
    };
  }
  /* لما يحدد ميزانية الشهر في الحدود، نخليها هي نفسها ميزانية البيت */
  var _setLimit=window.__mfaSetPeriodLimit;
  if(typeof _setLimit==='function'){
    window.__mfaSetPeriodLimit=function(key){
      var s=S();
      var out=_setLimit.apply(this,arguments);
      try{ if(key==='month'&&s&&s.periodLimits){ s.houseBudget=num(s.periodLimits.month); persist(); } }catch(e){}
      return out;
    };
  }
  var _setHouse=window.__mfaSetHouseBudget;
  if(typeof _setHouse==='function'){
    window.__mfaSetHouseBudget=function(){
      var s=S();
      var out=_setHouse.apply(this,arguments);
      try{ if(s&&num(s.houseBudget)>0){ s.periodLimits=s.periodLimits||{}; s.periodLimits.month=num(s.houseBudget); persist(); } }catch(e){}
      return out;
    };
  }

  /* ---------- التركيب على المساعد ---------- */
  var _sa=window.smartAssistant;
  if(typeof _sa==='function'){
    window.smartAssistant=function(text){
      try{ var w=writeIntent(text); if(w) return w; }catch(e){}
      try{ var sp=specialAnswer(text); if(sp) return sp; }catch(e){}
      var out=_sa.apply(this,arguments);
      try{ return augment(text,out); }catch(e){ return out; }
    };
  }
})();
;

/* ---- block @5349 ---- */
/* ===== 7.9.51: مصروف باسم أي فرد + شرح فلوس البيت + أزرار مش بتغطي الأرقام ===== */
(function(){
  function num(x){return Number(x)||0;}
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function S(){try{return current();}catch(e){return null;}}
  function meEmail(){try{return String((db.profile&&db.profile.email)||'').toLowerCase();}catch(e){return '';}}
  function membersOf(s){return (s&&s.members||[]).filter(Boolean);}
  function meMember(s){
    var em=meEmail();
    return membersOf(s).filter(function(m){return em&&String(m.email||'').toLowerCase()===em;})[0]
      || membersOf(s).filter(function(m){return m.role==='owner';})[0] || membersOf(s)[0] || null;
  }

  /* ---------- 5) مين صرف؟ في فورم المصروف ---------- */
  window.__mfaWhoList=[];
  window.__mfaWhoPick=null;
  function whoPaint(){
    var s=S(); if(!s) return;
    var box=document.getElementById('mfaWhoBox'); if(!box) return;
    var type=(document.getElementById('txType')||{}).value;
    box.style.display=(type==='expense')?'block':'none';
    if(type!=='expense') return;
    var chips=document.getElementById('mfaWhoChips'); if(!chips) return;
    var me=meMember(s);
    var list=[];
    list.push({name:me?String(me.name||'أنا'):'أنا',email:me?String(me.email||''):'',me:true});
    membersOf(s).forEach(function(m){
      if(me&&String(m.email||'')&&String(m.email||'').toLowerCase()===String(me.email||'').toLowerCase()) return;
      if(me&&!String(m.email||'')&&String(m.name||'')===String(me.name||'')) return;
      list.push({name:String(m.name||'عضو'),email:String(m.email||''),me:false});
    });
    window.__mfaWhoList=list;
    var cur=window.__mfaWhoPick;
    if(!cur) cur=window.__mfaWhoPick=list[0];
    chips.innerHTML=list.map(function(p,i){
      var on=(p.name===cur.name&&p.email===cur.email)?' on':'';
      return '<button type="button" class="mfa-src-chip'+on+'" data-who="'+i+'">'+esc(p.name)+(p.email?'':' · من غير حساب')+'</button>';
    }).join('');
    var note=document.getElementById('mfaWhoNote');
    if(note){
      note.textContent=(cur&&!cur.email)
        ? 'المصروف هيتسجل باسم '+cur.name+' رغم إنه من غير حساب — وهيتحسب في رقمه وفي مصروف البيت.'
        : 'المصروف هيتسجل باسم '+(cur?cur.name:'أنا')+'.';
    }
  }
  window.__mfaWhoPaint=whoPaint;
  document.addEventListener('click',function(e){
    var b=(e.target&&e.target.closest)?e.target.closest('[data-who]'):null;
    if(!b) return;
    var i=Number(b.getAttribute('data-who'))||0;
    window.__mfaWhoPick=window.__mfaWhoList[i]||null;
    whoPaint();
  },false);

  function buildWho(){
    var body=document.getElementById('modalBody'); if(!body) return;
    if(document.getElementById('mfaWhoBox')){ whoPaint(); return; }
    if(!document.getElementById('txType')) return;
    var box=document.createElement('div');
    box.id='mfaWhoBox'; box.className='mfa-src';
    box.innerHTML='<div class="mfa-src-q">مين اللي صرف؟</div><div class="mfa-src-chips" id="mfaWhoChips"></div><div class="mfa-src-note" id="mfaWhoNote"></div>';
    var src=document.getElementById('mfaSrcBox');
    var anchor=document.getElementById('saveTx');
    if(src&&src.parentNode) src.parentNode.insertBefore(box,src);
    else if(anchor&&anchor.parentNode&&anchor.parentNode.parentNode) anchor.parentNode.parentNode.insertBefore(box,anchor.parentNode);
    else body.appendChild(box);
    window.__mfaWhoPick=null;
    var t=document.getElementById('txType');
    if(t){ var prev=t.onchange; t.onchange=function(){ if(typeof prev==='function') prev.apply(this,arguments); whoPaint(); }; }
    whoPaint();
  }

  var _newTx=window.newTx;
  if(typeof _newTx==='function'){
    window.newTx=function(){
      var out=_newTx.apply(this,arguments);
      try{
        buildWho();
        var save=document.getElementById('saveTx');
        if(save&&!save.dataset.whoWired){
          save.dataset.whoWired='1';
          var orig=save.onclick;
          save.onclick=function(){
            var s=S(), before=s?(s.transactions||[]).length:0;
            var r=(typeof orig==='function')?orig.apply(this,arguments):null;
            try{
              var s2=S();
              if(s2&&(s2.transactions||[]).length>before&&window.__mfaWhoPick&&(s2.transactions[s2.transactions.length-1].type==='expense')){
                var tx=s2.transactions[s2.transactions.length-1];
                tx.by=window.__mfaWhoPick.email||'';
                tx.byName=window.__mfaWhoPick.name;
                persist();
              }
            }catch(e){}
            return r;
          };
        }
      }catch(e){}
      return out;
    };
  }

  /* ---------- 6) ليه فلوس البيت 0 ---------- */
  var _famCard=window.__mfaDailyFamilyCard;
  if(typeof _famCard==='function'){
    window.__mfaDailyFamilyCard=function(s){
      var out=_famCard.apply(this,arguments);
      try{
        out=out.replace('مصروف البيت الشهر ده 0 ج.م في 0 حركة',
          'مصروف البيت الشهر ده 0 ج.م — كل مصروف الشهر ده متسجل باسم فرد، وفلوس البيت بتحسب بس اللي متسجل على البيت نفسه');
      }catch(e){}
      return out;
    };
  }

  /* ---------- 8) أزرار عايمة مش بتغطي الأرقام + الشات صفحة كاملة ---------- */
  var css=document.createElement('style');
  css.textContent='#fabMain,#mfaVoiceBtn{transition:opacity .18s ease,transform .18s ease,visibility .18s ease}'
    +'body.mfa-fab-hide #fabMain{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transform:translateY(16px)!important}'
    +'@media(max-width:700px){#view{padding-bottom:104px}}';
  try{ document.head.appendChild(css); }catch(e){}
  var lastY=0, hidden=false;
  window.addEventListener('scroll',function(){
    var y=window.scrollY||document.documentElement.scrollTop||0;
    var open=document.body.classList.contains('fab-open');
    if(y>lastY+8&&y>90&&!open){ if(!hidden){ document.body.classList.add('mfa-fab-hide'); hidden=true; } }
    else if(y<lastY-8||y<90){ if(hidden){ document.body.classList.remove('mfa-fab-hide'); hidden=false; } }
    lastY=y;
  },{passive:true});

  function fullPage(p){
    if(!p||p.style.display==='none') return;
    if(window.innerWidth>700) return;
    p.style.right='0'; p.style.left='0'; p.style.bottom='0'; p.style.top='0';
    p.style.width='100%'; p.style.height='100%'; p.style.maxWidth='100%'; p.style.maxHeight='100%';
    p.style.borderRadius='0'; p.style.border='0'; p.style.zIndex='10001';
    p.style.display='flex'; p.style.flexDirection='column';
    var box=document.getElementById('floatChatBox'); if(box){ box.style.height='auto'; box.style.flex='1'; box.style.minHeight='0'; }
    var list=document.getElementById('fcList'); if(list){ list.style.maxHeight='none'; list.style.flex='1'; }
  }
  var _tfc=window.toggleFloatChat;
  if(typeof _tfc==='function'){
    window.toggleFloatChat=function(forceClose){
      var r=_tfc.apply(this,arguments);
      try{ fullPage(document.getElementById('floatChatPanel')); }catch(e){}
      return r;
    };
  }
  var _tfa=window.toggleFloatAI;
  if(typeof _tfa==='function'){
    window.toggleFloatAI=function(forceClose){
      var r=_tfa.apply(this,arguments);
      try{ fullPage(document.getElementById('floatAIPanel')); }catch(e){}
      return r;
    };
  }
})();
;

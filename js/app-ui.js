/* ---- block @8923 ---- */
(function(){
  function openChat(){
    var p=document.getElementById('floatChatPanel');
    var pv=p&&p.offsetParent!==null&&getComputedStyle(p).display!=='none';
    var famTab=document.querySelector('.famTabs button[data-famtab="chat"]');
    var famOn=famTab&&famTab.classList.contains('on');
    return !!(pv||famOn);
  }
  setInterval(function(){
    try{ document.body.classList.toggle('mfa-chat-open',openChat()); }catch(e){}
  },800);
})();
;

/* ---- block @8937 ---- */
/* v1 - تحديث تلقائي: الصفحة المفتوحة بتنزّل آخر نسخة لوحدها */
window.__MFA_VERSION='7.9.108'; window.__MFA_BUILD_ID='202701021424';
(function(){
  var KEY='mfa_reloaded_for';
  function check(){
    try{
      fetch('build.json?t='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){
        if(!j||!j.build) return;
        if(String(j.build)===String(window.__MFA_BUILD_ID)) return;
        if(sessionStorage.getItem(KEY)===String(j.build)) return;   /* reload once per build, never loop */
        sessionStorage.setItem(KEY,String(j.build));
        try{ if(window.toast) toast('في نسخة جديدة — بنحمّلها ✅'); }catch(e){}
        setTimeout(function(){ try{ location.reload(); }catch(e){} },600);
      }).catch(function(){});
    }catch(e){}
  }
  setTimeout(check,8000);
  setInterval(check,45000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) check(); });
})();
;

/* ---- block @8959 ---- */
/* v1 - الشيت الكامل: أي نص طويل يفتح فوق الصفحة، بصفحته الخاصة وزرار رجوع */
(function(){
  var st=document.createElement('style');
  st.textContent='#mfaSheet{position:fixed;left:0;right:0;top:0;bottom:auto;max-height:100vh;z-index:10100;background:#08211d;color:#eaf5f1;display:flex;flex-direction:column;border-radius:0 0 18px 18px;box-shadow:0 18px 40px -20px #000}'
   +'#mfaSheet .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0f2f2a;border-bottom:1px solid #1d4a42;position:sticky;top:0}'
   +'#mfaSheet .hd .t{flex:1;text-align:center;font-weight:800;color:#f0d9a8}'
   +'#mfaSheet .hd button{background:#123f38;color:#eaf5f1;border:1px solid #1d4a42;border-radius:10px;padding:7px 12px;font-weight:700}'
   +'#mfaSheet .bd{flex:1 1 auto;overflow:auto;padding:14px 14px 22px;-webkit-overflow-scrolling:touch;line-height:2;font-size:17px}'
   +'#mfaSheet .bd .src{color:#9fc4ba;font-size:12px;margin-top:12px}'
   +'#mfaSheet .bd .card{background:#0a2420 !important;border:1px solid #1d4a42 !important;color:#eaf5f1 !important}';
  document.head.appendChild(st);
  window.__mfaSheet=function(title,html){
    var old=document.getElementById('mfaSheet'); if(old) old.remove();
    var d=document.createElement('div'); d.id='mfaSheet';
    d.innerHTML='<div class="hd"><button id="mfaSheetBack">✕ رجوع</button><div class="t">'+(title||'')+'</div><span style="width:74px"></span></div>'
      +'<div class="bd">'+html+'</div>';
    document.body.appendChild(d);
    d.querySelector('#mfaSheetBack').onclick=function(){ d.remove(); };
    d.querySelector('.bd').scrollTop=0;
  };
  /* a hadith row opens its full text in the sheet */
  document.addEventListener('click',function(ev){
    var box=document.getElementById('munaHadithBox'); if(!box) return;
    var row=ev.target&&ev.target.closest?ev.target.closest('#munaHadithBox .hadithRow'):null;
    if(!row||!box.contains(row)) return;
    try{ if(window.__munaHadithOpen) window.__munaHadithOpen(row.getAttribute('data-ix')); }catch(e){}
  },true);
})();
;

/* ---- block @8989 ---- */
/* v1 - شريط تحت بيتحرك مع الصفحة اللي مفتوحة فعلاً */
(function(){
  var bound=false;
  function bindTab(){
    try{
      var items=document.querySelectorAll('#bottomBar .bb-item');
      for(var i=0;i<items.length;i++){
        var t=(items[i].textContent||'');
        if(t.indexOf('المتنافس')<0) continue;
        if(items[i].dataset.munaWired) { bound=true; continue; }
        items[i].dataset.munaWired='1';
        items[i].onclick=function(ev){ try{ ev.preventDefault(); ev.stopPropagation(); }catch(e){}
          try{ if(typeof window.goPage==='function'){ window.goPage('munafisun'); } }catch(e){}
          setTimeout(sync,60); setTimeout(sync,400);
          return false; };
        bound=true;
      }
    }catch(e){}
  }
  function sync(){
    try{
      var v=document.getElementById('view');
      var onMuna=!!(v&&(v.classList.contains('muna-page')||document.body.classList.contains('muna-on')));
      var items=document.querySelectorAll('#bottomBar .bb-item');
      if(!items.length) return;
      if(onMuna){
        for(var i=0;i<items.length;i++){
          var t=(items[i].textContent||'');
          var isMuna=t.indexOf('المتنافس')>=0;
          items[i].classList.toggle('on',isMuna);
          items[i].classList.toggle('active',isMuna);
        }
      }
    }catch(e){}
  }
  setInterval(function(){ bindTab(); sync(); },700);
})();
;

/* ---- block @9028 ---- */
/* v1 - أدعية من حصن المسلم (hisnmuslim.com): بتفتح في شيت، والنص زي ما هو منشور */
(function(){
  var D=null,loading=false;
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function load(cb){
    if(D){ cb(); return; }
    if(loading) return;
    loading=true;
    fetch('dua.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){ D=j; loading=false; cb(); })
      .catch(function(){ loading=false; var d=document.getElementById('mfaSheet'); if(d){ var b=d.querySelector('.bd'); if(b) b.innerHTML='<div style="color:#ffb4bd">مش قادر أجيب الأدعية دلوقتي.</div>'; } });
  }
  window.__duaOpen=function(){
    if(window.__mfaSheet) window.__mfaSheet('حصن المسلم', '<div style="color:#9fc4ba">بيجيب…</div>');
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var b=d.querySelector('.bd'); if(!b) return;
    b.innerHTML='<div class="row wrap" style="gap:6px;margin-bottom:10px">'
      +'<button class="btn small" id="tabDua">🤲 الأدعية</button>'
      +'<button class="btn small" id="tabAdhkar">🌤️ أذكار الصباح والمساء</button>'
      +'<button class="btn small" id="tabNames">✨ أسماء الله الحسنى</button></div><div id="duaPane"></div>';
    b.querySelector('#tabDua').onclick=function(){ window.__duaList(); };
    b.querySelector('#tabAdhkar').onclick=function(){ window.__mfaAdhkarOpen(); };
    b.querySelector('#tabNames').onclick=function(){ window.__mfaNamesOpen(); };
    window.__duaList();
  };
  window.__duaList=function(){
    var pane=document.getElementById('duaPane'); if(!pane) return;
    pane.innerHTML='<div style="color:#9fc4ba">بيجيب الأدعية…</div>';
    load(function(){
      pane.innerHTML=D.map(function(x){ return '<div class="sl" data-du="'+x.n+'" style="display:flex;gap:8px;align-items:center;padding:11px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b style="flex:1">'+e2(x.title)+'</b><span style="opacity:.6">'+x.items.length+'</span><span>›</span></div>'; }).join('')
        +'<div class="src">المصدر: حصن المسلم — سعيد بن علي بن وهف القحطاني (hisnmuslim.com). النص منشور كما هو.</div>';
      [].forEach.call(pane.querySelectorAll('[data-du]'),function(el){
        el.onclick=function(){
          var n=Number(el.getAttribute('data-du'));
          var it=D.filter(function(x){ return x.n===n; })[0]; if(!it) return;
          var body='<button class="btn small" id="duBack" style="margin-bottom:10px">‹ الأدعية</button>'
            +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px;color:#f0d9a8;margin-bottom:8px">'+e2(it.title)+'</div>'
            +it.items.map(function(t){ return '<div style="line-height:2.1;margin-bottom:12px">'+e2(t)+'</div>'; }).join('')
            +'<div class="src">المصدر: حصن المسلم — سعيد بن علي بن وهف القحطاني (hisnmuslim.com).</div>';
          pane.innerHTML=body;
          var bk=pane.querySelector('#duBack'); if(bk) bk.onclick=function(){ window.__duaList(); };
        };
      });
    });
  };
  /* أذكار الصباح والمساء من حصن المسلم بنصها المنشور، وعداد لكل ذكر بيتحفظ على الجهاز */
  window.__mfaAdhkarOpen=function(){
    var pane=document.getElementById('duaPane'); if(!pane) return;
    pane.innerHTML='<div style="color:#9fc4ba">بيجيب الأذكار…</div>';
    var day=(typeof today==='function')?today():new Date().toISOString().slice(0,10);
    function map(){ try{ return JSON.parse(localStorage.getItem('mfa_dhikr_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'))||'{}'); }catch(e){ return {}; } }
    function cnt(id){ var o=map(), r=o[id]; if(!r||r.d!==day) return 0; return Number(r.n)||0; }
    function setCnt(id,n){ var o=map(); o[id]={d:day,n:n}; try{ localStorage.setItem('mfa_dhikr_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),JSON.stringify(o)); }catch(e){} }
    fetch('adhkar.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      var items=j.items||[];
      var done=items.filter(function(it){ return cnt(it.id)>=it.repeat; }).length;
      pane.innerHTML='<div class="row between wrap" style="margin-bottom:8px"><span class="muted tiny" id="dhDone">خلصت '+done+' من '+items.length+'</span>'
        +'<button class="btn small" id="dhReset">ابدأ من جديد</button></div>'
        + items.map(function(it){
          var c=cnt(it.id), fin=c>=it.repeat;
          return '<div class="card section" data-dh="'+it.id+'" style="margin-bottom:10px;'+(fin?'border-color:#48d6a0':'')+'">'
            +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:18px;line-height:2.15;color:#f0d9a8">'+e2(it.text)+'</div>'
            +'<div class="row between wrap" style="margin-top:8px;align-items:center">'
            +'<span class="muted tiny">التكرار: '+it.repeat+' مرة</span>'
            +'<span class="row" style="gap:6px;align-items:center"><b data-cnt="'+it.id+'">'+c+'</b><span class="muted tiny">/ '+it.repeat+'</span>'
            +'<button class="btn small primary" data-inc="'+it.id+'" data-max="'+it.repeat+'">عدّ</button></span></div></div>';
        }).join('')
        +'<div class="src">المصدر: حصن المسلم — سعيد بن علي بن وهف القحطاني، باب أذكار الصباح والمساء (hisnmuslim.com). النص منشور كما هو. العداد بيتحفظ على الجهاز ده لوحده مربوط بحسابك — مش بيتزامن بين الأجهزة.</div>';
      [].forEach.call(pane.querySelectorAll('[data-inc]'),function(btn){
        btn.onclick=function(){
          var id=btn.getAttribute('data-inc'), max=Number(btn.getAttribute('data-max'))||1;
          var c=Math.min(max, cnt(id)+1); setCnt(id,c);
          var el=pane.querySelector('[data-cnt="'+id+'"]'); if(el) el.textContent=c;
          var hd=pane.querySelector('#dhDone');
          if(hd){ var dn=items.filter(function(it){ return cnt(it.id)>=it.repeat; }).length; hd.textContent='خلصت '+dn+' من '+items.length; }
          if(c>=max){ var card=pane.querySelector('[data-dh="'+id+'"]'); if(card) card.style.borderColor='#48d6a0'; btn.disabled=true; try{ toast('خلصت الذكر ده ✅'); }catch(e){} }
        };
      });
      var rs=pane.querySelector('#dhReset'); if(rs) rs.onclick=function(){ try{ localStorage.removeItem('mfa_dhikr_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')); }catch(e){} window.__mfaAdhkarOpen(); };
    }).catch(function(){ pane.innerHTML='<div style="color:#e88">مش قادر أجيب الأذكار — جرّب تاني.</div>'; });
  };
  /* أسماء الله الحسنى: الاسم ومعناه المختصر، وعلامة «قريت» بتتحفظ على الجهاز */
  window.__mfaNamesOpen=function(){
    var pane=document.getElementById('duaPane'); if(!pane) return;
    pane.innerHTML='<div style="color:#9fc4ba">بيجيب الأسماء…</div>';
    function seen(){ try{ return JSON.parse(localStorage.getItem('mfa_names_seen_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'))||'{}'); }catch(e){ return {}; } }
    function mark(id,on){ var o=seen(); if(on) o[id]=1; else delete o[id]; try{ localStorage.setItem('mfa_names_seen_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest'),JSON.stringify(o)); }catch(e){} }
    fetch('names.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      /* سطر واحد قابل للرجوع: «اللَّه» مش ضمن الـ99 المعروضة — احذف .slice(1) ويرجع */
      var items=(j.items||[]).slice(1);
      function paint(){
        var o=seen(), n=items.filter(function(x){ return o[x.id]; }).length;
        pane.innerHTML='<div class="row between wrap" style="margin-bottom:8px"><span class="muted tiny">قريت '+n+' من '+items.length+'</span>'
          +'<button class="btn small" id="nmReset">ابدأ من جديد</button></div>'
          + items.map(function(x){
            var done=!!o[x.id];
            return '<div class="card section" style="margin-bottom:8px;'+(done?'border-color:#48d6a0':'')+'">'
              +'<div class="row between wrap" style="gap:8px;align-items:center">'
              +'<b style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:20px;color:#f0d9a8">'+e2(x.name)+'</b>'
              +'<button class="btn small'+(done?'':' primary')+'" data-nm="'+x.id+'">'+(done?'تمّ ✅':'قريت')+'</button></div>'
              +'<div class="muted" style="margin-top:6px;line-height:1.9">'+e2(x.meaning)+'</div></div>';
          }).join('')
          +'<div class="src">المصدر: '+e2(j.source||'')+' — '+e2(j.attribution||'')+' ('+e2(j.license||'')+'). المعروض هنا ٩٩ اسمًا من غير اسم «الله» — المصدر بينشر ١٠٠ — والأسماء ومعانيها اللي ظاهرة زي ما هي في المصدر.</div>';
        [].forEach.call(pane.querySelectorAll('[data-nm]'),function(btn){
          btn.onclick=function(){ var id=btn.getAttribute('data-nm'); mark(id, !seen()[id]); paint(); };
        });
        var rs=pane.querySelector('#nmReset'); if(rs) rs.onclick=function(){ try{ localStorage.removeItem('mfa_names_seen_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')); }catch(e){} paint(); };
      }
      paint();
    }).catch(function(){ pane.innerHTML='<div style="color:#e88">مش قادر أجيب الأسماء — جرّب تاني.</div>'; });
  };
  window.__munaDuaCardHtml='<div class="card section" id="munaDuaCard"><h3>🤲 أدعية من حصن المسلم</h3>'
    +'<div class="muted tiny">أدعية الهم والدين والسفر واللباس وغيرها، بنصها المنشور ومصدرها.</div>'
    +'<button class="btn primary section" style="width:100%" onclick="__duaOpen()">افتح الأدعية</button></div>';
  setInterval(function(){
    try{
      var v=document.getElementById('view');
      if(!v||!(v.classList.contains('muna-page')||document.body.classList.contains('muna-on'))) return;
      if(document.getElementById('munaDuaCard')) return;
      var cards=v.querySelectorAll('.card');
      if(!cards.length) return;
      var anchor=null;
      for(var i=0;i<cards.length;i++){ if((cards[i].innerText||'').indexOf('أذكار')>=0){ anchor=cards[i]; break; } }
      var c=document.createElement('div'); c.className='card section'; c.id='munaDuaCard';
      c.innerHTML='<h3>🤲 أدعية من حصن المسلم</h3><div class="muted tiny">أدعية اليوم والهم والدين والسفر وغيرها، بنصها المنشور ومصدرها.</div>'
        +'<button class="btn primary section" style="width:100%" onclick="__duaOpen()">افتح الأدعية</button>';
      if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(c, anchor.nextSibling);
      else v.appendChild(c);
    }catch(e){}
  },900);
})();
;

/* ---- block @9160 ---- */
/* v1 - ترتيب الأقسام السبعة + بلوك الإنجاز والتشجيع فوق كل حاجة */
(function(){
  var ORDER=[
    ['صلاة',['مواقيت الصلاة','النهاردة']],
    ['قرآن',['القرآن والتفسير','قراءة التفسير','ختمة العيلة','تسميع']],
    ['حديث',['أحاديث','الأربعون النووية']],
    ['فقه',['قراءة كتب']],
    ['أذكار وأسماء الله الحسنى',['أذكار الصباح والمسا','أدعية من حصن المسلم']],
    ['تسبيح',['المسبحة']],
    ['الحاسبة',['حاسبة الزكاة']],
    ['كمان',['سؤال اليوم','تحديات الموسم']]
  ];
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function ar(n){ return String(n).replace(/[0-9]/g,function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }

  function dayRec(){ try{ var s=window.__MFA_getCurrentSpace&&window.__MFA_getCurrentSpace(); if(!s) return null;
    var em=(window.__MFA_getProfileEmail&&window.__MFA_getProfileEmail())||'me';
    var w=s.worship&&(s.worship[em]||s.worship[Object.keys(s.worship||{})[0]]);
    if(!w||!w.d) return null;
    var t=new Date(); var k=t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2);
    return w.d[k]||null; }catch(e){ return null; } }

  function achievementHTML(){
    var d=dayRec()||{};
    var pt=(d.pt&&d.pt.length)?d.pt:(d.p||[]).map(function(v){ return v?1:0; });
    var inT=0; (d.p||[]).forEach(function(v,i){ if(v&&(pt[i]===1||pt[i]===undefined)) inT++; });
    var targets=[
      ['الصلوات في وقتها',inT,5,''],
      ['ورد القرآن (ربع)',(d.wq||[]).length?1:0,1,''],
      ['تسبيح',Math.min(100,Number(d.tz)||0),100,''],
      ['قراءة قرآن',d.q?1:0,1,''],
      ['قراءة حديث',d.h?1:0,1,'']
    ];
    var all=targets.every(function(t){ return t[1]>=t[2]; });
    var rows=targets.map(function(t){
      var pct=Math.round(100*Math.min(1,t[1]/t[2]));
      return '<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:12px;color:#b9d7ce"><span>'+t[0]+'</span><span>'+ar(t[1])+' / '+ar(t[2])+'</span></div>'
        +'<div style="height:7px;background:#0a2420;border-radius:99px;overflow:hidden;margin-top:3px"><div style="height:100%;width:'+pct+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div></div>';
    }).join('');
    var streak=0; try{ streak=window.__munaStreakPts?0:0; }catch(e){}
    return '<div class="card section" id="munaAchCard" style="border-color:#2b6a5e"><h3>🏆 إنجاز النهاردة</h3>'
      +(all?'<div style="background:#123f38;border:1px solid #e6c877;border-radius:12px;padding:10px;margin-bottom:8px;color:#f0d9a8;font-weight:800">خلصت كل أهداف النهاردة ✅ بارك الله فيك</div>':'')
      +rows+'</div>';
  }

  /* آية التشجيع: النص من المصحف المحمّل نفسه، والمرجع من بياناته، وبتتغير كل يوم بشكل ثابت */
  var QD=null;
  function ayahOfDay(){
    try{
      var m=(window.__msh&&window.__msh.data)?window.__msh.data:QD;
      if(!m){ if(!QD){ fetch('quran.json',{cache:'force-cache'}).then(function(r){ return r.json(); }).then(function(j){ QD=(window.__mshCleanQuran?window.__mshCleanQuran(j):j); }).catch(function(){}); } return ''; }
      var pool=[];
      m.surahs.forEach(function(s){
        s.ayat.forEach(function(a){
          var t=a[0]||'';
          if(t.length>200) return;
          if(t.indexOf('الصلاة')>=0||t.indexOf('ٱلصَّلَوٰة')>=0||t.indexOf('ٱذْكُرُوا۟')>=0||t.indexOf('ٱلْقُرْءَان')>=0) pool.push({s:s.n,sn:s.plain,a:a[2],t:t});
        });
      });
      if(!pool.length) return '';
      var now=new Date(); var day=Math.floor((now-new Date(now.getFullYear(),0,0))/86400000)+now.getFullYear()*0;
      var pick=pool[day%pool.length];
      return '<div class="card section" id="munaEncCard" style="border-color:#2b6a5e"><h3>✨ تشجيع النهاردة</h3>'
        +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px;line-height:2.1;color:#f3fbf8">'+e2(pick.t)+'</div>'
        +'<div class="muted tiny" style="margin-top:6px">سورة '+e2(pick.sn)+' · آية '+ar(pick.a)+' — النص من مصحف المدينة (quran-uthmani) على alquran.cloud</div></div>';
    }catch(e){ return ''; }
  }

  function reorder(){
    try{
      var v=document.getElementById('view');
      if(!v||!(v.classList.contains('muna-page')||document.body.classList.contains('muna-on'))) return;
      var cards=[].slice.call(v.children).filter(function(el){ return el.classList&&el.classList.contains('card'); });
      if(!cards.length) return;
      var groups={}, rest=[];
      ORDER.forEach(function(g){ groups[g[0]]=[]; });
      cards.forEach(function(c){
        if(c.id==='munaStanding') return; /* البطاقة بتتحط فوق كل حاجة في آخر الدالة */
        var t=(c.innerText||'').split('\n')[0];
        var hit=null;
        ORDER.forEach(function(g){ g[1].forEach(function(k){ if(!hit&&t.indexOf(k)>=0) hit=g[0]; }); });
        if(hit) groups[hit].push(c); else rest.push(c);
      });
      /* بلوك الإنجاز والتشجيع فوق الكل */
      if(!document.getElementById('munaAchCard')){
        var top=document.createElement('div'); top.innerHTML=achievementHTML()+ayahOfDay();
        var nodes=[].slice.call(top.children);
        for(var k=nodes.length-1;k>=0;k--) v.insertBefore(nodes[k], v.firstChild);
      }
      ORDER.forEach(function(g){
        var head=document.getElementById('munaSec_'+g[0]);
        if(!head){ head=document.createElement('div'); head.id='munaSec_'+g[0];
          head.style.cssText='margin:14px 2px 6px;color:#f0d9a8;font-family:"Noto Naskh Arabic",Georgia,serif;font-size:19px;font-weight:800';
          head.textContent=g[0]; }
        if(!head.parentNode) v.appendChild(head);
        groups[g[0]].forEach(function(c){ v.appendChild(head); v.appendChild(c); });
      });
      rest.forEach(function(c){ v.appendChild(c); });
      var _st=document.getElementById('munaStanding');
      if(_st && v.firstElementChild!==_st){ try{ v.insertBefore(_st, v.firstElementChild); }catch(e){} }
    }catch(e){}
  }
  setInterval(reorder,700);
  document.addEventListener('click',function(){ setTimeout(reorder,400); },true);
})();
;

/* ---- block @9286 ---- */
/* v2 - صندوق الكتابة: الحقل وزر الإرسال في سطر واحد، وباقي الأزرار في سطر تحته */
(function(){
  var IDS=['famInput','dmFloatInput','floatChatInput','dmInput'];
  function grow(el){ try{ if(el.tagName!=='TEXTAREA'){ return; } el.style.height='auto'; el.style.height=Math.min(120,Math.max(44,el.scrollHeight))+'px'; }catch(e){} }
  function isSend(ch){ var t=(ch.textContent||'').trim(); return t.indexOf('إرسال')>=0||t.indexOf('ارسال')>=0||ch.dataset&&ch.dataset.mfaSend==='1'; }
  function tidy(el){
    try{
      var row=el.parentElement; if(!row) return;
      if(row.dataset.mfaTidy==='2'){
        el.style.flex='1 1 auto'; el.style.minWidth='0';
        return;
      }
      var kids=[].slice.call(row.children);
      var send=null, icons=[];
      kids.forEach(function(ch){ if(ch===el) return; if(!send && isSend(ch)) send=ch; else icons.push(ch); });
      row.style.cssText='display:block;width:100%;padding:6px;margin:0;box-sizing:border-box;';
      var top=document.createElement('div');
      top.style.cssText='display:flex;gap:6px;align-items:center;width:100%;box-sizing:border-box;';
      var bot=document.createElement('div');
      bot.style.cssText='display:flex;gap:6px;align-items:center;width:100%;margin-top:6px;overflow-x:auto;box-sizing:border-box;';
      row.appendChild(top); row.appendChild(bot);
      top.appendChild(el);
      if(send){ send.dataset.mfaSend='1'; top.appendChild(send); }
      icons.forEach(function(i){ bot.appendChild(i); });
      el.style.cssText+=';flex:1 1 auto;min-width:0;width:auto;max-width:100%;box-sizing:border-box;';
      if(send){ send.style.flex='0 0 auto'; send.style.minWidth='68px'; send.style.maxWidth='none'; send.style.whiteSpace='nowrap'; }
      [].forEach.call(bot.children,function(b){ b.style.flex='0 0 auto'; b.style.minWidth='0'; b.style.maxWidth='none'; b.style.padding='7px 11px'; b.style.margin='0'; });
      row.dataset.mfaTidy='2';
    }catch(e){}
  }
  function wire(el){
    if(!el||el.dataset.mfaComposer==='2') return;
    el.dataset.mfaComposer='2';
    tidy(el);
    el.addEventListener('input',function(){ grow(el); });
    el.addEventListener('focus',function(){ setTimeout(function(){ try{ el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){} },250); });
  }
  function scan(){ IDS.forEach(function(id){ wire(document.getElementById(id)); }); }
  scan(); setInterval(scan,700);
  document.addEventListener('input',function(ev){
    var t=ev.target; if(t&&t.id&&IDS.indexOf(t.id)>=0) grow(t);
  },true);
})();
;

/* ---- block @9331 ---- */
/* v1 - صلاحيات العضو: شيت من صفحة العائلة ← الأعضاء، بيتحفظ في العضو نفسه */
(function(){
  var AREAS=[
    ['transactions','الحركات المالية'],['wallets','المحافظ'],['budgets','الميزانيات'],
    ['bills','الفواتير'],['goals','الأهداف'],['reports','التقارير'],['family','صفحة العائلة'],
    ['munafisun','المتنافسون'],['chat','الشات']
  ];
  function e2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function findMember(key){
    try{ var s=window.__MFA_getCurrentSpace&&window.__MFA_getCurrentSpace(); if(!s) return null;
      return (s.members||[]).filter(function(m){ return String(m.email||m.id||'')===String(key); })[0]||null; }catch(e){ return null; }
  }
  window.__mfaPermSheet=function(key,name){
    var m=findMember(key);
    if(!m){ try{ toast('مش لاقي العضو'); }catch(e){} return; }
    m.permissions=m.permissions||{};
    var rows=AREAS.map(function(a){
      var on=(Object.keys(m.permissions).length? !!m.permissions[a[0]] : true);
      return '<label style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #14453d">'
        +'<input type="checkbox" data-area="'+a[0]+'" '+(on?'checked':'')+' style="width:20px;height:20px">'
        +'<span style="flex:1">'+a[1]+'</span></label>';
    }).join('');
    var body='<div style="line-height:2">اختار اللي '+e2(name||'العضو')+' يقدر يفتحه. اللي مش مفعّل هيشوف «المساحة دي مش مساحتك» في الصفحة دي.</div>'
      +'<div style="margin-top:8px">'+rows+'</div>'
      +'<button class="btn primary" id="permSave" style="width:100%;margin-top:12px">احفظ الصلاحيات</button>'
      +'<div class="src">رب الأسرة بس هو اللي يعدّل الصلاحيات، والتغيير بيوصل لكل الأجهزة مع مساحة العيلة.</div>';
    if(window.__mfaSheet) window.__mfaSheet('صلاحيات '+e2(name||''), body);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var sv=d.querySelector('#permSave');
    if(sv) sv.onclick=function(){
      var boxes=d.querySelectorAll('[data-area]');
      m.permissions=m.permissions||{};
      [].forEach.call(boxes,function(b){ m.permissions[b.getAttribute('data-area')]=b.checked?1:0; });
      try{ if(window.save) save(); }catch(e){}
      try{ toast('الصلاحيات اتحفظت ✅'); }catch(e){}
      d.remove();
      try{ if(window.render) render(); }catch(e){}
    };
  };
  document.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[data-permmem]'):null;
    if(!b) return;
    ev.preventDefault(); ev.stopPropagation();
    window.__mfaPermSheet(b.getAttribute('data-permmem'), b.getAttribute('data-permname'));
  },true);
})();
;

/* ---- block @9379 ---- */
/* v1 - استوديو البطاقة: آية من نص المصحف اللي في التطبيق، على خلفية، وتنزل صورة PNG.
   النص بيتاخد من quran.json بعد ما البسملة اتفصلت، ومفيش ولا حرف بنكتبه من عندنا. */
(function(){
  var BG=[
    {a:'#0b2545', b:'#134e4a', ink:'#f5e6c8', sub:'#c9d6e3', src:'#8fb0a8', line:'#c9a227'},
    {a:'#f8f3e7', b:'#efe6d2', ink:'#1f2d33', sub:'#5b6b75', src:'#8a9aa5', line:'#c9a227'},
    {a:'#0f172a', b:'#1e293b', ink:'#f8fafc', sub:'#cbd5e1', src:'#94a3b8', line:'#c9a227'}
  ];
  function draw(cv,o){
    var W=1080,H=1350,x=cv.getContext('2d');
    cv.width=W; cv.height=H;
    var b=BG[o.bg]||BG[0];
    var g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,b.a); g.addColorStop(1,b.b);
    x.fillStyle=g; x.fillRect(0,0,W,H);
    x.strokeStyle=b.line; x.lineWidth=4; x.strokeRect(56,56,W-112,H-112);
    x.textAlign='center'; x.direction='rtl';
    var maxW=W-240, maxLines=9, maxH=H-560;
    function wrap(fs2){
      x.font=fs2+'px "Noto Naskh Arabic","Amiri",Georgia,serif';
      var words=String(o.text||'').split(/\s+/), lines=[], cur='', widest=0;
      words.forEach(function(w){
        var t=cur?cur+' '+w:w;
        if(cur&&x.measureText(t).width>maxW){ lines.push(cur); cur=w; }
        else cur=t;
      });
      if(cur) lines.push(cur);
      lines.forEach(function(l){ widest=Math.max(widest,x.measureText(l).width); });
      return {lines:lines,widest:widest};
    }
    /* الكلمة مبتتقصّش أبداً: لو سطر أعرض من الإطار أو النص طويل، بنصغّر الخط درجة درجة */
    var fs=o.fs, lay=wrap(fs);
    while((lay.widest>maxW||lay.lines.length*Math.round(fs*1.95)>maxH||lay.lines.length>maxLines) && fs>30){
      fs-=4; lay=wrap(fs);
    }
    var lines=lay.lines;
    x.font=fs+'px "Noto Naskh Arabic","Amiri",Georgia,serif';
    x.fillStyle=b.ink;
    var lh=Math.round(fs*1.95), total=lines.length*lh;
    var y=Math.max(230,Math.round((H-total)/2));
    lines.forEach(function(l){ x.fillText(l,W/2,y); y+=lh; });
    x.font='38px "Noto Naskh Arabic",Georgia,serif'; x.fillStyle=b.sub;
    x.fillText(o.ref,W/2,H-200);
    x.font='24px "Noto Naskh Arabic",Georgia,serif'; x.fillStyle=b.src;
    x.fillText('النص: alquran.cloud — مصحف المدينة (quran-uthmani)',W/2,H-140);
  }
  window.__mshCard=function(sn,an){
    var a=window.__mshAyah&&window.__mshAyah(sn,an);
    if(!a||!a.text){ try{ window.toast&&toast('نص الآية مش محمّل، افتح المصحف وجرب تاني'); }catch(e){} return; }
    var st={bg:0, fs:64};
    var ref='سورة '+a.surah+' · آية '+String(a.ayah).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];});
    var html='<div style="text-align:center"><img id="cardPrev" alt="" style="width:100%;max-width:320px;border-radius:14px;border:1px solid #1d4a42"></div>'
      +'<div style="display:flex;gap:8px;justify-content:center;margin:12px 0 6px">'
      +'<button class="btn small" data-bg="0" style="flex:1">داكن</button>'
      +'<button class="btn small" data-bg="1" style="flex:1">ورقي</button>'
      +'<button class="btn small" data-bg="2" style="flex:1">ليلي</button></div>'
      +'<div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px">'
      +'<button class="btn small" data-fs="48" style="flex:1">خط أصغر</button>'
      +'<button class="btn small" data-fs="64" style="flex:1">وسط</button>'
      +'<button class="btn small" data-fs="82" style="flex:1">أكبر</button></div>'
      +'<button class="btn primary" id="cardDl" style="width:100%">⬇️ نزّل الصورة</button>'
      +'<div class="src">الصورة بتتولد على الجهاز من غير نت. النص من نفس مصحف التطبيق (alquran.cloud — quran-uthmani)، ومفيش نص بيتكتب من عندنا. لو التحميل مشتغلش على جهازك، اضغط على الصورة طويل واحفظها.</div>';
    window.__mfaSheet('بطاقة الآية', html);
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var cv=document.createElement('canvas');
    function paint(){ draw(cv,{text:a.text,ref:ref,bg:st.bg,fs:st.fs}); var img=d.querySelector('#cardPrev'); if(img) img.src=cv.toDataURL('image/png'); }
    paint();
    [].forEach.call(d.querySelectorAll('[data-bg]'),function(b){ b.onclick=function(){ st.bg=Number(b.getAttribute('data-bg')); paint(); }; });
    [].forEach.call(d.querySelectorAll('[data-fs]'),function(b){ b.onclick=function(){ st.fs=Number(b.getAttribute('data-fs')); paint(); }; });
    var dl=d.querySelector('#cardDl');
    if(dl) dl.onclick=function(){
      try{
        var url=cv.toDataURL('image/png');
        var a2=document.createElement('a');
        a2.href=url; a2.download='ayah-'+a.n+'-'+a.ayah+'.png';
        document.body.appendChild(a2); a2.click(); a2.remove();
        try{ window.toast&&toast('البطاقة جاهزة ✅'); }catch(e){}
      }catch(e){ try{ window.toast&&toast('التحميل مشتغلش على الجهاز ده — اضغط على الصورة طويل واحفظها'); }catch(e2){} }
    };
  };
})();
;

/* ---- block @9468 ---- */
(function(){
  var t=null;
  function on(){ document.body.classList.add('mfa-typing'); if(t)clearTimeout(t); }
  function off(){ if(t)clearTimeout(t); t=null; document.body.classList.remove('mfa-typing'); }
  document.addEventListener('focusin',function(e){
    var el=e.target;
    if(el&&/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)&&el.type!=='checkbox'&&el.type!=='radio'&&el.type!=='file'){ on(); try{ el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(_e){} }
  },true);
  document.addEventListener('focusout',function(){ off(); },true);
})();
;

/* ---- block @9481 ---- */
/* 7.9.52: الفاصلة في المبلغ (1,500) ما تفضّيش الخانة وما ترفضش الحركة */
(function(){
  function clean(v){ return String(v==null?'':v).replace(/[,،٬ \s]/g,''); }
  document.addEventListener('keydown', function(e){
    if(e.key===',' || e.key==='،' || e.key==='٬'){
      var t=e.target; if(t && String(t.type||'').toLowerCase()==='number'){ e.preventDefault(); }
    }
  }, true);
  document.addEventListener('paste', function(e){
    var t=e.target; if(!t || String(t.type||'').toLowerCase()!=='number') return;
    var cd=e.clipboardData||window.clipboardData; var txt=cd?cd.getData('text'):'';
    if(txt==null || clean(txt)===String(txt)) return;
    e.preventDefault(); t.value=clean(txt);
    try{ t.dispatchEvent(new Event('input',{bubbles:true})); }catch(_e){}
    try{ t.dispatchEvent(new Event('change',{bubbles:true})); }catch(_e){}
  }, true);
})();
;

/* ---- block @9501 ---- */
/* رقم البيلد ظاهر جوه التطبيق: لو التغيير مش باين، الرقم ده بيقول على أي نسخة انت */
(function(){
  function paint(){ try{ var el=document.getElementById('mfaBuildId'); if(el && !el.textContent){ el.textContent='الإصدار: '+String(window.__MFA_BUILD_ID||''); } }catch(e){} }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paint); else paint();
  setTimeout(paint,1500); setTimeout(paint,4000);
})();
;

/* ---- block @9513 ---- */
/* كل خانة أرقام في التطبيق بتقبل الفاصلة: 1,500 تتحول 1500 قبل الحفظ */
(function(){
  function isNumField(t){
    if(!t||t.tagName!=='INPUT') return false;
    if(String(t.type||'').toLowerCase()==='number') return true;
    if(String(t.getAttribute('inputmode')||'').toLowerCase().indexOf('decimal')>=0) return true;
    if(String(t.getAttribute('inputmode')||'').toLowerCase()==='numeric') return true;
    return /amount|amt|price|value|cost|salary|budget|limit|balance|opening|target|paid|total|rate|grams|months|day|year/i.test((t.id||'')+' '+(t.name||''));
  }
  function clean(v){ return String(v==null?'':v).replace(/[,،٬\u066c\u00a0\s]/g,''); }
  document.addEventListener('input', function(e){
    var t=e.target; if(!isNumField(t)) return;
    var v=t.value; if(v==null) return;
    if(v.indexOf(',')<0 && v.indexOf('،')<0 && v.indexOf('٬')<0) return;
    var c=clean(v);
    try{ t.value=c; }catch(_e){}
    if(String(t.type||'').toLowerCase()==='number'){ try{ t.value=String(c).replace(/[^\d.\-]/g,''); }catch(_e2){} }
    try{ var L=String(t.value).length; t.setSelectionRange(L,L); }catch(_e3){}
  }, true);
  document.addEventListener('paste', function(e){
    var t=e.target; if(!isNumField(t)) return;
    var cd=e.clipboardData||window.clipboardData; var txt=cd?cd.getData('text'):'';
    if(txt==null || clean(txt)===String(txt)) return;
    e.preventDefault();
    var c=clean(txt);
    try{ t.value=c; }catch(_e){}
    try{ t.dispatchEvent(new Event('input',{bubbles:true})); }catch(_e){}
    try{ t.dispatchEvent(new Event('change',{bubbles:true})); }catch(_e){}
  }, true);
})();
;

/* ---- block @9545 ---- */
/* أسماء المصادر والرواة بالعربي: البيانات فيها تهجئة لاتينية، والواجهة عربية */
(function(){
  var SRC={'al-Bukhārī':'البخاري','Muslim':'مسلم','Abū Dāwūd':'أبو داود','Tirmidhī':'الترمذي',
    'Ibn Mājah':'ابن ماجه','al-Bayhaqī':'البيهقي','al-Dārqutnī':'الدارقطني','al-Nasāʾī':'النسائي',
    'al-Nawawī in Kitāb al-Ḥujjah':'النووي في كتاب الحجة'};
  var RAW={'ʿUmar bin al-Khaṭṭāb':'عمر بن الخطاب','Abū Dharr al-Ghifārī':'أبو ذر الغفاري','Abū Dharr':'أبو ذر',
    'Muʿādh bin Jabal':'معاذ بن جبل','Abū Hurayrah':'أبو هريرة','Abū Saʿīd al-Khudrī':'أبو سعيد الخدري',
    'Anas bin Mālik':'أنس بن مالك','Jurthūm bin Nāshir':'جرثوم بن ناشر','Jābir bin ʿAbd Allāh':'جابر بن عبد الله',
    'Sahl bin Saʿd':'سهل بن سعد','Shaddād bin ʾAws':'شداد بن أوس','Sufyān bin ʿAbd Allāh':'سفيان بن عبد الله',
    'Tamīm al-Dārī':'تميم الداري','al-Nawwās bin al-Samʿān':'النواس بن سمعان','al-Nuʿmān bin Bashīr':'النعمان بن بشير',
    'al-ʿIrbāḍ bin Sāriyah':'العرباض بن سارية','al-Ḥasan bin ʿAlī bin Abī Ṭālib':'الحسن بن علي بن أبي طالب',
    'al-Ḥārith bin ʿĀṣim':'الحارث بن عاصم','ʿAbd Allāh bin Masʿūd':'عبد الله بن مسعود',
    'ʿAbd Allāh bin ʿAbbās':'عبد الله بن عباس','ʿAbd Allāh bin ʿAmr bin al-ʿĀṣ':'عبد الله بن عمرو بن العاص',
    'ʿAbd Allāh bin ʿUmar':'عبد الله بن عمر','ʿUqbah bin ʾAmr':'عقبة بن عمرو','ʿĀʾishah':'عائشة'};
  function map(v,m){ return String(v==null?'':v).split(',').map(function(x){ x=x.trim(); return m[x]||x; }).filter(Boolean).join(' و'); }
  window.__munaArSrc=function(v){ return map(v,SRC); };
  window.__munaArRaw=function(v){ return map(v,RAW); };
})();
;

/* ---- block @9565 ---- */
/* v1 - حدود التصنيفات الشهرية: تقدّم ظاهر وقت التسجيل وفي الرئيسية، وتنبيه بيفهم بس مش بيمنع.
   الحدود نفسها موجودة من زمان في صفحة الميزانيات (s.budgets) — الكود ده بيقرأ منها ومش بيعمل نسخة تانية. */
(function(){
  function base(){ try{ return db.settings.baseCurrency||'EGP'; }catch(e){ return 'EGP'; } }
  function cur(){ try{ return current(); }catch(e){ return null; } }
  function mny(v){ try{ return money(v,base()); }catch(e){ return String(Math.round(v)); } }
  function esc3(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function mk(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  function norm(x){ return String(x==null?'':x).trim().toLowerCase(); }
  function spend(s,cat,month){
    var t=0;
    (s.transactions||[]).forEach(function(x){
      if(!x||x.type!=='expense'||x.transfer) return;
      if(norm(x.category)!==norm(cat)) return;
      if(String(x.date||'').slice(0,7)!==month) return;
      try{ t+=toBase(Number(x.amount)||0,x.currency); }catch(e){ t+=Number(x.amount)||0; }
    });
    return t;
  }
  function budgetFor(s,cat){
    var m=mk(), best=null;
    (s.budgets||[]).forEach(function(b){
      if(!b||norm(b.category)!==norm(cat)) return;
      var st=String(b.startMonth||'').slice(0,7);
      if(st && st>m) return;                 /* الحد بيسري من الشهر اللي اتعمل فيه، مش على اللي فات */
      if(!best || Number(b.limit)<Number(best.limit)) best=b;   /* لو فيه أكتر من ميزانية لنفس التصنيف: التنبيه على الأقل، عشان ميتعارضش مع اللي صفحة الميزانيات بتوريه */
    });
    return best;
  }
  window.__mfaCatState=function(cat){
    var s=cur(); if(!s||!cat) return null;
    var b=budgetFor(s,cat); if(!b) return null;
    var lim=Number(b.limit)||0; if(!(lim>0)) return null;
    var m=mk(), used=spend(s,cat,m), pct=used/lim*100;
    return {cat:b.category, used:used, limit:lim, pct:pct, left:lim-used, over:used>lim, near:(used<=lim && pct>=80), month:m};
  };
  window.__mfaCatLimitWarn=function(cat){
    var st=window.__mfaCatState(cat); if(!st) return '';
    if(st.over) return '⚠️ عدّيت حد «'+st.cat+'»: '+mny(st.used)+' من '+mny(st.limit)+' ('+Math.round(st.pct)+'%)';
    if(st.near) return '🔔 قربت من حد «'+st.cat+'»: '+mny(st.used)+' من '+mny(st.limit)+' ('+Math.round(st.pct)+'%)';
    return '';
  };
  function line(st,extra){
    if(!st) return '';
    var used=st.used+(extra>0?extra:0), pct=st.limit?used/st.limit*100:0;
    var txt='«'+st.cat+'»: '+mny(st.used)+' من '+mny(st.limit)+' ('+Math.round(st.pct)+'%)';
    if(extra>0) txt+=' · لو سجلت '+mny(extra)+' يبقى '+mny(used)+' ('+Math.round(pct)+'%)';
    if(used>st.limit) txt+=' — هتعدّي الحد';
    else if(pct>=80) txt+=' — هتقرب من الحد';
    return txt;
  }
  function paintQuick(){
    var el=document.getElementById('qCatNote'); if(!el) return;
    var c=document.getElementById('qCat'); if(!c) return;
    var a=document.getElementById('qAmt');
    var amt=a?(parseFloat(String(a.value||'').replace(/[,،]/g,''))||0):0;
    var st=window.__mfaCatState((c.value||'').trim());
    if(!st){ el.textContent=''; el.className='tiny muted'; return; }
    var used=st.used+(amt>0?amt:0), pct=st.limit?used/st.limit*100:0;
    el.textContent=line(st,amt);
    el.className='tiny '+((used>st.limit)?'negative':(pct>=80?'':'muted'));
    el.style.marginTop='8px';
  }
  function paintTx(){
    var el=document.getElementById('txCatNote'); if(!el) return;
    var sel=document.getElementById('txCategory'); var nw=document.getElementById('txCategoryNew');
    var cat=((nw&&nw.value.trim())||(sel&&sel.value)||'').trim();
    var a=document.getElementById('txAmount');
    var amt=a?(parseFloat(String(a.value||'').replace(/[,،]/g,''))||0):0;
    var st=window.__mfaCatState(cat);
    if(!st){ el.textContent=''; el.className='tiny muted'; return; }
    var used=st.used+(amt>0?amt:0), pct=st.limit?used/st.limit*100:0;
    el.textContent=line(st,amt);
    el.className='tiny '+((used>st.limit)?'negative':(pct>=80?'':'muted'));
  }
  document.addEventListener('input', function(e){
    var t=e.target; if(!t||!t.id) return;
    if(t.id==='qAmt'||t.id==='qCat') { try{ paintQuick(); }catch(_e){} }
    if(t.id==='txAmount'||t.id==='txCategory'||t.id==='txCategoryNew') { try{ paintTx(); }catch(_e){} }
  }, true);
  window.__mfaCatLimitsPaint=function(){ try{ paintQuick(); }catch(e){} try{ paintTx(); }catch(e){} };
  window.__mfaCatLimitsCard=function(s){
    try{
      var m=mk(), rows=[], totLim=0, totUsed=0;
      (s.budgets||[]).forEach(function(b){
        if(!b||!(Number(b.limit)>0)) return;
        var st0=String(b.startMonth||'').slice(0,7); if(st0 && st0>m) return;
        var used=spend(s,b.category,m), lim=Number(b.limit)||0;
        totLim+=lim; totUsed+=used;
        var pct=lim?used/lim*100:0;
        rows.push('<div style="margin-top:10px">'
          +'<div class="row between"><b>'+esc3(b.category)+'</b><span class="pill '+(pct>=100?'red':pct>=80?'gold':'green')+'">'+Math.round(pct)+'%</span></div>'
          +'<div class="progress"><i style="width:'+Math.min(100,pct)+'%;'+(pct>=80?'background:var(--red)':'')+'"></i></div>'
          +'<div class="row between"><small class="muted">'+mny(used)+' من '+mny(lim)+'</small><small class="'+(used>lim?'negative':'muted')+'">'+(used>lim?('عدّيت بـ '+mny(used-lim)):('فاضل '+mny(lim-used)))+'</small></div>'
          +'</div>');
      });
      if(!rows.length) return '';
      var tp=totLim?totUsed/totLim*100:0;
      return '<div class="card section" id="mfaCatLimitsCard"><h3>🎯 حدود التصنيفات الشهر ده</h3>'
        +'<div class="row between"><small class="muted">إجمالي المصروف '+mny(totUsed)+' من '+mny(totLim)+'</small><span class="pill '+(tp>=100?'red':tp>=80?'gold':'green')+'">'+Math.round(tp)+'%</span></div>'
        +'<div class="progress"><i style="width:'+Math.min(100,tp)+'%;'+(tp>=80?'background:var(--red)':'')+'"></i></div>'
        +rows.join('')
        +'<button class="btn small section" onclick="go(\'budgets\')">افتح الميزانيات</button></div>';
    }catch(e){ return ''; }
  };
})();
;

/* ---- block @9708 ---- */
/* v1 - المساحة النشطة باينة فوق كل صفحة، ومفاتيح التخزين بقت لكل حساب، والنسخ الاحتياطية القديمة بتتمسح */
(function(){
  function acct(){ try{ return window.__mfaAcctKey?window.__mfaAcctKey():'guest'; }catch(e){ return 'guest'; } }
  function space(){
    try{
      var dbx=window.__MFA_getDB&&window.__MFA_getDB(); if(!dbx) return null;
      var s=(dbx.spaces||[]).filter(function(x){ return x&&x.id===dbx.activeSpace; })[0]||(dbx.spaces||[])[0];
      return s?{id:s.id,name:s.name||'',type:s.type||'personal'}:null;
    }catch(e){ return null; }
  }
  function personalId(){
    try{
      var dbx=window.__MFA_getDB&&window.__MFA_getDB(); if(!dbx) return null;
      var p=(dbx.spaces||[]).filter(function(x){ return x&&x.type==='personal'; })[0];
      return p?p.id:null;
    }catch(e){ return null; }
  }
  window.__mfaBackToPersonal=function(){
    try{
      var dbx=window.__MFA_getDB(); var pid=personalId();
      if(dbx&&pid){ dbx.activeSpace=pid; dbx.activeSpaceByUser=true; if(window.persist) persist(); if(window.go) go('dashboard'); }
    }catch(e){}
  };
  function strip(){
    try{
      var v=document.getElementById('view'); if(!v) return;
      var sp=space(), ex=document.getElementById('mfaSpaceStrip');
      var need = sp && sp.type!=='personal' && sp.id!=='personal';
      if(!need){ if(ex) ex.remove(); return; }
      var html='<span>انت في مساحة «'+String(sp.name||'').replace(/</g,'&lt;')+'» — الأرقام اللي تحت بتاعة المساحة دي، مش مساحتك الشخصية</span><button type="button" onclick="__mfaBackToPersonal()">ارجع لمساحتي</button>';
      if(ex){ if(ex.innerHTML!==html) ex.innerHTML=html; }
      else{ var d=document.createElement('div'); d.id='mfaSpaceStrip'; d.innerHTML=html; v.insertBefore(d,v.firstChild); }
    }catch(e){}
  }
  var _r=window.render;
  if(typeof _r==='function'){
    window.render=function(){ var x; try{ x=_r.apply(this,arguments); }catch(e){} try{ strip(); }catch(e){} return x; };
  }
  setInterval(function(){ try{ strip(); }catch(e){} }, 900);

  /* مفتاح كل حساب لوحده */
  window.__mfaUK=function(k){ return k+'_'+acct(); };

  /* خانة التاريخ: بنكتب جنبها التاريخ بالعربي عشان ترتيب يوم/شهر/سنة يبقى واضح */
  function fmtOne(v){
    try{ if(window.fmtDate) return window.fmtDate(v); }catch(e){}
    var p=String(v||'').split('-'); return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):String(v||'');
  }
  function echoDates(){
    try{
      var ins=document.querySelectorAll('input[type="date"]');
      for(var i=0;i<ins.length;i++){
        var inp=ins[i], nx=inp.nextElementSibling;
        if(!nx || !nx.className || String(nx.className).indexOf('mfa-date-echo')<0){
          nx=document.createElement('small'); nx.className='mfa-date-echo muted tiny';
          inp.parentNode.insertBefore(nx, inp.nextSibling);
        }
        var v=inp.value;
        var txt = v ? ('= '+fmtOne(v)) : 'الترتيب: يوم / شهر / سنة';
        if(nx.textContent!==txt) nx.textContent=txt;
        nx.style.display='block';
        nx.style.marginTop='4px';
      }
    }catch(e){}
  }
  document.addEventListener('input', function(e){ var t=e.target; if(t&&t.type==='date') setTimeout(echoDates,0); }, true);
  document.addEventListener('change', function(e){ var t=e.target; if(t&&t.type==='date') setTimeout(echoDates,0); }, true);
  setInterval(function(){ try{ echoDates(); }catch(e){} }, 1200);

  /* نسخة حساب تاني مش تفضل مقروءة للحساب الحالي */
  window.__mfaPurgeForeignBackups=function(){
    try{
      var mine=acct(), kill=[];
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i)||'';
        if(k.indexOf('_backup')<0) continue;
        if(k.indexOf(mine)>=0 && mine!=='guest') continue;
        kill.push(k);
      }
      kill.forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
      return kill.length;
    }catch(e){ return 0; }
  };
  try{ setTimeout(function(){ window.__mfaPurgeForeignBackups(); }, 2500); }catch(e){}
  var _show=window.__MFA_showApp;
  if(typeof _show==='function'){
    window.__MFA_showApp=function(){ try{ window.__mfaPurgeForeignBackups(); }catch(e){} var r=_show.apply(this,arguments); try{ if(!localStorage.getItem('mfa_onboarded')){ setTimeout(function(){ modal('👋 أهلاً بيك','<p>My Finance Assistant يساعدك على إدارة فلوس عائلتك.</p><p class="muted tiny">1) أضف رصيدك الابتدائي في المحافظ. 2) سجّل حركاتك. 3) ضع ميزانيات. 4) ادعُ عيلتك.</p><button class="btn primary" onclick="localStorage.setItem(\'mfa_onboarded\',\'1\');closeModal()">ابدأ</button>'); },600); } }catch(e){} return r; };
  }
})();
;

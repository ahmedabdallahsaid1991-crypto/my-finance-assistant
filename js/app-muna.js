(function(){
  var META=['المتنافسون','نافس عيلتك في الطاعات — نقاط بس، مفيش فلوس'];
  var DATA=null, QURAN=null, curSurah=1, curTafsir='ar.muyassar';

  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function today(){ try{ return today2(); }catch(e){ return new Date().toISOString().slice(0,10); } }
  function today2(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function mkey(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }

  var PTS={ pray:10, late:1, nafl:4, naflMax:12, fast:20, adhkar:5, tasbih:5, quran:1, hadith:1, recite:5, quiz:1 };

  function store(create){
    var s=sp(); if(!s) return null;
    if(!s.worship){ if(!create) return { d:{} }; s.worship={}; }
    var em=me()||'me';
    if(!s.worship[em]){ if(!create) return { d:{} }; s.worship[em]={ d:{} }; }
    s.worship[em].d=s.worship[em].d||{};
    return s.worship[em];
  }
  function day(create){
    var w=store(create); if(!w) return null;
    if(!w.d) w.d={};
    var t=today();
    if(!w.d[t]){ if(!create) return {p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0}; w.d[t]={p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0}; }
    return w.d[t];
  }
  function dayPts(d){
    if(!d) return 0;
    var _pt=(d.pt&&d.pt.length)?d.pt:(d.p||[]).map(function(v){ return v?1:0; });
    var _in=0,_late=0;
    (d.p||[]).forEach(function(v,i){ if(!v) return; if(_pt[i]===1||_pt[i]===undefined) _in++; else _late++; });
    var p=_in*PTS.pray+_late*PTS.late;
    var n=Math.min((Number(d.n)||0)*PTS.nafl, PTS.naflMax);
    var f=d.f?PTS.fast:0;
    var a=(d.am?PTS.adhkar:0)+(d.ae?PTS.adhkar:0);
    var t=(Number(d.tz)||0)>=100?PTS.tasbih:0;
    var wq=(d.wq||[]).length;          /* ربع اتخلص النهاردة = نقطة */
    var wj=(d.wj||[]).length;          /* جزء كامل = +2 */
    var q=d.q?PTS.quran:0;
    var hd=d.h?PTS.hadith:0;      /* قراءة حديث */
    var qz=d.quiz?PTS.quiz:0;     /* سؤال اليوم: إجابة صح */
    return p+n+f+a+t+q+wq+wj*2+hd+qz;
  }
  function monthPts(rec){
    if(!rec||!rec.d) return 0;
    var mk=mkey(), total=0;
    Object.keys(rec.d).forEach(function(k){ if(k.indexOf(mk)===0) total+=dayPts(rec.d[k]); });
    return total;
  }

  function save(){ try{ persist(); }catch(e){} }

  function members(){
    var s=sp(); if(!s) return [];
    var list=(s.members||[]).map(function(m){ return {name:m.name||'عضو', email:String(m.email||'').toLowerCase()}; });
    var my=me(), mine=(s.members||[]).filter(function(m){ return String(m.email||'').toLowerCase()===my; })[0];
    if(!mine && my) list.push({name:(db.profile&&db.profile.name)||'أنت', email:my});
    return list;
  }
  function rank(){
    var s=sp(); if(!s||!s.worship) return [];
    return Object.keys(s.worship).map(function(em){
      var m=members().filter(function(x){ return x.email===em; })[0];
      return {name:(m&&m.name)||em.split('@')[0], email:em, pts:monthPts(s.worship[em])};
    }).sort(function(a,b){ return b.pts-a.pts; });
  }

  /* v1 - الترتيب الشهر ده في أول الصفحة: مين في المقدمة، الفرق، وأقرب طريق يقفّل الفرق.
     النقاط زي ما هي، مفيش أي تغيير في الجدول — بنقرا منه بس. */
  window.__munaStandingHtml=function(){
    try{
      var sorted=rank().slice().sort(function(a,b){ return b.pts-a.pts; });
      var meEm=me();
      var idx=-1; sorted.forEach(function(x,i){ if(x.email===meEm) idx=i; });
      var mine=idx>=0?sorted[idx]:{name:(db.profile&&db.profile.name)||'أنت',pts:0};
      var h='<div class="card section" id="munaStanding" style="border-color:#e6c877"><h3>🏆 مين كسب الشهر ده</h3>';
      if(!sorted.length || sorted[0].pts===0){
        h+='<p class="muted" style="line-height:1.9;margin:0">مفيش نقاط متسجلة الشهر ده لسه. أول واحد يسجل صلاة في وقتها ('+PTS.pray+' نقطة) يبقى في المقدمة.</p>';
        return h+'</div>';
      }
      var lead=sorted[0], second=sorted[1];
      h+='<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font-size:22px">'+esc2(lead.name)+'</b><span class="muted tiny">في المقدمة بـ '+lead.pts+' نقطة</span></div>';
      if(second) h+='<div class="muted tiny" style="margin-top:4px">الفرق عن اللي بعده ('+esc2(second.name)+'): <b>'+(lead.pts-second.pts)+'</b> نقطة</div>';
      if(idx>0){
        var above=sorted[idx-1], gap=Math.max(0,above.pts-mine.pts);
        h+='<div style="margin-top:8px;line-height:1.9">انت رقم '+(idx+1)+' بـ <b>'+mine.pts+'</b> نقطة، وفاضل <b>'+gap+'</b> نقطة تلحق '+esc2(above.name)+'.</div>';
        if(gap>0){
          var np=Math.ceil(gap/Math.max(1,PTS.pray));
          var route=np+' صلاة في وقتها (+'+(np*PTS.pray)+')';
          if(PTS.quran>0){ var nq=Math.ceil(gap/PTS.quran); if(nq*PTS.quran<=np*PTS.pray) route='قراءة ورد قرآن '+nq+' مرة (+'+(nq*PTS.quran)+')'; }
          h+='<div class="muted tiny" style="margin-top:6px">أقرب طريق تقفّل الفرق: '+route+'</div>';
        }
      } else {
        h+='<div style="margin-top:8px">انت في المقدمة بـ <b>'+mine.pts+'</b> نقطة. حافظ على الفرق.</div>';
      }
      var max=Math.max(1,lead.pts);
      h+='<div class="section">'+sorted.slice(0,5).map(function(x,i){
        return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><b style="min-width:16px">'+(i+1)+'</b>'
          +'<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc2(x.name)+'</span>'
          +'<span class="muted tiny" style="min-width:34px;text-align:left">'+x.pts+'</span>'
          +'<div style="flex:0 0 84px;height:8px;background:#0a2420;border-radius:99px;overflow:hidden"><div style="height:100%;width:'+Math.round(100*x.pts/max)+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div></div>';
      }).join('')+'</div>';
      return h+'</div>';
    }catch(e){ return ''; }
  };

  /* ---------- marks ---------- */
  /* v1 - نسخة من يوم المستخدم قبل أي تسجيل، عشان «تراجع» يرجّع الحالة زي ما كانت بالظبط */
  window.__munaSnap=function(){ try{ var d=day(true); return d?JSON.parse(JSON.stringify(d)):null; }catch(e){ return null; } };
  window.__munaRestore=function(snap){ if(!snap) return; try{ var d=day(true); if(!d) return; Object.keys(snap).forEach(function(k){ d[k]=snap[k]; }); save(); paint(); }catch(e){} };
  window.munaPray=function(i){
    var d=day(true); if(!d) return;
    d.p=d.p||[0,0,0,0,0]; d.pt=d.pt||[0,0,0,0,0];
    var oldP=Number(d.p[i])||0, oldPt=Number(d.pt[i])||0;
    function revert(){ var d2=day(true); if(!d2) return; d2.p=d2.p||[0,0,0,0,0]; d2.pt=d2.pt||[0,0,0,0,0]; d2.p[i]=oldP; d2.pt[i]=oldPt; save(); paint(); }
    function done(inTime,note){
      d.p[i]=1; d.pt[i]=inTime?1:0; save(); paint();
      if(note){ try{ toast(note); }catch(e){} }
      window.__munaUndo('صلاة '+PRAYERS[i], revert);
    }
    if(oldP){ d.p[i]=0; d.pt[i]=0; save(); paint(); window.__munaUndo('صلاة '+PRAYERS[i]+' (اتشالت)', revert); return; }
    var w=null; try{ if(window.__munaPrayerWindow) w=window.__munaPrayerWindow(i); }catch(e){ w=null; }
    if(w===true){ done(true,''); return; }
    if(w===false){ done(false,'اتسجلت بعد وقتها — +1 نقطة'); return; }
    /* المواقيت مش متاحة: مش هنقرر بداله — نسأله */
    if(window.__mfaSheet){
      window.__mfaSheet('صلاة '+PRAYERS[i],
        '<div style="line-height:2">المواقيت مش متاحة دلوقتي، فمش هنحسبها من عندنا: صلاة '+PRAYERS[i]+' كانت في وقتها؟</div>'
        +'<div class="row" style="gap:8px;margin-top:12px"><button id="prayIn" class="btn primary" style="flex:1">آه، في وقتها</button>'
        +'<button id="prayOut" class="btn" style="flex:1">لأ، بعد وقتها</button></div>'
        +'<div class="src">لو مش متأكد، اختار «في وقتها» وعدّلها بعدين — مفيش نقطة بتضيع من غير ما تعرف.</div>');
      var d1=document.getElementById('mfaSheet');
      if(d1){
        d1.querySelector('#prayIn').onclick=function(){ d1.remove(); done(true,''); };
        d1.querySelector('#prayOut').onclick=function(){ d1.remove(); done(false,'اتسجلت بعد وقتها — +1 نقطة'); };
        return;
      }
    }
    done(true,'المواقيت مش متاحة — سجلناها في وقتها');
  };
  window.munaNafl=function(){
    var d=day(true); if(!d) return;
    var oldN=Number(d.n)||0;
    d.n=oldN+1; if(d.n>3) d.n=0; save(); paint();
    window.__munaUndo('نافلة ('+(Number(d.n)||0)+'/3)', function(){ var d2=day(true); if(!d2) return; d2.n=oldN; save(); paint(); });
  };
  window.munaNaflMinus=function(){
    var d=day(true); if(!d) return;
    var oldN2=Number(d.n)||0;
    d.n=Math.max(0,oldN2-1); save(); paint();
    window.__munaUndo('نافلة ('+(Number(d.n)||0)+'/3)', function(){ var d2=day(true); if(!d2) return; d2.n=oldN2; save(); paint(); });
  };
  window.munaFast=function(){ var d=day(true); if(!d) return; d.f=d.f?0:1; save(); paint(); };
  window.munaAdhkar=function(which){ var d=day(true); if(!d) return; if(which==='m') d.am=d.am?0:1; else d.ae=d.ae?0:1; save(); paint(); };
  window.munaQuranRead=function(){ var d=day(true); if(!d) return; var old=Number(d.q)||0; d.q=d.q?0:1; save(); paint();
    window.__munaUndo(d.q?'ورد قرآن':'شيل علامة ورد القرآن', function(){ var d2=day(true); if(!d2) return; d2.q=old; save(); paint(); }); };
  window.munaHadithRead=function(){ var d=day(true); if(!d) return; var old=Number(d.h)||0; d.h=d.h?0:1; save(); paint();
    window.__munaUndo(d.h?'قراءة حديث':'شيل علامة الحديث', function(){ var d2=day(true); if(!d2) return; d2.h=old; save(); paint(); }); };
  /* v1 - تراجع: أي تسجيل بيطلع معاه «تراجع» بيسحب نفس الحركة ونقاطها */
  window.__munaUndo=function(label,fn){
    try{
      var old=document.getElementById('munaUndoBar'); if(old) old.remove();
      var b=document.createElement('div'); b.id='munaUndoBar';
      b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(var(--barh,64px) + env(safe-area-inset-bottom) + 12px);z-index:10080;background:#0f172a;color:#fff;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px #0006';
      b.innerHTML='<span style="flex:1;font-size:13px">اتسجل: '+label+'</span><button id="munaUndoBtn" style="background:#e6c877;color:#0f172a;border:0;border-radius:10px;padding:7px 12px;font-weight:800">تراجع</button>';
      document.body.appendChild(b);
      b.querySelector('#munaUndoBtn').onclick=function(){ try{ fn(); }catch(e){} b.remove(); };
      setTimeout(function(){ try{ b.remove(); }catch(e){} },7000);
    }catch(e){}
  };
  window.munaTzPick=function(k){ var d=day(true); if(!d) return; d.tzx=k; save(); paint(); };
  /* الضغطات السريعة على «سبّح +» بتتجمع في العدّاد ده وتتفرّغ على البيانات بعد شوية،
     فمفيش ضغطة بتضيع لو وصل تحديث من السحابة في نص الطريق */
  var TZBUF={s:0,h:0,a:0}, TZTIMER=null;
  function tzFlush(){
    if(!(Number(TZBUF.s)||Number(TZBUF.h)||Number(TZBUF.a))) return;
    var d=day(true); if(!d) return;
    d.tzb=d.tzb||{s:0,h:0,a:0};
    ['s','h','a'].forEach(function(k){
      var v=Number(TZBUF[k])||0; if(!v) return;
      d.tzb[k]=(Number(d.tzb[k])||0)+v;
      d.tz=(Number(d.tz)||0)+v;
      TZBUF[k]=0;
    });
    save();
  }
  window.__munaTzFlush=function(){ try{ tzFlush(); }catch(e){} };
  try{
    document.addEventListener('visibilitychange', function(){ if(document.hidden) { try{ tzFlush(); }catch(e){} } });
    window.addEventListener('pagehide', function(){ try{ tzFlush(); }catch(e){} });
  }catch(e){}
window.munaTasbih=function(){
    var d=day(true); if(!d) return;
    d.tzb=d.tzb||{s:0,h:0,a:0};
    var k=d.tzx||'s';
    TZBUF[k]=(Number(TZBUF[k])||0)+1;
    var shown=(Number(d.tzb[k])||0)+Number(TZBUF[k]||0);
    var el=document.getElementById('munaTzCount'); if(el) el.textContent=shown;
    var chipEl=document.querySelectorAll('.tz-chip')[['s','h','a'].indexOf(k)];
    if(chipEl){ var cb=chipEl.querySelector('b'); if(cb) cb.textContent=shown; }
    var bar=document.getElementById('munaTzBar'); if(bar) bar.style.width=Math.min(100,(shown%100))+'%';
    if(TZTIMER) clearTimeout(TZTIMER);
    TZTIMER=setTimeout(function(){ try{ tzFlush(); }catch(e){} }, 700);
    if(shown%100===0){ try{ toast('كمّلت 100 '+({s:'سبحان الله',h:'الحمد لله',a:'الله أكبر'}[k])+' ✅ +'+PTS.tasbih+' نقطة'); }catch(e){} tzFlush(); paint(); }
    window.__munaUndo('تسبيحة '+({s:'سبحان الله',h:'الحمد لله',a:'الله أكبر'}[k]),function(){
      var d2=day(true); if(!d2) return;
      tzFlush();
      d2.tzb=d2.tzb||{s:0,h:0,a:0};
      d2.tzb[k]=Math.max(0,(Number(d2.tzb[k])||0)-1);
      d2.tz=Math.max(0,(Number(d2.tz)||0)-1);
      save(); paint();
    });
  };
  window.munaTasbihMinus=function(){
    var d=day(true); if(!d) return;
    d.tzb=d.tzb||{s:0,h:0,a:0};
    var k=d.tzx||'s';
    if((Number(d.tzb[k])||0)<=0) return;
    d.tzb[k]=(Number(d.tzb[k])||0)-1;
    d.tz=Math.max(0,(Number(d.tz)||0)-1);
    save(); paint();
  };
  window.munaTzReset=function(){ var d=day(true); if(!d) return; d.tzb=d.tzb||{s:0,h:0,a:0}; d.tzb[d.tzx||'s']=0; save(); paint(); };
  window.munaTzResetAll=function(){ var d=day(true); if(!d) return; d.tzb={s:0,h:0,a:0}; d.tz=0; save(); paint(); };

  /* ---------- adhkar progress ---------- */
  function adhKey(){ return 'mfa_adh_'+me()+'_'+today(); }
  function adhState(){ try{ return JSON.parse(localStorage.getItem(adhKey())||'{}'); }catch(e){ return {}; } }
  function adhSet(o){ try{ localStorage.setItem(adhKey(),JSON.stringify(o)); }catch(e){} }
  window.munaAdhTap=function(i){
    var st=adhState(); st[i]=(Number(st[i])||0)+1; adhSet(st);
    var el=document.getElementById('munaAdhC_'+i); var it=DATA&&DATA.adhkar[i];
    if(el) el.textContent=(st[i]||0)+' / '+((it&&it.r)||1);
    if(it && st[i]>=((it.r)||1)){ try{ toast('خلصت الذكر ده ✅'); }catch(e){} }
  };
  window.munaAdhReset=function(){ adhSet({}); paint(); };

  /* ---------- quran ---------- */
  window.munaLoadSurah=function(n){
    curSurah=Number(n)||1;
    var box=document.getElementById('munaQuranBox');
    if(box) box.innerHTML='<div class="muted tiny">بيجيب السورة من alquran.cloud…</div>';
    var url='https://api.alquran.cloud/v1/surah/'+curSurah+'/editions/quran-uthmani,'+curTafsir;
    fetch(url).then(function(r){ return r.json(); }).then(function(j){
      QURAN=j;
      paintQuran();
    }).catch(function(){
      if(box) box.innerHTML='<div class="muted tiny">مش قادر أوصل للمصدر دلوقتي. جرّب تاني والنت شغال.</div>';
    });
  };
  function paintQuran(){
    var box=document.getElementById('munaQuranBox'); if(!box||!QURAN||!QURAN.data) return;
    var text=QURAN.data[0], taf=QURAN.data[1]||{ayahs:[]};
    var html='<div style="font-size:13px" class="muted">'+esc2(text.name||'')+' — '+esc2(text.englishName||'')+'</div>';
    html+=(text.ayahs||[]).map(function(a,i){
      var t=(taf.ayahs||[])[i]||{};
      return '<div class="card" style="padding:10px;margin:8px 0;background:transparent">'
        +'<div style="font-size:19px;line-height:2;direction:rtl">'+esc2(a.text||'')+' <span class="pill">'+a.numberInSurah+'</span></div>'
        +'<div class="muted tiny" style="margin-top:6px;line-height:1.9">'+esc2(t.text||'')+'</div></div>';
    }).join('');
    html+='<div class="muted tiny">المصدر: alquran.cloud — نص المصحف (quran-uthmani) والتفسير «الميسر» (ar.muyassar، مجمع الملك فهد). مفيش حرف مكتوب هنا من عندي.</div>';
    box.innerHTML=html;
  }
  window.munaTafsir=function(id){ curTafsir=id; window.munaLoadSurah(curSurah); };

  /* ---------- hadith ---------- */
  /* فهرس بس: رقم الحديث + أول كلمات المتن بعد الإسناد. البيانات المحمّلة فيها الكتاب والرقم والنص
     بس، مفيش حقل باب/كتاب بالعربي، فبنستخدم المتن نفسه؛ ولو الحديث من غير علامة متن واضحة بيفضل
     الإسناد زي ما هو (٥ من ١٧٥) والرقم بيفرّقه. */
  function normAr(w){
    return String(w).replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[،.,:؛;"“”{}()\[\]]/g,'');
  }
  var BADN={'حدثنا':1,'حدثني':1,'اخبرنا':1,'اخبرني':1,'انبانا':1,'عن':1,'قال':1,'ابن':1,'سمعت':1};
  function startsIsnad(toks){
    if(!toks||!toks.length) return true;
    var f=normAr(toks[0]);
    return !!BADN[f] || f.indexOf('حدث')===0 || f.indexOf('اخبر')===0;
  }
  function matnCue(t){
    var toks=String(t||'').split(/\s+/).filter(Boolean), n=toks.map(normAr), start=null, i;
    for(i=0;i<n.length-1;i++){
      if(n[i]==='قال' && n[i+1].indexOf('رسول')===0) start=i+2;
      else if(n[i]==='عن' && n[i+1].indexOf('النبي')===0) start=i+2;
    }
    if(start===null){
      for(i=0;i<toks.length;i++){ if(toks[i].indexOf('"')>=0||toks[i].indexOf('“')>=0){ start=i; break; } }
    }
    if(start===null||startsIsnad(toks.slice(start,start+2))){
      var last=null; for(i=0;i<n.length;i++){ if(n[i]==='قال'||n[i]==='يقول') last=i; }
      if(last!==null&&last+1<toks.length) start=last+1;
    }
    if(start===null||startsIsnad(toks.slice(start,start+2))){
      var lq=null; for(i=0;i<n.length;i++){ if(n[i].indexOf('ان')===0) lq=i; }
      if(lq!==null) start=lq;
    }
    if(start===null) start=0;
    while(start<toks.length && !/[\u0621-\u064A]/.test(toks[start])) start++;
    return toks.slice(start,start+8).join(' ');
  }
  window.munaHadithSearch=function(q){
    var box=document.getElementById('munaHadithBox'); if(!box||!DATA) return;
    q=String(q||'').trim();
    var qn=normAr(q);
    var list=DATA.hadith.filter(function(h){ return !q || String(h.t).indexOf(q)>=0 || (qn && normAr(h.t).indexOf(qn)>=0); }).slice(0,80);
    box.innerHTML=list.length?list.map(function(h,ix){
      var words=matnCue(h.t);
      return '<div class="hadithRow" data-ix="'+ix+'" style="display:flex;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer">'
        +'<b style="flex:0 0 auto;font-size:13px;opacity:.75;min-width:34px">'+esc2(h.n)+'</b>'
        +'<span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px">'+esc2(words)+'…</span>'
        +'<span style="flex:0 0 auto;font-size:12px;opacity:.65">'+esc2(h.b||'')+'</span>'
        +'</div>';
    }).join('')+'<div class="muted tiny" style="margin-top:8px">اضغط على أي حديث يفتح نصه كامل. المصدر: مجموعة hadith-api (fawazahmed0) — نص صحيح البخاري وصحيح مسلم بأرقام الأحاديث.</div>'
    :'<div class="muted tiny">مفيش حديث فيه الكلمة دي في اللي محمّل.</div>';
    window.__munaHadithList=list;
  };
  window.__munaHadithOpen=function(ix){
    var list=window.__munaHadithList||[]; var h=list[Number(ix)];
    if(!h||!window.__mfaSheet) return;
    var html='<div style="line-height:2.1;font-size:18px">'+esc2(h.t)+'</div>'
      +'<div class="src">'+esc2(h.b||'')+' · حديث رقم '+esc2(h.n)+'</div>'
      +'<div class="src">المصدر: مجموعة hadith-api (fawazahmed0) — نص صحيح البخاري وصحيح مسلم بأرقام الأحاديث، والنص زي ما هو منشور.</div>';
    window.__mfaSheet('حديث '+h.n, html);
  };

  /* ---------- zakat ---------- */
  window.munaZakat=function(){
    var cash=Number((document.getElementById('munaZCash')||{}).value)||0;
    var goldG=Number((document.getElementById('munaZGold')||{}).value)||0;
    var goldRate=Number((db.settings&&db.settings.gold21)||0);
    var goldVal=goldG*goldRate;
    var nisab=85*goldRate;
    var total=cash+goldVal;
    var out=document.getElementById('munaZOut'); if(!out) return;
    if(!goldRate){ out.innerHTML='<div class="muted tiny">سعر الذهب مش متسجل في الإعدادات، ومحتاجه لحساب النصاب (85 جرام). سجّله من الإعدادات الأول.</div>'; return; }
    if(total<nisab){
      out.innerHTML='<div class="muted tiny">مجموعك '+Math.round(total).toLocaleString('en-GB')+' ج، والنصاب '+Math.round(nisab).toLocaleString('en-GB')+' ج (85 جرام × '+Math.round(goldRate).toLocaleString('en-GB')+'). يعني لسه تحت النصاب، مفيش زكاة.</div>';
      return;
    }
    out.innerHTML='<div style="font-size:20px;font-weight:800">الزكاة: '+Math.round(total*0.025).toLocaleString('en-GB')+' ج</div><div class="muted tiny">٢٫٥٪ من '+Math.round(total).toLocaleString('en-GB')+' ج، والنصاب '+Math.round(nisab).toLocaleString('en-GB')+' ج. الحساب تقديري على اللي كتبته انت.</div>';
  };

  /* ---------- paint ---------- */
  var PRAYERS=['الفجر','الظهر','العصر','المغرب','العشاء'];
  function paint(){
    if(window.__munaPainting){ return; }
    try{ if(window.__munaTzFlush) window.__munaTzFlush(); }catch(e){}
    window.__munaPainting=1;
    try{
    var view=document.getElementById('view'); if(!view) return;
    var d=day(false)||{p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0};
    var mine=monthPts((store(false)||{}));
    var rk=rank();
    var rankPos=rk.findIndex(function(x){ return x.email===me(); })+1;

    var html='<div class="card" id="munaPtsCard" style="background:linear-gradient(135deg,#1754c8,#0e9aa7);color:#fff">'
      +'<div class="row between"><div><div style="font-size:13px;opacity:.9">نقاطك الشهر ده</div><div style="font-size:34px;font-weight:800">'+mine+'</div></div>'
      +'<div style="text-align:left"><div style="font-size:13px;opacity:.9">ترتيبك</div><div style="font-size:24px;font-weight:800">'+(rankPos||'—')+'</div></div></div>'
      +'<div class="muted tiny" style="color:#fff;opacity:.85;margin-top:6px">نقاط بس — مفيش تحويل لفلوس في النسخة دي.</div></div>';

    if(rk.length>1){
      html+='<div class="card section"><h3>🏆 ترتيب العيلة</h3><div class="list">'+rk.map(function(x,i){
        return '<div class="item"><div class="item-main"><b>'+(i+1)+'. '+esc2(x.name)+'</b></div><span class="pill">'+x.pts+' نقطة</span></div>';
      }).join('')+'</div></div>';
    }

    html+='<div class="card section"><h3>النهاردة</h3>'
      +'<div class="row wrap" style="gap:6px">'+PRAYERS.map(function(p,i){
          var on=(d.p||[])[i];
          return '<button class="btn small" onclick="munaPray('+i+')" style="'+(on?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(on?'✅ ':'')+p+'</button>';
        }).join('')+'</div>'
      +'<div class="row wrap section" style="gap:6px">'
      +'<button class="btn small" onclick="munaNafl()">🕌 نوافل: '+(d.n||0)+'/3</button>'
      +'<button class="btn small" onclick="munaNaflMinus()" title="ناقص واحدة">−</button>'
      +'<button class="btn small" onclick="munaFast()" style="'+(d.f?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.f?'✅ صايم':'🤍 صيام')+'</button>'
      +'<button class="btn small" onclick="munaAdhkar(\'m\')" style="'+(d.am?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.am?'✅':'🌅')+' أذكار الصبح</button>'
      +'<button class="btn small" onclick="munaAdhkar(\'e\')" style="'+(d.ae?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.ae?'✅':'🌙')+' أذكار المسا</button>'
      +'<button class="btn small" onclick="munaQuranRead()" style="'+(d.q?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.q?'✅':'📖')+' ورد قرآن</button>'
      +'<button class="btn small" onclick="munaHadithRead()" style="'+(d.h?'background:#1754c8;color:#fff;font-weight:800':'')+'">'+(d.h?'✅':'📚')+' قرأت حديث</button>'
      +'</div>'
      +((function(){ try{ var late=(d.p||[]).filter(function(v,i){ return v && d.pt && d.pt[i]===0; }).length; return late?('<div class="muted tiny" style="margin-top:6px;color:#e6c877">'+late+' صلاة اتسجلت بعد وقتها — كل واحدة بتتحسب '+PTS.late+' نقطة بدل '+PTS.pray+'.</div>'):''; }catch(e){ return ''; } })())
      +'<div class="muted tiny" style="margin-top:10px">نقاط النهاردة: <b>'+dayPts(d)+'</b>'+(window.__munaStreakPts?(' · سلسلة: '+window.__munaStreakPts()+' نقطة'):'')+'</div></div>';

    html+='<div class="card section"><h3>📿 المسبحة</h3>'
      +'<div class="row wrap" style="gap:6px;justify-content:center">'+[['s','سبحان الله'],['h','الحمد لله'],['a','الله أكبر']].map(function(x){
          var on=(d.tzx||'s')===x[0];
          return '<button class="tz-chip'+(on?' on':'')+'" onclick="munaTzPick(\''+x[0]+'\')" style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;padding:8px 10px;border-radius:12px;border:1px solid '+(on?'#e6c877':'#1d4a42')+';background:'+(on?'#123f38':'#0a2420')+';color:'+(on?'#f0d9a8':'#eaf5f1')+';font-size:13px;font-weight:700">'+x[1]+'<b style="font-size:17px">'+((d.tzb&&d.tzb[x[0]])||0)+'</b></button>';
        }).join('')+'</div>'
      +'<div style="text-align:center;margin-top:10px"><div id="munaTzCount" style="font-size:44px;font-weight:800">'+((d.tzb&&d.tzb[d.tzx||'s'])||0)+'</div>'
      +'<div style="height:6px;background:#0a2420;border-radius:99px;overflow:hidden;margin:8px 0"><div id="munaTzBar" style="height:100%;width:'+Math.min(100,((d.tzb&&d.tzb[d.tzx||'s'])||0)%100)+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div>'
      +'<div class="row" style="gap:8px"><button class="btn" style="flex:0 0 64px;font-size:20px" onclick="munaTasbihMinus()">−</button>'
      +'<button class="btn primary" style="flex:1;padding:18px;font-size:20px" onclick="munaTasbih()">سبّح +</button></div>'
      +'<div class="row" style="gap:8px;margin-top:8px"><button class="btn small" style="flex:1" onclick="munaTzReset()">تصفير الذكر ده</button>'
      +'<button class="btn small" style="flex:1" onclick="munaTzResetAll()">تصفير الكل</button></div>'
      +'<div class="muted tiny">كل 100 تسبيحة = '+PTS.tasbih+' نقطة · كل ذكر ليه عدّاده لوحده</div></div></div>';

    html+='<div class="card section"><h3>🎯 قواعد النقاط</h3><div class="list">'
      +'<div class="item"><span>فرض في وقته</span><span class="pill">'+PTS.pray+'</span></div>'
      +'<div class="item"><span>فرض بعد وقته (يتسجل)</span><span class="pill">'+PTS.late+'</span></div>'
      +'<div class="item"><span>نافلة (بحد أقصى 3 في اليوم)</span><span class="pill">'+PTS.nafl+' لكل واحدة</span></div>'
      +'<div class="item"><span>صيام يوم</span><span class="pill">'+PTS.fast+'</span></div>'
      +'<div class="item"><span>أذكار الصبح</span><span class="pill">'+PTS.adhkar+'</span></div>'
      +'<div class="item"><span>أذكار المسا</span><span class="pill">'+PTS.adhkar+'</span></div>'
      +'<div class="item"><span>قراءة ورد قرآن</span><span class="pill">'+PTS.quran+'</span></div>'
      +'<div class="item"><span>قراءة حديث</span><span class="pill">'+PTS.hadith+'</span></div>'
      +'<div class="item"><span>سؤال اليوم (إجابة صح)</span><span class="pill">'+PTS.quiz+'</span></div>'
      +'<div class="item"><span>تسميع قرآن أو حديث (بعد موافقة المشرف)</span><span class="pill">'+PTS.recite+'</span></div>'
      +'<div class="item"><span>100 تسبيحة</span><span class="pill">'+PTS.tasbih+'</span></div>'
      +'</div><div class="muted tiny">النقاط بتتحسب من اللي انت معلّمه بنفسك، وبتتخزن في مساحة العيلة عشان الكل يشوف الترتيب.</div></div>';

    html+='<div class="card section"><h3>🌅🌙 أذكار الصبح والمسا</h3>'
      +'<div class="row wrap"><button class="btn small" onclick="__duaOpen()">🤲 أدعية من حصن المسلم</button><button class="btn small" onclick="munaShowAdh(\'all\')">اعرض الأذكار</button><button class="btn small" onclick="munaAdhReset()">تصفير العدّادات</button></div>'
      +'<div id="munaAdhBox" class="section"></div></div>';

    html+='<div class="card section"><h3>📖 القرآن والتفسير</h3>'
      +'<div class="muted tiny">المصحف بيتقرا صفحة صفحة، ولما تضغط على آية يفتح تفسيرها في شيت لوحده. مفيش تفسير مفتوح تحت النص.</div>'
      +'<div class="row" style="margin-top:8px"><button class="btn primary" style="width:100%" onclick="__mushafOpen()">📖 اقرأ المصحف</button></div></div>';

    html+='<div class="card section"><h3>📚 أحاديث</h3>'
      +'<div class="row"><input id="munaHadithQ" class="field" placeholder="دوّر في الأحاديث..." oninput="munaHadithSearch(this.value)"></div>'
      +'<div id="munaHadithBox" class="section"></div></div>';

    html+='<div class="card section"><h3>💰 حاسبة الزكاة</h3>'
      +'<label>كاش ومدخرات (ج)<input id="munaZCash" class="field" type="number" inputmode="decimal" placeholder="0"></label>'
      +'<label>ذهب بالجرام (عيار 21)<input id="munaZGold" class="field" type="number" inputmode="decimal" placeholder="0"></label>'
      +'<button class="btn primary section" onclick="munaZakat()">احسب</button>'
      +'<div id="munaZOut" class="section"></div>'
      +'<div class="muted tiny">النصاب 85 جرام ذهب بسعر الجرام اللي في إعداداتك، والزكاة ٢٫٥٪. ده تقدير مبدئي مش فتوى.</div></div>';

    try{ var _pt=document.getElementById('pageTitle'); if(_pt) _pt.textContent='المتنافسون'; var _ps=document.getElementById('pageSub'); if(_ps) _ps.textContent='نافس عيلتك في الطاعات'; }catch(e){}
    try{ if(window.__munaHeroHtml) html=window.__munaHeroHtml()+html; }catch(e){}
    try{ if(window.__munaRestoreCardHtml) html=window.__munaRestoreCardHtml()+html; }catch(e){}
    try{ if(window.__munaStandingHtml) html=window.__munaStandingHtml()+html; }catch(e){}
    try{ if(window.__munaTimesCardHtml) html+=window.__munaTimesCardHtml(); }catch(e){}
    try{ if(window.__munaMoneyCardHtml) html+=window.__munaMoneyCardHtml(); }catch(e){}
    try{ if(window.__munaReciteCardHtml) html+=window.__munaReciteCardHtml(); }catch(e){}
    try{ if(window.__munaKhatmaCardHtml) html+=window.__munaKhatmaCardHtml(); }catch(e){}
    try{ if(window.__munaQuizCardHtml) html+=window.__munaQuizCardHtml(); }catch(e){}
    try{ if(window.__munaSeasonCardHtml) html+=window.__munaSeasonCardHtml(); }catch(e){}
    try{ if(window.__munaBooksCardHtml) html+=window.__munaBooksCardHtml(); }catch(e){}
    try{ if(window.__munaDuaCardHtml) html+=window.__munaDuaCardHtml(); }catch(e){}
    try{ if(window.__munaNawawiCardHtml) html+=window.__munaNawawiCardHtml(); }catch(e){}
    view.innerHTML=html;
    try{ if(window.__munaTimesAfterPaint) window.__munaTimesAfterPaint(); }catch(e){}
    try{ if(window.__munaQuizAfterPaint) window.__munaQuizAfterPaint(); }catch(e){}
    try{ if(window.__munaBooksAfterPaint) window.__munaBooksAfterPaint(); }catch(e){}
    loadData(function(){ try{ window.munaHadithSearch(''); }catch(e){} if(window.__munaData && !window.__munaDataPainted){ window.__munaDataPainted=1; try{ paint(); }catch(e){} } });
    } finally { window.__munaPainting=0; try{ var _v0=document.getElementById('view'); var _s0=document.getElementById('munaStanding'); if(_v0&&_s0&&_v0.firstElementChild!==_s0){ _v0.insertBefore(_s0,_v0.firstElementChild); } }catch(e){} }
  }

  window.munaShowAdh=function(){
    var box=document.getElementById('munaAdhBox'); if(!box) return;
    if(!DATA){ box.innerHTML='<div class="muted tiny">بيجيب الأذكار…</div>'; loadData(function(){ window.munaShowAdh(); }); return; }
    var st=adhState();
    box.innerHTML=DATA.adhkar.map(function(it,i){
      return '<div class="card" style="padding:10px;margin:8px 0;background:transparent">'
        +'<div style="line-height:2">'+esc2(it.t)+'</div>'
        +'<div class="row between section"><small class="muted" id="munaAdhC_'+i+'">'+(st[i]||0)+' / '+(it.r||1)+'</small>'
        +'<button class="btn small" onclick="munaAdhTap('+i+')">زد +</button></div></div>';
    }).join('')+'<div class="muted tiny">المصدر: حصن المسلم (hisnmuslim.com) — أذكار الصباح والمساء زي ما هي منشورة.</div>';
  };

  window.__munaLoadData=function(cb){ return loadData(cb); };
  function loadData(cb){
    if(DATA){ if(cb) cb(); return; }
    fetch('./munafisun.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){ DATA=j; window.__munaData=j; if(cb) cb(); }).catch(function(){ if(cb) cb(); });
  }

  function ensureMeta(){ try{ if(window.meta && !window.meta.munafisun) window.meta.munafisun=META; }catch(e){} }
  function ensureNav(){
    try{
      /* 7.9.104: «المتنافسون» اتنقل من الشريط السفلي لشيت «المزيد» */
      var sheet=document.getElementById('moreSheet'); if(!sheet || document.getElementById('munaMoreBtn')) return;
      var b=document.createElement('button'); b.id='munaMoreBtn'; b.type='button'; b.className='more-full';
      b.innerHTML='<span aria-hidden="true">🕌</span>المتنافسون';
      b.onclick=function(){ try{ if(typeof window.goPage==='function') window.goPage('munafisun'); }catch(e){} try{ if(typeof toggleMoreSheet==='function') toggleMoreSheet(false); }catch(e){} };
      sheet.insertBefore(b, sheet.querySelector('.more-full')||null);
    }catch(e){}
  }
  ensureMeta(); ensureNav();
  var _render=window.render;
  if(typeof _render==='function'){
    window.render=function(){
      try{ _render.apply(this,arguments); }catch(e){ console.warn('render',e); }
      try{ ensureMeta(); ensureNav(); if(window.page==='munafisun' && !document.getElementById('munaPtsCard')){ paint(); } }catch(e){}
    };
  }
  window.__munaPaint=paint;
})();
;

/* ---- block @7283 ---- */
/* v1 - «المتنافسون»: money terms as settings. The app only computes; nothing is charged or paid. */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function mk(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  function todayStr(){ var d=new Date(); return mk()+'-'+String(d.getDate()).padStart(2,'0'); }
  function n(x){ return Number(x)||0; }
  function egp(x){ return Math.round(n(x)).toLocaleString('en-GB'); }

  var DEF={ pv:1, cap:300, minPts:0, finePrayer:1, fineWird:1, dir:'deduct' };
  function cfg(create){
    var s=sp(); if(!s) return DEF;
    if(!s.worshipCfg){ if(!create) return DEF; s.worshipCfg={}; }
    var c=s.worshipCfg;
    Object.keys(DEF).forEach(function(k){ if(c[k]===undefined) c[k]=DEF[k]; });
    return c;
  }
  var PTS={ pray:10, late:1, nafl:4, naflMax:12, fast:20, adhkar:5, tasbih:5, quran:1, hadith:1, recite:5, quiz:1 };
  function dayPts(d){
    if(!d) return 0;
    var _pt=(d.pt&&d.pt.length)?d.pt:(d.p||[]).map(function(v){ return v?1:0; });
    var _in=0,_late=0;
    (d.p||[]).forEach(function(v,i){ if(!v) return; if(_pt[i]===1||_pt[i]===undefined) _in++; else _late++; });
    var p=_in*PTS.pray+_late*PTS.late;
    var nafl=Math.min(n(d.n)*PTS.nafl, PTS.naflMax);
    return p+nafl+(d.f?PTS.fast:0)+((d.am?PTS.adhkar:0)+(d.ae?PTS.adhkar:0))+(n(d.tz)>=100?PTS.tasbih:0)+(d.q?PTS.quran:0)+(d.h?PTS.hadith:0)+(n(d.r)*PTS.recite)+(d.quiz?PTS.quiz:0);
  }
  function monthOf(rec){
    var out={pts:0,prayers:0,wirdDays:0,days:0,first:''};
    if(!rec||!rec.d) return out;
    var m=mk(), keys=Object.keys(rec.d).filter(function(k){ return k.indexOf(m)===0; }).sort();
    keys.forEach(function(k){
      var d=rec.d[k]; out.pts+=dayPts(d);
      out.prayers+=(d.p||[]).filter(Boolean).length;
      if(d.q) out.wirdDays++;
      out.days++;
      if(!out.first) out.first=k;
    });
    return out;
  }
  function elapsedDays(first){
    var t=new Date();
    var start=first?new Date(first+'T00:00:00'):new Date(t.getFullYear(),t.getMonth(),t.getDate());
    var days=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-start)/86400000)+1;
    return Math.max(1,days);
  }
  function rows(){
    var s=sp(); if(!s) return [];
    var c=cfg(false), list=[];
    var ems=Object.keys(s.worship||{});
    if(!ems.length && me()) ems=[me()];
    ems.forEach(function(em){
      var rec=s.worship[em]||{};
      var m=monthOf(rec);
      var days=elapsedDays(m.first);
      var missedPrayers=Math.max(0, days*5-m.prayers);
      var missedWird=Math.max(0, days-m.wirdDays);
      var gross=m.pts*n(c.pv);
      var earned=Math.min(gross, n(c.cap));
      var capped=gross>n(c.cap);
      var fines=missedPrayers*n(c.finePrayer)+missedWird*n(c.fineWird);
      var net=c.dir==='deduct' ? earned-fines : earned;
      var mem=(s.members||[]).filter(function(x){ return String(x.email||'').toLowerCase()===em; })[0];
      list.push({email:em, name:(mem&&mem.name)||(em?em.split('@')[0]:'أنت'), pts:m.pts, days:days,
                 earned:earned, capped:capped, gross:gross, missedPrayers:missedPrayers, missedWird:missedWird,
                 fines:fines, net:net, belowMin: n(c.minPts)>0 && m.pts<n(c.minPts)});
    });
    return list.sort(function(a,b){ return b.pts-a.pts; });
  }

  window.munaSaveCfg=function(){
    var c=cfg(true); if(!c) return;
    c.pv=n((document.getElementById('munaCfgPv')||{}).value);
    c.cap=n((document.getElementById('munaCfgCap')||{}).value);
    c.minPts=n((document.getElementById('munaCfgMin')||{}).value);
    c.finePrayer=n((document.getElementById('munaCfgFP')||{}).value);
    c.fineWird=n((document.getElementById('munaCfgFW')||{}).value);
    var sel=document.getElementById('munaCfgDir'); if(sel) c.dir=sel.value;
    try{ persist(); }catch(e){}
    try{ toast('اتحفظت شروط الحساب ✅'); }catch(e){}
    try{ if(window.render) window.render(); }catch(e){}
  };

  function card(){
    var c=cfg(false), R=rows();
    var totalEarned=R.reduce(function(a,x){ return a+n(x.earned); },0);
    var totalFines=R.reduce(function(a,x){ return a+n(x.fines); },0);
    var html='<div class="card section" id="munaMoneyCard"><h3>💵 حساب الشهر (بالجنيه)</h3>'
      +'<div class="muted tiny">التطبيق بيحسب بس — مفيش أي دفع حقيقي ولا كارت ولا خصم من حساب. انت اللي بتسدد بينكم.</div>'
      +'<div class="row wrap section" style="gap:6px">'
      +'<label style="flex:1;min-width:140px">قيمة النقطة (ج)<input id="munaCfgPv" class="field" type="number" inputmode="decimal" value="'+c.pv+'"></label>'
      +'<label style="flex:1;min-width:140px">سقف الفرد في الشهر (ج)<input id="munaCfgCap" class="field" type="number" inputmode="decimal" value="'+c.cap+'"></label>'
      +'<label style="flex:1;min-width:140px">الحد الأدنى (نقطة)<input id="munaCfgMin" class="field" type="number" inputmode="numeric" value="'+c.minPts+'"></label>'
      +'<label style="flex:1;min-width:140px">غرامة الصلاة الفايتة (ج)<input id="munaCfgFP" class="field" type="number" inputmode="decimal" value="'+c.finePrayer+'"></label>'
      +'<label style="flex:1;min-width:140px">غرامة الورد (ج)<input id="munaCfgFW" class="field" type="number" inputmode="decimal" value="'+c.fineWird+'"></label>'
      +'<label style="flex:1;min-width:200px">الغرامة تتحسب إزاي<select id="munaCfgDir" class="field">'
      +'<option value="deduct"'+(c.dir==='deduct'?' selected':'')+'>تتخصم من مستحق الشخص</option>'
      +'<option value="record"'+(c.dir==='record'?' selected':'')+'>تتسجل على العيلة بس</option>'
      +'</select></label>'
      +'<button class="btn primary" onclick="munaSaveCfg()">حفظ الشروط</button></div>';

    if(!R.length){
      html+='<div class="muted tiny">لسه مفيش تسجيلات الشهر ده.</div></div>';
      return html;
    }
    html+='<div class="list">'+R.map(function(x){
      return '<div class="item" style="align-items:flex-start"><div class="item-main">'
        +'<b>'+esc2(x.name)+'</b>'
        +'<small>'+x.pts+' نقطة · '+x.earned+' ج'+(x.capped?' (وصل للسقف، كان هياخد '+x.gross+' ج)':'')+'</small>'
        +'<small>فايت '+x.missedPrayers+' صلاة و '+x.missedWird+' ورد · غرامات '+x.fines+' ج'+(x.belowMin?' · تحت الحد الأدنى':'')+'</small>'
        +(c.dir==='deduct'?'<small><b>الصافي: '+x.net+' ج</b></small>':'<small>الصافي قبل الغرامة: '+x.earned+' ج</small>')
        +'</div></div>';
    }).join('')+'</div>';
    html+='<div class="muted tiny section">مجموع المكافآت '+egp(totalEarned)+' ج · مجموع الغرامات '+egp(totalFines)+' ج · '
      +(c.dir==='deduct'?'الغرامات بتتخصم من مستحق كل واحد.':'الغرامات متسجلة على العيلة بس ومش بتتخصم من حد.')
      +' · السقف '+c.cap+' ج للفرد في الشهر.</div></div>';
    return html;
  }

  // paint the money card after the page paints, and make sure the page title exists before render reads it
  function meta(){ try{ window.meta=window.meta||{}; if(!window.meta.munafisun) window.meta.munafisun=['المتنافسون','نافس عيلتك في الطاعات']; }catch(e){} }
  window.__munaMoneyCardHtml=function(){ try{ return card(); }catch(e){ return ''; } };
  meta();
})();
;

/* ---- block @7410 ---- */
/* v1 - «المتنافسون»: recitation (تسميع) requests approved by a family supervisor.
   The app never judges a recitation. A person approves, and only then do the 5 points land. */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function myName(){ try{ return (db.profile&&db.profile.name)||'عضو'; }catch(e){ return 'عضو'; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function isSupervisor(){
    try{
      var s=sp(); if(!s) return false;
      var m=(s.members||[]).filter(function(x){ return String(x.email||'').toLowerCase()===me(); })[0];
      if(m && (m.role==='owner'||m.role==='admin')) return true;
      if(window.isOwner) return !!window.isOwner(s);
    }catch(e){}
    return false;
  }

  window.munaAskRecite=function(kind){
    var s=sp(); if(!s) return;
    s.worshipReq=s.worshipReq||[];
    var ref=(document.getElementById('munaRecRef')||{}).value||'';
    if(!String(ref).trim()){ try{ toast('اكتب اسم السورة أو رقم الحديث'); }catch(e){} return; }
    s.worshipReq.push({id:(window.uid?uid():('r'+Date.now())), email:me(), name:myName(), kind:kind, ref:String(ref).trim(), status:'pending', at:todayStr()});
    try{ persist(); }catch(e){}
    try{ toast('اتبعت للمشرف يراجعه ✅'); }catch(e){}
    try{ window.render(); }catch(e){}
  };
  window.munaAnswerRecite=function(id,ok){
    var s=sp(); if(!s||!s.worshipReq) return;
    if(!isSupervisor()){ try{ toast('الموافقة للمشرف بس'); }catch(e){} return; }
    var r=s.worshipReq.filter(function(x){ return x.id===id; })[0]; if(!r) return;
    r.status=ok?'approved':'rejected';
    if(ok){
      var em=r.email||'me';
      s.worship=s.worship||{};
      s.worship[em]=s.worship[em]||{d:{}};
      var t=todayStr();
      s.worship[em].d[t]=s.worship[em].d[t]||{p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0,h:0,r:0};
      s.worship[em].d[t].r=(Number(s.worship[em].d[t].r)||0)+1;
    }
    try{ persist(); }catch(e){}
    try{ toast(ok?'اتقبل التسميع، والنقاط نزلت ✅':'اترفض التسميع'); }catch(e){}
    try{ window.render(); }catch(e){}
  };

  function card(){
    var s=sp(); if(!s) return '';
    var req=(s.worshipReq||[]).filter(function(x){ return x.status==='pending'; });
    var sup=isSupervisor();
    var html='<div class="card section" id="munaReciteCard"><h3>🧠 تسميع (٥ نقاط)</h3>'
      +'<div class="muted tiny">التطبيق مش بيصحح التسميع بنفسه. انت بتكتب هتسمّع إيه، والمشرف في العيلة هو اللي يوافق، وبعد موافقته بتنزل النقاط.</div>'
      +'<div class="row section"><input id="munaRecRef" class="field" placeholder="اسم السورة أو رقم الحديث"></div>'
      +'<div class="row wrap" style="gap:6px"><button class="btn small" onclick="munaAskRecite(\'quran\')">📖 قرآنه</button><button class="btn small" onclick="munaAskRecite(\'hadith\')">📚 حديثه</button></div>';
    if(req.length){
      html+='<div class="section"><div class="muted tiny">طلبات مستنية ('+req.length+')</div><div class="list">'+req.map(function(r){
        return '<div class="item"><div class="item-main"><b>'+esc2(r.name)+'</b><small>'+(r.kind==='quran'?'قرآن':'حديث')+' · '+esc2(r.ref)+' · '+esc2(r.at)+'</small></div>'
          +(sup?'<button class="btn primary small" onclick="munaAnswerRecite(\''+r.id+'\',true)">✅ موافقة</button><button class="btn danger small" onclick="munaAnswerRecite(\''+r.id+'\',false)">❌ رفض</button>':'<span class="pill">مستني المشرف</span>')
          +'</div>';
      }).join('')+'</div></div>';
    } else {
      html+='<div class="muted tiny section">مفيش طلبات تسميع مستنية.</div>';
    }
    html+='<div class="muted tiny">الصوت مش بيتسجل جوه التطبيق في النسخة دي: تسجيل الصوت محتاج تخزين مدفوع، ومساحة العيلة مستند واحد مايستحملش صوت.</div></div>';
    return html;
  }

  window.__munaReciteCardHtml=function(){ try{ return card(); }catch(e){ return ''; } };
})();
;

/* ---- block @7481 ---- */
/* v1 - keep the المتنافسون page painted no matter who calls render */
(function(){
  function fix(){
    try{
      if(!window.__munaWant) return;
      var v=document.getElementById('view'); if(!v) return;
      var pt=document.getElementById('pageTitle'); if(pt && pt.textContent!=='المتنافسون') pt.textContent='المتنافسون';
      var ps=document.getElementById('pageSub'); if(ps) ps.textContent='نافس عيلتك في الطاعات';
      if(!document.getElementById('munaPtsCard') && window.__munaPaint) window.__munaPaint();
    }catch(e){ console.warn('muna fix',e); }
  }
  var _gp=window.goPage;
  if(typeof _gp==='function'){
    window.goPage=function(pg){ window.__munaWant=(pg==='munafisun'); try{ var r=_gp.apply(this,arguments); }catch(e){ console.warn(e); } setTimeout(function(){ if(window.__munaWant) fix(); else unmark(); },80); return r; };
  }
  function unmark(){
    try{
      var v=document.getElementById('view'); if(v) v.classList.remove('muna-page');
      document.body.classList.remove('muna-on');
    }catch(e){}
  }
  function tick(){
    try{
      if(!window.__munaWant){ unmark(); return; }
      var v=document.getElementById('view'); if(!v) return;
      v.classList.add('muna-page');
      var pt=document.getElementById('pageTitle'); if(pt && pt.textContent!=='المتنافسون') pt.textContent='المتنافسون';
      var ps=document.getElementById('pageSub'); if(ps) ps.textContent='نافس عيلتك في الطاعات';
      document.body.classList.add('muna-on');
      try{ var _s1=document.getElementById('munaStanding'); if(_s1 && v.firstElementChild!==_s1) v.insertBefore(_s1, v.firstElementChild); }catch(e){}
      if(!document.getElementById('munaPtsCard') && window.__munaPaint) window.__munaPaint();
    }catch(e){ console.warn('muna tick',e); }
  }
  setInterval(tick, 700);
  document.addEventListener('click', function(ev){
    try{
      var el=ev.target&&ev.target.closest?ev.target.closest('[data-page],[data-go],[data-bnav]'):null;
      if(!el) return;
      var target=el.getAttribute('data-page')||el.getAttribute('data-go')||el.getAttribute('data-bnav')||'';
      window.__munaWant=(target==='munafisun');
      setTimeout(tick, 120);
    }catch(e){}
  }, true);
  document.addEventListener('click', function(){ setTimeout(fix, 120); }, true);
})();
;

/* ---- block @7534 ---- */
/* v1 - private chat: long-press sheet (react / reply / forward / copy) and an emoji row in the composer */
(function(){
  var EMOJI=['👍','❤️','😂','🙏','😮','😢'];
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function thread(email){
    var s=null; try{ s=current(); }catch(e){ return null; }
    s.directMessages=s.directMessages||[];
    var em=String(email||'').toLowerCase();
    var th=s.directMessages.filter(function(t){ return String(t.withEmail||'').toLowerCase()===em; })[0];
    if(!th){ th={id:(window.uid?uid():('d'+Date.now())), withEmail:em, withName:(window.__mfaDMTarget||{}).name||'عضو', messages:[]}; s.directMessages.push(th); }
    th.messages=th.messages||[];
    return th;
  }
  function save(){ try{ persist(); }catch(e){} }

  function sheet(msgIndex){
    close();
    var th=thread((window.__mfaDMTarget||{}).email); if(!th) return;
    var m=th.messages[msgIndex]; if(!m) return;
    var d=document.createElement('div');
    d.id='dmSheet';
    d.style.cssText='position:fixed;inset:0;z-index:10060;background:#00000099;display:flex;align-items:flex-end;justify-content:center';
    d.innerHTML='<div style="width:min(420px,100%);background:var(--panel);border-radius:20px 20px 0 0;padding:14px">'
      +'<div class="row" style="gap:8px;justify-content:center;font-size:26px;margin-bottom:10px">'
      +EMOJI.map(function(e,i){ return '<button data-r="'+i+'" style="background:transparent;border:0;font-size:26px;cursor:pointer">'+e+'</button>'; }).join('')
      +'</div>'
      +'<button class="btn" style="width:100%;margin-bottom:6px" data-a="reply">↩️ رد على الرسالة</button>'
      +'<button class="btn" style="width:100%;margin-bottom:6px" data-a="copy">📋 نسخ</button>'
      +'<button class="btn" style="width:100%;margin-bottom:6px" data-a="fwd">↪️ تحويل لشات العيلة</button>'
      +'<button class="btn" style="width:100%" data-a="close">إلغاء</button>'
      +'</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function(ev){
      var t=ev.target;
      if(t===d){ close(); return; }
      var ri=t.getAttribute&&t.getAttribute('data-r');
      if(ri!==null && ri!==undefined){ setReaction(th,m,EMOJI[Number(ri)]); close(); return; }
      var a=t.getAttribute&&t.getAttribute('data-a');
      if(a==='reply'){ window.__mfaDMReply={who:m.who,text:m.text||''}; close(); render(); }
      else if(a==='copy'){ try{ navigator.clipboard.writeText(m.text||''); toast('اتنقلت ✅'); }catch(e){} close(); }
      else if(a==='fwd'){ forward(m); close(); }
      else if(a==='close'){ close(); }
    });
  }
  function close(){ var d=document.getElementById('dmSheet'); if(d) d.remove(); }
  function setReaction(th,m,emoji){
    m.reactions=m.reactions||{};
    var k=me()||'me';
    if(m.reactions[k]===emoji) delete m.reactions[k]; else m.reactions[k]=emoji;
    save(); render();
  }
  function forward(m){
    try{
      var s=current();
      s.familyChat=s.familyChat||[];
      s.familyChat.push({id:(window.uid?uid():('f'+Date.now())), who:(db.profile&&db.profile.name)||'أنت', whoEmail:(db.profile&&db.profile.email)||'',
        text:(m.text||''), time:new Date().toLocaleString('en-GB'), type:'text', forwarded:true, fwdFrom:(m.who||'')});
      save(); toast('اتحوّلت لشات العيلة ✅');
    }catch(e){}
  }

  // render with reactions, reply strip and long-press hooks
  var _render=window.__mfaDMRender;
  /* ===== مسح الرسائل زي الواتس: امسح عندي / امسح للطرفين / امسح الشات ===== */
  function __dmMap(){ db.dmHidden=db.dmHidden||{}; return db.dmHidden; }
  function __dmHidden(cid,mid){ try{ return (__dmMap()[cid]||[]).indexOf(String(mid))>=0; }catch(e){ return false; } }
  function __dmHide(cid,mid){ var m=__dmMap(); var a=m[cid]=m[cid]||[]; if(a.indexOf(String(mid))<0) a.push(String(mid)); }
  function __dmMs(x){
    try{ if(x&&x.clientMs) return +x.clientMs;
      var p=String(x&&x.time||'').split(', '); var d=(p[0]||'').split('/'); var t=(p[1]||'00:00:00').split(':');
      if(d.length===3) return new Date(+d[2], (+d[1]||1)-1, +d[0], +(t[0]||0), +(t[1]||0), +(t[2]||0)).getTime();
    }catch(e){}
    return 0;
  }
  function __dmAsk(idx){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email); if(!th) return;
    var msg=(th.messages||[])[idx]; if(!msg) return;
    var mine=String(msg.whoEmail||'').toLowerCase()===me();
    var when=__dmMs(msg);
    var fresh=!when || (Date.now()-when) < 60*3600*1000;
    var h='<p class="muted tiny">'+esc2(String(msg.text||('نوع الرسالة: '+(msg.type||'text'))).slice(0,70))+'</p><div class="row wrap" style="gap:8px">'
      +'<button class="btn" onclick="__dmDelete('+idx+',\'me\')">امسح عندي</button>'
      +((mine&&fresh)?'<button class="btn danger" onclick="__dmDelete('+idx+',\'all\')">امسح للطرفين</button>':'')
      +'</div>'
      +((mine&&!fresh)?'<p class="muted tiny">الرسالة قديمة عن 60 ساعة، فمينفعش تمسحها للطرفين — تقدر تمسحها عندك بس.</p>':'')
      +((!mine)?'<p class="muted tiny">الرسالة دي من الطرف التاني، فتقدر تمسحها عندك بس.</p>':'');
    simpleModal('مسح الرسالة', h, function(){});
  }
  window.__dmDelete=function(idx,mode){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email); if(!th) return;
    var msg=(th.messages||[])[idx]; if(!msg) return;
    var cid=window.__dmCid(t);
    if(mode==='me'){
      __dmHide(cid,msg.id); save(); try{ closeModal(); }catch(e){}
      window.__mfaDMRender(); try{ toast('اتمسحت عندك بس ✅'); }catch(e){}
      return;
    }
    if(typeof window.firebaseDeleteDirectMsg!=='function'){ try{ toast('محتاج نت عشان تمسحها للطرفين'); }catch(e){} return; }
    window.firebaseDeleteDirectMsg(String(msg.id)).then(function(r){
      if(r!=='sent'){ try{ toast('مش قادر أمسحها للطرفين — جرّب تاني'); }catch(e){} return; }
      msg.type='text'; msg.text='تم حذف هذه الرسالة'; msg.photoUrl=''; msg.audioUrl=''; msg.deleted=true;
      save(); try{ closeModal(); }catch(e){}
      window.__mfaDMRender(); try{ toast('اتمسحت للطرفين ✅'); }catch(e){}
    });
  };
  function sheet(idx){ __dmAsk(idx); }
  window.__mfaClearDirectAsk=function(){
    if(!window.__mfaDMTarget) return;
    simpleModal('مسح الشات كله','<p class="muted tiny">المحادثة هتختفي من عندك انت بس، والطرف التاني هيفضل شايفها زي ما هي.</p><div class="row wrap" style="gap:8px"><button class="btn danger" onclick="__mfaClearDirectDo()">امسح الشات عندي</button></div>',function(){});
  };
  window.__mfaClearDirectDo=function(){
    var t=window.__mfaDMTarget; if(!t) return;
    var th=thread(t.email); if(!th) return;
    var cid=window.__dmCid(t);
    (th.messages||[]).forEach(function(x){ if(x&&x.id) __dmHide(cid,x.id); });
    save(); try{ closeModal(); }catch(e){}
    window.__mfaDMRender(); try{ toast('اتمسح الشات عندك 🗑️'); }catch(e){}
  };

  window.__mfaDMRender=function(){
    var t=window.__mfaDMTarget; if(!t) return;
    var box=document.getElementById('dmFloatBox'); if(!box) return;
    var th=thread(t.email); if(!th) return;
    var msgs=th.messages.slice().filter(function(m){ return !__dmHidden(window.__dmCid(t), m&&m.id); }).sort(function(a,b){ return String(a.time||'').localeCompare(String(b.time||'')); });
    box.innerHTML=msgs.length?msgs.map(function(m,idx){
      var mine=String(m.whoEmail||'').toLowerCase()===me();
      var inner='';
      if(m.type==='photo'&&(m.photoUrl||m.photo)) inner='<img src="'+esc2(/^(https:\/\/|data:image\/|blob:)/i.test(String(m.photoUrl||m.photo||'').trim())?String(m.photoUrl||m.photo).trim():'')+'" style="max-width:100%;border-radius:10px;display:block" alt="">';
      else if(m.type==='voice'&&m.audioUrl) inner='<audio controls src="'+esc2(m.audioUrl)+'" style="max-width:190px"></audio>';
      else inner='<div>'+esc2(m.text||'')+'</div>';
      var re=m.reactions||{}; var keys=Object.keys(re);
      var react=keys.length?'<div style="margin-top:4px;font-size:14px">'+keys.map(function(k){ return re[k]; }).join(' ')+'</div>':'';
      var rep=m.replyTo?'<div style="border-right:3px solid #ffffff88;padding-right:6px;margin-bottom:4px;opacity:.85;font-size:11.5px">'+esc2(m.replyTo.who||'')+': '+esc2(String(m.replyTo.text||'').slice(0,60))+'</div>':'';
      return '<div class="dm-b'+(mine?' mine':'')+'" data-dmi="'+idx+'">'+rep+inner+react+'<small>'+esc2(m.time||'')+'</small></div>';
    }).join(''):'<div class="dm-empty">لسه مفيش رسائل بينكم — ابدأ بأول رسالة 🤫</div>';
    box.scrollTop=box.scrollHeight;
    // reply strip
    var comp=document.querySelector('#dmFloat .dm-compose');
    var old=document.getElementById('dmReplyStrip'); if(old) old.remove();
    if(comp && window.__mfaDMReply){
      var r=document.createElement('div'); r.id='dmReplyStrip';
      r.style.cssText='display:flex;gap:6px;align-items:center;background:var(--panel2);border-radius:10px;padding:6px 8px;margin-bottom:6px;font-size:12px';
      r.innerHTML='<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">↩️ '+esc2(window.__mfaDMReply.who||'')+': '+esc2(String(window.__mfaDMReply.text||'').slice(0,50))+'</span><button style="border:0;background:transparent;font-size:16px;cursor:pointer" id="dmReplyX">✕</button>';
      comp.parentNode.insertBefore(r, comp);
      r.querySelector('#dmReplyX').onclick=function(){ window.__mfaDMReply=null; window.__mfaDMRender(); };
    }
    // emoji row + long press
    if(comp && !document.getElementById('dmEmojiRow')){
      var row=document.createElement('div'); row.id='dmEmojiRow';
      row.style.cssText='display:flex;gap:4px;padding:4px 8px;overflow:auto';
      row.innerHTML=EMOJI.map(function(e){ return '<button data-e="'+e+'" style="border:0;background:transparent;font-size:20px;cursor:pointer">'+e+'</button>'; }).join('');
      comp.parentNode.insertBefore(row, comp);
      row.addEventListener('click', function(ev){
        var e=ev.target.getAttribute&&ev.target.getAttribute('data-e'); if(!e) return;
        var inp=document.getElementById('dmFloatInput'); if(!inp) return;
        inp.value=(inp.value||'')+e; inp.focus();
      });
    }
    Array.prototype.forEach.call(box.querySelectorAll('.dm-b'), function(el){
      var idx=Number(el.getAttribute('data-dmi'));
      var timer=null;
      var start=function(){ clearTimeout(timer); timer=setTimeout(function(){ sheet(idx); }, 450); };
      var stop=function(){ clearTimeout(timer); };
      el.addEventListener('touchstart', start, {passive:true});
      el.addEventListener('touchend', stop);
      el.addEventListener('touchmove', stop);
      el.addEventListener('mousedown', start);
      el.addEventListener('mouseup', stop);
      el.addEventListener('contextmenu', function(ev){ ev.preventDefault(); sheet(idx); });
    });
  };

  // attach replyTo when sending
  var _send=window.__mfaDMSend;
  if(typeof _send==='function'){
    window.__mfaDMSend=function(){
      var t=window.__mfaDMTarget;
      var inp=document.getElementById('dmFloatInput');
      var txt=(inp&&inp.value||'').trim();
      var r=window.__mfaDMReply;
      var res=_send.apply(this,arguments);
      if(t && txt && r){
        try{
          var th=thread(t.email);
          var last=th.messages[th.messages.length-1];
          if(last && !last.replyTo){ last.replyTo={who:r.who,text:r.text}; }
          window.__mfaDMReply=null;
          save(); window.__mfaDMRender();
        }catch(e){}
      }
      return res;
    };
  }
})();
;

/* ---- block @7733 ---- */
/* v1 - المتنافسون: الأربعون النووية (التفسير المتواصل اتشال؛ التفسير بقى من جوه المصحف عند الضغط على الآية) */
(function(){
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }


  window.munaNawawiOpen=function(n){
    var box=document.getElementById('munaNawawiBox'); if(!box) return;
    var DATA=window.__munaData;
    if(!DATA||!DATA.nawawi40){
      box.innerHTML='<div class="muted tiny">بيجيب الحديث…</div>';
      if(window.__munaLoadData) window.__munaLoadData(function(){ window.munaNawawiOpen(n); });
      else box.innerHTML='<div class="muted tiny">مش قادر أجيب الأحاديث دلوقتي. جرّب تاني.</div>';
      return;
    }
    var it=DATA.nawawi40.filter(function(h){ return Number(h.n)===Number(n); })[0];
    if(!it){ box.innerHTML='<div class="muted tiny">مفيش حديث بالرقم ده.</div>'; return; }
    box.innerHTML='<div class="muted tiny">الحديث '+esc2(it.n)+' اتفتح في شيت.</div>';
    var html='<div style="line-height:2.1;font-size:18px">'+esc2(it.a)+'</div>'
      +'<div class="src">المصدر: '+esc2(window.__munaArSrc?window.__munaArSrc(it.s):(it.s||''))+(it.r?(' · راويه: '+esc2(window.__munaArRaw?window.__munaArRaw(it.r):it.r)):'')+'</div>'
      +'<div id="nawSharah" style="margin-top:12px"></div>'
      +'<button class="btn" id="nawSharahBtn" style="width:100%;margin-top:10px">📖 اقرأ الشرح</button>';
    if(window.__mfaSheet) window.__mfaSheet('الحديث '+it.n+' — الأربعون النووية', html);
    var d=document.getElementById('mfaSheet');
    var b2=d&&d.querySelector('#nawSharahBtn');
    if(b2) b2.onclick=function(){
      var area=d.querySelector('#nawSharah');
      if(area){ area.innerHTML='<div style="color:#9fc4ba">بيجيب الشرح…</div>'; }
      try{ if(window.__munaNawawiSharh) window.__munaNawawiSharh(it.n, area); }catch(e){}
    };
  };
  window.__munaNawawiCardHtml=function(){
    var DATA=window.__munaData;
    if(!DATA||!DATA.nawawi40) return '<div class="card section" id="munaNawawiCard"><h3>📜 الأربعون النووية</h3><div class="muted tiny">بيجيب الأحاديث…</div></div>';
    var list=DATA.nawawi40;
    return '<div class="card section" id="munaNawawiCard"><h3>📜 الأربعون النووية</h3>'
      +'<div class="muted tiny">الأحاديث بأرقامها زي ما هي في المصدر، والنص العربي كما هو منشور. اضغط على رقم الحديث، وتحت الحديث هتلاقي زر «اقرأ الشرح» لشرح ابن دقيق العيد.</div>'
      +'<div class="row wrap" style="gap:4px;margin:8px 0">'+list.map(function(h){
          return '<button class="btn small" onclick="munaNawawiOpen('+h.n+')">'+h.n+'</button>';
        }).join('')+'</div>'
      +'<div id="munaNawawiBox"><div class="muted tiny">اختار رقم الحديث.</div></div></div>';
  };
})();
;

/* ---- block @7805 ---- */
/* v1 - المتنافسون: own visual identity, prayer times from location, day streak */
(function(){
  var PRAYERS=['الفجر','الظهر','العصر','المغرب','العشاء'];
  var KEYS=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
  var PATTERN="data:image/svg+xml;utf8,"+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">'+
    '<g fill="none" stroke="%23e6c877" stroke-width="1">'+
    '<path d="M32 2 L62 32 L32 62 L2 32 Z"/>'+
    '<circle cx="32" cy="32" r="12"/>'+
    '<path d="M32 14 L44 26 L44 38 L32 50 L20 38 L20 26 Z"/>'+
    '</g></svg>');

  var FAMILY_SVG='<svg viewBox="0 0 220 110" width="100%" height="86" aria-hidden="true">'
    +'<defs><radialGradient id="mg" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#e6c877" stop-opacity=".5"/><stop offset="70%" stop-color="#e6c877" stop-opacity=".12"/><stop offset="100%" stop-color="#e6c877" stop-opacity="0"/></radialGradient></defs>'
    +'<ellipse cx="110" cy="46" rx="104" ry="52" fill="url(#mg)"/>'
    +'<g fill="#06201c">'
    +'<circle cx="110" cy="34" r="13"/>'
    +'<path d="M96 48 q14 -8 28 0 l4 30 q-18 6 -36 0 z"/>'
    +'<circle cx="70" cy="42" r="11"/>'
    +'<path d="M58 54 q12 -7 24 0 l3 26 q-15 5 -30 0 z"/>'
    +'<circle cx="150" cy="42" r="11"/>'
    +'<path d="M138 54 q12 -7 24 0 l3 26 q-15 5 -30 0 z"/>'
    +'<circle cx="92" cy="62" r="8"/>'
    +'<path d="M84 70 q8 -5 16 0 l2 20 q-10 3 -20 0 z"/>'
    +'<circle cx="128" cy="62" r="8"/>'
    +'<path d="M120 70 q8 -5 16 0 l2 20 q-10 3 -20 0 z"/>'
    +'</g>'
    +'<path d="M18 96 q92 -18 184 0" stroke="#e6c877" stroke-opacity=".35" fill="none" stroke-width="1.5"/>'
    +'</svg>';

  function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function myRec(){
    var s=sp(); if(!s||!s.worship) return {};
    return (s.worship[me()]||{}).d||{};
  }
  function streak(){
    var d=myRec(), n=0, cur=new Date();
    for(var i=0;i<400;i++){
      var k=cur.getFullYear()+'-'+String(cur.getMonth()+1).padStart(2,'0')+'-'+String(cur.getDate()).padStart(2,'0');
      var rec=d[k];
      var any=rec && ((rec.p||[]).filter(Boolean).length>0 || rec.q || rec.f || rec.am || rec.ae);
      if(any){ n++; cur.setDate(cur.getDate()-1); } else break;
    }
    return n;
  }
  function streakPts(){ var s=streak(); return Math.min(10, Math.max(0, s-1)); }

  // prayer times
  var times=null;
  function coords(cb){
    try{
      var s=sp(); var loc=(s&&s.location)||(db.settings&&db.settings.location);
      if(loc&&loc.lat&&loc.lon) return cb(loc.lat,loc.lon,'موقعك المحفوظ');
    }catch(e){}
    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(function(p){ cb(p.coords.latitude,p.coords.longitude,'موقعك دلوقتي'); },
        function(){ cb(30.0444,31.2357,'القاهرة (المكان الافتراضي)'); },{timeout:8000,maximumAge:600000});
    } else cb(30.0444,31.2357,'القاهرة (المكان الافتراضي)');
  }
  function loadTimes(){
    coords(function(lat,lon,label){
      var d=new Date(), ds=String(d.getDate()).padStart(2,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+d.getFullYear();
      fetch('https://api.aladhan.com/v1/timings/'+ds+'?latitude='+lat+'&longitude='+lon+'&method=5')
        .then(function(r){ return r.json(); })
        .then(function(j){ times={t:(j.data&&j.data.timings)||{}, label:label, meta:((j.data&&j.data.meta)||{}).method||{}}; paintTimes(); })
        .catch(function(){ var b=document.getElementById('munaTimesBox'); if(b) b.innerHTML='<div class="muted tiny">مش قادر أجيب المواقيت دلوقتي. جرّب تاني والنت شغال.</div>'; });
    });
  }
  function mins(hhmm){ var p=String(hhmm||'').split(':'); return (Number(p[0])||0)*60+(Number(p[1])||0); }
  function nowMins(){ var d=new Date(); return d.getHours()*60+d.getMinutes(); }
  function paintTimes(){
    var box=document.getElementById('munaTimesBox'); if(!box||!times) return;
    var d=myRec()[todayStr()]||{p:[0,0,0,0,0]};
    var nm=nowMins(), nextIdx=-1;
    for(var i=0;i<KEYS.length;i++){ if(mins(times.t[KEYS[i]])>nm){ nextIdx=i; break; } }
    var html='<div class="list">';
    KEYS.forEach(function(k,i){
      var t=times.t[k]||'—';
      var done=(d.p||[])[i];
      var passed=mins(t)<nm;
      var nudge=passed&&!done;
      html+='<div class="item"><div class="item-main"><b>'+PRAYERS[i]+'</b>'
        +'<small>'+(nextIdx===i?'الجاية':'')+(nudge?' · عدّت وانت لسه مسجلتهاش':'')+'</small></div>'
        +'<span class="pill">'+esc2(t)+'</span>'
        +(nudge?'<button class="btn small" onclick="munaPray('+i+')">سجّلها</button>':'')
        +'</div>';
    });
    html+='</div><div class="muted tiny">المواقيت من api.aladhan.com — طريقة '+(times.meta.name||'الهيئة المصرية العامة للمساحة')+' · '+esc2(times.label)+'. الأذان نفسه مش بيتشغل تلقائي في النسخة دي.</div>';
    box.innerHTML=html;
  }
  window.munaReloadTimes=function(){ loadTimes(); };
  window.__munaPrayerWindow=function(i){
    try{
      if(!times || !times.t) return null;
      var start=mins(times.t[KEYS[i]]);
      var end=(i<KEYS.length-1)?mins(times.t[KEYS[i+1]]):(24*60);
      if(isNaN(start)) return true;
      var now=nowMins();
      if(i===KEYS.length-1 && now<start) return true; /* after midnight counts as the same night */
      return now>=start && now<end;
    }catch(e){ return true; }
  };

  window.__munaStreakPts=streakPts;
  window.__munaHeroHtml=function(){
    var s=streak(), pts=streakPts();
    return '<div class="muna-hero"><div class="pat" style="background-image:url(&quot;'+PATTERN+'&quot;)"></div>'
      +'<div class="body"><h2>المتنافسون</h2><p>عيلة واحدة، وهدف واحد: نكون أحسن الشهر ده.</p>'
      +'<div style="margin:8px 0 4px">'+FAMILY_SVG+'</div>'
      +'<div class="stat"><div><b>'+s+'</b><span>يوم متواصل</span></div><div><b>'+pts+'</b><span>نقاط السلسلة</span></div></div>'
      +'<p style="margin-top:8px">السلسلة: كل يوم تسجل فيه عبادة بيزيد يوم. النقاط +1 لكل يوم متواصل بعد الأول، بحد أقصى 10 في الشهر.</p>'
      +'</div></div>';
  };
  window.__munaTimesCardHtml=function(){
    return '<div class="card section" id="munaTimesCard"><h3>🕌 مواقيت الصلاة</h3>'
      +'<div id="munaTimesBox"><div class="muted tiny">بيجيب المواقيت…</div></div>'
      +'<button class="btn small section" onclick="munaReloadTimes()">🔄 تحديث المواقيت</button></div>';
  };
  window.__munaTimesAfterPaint=function(){ if(times) paintTimes(); else loadTimes(); };

  // mark the page for its own look
  var _sync=window.firebaseSyncFamilySpace;
  if(typeof _sync==='function'){
    window.firebaseSyncFamilySpace=function(){
      try{ var s=current(); if(!s || !s.members || !s.members.length || !s.id){ console.warn('muna: skip family sync on an unloaded space'); return; } }catch(e){}
      return _sync.apply(this,arguments);
    };
  }
  var _gp=window.goPage;
  if(typeof _gp==='function'){
    window.goPage=function(pg){
      try{
        var v=document.getElementById('view');
        if(v){ if(pg==='munafisun') v.classList.add('muna-page'); else v.classList.remove('muna-page'); }
      }catch(e){}
      var _r=_gp.apply(this,arguments);
      try{
        if(pg==='munafisun'){
          if(window.__munaPaint) window.__munaPaint();
          var v2=document.getElementById('view');
          if(v2 && window.__munaStandingHtml){
            var _st=document.getElementById('munaStanding');
            if(!_st){
              var _d=document.createElement('div'); _d.innerHTML=window.__munaStandingHtml();
              var _c=_d.firstElementChild;
              if(_c) v2.insertBefore(_c, v2.firstChild);
            } else if(v2.firstElementChild!==_st){
              try{ v2.insertBefore(_st, v2.firstElementChild); }catch(e){}
            }
          }
        }
      }catch(e){}
      return _r;
    };
  }
})();
;

/* ---- block @7966 ---- */
/* v1 - المتنافسون: family khatma, question of the day, seasonal challenges */
(function(){
  function sp(){ try{ return current(); }catch(e){ return null; } }
  function me(){ try{ return String((db.profile&&db.profile.email)||'').toLowerCase(); }catch(e){ return ''; } }
  function myName(){ try{ return (db.profile&&db.profile.name)||'أنت'; }catch(e){ return 'أنت'; } }
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function mk(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }
  function todayStr(){ var d=new Date(); return mk()+'-'+String(d.getDate()).padStart(2,'0'); }
  function save(){ try{ persist(); }catch(e){} }

  /* ---------- family khatma ---------- */
  function khatma(){
    var s=sp(); if(!s) return null;
    if(!s.members || !s.members.length || !s.id) return null; /* space not loaded yet: never invent data */
    if(!s.khatma || s.khatma.month!==mk()){
      var mem=(s.members&&s.members.length)?s.members:[{name:myName(),email:me()}];
      var n=mem.length||1, per=Math.ceil(604/n), parts=[];
      mem.forEach(function(m,i){
        var from=i*per+1, to=Math.min(604,(i+1)*per);
        parts.push({email:String(m.email||'').toLowerCase(), name:m.name||'عضو', from:from, to:to, done:false});
      });
      s.khatma={month:mk(), total:604, parts:parts};
    }
    return s.khatma;
  }
  window.munaKhatmaToggle=function(email){
    var k=khatma(); if(!k) return;
    save();
    var p=k.parts.filter(function(x){ return x.email===String(email||'').toLowerCase(); })[0];
    if(!p) return;
    if(p.email!==me()){ try{ toast('ده جزء حد تاني'); }catch(e){} return; }
    p.done=!p.done; save();
    try{ window.__munaPaint&&window.__munaPaint(); }catch(e){}
  };
  window.__munaKhatmaCardHtml=function(){
    var k=khatma(); if(!k) return '';
    var donePages=k.parts.reduce(function(a,p){ return a+(p.done?(p.to-p.from+1):0); },0);
    var pct=Math.round(donePages/k.total*100);
    return '<div class="card section" id="munaKhatmaCard"><h3>📗 ختمة العيلة</h3>'
      +'<div class="muted tiny">القرآن كله (604 صفحة) مقسوم على أعضاء العيلة بالتساوي. كل واحد بيعلّم لما يخلص جزئه، والختمة بتتقفل لما الكل يخلص.</div>'
      +'<div style="height:8px;background:#0a2420;border-radius:99px;overflow:hidden;margin:8px 0"><div style="height:100%;width:'+pct+'%;background:linear-gradient(90deg,#c8a24a,#e6c877)"></div></div>'
      +'<div class="muted tiny">'+donePages+' من '+k.total+' صفحة ('+pct+'%)</div>'
      +'<div class="list section">'+k.parts.map(function(p){
          var pages=p.to-p.from+1;
          return '<div class="item"><div class="item-main"><b>'+esc2(p.name)+(p.done?' ✅':'')+'</b><small>من صفحة '+p.from+' لـ '+p.to+' ('+pages+' صفحة)</small></div>'
            +(p.email===me()?('<button class="btn small" onclick="munaKhatmaToggle(\''+p.email+'\')">'+(p.done?'رجّع':'خلّصت جزئي')+'</button>'):'<span class="pill">'+(p.done?'خلص':'جاري')+'</span>')
            +'</div>';
        }).join('')+'</div>'
      +'<div class="muted tiny">التقسيم بيتجدد أول كل شهر. مفيش نقاط على الختمة في النسخة دي، عشان مايبقاش فيه حافز للسرعة على حساب التدبر.</div></div>';
  };

  /* ---------- question of the day ---------- */
  var QS=[{s:2,a:255},{s:18,a:10},{s:24,a:35},{s:39,a:53},{s:55,a:13},{s:67,a:2},{s:94,a:5}];
  function qkey(){ return 'mfa_q_'+(window.__mfaAcctKey?window.__mfaAcctKey():'guest')+'_'+todayStr(); }
  function qState(){ try{ return JSON.parse(localStorage.getItem(qkey())||'{}'); }catch(e){ return {}; } }
  function dayIdx(){ var d=new Date(); var start=new Date(d.getFullYear(),0,0); return Math.floor((d-start)/86400000); }
  function curQ(){ return QS[dayIdx()%QS.length]; }
  window.munaAnswer=function(choice){
    var st=qState(); if(st.answered) return;
    var q=curQ();
    st.answered=choice; st.correct=(Number(choice)===q.s);
    try{ localStorage.setItem(qkey(), JSON.stringify(st)); }catch(e){}
    if(st.correct){
      try{
        var s=sp(); s.worship=s.worship||{}; s.worship[me()]=s.worship[me()]||{d:{}};
        var t=todayStr(); s.worship[me()].d[t]=s.worship[me()].d[t]||{p:[0,0,0,0,0],n:0,f:0,am:0,ae:0,tz:0,q:0,h:0,r:0};
        s.worship[me()].d[t].quiz=1; save();
      }catch(e){}
    }
    try{ window.__munaPaint&&window.__munaPaint(); }catch(e){}
  };
  /* أسماء السور من نفس ملف المصحف المحمّل، مش أرقام */
  var SURA_NAMES=null, NAMES_LOADING=false;
  function ensureSuraNames(cb){
    if(SURA_NAMES){ if(cb)cb(); return; }
    if(NAMES_LOADING) return;
    NAMES_LOADING=true;
    fetch('quran.json',{cache:'force-cache'}).then(function(r){ return r.json(); }).then(function(j){
      var m={}; (j.surahs||[]).forEach(function(x){ m[x.n]=x.plain; }); SURA_NAMES=m; NAMES_LOADING=false; if(cb)cb();
    }).catch(function(){ NAMES_LOADING=false; });
  }
  function suraLabel(n){ return (SURA_NAMES&&SURA_NAMES[Number(n)]) ? ('سورة '+SURA_NAMES[Number(n)]) : ('سورة '+n); }
  window.__munaQuizCardHtml=function(){
    var q=curQ(), st=qState();
    ensureSuraNames(function(){ try{ window.__munaPaint&&window.__munaPaint(); }catch(e){} });
    var opts=[q.s,(q.s%114)+1,((q.s+37)%114)+1,((q.s+70)%114)+1].filter(function(v,i,a){ return a.indexOf(v)===i; });
    if(opts.length<4) opts.push(((q.s+11)%114)+1);
    return '<div class="card section" id="munaQuizCard"><h3>❓ سؤال اليوم</h3>'
      +'<div class="muted tiny">اقرأ الآية وتفسيرها من المصدر، وبعدين جاوب. الإجابة الصح = نقطة واحدة في اليوم.</div>'
      +'<div id="munaQuizBox"><div class="muted tiny">بيجيب الآية…</div></div>'
      +(st.answered?('<div class="muted tiny section">'+(st.correct?'✅ إجابة صح، والنقطة اتحسبت.':'❌ الإجابة كانت '+suraLabel(q.s)+'. بكرة سؤال جديد.'))+'</div>'
        :('<div class="row wrap section" style="gap:6px">'+opts.map(function(o){ return '<button class="btn small" onclick="munaAnswer('+o+')">'+suraLabel(o)+'</button>'; }).join('')+'</div>'))
      +'</div>';
  };
  window.__munaQuizAfterPaint=function(){
    var box=document.getElementById('munaQuizBox'); if(!box) return;
    var q=curQ();
    fetch('https://api.alquran.cloud/v1/ayah/'+q.s+':'+q.a+'/editions/quran-uthmani,ar.muyassar').then(function(r){ return r.json(); }).then(function(j){
      var t=(j.data&&j.data[0])||{}, f=(j.data&&j.data[1])||{};
      box.innerHTML='<div style="line-height:2;margin:6px 0">'+esc2(t.text||'')+'</div>'
        +'<div class="muted tiny" style="line-height:1.9">'+esc2(f.text||'')+'</div>'
        +'<div class="muted tiny">المصدر: alquran.cloud — النص والتفسير الميسر.</div>';
    }).catch(function(){ box.innerHTML='<div class="muted tiny">مش قادر أجيب الآية دلوقتي.</div>'; });
  };

  /* ---------- seasonal challenges ---------- */
  window.__munaSeasonCardHtml=function(){
    var d=new Date(), dow=d.getDay();
    var items=[];
    items.push({t:'صيام الاثنين والخميس', on:(dow===1||dow===4), note:(dow===1||dow===4)?'النهاردة يوم صيام':'بعد بكرة/الأسبوع الجاي'});
    return '<div class="card section" id="munaSeasonCard"><h3>🌙 تحديات الموسم</h3>'
      +'<div id="munaSeasonBox">'
      +items.map(function(x){ return '<div class="item"><div class="item-main"><b>'+esc2(x.t)+'</b><small>'+esc2(x.note)+'</small></div><span class="pill">'+(x.on?'النهاردة':'قادم')+'</span></div>'; }).join('')
      +'</div><div class="muted tiny">بيتحدد من تاريخ اليوم. رمضان وعشر ذي الحجة بيتحددوا من التقويم الهجري اللي بيجيبه api.aladhan.com، ولسه بيتظبطوا في التحديث الجاي.</div></div>';
  };
})();
;

/* ---- block @8084 ---- */
/* v1 - المتنافسون: reading section shell (books -> chapters -> lessons). No book content until a source is approved. */
(function(){
  var BOOKS=[]; /* filled only from an approved source; nothing written here */
  var KEY='mfa_book_pos';
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function pos(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null')||{b:0,c:0,l:0}; }catch(e){ return {b:0,c:0,l:0}; } }
  function setPos(p){ try{ localStorage.setItem(KEY, JSON.stringify(p)); }catch(e){} }
  window.munaBookOpen=function(bi,ci,li){
    var b=BOOKS[bi]; if(!b) return;
    var c=b.chapters[ci]||b.chapters[0];
    var l=c.lessons[li]||c.lessons[0];
    setPos({b:bi,c:ci,l:li});
    paint(bi,ci,li);
  };
  window.munaBookStep=function(d){
    var p=pos(), b=BOOKS[p.b]; if(!b) return;
    var c=b.chapters[p.c], l=p.l+d;
    if(l<0){ if(p.c>0){ p.c--; c=b.chapters[p.c]; l=c.lessons.length-1; } else l=0; }
    else if(l>=c.lessons.length){ if(p.c<b.chapters.length-1){ p.c++; l=0; } else l=c.lessons.length-1; }
    window.munaBookOpen(p.b,p.c,l);
  };
  function paint(bi,ci,li){
    var box=document.getElementById('munaBookBox'); if(!box) return;
    var b=BOOKS[bi], c=b.chapters[ci], l=c.lessons[li];
    box.innerHTML='<div class="muna-book"><h4>'+esc2(c.title)+' — '+esc2(l.title)+'</h4>'
      +'<p>'+esc2(l.text||'')+'</p>'
      +'<div class="muted tiny">المصدر: '+esc2(SRC)+' · صفحة '+esc2(l.page||'')+'</div></div>';
  }
  var SRC='الفقه الميسر في ضوء الكتاب والسنة — مجمع الملك فهد لطباعة المصحف الشريف، ١٤٢٤هـ';
  window.munaBooksLoad=function(){
    var box=document.getElementById('munaBooksCard');
    if(box) box.innerHTML='<h3>📚 قراءة كتب</h3><div class="muted tiny">بيحمّل الكتاب… (ميجا، مرة واحدة)</div>';
    fetch('./fihq.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      BOOKS=j; try{ if(window.__munaPaint) window.__munaPaint(); }catch(e){}
      try{ if(window.__fihqWant&&window.__fihqSheet) window.__fihqSheet(); }catch(e){}
    }).catch(function(){ if(box) box.innerHTML='<h3>📚 قراءة كتب</h3><div class="muted tiny">مش قادر أحمّل الكتاب دلوقتي. جرّب تاني والنت شغال.</div>'; });
  };
  /* v1 - الكتاب بيتقرا جوّه شيت كامل: كتب ← أبواب ← درس، ورجوع خطوة خطوة */
  var FS={bi:null,ci:null,li:null};
  function fsRender(){
    var d=document.getElementById('mfaSheet'); if(!d) return;
    var bd=d.querySelector('.bd'); if(!bd) return;
    var body='';
    if(FS.bi===null){
      body='<div class="muted tiny" style="margin-bottom:8px">اختار الكتاب</div>'
        +BOOKS.map(function(x,i){ return '<div class="sl" data-bi="'+i+'" style="display:flex;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer"><b style="flex:1">'+esc2(x.title)+'</b><span class="muted tiny">'+x.chapters.length+' باب</span></div>'; }).join('');
    } else if(FS.ci===null){
      var b=BOOKS[FS.bi];
      body='<button class="btn small" id="fsBack" style="margin-bottom:8px">‹ الكتب</button>'
        +'<div class="muted tiny" style="margin-bottom:6px">'+esc2(b.title)+'</div>'
        +b.chapters.map(function(c,i){ return '<div class="sl" data-ci="'+i+'" style="padding:10px 4px;border-bottom:1px solid #14453d;cursor:pointer">'+esc2(c.title)+' <span class="muted tiny">('+c.lessons.length+' درس)</span></div>'; }).join('');
    } else {
      var b2=BOOKS[FS.bi], c2=b2.chapters[FS.ci], l2=c2.lessons[FS.li]||c2.lessons[0];
      body='<button class="btn small" id="fsBack" style="margin-bottom:8px">‹ '+esc2(c2.title).slice(0,26)+'</button>'
        +'<div style="font-family:\'Noto Naskh Arabic\',Georgia,serif;font-size:19px;color:#f0d9a8;margin-bottom:6px">'+esc2(l2.title)+'</div>'
        +'<div style="line-height:2.05;font-size:17px">'+esc2(String(l2.text||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '))+'</div>'
        +'<div class="src">المصدر: '+esc2(SRC)+' · صفحة '+esc2(l2.page||'')+'</div>'
        +'<div class="row" style="gap:8px;margin-top:12px"><button class="btn" id="fsPrev" style="flex:1">◀ السابق</button><button class="btn" id="fsNext" style="flex:1">التالي ▶</button></div>';
    }
    bd.innerHTML=body;
    bd.scrollTop=0;
    [].forEach.call(bd.querySelectorAll('[data-bi]'),function(e){ e.onclick=function(){ FS.bi=Number(e.getAttribute('data-bi')); FS.ci=null; FS.li=null; fsRender(); }; });
    [].forEach.call(bd.querySelectorAll('[data-ci]'),function(e){ e.onclick=function(){ FS.ci=Number(e.getAttribute('data-ci')); FS.li=0; fsRender(); }; });
    var bk=bd.querySelector('#fsBack');
    if(bk) bk.onclick=function(){ if(FS.ci!==null&&FS.li!==null&&FS.bi!==null){ if(FS.li!==null){ FS.li=null; } if(FS.li===null&&FS.ci!==null){ FS.ci=null; } } fsRender(); };
    var pv=bd.querySelector('#fsPrev'), nx=bd.querySelector('#fsNext');
    if(pv) pv.onclick=function(){ window.munaBookStep(-1); fsOpenPos(); };
    if(nx) nx.onclick=function(){ window.munaBookStep(1); fsOpenPos(); };
  }
  function fsOpenPos(){ var p=pos(); FS.bi=p.b; FS.ci=p.c; FS.li=p.l; fsRender(); }
  window.__fihqSheet=function(){
    if(!BOOKS.length){
      window.__fihqWant=true;
      if(window.__mfaSheet) window.__mfaSheet('الفقه الميسر', '<div class="muted tiny" id="fihqWait">بيجيب الكتاب… (مرة واحدة، حوالي ميجا)</div>');
      window.munaBooksLoad();
      return;
    }
    window.__fihqWant=false;
    if(window.__mfaSheet) window.__mfaSheet('الفقه الميسر', '<div class="muted tiny">بيحمّل…</div>');
    FS.bi=null; FS.ci=null; FS.li=null; fsRender();
  };
  window.munaBookPick=function(bi){ window.munaBookOpen(bi,0,0); };
  window.__munaBooksCardHtml=function(){
    if(!BOOKS.length){
      return '<div class="card section" id="munaBooksCard"><h3>📚 قراءة كتب</h3>'
        +'<div class="muted tiny">كتاب الفقه الميسر في ضوء الكتاب والسنة، مقسوم كتب وأبواب ودروس، بيتقرا درس درس، ويفتح من المكان اللي وقفت عنده.</div>'
        +'<button class="btn primary section" onclick="__fihqSheet()">افتح الكتاب جوّه التطبيق</button>'
        +'<div class="muted tiny section">لو الكتاب مش ظاهر بعد التحميل، اضغط تحديث.</div></div>';
    }
    var p=pos(), b=BOOKS[p.b]||BOOKS[0];
    return '<div class="card section" id="munaBooksCard"><h3>📚 '+esc2(b.title)+'</h3>'
      +'<div class="row wrap" style="gap:4px;margin-bottom:6px">'+BOOKS.map(function(x,i){ return '<button class="btn small" onclick="munaBookPick('+i+')" style="'+(i===p.b?'background:#c8a24a;color:#0a2b26;font-weight:800':'')+'">'+esc2(x.title.slice(0,18))+'</button>'; }).join('')+'</div>'
      +'<div class="row wrap" style="gap:4px">'+b.chapters.map(function(c,i){ return '<button class="btn small" onclick="munaBookOpen('+p.b+','+i+',0)">'+esc2(c.title.slice(0,22))+'</button>'; }).join('')+'</div>'
      +'<div class="row section" style="gap:6px"><button class="btn small" onclick="munaBookStep(-1)">◀ السابق</button><button class="btn small" onclick="munaBookStep(1)">التالي ▶</button></div>'
      +'<div id="munaBookBox"></div></div>';
  };
  window.__munaBooksAfterPaint=function(){ if(BOOKS.length){ var p=pos(); paint(p.b,p.c,p.l); } };
})();
;

/* ---- block @8184 ---- */
/* v1 - الأربعون النووية: شرح ابن دقيق العيد، مقسوم على الأحاديث، تحت كل حديث في زر «اقرأ الشرح» */
(function(){
  var DATA=null, loading=false;
  function esc2(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function load(cb){
    if(DATA){ cb(); return; }
    if(loading) return;
    loading=true;
    fetch('./sharh40.json?cb='+Date.now()).then(function(r){ return r.json(); }).then(function(j){ DATA=j; loading=false; cb(); })
      .catch(function(){ loading=false; var b=document.getElementById('munaSharhBox'); if(b) b.innerHTML='<div class="muted tiny">مش قادر أجيب الشرح دلوقتي.</div>'; });
  }
  function render(n){
    var box=document.getElementById('munaSharhBox'); if(!box) return;
    var it=(DATA||[]).filter(function(x){ return Number(x.n)===Number(n); })[0];
    if(!it){ box.innerHTML='<div class="muted tiny">مفيش شرح للرقم ده في المصدر.</div>'; return; }
    var body=esc2(it.text).replace(/\n/g,'<br>');
    box.innerHTML='<div style="line-height:2;margin-top:8px">'+body+'</div>'
      +'<div class="muted tiny">المصدر: شرح الأربعين النووية — ابن دقيق العيد (ت ٧٠٢هـ)، طبعة مؤسسة الريان ٢٠٠٣م، صفحة '+it.pages[0]+'–'+it.pages[1]+'. النص زي ما هو منشور، ومفيش حرف مكتوب هنا.</div>';
  }
  window.__munaNawawiSharh=function(n,area){
    if(!area) area=document.getElementById('munaSharhBox');
    if(!area) return;
    area.innerHTML='<div class="muted tiny">بيجيب الشرح…</div>';
    load(function(){
      var it=(DATA||[]).filter(function(x){ return Number(x.n)===Number(n); })[0];
      if(!it){ area.innerHTML='<div class="muted tiny">مفيش شرح للرقم ده في المصدر.</div>'; return; }
      area.innerHTML='<div style="line-height:2">'+esc2(it.text).replace(/\n/g,'<br>')+'</div>'
        +'<div class="muted tiny">المصدر: شرح الأربعين النووية — ابن دقيق العيد (ت ٧٠٢هـ)، طبعة مؤسسة الريان ٢٠٠٣م</div>';
    });
  };
  window.munaSharhToggle=function(n){
    var box=document.getElementById('munaSharhBox'); if(!box) return;
    if(box.getAttribute('data-open')===String(n)){ box.innerHTML=''; box.removeAttribute('data-open'); return; }
    box.setAttribute('data-open',String(n));
    box.innerHTML='<div class="muted tiny">بيجيب الشرح…</div>';
    load(function(){ render(n); });
  };
  // append the شرح area under the Nawawi hadith when it opens
  var _open=null; /* v2: الشرح بقى جوّه الشيت، مش تحت الكارت */
  if(_open){
    window.munaNawawiOpen=function(n){
      var r=_open.apply(this,arguments);
      try{
        var box=document.getElementById('munaNawawiBox');
        if(box && !document.getElementById('munaSharhArea')){
          var d=document.createElement('div'); d.id='munaSharhArea';
          d.innerHTML='<button class="btn small section" onclick="munaSharhToggle('+n+')">📖 اقرأ الشرح</button><div id="munaSharhBox"></div>';
          box.appendChild(d);
        } else if(box){
          var b2=box.querySelector('#munaSharhArea button');
          if(b2) b2.setAttribute('onclick','munaSharhToggle('+n+')');
          var sb=document.getElementById('munaSharhBox'); if(sb){ sb.innerHTML=''; sb.removeAttribute('data-open'); }
        }
      }catch(e){}
      return r;
    };
  }
})();
;

/* ---- block @8244 ---- */
/* v1 - recovery: show a per-user backup from users/{uid}.data and let him restore it by hand.
   It only appears when the current family space is empty and the backup is not, and it never writes on its own. */

  // ---- today's readings from the Coptic lectionary (api.katameros.app, free, MIT) ----
  function autoReadingPairs(){try{var o=JSON.parse(S.get('autoReading','{}'));return o.date===today()&&o.pairs?o.pairs:[]}catch(e){return []}}
  // v179: the Bible names in TODAY's readings (the verses loaded above), most often named first, so the hearing expects the names he is most likely to say today.
  // Only names from the app's Bible name list are used; words that are also ordinary Arabic (the Sabbath, the Book, a well) are left out so the hearing is not pushed toward them.
  var RT={k:'',v:[]},RT_SKIP={'الاجتماع':1,'السبت':1,'الهاوية':1,'الكتاب':1,'الكتب':1,'القلعة':1,'المعونة':1,'العربة':1,'الياء':1,'التوأم':1,'النذير':1,'الثريا':1,'السعاة':1,'التميم':1,'اليهود':1},RT_SHORT={'حنة':1,'يسى':1,'غزة':1,'عدن':1,'جوج':1,'حجي':1,'آسا':1};
  // a name is used only when its Arabic letters sound like its English spelling (سمعان / Simon). The name list was built by machine and holds some ordinary words paired with a name they only stood next to (رتبة / Melchizedek); those fail this check.
  function rtKey(a){return String(a).replace(/^\u0627\u0644/,'').replace(/\u0628/g,'b').replace(/[\u062A\u0637\u062B]/g,'t').replace(/[\u062C\u063A]/g,'g').replace(/[\u062F\u0636\u0630]/g,'d').replace(/[\u0632\u0633\u0635\u0634\u0638]/g,'s').replace(/\u0631/g,'r').replace(/\u0644/g,'l').replace(/\u0645/g,'m').replace(/\u0646/g,'n').replace(/[\u0643\u0642\u062E]/g,'k').replace(/\u0641/g,'f').replace(/[^a-z]/g,'')}
  function rtLev(x,y){var n=x.length,m=y.length,p=[],i,j;for(j=0;j<=m;j++)p[j]=j;for(i=1;i<=n;i++){var q=[i];for(j=1;j<=m;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(x.charAt(i-1)===y.charAt(j-1)?0:1));p=q}return p[m]}
  function rtLike(a,e){var x=rtKey(a),E=String(e).toLowerCase().replace(/^the\s+/,'').replace(/ph/g,'f').replace(/sh/g,'s').replace(/ch/g,'k').replace(/th/g,'t').replace(/[cqx]/g,'k').replace(/z/g,'s');if(!x)return false;
    return ['b','f'].some(function(P){var y=E.replace(/p/g,P).replace(/[^bdfgklmnrst]/g,''),M=Math.max(x.length,y.length);if(!y)return false;var d=rtLev(x,y);return 1-d/M>=0.6||(d<=1&&M>=2&&M<=3)})}
  function readingTerms(){
    try{var P=autoReadingPairs(),key=today()+'|'+P.length;if(RT.k===key)return RT.v;var N=window.BIBLE_NAMES||{},cnt={};
      P.forEach(function(p){String(p[0]||'').replace(/\u0671/g,'\u0627').replace(/[\u064B-\u0652\u0640\u0670]/g,'').split(/[^\u0621-\u064A]+/).forEach(function(w){
        var k=N[w]?w:(w.length>4&&/^[وفبلك]/.test(w)&&N[w.slice(1)]?w.slice(1):'');if(!k||RT_SKIP[k]||(k.length<4&&!RT_SHORT[k])||!rtLike(k,N[k]))return;cnt[k]=(cnt[k]||0)+1})});
      var v=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]||(a<b?-1:1)}).slice(0,16);RT={k:key,v:v};
      if(v.length)dbg('READINGS names today for the hearing: '+v.join(' '));return v}catch(e){return []}
  }
  // v196: Mina 2026-12-24 "know more words": besides the names, the uncommon WORDS of today's readings go to the hearing (the sermon is usually on the day's Gospel:
  // on 20 Dec humility, اتضاع, from Luke 1:48 was heard as اطلاع). Only words the Bible itself uses in very few verses, 5+ letters, never a name already sent.
  var RW={k:'',v:[]};
  function readingWords(){
    try{var P=autoReadingPairs(),key=today()+'|'+P.length;if(RW.k===key)return RW.v;var L=getLib(),N=window.BIBLE_NAMES||{},cnt={},raw={};
      P.forEach(function(p){String(p[0]||'').replace(/\u0671/g,'\u0627').replace(/[\u064B-\u0652\u0640\u0670]/g,'').split(/[^\u0621-\u064A]+/).forEach(function(w){
        if(w.length<5||N[w]||(/^[وفبلك]/.test(w)&&N[w.slice(1)]))return;var k=normAr(w);if(!k||k.indexOf(' ')>=0)return;var d=L.df[k]||0;if(d<1||d>12)return;if(/^[وفبلك]/.test(k)&&(L.df[k.slice(1)]||0)>12)return; /* an ordinary word with a joined letter in front (واسمه) is not an uncommon word */cnt[k]=(cnt[k]||0)+1;if(!raw[k])raw[k]=w})});
      var v=Object.keys(cnt).sort(function(a,b){return (L.df[a]-L.df[b])||(cnt[b]-cnt[a])||(a<b?-1:1)}).slice(0,30).map(function(k){return raw[k]});RW={k:key,v:v};
      if(v.length)dbg('READINGS uncommon words today for the hearing: '+v.join(' '));return v}catch(e){return []}
  }
  function verseMap(day){
    var m={};(day.sections||[]).forEach(function(sec){(sec.subSections||[]).forEach(function(ss){(ss.readings||[]).forEach(function(r){(r.passages||[]).forEach(function(p){(p.verses||[]).forEach(function(v){m[sec.id+'/'+ss.id+'/'+r.id+'/'+p.bookId+'/'+p.chapter+'/'+v.number]=(v.text||'').trim()})})})})});
    return m;
  }
  function loadReadings(){
    if(S.get('autoRead','1')!=='1'){readStatus='';return}
    if(autoReadingPairs().length){readStatus='Loaded for today ('+autoReadingPairs().length+' verses).';return}
    var d=new Date(),ds=('0'+d.getDate()).slice(-2)+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+d.getFullYear();
    readStatus='Loading…';
    Promise.all([2,3].map(function(l){return fetch('https://api.katameros.app/readings/gregorian/'+ds+'?languageId='+l).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})}))
      .then(function(res){
        var en=verseMap(res[0]),ar=verseMap(res[1]),pairsOut=[];
        Object.keys(ar).forEach(function(k){if(en[k]&&ar[k])pairsOut.push([ar[k],en[k]])});
        S.set('autoReading',JSON.stringify({date:today(),title:res[0].title||'',pairs:pairsOut}));LIB=null;setTimeout(function(){try{getLib()}catch(e){}},0);
        readStatus=pairsOut.length?'Loaded for today ('+pairsOut.length+' verses). '+(res[0].title||''):'Nothing came back for today.';readyRefresh();
        if($('readStatus'))$('readStatus').textContent=readStatus;
      }).catch(function(e){readStatus='Could not load today\'s readings ('+e.message+'). Paste them under Today\'s reading if you need them.';if($('readStatus'))$('readStatus').textContent=readStatus});
  }
  function allTerms(){
    var list=pairs('terms');
    if(S.get('builtin','1')==='1'){
      var seen={};list.forEach(function(p){seen[p.a]=1});
      (window.COPTIC_TERMS||[]).forEach(function(t){if(!t[2]&&!seen[t[0]]){seen[t[0]]=1;list.push({a:t[0],b:t[1]})}});
    }
    return list.sort(function(x,y){return y.a.length-x.a.length});
  }
  function applyTerms(ar){
    var list=allTerms();
    list.forEach(function(p){
      if(AR.test(p.a)){
        // whole word only, allowing one attached prefix letter (و ب ل ف ك)
        var re=new RegExp('(^|[^\u0600-\u06FF])([وبلفك]?)'+arPat(p.a)+'(?![\u0600-\u06FF])','g');
        ar=ar.replace(re,function(m,pre,letter){return pre+(letter==='و'?'و ':'')+' '+p.b+' '});
      }
    });
    return {ar:ar,fixEn:function(text){
      text=text.replace(/\s+/g,' ').trim();
      list.forEach(function(p){if(!AR.test(p.a))text=text.replace(new RegExp('\\b'+escRe(p.a)+'\\b','gi'),p.b)});
      return text;
    }};
  }
  $('builtinList').textContent=(window.COPTIC_TERMS||[]).map(function(p){return p[0]+' = '+p[1]}).join('\n');


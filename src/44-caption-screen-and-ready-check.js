  // ---- captions ----
  var lines=[],enEl=$('en'),arEl=$('ar');
  function esc(s){return s.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
  // ---- language filter: nothing crude reaches a screen. Whole words only, so Bible words such as Shittim wood, the cock crowed, hell, or a donkey are never touched ----
  var HIDE={key:null,en:null,ar:null};
  var HIDE_EN=['(?:mother|dip)?fuck\\w*','(?:bull|horse|dip|holy)?shit(?:s|ty|ting|head|heads|hole|holes|storm)?','bitch(?:es|y|ing)?','bastards?','cunts?','(?:ass|arse)-?holes?','(?:dumb|smart)-?ass(?:es)?','whores?','sluts?','piss(?:ed|es|ing)?(?:\\s+off)?','crap(?:py|s)?','douch(?:e|es|ebags?)','god ?-?damn(?:ed|\\s+it)?','damn (?:it|you)','wank(?:er|ers|ing)?','twats?','dick-?heads?','nigg(?:er|ers|a|as|az)','fag(?:got|gots|s)?','retard(?:s|ed)?','wtf','stfu','omfg'];
  var HIDE_AR=['كس ?[اأإ]مك','كسمك','شرموط(?:ة|ه)?','شراميط','متناك(?:ة|ه)?','منيوك','منيك','ولاد ال?قحبة','ولاد ال?قحبه','قحبة','قحبه','قحاب','طيز'];
  function hideBuild(){
    var raw=String(S.get('hideWords','')),k=raw;if(HIDE.key===k)return;HIDE.key=k;
    var en=HIDE_EN.slice(),ar=HIDE_AR.slice();
    raw.split(/[,\n;،]+/).forEach(function(w){w=w.trim();if(!w||w.length>40)return;var e=w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');if(/[\u0600-\u06FF]/.test(w))ar.push(e);else en.push(e)});
    HIDE.en=new RegExp('\\b(?:'+en.join('|')+')\\b','gi');
    HIDE.ar=new RegExp('(^|[^\\u0600-\\u06FF])(?:[وفلب])?(?:'+ar.join('|')+')(?![\\u0600-\\u06FF])','g');
  }
  function cleanEn(t){if(!t)return t;try{hideBuild();var r=String(t).replace(HIDE.en,'…');if(HIDE.ar.test(r)){HIDE.ar.lastIndex=0;r=r.replace(HIDE.ar,'$1…')}HIDE.ar.lastIndex=0;return r.replace(/…(?:\s*…)+/g,'…').replace(/\\("|')/g,'$1').replace(/,?\s*\b(?:uh+|um+|uhm+)\b,?/gi,function(m,off){return off===0?'':(/,/.test(m)?',':'')}).replace(/^[\s,]+/,'').replace(/^[a-z]/,function(c){return c.toUpperCase()})}catch(e){return t}}
  function cleanAr(t){if(!t)return t;try{hideBuild();HIDE.ar.lastIndex=0;var r=String(t).replace(HIDE.ar,'$1…');HIDE.ar.lastIndex=0;return r.replace(HIDE.en,'…')}catch(e){return t}}
  var MAXL=4,shownIds=[],BIGHOLD='',BIGLIVE='';
  var DOTS='<span class="dots" aria-label="listening"><i></i><i></i><i></i></span>';
  function lineHtml(l){return l.en?esc(cleanEn(l.en))+(l.ref?' <span class="ref">'+esc(l.ref)+'</span>':''):l.draft?'<span class="draft">'+esc(cleanEn(l.draft))+'</span>':DOTS}
  function lineClass(l,idx,n){return (l.en||l.draft?'':'pending ')+(l.fixed?'fixed ':'')+(idx<n-2?'old':'')}
  function micMsg(e){var n=e&&e.name;
    if(n==='NotFoundError'||n==='OverconstrainedError'||n==='DevicesNotFoundError')return 'No microphone found on this device. Plug one in, or set this device to Screen only.';
    if(n==='NotReadableError'||n==='TrackStartError'||n==='AbortError')return 'The microphone is busy or unavailable. Close other apps or tabs using it, then try again.';
    return 'Microphone blocked. Click the icon at the left of the address bar and set Microphone to Allow (on iPhone: Settings > Safari > Microphone), then reload.'}
  function rolePick(){if(!MULTI)return '';var m=S.get('role','')==='main';return '<div class="rolepick" role="group" aria-label="What this device does"><button type="button" id="pickMain"'+(m?' class="on" aria-pressed="true"':' aria-pressed="false"')+'><b>Main</b><span>listens</span></button><button type="button" id="pickScreen"'+(m?' aria-pressed="false"':' class="on" aria-pressed="true"')+'><b>Screen only</b><span>shows captions</span></button></div>'}
  function tstTitle(){ // v167 (test pages only): the church name with a small Live Translation line, in place of the big title
    var t=String(S.get('title','')||'').trim();if(!t||/^live translation$/i.test(t))t=(typeof CHURCH!=='undefined'?CHURCH:'');
    return (t?'<h1 class="tstName" dir="ltr">'+esc(t)+'</h1>':'')+'<div class="tstSub" dir="ltr">Live Translation \u00b7 <span lang="ar" dir="rtl">ترجمة فورية</span></div>';
  }
  function readyHtml(){ // the screen before Start: one title, plain checks, nothing else
    function row(ok,t){return '<div class="chk'+(ok?'':' no')+'"><span></span>'+esc(t)+'</div>'}
    var key=NO_BACKUP?sxHaveKey():!!S.get('groqKey',''),rd=0,on=navigator.onLine!==false;try{rd=autoReadingPairs().length}catch(e){}
    var rows=READYCHK.rows.length?READYCHK.rows.map(function(x){return row(x[0],x[1])}).join(''):row(on,on?'Internet connected':'No internet connection')+row(key,key?(NO_BACKUP?(CLAUDE_PROXY?'Hearing and translating ready (church server)':'Hearing key saved on this device'):'Translation key saved on this device'):(NO_BACKUP?'No Soniox key on this device':'Password needed: it is asked when you press Start'));
    rows+=(S.get('autoRead','1')==='1'?row(rd>0,rd?"Today's readings loaded":"Today's readings not loaded yet"):'');
    readyDots([[on,on?'Internet connected':'No internet connection'],[key,key?(NO_BACKUP?(CLAUDE_PROXY?'Hearing and translating ready (church server)':'Hearing key saved on this device'):'Translation key saved on this device'):(NO_BACKUP?'No Soniox key on this device':'Password needed: it is asked when you press Start')],[rd>0,rd?"Today's readings loaded":"Today's readings not loaded yet"],[MICDOT.ok,MICDOT.busy?'Testing the microphone: say a few words…':MICDOT.msg]].concat(typeof repDotText==='function'&&repDotText()?[[false,repDotText()]]:[]));
    var note=READYCHK.busy?'Checking: say a few words near the microphone…':READYCHK.at?'Checked at '+new Date(READYCHK.at).toTimeString().slice(0,5)+'.':'Press Check before the service to test the microphone, the hearing and the translator.';
    if(!roleChosen())return '<div class="empty ready"><h1>Live Translation</h1><div class="sharecode big">What is this device for?</div><div class="pick"><button type="button" id="pickMain"><b>Main device</b><span>Listens and makes the captions. Only one.</span></button><button type="button" id="pickScreen"><b>Screen only</b><span>Does not listen. Shows the captions.</span></button></div></div>';
    if(isScreen())return '<div class="empty ready">'+rolePick()+'<h1>Live Translation</h1><div class="sharecode">This device shows what the main device sends. It does not listen.</div><div class="follow"><input id="watchCodeBox" aria-label="Code of the main device" placeholder="CODE" maxlength="6" autocomplete="off" autocapitalize="characters" value="'+esc((VIEW&&VIEW.typed)||S.get('watchCode',''))+'"><button type="button" id="watchBtn">Follow the main device</button></div><div><button type="button" id="makeMain" class="linkbtn">Use this device as the main device instead</button></div></div>';
    return '<div class="empty ready">'+rolePick()+(document.body.classList.contains('tst')?tstTitle():'<h1>Live Translation</h1>')+(MULTI&&S.get('share','1')==='1'&&typeof Peer!=='undefined'?(SHARE.err?'<div class="sharecode warnc">'+esc(SHARE.err)+'</div>':(SHARE.show?'<div class="sharecode big">To show captions on another screen, open this same link there, tap Follow and type the code <b>'+esc(roomCode())+'</b>'+(SHARE.conns.length?' \u00b7 '+SHARE.conns.length+' following now':'')+' <button type="button" id="hideCode" class="linkbtn">Hide</button></div>':'<div class="sharecode"><button type="button" id="showCode" class="linkbtn">Show code for other screens</button>'+(SHARE.conns.length?' \u00b7 '+SHARE.conns.length+' following now':'')+'</div>')):'')+(MULTI?'<div class="follow"><span class="sharecode">Only a screen? Type the code shown on the main device:</span><input id="watchCodeBox" aria-label="Code of the main device" placeholder="CODE" maxlength="6" autocomplete="off" autocapitalize="characters" value="'+esc((VIEW&&VIEW.typed)||'')+'"><button type="button" id="watchBtn">Follow</button></div>':'')+'</div>';
  }
  // ---- three dots next to Start: green when ready, tap one to see what it means ----
  var DOTTIP=-1,MICDOT={ok:null,msg:'Microphone not tested yet. Tap this dot to test it.',busy:false};
  // the fourth dot is the microphone: grey until tested; a tap listens for about 3 seconds and says what it heard
  // v162: the button only asks the device to open the microphone and closes it again. Silence is never a failure, and the button is redrawn here, not through render() (render does nothing once captions are on the screen)
  // v174: Mina 2026-12-09: on an iPhone the microphone sometimes took 7 to 14 s to open after Start, and every word said in that time was lost.
  // The microphone button now opens the microphone with the same settings Start uses and KEEPS it open, so Start can begin listening at once.
  // It is let go after 20 minutes without Start, when the page is hidden (it comes back by itself when the page is shown again), and when the page is closed.
  var PREMIC={st:null,mode:'',at:0,t:0,was:false,ctx:null};
  function micWant(mode){var direct=mode!=='room';return {audio:{echoCancellation:!direct,noiseSuppression:!direct,autoGainControl:!direct,channelCount:1}}}
  function premicLive(st){try{return !!st&&st.getTracks().some(function(t){return t.readyState==='live'})}catch(e){return false}}
  function premicDrop(why){clearTimeout(PREMIC.t);var st=PREMIC.st,pc=PREMIC.ctx;PREMIC.st=null;PREMIC.ctx=null;if(pc)try{pc.close()}catch(e){}if(!st)return;try{st.getTracks().forEach(function(t){t.stop()})}catch(e){}if(why)try{dbg('MIC kept open on the start screen is let go: '+why)}catch(e){}}
  function premicTake(mode){var st=PREMIC.st;if(!st)return null;if(PREMIC.mode!==mode||!premicLive(st)){premicDrop('it can no longer be used');return null}clearTimeout(PREMIC.t);PREMIC.st=null;PREMIC.was=false;return st}
  // v177: the sound system is also made ready at the microphone tap (it took about 1 s at Start on his iPhone, 2026-12-09). Same order Start always used:
  // a first sound system is opened inside the tap so the iPhone allows sound, then the real one is made after the microphone opens so the rates match.
  function premicTakeCtx(){var c=PREMIC.ctx;PREMIC.ctx=null;return c&&c.state!=='closed'?c:null}
  async function micOpenQuick(){var mode=S.get('micMode','room'),st=null;
    if(mode==='tab')return [true,'Ready to listen to a tab']; // v184: listening to another tab needs no microphone (a computer with none, like the mini, stopped here)
    if(premicLive(PREMIC.st)&&PREMIC.mode===mode)return [true,'Microphone is open'];premicDrop('');
    var pre=null;if(mode!=='tab'&&!running)try{pre=new (window.AudioContext||window.webkitAudioContext)();if(pre.state==='suspended')pre.resume()}catch(e){pre=null}
    try{st=await navigator.mediaDevices.getUserMedia(micWant(mode==='tab'?'room':mode))}catch(e){try{pre&&pre.close()}catch(x){}return [false,micMsg(e)+' Then check again.']}
    try{pre&&pre.close()}catch(e){}
    if(mode==='tab'||running||document.hidden){try{st.getTracks().forEach(function(t){t.stop()})}catch(e){}return [true,'Microphone is open']}
    try{var pc=new (window.AudioContext||window.webkitAudioContext)();if(pc.state==='suspended')pc.resume().catch(function(){});PREMIC.ctx=pc}catch(e){PREMIC.ctx=null}
    PREMIC.st=st;PREMIC.mode=mode;PREMIC.at=Date.now();PREMIC.was=true;try{sxPrefetch()}catch(e){}PREMIC.t=setTimeout(function(){PREMIC.was=false;premicDrop('Start was not pressed for 20 minutes')},20*60000);
    return [true,'Microphone is open']}
  document.addEventListener('visibilitychange',function(){try{
    if(document.hidden){if(PREMIC.st){var w=PREMIC.was;premicDrop('the page was hidden');PREMIC.was=w}return}
    if(PREMIC.was&&!PREMIC.st&&!running&&MICDOT.ok===true)micOpenQuick().then(function(r){if(r[0])dbg('MIC opened again on the start screen after the page came back')},function(){})}catch(e){}});
  window.addEventListener('pagehide',function(){try{PREMIC.was=false;premicDrop('')}catch(e){}});
  function micDotTest(){if(MICDOT.busy||running)return;MICDOT.busy=true;DOTTIP=3;micBtnSet();readyRefresh();
    micOpenQuick().then(function(r){MICDOT={ok:!!r[0],msg:r[1],busy:false}},function(){MICDOT={ok:false,msg:'The microphone could not be opened on this device',busy:false}}).then(function(){dbg('MIC DOT '+(MICDOT.ok?'ok ':'FAIL ')+MICDOT.msg);DOTTIP=3;micBtnSet();readyRefresh()})}
  function micBtnSet(){var b=document.getElementById('micBtn');if(!b)return;try{document.body.classList.toggle('micok',MICDOT.ok===true)}catch(e){} // v167: on the test pages Start takes the microphone button's place once it is open
    var show=!running&&!(typeof isScreen==='function'&&isScreen())&&(typeof roleChosen!=='function'||roleChosen());b.hidden=!show;if(!show)return;
    var en,ar,cls;
    if(MICDOT.busy){en='Opening microphone…';ar='جارٍ فتح الميكروفون…';cls='busy'}
    else if(MICDOT.ok===true){en='Microphone is open';ar='الميكروفون مفتوح';cls='ok'}
    else if(MICDOT.ok===false){en='Microphone problem. Tap here to try again';ar='مشكلة في الميكروفون. اضغط هنا للمحاولة مرة أخرى';cls='no'}
    else{var tst=document.body.classList.contains('tst');en=tst?'Open microphone':'Please tap here to open microphone';ar=tst?'افتح الميكروفون':'من فضلك اضغط هنا لفتح الميكروفون';cls='pulse'}
    b.className=cls;b.setAttribute('aria-label',en);document.getElementById('micEn').textContent=en;document.getElementById('micAr').textContent=ar;document.getElementById('micMsg').textContent=(!MICDOT.busy&&MICDOT.ok===false&&MICDOT.msg)?MICDOT.msg:''}
  function readyDots(list){var el=document.getElementById('readyDots');if(!el)return;micBtnSet();
    el.innerHTML=list.map(function(x,i){return '<button type="button" data-i="'+i+'" class="'+(x[0]===null?'idle':x[0]?'':'no')+'" aria-label="'+esc(x[1])+'"><i></i></button>'}).join('')+(DOTTIP>=0&&DOTTIP!==3&&list[DOTTIP]?'<div id="dotTip" role="status">'+esc(list[DOTTIP][1])+'</div>':'');}
  document.addEventListener('click',function(e){var mb=e.target&&e.target.closest&&e.target.closest('#micBtn');if(mb){if(!MICDOT.busy&&!running)micDotTest();return}var b=e.target&&e.target.closest&&e.target.closest('#readyDots button');if(MICDOT.busy)return;if(b&&+b.getAttribute('data-i')===3&&(MICDOT.ok!==true||DOTTIP===3)){micDotTest();return}var was=DOTTIP;DOTTIP=b?(+b.getAttribute('data-i')===DOTTIP?-1:+b.getAttribute('data-i')):-1;if(was!==DOTTIP)readyRefresh()});
  // ---- check before the service: opens the microphone for a few seconds and asks each outside service for a real answer ----
  var READYCHK={at:0,rows:[],busy:false};
  async function micTest(){
    var st=null,c=null;
    try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}})}catch(e){return [false,micMsg(e)+' Then check again.']}
    try{
      c=new (window.AudioContext||window.webkitAudioContext)();try{if(c.state==='suspended')c.resume()}catch(e){}
      for(var w=0;w<8&&c.state!=='running';w++)await new Promise(function(r){setTimeout(r,100)});
      if(c.state!=='running'){dbg('READY CHECK: this device holds sound until Start is pressed');return [true,'Microphone allowed. Its sound is checked when you press Start']} // iPhone and iPad can hold sound back until a tap: say so, never report a broken microphone
      var an=c.createAnalyser();an.fftSize=2048;c.createMediaStreamSource(st).connect(an);var d=new Float32Array(an.fftSize),mx=0,n=0;
      await new Promise(function(done){var t0=Date.now(),iv=setInterval(function(){an.getFloatTimeDomainData(d);var s2=0;for(var i=0;i<d.length;i++)s2+=d[i]*d[i];var r=Math.sqrt(s2/d.length);if(r>mx)mx=r;n++;if(Date.now()-t0>3500){clearInterval(iv);done()}},100)});
      dbg('READY CHECK mic peak level '+mx.toFixed(4)+' over '+n+' readings');
      if(mx<0.0005)return [false,'No sound is coming from the microphone'];
      if(mx<0.004)return [true,'Microphone works but hears very little: speak near it and check again'];
      return [true,'Microphone hears sound'];
    }catch(e){return [false,'The microphone could not be tested on this device']}
    finally{try{st.getTracks().forEach(function(t){t.stop()})}catch(e){}try{c&&c.close()}catch(e){}}
  }
  async function runReadyCheck(){
    if(READYCHK.busy||running)return;READYCHK.busy=true;readyRefresh();
    var rows=[],on=navigator.onLine!==false;
    try{
      rows.push(await micTest());
      if(!on)rows.push([false,'No internet connection']);
      else{
        var NM={'Groq key':['Translation key accepted','Translation key'],'Hearing model':['Hearing service ready','Hearing service'],'Careful translator':['Translator answers','Translator'],'Quick translator':['Quick translator answers','Quick translator'],'Internet':['Internet connected','Internet'],'Groq':['Groq answers','Groq']};
        var res=await healthCheck(NO_BACKUP);
        if(!res.some(function(x){return x.n==='Internet'}))rows.push([true,'Internet connected']);
        res.forEach(function(x){var m=NM[x.n]||[x.n,x.n];rows.push([x.ok,x.ok?m[0]:m[1]+': '+String(x.m).replace(/\s+/g,' ').slice(0,110)])});
      }
    }catch(e){rows.push([false,'The check could not finish: '+(e.message||e.name)])}
    READYCHK={at:Date.now(),rows:rows,busy:false};dbg('READY CHECK '+rows.map(function(r){return (r[0]?'ok ':'FAIL ')+r[1]}).join(' | '));readyRefresh();
  }
  enEl.addEventListener('click',function(e){var t=e.target;if(t&&t.id==='chkReady')runReadyCheck();if(t&&t.id==='watchBtn'){var wc=enEl.querySelector('#watchCodeBox');viewStart(wc?wc.value:'')}if(t&&t.id==='makeMain')makeMain();if(t&&(t.id==='showCode'||t.id==='hideCode')){SHARE.show=t.id==='showCode';readyRefresh()}var pb=t&&t.closest&&t.closest('#pickMain,#pickScreen,#toScreen');if(pb){S.set('role',pb.id==='pickMain'?'main':'screen');roleApply();readyRefresh()}});
  enEl.addEventListener('input',function(e){var t=e.target;if(t&&t.id==='watchCodeBox')VIEW.typed=t.value});
  enEl.addEventListener('keydown',function(e){var t=e.target;if(t&&t.id==='watchCodeBox'&&e.key==='Enter')viewStart(t.value)});
  function readyRefresh(){try{if(!running&&!lines.length)render()}catch(e){}}
  var DWELL=4000,relAt=0,relTimer=null;
  function releaseLines(){ // used when captions are not running (the plain list): everything finished is shown
    var now=Date.now();lines.forEach(function(l){if(l.en&&!l.rel)l.rel=now});
  }
  // v83: the yellow box. The sentence on screen sits big in a yellow box filling the bottom third; when the next one comes it glides up
  // into the history above, smaller and gray, and the history moves up smoothly.
  // v89: one letter size, always. A sentence too long for the box is shown as two or more calm pages, one after the other. How long a page
  // stays follows its length (a comfortable reading speed), never less than 2.5 s, and short waiting sentences share one page instead of flashing by.
  var BOX_UI=true,UNITS=[],PEND=[],unitSeq=0;
  function wc(t){return String(t||'').trim().split(/\s+/).filter(Boolean).length}
  function unitHtml(u){return esc(u.t)+(u.ref?' <span class="ref">'+esc(u.ref)+'</span>':'')}
  function boxMeasure(){var m=$('cmeas'),box=$('cbox');if(!box)return null;if(!m||m.parentNode!==enEl){m=document.createElement('div');m.id='cmeas';enEl.appendChild(m)}m.style.width=box.clientWidth+'px';m.style.height=box.clientHeight+'px';return m}
  function boxFits(m,t){m.innerHTML='<span class="bt">'+esc(t)+'</span>';return m.scrollHeight<=m.clientHeight+1}
  // v131: pages cut the way a captioner would. Before, a long sentence was filled page by page and whatever was left went alone on the last page
  // (seen on an iPhone: a page holding only "we" and one holding "that we deserve."), and a cut page ended in dots.
  // Now the words are shared evenly over the pages the sentence needs, no page has fewer than four words when the box can hold four,
  // a page ends at a comma or full stop when one is near, never on a small joining word (the, of, that, we ...) when that can be avoided, and there are no dots.
  var PG_WEAK=/^(a|an|the|of|to|in|on|at|for|from|with|by|and|or|but|that|which|who|whom|whose|is|are|was|were|be|been|as|if|so|than|we|he|she|they|i|you|it|his|her|their|our|my|your|its|this|these|those|not|no|will|would|can|could|shall|should|may|might|must|has|have|had|do|does|did|into|about|over|under|when|where|while|because|until|unless)$/i;
  function boxPages(text){
    var m=boxMeasure(),t=String(text||'').replace(/\s+/g,' ').trim();if(!m||!t||boxFits(m,t))return [t];
    var w=t.split(' '),W=w.length,memo={};
    function fits(i,n){return boxFits(m,w.slice(i,i+n).join(' '))}
    function cap(i){if(memo[i])return memo[i];var lo=1,hi=W-i;if(fits(i,hi))lo=hi;else{while(lo<hi){var mid=Math.ceil((lo+hi)/2);if(fits(i,mid))lo=mid;else hi=mid-1}}return memo[i]=Math.max(1,lo)}
    var N=0,i=0,g=0;while(i<W&&g++<80){i+=cap(i);N++} // the fewest pages the sentence needs
    var out=[];i=0;g=0;
    while(i<W&&g++<80){
      var left=W-i,c=cap(i);if(c>=left){out.push(w.slice(i).join(' '));i=W;break}
      var pl=Math.max(2,N-out.length),MIN=Math.min(4,c),target=Math.max(MIN,Math.min(c,Math.ceil(left/pl))),loK=MIN,hiK=Math.min(c,left-4),n;
      if(hiK<loK)n=Math.max(1,Math.min(c,Math.ceil(left/2))); // too few words left for two full pages: share them
      else{target=Math.max(loK,Math.min(hiK,target));var best=1e9;n=target;
        for(var k=Math.min(hiK,target+3);k>=Math.max(loK,target-3);k--){var last=w[i+k-1],sc=Math.abs(k-target);
          if(/[.!?]["”’)]?$/.test(last))sc-=4;else if(/[,;:]["”’)]?$/.test(last))sc-=3;else if(PG_WEAK.test(last.replace(/[^A-Za-z']/g,'')))sc+=3;
          if(sc<best){best=sc;n=k}}}
      out.push(w.slice(i,i+n).join(' '));i+=n}
    if(i<W)out.push(w.slice(i).join(' '));
    return out}
  // v200: see unitQueue. BOX_END = the piece ends a sentence; BOX_PAUSE = it ends at a natural pause; boxTail = the unfinished words at the end of a piece that should wait for what follows
  var BXHOLD=null,BXLAST=null,bxHoldT=null,BOX_END=/[.!?\u2026]["\u201d\u2019')\]]*$/,BOX_PAUSE=/[,;:\u2014\u2013-]["\u201d\u2019')\]]*$/,BOX_WEAK2=/^(what|how|why|then|also)$/i;
  function boxWeak(x){x=String(x||'').replace(/[^A-Za-z']/g,'');return !!x&&(PG_WEAK.test(x)||BOX_WEAK2.test(x))}
  function lowJoin(e){return /^(And|But|So|Then|When|While|Who|Whom|Whose|That|Which|Because|Or|Of|To|In|On|At|With|For|From|As|If|Until|Even|Not|Where|How|What|The|A|An)\b/.test(e)?e.charAt(0).toLowerCase()+e.slice(1):e}
  function boxTail(t){
    var w=String(t||'').replace(/\s+/g,' ').trim().split(' '),W=w.length;if(!W||!w[0])return '';
    var last=w[W-1];if(BOX_END.test(last)||BOX_PAUSE.test(last)||!boxWeak(last))return '';
    var p=-1;for(var i=W-2;i>=0&&i>=W-8;i--)if(BOX_END.test(w[i])||BOX_PAUSE.test(w[i])){p=i;break}
    var k;if(p>=0&&W-1-p<=6)k=W-1-p;
    else{k=1;var content=0;while(k<6&&W-k-1>=0){var pv=w[W-k-1];if(BOX_END.test(pv)||BOX_PAUSE.test(pv))break;
        if(boxWeak(pv))k++;else if(!content&&W-k-2>=0&&boxWeak(w[W-k-2])&&!BOX_PAUSE.test(w[W-k-2])&&!BOX_END.test(w[W-k-2])){k++;content=1}else break}}
    if(k<W&&W-k<3)return W<=6?w.join(' '):''; // too little would be left in the box: a short piece waits whole, a longer one is shown as it is
    return w.slice(W-k).join(' ')}
  function unitDwell(u){return Math.max(2500,Math.min(9000,1200+wc(u.t)*330))} // about three words a second, plus a moment to find the line
  function unitQueue(){
    var now=Date.now();
    for(var i=0;i<lines.length;i++){var l=lines[i];if(l.q)continue;
      if(!l.en){if(now-(l.t0||now)<16000)break;continue} // an earlier sentence is still being translated: keep the order (but never wait on it for long)
      l.q=1;if(!l.id)l.id='l'+(++lineSeq);
      // v180: Mina 2026-12-12 asked for full sentences: a sentence cut at a comma shows its first half at once, and its second half is added into the SAME box when it fits (no roll in between)
      // v200 (Mina 2026-12-27): a box never ends in the middle of a phrase. The hearing sometimes cuts a sentence before it is finished ("...in the name of" / "Jesus ...").
      // The unfinished last words (back to the last comma, or the small joining words at the end) wait and open the next box together with what follows;
      // if nothing follows within a few seconds they are shown after all. A piece that carries on the sentence before it goes into the SAME box when it fits (as in v180).
      var pl=i>0?lines[i-1]:null,e0=cleanEn(l.en),carry='';
      if(BXHOLD){carry=BXHOLD.t;BXHOLD=null}
      var cont=!!(pl&&BXLAST&&BXLAST.id===pl.id&&(pl.cHead||(BXLAST.open&&(carry||/^[a-z]/.test(e0)||lowJoin(e0)!==e0)))),ju=cont?(PEND.length?PEND[PEND.length-1]:(UNITS.length?UNITS[UNITS.length-1]:null)):null;
      var full=carry?carry+' '+lowJoin(e0):e0,open=/[A-Za-z]/.test(e0)&&!BOX_END.test(e0),tail=(open&&!l.ref)?boxTail(full):'',body=tail?full.slice(0,full.length-tail.length).trim():full;
      BXLAST={id:l.id,open:open};
      if(tail&&!body){BXHOLD={t:tail,at:now,lid:l.id,uid:''};try{dbg('BOX unfinished words wait for the next box: "'+tail+'"')}catch(e){}continue}
      if(tail)try{dbg('BOX unfinished words wait for the next box: "'+tail+'"')}catch(e){}
      if(carry)try{dbg('BOX words that waited open this box: "'+carry+'"')}catch(e){}
      if(ju&&ju.lid===pl.id&&ju.n===1){var jt=ju.t.replace(/[.]\s*$/,',')+' '+(carry?body:lowJoin(body)),mj=boxMeasure();
        if(mj&&boxFits(mj,jt)){ju.t=jt;ju.src=jt;ju.lid=l.id;if(l.ref)ju.ref=l.ref;ju.open=open;ju.joined=(ju.joined||1)+1;if(tail)BXHOLD={t:tail,at:now,lid:l.id,uid:ju.id};try{dbg('BOX second half added to the same box')}catch(e){}continue}}
      var pg=boxPages(body),first=PEND.length;
      pg.forEach(function(t,j){PEND.push({id:'u'+(++unitSeq),t:t,ref:j===pg.length-1?(l.ref||''):'',n:pg.length,lid:l.id,src:body,open:j===pg.length-1&&open})});
      if(tail)BXHOLD={t:tail,at:now,lid:l.id,uid:PEND[PEND.length-1].id}}
    // v200: words that waited for a next piece that did not come are shown: in their own box if it is still there and they fit, else in a box of their own
    if(BXHOLD){var later=lines.some(function(l){return !l.q&&!l.en}),speaking=now-(typeof lastSpeechAt==='number'?lastSpeechAt:0)<2000,age=now-BXHOLD.at;
      if(age>14000||(!later&&!speaking&&age>3000)){var hu=null,hc=PEND.concat(UNITS.length?[UNITS[UNITS.length-1]]:[]);hc.forEach(function(u){if(u.id===BXHOLD.uid)hu=u});
        var mh=boxMeasure();if(hu&&mh&&boxFits(mh,hu.t+' '+BXHOLD.t)){hu.t=hu.t+' '+BXHOLD.t;hu.src=hu.src?hu.src+' '+BXHOLD.t:hu.t}else PEND.push({id:'u'+(++unitSeq),t:BXHOLD.t,ref:'',n:1,lid:BXHOLD.lid,src:BXHOLD.t,open:true});
        try{dbg('BOX words that waited are shown, nothing followed')}catch(e){}BXHOLD=null}}
    // two short sentences waiting together share one page
    for(var k=0;k<PEND.length-1;k++){var a=PEND[k],b=PEND[k+1];if(a.n===1&&b.n===1&&!a.ref&&!a.open&&!b.open&&wc(a.t)+wc(b.t)<=16){var mm=boxMeasure();if(mm&&boxFits(mm,a.t+' '+b.t)){a.t=a.t+' '+b.t;a.src=a.t;a.ref=b.ref;PEND.splice(k+1,1);k--}}}
  }
  function unitRelease(){
    unitQueue();clearTimeout(relTimer);clearTimeout(bxHoldT);if(BXHOLD)bxHoldT=setTimeout(render,1000);
    var now=Date.now(),cur=UNITS.length?UNITS[UNITS.length-1]:null;
    if(!PEND.length){if(lines.some(function(l){return !l.q&&!l.en}))relTimer=setTimeout(render,700);return}
    var need=cur?unitDwell(cur):0;if(cur&&PEND.length>2)need=Math.max(2500,Math.round(need*0.7)); // falling behind: a little quicker, never rushed
    if(now-relAt>=need){UNITS.push(PEND.shift());relAt=now;if(UNITS.length>40)UNITS.splice(0,UNITS.length-40);if(PEND.length)relTimer=setTimeout(render,Math.max(2500,Math.round(unitDwell(UNITS[UNITS.length-1])*(PEND.length>2?0.7:1)))+30)}
    else relTimer=setTimeout(render,need-(now-relAt)+30);
  }
  // v174: from the moment Start is pressed the box shows, in both languages (the language being shown first): "Opening the microphone, please wait" while the microphone opens,
  // then "Listening" until the first sentence arrives. Before, the screen stayed empty until the first translation, so nobody could tell if it was working.
  var BOXWAIT='',BOXWAIT_T=0,BOXWAIT_TXT={mic:['Opening the microphone, please wait\u2026','\u062c\u0627\u0631\u064d \u0641\u062a\u062d \u0627\u0644\u0645\u064a\u0643\u0631\u0648\u0641\u0648\u0646\u060c \u064a\u0631\u062c\u0649 \u0627\u0644\u0627\u0646\u062a\u0638\u0627\u0631\u2026'],listen:['Listening\u2026','\u062c\u0627\u0631\u064d \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639\u2026']};
  function boxWaitHtml(k){var t=BOXWAIT_TXT[k]||BOXWAIT_TXT.listen,ea=typeof DIR!=='undefined'&&DIR==='ea',a=ea?t[1]:t[0],b=ea?t[0]:t[1];
    return '<span class="bt bw"><span class="bw1" dir="'+(ea?'rtl':'ltr')+'">'+a+'</span><span class="bw2" dir="'+(ea?'ltr':'rtl')+'">'+b+'</span></span>'}
  function boxWait(k){clearTimeout(BOXWAIT_T);if(BOXWAIT===k)return;BOXWAIT=k;try{if(running)render()}catch(e){}}
  function renderBox(){
    var hist=$('hist'),box=$('cbox');
    if(!hist||!box||hist.parentNode!==enEl){enEl.innerHTML='';hist=document.createElement('div');hist.id='hist';box=document.createElement('div');box.id='cbox';enEl.appendChild(hist);enEl.appendChild(box);try{fit()}catch(e){} /* v203: the text size is fitted to this screen before the first sentence is measured */
      UNITS=[];PEND=[];BXHOLD=null;BXLAST=null;relAt=0;relayWH=(window.innerWidth||0)+'x'+(window.innerHeight||0);lines.forEach(function(l){if(l.en)l.q=1})} // a fresh screen starts clean: sentences from before are not played again
    unitRelease();
    var cur=UNITS.length?UNITS[UNITS.length-1]:null,histN=Math.min(window.innerWidth||9999,window.innerHeight||9999)<=500?2:6,past=UNITS.slice(-(histN+1),-1); // v131: on a phone only the last two sentences stay above the box
    // v130: the history is only touched when a sentence joins or leaves it. Before, every redraw (they come many times a second while he speaks)
    // took each history line out and put it back, which stopped the roll half way (reported from an iPhone): lines jumped, sat on top of each other
    // or were cut off by the yellow box. Lines already in place are now left alone, so a roll always runs to its end.
    var before={},keep={};past.forEach(function(l){keep['h'+l.id]=1});
    var histHave=Array.prototype.filter.call(hist.children,function(el){return !el.classList.contains('out')}).map(function(el){return el.id}).join(','),histNeed=past.map(function(l){return 'h'+l.id}).join(','),histSame=histHave===histNeed;
    if(!histSame)Array.prototype.forEach.call(hist.children,function(el){before[el.id]=el.getBoundingClientRect().top});
    Array.prototype.slice.call(hist.children).forEach(function(el){if(!keep[el.id]&&!el.classList.contains('out')){el.classList.add('out');setTimeout(function(){el.remove()},520)}});
    var HR=0.58,mm0=boxMeasure(),mcs=mm0?getComputedStyle(mm0):null,HW=mcs?Math.max(60,mm0.clientWidth-parseFloat(mcs.paddingLeft)-parseFloat(mcs.paddingRight)):300,HFS=mcs?parseFloat(mcs.fontSize):30;
    past.forEach(function(l){var id='h'+l.id,el=document.getElementById(id);
      if(!el){el=document.createElement('p');el.id=id;el.className='hw in'; // v90: the same line breaks as in the box (the box layout, scaled down), so a sentence leaves the box as one solid block
        el.innerHTML='<span class="hi" dir="auto" style="width:'+HW+'px;margin-left:'+(-HW/2)+'px;font-size:'+HFS+'px;transform:scale('+HR+')">'+unitHtml(l)+'</span>';hist.appendChild(el);
        el.style.height=Math.ceil(el.firstChild.offsetHeight*HR)+'px';requestAnimationFrame(function(){requestAnimationFrame(function(){el.classList.remove('in')})});setTimeout(function(){el.classList.remove('in')},400)}});
    if(!histSame)past.forEach(function(l){var el=document.getElementById('h'+l.id),b=before['h'+l.id];if(!el||b===undefined)return;var d=b-el.getBoundingClientRect().top;if(Math.abs(d)<1)return;
      el.style.transition='none';el.style.transform='translateY('+d+'px)';void el.offsetHeight;el.style.transition='';el.style.transform=''});
    var want=cur?cur.id:(BOXWAIT?'w-'+BOXWAIT:(dotsOn?'dots':'')); // v174: the box is there from Start, with a short note until the first sentence. v176: the note stays still until the first sentence (it used to swap with the speaking dots each time he spoke or paused, so it flashed)
    if(box.dataset.id!==want){var prevId=box.dataset.id,oldBx=box.lastElementChild,oldR=null,oldF=0,glide=null;
      if(oldBx&&prevId&&prevId!=='dots'&&prevId.indexOf('w-')!==0){var ot=oldBx.querySelector('.bt');if(ot){oldR=ot.getBoundingClientRect();oldF=parseFloat(getComputedStyle(oldBx).fontSize)||0}}
      glide=oldR?document.getElementById('h'+prevId):null;var hi=glide?glide.querySelector('.hi'):null,ROLL='transform 1s cubic-bezier(.45,0,.2,1)';
      // v90: conveyor. The sentence rolls up out of the top of the box and carries straight on into the history, shrinking as it goes, while the next one rolls in from below. One continuous movement.
      if(hi&&oldR){var dy=oldR.top-hi.getBoundingClientRect().top,ot2=oldBx.querySelector('.bt');
        glide.classList.remove('in');hi.style.transition='none';hi.style.transform='translateY('+dy+'px) scale(1)';
        ot2.style.display='block';ot2.style.width=HW+'px';ot2.style.transformOrigin='50% 0';ot2.style.transition='none';ot2.style.transform='translateY(0px) scale(1)';
        void hi.offsetHeight;hi.style.transition=ROLL;hi.style.transform='translateY(0px) scale('+HR+')';ot2.style.transition=ROLL;ot2.style.transform='translateY('+(-dy)+'px) scale('+HR+')';
        oldBx.classList.add('roll');(function(g){setTimeout(function(){g.style.transition=''},1100)})(hi)}
      box.dataset.id=want;
      Array.prototype.slice.call(box.children).forEach(function(el){if(!el.classList.contains('out')){el.classList.add('out');setTimeout(function(){el.remove()},el.classList.contains('roll')?1080:520)}});
      if(want){var sp=document.createElement('div');sp.className='bx in'+(hi&&cur?' rollin':'');sp.innerHTML=cur?'<span class="bt" dir="auto">'+unitHtml(cur)+'</span>':(want.indexOf('w-')===0?boxWaitHtml(want.slice(2)):DOTS);if(cur)sp.classList.add(/[\u0600-\u06FF]/.test(cur.t)?'arL':'enL'); /* v170: each line keeps its own language's direction and box color, also right after a switch */box.appendChild(sp);void sp.offsetHeight;setTimeout(function(){sp.classList.remove('in')},30)}}
    else if(cur){var bt0=box.lastElementChild&&!box.lastElementChild.classList.contains('out')?box.lastElementChild.querySelector('.bt'):null,h0=unitHtml(cur);if(bt0&&bt0.textContent.indexOf(cur.t)!==0)bt0.innerHTML=h0} // v180: the second half of a sentence is written into the box already showing its first half
    BIGLIVE='';lagShow();
    SHARE.rows=UNITS.slice(-3).map(function(l){return {r:l===cur?'cur':'prev',t:l.t,d:'',ref:l.ref||'',f:0}});shareQueue();
    if(txId)txSave(false);
  }
  function render(){
    if(VIEW&&VIEW.on)return;
    if(BOX_UI&&running){renderBox();return} // this device is following another one: its screen is drawn from what that device sends
    if(!lines.length){shownIds=[];if(SHARE){SHARE.rows=[];shareQueue()}
      if(!running){enEl.innerHTML=readyHtml();return}
      enEl.innerHTML='';BIGLIVE='';if(dotsOn){var p0=document.createElement('span');p0.className='dotrow';p0.innerHTML=DOTS;enEl.appendChild(p0)} // v82: before the first finished sentence only the listening sign shows
      return}
    // v82: calm captions. Only finished (careful) sentences show, never the rough live draft. They are released one at a time, in order,
    // each staying at least DWELL ms before the next one pushes it up. Text sits at the bottom like subtitles; older lines slide up smoothly.
    var bigLive='';releaseLines();
    var shown=lines.filter(function(l){return l.en&&l.rel}).slice(-3),prevs=shown.slice(0,-1),bigLine=shown.length?shown[shown.length-1]:null;
    shown.forEach(function(l){if(!l.id)l.id='l'+(++lineSeq)});
    var keep={},before={};shown.forEach(function(l){keep[l.id]=1});
    Array.prototype.slice.call(enEl.children).forEach(function(el){if(el.id)before[el.id]=el.getBoundingClientRect().top});
    Array.prototype.slice.call(enEl.children).forEach(function(el){
      if(el.classList.contains('empty')||el.classList.contains('interim')||el.classList.contains('dotrow')){el.remove();return}
      if(!keep[el.id]&&!el.classList.contains('out')){el.classList.add('out');setTimeout(function(){el.remove()},480)}
    });
    shown.forEach(function(l,i){
      var el=document.getElementById(l.id);
      if(!el){el=document.createElement('p');el.id=l.id;el.className='in';enEl.appendChild(el);requestAnimationFrame(function(){requestAnimationFrame(function(){el.classList.remove('in')})})}
      var isBig=bigLine&&l===bigLine,age=prevs.length-i,h=lineHtml(l);
      if(el.innerHTML!==h)el.innerHTML=h;el.className=(el.classList.contains('in')?'in ':'')+(l.fixed?'fixed ':'')+(isBig?'cur':'prev p'+age+(age===1?' pl':''));
      enEl.appendChild(el);
    });
    shown.forEach(function(l){var el=document.getElementById(l.id),b=before[l.id];if(!el||b===undefined)return;var d=b-el.getBoundingClientRect().top;if(Math.abs(d)<1)return;
      el.style.transition='none';el.style.transform='translateY('+d+'px)';void el.offsetHeight;el.style.transition='';el.style.transform=''}); // slide from where it was
    if(running&&dotsOn){var dl=document.createElement('span');dl.className='dotrow';dl.innerHTML=DOTS;enEl.appendChild(dl)} // he is speaking: a small sign at the bottom, in its own reserved space, so nothing moves
    BIGLIVE=bigLive;
    lagShow();
    SHARE.rows=shown.map(function(l,i){return {r:(bigLine&&l===bigLine)?'cur':'prev',t:cleanEn(l.en||''),d:l.en?'':cleanEn(l.draft||''),ref:l.ref||'',f:l.fixed?1:0}});shareQueue();
    fit();setTimeout(fit,520);
    if(txId)txSave(false);
  }

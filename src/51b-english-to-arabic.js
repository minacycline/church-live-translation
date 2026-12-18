  // ---- v163/v164: English to Arabic (TEST LINK ONLY until Mina says publish) ----
  // The first screen asks which way to translate. Arabic to English is the app as it always was, untouched.
  // English to Arabic hears English (Soniox, English hint, no Soniox translation) and Claude writes formal Arabic (فصحى), shown right to left.
  // Step 1 of 2: no fixed prayers or Bible verses yet in this direction (step 2). v169 added Bible verses as a wording guide, v175 the fixed prayers (litEA).
  var DIR='ae',DIRSET=false;
  var EA_TXT={tagA:'ترجمة فورية',tagB:'الترجمة فورية، لذا قد لا تكون بعض الكلمات دقيقة. شكرًا لصبركم.',tip:'الترجمة تظهر بعد المتحدث بثوانٍ قليلة. الذكاء الاصطناعي يسمع الجملة كاملة أولًا ليترجم المعنى، لا كلمة بكلمة.',low:'المتحدث بعيد عن الميكروفون. قد لا تُسمع بعض الكلمات.',close:'المجد لله إلى الأبد، آمين!',change:'إنجليزي ← عربي · تغيير'};
  var AE_TXT={tagA:'Live Translation',tagB:'Translated live, so a few words may be off. Thank you for your patience.',tip:'Captions run a few seconds behind the speaker. The AI listens to the full sentence first, so it translates the meaning, not word by word.',low:'Speaker is far from the microphone. Some words may be missed.',close:'Glory be to God Forever, Amen!',change:'Arabic → English · Change'};
  function isEA(){return DIR==='ea'}
  function dirText(){return DIR==='ea'?EA_TXT:AE_TXT}
  function applyDir(d,quiet){
    DIR=d==='ea'?'ea':'ae';DIRSET=true;var T=dirText(),ea=DIR==='ea';
    try{document.body.classList.toggle('ea',ea)}catch(e){}
    try{var e1=$('en');if(ea){e1.setAttribute('dir','rtl');e1.setAttribute('lang','ar')}else{e1.removeAttribute('dir');e1.removeAttribute('lang')}}catch(e){}
    try{var g=$('liveTag');if(g&&!g.classList.contains('weak')){$('liveTagA').textContent=T.tagA;$('liveTagB').textContent=T.tagB}else if(g)holdNote(g.title||'weak');g.setAttribute('dir',ea?'rtl':'ltr')}catch(e){}
    try{MIC_TIP=T.tip;MIC_LOW=T.low;var bn=$('betaNote');if(bn&&bn.classList.contains('low'))$('betaNoteB').textContent=T.low;else tipFit()}catch(e){}
    try{$('closingLine').textContent=T.close;$('closingLine').setAttribute('dir',ea?'rtl':'ltr')}catch(e){}
    try{$('dirPick').classList.add('picked');$('dirAE').className='dpBtn '+(ea?'off':'on');$('dirEA').className='dpBtn '+(ea?'on':'off');document.body.classList.add('dirset')}catch(e){} // v164: the choice stays on the same screen, the chosen box grows and the other greys out
    if(ea)setTimeout(function(){try{enIndex()}catch(e){}try{litIndex()}catch(e){}},400); // v168: the English verse index is built before Start, not on the first sentence
    if(!quiet)dbg('DIRECTION chosen: '+(ea?'English to Arabic':'Arabic to English'));
    try{dirSwLabel()}catch(e){}
    try{render()}catch(e){}
  }
  // ---- v170 (test pages only): a button on the translation screen goes straight to the other direction, without stopping ----
  // The sentence being heard is finished in the old direction first, the hearing line is reopened for the new language,
  // and the captions carry on in the same yellow/blue box (each line keeps its own language). One report covers the whole service.
  var DIRSW_AT=0,DIRSW_N=0,DIRSW_BUSY=false;
  function dirSwLabel(){try{var ea=DIR==='ea';$('dirSwA').textContent=ea?'⇄ Arabic → English':'⇄ English → Arabic';$('dirSwB').textContent=ea?'عربي ← إنجليزي':'إنجليزي ← عربي';var b=$('dirSw');b.setAttribute('data-short',ea?'⇄ English':'⇄ عربي');b.classList.toggle('toEA',!ea);b.classList.toggle('toAE',ea);b.hidden=!EA_ON}catch(e){}}
  function switchDir(){
    if(!EA_ON||!running||DIRSW_BUSY)return;DIRSW_BUSY=true;
    var to=DIR==='ea'?'ae':'ea',wasPaused=paused;
    try{if(!wasPaused)pauseListening()}catch(e){} // finishes the sentence he was in the middle of, in the old direction, and closes the hearing line
    DIRSW_AT=Date.now();DIRSW_N++;applyDir(to,true);
    dbg('DIRECTION switched while translating: now '+(to==='ea'?'English to Arabic':'Arabic to English'));
    try{sessFirst=true}catch(e){} // the first sentence in the new language waits less, like after Start
    if(!wasPaused)try{resumeListening()}catch(e){} // the hearing line opens again with the new language
    try{var b=$('dirSw');b.classList.add('busy');setTimeout(function(){b.classList.remove('busy');DIRSW_BUSY=false},2500)}catch(e){DIRSW_BUSY=false}
  }
  try{$('dirSw').onclick=switchDir}catch(e){}
  function showDirPick(){
    if(running||!EA_ON)return;try{if(typeof isScreen==='function'&&isScreen())return}catch(e){}try{if(VIEW&&VIEW.on)return}catch(e){}
    DIRSET=false;
    try{var dp=$('dirPick');dp.hidden=false;dp.classList.remove('picked');$('dirAE').className='dpBtn';$('dirEA').className='dpBtn';document.body.classList.remove('dirset')}catch(e){}
  }
  try{$('dirAE').onclick=function(){applyDir('ae')};$('dirEA').onclick=function(){applyDir('ea')}}catch(e){}
  var EA_ON=true; // v187: Mina 2026-12-13 "push all updates including both translations": English to Arabic, the choice screen and the new start screen are on the church link too (until v186 they were test only)
  var EA_TEST_ONLY_WAS=/\/test\//.test(location.pathname)||[].some.call(document.querySelectorAll('body>div'),function(d){return d.textContent==='TEST VERSION'}); // v163: Mina 2026-11-30: English to Arabic and the choice screen stay on the TEST pages only (for weeks) until he says otherwise; the church link stays Arabic to English even if a later build is published
  setTimeout(function(){if(!EA_ON){applyDir('ae',true);try{$('dirPick').hidden=true}catch(e){}return}document.body.classList.add('tst');try{render()}catch(e){}if(!DIRSET)showDirPick()},0); // v165: body.tst marks the test pages for test-only looks

  // what Soniox is told before the sound starts, in this direction: English, the church's English words, no translation
  function sxStartEA(){
    var terms=[],seen={},add=function(t){t=String(t||'').replace(/^the\s+/i,'').replace(/\s*\([^)]*\)\s*/g,' ').replace(/\s+/g,' ').trim();var k=t.toLowerCase();if(t.length<3||t.length>60||!/[A-Za-z]/.test(t)||/[؀-ۿ]/.test(t)||seen[k])return;seen[k]=1;terms.push(t)};
    add('In the name of the Father, the Son and the Holy Spirit, one God, Amen');
    try{var c=copticDate(),k=('0'+c.m).slice(-2)+'-'+('0'+c.d).slice(-2);((window.SYNAXARIUM_EN||{})[k]||[]).forEach(function(s){(String(s).match(/\b(?:St\.?|Saint|Pope|Anba|Abba|Abba)\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/g)||[]).forEach(function(n){add(n.replace(/^St\.?\s*/,'St. '))})})}catch(e){}
    try{readingTerms().forEach(function(a){add((window.BIBLE_NAMES||{})[a])})}catch(e){} // v179: the names in today's readings, in English
    try{COPTIC_MONTHS.forEach(add)}catch(e){}
    ['Synaxarium','Agpeya','Psalmody','Tasbeha','Theotokos','Pascha','Pentecost','Divine Liturgy','Eucharist','Holy Communion','Abouna','Anba','Coptic Orthodox','Kyrie eleison','Alleluia','Doxology','Katameros','Pauline Epistle','Catholic Epistle','Acts of the Apostles','Gospel','Psalm','Nayrouz','Kiahk','Jonah\'s Fast','Great Lent','Apostles\' Fast','Nativity Fast'].forEach(add);
    try{BIBLE_NAMES.forEach(function(t){add(t[1])})}catch(e){}
    try{(window.COPTIC_TERMS||[]).forEach(function(t){if(!t[2])add(t[1])})}catch(e){}
    var notes=S.get('notes','').trim(),ctx={general:[{key:'domain',value:'Coptic Orthodox Christian sermon and liturgy'},{key:'language',value:'English'},{key:'organization',value:String(S.get('title','')).slice(0,80)}],terms:terms,text:'The speaker usually opens with: In the name of the Father, the Son and the Holy Spirit, one God, Amen.'+(notes?' '+notes.slice(0,600):'')};
    while(JSON.stringify(ctx).length>8000&&ctx.terms.length>40)ctx.terms.pop();
    if(SXCUT>=1)ctx.terms=ctx.terms.slice(0,30);
    var cfg={model:SXCUT>=4?'stt-rt-v5':'stt-rt-v6',audio_format:'pcm_s16le',sample_rate:16000,num_channels:1,language_hints:['en'],enable_endpoint_detection:true};
    if(SXCUT<2)cfg.context=ctx;
    return cfg;
  }

  var SYS_EA='You translate a live Coptic Orthodox church service, spoken in English, into formal Modern Standard Arabic (الفصحى) for a screen that an Arabic-speaking congregation reads. Most of it is a sermon; the speaker also makes ordinary announcements (events, money, dates, schedules): translate those plainly. Write clear, simple formal Arabic: not Egyptian dialect, and not stiff or old-fashioned. Use the Van Dyck Arabic Bible for Bible names, books and quoted verses, and the usual Coptic Orthodox Arabic church words (the Divine Liturgy = القداس الإلهي, Holy Communion = التناول, the Synaxarium = السنكسار, Pope = البابا, Bishop = الأسقف or الأنبا before a name, deacon = الشماس, a priest called Father or Fr. before his name = أبونا, my beloved = أحبائي, the Theotokos = والدة الإله). The opening prayer In the name of the Father, the Son and the Holy Spirit, one God, Amen is always: بسم الآب والابن والروح القدس الإله الواحد، آمين. Keep every negation, number, date and name exactly, and never add a word or a name the speaker did not say. Never explain or comment. The speech is cut at pauses, so a piece can start or end mid-sentence: translate exactly that piece, and never repeat what was already translated before it. If an English word was clearly misheard, use the church word that fits; if a part is garbled, leave it out rather than guess. If the piece is already Arabic, return it as said. In church, fast, the fast, this fast, a fast and fasting are about fasting (الصوم، يصوم، صائمون) unless the sentence is plainly about speed (run fast, a fast car, quickly): then سريع or بسرعة. When the speaker contrasts the two meanings, write each by its own meaning (fasting = الصوم, quick = السرعة or سريع), never the same Arabic word for both. Use Arabic punctuation (، ؟). No diacritics unless a word would be misread without them.';
  var SAINT_EN=/\b(st\.?|saint|martyr|feast|commemorat|synaxarium|anba|abba|pope|patriarch|bishop|departure|repose)\b/i;
  function glossEA(t){ // the church's own pairs whose English appears in the sentence, so Claude uses the same Arabic
    var low=' '+String(t||'').toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ')+' ',out=[],seen={};
    var put=function(en,ar){var e=String(en||'').replace(/^the\s+/i,'').replace(/\s*\([^)]*\)\s*/g,' ').trim(),k=e.toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();if(k.length<4||seen[k]||!/[؀-ۿ]/.test(ar||''))return;if(low.indexOf(' '+k+' ')<0)return;seen[k]=1;out.push(e+' = '+ar)};
    try{(window.COPTIC_TERMS||[]).forEach(function(x){if(out.length<30&&!x[2])put(x[1],x[0])})}catch(e){}
    try{var bn=window.BIBLE_NAMES||{};Object.keys(bn).forEach(function(a){if(out.length<30)put(bn[a],a)})}catch(e){}
    return out.length?'\n\nThe church\'s own Arabic for words in this sentence (use exactly these):\n'+out.join('\n'):'';
  }
  // v168: a Bible verse quoted in English is matched to its verse (English of the library) and the Van Dyck Arabic goes to the translator as a wording guide
  var ENX=null;
  function enW(s){return String(s||'').toLowerCase().replace(/[^a-z0-9' ]+/g,' ').split(' ').filter(function(w){return w.length>1&&!/^(the|and|of|to|a|in|that|is|for|he|it|you|his|was|be|with|as|on|not|but|i|my|me|we|they|them|this|will|are|have|has|had|so|by|from|at|or|an|all|who|which|your|our|their|him|her|she|there|then|no|if|do|did|shall|one|unto|said|also|were|been|into|what|when|even|us|out|up)$/.test(w)})}
  function enIndex(){
    if(ENX)return ENX;if(!window.BIBLE)return null;
    var e=[],idx={},df={};
    Object.keys(window.BIBLE).forEach(function(bk){var name=(window.BIBLE_BOOKS||{})[bk]||'';Object.keys(window.BIBLE[bk]).forEach(function(ch){window.BIBLE[bk][ch].forEach(function(v){var w=enW(v[2]);if(w.length<3)return;var id=e.length;e.push({ar:v[1],en:v[2],r:name+' '+ch+':'+v[0],w:w});var s={};w.forEach(function(x){if(s[x])return;s[x]=1;(idx[x]=idx[x]||[]).push(id);df[x]=(df[x]||0)+1})})})});
    var N=e.length;ENX={e:e,idx:idx,idf:function(x){return Math.log((N+1)/((df[x]||0)+1))}};return ENX;
  }
  function verseEA(src){
    try{var X=enIndex();if(!X)return null;var A=enW(src);if(A.length<5)return null;
      var hits={},seen={};A.forEach(function(w){if(seen[w])return;seen[w]=1;var ids=X.idx[w];if(!ids||ids.length>1500)return;var f=X.idf(w);ids.forEach(function(id){hits[id]=(hits[id]||0)+f})});
      var best=null,bs=0;Object.keys(hits).sort(function(a,b){return hits[b]-hits[a]}).slice(0,30).forEach(function(id){var v=X.e[id],set={},tot=0,got=0;v.w.forEach(function(x){set[x]=1});A.forEach(function(x){var f=X.idf(x);tot+=f;if(set[x])got+=f});var c=tot?got/tot:0,cov=v.w.filter(function(x){return A.indexOf(x)>=0}).length/v.w.length;if(c>=0.7&&cov>=0.5&&c+cov>bs){bs=c+cov;best=v}});
      return best}catch(e){return null}
  }
  // v175 (English to Arabic, step 2): fixed prayers. The opening prayer and the church's set prayers and responses (the liturgy book in liturgy.js, the same one
  // Arabic to English uses) are shown in their fixed Arabic wording at once, with no translator and no wait. A close but not exact match goes to the translator
  // as a wording guide only, the same way a Bible verse does. Counting is word by word (Lord have mercy said three times matches the line with it three times).
  var LITX=null,EA_OPEN_AR='بسم الآب والابن والروح القدس، الإله الواحد، آمين.',EA_OPEN_AR2='بسم الآب والابن والروح القدس، آمين.';
  function eaOpening(src){var t=String(src||'').trim();if(!/^\W*in the name of the father\b/i.test(t)||!/\bson\b/i.test(t)||!/\bholy (spirit|ghost)\b/i.test(t)||!/\bamen\W*$/i.test(t))return null;
    var rest=t.replace(/^\W*in the name of the father\b/i,'').replace(/\b(and|the|son|holy|spirit|ghost|one|god|amen)\b/gi,'').replace(/[^A-Za-z]+/g,'');if(rest.length>0)return null; /* only the prayer itself, nothing else said in the same sentence */
    return /\bone god\b/i.test(t)?EA_OPEN_AR:EA_OPEN_AR2}
  function litIndex(){
    if(LITX)return LITX;var L=window.COPTIC_LITURGY;if(!L||!L.length)return null;
    var e=[],idx={};L.forEach(function(p){var ar=String(p[0]||''),en=String(p[1]||'');if(!ar||!en||/[()\[\]\/…]|\.\.\.|&#|\d/.test(ar+en))return;var w=enW(en);if(w.length<2||w.length>40)return;var id=e.length;e.push({ar:ar.replace(/[ً-ْ]/g,''),en:en,w:w});var sn={};w.forEach(function(x){if(sn[x])return;sn[x]=1;(idx[x]=idx[x]||[]).push(id)})});
    LITX={e:e,idx:idx};return LITX}
  function litEA(src){ // {ar, exact} or null
    try{var X=litIndex();if(!X)return null;var A=enW(src);if(A.length<2)return null;
      var hits={},seen={};A.forEach(function(w){if(seen[w])return;seen[w]=1;(X.idx[w]||[]).forEach(function(id){hits[id]=(hits[id]||0)+1})});
      var best=null,bs=0;Object.keys(hits).sort(function(a,b){return hits[b]-hits[a]}).slice(0,40).forEach(function(id){var v=X.e[id],cnt={},got=0;v.w.forEach(function(x){cnt[x]=(cnt[x]||0)+1});A.forEach(function(x){if(cnt[x]){got++;cnt[x]--}});var c=got/A.length,cov=got/v.w.length;if(c+cov>bs){bs=c+cov;best={v:v,c:c,cov:cov}}});
      if(!best)return null;var rw=function(t){return String(t||'').split(/\s+/).filter(function(x){return /[A-Za-z]/.test(x)}).length},exact=best.c>=0.9&&best.cov>=0.9&&A.length>=2&&Math.abs(rw(src)-rw(best.v.en))<=1,guide=best.c>=0.7&&best.cov>=0.6&&A.length>=4;
      return exact||guide?{ar:best.v.ar,en:best.v.en,exact:exact}:null}catch(e){return null}
  }
  async function groqEA(src,prevItem,item,deadline){
    var ctxItems=lines.slice(-4).filter(function(l){return l!==item&&l.en&&l.dir==='ea'}).slice(-2);
    var notes=S.get('notes','');var vs=verseEA(src);if(vs)dbg('VERSE guide for the translator: '+vs.r);var lg=item&&item.litG;if(lg)dbg('PRAYER guide for the translator: '+lg.en.slice(0,60));
    var sys=SYS_EA+(lg?'\n\nThe speaker may be saying a church prayer. Its fixed Arabic wording is: '+lg.ar+'\nIf he is saying it, use this Arabic wording for the part he actually said, and nothing he did not say.':'')+(vs?'\n\nThe speaker may be quoting '+vs.r+'. Its Van Dyck Arabic is: '+vs.ar+'\nIf he is quoting it, use this Arabic wording for the part he actually said, and nothing he did not say.':'')+(sermonMemo?'\n\nWhat the talk is about so far: '+sermonMemo:'')+dateNote()+(readingTitle()?'\n\nToday\'s readings in the Coptic lectionary: '+readingTitle():'')+(SAINT_EN.test(src)?saintsToday():'')+glossEA(src)+(notes?'\n\nNotes from the church about today:\n'+notes:'')+'\n\nReply with JSON only: {"new":"..."}. "new" is the formal Arabic of the NEW sentence only.';
    var u=(ctxItems.length?'Earlier (context only, already on the screen):\n'+ctxItems.map(function(l){return l.ar+'\n→ '+l.en}).join('\n')+'\n\n':'')+'NEW sentence to translate:\n'+src+(item&&item.after?'\n\nRight AFTER the NEW sentence he goes on to say (context only: use it to understand the NEW sentence, and never translate it or put any of it in your answer):\n'+item.after:'');
    var res=await chatCall([{role:'system',content:sys},{role:'user',content:u}],400,0.2,false,deadline,null);
    var out=String(res.text||'');lastModel=res.model;
    var m=out.match(/\{[\s\S]*\}/);if(m){try{var o=JSON.parse(m[0]);if(o&&typeof o.new==='string')return o.new.trim()}catch(e){}}
    var m2=/"new"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(out);if(m2)return m2[1].replace(/\\"/g,'"').trim();
    return out.replace(/^\{[\s\S]*"new"\s*:\s*"/,'').replace(/"\s*\}\s*$/,'').trim();
  }
  function ovlEA(a,b){ // how many words at the start of b repeat the end of a (Arabic-aware; 4 or more counts)
    var f=function(s){return String(s||'').trim().split(/\s+/).map(function(w){return w.replace(/[ً-ْـ]/g,'').replace(/[^؀-ۿa-z0-9]+/gi,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')}).filter(Boolean)},A=f(a),B=f(b);
    for(var k=Math.min(A.length,B.length-1,30);k>=4;k--){var ok=true;for(var i=0;i<k;i++){if(A[A.length-k+i]!==B[i]){ok=false;break}}if(ok)return k}
    return 0;
  }
  function onFinalEA(src){
    src=String(src||'').trim();if(!src)return;
    var item={first:sessFirst&&!(sessFirst=false),rep:!!replayEl,dir:'ea',ar:src,en:'',t0:Date.now(),tCut:curCut,tSpeak:curSpeechStart,tLive:liveFirstAt,pos:curPos};
    lines.push(item);try{arEl.textContent=src}catch(e){}render();
    var fx=eaOpening(src),lt=fx?null:litEA(src);
    if(fx||(lt&&lt.exact)){var pf=lines[lines.length-2],out=fx||lt.ar; /* v175: a fixed prayer is shown in its fixed Arabic at once */
      if(pf&&pf!==item&&pf.fixed&&pf.en===out&&Date.now()-(pf.t0||0)<20000&&!/(mercy|amen)/i.test(src)){lines.splice(lines.indexOf(item),1);dbg('FIXED prayer already on the screen, not shown twice');render();return}
      item.en=out;item.fixed=true;item.prayer=true;item.t1=Date.now();dbg('FIXED prayer shown in its Arabic wording'+spk(item)+': '+out.slice(0,60));render();return}
    if(lt)item.litG=lt;
    var prevItem=lines[lines.length-2];
    qDepth++;var laneN=laneI++%LANES.length;
    LANES[laneN]=LANES[laneN].then(function(){
      var once=function(){if(Date.now()-item.t0>45000){var se=new Error('more than 45 s old after an outage or a slow translator');se.stale=true;return Promise.reject(se)}
        return (S.get('think','ahead')==='ahead'&&item.after===undefined?waitAhead(item):Promise.resolve(item.after||'')).then(function(a){item.after=a||'';if(item.after)dbg('AHEAD '+item.after.slice(0,70));return groqEA(src,prevItem,item,Date.now()+(tryN?10000:6000)) /* v178 */})};
      var tryN=0,again=function(e){if(!running||e.stale||e.kind==='credit'||e.kind==='key'||/stopped|no translator/.test(e.message))throw e;tryN++;if(tryN>6||Date.now()-item.t0>30000)throw e;dbg('TRANSLATE hiccup ('+e.message+'), trying the same sentence again (try '+(tryN+1)+')');if(tryN===2)serviceDown('claudenet',navigator.onLine===false?'TRANSLATION PAUSED: no internet on this device.':'TRANSLATION PAUSED: Claude is not answering. Sentences are kept and shown when it returns.');return new Promise(function(x){setTimeout(x,Math.min(2500*tryN,6000))}).then(once).catch(again)};
      return once().catch(again);
    }).then(function(out){
      out=String(out||'').trim();dbg('TRANSLATED '+((Date.now()-item.t0)/1000).toFixed(1)+'s'+spk(item)+' ['+(lastModel||'?')+'] to Arabic: '+out.slice(0,70));
      if(!out||!/[؀-ۿ]/.test(out)||/^\s*(""|\[.*\])\s*$/.test(out)){var i=lines.indexOf(item);if(i>-1)lines.splice(i,1);render();dbg('SENTENCE dropped: the translator returned no Arabic for it');try{MISSED.push({ar:String(src).slice(0,4000),why:'the translator returned no Arabic'})}catch(x){}return}
      var ix=lines.indexOf(item),pv=ix>0?lines[ix-1]:null;
      if(pv&&pv.en){var k=ovlEA(pv.en,out);if(k){out=out.split(/\s+/).slice(k).join(' ');dbg('TRANSLATED: dropped '+k+' words repeated from the line before')}}
      item.en=out;item.ai=true;item.t1=Date.now();render();if(++memoCount%8===0)updateMemo();
    }).catch(function(e){var i=lines.indexOf(item);if(i>-1)lines.splice(i,1);render();
      dbg('SENTENCE not translated ('+String(e&&e.message||e).slice(0,120)+')');try{MISSED.push({ar:String(src).slice(0,4000),why:String(e&&e.message||e).slice(0,160)})}catch(x){}
      if(e.stale||e.kind==='credit'||e.kind==='key'||/stopped/.test(e.message))return;
      serviceDown('claudenet',/no translator/.test(e.message)?'TRANSLATION STOPPED: no translator is set up on this device.':navigator.onLine===false?'TRANSLATION PAUSED: no internet on this device.':'TRANSLATION PROBLEM: Claude did not answer ('+String(e.message||'').slice(0,80)+'). It keeps trying with the next sentence.')})
    .then(function(){qDepth=Math.max(0,qDepth-1)});
  }

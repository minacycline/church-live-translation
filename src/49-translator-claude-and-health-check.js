  function serviceDown(key,msg){ // one clear message, shown on the screen even during the service, at most once a minute per problem
    dbg('DOWN '+msg);problemText=msg;problemAt=Date.now();try{var d=$('dot');d&&d.classList.add('warn')}catch(e){}
    if(downAt[key]&&Date.now()-downAt[key]<60000)return;downAt[key]=Date.now();
    setStatus(msg);
    // v99: while the service is running the congregation sees one calm line; the owner (unlocked) and the small dot keep the full reason
    var calm=typeof running!=='undefined'&&running&&!document.body.classList.contains('admin');
    showAlert(calm?(/STOPPED|LIMIT/.test(msg)?'Translation is not available right now.':'Translation paused. It will return shortly.'):msg+'\n(tap to hide)',false,0,true);
    try{var al=$('alert');al.dataset.k=key;al.classList.toggle('calm',calm)}catch(e){}
  }
  function alertClear(key){try{var al=$('alert');if(al&&al.style.display!=='none'&&al.dataset.k===key){showAlert('');al.dataset.k=''}delete downAt[key]}catch(e){}}
  // v99: the church server stops the day at its limit; the app then stops listening and says so, instead of retrying all day
  var limitTold=false,MISSED=[]; // MISSED: sentences that were heard but never reached the screen; they go in the report
  function limitHit(m){if(limitTold)return;limitTold=true;dbg('DAILY LIMIT '+m);serviceDown('limit','DAILY LIMIT REACHED: '+String(m||'the church server reached its limit for today').replace(/^Daily limit reached:\s*/i,'').slice(0,160));setTimeout(function(){try{if(running)stop()}catch(e){}try{showAlert(problemText+'\n(tap to hide)',false,0,true)}catch(e){}},300)}
  function aiOK(){return NO_BACKUP?(claudeReady()&&Date.now()>claudeBlockedUntil):(!!S.get('groqKey','')&&Date.now()>groqBlockedUntil)}
  var CLAUDE_MODEL='claude-haiku-5-5',claudeBlockedUntil=0,claudeUse={req:0,inTok:0,outTok:0};
  // v181: Mina 2026-12-12 asked to use both models: Haiku translates every sentence; a risky one (a word it could not understand or had to guess, a word with two meanings that
  // has fooled it before, English that comes out hostile, a name it changed) gets a second look from Sonnet, whose wording is shown. Since v185 on both links (Mina 2026-12-12); the church server allows Sonnet on both.
  var SONNET_MODEL='claude-sonnet-5-5',sonnetUse={req:0,inTok:0,outTok:0},SONNET_FORCE=false;
  var TRICKY_AR='شافاك شفاك شافك شفاه شافعنا شفيعنا شفاعه شفاعتهم القديمه عالميه عالمي حفظوهم ادينا بقالنا'.split(' ');
  function sonnetOn(){return SONNET_FORCE||(typeof DIR==='undefined'||DIR!=='ea')&&S.get('sonnet','on')!=='off'} // v185: Mina 2026-12-12 "Make it on church link": Sonnet as a backup with a few seconds at most, on both links (Arabic to English)
  function riskWhy(ar,en,o,named){var w=[],n=normAr(ar).split(' ');
    if(Array.isArray(o.unknown)&&o.unknown.length)w.push('a word it could not understand');
    if(Array.isArray(o.fixes)&&o.fixes.length)w.push('a word it had to guess');
    if(named)w.push('a name it changed');
    var tw=n.filter(function(x){return TRICKY_AR.indexOf(x)>=0||TRICKY_AR.indexOf(x.replace(/^[وف]/,''))>=0});if(tw.length)w.push('a word with two meanings ('+tw[0]+')');
    if(/\b(hate|hated|hates|hating|curse|cursed|damn|kill|killed|stupid|idiot|fool|shut up|go away|get out)\b/i.test(en)&&!/\b(hate|curse|kill|fool)\b/i.test(String((typeof sermonMemo!=='undefined'&&sermonMemo)||'')))w.push('English that sounds hostile');
    return w}
  function arTricky(ar){var n=normAr(ar).split(' ');return n.filter(function(x){return TRICKY_AR.indexOf(x)>=0||TRICKY_AR.indexOf(x.replace(/^[وف]/,''))>=0})[0]||''}
  // v182: one Sonnet request. first = Haiku's English when Sonnet is asked after Haiku (null when both start together); ms = the most Sonnet may take before Haiku's line is kept
  // v186: Mina 2026-12-13 06:40: "شهر آآ مليان" (a month full) came out as "the month of Midian" from Haiku and "the month of Kiahk" from Sonnet: both swapped a plain word for a name. Sonnet is told to translate plain words as they are, never to bring in a name, feast or topic that is not in the sentence, and is told which words the first model swapped although they are ordinary words
  var SONNET_PLAIN=' Read every Arabic word of the NEW sentence as it is first: when a word is an ordinary Arabic or Egyptian word, translate that ordinary meaning, even if the first translation turned it into a name. Never bring in a name, feast, month or topic that is not in the NEW sentence, even if it came up earlier.';
  function plainSwaps(o){var out=[];try{(o&&Array.isArray(o.fixes)?o.fixes:[]).forEach(function(fx){if(Array.isArray(fx)&&fx.length===2){var h=fixKey(String(fx[0])).split(' ');if(h.length&&!h.some(function(w){return oddWord(w)}))out.push(String(fx[0]))}})}catch(e){}return out}
  async function sonnetAsk(msgs,first,why,ms,plain){var t0=Date.now(),m2=msgs.map(function(x){return {role:x.role,content:x.content}});
    var pl=SONNET_PLAIN+(plain&&plain.length?' The first translation changed '+plain.map(function(w){return '"'+w+'"'}).join(', ')+' although '+(plain.length>1?'they are ordinary words':'it is an ordinary word')+': translate '+(plain.length>1?'them':'it')+' as said.':'');
    m2[m2.length-1].content+=first?'\n\nA faster model already translated the NEW sentence as: "'+first.replace(/"/g,"'")+'". It is flagged for a second look because of '+why.join(', ')+'. Translate the NEW sentence yourself, carefully, with the rules above: keep the first translation where it is right, correct what is wrong, and leave out words that were plainly misheard rather than guess.'+pl+' Reply with JSON only: {"new":"..."}':'\n\nThis sentence holds a word with two meanings ('+why.join(', ')+'). Translate the NEW sentence carefully with the rules above, and leave out words that were plainly misheard rather than guess.'+pl+' Reply with JSON only: {"new":"..."}';
    var r=await claudeCall(m2,300,0.2,ms,null,SONNET_MODEL);var mm=String(r.text||'').match(/\{[\s\S]*\}/),nw='';if(mm){try{var oo=JSON.parse(mm[0]);if(oo&&typeof oo.new==='string')nw=oo.new.trim()}catch(e){}}
    var u=r.usage||{};return {nw:nw,s:((Date.now()-t0)/1000).toFixed(1),tk:(u.input_tokens||0)+'/'+(u.output_tokens||0)+' tokens'}}
  var SONNET_FREE='I God Lord Christ Jesus Holy Spirit Father Son Church Amen Saint St Our Your His He Him Christian Christians Bible Gospel Psalm Lady Virgin Mary'.split(' ');
  function sonnetAdds(en,nw,msgs,plain){ // v186: when the first model swapped an ordinary word, a capitalised word Sonnet brings in from the earlier sentences (not in Haiku's line) is the topic carried over, not what was said
    if(!plain||!plain.length)return [];var ctx=(msgs||[]).map(function(m){return String(m.content||'')}).join(' ').toLowerCase(),low=String(en).toLowerCase();
    return String(nw).split(/[^A-Za-z]+/).filter(function(w){return w&&/^[A-Z]/.test(w)&&SONNET_FREE.indexOf(w)<0&&low.indexOf(w.toLowerCase())<0&&ctx.indexOf(w.toLowerCase())>=0})}
  function sonnetOk(en,nw){var a=en.split(/\s+/).length,b=nw.split(/\s+/).length;return !!nw&&!AR.test(nw)&&b<=a*2+4&&b>=Math.max(1,a*0.4-2)}
  var SONNET_CAP=2500,SONNET_WAIT=1500; // v182: Mina 2026-12-12 worried about speed: Sonnet asked after Haiku gets 2.5 s at most; Sonnet started together with Haiku gets 1.5 s more once Haiku is done; otherwise Haiku's line shows
  async function secondLook(ar,en,o,msgs,deadline,named,early){
    if(!sonnetOn()||!en)return en;
    if(early){var t1=Date.now(),res=await Promise.race([early.p.then(function(x){return x},function(e){return {err:e}}),new Promise(function(r){setTimeout(function(){r(null)},SONNET_WAIT)})]);
      if(!res){dbg('SONNET (started with Haiku: '+early.why+') not back '+(SONNET_WAIT/1000)+' s after Haiku, Haiku kept');return en}
      if(res.err||!sonnetOk(en,res.nw)){dbg('SONNET (started with Haiku: '+early.why+') '+(res.err?'failed':'unusable')+', Haiku kept');return en}
      dbg('SONNET (started with Haiku: '+early.why+') '+(res.nw===en?'same as Haiku':'changed it')+', '+res.s+' s in all, waited '+((Date.now()-t1)/1000).toFixed(1)+' s after Haiku, '+res.tk+(res.nw===en?'':': '+en.slice(0,80)+' -> '+res.nw.slice(0,80)));return res.nw}
    var why=riskWhy(ar,en,o,named);if(!why.length)return en;
    if(deadline&&Date.now()+SONNET_CAP+500>deadline){dbg('SONNET skipped (no time left): '+why.join(', '));return en}
    var plain=plainSwaps(o);if(plain.length)dbg('SONNET told these are ordinary words: '+plain.join(', '));
    try{var r=await sonnetAsk(msgs,en,why,SONNET_CAP,plain);
      if(!sonnetOk(en,r.nw)){dbg('SONNET second look ('+why.join(', ')+') unusable, Haiku kept, '+r.s+' s, '+r.tk);return en}
      var addw=sonnetAdds(en,r.nw,msgs,plain);if(addw.length&&r.nw!==en){dbg('SONNET second look ('+why.join(', ')+') brought in '+addw.join(', ')+' from the earlier sentences in place of an ordinary word, Haiku kept, '+r.s+' s: '+r.nw.slice(0,80));return en}
      dbg('SONNET second look ('+why.join(', ')+') '+(r.nw===en?'kept the same':'changed it')+' in '+r.s+' s, '+r.tk+(r.nw===en?'':': '+en.slice(0,80)+' -> '+r.nw.slice(0,80)));return r.nw}
    catch(e){dbg('SONNET second look '+(/abort/i.test(String(e&&(e.name||e.message)))?'took over '+(SONNET_CAP/1000)+' s':'failed ('+String(e&&e.message||e).slice(0,60)+')')+', Haiku kept');return en}
  }

  function claudeReady(){return !!S.get('claudeKey','')||!!CLAUDE_PROXY}
  // v94: the Soniox key lives on the church server too. Each time the app opens the live line it asks the server for a short-lived Soniox key,
  // so no device needs a key pasted. A key pasted on a device in the past is used only if the server cannot give one.
  function sxHaveKey(){return !!CLAUDE_PROXY||!!S.get('sonioxKey','')}
  // v193 (Mina 2026-12-20: every start took about 20 s on the church Wi-Fi): the short-lived hearing key is asked for on the start screen, as soon as the microphone is open, so Start does not wait for a slow church server
  var SXPRE=null;
  function sxPrefetch(){try{if(!CLAUDE_PROXY||running)return;if(SXPRE&&!SXPRE.err&&Date.now()-SXPRE.t<40000)return;var o={t:Date.now()};SXPRE=o;
    o.p=sxKeyFetch().then(function(k){o.k=k;o.ok=Date.now();try{dbg('KEY for the hearing ready on the start screen in '+((o.ok-o.t)/1000).toFixed(1)+' s')}catch(e){}},function(e){o.err=e});
    clearTimeout(sxPrefetch.tm);sxPrefetch.tm=setTimeout(function(){if(!running&&typeof PREMIC!=='undefined'&&PREMIC.st)sxPrefetch()},45000)}catch(e){}}
  async function sxKey(){
    var o=SXPRE;SXPRE=null;
    if(o&&!o.err&&!o.k&&Date.now()-o.t<15000){try{await o.p}catch(e){}} // still on its way: wait for it rather than send a second slow request
    if(o&&o.k&&Date.now()-o.ok<45000){dbg('KEY taken from the start screen: no wait');return o.k}
    return sxKeyFetch();
  }
  async function sxKeyFetch(){
    if(!CLAUDE_PROXY)return S.get('sonioxKey','');
    var r,j=null;try{var kc=typeof AbortController!=='undefined'?new AbortController():null,kt=setTimeout(function(){try{kc&&kc.abort()}catch(x){}},6000);try{r=await fetch(CLAUDE_PROXY+'/soniox-key?d='+devId()+'&ns='+CFG_NS,{method:'POST',signal:kc?kc.signal:undefined})}finally{clearTimeout(kt)}}catch(e){if(S.get('sonioxKey',''))return S.get('sonioxKey','');var ne=new Error('cannot reach the church server');ne.net=true;throw ne}
    try{j=await r.json()}catch(e){}
    if(r.ok&&j&&j.api_key)return j.api_key;
    if(j&&j.error&&j.error.type==='daily_limit'){limitHit(j.error.message);var lm=new Error('daily limit');lm.limit=true;throw lm}
    if(j&&j.error&&/^device_/.test(j.error.type||'')){devDenied(j.error.type);var dn=new Error('device not allowed');dn.limit=true;throw dn}
    if(S.get('sonioxKey',''))return S.get('sonioxKey','');
    var m=(j&&((j.error&&j.error.message)||j.error_message||j.message))||('server answered '+r.status);var er=new Error(String(m).slice(0,120));er.status=r.status;throw er
  }
  function useClaude(){return S.get('translator',CLAUDE_PROXY?'claude':'groq')==='claude'&&claudeReady()&&Date.now()>claudeBlockedUntil}
  // v178: the answer can arrive as a stream, so the sentence is ready before the rest of the answer (the look back at the previous sentence) has been written
  async function claudeStream(r,onPartial){
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='',text='',u={input_tokens:0,output_tokens:0},end=false;
    while(true){var ch=await rd.read();if(ch.done)break;buf+=dec.decode(ch.value,{stream:true});var parts=buf.split('\n');buf=parts.pop();var grew=false;
      for(var i=0;i<parts.length;i++){var ln=parts[i].trim();if(ln.indexOf('data:')!==0)continue;var o=null;try{o=JSON.parse(ln.slice(5))}catch(e){continue}
        if(o.type==='content_block_delta'&&o.delta&&typeof o.delta.text==='string'){text+=o.delta.text;grew=true}
        else if(o.type==='message_start'&&o.message&&o.message.usage)u.input_tokens=o.message.usage.input_tokens||0;
        else if(o.type==='message_delta'&&o.usage)u.output_tokens=o.usage.output_tokens||0;
        else if(o.type==='message_stop')end=true;
        else if(o.type==='error'){var se=new Error('Claude '+String((o.error&&o.error.message)||'stream error').slice(0,120));se.kind='busy';throw se}}
      if(grew)try{onPartial(text)}catch(e){}}
    if(!end){var ce=new Error('Claude answer was cut off on the way');ce.kind='busy';throw ce}
    return {text:text,usage:u};
  }
  async function claudeCall(msgs,maxTok,temp,ms,onPartial,model){ // v181: model = a second, stronger model for one request (the church server allows it on the test link only)
    var sys=msgs.filter(function(m){return m.role==='system'}).map(function(m){return m.content}).join('\n\n'),conv=msgs.filter(function(m){return m.role!=='system'}).map(function(m){return {role:m.role==='assistant'?'assistant':'user',content:String(m.content)}});
    if(!conv.length||conv[0].role!=='user')conv.unshift({role:'user',content:'Translate.'});
    var body={model:model||CLAUDE_MODEL,max_tokens:Math.max(64,maxTok||300),messages:conv};if(sys)body.system=sys; /* claude-haiku-5-5 refuses a temperature setting */
    var ownKey=S.get('claudeKey',''),st=!!onPartial&&typeof TextDecoder!=='undefined';if(st)body.stream=true;
    // v178: one timer for the whole call, the answer's body included (before, the timer stopped once the first bytes arrived, so a body that stalled half way could hang)
    var ac=typeof AbortController!=='undefined'?new AbortController():null,tm=setTimeout(function(){try{ac&&ac.abort()}catch(e){}},ms||12000),sg=ac?ac.signal:undefined;
    try{
    var r=ownKey?await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':ownKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body),signal:sg}):await fetch(CLAUDE_PROXY+'/?d='+devId()+'&ns='+CFG_NS,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:sg});
    if(!r.ok){var em='',et='';try{var ej=await r.json();em=(ej.error&&ej.error.message)||'';et=(ej.error&&ej.error.type)||''}catch(e){}
      if(et==='rate_limit')dbg('RATE LIMIT the church server refused a request: too many in one minute');
      if(et==='daily_limit'){claudeBlockedUntil=Date.now()+3600000;limitHit(em);var le=new Error('Claude is stopped (daily limit)');le.kind='credit';throw le}
      if(/^device_/.test(et)){claudeBlockedUntil=Date.now()+60000;devDenied(et);var de=new Error('This device is not allowed');de.kind='credit';throw de}
      var credit=/credit|balance|billing|payment/i.test(em)||r.status===402,keyBad=r.status===401||r.status===403||/key is not set/i.test(em);
      if(credit||keyBad){claudeBlockedUntil=Date.now()+(NO_BACKUP?20000:600000);
        if(NO_BACKUP)serviceDown('claude',credit?'TRANSLATION STOPPED: the Claude account is out of credit. Add credit at platform.claude.com (Billing), then press Restart.':'TRANSLATION STOPPED: the Claude key on the church server was refused. A new key is needed.');
        else{problemText='Claude: '+(credit?'the credit balance is too low':'the key was not accepted')+'. Groq is translating instead.';problemAt=Date.now();var d=$('dot');d&&d.classList.add('warn')}}
      var er=new Error('Claude '+r.status+(em?': '+em.slice(0,120):''));er.kind=credit?'credit':keyBad?'key':(r.status===429||r.status>=500)?'busy':'other';throw er}
    var j,txt;
    if(st&&r.body&&r.body.getReader&&/text\/event-stream/.test(r.headers.get('content-type')||'')){var sr=await claudeStream(r,onPartial);j={usage:sr.usage};txt=cleanLLM(sr.text)}
    else{j=await r.json();txt=cleanLLM(((j.content||[]).filter(function(c){return c.type==='text'}).map(function(c){return c.text}).join('')))} // a server that does not stream answers the old way
    }finally{clearTimeout(tm)}
    alertClear('claudenet');
    if(j.usage){claudeUse.req++;claudeUse.inTok+=j.usage.input_tokens||0;claudeUse.outTok+=j.usage.output_tokens||0;if(model){sonnetUse.req++;sonnetUse.inTok+=j.usage.input_tokens||0;sonnetUse.outTok+=j.usage.output_tokens||0}}
    if(!txt)throw new Error('Claude answered with nothing');
    return {text:txt,model:model||CLAUDE_MODEL,usage:j.usage||null};
  }
  async function chatCall(msgs,maxTok,temp,preferFast,deadline,onPartial){ // returns {text, model}; tries other models when one is busy or gone
    if(NO_BACKUP){ // Claude only: no Groq, ever
      if(!claudeReady())throw new Error('no translator');
      if(Date.now()<claudeBlockedUntil)throw new Error('Claude is stopped (credit or key)');
      var cr0=await claudeCall(msgs,maxTok,temp,deadline?Math.max(4000,Math.min(15000,deadline-Date.now())):12000,onPartial);if(onPartial)try{onPartial(cr0.text)}catch(e){}return cr0}
    if(useClaude()&&(!preferFast||!S.get('groqKey',''))){
      try{var cr=await claudeCall(msgs,maxTok,temp,deadline?Math.max(4000,Math.min(15000,deadline-Date.now())):12000);if(onPartial)try{onPartial(cr.text)}catch(e){}return cr}
      catch(e){dbg('CLAUDE '+e.message+': Groq translates this one');if(!S.get('groqKey',''))throw e}
    }
    var kind=preferFast?'q':'c',est0=estTokens(msgs,maxTok+(preferFast?150:250)),std=(kind==='c'&&maxTok===340)||(kind==='q'&&maxTok===200),est=std&&AVGT[kind]?Math.min(est0,Math.round(Math.max(AVGT[kind]*1.25,est0*0.5))):est0,tried={},waited=0; // budget each request by what such requests really cost, once Groq has told us
    for(var k=0;k<6;k++){
      var m=pickModel(est,preferFast);
      if(!m&&deadline&&waited<2){var w=nextFree(est);if(w>0&&Date.now()+w+1500<=deadline){waited++;dbg('PACING: waiting '+(w/1000).toFixed(1)+'s for a model');await new Promise(function(r){setTimeout(r,w+300)});continue}}
      if(!m||tried[m])break;tried[m]=1;
      var r=await fetchR('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+S.get('groqKey','')},body:chatBody(m,msgs,maxTok,temp,!!onPartial)});
      await chatProblem(r,m);
      if(r.status===429){coolDown(m,r);continue}
      if(r.status===401||r.status===403){groqBlockedUntil=Date.now()+3600000;keyRejected();throw new Error('key not accepted, check it in Settings')}
      if(r.status===404||BAD[m])continue;
      if(r.status===400&&!REASON_OK){r=await fetchR('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+S.get('groqKey','')},body:chatBody(m,msgs,maxTok,temp)})}
      if(!r.ok){var em='';try{em=((await r.json()).error||{}).message||''}catch(e){}if(r.status>=500)continue;throw new Error(em||('HTTP '+r.status))}
      var txt;
      if(onPartial&&r.body&&r.headers.get('content-type')&&/text\/event-stream/.test(r.headers.get('content-type'))){var st=await readStream(r,onPartial);noteUse(m,st.tokens||est);if(st.tokens&&std)AVGT[kind]=AVGT[kind]?AVGT[kind]*0.8+st.tokens*0.2:st.tokens;txt=cleanLLM(st.text)}
      else{var j=await r.json();var ut=j.usage&&j.usage.total_tokens;noteUse(m,ut||est);if(ut&&std)AVGT[kind]=AVGT[kind]?AVGT[kind]*0.8+ut*0.2:ut;txt=cleanLLM(j.choices[0].message.content)}
      if(txt)return {text:txt,model:m};
    }
    throw new Error('rate limit (all free models busy this minute)');
  }
  async function readStream(r,onPartial){ // Groq streams the answer as server-sent events; show the words as they arrive
    var rd=r.body.getReader(),dec=new TextDecoder(),buf='',text='',tokens=0,last=0;
    while(true){var ch=await rd.read();if(ch.done)break;buf+=dec.decode(ch.value,{stream:true});var parts=buf.split('\n');buf=parts.pop();
      for(var i=0;i<parts.length;i++){var ln=parts[i].trim();if(ln.indexOf('data:')!==0)continue;var dj=ln.slice(5).trim();if(dj==='[DONE]')continue;
        try{var o=JSON.parse(dj);var d=o.choices&&o.choices[0]&&o.choices[0].delta;if(d&&d.content)text+=d.content;if(o.usage&&o.usage.total_tokens)tokens=o.usage.total_tokens;if(o.x_groq&&o.x_groq.usage&&o.x_groq.usage.total_tokens)tokens=o.x_groq.usage.total_tokens}catch(e){}}
      if(text.length-last>=6){last=text.length;try{onPartial(text)}catch(e){}}}
    return {text:text,tokens:tokens};
  }
  function chatBody(model,messages,maxTok,temp,stream){ // reasoning models need a small reasoning budget so answers come back fast
    var b={model:model,temperature:temp,max_tokens:maxTok,messages:messages};if(stream){b.stream=true;b.stream_options={include_usage:true}}
    if(!REASON_OK){}
    else if(/gpt-oss/.test(model)){b.reasoning_effort='low';b.include_reasoning=false;b.max_tokens=maxTok+400}
    else if(/qwen3/.test(model)){b.reasoning_effort='none';b.max_tokens=maxTok}
    return JSON.stringify(b);
  }
  function showAlert(msg,ok,ms,force){
    var a=$('alert');if(!a)return;if(!msg){a.style.display='none';return}
    if(running&&!force){problemText=msg.replace(/\n\(tap to hide\)/,'');problemAt=Date.now();var d=$('dot');d&&d.classList.add('warn');return} // the congregation is watching: no banners
    a.textContent=msg;a.className=ok?'ok':'';a.dataset.k='';a.style.display='block';if(ms)setTimeout(function(){if(a.textContent===msg)a.style.display='none'},ms)
  }
  setTimeout(function(){var d=$('dot');if(d)d.onclick=function(){showAlert(problemText?('Last problem: '+problemText+'\n(tap to hide)'):'No problems.\n(tap to hide)',!problemText,7000,true)}},0);
  $('alert').onclick=function(){showAlert('')};
  // Checks every outside service the app depends on and says plainly what is wrong. Runs at Start and from Settings.
  async function healthCheck(full){
    if(NO_BACKUP){var out=[];
      if(!claudeReady())out.push({n:'Translator',ok:false,m:'No translator set up on this device.'});
      else{claudeBlockedUntil=0;try{var c1=await claudeCall([{role:'user',content:'Translate to English, answer with the English only: الرب راعي'}],40,0,12000);out.push({n:'Claude translator',ok:true,m:CLAUDE_MODEL+' works ("'+c1.text.slice(0,40)+'")'})}catch(e){out.push({n:'Claude translator',ok:false,m:e.kind==='credit'?'OUT OF CREDIT. Add credit at platform.claude.com.':e.message})}}
      if(!sxHaveKey())out.push({n:'Soniox hearing',ok:false,m:'No Soniox key on this device. Paste it in Settings.'});
      else if(full){var s1=await sxCheck();out.push({n:'Soniox hearing',ok:s1[0],m:s1[1]+(s1[0]?'':' (no backup hearing)')})}
      else out.push({n:'Soniox hearing',ok:true,m:'key saved'});
      return out}
    var res=[],key=S.get('groqKey','');
    if(!key){res.push({n:'Groq key',ok:false,m:'No key on this device. Paste it in Settings.'});return res}
    var ids=[];
    try{
      var r=await fetchT('https://api.groq.com/openai/v1/models',{headers:{'authorization':'Bearer '+key}},8000);
      if(r.status===401||r.status===403)keyRejected();
      if(r.status===401||r.status===403)res.push({n:'Groq key',ok:false,m:'Groq does not accept this key (it may be wrong or deleted). Make a new one at console.groq.com/keys.'});
      else if(!r.ok)res.push({n:'Groq',ok:false,m:'Groq answered with an error ('+r.status+'). Try again in a minute.'});
      else{res.push({n:'Groq key',ok:true,m:'accepted'});ids=((await r.json()).data||[]).map(function(m){return m.id})}
    }catch(e){res.push({n:'Internet',ok:false,m:'Cannot reach Groq. Check the Wi-Fi or cellular signal.'});return res}
    if(!ids.length)return res;
    await loadModels();
    res.push({n:'Hearing model',ok:ids.indexOf(MODELS.asr)>=0,m:MODELS.asr+(ids.indexOf(MODELS.asr)>=0?'':' is not available to this key')});
    if(full&&claudeReady()){claudeBlockedUntil=0;try{var ck=await claudeCall([{role:'user',content:'Translate to English, answer with the English only: الرب راعي'}],40,0,12000);res.push({n:'Claude translator',ok:true,m:CLAUDE_MODEL+' works ("'+ck.text.slice(0,40)+'")'+(S.get('translator',CLAUDE_PROXY?'claude':'groq')==='claude'?'':'. Choose Claude Haiku as the translator to use it.')})}catch(e){res.push({n:'Claude translator',ok:false,m:e.message+'. Groq is used instead.'})}}
    if(full&&sxHaveKey()){var sc=await sxCheck();res.push({n:'Soniox streaming',ok:sc[0],m:sc[1]+(sc[0]?'':'. Whisper is used instead.')})}
    if(full&&S.get('deepgramKey','')){var dc=await dgCheck();res.push({n:'Deepgram streaming',ok:dc[0],m:dc[1]+(dc[0]?'':'. Whisper is used instead.')})}
    if(full&&S.get('cohereKey','')){try{cohereBlockedUntil=0;await cohereHear(wavBlob(new Float32Array(16000)),12000);res.push({n:'Cohere hearing',ok:true,m:COHERE_MODEL+' answers from this device'})}catch(e){res.push({n:'Cohere hearing',ok:false,m:e.message+'. Whisper is used instead.'})}}
    for(var k=0;k<2;k++){
      var model=k?MODELS.fast:MODELS.chat,label=k?'Quick translator':'Careful translator';
      try{
        var rr=await fetchT('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json','authorization':'Bearer '+key},body:chatBody(model,[{role:'user',content:'Translate to English, answer with the English only: الرب راعي'}],40,0)},12000);
        await chatProblem(rr,model);
        if(!rr.ok){var em='';try{em=((await rr.json()).error||{}).message||''}catch(e){}res.push({n:label,ok:false,m:model+' failed: '+(em||rr.status)});continue}
        var ans=cleanLLM((await rr.json()).choices[0].message.content);
        res.push({n:label,ok:!!ans,m:model+(ans?' works ("'+ans.slice(0,40)+'")':' answered with nothing')});
      }catch(e){res.push({n:label,ok:false,m:model+' did not answer in time'})}
    }
    return res;
  }
  async function healthAtStart(){
    var res=await healthCheck(),bad=res.filter(function(x){return !x.ok});
    dbg('HEALTH '+res.map(function(x){return x.n+':'+(x.ok?'ok':'FAIL '+x.m)}).join(' | '));
    // v194 (Mina 2026-12-20: a PROBLEM banner at the top on a slow start "almost led me to believe it wasn't working"; it was the start-up check timing out on weak Wi-Fi while everything then worked). A check that only failed to reach the internet shows nothing: if the translator really fails, the normal calm notice appears. Only a real problem (credit, key, limit) is shown, and the full text only on the admin page.
    var real=bad.filter(function(x){return !/Load failed|Failed to fetch|did not answer|timed? ?out|network|abort|NetworkError|cannot reach/i.test(x.m||'')});
    if(bad.length&&!real.length){dbg('HEALTH slow network at start: not shown on screen, the real translations decide');return}
    if(real.length&&running)showAlert(document.body.classList.contains('admin')?'PROBLEM: '+real.map(function(x){return x.n+' - '+x.m}).join('\n')+'\n(tap to hide)':'Translation is not available right now.',false,0,true);
  }
  // does the web address hold a newer version of the app than the one on screen?
  async function updateCheck(){
    try{
      var cur=(document.querySelector('meta[name=build]')||{}).content;if(!cur)return;
      var r=await fetch(location.pathname+'?c='+Date.now(),{cache:'no-store'}),h=await r.text(),m=/name="build" content="([^"]+)"/.exec(h);
      if(m&&m[1]!==cur&&!running&&!VIEW.on){var seen='';try{seen=sessionStorage.getItem('upd')||''}catch(e){}if(seen!==m[1]){try{sessionStorage.setItem('upd',m[1])}catch(e){}location.replace(location.pathname+'?v='+Date.now());return}showAlert('A newer version is ready. TAP HERE to update.',true);$('alert').onclick=function(){$('alert').onclick=function(){showAlert('')};location.replace(location.pathname+'?v='+Date.now())}}
    }catch(e){}
  }
  async function fetchR(url,opts,ms){
    try{var r=await fetchT(url,opts,ms);if(r.status<500)return r;dbg('RETRY after server '+r.status)}
    catch(e){dbg('RETRY after '+(e.name||'error'))}
    await new Promise(function(x){setTimeout(x,1200)});
    return fetchT(url,opts,ms);
  }
  function fetchT(url,opts,ms){ // a call that never answers must not freeze everything behind it
    var c=typeof AbortController!=='undefined'?new AbortController():null,tm=setTimeout(function(){try{c&&c.abort()}catch(e){}},ms||12000);
    opts=opts||{};if(c)opts.signal=c.signal;
    return fetch(url,opts).then(function(r){clearTimeout(tm);return r},function(e){clearTimeout(tm);throw e});
  }
  var lastModel='';
  function earlyObj(t){ // v178: the answer so far, once "new", "fixes" and "unknown" are complete and "previous" has not started; null until then
    try{var s=String(t||''),a=s.indexOf('{');if(a<0)return null;var k=s.indexOf('"unknown"',a);if(k<0)return null;var b=s.indexOf('[',k);if(b<0)return null;
      var inS=false,d=0,e=-1;for(var i=b;i<s.length;i++){var c=s.charAt(i);if(inS){if(c==='\\')i++;else if(c==='"')inS=false}else if(c==='"')inS=true;else if(c==='[')d++;else if(c===']'){d--;if(d===0){e=i;break}}}
      if(e<0)return null;var o=JSON.parse(s.slice(a,e+1)+'}');return o&&typeof o.new==='string'&&o.new.trim()&&Array.isArray(o.fixes)&&Array.isArray(o.unknown)&&o.previous===undefined?o:null}catch(x){return null}}
  function partialNew(t){var m=/"new"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(t);if(!m)return '';return m[1].replace(/\\"/g,'"').replace(/\\n/g,' ')}
  async function groq(ar,alts,prevItem,item,deadline){
    var arSnd=soundApply(ar);if(arSnd!==ar){dbg('NAME by sound applied: '+arSnd.slice(0,80));ar=arSnd} // v149
    var ctxItems=lines.slice(-4,-1).filter(function(l){return l.en&&!/^\[/.test(l.en)&&l.dir!=='ea'}); /* v170: a line from the other direction is never context */
    var prev=ctxItems.map(function(l){return l.ar+'\n→ '+l.en}).join('\n\n');
    var canRevise=prevItem&&prevItem.en&&!prevItem.fixed&&prevItem.dir!=='ea'&&!/^\[/.test(prevItem.en); // with two lanes the previous line may still be in flight: then it is simply not revised
    var g=groqGlossary(ar,prev);
    var earlyGo=null,earlySent=false,earlyP=new Promise(function(r){earlyGo=r});
    var MSGS=[
        {role:'system',content:SYS+(sermonMemo?'\n\nWhat the sermon is about so far (use it to choose the right meaning and names): '+sermonMemo:'')+dateNote()+(readingTitle()?'\n\nToday\'s readings in the Coptic lectionary: '+readingTitle():'')+(SAINT_RE.test(normAr(ar+' '+prev))?saintsToday():'')+(S.get('lang','mixed')==='mixed'?'\n\n'+SYS_MIXED.trim():'')+(S.get('notes','')?'\n\nNotes from the church about today:\n'+S.get('notes',''):'')+g+'\n\nThe speech is cut at pauses, so a piece can start or end mid-sentence and a short word may be missing at a cut. Reply with JSON only, the keys in exactly this order, "new" first: {"new":"...","fixes":[["misheard Arabic copied exactly from the NEW sentence","what the speaker most likely said"]],"unknown":["..."]'+(canRevise?',"previous":"..."':'')+'}. "new": the English of the NEW sentence. "fixes": only real mishearings (1-3 words) that you replaced with a similar-sounding church word or name AND that your English actually uses; never a word that already makes sense where it stands, never a style or dialect change, never a negation the speaker did not say, and never a guess for a word you cannot make sense of (that word goes in "unknown"); Arabic only in both parts, one answer each (no slashes, no brackets); [] if none. "unknown": single Arabic words copied exactly from the NEW sentence that are not a real word in Arabic or in the Egyptian dialect and not a name you know, so you cannot tell what was said (usually a name that was misheard). Leave such a word out of "new" (write the sentence without it, with no dots, dash or blank in its place) and never write it in English letters as if it were a name or a place; an ordinary word you understand is never listed; [] if none.'+(canRevise?' "previous" (always the last key): the English of the PREVIOUS sentence, unchanged unless the new sentence shows it was misheard or cut.':'')},
        {role:'user',content:(ctxItems.length?'Earlier (context only): '+ctxItems.slice(-2).map(function(l){return l.en}).join(' ')+'\n\n':'')+(canRevise?'PREVIOUS sentence (Arabic → English shown):\n'+prevItem.ar+'\n→ '+prevItem.en+'\n\n':'')+'NEW sentence to correct and translate:\n'+ar+(item&&item.after?'\n\nRight AFTER the NEW sentence he goes on to say (context only: use it to understand what the NEW sentence means, and never translate it or put any of it in your answer):\n'+item.after:'')+(item&&item.verse&&item.verse.soft?'\n\nThe NEW sentence seems to quote a Bible verse'+(item.verse.ref?' ('+item.verse.ref+')':'')+' with his own words around it. The church\'s English for the verse is: "'+String(item.verse.b).slice(0,600)+'". For the quoted words use that wording, and where one heard word inside the quote does not fit the verse, it was misheard: follow the verse. Translate his own words around the quote normally, add no part of the verse he did not say, and if he is not quoting this verse after all, ignore it.':'')+(item&&item.verse&&!item.verse.soft?'\n\nIn the NEW sentence he quotes only PART of a Bible verse'+(item.verse.ref?' ('+item.verse.ref+')':'')+'. The church\'s English for the whole verse is: "'+String(item.verse.b).slice(0,600)+'". Use that wording for the words he actually said, and leave out every part of the verse that is not in the NEW sentence.':'')+(item&&item.unsure?'\n\nThe recognizer was unsure of these words in the NEW sentence: '+item.unsure.join('، ')+'. Do not build the meaning on them: if a church word or name clearly fits there, use it; otherwise leave that part out rather than guess.':'')+(item&&item.sx&&item.sx.split(/\s+/).length>=3?'\n\nThe hearing service also made its own rough English of the NEW sentence directly from the sound: "'+item.sx.replace(/\b(?:uh+|um+|uhm+)\b,?\s*/gi,'').slice(0,400)+'". It is a hint only, often incomplete, clumsy or wrong, so never copy its wording or its fillers, and when it makes no sense ignore it. Never take a name or a place from it that is not in the Arabic text. Use it for one thing: where it has an ordinary English word (fun, busy, stress, a place, a brand) at a spot where the Arabic text has a word that sounds like it, he said that English word, so write it.':'')+(alts&&alts.length?'\n\nA second recognizer heard the same stretch as (it may include a few words from just before; use whichever reading makes sense in a sermon):\n'+alts.join('\n'):'')}];var EARLYSON=null;if(sonnetOn()){var tw0=arTricky(ar);if(tw0){var wy='a word with two meanings ('+tw0+')';EARLYSON={why:wy,p:sonnetAsk(MSGS,null,[wy],8000)};EARLYSON.p.catch(function(){})}} /* v182: the risk is in the Arabic, so Sonnet starts together with Haiku */var fullP=chatCall(MSGS,340,0.2,false,deadline,canRevise?function(t){if(!earlySent){var eo=earlyObj(t);if(eo){earlySent=true;earlyGo(eo)}}}:null);
    // v178: the sentence is released as soon as "new", "fixes" and "unknown" have arrived; the look back at the previous sentence, written last, is applied when it comes
    function applyPrev(o){
      if(canRevise&&typeof o.previous==='string'&&o.previous.trim()&&o.previous.trim()!==prevItem.en){var pr=o.previous.trim(),pi=lines.indexOf(prevItem),pp=pi>0&&lines[pi-1].en?lines[pi-1].en.trim():'';if(pp.length>3&&pr.indexOf(pp)===0){pr=pr.slice(pp.length).trim();dbg('REVISE: dropped a repeat of the sentence before')}var ow=prevItem.en.split(/\s+/).length,nw2=pr.split(/\s+/).length;if(pr&&nw2<=ow*1.5+3){prevItem.en=pr;prevItem.revised=true}else dbg('REVISE rejected: the previous sentence would grow from '+ow+' to '+nw2+' words')} // v118
    }
    async function finishNew(o){
      if(Array.isArray(o.fixes))o.fixes.slice(0,4).forEach(function(fx){if(Array.isArray(fx)&&fx.length===2&&learnFix(String(fx[0]),String(fx[1]),ar,o.new)&&item)item.fixes=(item.fixes||[]).concat([fx[0]+' \u2192 '+fx[1]])});
      var en1=o.new.trim(),named=false;
      var unk=(Array.isArray(o.unknown)?o.unknown:[]).map(String);if(Array.isArray(o.fixes))o.fixes.slice(0,4).forEach(function(fx){if(!Array.isArray(fx)||fx.length!==2)return;var aw=String(fx[0]).split(/\s+/),bw2=String(fx[1]).split(/\s+/),ix=nameIdx();aw.forEach(function(w,i){var t=normAr(bw2[i]||'');if(w&&t&&normAr(w)!==t&&ix.map[t]&&unk.indexOf(w)<0)unk.push(w)})}); // v150; v180: only a word the translator swapped for a NAME, word by word: a word the translator swapped for a guess is checked too, it rarely lists a word as unknown
      if(unk.length&&en1){if(Array.isArray(o.unknown)&&o.unknown.length)dbg('UNKNOWN word(s): '+o.unknown.slice(0,3).join(' '));try{var en2=await nameBySound(ar,en1,unk,deadline,ctxItems.slice(-2).map(function(l){return l.en}).join(' '),Array.isArray(o.unknown)?o.unknown:[]);if(en2){en1=en2;named=true}}catch(e){dbg('NAME by sound failed: '+e.message)}} // v149
      return await secondLook(ar,en1,o,MSGS,deadline,named,EARLYSON); // v181, v182
    }
    var first=await Promise.race([fullP.then(function(res){return {res:res}}),earlyP.then(function(o){return {o:o}})]);
    if(first.o){lastModel=CLAUDE_MODEL;if(item)item.early=Date.now();dbg('EARLY: the sentence is ready, the look back at the previous sentence is still being written');
      fullP.then(function(res){var mf=String(res.text||'').match(/\{[\s\S]*\}/);if(mf){try{var of=JSON.parse(mf[0]);if(of&&typeof of.new==='string'){if(item&&item.early)dbg('EARLY saved '+((Date.now()-item.early)/1000).toFixed(2)+' s');applyPrev(of);render()}}catch(e){}}},function(e){dbg('EARLY: the rest of the answer did not arrive ('+String(e&&e.message||e).slice(0,80)+'); the sentence itself was already complete')});
      return await finishNew(first.o)}
    var res=first.res,out=res.text;lastModel=res.model;
    if(item){var pn=partialNew(out);if(pn&&pn.length>(item.draft||'').length&&!item.en){item.draft=pn;if(!item.tDraft)item.tDraft=Date.now();render()}}
    var m=out.match(/\{[\s\S]*\}/);
    if(m){try{var o=JSON.parse(m[0]);if(o&&typeof o.new==='string'){applyPrev(o);return await finishNew(o)}}catch(e){}}
    var m2=/"new"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(out);if(m2)return m2[1].replace(/\\"/g,'"').trim();
    return out.replace(/^\{[\s\S]*"new"\s*:\s*"/,'').replace(/"\s*\}\s*$/,'');
  }
  function cleanLLM(s){return (s||'').replace(/<think>[\s\S]*?<\/think>/g,'').replace(/^```(?:json)?\s*|\s*```$/g,'').trim()}
  var sermonMemo='',memoCount=0,memoBusy=false;

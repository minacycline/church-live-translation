#!/usr/bin/env python3
"""Tests run before any page is written. A fake hearing stream and a fake translator drive the real page in a browser. Exit 1 = a test failed."""
import asyncio, functools, http.server, json, os, re, shutil, sys, tempfile, threading, time
from playwright.async_api import async_playwright
PAGE = sys.argv[1] if len(sys.argv) > 1 else "test/index.html"
EXPORT = ("window.__h={odd:function(w){return oddWord(normAr(w))},sadd:function(e,n,c,p){return sonnetAdds(e,n,[{content:c}],p)},plain:function(o){return plainSwaps(o)},learn:function(h,t,a,e){return learnFix(h,t,a,e)},learned:function(){return LEARN.fix||{}},active:function(){return activeFixes()},early:function(x){return earlyObj(x)},speak:function(){lastSpeechAt=Date.now()},premic:function(){return PREMIC},boxWait:function(){return BOXWAIT},fix:function(t){return applyFixes(fixNames(cleanHeard(t,true)))},terms:function(){return sxStart().context.terms},"
 "ctxLen:function(){return JSON.stringify(sxStart().context).length},sxMessage:function(m){return sxMessage(m,DG.ws)},onFinal:onFinal,"
 "fix0:function(t){return fixNames0(t)},lines:function(){return lines},DG:DG,setSX:function(x){SX=x},dbg:function(){return DBG.slice()},run:function(v){running=v;DBG0=Date.now()},state:function(){return (running?1:0)+(paused?2:0)},low:{tick:lowTick,reset:lowReset},began:function(v){if(v!==undefined)sessionBegan=v;return sessionBegan},part:{tick:function(){partTick()},fit:function(o){return hideFit(o)},bytes:function(x){return bytesOf(x)}},sermon:{id:function(){return sermonId},start:function(){return sermonStart()}},rq:{add:function(b){return qAdd(b)},flush:function(){return qFlush()}},box:{tail:function(t){return boxTail(t)},push:function(e){lines.push({ar:'x',en:e,t0:Date.now(),t1:Date.now()});render()},units:function(){return UNITS.map(function(u){return u.t})},pend:function(){return PEND.map(function(u){return u.t})},hold:function(){return BXHOLD?BXHOLD.t:''}},cy:{date:copticDate,seasons:churchSeasons,terms:dateTerms,note:dateNote,saints:saintNames,month:monthRepair},safe:function(a,b){return fixSafe(a,b,'')},gloss:function(a){return groqGlossary(a,'')},dir:function(d){applyDir(d,true)},sw:function(){switchDir();return {dir:DIR,n:DIRSW_N,p:paused}},swBtn:function(){var b=document.getElementById('dirSw');return {show:getComputedStyle(b).display!=='none',a:document.getElementById('dirSwA').textContent,cls:b.className}},ui:function(){ui()},cfg:function(){return sxStart()},glossEA:function(t){return glossEA(t)},sonnet:function(v){SONNET_FORCE=v},tail:function(a){return sxTailCut(a.map(function(w){return [w,0.9]}))},hints:function(t,p){return meaningHints(t,p)},noPh:function(t){return noPlaceholder(t)},stopAr:function(t,nf){return sxStopAr(t.split(/(?= )/).map(function(w){return [w,0.9]}),nf||'')},brk:function(t){return sxBreakEn(t.split(/(?= )/).map(function(w){return [w,0.9]}))},hold:function(t){holdNote(t);var g=document.getElementById('liveTag');return {a:document.getElementById('liveTagA').textContent,b:document.getElementById('liveTagB').textContent,weak:g.classList.contains('weak'),bshow:getComputedStyle(document.getElementById('liveTagB')).display}},sysEA:function(){return SYS_EA},verseEA:function(t){var v=verseEA(t);return v?v.r:''},vg:function(t){return matchPrayer(t)?null:verseGuide(t)},rw:function(){return readingWords()},picked:function(){return {dir:DIR,set:DIRSET,shown:!document.getElementById('dirPick').hidden&&!document.body.classList.contains('dirset'),go:getComputedStyle(document.getElementById('go')).display!=='none',mic:getComputedStyle(document.getElementById('micBtn')).display!=='none',on:document.getElementById('dirEA').className,ea:document.body.classList.contains('ea'),rtl:document.getElementById('en').getAttribute('dir'),tag:document.getElementById('liveTagA').textContent,close:document.getElementById('closingLine').textContent}}};")
M = {"delay": 0.3, "fail_until": 0, "replies": [], "n": 0, "part": 0}
FAILS = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -> " + str(detail)[:300])); sys.stdout.flush()
    if not ok: FAILS.append(name)
def sse(text, stop=True):
    ev = lambda o: "event: %s\ndata: %s\n\n" % (o["type"], json.dumps(o))
    s = ev({"type": "message_start", "message": {"usage": {"input_tokens": 7, "output_tokens": 1}}}) + ev({"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}})
    for i in range(0, len(text), 7): s += ev({"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": text[i:i + 7]}})
    return s + ev({"type": "message_delta", "delta": {"stop_reason": "end_turn"}, "usage": {"output_tokens": 9}}) + (ev({"type": "message_stop"}) if stop else "")
async def route(r):
    q = r.request; H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
    if q.method == "OPTIONS": return await r.fulfill(status=204, headers=H)
    if "/?d=" in q.url and q.method == "POST":
        M["n"] += 1
        if time.time() < M["fail_until"]:
            return await r.fulfill(status=529, content_type="application/json", headers=H, body='{"error":{"type":"overloaded_error","message":"Overloaded"}}')
        if M.get("hang", 0) > 0: M["hang"] -= 1; await asyncio.sleep(9)
        u = json.loads(q.post_data or "{}").get("messages", [{}])[-1].get("content", "")
        M.setdefault("sys", []).append(json.loads(q.post_data or "{}").get("system", "") or json.loads(q.post_data or "{}").get("messages", [{}])[0].get("content", ""))
        if "only PART of a Bible verse" in u: M["part"] += 1
        M.setdefault("users", []).append(u)
        if json.loads(q.post_data or "{}").get("model") == "claude-sonnet-5-5":
            M["son"] = M.get("son", 0) + 1; await asyncio.sleep(M["delay"] + M.get("sdelay", 0))
            return await r.fulfill(status=200, content_type="application/json", headers=H, body=json.dumps({"content": [{"type": "text", "text": json.dumps({"new": M.get("son_reply", "Sonnet line.")})}], "usage": {"input_tokens": 5, "output_tokens": 3}}))
        t = next((v for k, v in M.get("map", {}).items() if k in u), None)
        if t is None: t = M["replies"].pop(0) if M["replies"] else "Line %d of the talk, %s." % (M["n"], "with hint" if "rough English" in u else "no hint")
        await asyncio.sleep(M["delay"])
        if M.get("sse") and json.loads(q.post_data or "{}").get("stream"):
            M["sse_n"] = M.get("sse_n", 0) + 1; return await r.fulfill(status=200, content_type="text/event-stream", headers=H, body=sse(t[4:] if t.startswith("RAW:") else json.dumps({"new": t})))
        return await r.fulfill(status=200, content_type="application/json", headers=H,
            body=json.dumps({"content": [{"type": "text", "text": t[4:] if t.startswith("RAW:") else json.dumps({"new": t})}], "usage": {"input_tokens": 1, "output_tokens": 1}}))
    if q.url.endswith("/report") and q.method == "POST":
        M.setdefault("reports", []).append(json.loads(q.post_data or "{}"))
        if M.get("rep_delay"):  # v199: a slow server, so the test can see whether two reports are ever on their way at the same time
            M["rep_in"] = M.get("rep_in", 0) + 1; M["rep_max"] = max(M.get("rep_max", 0), M["rep_in"]); await asyncio.sleep(M["rep_delay"]); M["rep_in"] -= 1
    await r.fulfill(status=200, content_type="application/json", headers=H, body="{}")
STREAM = r"""async(sc)=>{const H=window.__h;H.run(true);if(sc.vis){try{document.getElementById('gateScr').style.display='none'}catch(e){}H.ui();}H.DG.ws={__sn:true};H.DG.live=true;H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));const arW=sc.ar.split(' '),enW=sc.en.split(' ');let ei=0,done=0;const total=arW.filter(w=>!w.startsWith('<')).length;
 const pushEn=u=>{const tk=[];while(ei<u&&ei<enW.length){tk.push({text:(ei?' ':'')+enW[ei],is_final:true,translation_status:'translation'});ei++}if(tk.length)H.sxMessage({tokens:tk})};
 for(const w of arW){if(w==='<end>'){await sleep(700);pushEn(Math.floor(enW.length*done/total));H.sxMessage({tokens:[{text:'<end>',is_final:true}]})}
  else if(w.startsWith('<gap')){await sleep(parseInt(w.slice(4))*1000)}
  else{H.sxMessage({tokens:[{text:' '+w,is_final:false}]});await sleep(sc.gap||200);H.sxMessage({tokens:[{text:(done?' ':'')+w,is_final:true,confidence:0.9}]});done++;pushEn(Math.floor(enW.length*Math.max(0,done-5)/total));await sleep(sc.gap||200)}}
 pushEn(enW.length);await sleep(sc.tail||6000);
 return {cuts:H.dbg().filter(l=>/natural break/.test(l)).length,lines:H.lines().map(l=>({ar:l.ar,en:l.en||'',draft:l.en?'':(l.draft||''),fx:l.fixed?1:0,late:l.t1?(l.t1-l.t0)/1000:null})),lost:H.dbg().filter(l=>/SENTENCE (dropped|not translated)/.test(l)).length,box:(document.getElementById('cbox')||{}).textContent||'',joins:H.dbg().filter(l=>/BOX second half/.test(l)).length,heads:H.lines().filter(l=>l.cHead).length,log:H.dbg().filter(l=>/next sentence kept/.test(l))}}"""
PIECES = r"""async(p)=>{const H=window.__h;H.run(true);H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});for(const x of p){H.onFinal(x,[]);await new Promise(r=>setTimeout(r,1600))}
 await new Promise(r=>setTimeout(r,3500));return H.lines().map(l=>l.en||'')}"""
SC = {
 "prayer": {"ar": "حين أيضًا <end> <gap3> أيها السيد الرب الإله، ضابط الكل الذي أرسلته الوحيد إلى العالم، علم الناموس والوصايا، المكتوبة في الإنجيل، <gap1> المقدس. <end>",
            "en": "When also. O Lord, God, the commander of the whole which you alone sent into the world, taught the law and the commandments, written in the gospel, the holy."},
 "verse": {"ar": "لأنه هكذا أحب الله العالم حتى بذل ابنه الوحيد، لكي لا يهلك كل من يؤمن به، بل تكون له الحياة الأبدية. <end> <gap2> وده معناه إن ربنا بيحبنا كلنا، وإن محبته مالهاش حدود، وإن إحنا لازم نحب بعض زي ما هو حبنا. <end>",
           "en": "For God so loved the world that he gave his only son, so that everyone who believes in him will not perish, but have eternal life. And this means that God loves us all, and that his love has no limits, and that we must love each other as he loved us."},
 "opening": {"ar": "بسم الآب <gap2> والابن <gap2> والروح القدس، <gap2> الإله الواحد، <gap1> آمين. <end>", "en": "In the name of the Father and the Son and the Holy Spirit, one God, amen."},
 "tailcut": {"ar": "فجأة لقيت الشهيد العظيم جه وقال لي روح بسلام يا ابني. ربك <end> <gap1> شافاك واتمجد اسمه معاك. <end>", "en": "Suddenly I found the great martyr came and said to me go in peace my son. Your Lord healed you and His name is glorified with you."},
 "nopause": {"ar": "النهارده، أحبائي، هنتكلم على داود النبي. داود النبي ده أول الأنبياء الذين تكلم عنهم الكتاب المقدس. وإحنا محتاجين نتعلم منه التوبة. <end>",
             "en": "Today my dear ones we will talk about David the prophet. This David is the first of the prophets the Bible spoke about. And we need to learn repentance from him."},
 "maryctx": {"ar": "إحنا بنتكلم النهارده على العذراء مريم. النقطة اللي بعد كده الاطلاع. وكانت دايما بتخدم كل الناس. <end>", "en": "Today we are talking about the Virgin Mary. The next point is humility. And she always served all the people."},
 "sermon": {"ar": "النهارده يا أحبائي عايزين نتكلم عن المحبة، المحبة اللي ربنا علمها لنا، واللي لازم تكون في قلوبنا كل يوم، مش بس في الكنيسة، لكن في البيت وفي الشغل ومع كل الناس اللي حوالينا. <end>",
            "en": "Today my beloved we want to talk about love, the love that God taught us, and which must be in our hearts every day, not only in church, but at home and at work and with all the people around us."},
}
LONG = " ".join((w + ("،" if i % 7 == 6 else "") + (". <end>" if i % 23 == 22 else "")) for i, w in enumerate(("النهارده يا أحبائي عايزين نتكلم عن المحبة اللي ربنا علمها لنا في حياتنا كل يوم".split()) * 6))
MICT = r"""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms)),o={},box=()=>{const b=$('cbox');return b?b.textContent.trim():null};
 let calls=0,stopped=0,hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});const hide=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))};
 const mk=()=>{const c=new AudioContext(),os=c.createOscillator(),d=c.createMediaStreamDestination();os.connect(d);os.start();const st=d.stream;st.getTracks().forEach(t=>{const s0=t.stop.bind(t);t.stop=()=>{stopped++;s0()}});return st};
 let delay=2500;navigator.mediaDevices.getUserMedia=async()=>{calls++;await w(delay);return mk()};
 try{$('gateScr').style.display='none'}catch(e){}
 $('dirAE').click();await w(300);o.micBtnShown=getComputedStyle($('micBtn')).display!=='none';
 $('go').click();await w(150);o.boxAt0=box();await w(900);o.boxSlow=box();await w(2400);o.boxOpen=box();o.st1=H.state();o.calls1=calls;
 o.log1=H.dbg().filter(l=>/^[\d.]+s MIC/.test(l)||/MIC /.test(l));
 $('go').click();await w(400);o.closing=!$('closing').hidden;hide(true);await w(300);o.stAfterHide=H.state();o.stopped=stopped;hide(false);await w(300);
 $('closeNew').click();await w(300);$('dirEA').click();await w(300);delay=300;
 const c0=calls;$('micBtn').click();await w(1000);o.premic=!!H.premic().st;o.callsBtn=calls-c0;
 const s0=stopped;hide(true);await w(200);o.hidRel=!H.premic().st&&stopped-s0===1;hide(false);await w(1000);o.backOpen=!!H.premic().st&&calls-c0===2;
 const c1=calls,t0=performance.now();$('go').click();await w(200);o.boxFast=box();o.st2=H.state();await w(800);o.callsStart=calls-c1;
 o.log2=H.dbg().filter(l=>/MIC /.test(l));o.premicAfter=!!H.premic().st;
 return o}
"""  # v174: a slow microphone, the box from Start, the microphone kept open from the button, and letting it go
async def main():
    site = tempfile.mkdtemp()
    for f in os.listdir("."):
        if f.endswith((".js", ".json", ".png")) and os.path.isfile(f): shutil.copy(f, site)
    s = open(PAGE, encoding="utf-8").read().replace('<base href="../">', "")
    check("page has the test hook point", s.count("window.__churchTest={") == 1)
    ver = (re.search(r'name="build" content="([^"]+)"', s) or [None, ""])[1]; ch = open("CHANGES.txt", encoding="utf-8").read() if os.path.exists("CHANGES.txt") else ""
    check("this build has its line in CHANGES.txt", bool(ver) and any(l.startswith(ver + " |") for l in ch.splitlines()), ver)
    open(os.path.join(site, "index.html"), "w", encoding="utf-8").write(s.replace("window.__churchTest={", EXPORT + "window.__churchTest={"))
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=site))
    threading.Thread(target=srv.serve_forever, daemon=True).start(); url = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
    async with async_playwright() as p:
        b = await getattr(p, os.environ.get("TEST_BROWSER", "chromium")).launch(); errs = []  # TEST_BROWSER=webkit runs the same tests in the Safari engine
        async def page():
            pg = await b.new_page(viewport={"width": 1180, "height": 820}); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.route("**/*workers.dev/**", route); await pg.route("**/api.katameros.app/**", lambda r: r.abort())
            await pg.route("**/fonts.g*/**", lambda r: r.abort())
            if not M.get("son_on"): await pg.add_init_script("try{localStorage.setItem('sonnet','off')}catch(e){}")  # v185: Sonnet is on by default now; tests not about Sonnet keep Haiku only
            await pg.goto(url); await pg.wait_for_timeout(5000); return pg
        async def stream(name, **kw):
            M.update(delay=1.0, fail_until=0, replies=[], n=0); M.update(kw.pop("m", {})); pg = await page()
            r = await pg.evaluate(STREAM, dict(SC.get(name, {}), **kw)); await pg.close(); return r
        async def pieces(p, replies=()):
            M.update(delay=0.3, fail_until=0, replies=list(replies), n=0); pg = await page(); r = await pg.evaluate(PIECES, p); await pg.close(); return r
        pg = await page()
        v = await pg.evaluate("()=>{const H=window.__h,t=H.terms();return {syn:t.filter(x=>/نكس|نكز/.test(x)).length,ath:t.includes('أثناسيوس'),tr:['translate','translation','translator'].every(x=>t.includes(x)),ctx:H.ctxLen(),fix:H.fix('إلى أهل القديس سينكسار.'),keep:H.fix('قرأنا في السنكسار عن القديس'),fix2:H.fix('هنتكلم على القديس العظيم السنكسار الرسولي،')}}")
        await pg.close()
        check("hearing word list: one spelling of Synaxarium", v["syn"] == 1, v); check("hearing word list: Athanasius on its own", v["ath"], v)
        check("hearing word list: translate, translation, translator", v["tr"], v); check("hearing word list under 8,600 characters", v["ctx"] <= 8600, v["ctx"]); check("Saint Synaxarium repaired to Athanasius", "أثناسيوس" in v["fix"], v["fix"])
        check("the word Synaxarium itself is kept", "السنكسار" in v["keep"], v["keep"])
        check("great saint Synaxarium the Apostolic repaired to Athanasius", "أثناسيوس الرسولي" in v["fix2"] and "نكس" not in v["fix2"], v["fix2"])
        pg = await page()
        y = await pg.evaluate("""()=>{const H=window.__h,C=H.cy,d=(a,b,c)=>new Date(a,b-1,c),N=d(2026,11,22);return {
          cd:C.date(N).name,t:C.terms(N),note:C.note(N),note2:C.note(d(2026,11,25)),fast:C.terms(d(2026,11,25)),palm:C.seasons(d(2026,4,5)).map(x=>x.en),east:C.seasons(d(2026,4,12)).map(x=>x.en),lent:C.terms(d(2027,3,28)),
          kiahk:C.terms(d(2026,12,20)),edge:C.terms(d(2026,12,8)),m1:C.month('شهر غفور بيتكلم عن كلمة ربنا.',N),m2:C.month('قعد هناك شهر كامل وبعدين رجع',N),m3:C.month('في شهر نوفمبر اللي فات',N),m4:C.month('من شهر هتور',N),m5:C.month('شهر غفور',d(2026,7,1)),
          ps:H.fix('بيقول: سراب لرجل كلامك.'),live:H.terms().slice(0,30),today:C.terms()[0],ctx:H.ctxLen(),sn:C.saints(d(2026,11,26)),gl:H.gloss('النهارده في شهر بشنس')}}""")
        await pg.close()
        check("church year: 22 Nov 2026 is 13 Hatour 1743", y["cd"] == "13 Hatour 1743", y["cd"])
        check("church year: the hearing is told this month, and no fast before it begins", "شهر هاتور" in y["t"] and "هاتور" in y["t"] and "صوم الميلاد" not in y["t"], y["t"])
        check("church year: the Nativity Fast from 16 Hatour, Kiahk words in Kiahk, next month near the end of a month", "صوم الميلاد" in y["fast"] and "تسبحة كيهك" in y["kiahk"] and "شهر كيهك" in y["kiahk"] and "شهر كيهك" in y["edge"] and "شهر هاتور" in y["edge"], [y["fast"], y["kiahk"], y["edge"]])
        check("church year: Holy Week, the Holy Fifty Days and the Lent Sunday follow the Easter date", "Holy Week" in y["palm"] and any("Holy Fifty" in x for x in y["east"]) and "أحد الابن الضال" in y["lent"] and "الصوم الكبير" in y["lent"], [y["palm"], y["east"], y["lent"]])
        check("church year: the translator is told the Coptic month and season, never the day number", "The Coptic month now is Hatour (هاتور)." in y["note"] and "13" not in y["note"] and "in the Nativity Fast" in y["note2"], [y["note"], y["note2"]])
        check("church year: the saints of the day are offered to the hearing as short names", "البابا يوحنا" in y["sn"], y["sn"])
        check("church year: today's month is at the top of the live hearing list and the list still fits", y["today"] in y["live"] and y["ctx"] <= 8600, [y["today"], y["ctx"], y["live"][:8]])
        check("month misheard after the word for month is repaired (Ghafour to Hatour)", y["m1"].startswith("شهر هاتور ") and y["m4"] == "من شهر هاتور", [y["m1"], y["m4"]])
        check("month repair leaves ordinary words, other calendars and other seasons alone", y["m2"] == "قعد هناك شهر كامل وبعدين رجع" and y["m3"] == "في شهر نوفمبر اللي فات" and y["m5"] == "شهر غفور", [y["m2"], y["m3"], y["m5"]])
        check("heard word repaired: a lamp to my feet", "سراج لرجلي كلامك" in y["ps"], y["ps"])
        check("every Coptic month after the word for month has its English", "the month of Bashans" in y["gl"], y["gl"])
        pg = await page()
        w = await pg.evaluate("()=>{const H=window.__h;return {inh:H.fix('اللي قال له: ماذا أفعل؟ هارس الحياة الأبدية.'),inh2:H.fix('ماذا أصنع لآرس الحياة الأبدية؟'),scr:H.fix('اتكتبوا الفريسيين خانوهم.'),weep:H.fix('المرأة دي قال لها أول حاجة: لا تركي.'),s1:H.safe('مرشد','راعي'),s2:H.safe('فيسوع','يسوع'),s3:H.safe('لا تركي','لا تخافي'),s4:H.safe('والعياد','والعيد'),s5:H.safe('عجابة','عجيبة')}}")
        await pg.close()
        check("heard word repaired: inherit eternal life", "لأرث الحياة" in w["inh"] and "لأرث الحياة" in w["inh2"], w)
        check("heard word repaired: the scribes and Pharisees", "الكتبة والفريسيين" in w["scr"], w["scr"]); check("heard word repaired: do not weep", "لا تبكي" in w["weep"], w["weep"])
        check("learned fix refused when the words do not sound alike", bool(w["s1"]) and bool(w["s3"]), w); check("learned fix refused when it only drops 'so' or 'and'", bool(w["s2"]), w)
        check("learned fix still allowed for a real mishearing", w["s4"] == "" and w["s5"] == "", w)
        AP = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "approved.json"), encoding="utf-8"))["cases"]
        pg = await page(); ap = await pg.evaluate("(c)=>c.map(x=>{const R=Date;if(x.date){const T=new R(x.date+'T12:00:00').getTime();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(T)}static now(){return T}}}try{return window.__h.fix(x.heard)}finally{window.Date=R}})", AP)  # v190: a case with a date runs as on that day (the month repair only knows this month and its neighbours); await pg.close()
        for c, out in zip(AP, ap):
            check("approved fix kept: " + c["name"], c["must"] in out and (not c.get("never") or c["never"] not in out), out)
        HEN = "How often I would have gathered your children together, even as a hen gathers her chicks under her wings, and you would not!"
        M["part"] = 0; e = await pieces(["كم مرة أردت أن أجمع بنيك؟ كما تجمع الدجاجة تحت جناحيها فلم تريده."], [HEN])
        check("later part of a verse: only what he said is shown", len(e) == 1 and e[0] == HEN and "prophets" not in e[0], e); check("later part of a verse: the verse goes to the translator as a guide", M["part"] >= 1, M["part"])
        SHORT = "النهارده يا أحبائي عايزين نتكلم عن محبة ربنا لينا كلنا. <end> فيسوع بكى وتحنن عليهم. <end> " + " ".join("وبعدين يسوع وقف في المكان ده وشاف المدينة كلها قدامه والشعب ماشي من غير راعي ومن غير مرشد يقودهم في الطريق".split())
        r = await stream("x", ar=SHORT, en="", gap=600, tail=7000); L = [l for l in r["lines"] if l["ar"].startswith("فيسوع")]
        check("short finished sentence is not held 4 s", len(L) == 1 and L[0]["late"] is not None and L[0]["late"] < 3.2, r["lines"])
        EN = "Today we are going to talk about the deceased man who was healed."
        r = await stream("x", ar=EN + " <end>", en="", tail=4000, m={"replies": ["RAW:" + EN.replace("deceased", "diseased")]}); L = r["lines"]
        check("English sentence: one misheard word corrected", len(L) == 1 and "diseased" in L[0]["en"], L)
        r = await stream("x", ar=EN + " <end>", en="", tail=4000, m={"replies": ["RAW:The priest then spoke about a completely different story this morning here."]}); L = r["lines"]
        check("English sentence: a different sentence from the check is refused", len(L) == 1 and L[0]["en"].strip() == EN, L)
        pg = await page()
        c = await pg.evaluate("""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms)),o={};H.run(true);H.onFinal('ربنا موجود معانا النهارده',[]);
          $('go').click();await w(300);o.shown=!$('closing').hidden;o.btns=$('closeBack').textContent+'|'+$('closeNew').textContent;o.paused=H.state();
          $('closeBack').click();await w(2500);o.backHidden=$('closing').hidden;o.backState=H.state();o.backLines=H.lines().length;o.backEn=!!(H.lines()[0]||{}).en;o.closedClass=document.body.classList.contains('closed');
          $('go').click();await w(300);$('closeNew').click();await w(300);o.newHidden=$('closing').hidden;o.newState=H.state();
          H.run(true);$('go').click();await w(300);H.run(false);$('closeBack').click();await w(300);o.lateHidden=$('closing').hidden;o.lateState=H.state();o.lateClosed=document.body.classList.contains('closed');return o}""")
        await pg.close()
        check("closing screen: Stop shows it with Return and Start over, listening paused", c["shown"] and c["btns"] == "Return|Start over" and c["paused"] == 3, c)
        check("closing screen: Return carries on, caption kept and still translated", c["backHidden"] and c["backState"] == 1 and c["backLines"] == 1 and c["backEn"] and not c["closedClass"], c)
        check("closing screen: Start over ends the service", c["newHidden"] and c["newState"] == 0, c)
        check("closing screen: Return after the service ended shows the captions, not listening", c["lateHidden"] and c["lateState"] == 0 and not c["lateClosed"], c)
        M["reports"] = []; pg = await page()
        await pg.evaluate("""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms));H.run(true);H.began(Date.now());H.onFinal('ربنا موجود معانا النهارده',[]);await w(2500);
          $('go').click();await w(2000);$('closeBack').click();await w(500);$('go').click();await w(7500)}"""); n1 = len(M["reports"]); r1 = (M["reports"] or [{}])[0]
        check("report leaves 6 s after Stop, not after the 2 minute wait (Return in the first seconds sends nothing)", n1 == 1 and len(r1.get("text", [])) == 1 and "REPORT sent at Stop" in r1.get("log", ""), [n1, str(r1)[:200]])
        b0 = await pg.evaluate("""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms)),o={b0:H.began()};$('closeBack').click();await w(300);o.b1=H.began();o.st=H.state();
          H.onFinal('المحبة لا تسقط أبدا يا أحبائي',[]);await w(2500);$('go').click();await w(7500);$('closeNew').click();await w(7500);return o}"""); R = M["reports"]; r2 = R[1] if len(R) > 1 else {}
        await pg.close()
        check("Return after the report was sent: the rest is a second part, nothing sent twice", b0["b0"] == 0 and b0["b1"] > 0 and b0["st"] == 1 and len(R) == 2 and len(r2.get("text", [])) == 1 and r2["text"][0]["ar"] != r1["text"][0]["ar"] and r2.get("log", "").split("s ", 1)[-1].startswith("SECOND PART"), [b0, len(R), str(r2)[:300]])
        M["reports"] = []; pg = await page()
        h = await pg.evaluate("""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms)),o={};let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});
          const hide=v=>{hid=v;document.dispatchEvent(new Event('visibilitychange'))};await w(3000);H.run(true);H.began(Date.now());hide(true);await w(800);o.safe=!!localStorage.getItem('pendingReport');hide(false);
          H.onFinal('ربنا موجود معانا النهارده',[]);await w(2500);const b=H.began();hide(true);window.dispatchEvent(new Event('pagehide'));await w(1200);o.moved=H.began()>b;o.st=H.state();o.left=localStorage.getItem('pendingParts');o.safe2=!!localStorage.getItem('pendingReport');hide(false);
          H.onFinal('المحبة لا تسقط أبدا يا أحبائي',[]);await w(2500);$('go').click();await w(1500);hide(true);await w(1200);o.b3=H.began();hide(false);await w(7500);return o}"""); R = M["reports"]
        await pg.close()
        check("page hidden before anything was translated: nothing sent, safety copy kept", h["safe"], h)
        check("page hidden or closed: the report leaves at once and the service carries on", len(R) >= 1 and len(R[0].get("text", [])) == 1 and "REPORT sent because the page was hidden" in R[0].get("log", "") and h["moved"] and h["st"] == 1 and not h["left"] and not h["safe2"], [h, len(R), str(R[:1])[:200]])
        check("page left right after Stop: the rest leaves at once, no sentence twice, nothing more later", len(R) == 2 and len(R[1].get("text", [])) == 1 and R[1]["text"][0]["ar"] != R[0]["text"][0]["ar"] and h["b3"] == 0, [h, len(R), str(R[1:])[:300]])
        pg = await page()
        g = await pg.evaluate("""()=>{const H=window.__h,t=document.getElementById('liveTag'),s=()=>getComputedStyle(t).display;H.run(true);document.body.classList.add('running');const a=s();t.classList.add('weak');const b=s();t.classList.remove('weak');document.body.classList.remove('running');H.run(false);return {normal:a,weak:b,top:t.textContent,note:document.getElementById('betaNoteA').textContent,tip:document.getElementById('betaNoteB').textContent,title:document.getElementById('title').textContent}}""")
        await pg.close()
        check("top: Live Translation and the patience note; bottom: the church name and the microphone tip", g["normal"] == "block" and g["weak"] == "block" and g["top"] == "Live TranslationA few words may be off." and g["note"] == "St. George Coptic Orthodox Church of Norristown, PA" and g["title"] == g["note"] and g["tip"] in ("Captions run a few seconds behind to fully understand each sentence before translating.", "A short delay to understand each sentence first."), g)
        pg = await page()
        v = await pg.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),B=document.body,H=window.__h;H.run(true);B.classList.add('running');window.dispatchEvent(new Event('resize'));await W(300);
          const r=e=>document.querySelector(e).getBoundingClientRect(),top=r('#liveTag'),bot=r('#betaNote'),hd=r('header'),ft=r('footer');
          const o={tw:top.width,bw:bot.width,vw:innerWidth,clearTop:hd.top+parseFloat(getComputedStyle(document.querySelector('header')).paddingTop)>=top.bottom-1,clearBot:ft.bottom-parseFloat(getComputedStyle(document.querySelector('footer')).paddingBottom)<=bot.top+1,fs:parseFloat(getComputedStyle(document.getElementById('liveTag')).fontSize)};
          o.f=[H.fix0('لكن نظر إلى اطلاع أمته.'),H.fix0('هل العذراء تحبل وتلد ابنًا؟'),H.fix0('الاطلاع على الكتاب مهم'),H.fix0('ولقب السقف، ونزلوه')];B.classList.remove('running');H.run(false);return o}""")
        await pg.close()
        check("red bars run the full width and the top buttons and Pause row are not under them", v["tw"] >= v["vw"] - 1 and v["bw"] >= v["vw"] - 1 and v["clearTop"] and v["clearBot"] and v["fs"] >= 17, v)
        check("sermon of 20 Dec: humility, Behold verse and dug through the roof repaired; an ordinary use of the word is left alone", "اتضاع" in v["f"][0] and v["f"][1].startswith("ها العذراء") and "؟" not in v["f"][1] and v["f"][2] == "الاطلاع على الكتاب مهم" and "نقبوا" in v["f"][3], v)
        pg = await page()
        fl = await pg.evaluate("""()=>{const l=document.querySelector('link[href*="fonts.googleapis"]');return l?String(l.getAttribute('onload')||''):'none'}""")
        await pg.close()
        check("the font does not hold the page back (no white screen while it loads)", "media" in fl, fl)
        pg = await page()
        q = await pg.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),b=document.getElementById('betaNoteB'),B=document.body;B.classList.add('running');await W(60);const full=b.textContent;b.textContent='X';for(let i=0;i<20;i++){B.classList.add('listening');await W(0)}const kept=b.textContent;B.classList.add('ea');await W(60);const refit=b.textContent;B.classList.remove('ea','running');return {full,kept,refit}}""")
        await pg.close()
        check("bottom note is not measured again on every meter tick, only when the screen changes", q["kept"] == "X" and q["refit"] != "X" and len(q["full"]) > 20, q)
        pg = await page()
        m = await pg.evaluate("""()=>{const H=window.__h,B=()=>document.getElementById('betaNoteB').textContent,C=()=>document.getElementById('betaNote').classList.contains('low');let t=1e6;const feed=(sec,rms,voiced)=>{for(let i=0;i<sec*10;i++){t+=100;H.low.tick(rms,(i%10)<voiced*10,t)}};
          H.low.reset();feed(60,0.07,0.9);const loud=C();feed(30,0.0005,0);const silent=C();feed(6.5,0.009,0.8);const early=C();feed(6,0.009,0.8);const far=C(),farTxt=B();feed(30,0.0005,0);const hush=C();
          feed(12,0.009,0.8);const far2=C();feed(9,0.07,0.9);const back=C(),backTxt=B();feed(12,0.009,0.8);H.low.reset();const reset=C();
          return {loud,silent,early,far,farTxt,hush,far2,back,backTxt,reset,log:H.dbg().filter(l=>/MIC (LOW|OK)/.test(l)).length}}""")
        await pg.close()
        check("low sound: normal speech and silence show no notice", not m["loud"] and not m["silent"], m)
        check("low sound: quiet speech for about 9 s shows the far-from-microphone notice, not sooner", not m["early"] and m["far"] and m["farTxt"] == "Speaker is far from the microphone. Some words may be missed.", m)
        check("low sound: the notice goes away when nobody speaks, when the sound is good again, and at pause", not m["hush"] and m["far2"] and not m["back"] and m["backTxt"] in ("Captions run a few seconds behind to fully understand each sentence before translating.", "A short delay to understand each sentence first.") and not m["reset"] and m["log"] >= 4, m)
        r = await stream("prayer"); L = r["lines"]
        check("long prayer shown in 3 pieces", len(L) == 3, [l["ar"] for l in L]); check("long prayer: all translated, none lost", all(l["en"] for l in L) and r["lost"] == 0, L)
        check("long prayer: no shifted draft or hint", all("no hint" in l["en"] and not l["draft"] for l in L), L)
        r = await stream("verse"); L = r["lines"]
        check("verse: fixed text shown once", sum(l["fx"] for l in L) == 1 and L[0]["en"].startswith("For God so loved"), L); check("verse then talk: 3 lines", len(L) == 3, [l["ar"] for l in L])
        r = await stream("opening"); L = r["lines"]
        check("slow opening prayer: one fixed line", len(L) == 1 and L[0]["fx"] == 1 and L[0]["en"].startswith("In the name of the Father"), L)
        r = await stream("sermon"); L = r["lines"]
        check("sermon sentence: 4 pieces, all translated", len(L) == 4 and all(l["en"] for l in L), L)
        r = await stream("sermon", vis=1); L = r["lines"]
        check("sentence cut at a comma: the second half is added into the same box", r["heads"] >= 1 and r["joins"] >= 1 and L[-1]["en"] and L[-1]["en"][1:] in r["box"] and L[-2]["en"][1:12] in r["box"], [r["box"], r["heads"], r["joins"]])
        # v210: Mina 2027-01-01 "I care about correct words"
        pg = await page(); wd = await pg.evaluate("""()=>{const H=window.__h,L=H.lines(),f=t=>H.fix0(t),o={};
          o.alone=f('العذراء لم تعز، ما قالتش كلمة.');
          L.push({ar:'الخدمة مش وعظ.',en:'The service is not preaching.',t0:Date.now(),t1:Date.now()});
          o.near=f('العذراء لم تعز، ما قالتش كلمة.');o.twice=f('العذراء لم، لم تعز، لكن كانت خادمة');o.visit=f('رايح تعزي ناس أو تزور واحد مريض');o.grief=f('راح بيت الميت ولم يعز أهله');
          o.c1=/noun "concept"/.test(H.gloss('وده مفهوم يعني مشوش عند الكثيرين مننا.'));o.c2=/noun "concept"/.test(H.gloss('الكلام ده مفهوم يا أحبائي.'));return o}"""); await pg.close()
        check("did not preach is repaired only when preaching is the subject; consoling people is left alone", "لم تعز" in wd["alone"] and "لم تعظ" in wd["near"] and "لم تعظ" in wd["twice"] and "تعزي ناس" in wd["visit"] and "لم يعز" in wd["grief"], wd)
        check("a confused concept: the translator is told it is a noun; 'this is understood' is left alone", wd["c1"] and not wd["c2"], wd)
        # v211: the six meaning mistakes from the church sermons
        pg = await page(); mh = await pg.evaluate("""()=>{const H=window.__h,h=H.hints;return {law:H.fix0('خدمت لي الخلاص لما خلفت ناموسك.'),kids:H.fix0('سارة خلفت إسحاق'),
          yes:[h('لما خالفت ناموسك.'),h('ما هو في خدمات اجتماعية بتعملها الحكومة.'),h('في خدمات اجتماعية بتعملها الحكومة.','في الكنيسة. ما هو\\n\u2192 In the church.'),h('في الكنيسة. ما هو'),h('لا تقول عندي إنفلونزا، تقول الدنيا برد، تقول أولادي تعبانين.'),h('لأنه نظر إلى محبتي.'),h('أو نظر إلى يعني خدمتي.'),h('لكن نظر إلى اتضاع أمته.'),h('مش أرضي مثل باقي الناس.'),h('على رأي سيدنا البابا زمان،')].map(x=>!!x),
          no:[h('ما هو اسمك؟'),h('مش عارف ما هو.'),h('في خدمات اجتماعية بتعملها الحكومة.','ربنا بيحبنا.'),h('لا تقول كده يا ابني.'),h('لا تقول أنا وحيد، تقول ربنا معايا.'),h('لا تقول أنا تعبان، ولا تقول أنا مشغول، ولا تقول بكرة.'),h('ما هو في البيت مع أولاده.'),h('يسوع نظر إلى الشاب الغني،'),h('ميراث أرضي يقول'),h('سيدنا البابا شنودة قال'),h('أنا مش راضي عن نفسي'),h('ربنا بيحبنا كلنا.')].map(x=>!!x),
          ph:[H.noPh('As Pope [name] said in the old days,'),H.noPh('He went to [unclear] with them.'),H.noPh('[NOT TRANSLATED: Load failed]'),H.noPh('Glory be to God forever.')]}}"""); await pg.close()
        check("broke Your law is repaired; having a child is left alone", "خالفت ناموسك" in mh["law"] and mh["kids"] == "سارة خلفت إسحاق", mh)
        check("meaning hints go only with the wording they are for", all(mh["yes"]) and not any(mh["no"]), mh)
        check("a placeholder in brackets never reaches the screen", mh["ph"] == ["As the Pope said in the old days,", "He went to with them.", "[NOT TRANSLATED: Load failed]", "Glory be to God forever."], mh)
        r = await pieces(["لا يفكر الخادم في التعب."], ["", "The servant does not think about the hardship."])
        check("an empty answer is asked once more, the sentence is not lost", r == ["The servant does not think about the hardship."], r)
        # v208: Mina 2027-01-01 "sometimes the speaker doesn't pause as much"
        r = await stream("nopause"); L = r["lines"]  # v209: short sentences said quickly stay together, the translator sees them as one thought
        check("Arabic with no pause, said quickly: the first two sentences stay together", len(L) == 2 and L[0]["ar"].startswith("النهارده") and L[0]["ar"].endswith("المقدس.") and all(l["en"] for l in L), [l["ar"] for l in L])
        r = await stream("nopause", gap=350); L = r["lines"]  # a slow speaker: the caption has waited 7 s
        check("Arabic with no pause, 7 s waited: each finished sentence is its own line, every word kept, none lost", len(L) == 3 and L[0]["ar"].endswith("داود النبي.") and L[1]["ar"].startswith("داود النبي ده") and all(l["en"] for l in L) and r["lost"] == 0 and " ".join(l["ar"] for l in L).split() == SC["nopause"]["ar"].replace(" <end>", "").split(), [l["ar"] for l in L])
        check("Arabic with no pause: no shifted draft or hint", all("no hint" in l["en"] and not l["draft"] for l in L), L)
        r = await stream("maryctx", gap=600); L = r["lines"]
        check("humility is still repaired when its sentence is shown alone, Mary being in the sentence before", len(L) == 3 and "الاتضاع" in L[1]["ar"], [l["ar"] for l in L])
        pg = await page(); st = await pg.evaluate("""()=>{const s=window.__h.stopAr;return [
          s('النهارده يا أحبائي هنتكلم على داود النبي.',' داو'), s('النهارده يا أحبائي هنتكلم على داود النبي.',''), s('النهارده يا أحبائي هنتكلم على داود النبي. داود كان',''),
          s('العذراء مريم قالت: "هوذا أنا أمة الرب. ليكن',''), s('العذراء مريم قالت: "هوذا أنا أمة الرب." عايزين كل',''), s('بارك يا رب اسم مصر القديمة.',' آم'), s('بارك يا رب اسم مصر القديمة. آمين.',' وبعدين'),
          s('إيه هي بقى في آية 3. فنرجع تابوت',''), s('وبعدين قال له تعالى...',' وبعدين'), s('الرب معاك. وبعدين',''), s('إحنا كلنا رايحين دلوقتي على.',' البيت'), s('this is english speech right here.',' and')]}"""); await pg.close()
        check("Arabic finished sentence: cut only when the next has begun, never in a quotation, before Amen, after a number, dots, a joining word or under 5 words", st == [-2, -1, 6, -1, -1, -1, -2, -1, -1, -1, -1, -1], st)
        r = await stream("tailcut"); L = r["lines"]
        check("one word after a full stop starts the next sentence (Mina 2026-12-12: ربك)", len(L) == 2 and L[0]["ar"].rstrip().endswith("ابني.") and L[1]["ar"].startswith("ربك"), [l["ar"] for l in L])
        pg = await page(); tc = await pg.evaluate("()=>{const H=window.__h;return [H.tail(['قال',' لي:',' «تروح،',' إحنا',' نكره',' منك.»',' ربك']),H.tail(['روح',' بسلام',' يا',' ابني.',' ربك',' شافاك',' كمان']),H.tail(['روح',' بسلام',' يا',' ابني.',' آمين']),H.tail(['روح',' بسلام',' يا',' ابني.'])]}"); await pg.close()
        check("the cut before the first words of the next sentence: 1 or 2 words only, never Amen", tc == [5, -1, -1, -1], tc)
        M["users"] = []; e = await pieces(["لقيت معايا أنا بقول إيه؟ أبانا الذي في السماوات معاهم."], ['RAW:{"new":"I found with me, what am I saying? Our Father who art in heaven with them.","fixes":[["لقيت معايا","حلقيا معسيا"]]}', 'RAW:{"new":"I found Hilkiah with me.","names":[["لقيت","حلقيا"]]}'])
        check("an everyday word is never turned into a Bible name (Mina 2026-12-12: لقيت became Hilkiah)", M["n"] == 1 and len(e) == 1 and "Hilkiah" not in e[0], [M["n"], e])
        e = await pieces(["كما قال معلمنا بولس الرسول المساوس."], ['RAW:{"new":"As our teacher Paul the Apostle said.","fixes":[["المساوس","تيموثاوس"]]}', 'RAW:{"new":"As our teacher Paul the Apostle said Timothy.","names":[["المساوس","تيموثاوس"]]}'])
        check("a name only added to a sentence that already reads well is refused", len(e) == 1 and "Timothy" not in e[0], e)
        M["users"] = []; e = await pieces(["كما قال معلمنا بولس الرسول إلى المساوس،", "وهؤلاء المساوس جاؤوا."], ['RAW:{"new":"As our teacher Paul the Apostle said, to the Ephesians,","fixes":[["المساوس","أفسس"]]}', 'RAW:{"new":"As our teacher Paul the Apostle said, to Timothy,","names":[["المساوس","تيموثاوس"]]}', "And these came."])
        check("a name chosen for a guessed word is used for that sentence only, not kept for the service", "to Timothy" in e[0] and not any("وهؤلاء تيموثاوس" in u for u in M["users"]), [e, [u[:120] for u in M["users"]]])
        async def pieces_son(p, replies=(), son_reply="Sonnet line."):
            M.update(delay=0.3, fail_until=0, replies=list(replies), n=0, son=0, son_reply=son_reply); pg = await page(); await pg.evaluate("()=>window.__h.sonnet(true)"); r = await pg.evaluate(PIECES, p); lg = await pg.evaluate("()=>window.__h.dbg().filter(l=>/SONNET/.test(l))"); await pg.close(); return r, lg
        e, lg = await pieces_son(["قال لي ربك شافاك واتمجد اسمه معاك."], ["He said to me, your Lord has seen you, and His name is glorified with you."], "He said to me, Your Lord healed you, and His name is glorified with you.")
        check("two translators: a word with two meanings gets Sonnet's second look and its wording is shown", M["son"] == 1 and e == ["He said to me, Your Lord healed you, and His name is glorified with you."] and lg and "two meanings" in lg[0], [M["son"], e, lg])
        e, lg = await pieces_son(["النهارده هنتكلم عن المحبة في حياتنا."], ["Today we will talk about love in our lives."])
        check("two translators: an ordinary sentence stays with Haiku (no second request)", M["son"] == 0 and e == ["Today we will talk about love in our lives."], [M["son"], e])
        e, lg = await pieces_son(["قال لي تروح إحنا نكره منك."], ["He said to me: Go, we hate you."], "He said to me: Go.")
        check("two translators: English that sounds hostile gets a second look", M["son"] == 1 and e == ["He said to me: Go."], [M["son"], e, lg])
        M["son"] = 0; M["son_on"] = True; M["son_reply"] = "He said to me, Your Lord healed you."; e = await pieces(["قال لي ربك شافاك واتمجد اسمه معاك."], ["He said to me, your Lord has seen you."])
        M["son_on"] = False; check("two translators: the church link asks Sonnet too (v185)", M.get("son", 0) == 1, M.get("son"))
        M["sdelay"] = 6; e, lg = await pieces_son(["قال لي تروح إحنا نكره منك."], ["He said to me: Go, we hate you."], "He said to me: Go."); M["sdelay"] = 0
        check("two translators: a Sonnet that takes too long is not waited for (Haiku's line shows)", e == ["He said to me: Go, we hate you."] and any("over 2.5 s" in l for l in lg), [e, lg])
        # v186: Mina 2026-12-13: a plain word (مليان, full) was learned as a name and Sonnet swapped in the earlier topic
        e, lg = await pieces_son(["النهارده أول أيام كيهك.", "شهر مليان بالبركة."], ["Today is the first day of Kiahk.", 'RAW:{"new":"A month of Midian with blessing.","fixes":[["مليان","مديان"]],"unknown":[]}'], "A month of Kiahk with blessing.")
        su = [u for u in M.get("users", []) if "ordinary word" in u]
        check("Sonnet is told which plain word the first model swapped, and a topic carried over from earlier is not shown (v186)", len(e) == 2 and "Kiahk" not in e[1] and bool(su) and "مليان" in su[-1] and any("from the earlier sentences" in l for l in lg), [e, lg, len(su)])
        pg = await page(); lf = await pg.evaluate("()=>{const H=window.__h;return {odd:H.odd('مليان'),plain:H.learn('مليان','مديان','شهر مليان بالبركة','A month of Midian'),name:H.learn('تيموثاس','تيموثاوس','بولس كتب الى تيموثاس','Paul wrote to Timothy'),log:H.dbg().filter(l=>/FIX not learned|LEARNED fix/.test(l)),sadd:H.sadd('The month of Midian.','The month of Kiahk.','Earlier (context only): Kiahk begins today.',['مليان']),sadd0:H.sadd('Today is the first day.','Today is the first day of Kiahk.','Earlier: Kiahk',[])}}"); await pg.close()
        check("learned corrections: an ordinary word is never learned as a name, a misheard name still is (v186)", lf["odd"] is False and lf["plain"] is False and lf["name"] is True and any("FIX not learned" in l for l in lf["log"]), lf)
        check("Sonnet guard only acts when a plain word was swapped (v186)", lf["sadd"] == ["Kiahk"] and lf["sadd0"] == [], lf)
        pg = await page(); ms = await pg.evaluate("""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms));let calls=0;
          navigator.mediaDevices.getUserMedia=async()=>{calls++;const c=new AudioContext(),d=c.createMediaStreamDestination();return d.stream};
          try{$('gateScr').style.display='none'}catch(e){}try{$('dirAE').click()}catch(e){}await w(300);$('go').click();await w(6500);const lg=H.dbg().filter(l=>/MIC SILENT|reconnecting|MIC opened/.test(l));try{$('go').click()}catch(e){}return {calls:calls,log:lg}}"""); await pg.close()
        check("a microphone that gives pure silence is opened again by itself (v186, Mina's 06:36 test)", ms["calls"] >= 2 and any("MIC SILENT" in l for l in ms["log"]), ms)
        pg = await page(); lt = await pg.evaluate("()=>{const $=i=>document.getElementById(i);const s=$('sonnet');s.value='off';s.dispatchEvent(new Event('change'));const off=localStorage.getItem('sonnet')||'';s.value='on';s.dispatchEvent(new Event('change'));return {from:!!$('tlFrom'),to:!!$('tlTo'),sel:!!s,off:off,on:localStorage.getItem('sonnet')||''}}"); await pg.close()
        check("live test: From minute, To minute and the Sonnet switch are there, and the switch is remembered", lt["from"] and lt["to"] and lt["sel"] and "off" in lt["off"] and "on" in lt["on"], lt)
        pg = await page(); tb = await pg.evaluate("async()=>{localStorage.setItem('micMode','tab');let calls=0;navigator.mediaDevices.getUserMedia=async()=>{calls++;throw Object.assign(new Error('none'),{name:'NotFoundError'})};try{document.getElementById('gateScr').style.display='none'}catch(e){}document.getElementById('micBtn').click();await new Promise(r=>setTimeout(r,800));const ok=document.body.classList.contains('micok');localStorage.removeItem('micMode');return {ok:ok,calls:calls}}"); await pg.close()
        check("listen to a tab: the microphone button needs no microphone (the mini has none)", tb["ok"] and tb["calls"] == 0, tb)
        U1 = 'RAW:{"new":"As our teacher Paul the Apostle said, to,","unknown":["المساوس"]}'
        M["users"] = []; e = await pieces(["كما قال معلمنا بولس الرسول إلى المساوس،", "وهؤلاء المساوس."], [U1, 'RAW:{"new":"As our teacher Paul the Apostle said, to Timothy,","names":[["المساوس","تيموثاوس"]]}', "And these, Timothy."])
        check("unknown word that sounds like a name: the name is used", len(e) == 2 and "to Timothy" in e[0], e)
        check("unknown word: names that sound like it were offered", any("Names that sound like it" in u and "تيموثاوس (Timothy)" in u for u in M["users"]), [u[-200:] for u in M["users"]])
        check("the same word later in the service is written as the name", any("NEW sentence" in u and "وهؤلاء تيموثاوس" in u for u in M["users"]), [u[:200] for u in M["users"]])
        e = await pieces(["كما قال معلمنا بولس الرسول إلى المساوس،"], [U1, 'RAW:{"new":"As our teacher Paul the Apostle said, to Boaz,","names":[["المساوس","بوعز"]]}'])
        check("a name that was not offered is refused", len(e) == 1 and "Boaz" not in e[0] and e[0].startswith("As our teacher Paul"), e)
        e = await pieces(["كما قال معلمنا بولس الرسول إلى المساوس،"], ['RAW:{"new":"As our teacher Paul the Apostle said, to the Ephesians,","fixes":[["المساوس","أفسس"]]}', 'RAW:{"new":"As our teacher Paul the Apostle said, to Timothy,","names":[["المساوس","تيموثاوس"]]}'])
        check("a word the translator swapped for a guess is settled by sound too", len(e) == 1 and "to Timothy" in e[0] and "Ephes" not in e[0], e)
        e = await pieces(["الكنيسة فرحانة النهارده بيكم كلكم."], ['RAW:{"new":"The church is happy with all of you today.","unknown":["الكنيسة"]}', "SECOND REQUEST MADE"])
        check("a real Arabic word listed as unknown starts no second request", M["n"] == 1 and e == ["The church is happy with all of you today."], [M["n"], e])
        e = await pieces(["الرب راعي فلا يعوزني شيء،", "في مراع خضر يربضني،", "إلى مياه الراحة يوردني"]); check("psalm in 3 pieces: 2 lines, no repeat", len(e) == 2, e)
        e = await pieces(["بسم الآب والابن والروح القدس،", "الإله الواحد، آمين"]); check("opening prayer in 2 pieces: 1 line", len(e) == 1, e)
        e = await pieces(["يا رب ارحم يا رب ارحم"] * 3, ["Lord have mercy. Lord have mercy."] * 3); check("Lord have mercy said 3 times stays 3", len(e) == 3, e)
        e = await pieces(["حين أيضًا أيها السيد الرب الإله،", "ضابط الكل الذي أرسلته الوحيد إلى العالم، علم الناموس والوصايا،"],
            ["O Master, Lord God, the Pantocrator, who sent Your only Son into the world,", "Pantocrator, who sent Your only Son into the world, the Law and the commandments"])
        check("translator ran ahead: repeat removed", len(e) == 2 and e[1] == "The Law and the commandments", e)
        r = await stream("x", ar=LONG, en="word " * 60, gap=200, tail=7000, m={"delay": 1.5}); L = r["lines"]; d = sorted(l["late"] for l in L if l["late"] is not None)
        check("normal pace: nothing lost", r["lost"] == 0 and all(l["en"] for l in L) and len(L) >= 8, (len(L), r["lost"]))
        check("normal pace: middle line under 4 s", bool(d) and d[len(d) // 2] < 4, d)
        r = await stream("x", ar=LONG, en="word " * 60, gap=200, tail=14000, m={"delay": 1.0, "fail_until": time.time() + 5 + 14}); L = r["lines"]
        check("translator down 14 s: nothing lost", r["lost"] == 0 and all(l["en"] for l in L) and len(L) >= 8, (len(L), r["lost"]))
        # v163: English to Arabic
        pg = await page(); v = await pg.evaluate("()=>window.__h.picked()")
        check("EA: the choice of translation shows first, no microphone or Start yet", v["shown"] and not v["set"] and not v["go"], v)
        await pg.evaluate("()=>document.getElementById('dirEA').click()"); v = await pg.evaluate("()=>{const H=window.__h,c=H.cfg();return Object.assign(H.picked(),{hint:c.language_hints,tr:!!c.translation,lid:!!c.enable_language_identification,syn:(c.context.terms||[]).includes('Synaxarium'),len:JSON.stringify(c.context).length,g:H.glossEA('We read the Synaxarium and Paul wrote to Timothy.')})}")
        check("EA: tapping English to Arabic sets the screen right to left in Arabic", v["dir"] == "ea" and v["ea"] and v["rtl"] == "rtl" and v["tag"] == "ترجمة فورية" and "آمين" in v["close"] and not v["shown"] and (v["go"] or v["mic"]) and v["on"] == "dpBtn on", v)
        check("EA: hearing told English, no Soniox translation", v["hint"] == ["en"] and not v["tr"] and not v["lid"] and v["syn"] and v["len"] <= 8600, v)
        check("EA: church Arabic for words in the sentence", "السنكسار" in v["g"] and "تيموثاوس" in v["g"] and "بولس" in v["g"], v["g"])
        await pg.evaluate("()=>{document.getElementById('dirAE').click()}"); v = await pg.evaluate("()=>{const H=window.__h,c=H.cfg();return Object.assign(H.picked(),{hint:c.language_hints,tr:!!c.translation})}")
        check("EA: back to Arabic to English restores everything", v["dir"] == "ae" and not v["ea"] and v["rtl"] is None and v["tag"] == "Live Translation" and "ar" in v["hint"] and v["tr"], v)
        await pg.close()
        PEA = r"""async(p)=>{const H=window.__h;H.dir('ea');H.run(true);H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});for(const x of p){H.onFinal(x,[]);await new Promise(r=>setTimeout(r,1600))}
 await new Promise(r=>setTimeout(r,3500));return H.lines().map(l=>l.en||'')}"""
        async def pea(p, replies=()):
            M.update(delay=0.3, fail_until=0, replies=list(replies), n=0, sys=[], users=[]); pg = await page(); r = await pg.evaluate(PEA, p); await pg.close(); return r
        e = await pea(["Today, my beloved, we read the Synaxarium.", "St. Athanasius stood firm for the faith."], ["اليوم يا أحبائي نقرأ السنكسار.", "ثبت القديس أثناسيوس في الإيمان."])
        check("EA: two English sentences become two Arabic lines", e == ["اليوم يا أحبائي نقرأ السنكسار.", "ثبت القديس أثناسيوس في الإيمان."], e)
        check("EA: translator asked for formal Arabic with the church's words", any("formal Modern Standard Arabic" in x and "Synaxarium = السنكسار" in x for x in M["sys"]), [x[:120] for x in M["sys"]])
        check("EA: the day's saints are sent when a saint is named", any("Synaxarium commemorates today" in x for x in M["sys"][1:2]), [x[-200:] for x in M["sys"][1:2]])
        e = await pea(["God loves you all."], ["God loves you all."]); check("EA: an English-only reply is not shown", e == [], e)
        e = await pea(["Let us pray for the sick and the travelers,", "and for everyone who asked us to pray for them."], ["لنصلِّ من أجل المرضى والمسافرين،", "من أجل المرضى والمسافرين، ومن أجل كل من طلب منا أن نصلي من أجلهم."])
        check("EA: translator ran ahead, repeat removed", len(e) == 2 and e[1].startswith("ومن أجل كل"), e)
        M.update(delay=1.0, fail_until=0, replies=["بسم الآب والابن والروح القدس الإله الواحد، آمين.", "اليوم نتكلم عن المحبة التي علمنا إياها الرب."], n=0); pg = await page(); await pg.evaluate("()=>window.__h.dir('ea')")
        r = await pg.evaluate(STREAM, {"ar": "In the name of the Father, the Son and the Holy Spirit, one God, Amen. <end> <gap2> Today we will talk about the love that the Lord taught us. <end>", "en": ""}); await pg.close()
        check("EA: a heard English stream becomes Arabic lines, nothing lost", r["lost"] == 0 and len(r["lines"]) == 2 and all(re.search("[\u0600-\u06FF]", l["en"]) for l in r["lines"]), r)
        # v168: long English sentences cut at a natural break, never inside the opening prayer, never on a joining word
        pg = await page(); await pg.evaluate("()=>window.__h.dir('ea')")
        k = await pg.evaluate("""()=>{const H=window.__h,t=s=>{const tk=s.split(/(?= )/);const i=H.brk(s);return i<0?'':tk.slice(0,i+1).join('').trim()};return {
          moses:t('Saint Moses the Strong is a very prominent figure in the Coptic Church, and so many people know who he is'),
          short:t('We are happy, and blessed'),
          prayer:t('In the name of the Father, the Son and the Holy Spirit, one God'),
          dangle:t('We need to talk today in regards to, the fast and what it means for us'),
          fill:t('Uh, um, like, uh, we, um, and so on'),
          arab:t('النهارده يا أحبائي عايزين نتكلم عن المحبة، والمحبة اللي ربنا علمها لنا')}}""")
        check("EN cut: a long sentence closes at its last natural break", k["moses"] == "Saint Moses the Strong is a very prominent figure in the Coptic Church,", k)
        check("EN cut: under 6 real words, the opening prayer, a joining word, filler words and Arabic are never cut", k["short"] == "" and k["prayer"] == "" and not k["dangle"].endswith("regards to,") and k["fill"] == "" and k["arab"] == "", k)
        h = await pg.evaluate("()=>{const H=window.__h,w=H.hold('WEAK WI-FI \\u00b7 RECONNECTING'),n=H.hold('');H.dir('ae');const w2=H.hold('WEAK WI-FI \\u00b7 CATCHING UP'),n2=H.hold('');return {w,n,w2,n2}}")
        check("weak Wi-Fi: notice in Arabic and English, Arabic first in English to Arabic, English first otherwise, and the normal lines come back", h["w"]["weak"] and "قد تتأخر الترجمة" in h["w"]["a"] and "may be delayed" in h["w"]["b"] and h["w"]["bshow"] == "block" and "may be delayed" in h["w2"]["a"] and "قد تتأخر" in h["w2"]["b"] and not h["n2"]["weak"] and h["n2"]["a"] == "Live Translation" and h["n"]["a"] == "ترجمة فورية", h)
        f = await pg.evaluate("()=>{const H=window.__h;return {s:H.sysEA(),v:H.verseEA('For God so loved the world that he gave his one and only Son'),v2:H.verseEA('Today we will talk about the love of our church family')}}")
        check("EA: fast means fasting in church unless it is plainly speed, and the two meanings are kept apart", "fasting (الصوم" in f["s"] and "never the same Arabic word for both" in f["s"], f["s"][-500:])
        check("EA: a quoted verse is found for the Van Dyck guide, ordinary talk is not", f["v"] == "John 3:16" and f["v2"] == "", [f["v"], f["v2"]])
        await pg.close()
        M.update(delay=0.5, fail_until=0, replies=["القديس موسى القوي شخصية بارزة جدًا في الكنيسة القبطية الأرثوذكسية،", "وكثيرون يعرفون من هو،", "وفي الواقع يوجد دير باسمه في تكساس."], n=0); pg = await page(); await pg.evaluate("()=>window.__h.dir('ea')")
        r = await pg.evaluate(STREAM, {"ar": "Saint Moses the Strong is a very prominent figure in the Coptic Orthodox Church, and so many people know who he is, and in fact there is a monastery in his name in Texas. <end>", "en": "", "gap": 250, "tail": 5000}); await pg.close()
        check("EA stream: a 32-word English sentence shows in more than one piece, all translated, nothing lost", len(r["lines"]) >= 2 and r["cuts"] >= 1 and r["lost"] == 0 and all(l["en"] for l in r["lines"]), r)
        # v170: the button on the translation screen switches direction without stopping
        M.update(delay=0.3, fail_until=0, replies=[], map={"النهارده يا أحبائي": "Today, my beloved, we want to talk about love.", "Today we talk": "اليوم نتكلم عن المحبة.", "والمحبة لا تسقط": "And love never fails."}, n=0, sys=[], users=[]); pg = await page()
        w = await pg.evaluate(r"""async()=>{const H=window.__h,sl=ms=>new Promise(r=>setTimeout(r,ms));H.dir('ae');H.run(true);H.ui();const b0=H.swBtn();
          H.DG.ws={__sn:true,readyState:3};H.DG.live=true;H.setSX({ar:'النهارده يا أحبائي عايزين نتكلم عن المحبة',en:'',nfAr:'',nfEn:'',at:0,shown:0});
          const s1=H.sw();const b1=H.swBtn();await sl(400);H.onFinal('Today we talk about love.',[]);await sl(4500);
          await sl(2700);const s2=H.sw();await sl(400);H.onFinal('والمحبة لا تسقط أبدا.',[]);await sl(4500);
          return {b0,b1,s1,s2,lines:H.lines().map(l=>({ar:l.ar,en:l.en||'',d:l.dir||'ae'})),st:H.state()}}""")
        await pg.close()
        check("switch: the button is not on the translation screen (removed in v173)", not w["b0"]["show"] and not w["b1"]["show"], [w["b0"], w["b1"]])
        check("switch: goes to the other direction and back, keeps translating, never left paused", w["s1"]["dir"] == "ea" and w["s2"]["dir"] == "ae" and w["s2"]["n"] == 2 and w["st"] == 1, [w["s1"], w["s2"], w["st"]])
        L = w["lines"]
        check("switch: the half-heard sentence is finished in the old direction, then each language goes its own way", len(L) == 3 and L[0]["d"] == "ae" and L[0]["en"].startswith("Today, my beloved") and L[1]["d"] == "ea" and L[1]["en"] == "اليوم نتكلم عن المحبة." and L[2]["d"] == "ae" and L[2]["en"] == "And love never fails.", L)
        U = M.get("users", [])
        UA = [u for u in U if "النهارده يا أحبائي" in u]; UE = [u for u in U if "Today we talk" in u]; UB = [u for u in U if "والمحبة لا تسقط" in u]
        check("switch: words in the other language are never sent as context or as 'what comes next'", len(U) == 3 and len(UA) == len(UE) == len(UB) == 1 and "Today we" not in UA[0] and "النهارده" not in UE[0] and "اليوم نتكلم" not in UB[0] and "Today we talk" not in UB[0], [u[:200] for u in U])
        M.pop("map", None)
        # v172/v173: the box color tells the page (yellow = English words, light blue = Arabic words), and a faded button answers the second quick tap
        cx = await b.new_context(viewport={"width": 393, "height": 852}, has_touch=True, is_mobile=True); pg = await cx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.route("**/*workers.dev/**", route); await pg.route("**/api.katameros.app/**", lambda r: r.abort()); await pg.route("**/fonts.g*/**", lambda r: r.abort())
        await pg.goto(url); await pg.wait_for_timeout(5000)
        await pg.evaluate("()=>{const H=window.__h;try{document.getElementById('gateScr').style.display='none'}catch(e){}H.dir('ae');H.run(true);H.ui();H.dir('ae');H.DG.ws={__sn:true,readyState:3};H.DG.live=true;document.getElementById('cbox').style.transition='none'}")
        look = "()=>({st:window.__h.state(),idle:document.body.classList.contains('idle'),sw:getComputedStyle(document.getElementById('dirSw')).display,box:getComputedStyle(document.getElementById('cbox')).backgroundColor,pat:getComputedStyle(document.getElementById('cbox')).backgroundImage.indexOf('data:image/png')>=0,fr:getComputedStyle(document.body,'::after').borderTopColor,bar:getComputedStyle(document.getElementById('liveTag')).backgroundColor,bot:getComputedStyle(document.getElementById('betaNote')).backgroundColor})"
        c0 = await pg.evaluate(look); await pg.evaluate("()=>window.__h.dir('ea')"); c3 = await pg.evaluate(look); await pg.evaluate("()=>window.__h.dir('ae')"); c4 = await pg.evaluate(look)
        G, Bl, Rd, Cr = "rgb(31, 95, 58)", "rgb(30, 58, 110)", "rgb(163, 38, 38)", "rgb(214, 212, 196)"
        check("v201 look: the same cream cross box on both pages; green around English words, blue around Arabic words, and back", all(c["box"] == Cr and c["pat"] for c in (c0, c3, c4)) and [c0["fr"], c0["bar"], c0["bot"]] == [G, G, G] and [c3["fr"], c3["bar"], c3["bot"]] == [Bl, Bl, Bl] and [c4["fr"], c4["bar"]] == [G, G] and c0["sw"] == "none", [c0, c3, c4])
        await pg.evaluate("()=>window.__h.hold('WEAK WI-FI \\u00b7 RECONNECTING')"); w1 = await pg.evaluate(look); await pg.evaluate("()=>{window.__h.dir('ea')}"); w2 = await pg.evaluate(look); await pg.evaluate("()=>{window.__h.hold('');window.__h.dir('ae')}"); w3 = await pg.evaluate(look)
        check("v201 weak Wi-Fi: frame and both bars turn red on either page, the box stays, and the page color returns", [w1["fr"], w1["bar"], w1["bot"], w1["box"]] == [Rd, Rd, Rd, Cr] and [w2["fr"], w2["bar"], w2["bot"]] == [Rd, Rd, Rd] and [w3["fr"], w3["bar"], w3["bot"]] == [G, G, G], [w1, w2, w3])
        xy = await pg.evaluate("()=>{const r=document.getElementById('pause').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
        await pg.wait_for_timeout(5500); t1 = await pg.evaluate(look)
        await pg.touchscreen.tap(xy[0], xy[1]); await pg.wait_for_timeout(150); t2 = await pg.evaluate(look)
        await pg.touchscreen.tap(xy[0], xy[1]); await pg.wait_for_timeout(400); t3 = await pg.evaluate(look); await cx.close()
        check("faded buttons on a phone: the first tap only brings them back, a quick second tap presses Pause", t1["idle"] and t2["st"] == 1 and not t2["idle"] and t3["st"] == 3, [t1, t2, t3])
        # v174: Mina 2026-12-09: words were lost while the microphone took 7 to 14 s to open and the screen showed no box
        pg = await page(); x = await pg.evaluate(MICT); await pg.close()
        check("slow microphone: the box is on the screen from Start and says the microphone is opening", x["boxAt0"] is not None and x["boxSlow"].startswith("Opening the microphone") and x["st1"] == 1, x)
        check("box note stays still while he speaks before the first sentence (no swapping with the dots)", x["boxOpen"].startswith("Listening"), x["boxOpen"])
        check("slow microphone: the log times each step of opening the sound", any("MIC opened by the device in 2." in l for l in x["log1"]) and any("MIC sound system ready" in l for l in x["log1"]) and any("MIC first sound arrived" in l for l in x["log1"]), x["log1"])
        check("after Stop, hiding the page ends the service and lets go of the microphone", x["closing"] and x["stAfterHide"] == 0 and x["stopped"] >= 1, x)
        check("microphone button keeps the microphone open; let go when the page is hidden and opened again when it comes back", x["premic"] and x["callsBtn"] == 1 and x["hidRel"] and x["backOpen"], x)
        check("Start after the microphone button uses the sound system made at the tap", any("sound system already made" in l for l in x["log2"]), x["log2"])
        check("Start after the microphone button listens at once, no second opening, box says Listening (Arabic first for English to Arabic)", x["callsStart"] == 0 and x["st2"] == 1 and x["boxFast"].startswith("جارٍ الاستماع") and any("MIC already open" in l for l in x["log2"]) and not x["premicAfter"], x)
        # v175: the opening prayer is shown at its Amen (no wait for the pause); English to Arabic fixed prayers; a look-ahead line is not shown twice
        r = await stream("x", ar="بسم الآب والابن والروح القدس الإله الواحد آمين", en="", gap=200, tail=1500); L = r["lines"]
        check("opening prayer shown at its Amen without waiting for the pause", len(L) == 1 and L[0]["fx"] == 1 and L[0]["en"].startswith("In the name of the Father"), L)
        M.update(n=0, replies=[], delay=0.3); pg = await page()
        o = await pg.evaluate("""async()=>{const H=window.__h,w=ms=>new Promise(r=>setTimeout(r,ms));H.dir('ea');H.run(true);H.DG.ws={__sn:true};H.DG.live=true;H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});
          const ws='In the name of the Father, and the Son, and the Holy Spirit, one God. Amen.'.split(' ');let i=0;for(const x of ws){H.sxMessage({tokens:[{text:(i?' ':'')+x,is_final:true,confidence:0.9}]});i++;await w(150)}
          await w(1500);return H.lines().map(l=>({en:l.en||'',fx:l.fixed?1:0}))}""")
        await pg.close(); n_open = M["n"]
        check("English to Arabic: opening prayer shown in its fixed Arabic at its Amen, no translator", len(o) == 1 and o[0]["fx"] == 1 and o[0]["en"] == "بسم الآب والابن والروح القدس، الإله الواحد، آمين." and n_open == 0, [o, n_open])
        e = await pea(["Lord have mercy, Lord have mercy, Lord have mercy."]); n_l = M["n"]
        check("English to Arabic: a set prayer is shown in its fixed Arabic, no translator", len(e) == 1 and (e[0].count("ارحم") + e[0].count("إرحم")) == 3 and n_l == 0, [e, n_l])
        e = await pea(["Lord have mercy on all of us today, my beloved."], ["يا رب ارحمنا جميعًا اليوم يا أحبائي."]); n_l2 = M["n"]
        check("English to Arabic: a sermon sentence that only sounds like a prayer still goes to the translator", e == ["يا رب ارحمنا جميعًا اليوم يا أحبائي."] and n_l2 == 1, [e, n_l2])
        LOOK = r"""async(p)=>{const H=window.__h,w=ms=>new Promise(r=>setTimeout(r,ms));H.run(true);H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});const k=setInterval(()=>H.speak(),200);
          for(const x of p){H.onFinal(x,[]);await w(1600)}clearInterval(k);await w(5000);return H.lines().map(l=>l.en||'')}"""
        async def look(p, replies):
            M.update(delay=0.3, fail_until=0, replies=[], n=0, map={"NEW sentence to correct and translate:\n" + a[:12]: t for a, t in zip(p, replies)}); pg = await page(); r = await pg.evaluate(LOOK, p); await pg.close(); M.pop("map", None); return r
        e = await look(["أيها الأحباء.", "لكن ربنا علمنا إزاي نكون بسطاء إزاي يتكلم مع الأشرار وإزاي يتكلم مع هيرودس ومع بيلاطس", "كان شجاع وإزاي يتكلم عن يعني مواضيع كثيرة."],
            ["My beloved.", "But the Lord taught us how to be simple, how He spoke with the wicked, and how He spoke with Herod and with Pilate, and how He was bold and spoke about many topics.", "He was bold, and how He spoke about, you know, many topics."])
        check("a sentence already written into the line before (look-ahead) is not shown again", len(e) == 2 and e[1].endswith("many topics."), e)
        e = await look(["أيها الأحباء.", "ربنا بيحبنا كلنا ومش عايز حد فينا يضيع أبدا", "والمحبة دي هي اللي بتغير حياتنا كل يوم."],
            ["My beloved.", "God loves us all and does not want any of us to be lost, ever.", "And this love is what changes our lives every day."])
        check("a new sentence after a look-ahead is still shown", len(e) == 3, e)
        # v178: the answer as a stream, the sentence released before the look back at the previous sentence, and the shorter wait on a request that hangs
        pg = await page()
        ev = await pg.evaluate("""()=>{const E=window.__h.early,A='{"new":"He said \\\\"unknown\\\\" things [x].","fixes":[["ا]ب","ج"]],"unknown":["ك"]';
          return {none1:E('{"new":"Hello'),none2:E('{"new":"Hello there.","fixes":[["a","b"]'),none3:E(A.slice(0,-1)),ok:E(A),ok2:E('Answer:\\n'+A+',"previous":"The line bef'),late:E(A+',"previous":"x"}'),old:E('{"new":"A.","previous":"B.","fixes":[],"unknown":[]')}}""")
        await pg.close()
        check("early release: nothing until new, fixes and unknown are complete", ev["none1"] is None and ev["none2"] is None and ev["none3"] is None, ev)
        check("early release: ready once unknown has closed, brackets and quotes inside the text do not fool it", bool(ev["ok"]) and ev["ok"]["new"] == 'He said "unknown" things [x].' and ev["ok"]["unknown"] == ["ك"] and bool(ev["ok2"]) and bool(ev["late"]), ev)
        check("early release: never when the previous sentence was written before the fixes (old order)", ev["old"] is None, ev)
        P2 = ["ربنا بيحبنا كلنا ومش عايز حد فينا يضيع.", "والمحبة دي هي اللي بتغير حياتنا كل يوم."]
        M.update(sse=True, sse_n=0); e = await pieces(P2, ["God loves us all and does not want any of us lost.", 'RAW:{"new":"And this love is what changes our lives every day.","fixes":[],"unknown":[],"previous":"God loves us all and does not want any of us to be lost."}'])
        check("a streamed answer is read: the sentence is shown and the previous one is revised", M.get("sse_n") == 1 and e == ["God loves us all and does not want any of us to be lost.", "And this love is what changes our lives every day."], [M.get("sse_n"), e])
        M.update(sse=False); e = await pieces(P2, ["God loves us all and does not want any of us lost.", 'RAW:{"new":"And this love is what changes our lives every day.","fixes":[],"unknown":[],"previous":"God loves us all and does not want any of us to be lost."}'])
        check("a server that does not stream still works the old way", e == ["God loves us all and does not want any of us to be lost.", "And this love is what changes our lives every day."], e)
        EARLY = r"""async(cut)=>{const H=window.__h,w=ms=>new Promise(r=>setTimeout(r,ms));H.run(true);H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});
          const f0=window.fetch.bind(window),enc=new TextEncoder(),ev=o=>enc.encode('event: '+o.type+'\ndata: '+JSON.stringify(o)+'\n\n'),d=t=>ev({type:'content_block_delta',index:0,delta:{type:'text_delta',text:t}});
          window.fetch=(u,o)=>{let b={};try{b=JSON.parse(o&&o.body||'{}')}catch(e){}if(!/workers\.dev\/\?d=/.test(String(u))||!b.stream)return f0(u,o);
            return Promise.resolve(new Response(new ReadableStream({async start(c){c.enqueue(ev({type:'message_start',message:{usage:{input_tokens:5}}}));await w(300);
              c.enqueue(d('{"new":"And this love is what '));await w(100);c.enqueue(d('changes our lives every day.","fixes":[],"unkn'));await w(100);c.enqueue(d('own":[]'));await w(3000);
              if(cut){c.error(new Error('line dropped'));return}
              c.enqueue(d(',"previous":"God loves us all and does not want any of us to be lost."}'));c.enqueue(ev({type:'message_delta',usage:{output_tokens:40}}));c.enqueue(ev({type:'message_stop'}));c.close()}}),{status:200,headers:{'content-type':'text/event-stream'}}))};
          H.onFinal('ربنا بيحبنا كلنا ومش عايز حد فينا يضيع.',[]);await w(1600);const t0=Date.now();H.onFinal('والمحبة دي هي اللي بتغير حياتنا كل يوم.',[]);
          let at=null;for(let i=0;i<60&&at===null;i++){await w(50);const L=H.lines();if(L[1]&&L[1].en)at=Date.now()-t0}
          const mid=H.lines().map(l=>l.en||'');await w(4500);return {at:at,mid:mid,end:H.lines().map(l=>l.en||''),log:H.dbg().filter(l=>/EARLY|not translated|hiccup/.test(l))}}"""
        M.update(delay=0.3, fail_until=0, replies=["God loves us all and does not want any of us lost."], n=0); pg = await page(); o = await pg.evaluate(EARLY, False); await pg.close()
        check("the sentence is on its way to the screen before the rest of the answer has arrived", o["at"] is not None and o["at"] < 1500 and o["mid"][1] == "And this love is what changes our lives every day." and o["mid"][0].endswith("lost."), o)
        check("the look back at the previous sentence is applied when it arrives, and the time won is logged", o["end"][0] == "God loves us all and does not want any of us to be lost." and any("EARLY saved" in l for l in o["log"]), o)
        M.update(delay=0.3, fail_until=0, replies=["God loves us all and does not want any of us lost."], n=0); pg = await page(); o = await pg.evaluate(EARLY, True); await pg.close()
        check("an answer cut off after the sentence was complete keeps the sentence and asks nothing twice", o["at"] is not None and len(o["end"]) == 2 and o["end"][1] == "And this love is what changes our lives every day." and not any("not translated" in l or "hiccup" in l for l in o["log"]) and M["n"] == 1, [o, M["n"]])
        HANG = r"""async()=>{const H=window.__h,w=ms=>new Promise(r=>setTimeout(r,ms));H.run(true);H.setSX({ar:'',en:'',nfAr:'',nfEn:'',at:0,shown:0});const t0=Date.now();H.onFinal('ربنا بيحبنا كلنا ومش عايز حد فينا يضيع.',[]);
          let at=null;for(let i=0;i<150&&at===null;i++){await w(100);const L=H.lines();if(L[0]&&L[0].en)at=Date.now()-t0}return {at:at,log:H.dbg().filter(l=>/hiccup/.test(l)).length}}"""
        M.update(delay=0.3, fail_until=0, replies=[], n=0, hang=1); pg = await page(); o = await pg.evaluate(HANG); await pg.close(); M["hang"] = 0
        check("a translation request that hangs is given up after 6 s and the sentence still arrives (under 11 s; it was over 17 s)", o["at"] is not None and 6000 <= o["at"] < 11000 and o["log"] == 1, o)
        # v179: the names in today's readings go to the hearing first
        pg = await page()
        rt = await pg.evaluate("""async()=>{const H=window.__h,d=new Date().toISOString().slice(0,10),base=H.terms();
          localStorage.setItem('autoReading',JSON.stringify({date:d,title:'t',pairs:[['وَكَانَ بَرْنَابَا وَسِيلَا فِي أَنْطَاكِيَةَ، وَبَرْنَابَا كَلَّمَ ٱلْيَهُودَ فِي ٱلسَّبْتِ عَنِ ٱلْكِتَابِ عَلَى رُتْبَةِ','Barnabas and Silas were in Antioch'],['ثُمَّ جَاءَ بِيلَاطُسُ إِلَى بَرْنَابَا','Then Pilate came to Barnabas']]}));
          const t=H.terms(),i=x=>t.indexOf(x);return {bar:i('برنابا'),sil:i('سيلا'),pil:i('بيلاطس'),sab:i('السبت'),book:i('الكتاب'),rank:i('رتبة'),first:t.slice(0,12),ctx:H.ctxLen(),had:base.indexOf('سيلا')}}""")
        await pg.close()
        check("today's readings: the names in them lead the hearing word list, most named first", 0 <= rt["bar"] < rt["sil"] < 40 and 0 <= rt["pil"] < 40 and rt["bar"] < rt["pil"], rt)
        check("today's readings: ordinary words (the Sabbath, the Book, and a word wrongly paired with a name in the list) are not pushed to the hearing", rt["sab"] < 0 and rt["book"] < 0 and rt["rank"] < 0, rt)
        check("today's readings: the word list still fits the hearing service", rt["ctx"] <= 8600, rt["ctx"])
        # v196: a verse quoted inside a sentence is found as a wording guide; ordinary talk is not; today's uncommon reading words reach the hearing
        pg = await page()
        vg = await pg.evaluate("""async()=>{const H=window.__h,r=t=>{const v=H.vg(t);return v?v.ref:''};const d=new Date().toISOString().slice(0,10);
          const o={acts:r('يقول لمجمع السنهدريم: ينبغي أن يطاع الله أكثر من الناس.'),bread:r('مكتوب: أنا هو الرب إلهك. مكتوب: ليس بالخبز وحده يحيا الإنسان.'),magn:r('تعظم نفسي الرب وتبتهج روحي بالله مخلصي لأنه نظر إلى اطلاع أمته'),
            talk:r('النهارده يا أحبائي عايزين نتكلم عن المحبة اللي ربنا علمها لنا في حياتنا كل يوم'),mic:r('لا، لا، نتكلم ميكروفون علشان الناس كلها تسمع الكلام ده كويس'),book:r('الكلام ده مكتوبة في آخر الكتاب المقدس زي ما إحنا عارفين كلنا')};
          localStorage.setItem('autoReading',JSON.stringify({date:d,title:'t',pairs:[['لِأَنَّهُ نَظَرَ إِلَى ٱتِّضَاعِ أَمَتِهِ. فَهُوَذَا مُنْذُ ٱلْآنَ جَمِيعُ ٱلْأَجْيَالِ تُطَوِّبُنِي','For he has looked at the humble state of his servant'],['قُوَّةُ ٱلْعَلِيِّ تُظَلِّلُكِ وَٱسْمُهُ يَسُوعُ','The power of the Most High will overshadow you']]}));
          const t=H.terms();o.hum=t.indexOf('اتضاع');o.shade=t.indexOf('تظللك');o.name=t.indexOf('واسمه');o.ctx=H.ctxLen();o.open=t[0];return o}""")
        await pg.close()
        check("verse guide: a verse said after a lead-in is found (Acts 5:29, Matthew 4:4 or Luke 4:4)", vg["acts"].startswith("Acts 5:29") and ("4:4" in vg["bread"]), vg)
        check("verse guide: the Magnificat is found even with humility misheard", vg["magn"].startswith("Luke 1:4"), vg)
        check("verse guide: ordinary talk gets no verse", vg["talk"] == "" and vg["mic"] == "" and vg["book"] == "", vg)
        check("today's readings: their uncommon words (humility, overshadow) reach the hearing, an ordinary word does not", 0 <= vg["hum"] < 60 and 0 <= vg["shade"] < 60 and vg["name"] < 0, vg)
        check("today's readings: with the uncommon words the list still fits and the opening prayer still leads", vg["ctx"] <= 8600 and vg["open"].startswith("بسم الآب"), vg)
        # v197: a long service leaves in parts while it runs, and the part that leaves at a closing page fits what the browser will finish
        M["reports"] = []; M.update(delay=0.3, fail_until=0, replies=[], n=0); pg = await page()
        k = await pg.evaluate("""async()=>{const H=window.__h,$=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms)),o={};H.run(true);H.began(Date.now());H.sermon.start();H.onFinal('ربنا موجود معانا النهارده',[]);await w(2500);
          const b0=H.began();H.part.tick();await w(400);o.young=H.began()===b0;H.began(Date.now()-13*60000);const b1=H.began();H.part.tick();await w(900);o.moved=H.began()>b1+12*60000;o.st=H.state();o.left=localStorage.getItem('pendingParts');o.safe=!!localStorage.getItem('pendingReport');
          H.part.tick();await w(300);H.onFinal('المحبة لا تسقط أبدا يا أحبائي',[]);await w(2500);$('go').click();await w(7500);return o}"""); R = M["reports"]; await pg.close()
        check("long service: nothing is sent early, and after 5 minutes the part so far leaves while the service carries on", k["young"] and k["moved"] and k["st"] == 1 and not k["left"] and not k["safe"] and len(R) >= 1 and len(R[0].get("text", [])) == 1 and "REPORT part sent after 5 minutes" in R[0].get("log", "") and R[0].get("minutes", 0) >= 12.9, [k, len(R), str(R[:1])[:300]])
        check("long service: the rest is the next part, no sentence twice, no empty part in between", len(R) == 2 and len(R[1].get("text", [])) == 1 and R[1]["text"][0]["ar"] != R[0]["text"][0]["ar"] and "NEXT PART: what came before was reported after 5 minutes" in R[1].get("log", ""), [len(R), str(R[1:])[:300]])
        # v198: every part of one running service carries the same sermon id, so the sheet keeps one row per sermon
        check("one sermon: both parts carry the same sermon id, numbered 1 and 2", len(R) == 2 and bool(R[0].get("sermon")) and R[0].get("sermon") == R[1].get("sermon") and R[0].get("part") == 1 and R[1].get("part") == 2 and R[0]["sermon"].endswith("Z") and "-20" in R[0]["sermon"], [r.get("sermon") for r in R] + [r.get("part") for r in R])
        pg = await page()
        sm = await pg.evaluate("""async()=>{const H=window.__h,a=H.sermon.start(),b=H.sermon.start();localStorage.setItem('sermonAt',String(Date.now()-90000));const c=H.sermon.start();await new Promise(r=>setTimeout(r,20));localStorage.setItem('sermonAt',String(Date.now()-200000));const d=H.sermon.start();return {a,b,c,d,now:H.sermon.id()}}"""); await pg.close()
        check("one sermon: a Start within 2 minutes of the last sign of life keeps the sermon id, a later Start makes a new one", sm["a"] == sm["b"] == sm["c"] and sm["d"] != sm["a"] and sm["now"] == sm["d"], sm)
        # v199: one report at a time from this device (the church server can lose one of two that arrive in the same instant)
        M["reports"] = []; M.update(rep_delay=0.8, rep_max=0, rep_in=0); pg = await page()
        await pg.evaluate("""async()=>{const H=window.__h,w=ms=>new Promise(r=>setTimeout(r,ms));H.run(true);H.began(Date.now()-6*60000);H.sermon.start();H.onFinal('سلام لكم جميعا يا أحبائي',[]);await w(2500);
          await H.rq.add(JSON.stringify({began:new Date(Date.now()-3600000).toISOString(),ended:new Date(Date.now()-3500000).toISOString(),devCode:'WAITED',sentences:0,text:[],log:'0.0s an older report that was waiting on this device'}));
          H.part.tick();H.rq.flush();await w(4500)}"""); await pg.close()
        sent = [r.get("devCode") == "WAITED" for r in M["reports"]]
        check("one at a time: a part and a waiting report that leave together are sent one after the other, and both arrive", M["rep_max"] == 1 and len(M["reports"]) == 2 and sorted(sent) == [False, True], [M["rep_max"], len(M["reports"]), sent])
        M.update(rep_delay=0)
        pg = await page()
        f = await pg.evaluate("""()=>{const H=window.__h,L=[],mk=n=>{const t=[];for(let i=0;i<n;i++)t.push({ar:'النهارده يا أحبائي عايزين نتكلم عن المحبة اللي ربنا علمها لنا',en:'Today my beloved we want to talk about the love that God taught us',s:1.2,sp:2.2});return t};
          for(let i=0;i<1500;i++){const s=(i*0.5).toFixed(1)+'s ';L.push(s+'audio frames 66 voiced 98% avg 0.0836 max 0.2305 floor 0.0031 thresh 0.0104 chunk 0.0s spoken 0.0s ctx running');if(i%6==0)L.push(s+'STREAM heard: النهارده يا أحبائي عايزين نتكلم عن المحبة');if(i%50==0)L.push(s+'HOLD line lost: keeping the sound');if(i%7==0)L.push(s+'TRANSLATE hiccup, trying again')}
          const o={began:'x',text:mk(60),log:L.join('\\n'),logShortened:false},before=H.part.bytes(JSON.stringify(o)),j=JSON.parse(H.part.fit(o)),c=re=>(j.log.match(re)||[]).length;
          const small={began:'x',text:mk(3),log:'0.0s START\\n1.0s audio frames 1',logShortened:false},sj=JSON.parse(H.part.fit(small));
          const huge={began:'x',text:mk(400),log:L.join('\\n'),logShortened:false},hj=JSON.parse(H.part.fit(huge));
          return {before,after:H.part.bytes(JSON.stringify(j)),text:j.text.length,heard:c(/STREAM heard/g),hold:c(/HOLD line lost/g),hic:c(/TRANSLATE hiccup/g),meter:c(/audio frames/g),short:j.logShortened,first:j.log.split('\\n')[0],smallSame:sj.log===small.log&&!sj.logShortened,hugeText:hj.text.length}}"""); await pg.close()
        check("closing page: a large report is thinned to under 60,000 bytes with every caption, every heard line and every problem line kept", f["before"] > 150000 and f["after"] <= 60000 and f["text"] == 60 and f["heard"] == 250 and f["hold"] == 30 and f["hic"] == 215 and f["meter"] == 0 and f["short"] and f["first"].startswith("0.0s LOG thinned"), f)
        check("closing page: a small report is left as it is, and captions are never dropped to make one fit", f["smallSame"] and f["hugeText"] == 400, f)
        # v200: a box never ends in the middle of a phrase, and the box uses the room under it on an iPad and a phone held sideways
        pg = await page()
        t = await pg.evaluate("""()=>{const T=window.__h.box.tail;return ["We begin, as always, in the name of","in the name of","Also, the servant, while he serves, must","And I brought up what I","He has seen you, and His name is glorified with you,","God loves us all and does not want any of us lost","God loves us all.","Then he went up to the mountain with his"].map(T)}""")
        check("unfinished words at the end of a piece: found back to the last comma or over the small joining words, and a piece that ends at a pause, a full stop or a full word keeps all its words",
              t == ["in the name of", "in the name of", "must", "what I", "", "", "", "to the mountain with his"], t)
        BOXQ = r"""async(p)=>{const H=window.__h,B=H.box,w=ms=>new Promise(r=>setTimeout(r,ms));H.run(true);H.ui();const k=setInterval(()=>B.push&&0,1e6),snaps=[];
          for(const x of p){B.push(x[0]);await w(300);snaps.push({u:B.units(),p:B.pend(),h:B.hold()});await w(x[1])}clearInterval(k);
          const c=document.getElementById('cbox').getBoundingClientRect(),n=document.getElementById('betaNote').getBoundingClientRect(),f=document.querySelector('footer');
          return {snaps,u:B.units(),p:B.pend(),h:B.hold(),box:[Math.round(c.top),Math.round(c.bottom),Math.round(c.height)],note:Math.round(n.top),vh:innerHeight,pos:getComputedStyle(f).position}}"""
        r = await pg.evaluate(BOXQ, [["We thank God for this day.", 2800], ["We begin, as always, in the name of", 1500], ["Jesus Christ our Lord, who loves us all.", 3200]]); await pg.close()
        allu = r["u"] + r["p"]; s1 = r["snaps"][1]
        check("a piece cut in the middle of a phrase: its last words wait, and they open the next words together",
              s1["h"] == "in the name of" and not any(x.endswith("in the name of") for x in s1["u"] + s1["p"]) and any("in the name of Jesus Christ our Lord" in x for x in allu) and r["h"] == "", [s1, allu])
        check("iPad sideways: the box reaches down to the bottom tag (a small even gap) and is taller than before, the Pause and Stop row lies over it",
              r["pos"] == "fixed" and 4 <= r["note"] - r["box"][1] <= 24 and r["box"][2] >= 0.40 * r["vh"], r)
        pg = await page()
        r = await pg.evaluate(BOXQ, [["We thank God for this day.", 2800], ["Also, the servant, while he serves, must", 5200], ["He came to the church,", 2800], ["Mary went home.", 2800], ["He prayed for a long time,", 2800], ["and he thanked God.", 3200]]); await pg.close()
        allu = r["u"] + r["p"]; words = " ".join(allu)
        check("words that waited are shown when nothing follows, and no word is lost or shown twice",
              r["snaps"][1]["h"] == "must" and words.count("must") == 1 and words.count("Also, the servant, while he serves,") == 1 and r["h"] == "", [r["snaps"][1], allu])
        check("a new sentence is not pulled into the box of an unfinished one, but its own next words are",
              not any("church, Mary" in x for x in allu) and any("He prayed for a long time, and he thanked God." in x for x in allu), allu)
        pg = await page(); await pg.set_viewport_size({"width": 390, "height": 844}); await pg.wait_for_timeout(300)
        r = await pg.evaluate(BOXQ, [["We thank God for this day.", 2500]]); await pg.close()
        check("upright phone: the box is as before (42% of the height, over the bottom tag)", r["pos"] == "fixed" and abs(r["box"][2] - 0.42 * r["vh"]) <= 3 and 4 <= r["note"] - r["box"][1] <= 24, r)
        pg = await page(); await pg.set_viewport_size({"width": 844, "height": 390}); await pg.wait_for_timeout(300)
        r = await pg.evaluate(BOXQ, [["We thank God for this day.", 2500]]); await pg.close()
        check("phone held sideways: the box is taller and reaches down to the bottom tag", r["pos"] == "fixed" and r["box"][2] >= 0.55 * r["vh"] and 4 <= r["note"] - r["box"][1] <= 24 and r["box"][0] >= 60, r)
        # v203: turning the screen and turning it back leaves every caption where it was, and a phone has its size from the first second
        TURNQ = r"""async(p)=>{const H=window.__h,B=H.box,w=ms=>new Promise(r=>setTimeout(r,ms));try{document.getElementById('gateScr').style.display='none'}catch(e){}H.run(true);H.ui();
          for(const t of p){B.push(t);await w(1200)}for(let i=0;i<60&&B.pend().length;i++)await w(1000);await w(3000);return 1}"""
        TURNS = r"""()=>{const q=s=>Array.prototype.map.call(document.querySelectorAll(s),el=>{const r=el.getBoundingClientRect();return [el.textContent.trim().slice(0,40),Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),getComputedStyle(el).fontSize]});
          return {fs:getComputedStyle(document.documentElement).getPropertyValue('--fs').trim(),hist:q('#hist p:not(.out) .hi'),box:q('#cbox .bx:not(.out) .bt'),cbox:q('#cbox').map(x=>x.slice(1,5))}}"""
        FSQ = "()=>getComputedStyle(document.documentElement).getPropertyValue('--fs').trim()"
        for nm, vw, vh, want in (("phone", 440, 956, "36px"), ("iPad", 810, 1080, "46px")):
            pg = await b.new_page(viewport={"width": vw, "height": vh}); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.route("**/*workers.dev/**", route); await pg.route("**/api.katameros.app/**", lambda r: r.abort()); await pg.route("**/fonts.g*/**", lambda r: r.abort())
            await pg.add_init_script("try{localStorage.setItem('sonnet','off')}catch(e){}"); await pg.goto(url); await pg.wait_for_timeout(4000)
            f0 = await pg.evaluate(FSQ)
            check(nm + ": the text size is fitted to the screen when the app opens, with no turn needed", f0 == want, f0)
            await pg.evaluate(TURNQ, ["We thank God for this day.", "We begin, as always, in the name of the Father, the Son, and the Holy Spirit, one God, Amen.", "My beloved, each one of us needs the Lord to open the eyes of his heart.", "So let us ask Him today with faith."])
            s1 = await pg.evaluate(TURNS)
            await pg.set_viewport_size({"width": vh, "height": vw}); await pg.wait_for_timeout(2500); s2 = await pg.evaluate(TURNS)
            await pg.set_viewport_size({"width": vw, "height": vh}); await pg.wait_for_timeout(2500); s3 = await pg.evaluate(TURNS); await pg.close()
            check(nm + ": captions are on screen before the turn, and sideways they are laid out for the wider screen", len(s1["box"]) == 1 and len(s1["hist"]) >= 1 and len(s2["box"]) == 1 and s2["cbox"] != s1["cbox"], [s1, s2])
            check(nm + ": turned sideways and back, the text size, the box and every sentence above it are exactly where they were", s3 == s1, [s1, s3])
        # v206: a Home Screen app is left with a page shorter than the screen after a turn (by the status bar); the box must stay just above the bottom bar
        GAPQ = "()=>{const c=document.getElementById('cbox').getBoundingClientRect(),n=document.getElementById('betaNote').getBoundingClientRect();return [Math.round(c.top),Math.round(c.bottom),Math.round(n.top-c.bottom)]}"
        for nm, vw, vh, up, side in (("phone", 440, 956, (62, 0, 34, 0), (0, 62, 21, 62)), ("iPad", 820, 1180, (24, 0, 20, 0), (24, 0, 20, 0))):
            pg = await b.new_page(viewport={"width": vw, "height": vh}); pg.on("pageerror", lambda e: errs.append(str(e)))
            cdp = await pg.context.new_cdp_session(pg) if os.environ.get("TEST_BROWSER", "chromium") == "chromium" else None  # the notch and home bar can only be set in Chromium
            async def inset(t):
                if cdp: await cdp.send("Emulation.setSafeAreaInsetsOverride", {"insets": {"top": t[0], "right": t[1], "bottom": t[2], "left": t[3]}})
            await pg.route("**/*workers.dev/**", route); await pg.route("**/api.katameros.app/**", lambda r: r.abort()); await pg.route("**/fonts.g*/**", lambda r: r.abort())
            await pg.add_init_script("try{localStorage.setItem('sonnet','off')}catch(e){}"); await inset(up); await pg.goto(url); await pg.wait_for_timeout(4000)
            await pg.evaluate(TURNQ, ["We thank God for this day.", "So let us ask Him today with faith."]); g1 = await pg.evaluate(GAPQ)
            await pg.set_viewport_size({"width": vh, "height": vw}); await inset(side); await pg.wait_for_timeout(2000); g2 = await pg.evaluate(GAPQ)
            await pg.set_viewport_size({"width": vw, "height": vh}); await inset(up); await pg.add_style_tag(content="html{height:calc(100% - " + str(up[0]) + "px)!important}")
            await pg.wait_for_timeout(2500); g3 = await pg.evaluate(GAPQ); await pg.close()
            check(nm + " with a notch and home bar: the box sits just above the bottom bar at the start, sideways and after turning back, also when the page is left short", g3 == g1 and all(4 <= g[2] <= 24 for g in (g1, g2, g3)), [g1, g2, g3])
        check("no page errors", not errs, errs[:3]); await b.close()
    srv.shutdown(); print("\n%d failed" % len(FAILS) if FAILS else "\nall passed"); sys.exit(1 if FAILS else 0)
asyncio.run(main())

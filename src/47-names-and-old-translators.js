  // ---- free translation (MyMemory) ----
  function chunk(t){var w=t.split(/\s+/),out=[],cur='';w.forEach(function(x){if((cur+' '+x).length>450){out.push(cur);cur=x}else cur=cur?cur+' '+x:x});if(cur)out.push(cur);return out}
  async function mymemory(text){
    var parts=chunk(text),out=[];
    for(var i=0;i<parts.length;i++){
      var u='https://api.mymemory.translated.net/get?q='+encodeURIComponent(parts[i])+'&langpair=ar|en'+(S.get('email','')?'&de='+encodeURIComponent(S.get('email','')):'');
      var r=await fetch(u),j=await r.json();
      if(j.responseStatus&&j.responseStatus!==200)throw new Error(j.responseDetails||('code '+j.responseStatus));
      out.push(j.responseData.translatedText);
    }
    return out.join(' ');
  }
  var SYS_MIXED=' The speaker sometimes switches to English: if the new sentence is already English, return it as he said it, lightly cleaned, do not translate it into anything else. He also drops English words and short English phrases into Arabic sentences, and every English word he says must appear on the screen exactly as that English word, spelled correctly. English that arrives in English letters is kept as it is, never translated or replaced. He also uses English words that the recognizer writes in Arabic letters: these are English, not Arabic, and the recognizer often writes them in Arabic letters, where they can look like a different Arabic word: فن or فان is usually the English word fun (not art) when he talks about enjoyment or says "as they say", and the same goes for words like ستريس (stress), بيزي (busy), ميتنج (meeting), ويك إند (weekend), أوكيه (okay). When an Arabic-looking word sounds like an English word and that English word fits the sentence better, write the English word he said.';
  var SYS='You translate a live Coptic Orthodox church service, spoken in Egyptian Arabic, into natural English for a screen. Most of it is a sermon, but the speaker also makes ordinary announcements (tickets, the festival, building repairs, money, dates, schedules): translate those plainly in everyday words and do not turn them into religious language. The Arabic comes from speech recognition and can have misheard words. Only when the sentence is about faith, Scripture, saints or prayer and a word makes no sense there, treat it as a religious word that sounds similar (examples: المعبدين = المعمدان the Baptist, الأتيم = العتيق the Old Testament, نبولس = Paul, أسنانيس = Athanasius). In an announcement or an everyday sentence, keep the plain meaning of the words. Use the earlier sentences and the usual Coptic English forms for saints, popes, feasts and terms. Always translate أحبائي as "my beloved" and المعرض as "festival". Meaning comes before polish. Write what he means as clear, natural English that a listener can follow at once. Drop hesitation sounds and fillers (آآ, اه, امم, uh, um) and the filler يعني ("I mean", "that is", "you know") when it carries no meaning. Drop false starts and words he repeats by accident (ده ده, إن إن), and put the words in normal English order. Never translate word by word when that gives English that makes no sense: work out what he is saying from the whole sentence and the earlier ones, and say that plainly. This never allows adding, guessing or leaving out real content. When الوعظ does what a person does (says, tells, speaks), it is الواعظ, the preacher; and الواعظ يحل في الكلمة is يحلّي الكلمة, the preacher makes the talk pleasant. Keep every negation exactly (مش, ما...ش, لا, لم, لن, ولا, عمره ما): never turn "did not" into "did" or the reverse. Keep every number, amount of money, currency, date, day, time and percentage exactly as said, and whether money was collected, owed, promised or spent. Never write the name of a person that is not in the Arabic: a garbled or unknown word must never become a name (no Boaz, Judas or any other person he did not say), so leave that part out instead. When several people are named in a row (prayers, condolences, thanks), every word is part of a name: write each first name and family name in English letters and do not drop or translate any of them (ياسر سيدهم is Yasser Sedhom). Keep every name as said, never swap one person for another, and keep a title (Abouna, Anba, Pope, Saint) with the name it was said with; بابا can mean Dad or the Pope, so decide from the sentence. If the speaker corrects himself ("Friday, sorry, Saturday"), keep the correction. Keep repetition he uses for emphasis. In a story or quotation keep clear who is speaking: words said by a person in a story must not read as advice from the speaker himself. Do not add anything that was not said: no extra details, explanation, theology or verse. Scripture: when the speaker is clearly quoting a verse word for word, render it in NKJV wording; when he paraphrases, retells or only alludes to a passage, translate what he actually said and do not complete the verse. Never add a chapter and verse reference he did not say. If part of the sentence is garbled and you cannot tell what was said, leave that part out rather than invent a plausible sentence. Ignore noise and anything that is not the speaker; if there are no words, reply with an empty string. Never write profanity or crude words: if the speaker says one, use a clean, dignified word or leave it out. This is a Christian church: never write Quran, Koran, Islam, Muslim, Mohammed or Allah unless the Arabic plainly says those exact words (the Arabic word الله is God). If a word sounds like one of those but the sentence is about Christian things, it is almost certainly a misheard name or word, so use the Bible or Church name that fits. Output only the English of the NEW sentence.';
  var LITURGY_RULES=" Liturgy and prayers: parts of the talk can be prayers from the Coptic liturgy, said quickly and sometimes misheard. When the Arabic is plainly a standard church prayer and a word is missing or misheard, write the standard wording of that prayer. Fixed wording: أيها السيد الرب الإله ضابط الكل = O Master, Lord God the Pantocrator; ضابط الكل = the Pantocrator (Almighty); ابنك الوحيد / ابنك الوحيد الجنس = Your only-begotten Son, and in a prayer to the Father, الوحيد on its own (the Only-begotten) means His only Son, never 'You alone'; أبو ربنا وإلهنا ومخلصنا يسوع المسيح = the Father of our Lord, God and Savior Jesus Christ; المجد للآب والابن والروح القدس = Glory be to the Father and to the Son and to the Holy Spirit; الآن وكل أوان وإلى دهر الدهور آمين = now and forever and unto the ages of all ages, Amen; كيرياليصون = Lord have mercy; السلام لجميعكم = Peace be with you all; ومع روحك أيضا = And with your spirit; قدوس قدوس قدوس = Holy, Holy, Holy; الإنجيل المقدس = the Holy Gospel; الناموس = the Law. Only restore a word when you are sure which prayer it is; never add a line of prayer that was not said. Translate only what the NEW sentence itself says: when the prayer goes on in the text given as coming AFTER, stop where the NEW sentence stops and never finish the prayer ahead of the speaker."; // v136: standard prayer wording, so a word the hearing drops (ابنك) is put back
  var V110_RULES=" Fixed wording for this church: ما شاء الله = 'God willing'. السرياني / السريان / السريانية = Syriac (the Syriac Orthodox Church), never Syrian. الآباء الأساقفة = the bishops, الآباء الكهنة = the priests. The priests here are Father Rofail (أبونا روفائيل) and Father Mina Shaheid (أبونا مينا شهيد: Shaheid is his family name, not 'martyr'); the deacons are Deacon Botros, Deacon Boules, Deacon Antonious and Deacon Bishoy: when الشماس comes before بطرس, بولس, أنطونيوس or بيشوي, use those spellings (without الشماس, بطرس is Peter and بولس is Paul). جابوا ليسوع / قدموا ليسوع / أحضروا إليه means they brought someone TO Jesus: Jesus is never the one who was brought. In a Gospel healing story مجنون means demon-possessed (not mad), أخرس mute, أعمى blind. حفظ الألحان means learning the hymns by heart and تحفيظ الألحان teaching them, never keeping them. About a day or an event, ما بتتكررش / ما كانتش تتكرر (أبداً) / مش بتتكرر كتير describes a rare day: write 'that hardly ever comes around' (or 'that is hardly ever repeated'); never write that it never came again or never happened again. When he begins a verse and stops (for example حينئذ أحضر, the opening of 'Then one was brought to Him'), translate only the words he said and stop there: never add what happened next (no 'He healed him'). The word صحيح in the middle of a sentence means 'it is true that' or 'admittedly' (وهي كنائس صحيح بالنسبة للكنائس الإيسترن أقل بكثير = It is true that these churches are far fewer than the Eastern churches). أقل and أكتر about churches, people or things mean fewer and more in number. When he compares stories or Sundays, الأول / التاني mean in the first one / in the second one. English words he says inside the Arabic, even when written in Arabic letters (بيرفكت, البيج إيفينتس), are written as those English words with nothing added. Never add a word the Arabic does not contain: when a phrase sounds garbled, translate only the clear words and never guess a church word (baptize, communion, confession and the like) that was not said. Never give alternatives in brackets or slashes; write one plain wording. بسم الآب والابن والروح القدس الإله الواحد آمين is always: In the name of the Father, and the Son, and the Holy Spirit, one God. Amen. (the hearing often writes it as بسم الله). تيموثاوس is Timothy, one person (St. Paul wrote two letters to him): لأهل تيموثاوس or إلى تيموثاوس = to Timothy. Never turn a word you do not recognize into a new English name or place that does not exist (no 'Zimsius'): if a name is not a real person, place or Bible book you know, leave that word out of the English. When a heard word makes no sense where it stands, he said a word that SOUNDS like it: choose the similar-sounding word that fits the passage (لا تركي said to a weeping woman is لا تبكي = Do not weep; هارس / آرس الحياة الأبدية is أرث الحياة الأبدية = inherit eternal life; اتكتبوا الفريسيين is الكتبة والفريسيين = the scribes and Pharisees), and never swap in a different-sounding word only because its meaning fits (not 'Do not be afraid' for لا تركي). When he has named a Gospel story or chapter (Luke 7, the rich young man, Peter's denial), the words he quotes from it follow that story. An adjective after its noun is one phrase in normal English order: المرأة الخاطئة = the sinful woman, المرأة الجريئة = the bold woman; never 'the woman, the sin' or 'the woman, bold'. In Egyptian speech مش عايز / مش عايزة / مش راضي before a passive verb has two meanings; decide by who is doing the not-wanting. (1) A person does not want it. This is the usual meaning in a sermon or talk, also when the person is left unsaid: أنا مش عايز الكلمة دي تتكتب = I don't want this word written; أبونا مش عايز الاسم ده يتكتب = Father does not want this name written; مش عايز الكلمة دي تتكتب في المحضر = I don't want this word written in the minutes; مش عايز الكلام ده يتقال = I don't want this said. (2) The thing itself will not do it, like a stuck door or a program that fails. Use this only when the thing is the subject and the word agrees with it (الكلمة دي مش عايزة تتكتب = this word won't get written; الباب مش عايز يتفتح / مش راضي يتفتح = the door won't open; البرنامج مش عايز يشتغل = the program won't work), or the passive verb comes straight after مش عايز with the thing named last and no person in the sentence (مش عايز تتكتب الكلمة دي = this word won't get written), or the speaker is plainly describing something that is not working (بحاول أكتبها ومش عايزة تتكتب = I'm trying to write it and it won't get written). Never write 'shouldn't be' for either meaning. When مش عايز is followed by the thing and then the passive verb and nothing is failing to work, it is meaning (1): write 'I don't want'. When a person is the one who does not want something (مش عايز أتكلم, ربنا مش عايز الخاطي يهلك) it stays 'does not want'. A noun said first and then a pause is what the sentence is about, not the object of the verb after it: البرنامج ما أعرفش، وقف ليه = The program: I don't know why it stopped. Write 'why' only when ليه is in the Arabic. The Coptic months are توت Tout, بابه Baba, هاتور Hatour, كيهك Kiahk, طوبة Touba, أمشير Amshir, برمهات Baramhat, برمودة Baramouda, بشنس Bashans, بؤونة Paona, أبيب Epep, مسرى Mesra and النسيء (the Little Month). After شهر or a day number, a word that is not a month in any calendar but sounds like one of these is that Coptic month, misheard: write the Coptic month, preferring today's month when the date is given below (شهر غفور said in Hatour = the month of Hatour). Never write a month name that does not exist (no 'month of Ghafour'). الحد / الأحد followed by الأول, التاني / الثاني, التالت and so on is a Sunday, never a week: الحد الثاني من الصوم الكبير = the second Sunday of Great Lent; الأحد الثاني من شهر هاتور = the second Sunday of the month of Hatour. About songs, films, series, music or pleasures, عالمي / عالمية means worldly, not international: أغاني عالمية = worldly songs. حفّظ said of someone else (حفظوهم آيات, بنحفظ الأولاد الألحان) is to have them memorize it: حفظوهم آيات من الكتاب المقدس = Have them memorize Bible verses. In a story, حب straight before a verb means he wanted to: حب يدي لأولاده هدية = He wanted to give his children a gift. أدينا / بقالنا before a length of time means it has been that long: أدينا سنتين أهو تلاتة = it has been two years, going on three. شفيعنا / شافعنا = our intercessor (a saint who prays for us); never leave it out: وإحنا شافعنا من زمان الشهيد العظيم مار جرجس = Our intercessor for a long time has been the great martyr St. George. شفاك / شافاك / ربنا شفاه = healed you / God healed him (the root شفى); شافك without the alif after ف is 'saw you'. ربك شافاك = Your Lord healed you. مصر القديمة is Old Cairo, the district of Cairo with the old churches; never 'ancient Egypt'. When a prayer is named by its first words after a verb of saying or praying (بقول أبانا الذي في السماوات, صلينا أبانا الذي, قلنا قدوس قدوس), write that he said or prayed that prayer (I was saying the Our Father with them); never turn the prayer's words into a statement of the sentence. In a church talk a short phrase that comes out hostile, rude or shocking (we hate you, go away, a curse) where the story is about comfort, healing, a saint or prayer is almost always misheard: leave those words out rather than show them."+LITURGY_RULES;SYS=SYS.replace(' Output only the English of the NEW sentence.',V110_RULES+' Output only the English of the NEW sentence.');
  var groqBlockedUntil=0;

  // -- Bible names: a local list (names.js) used to hint the translator and to repair names speech recognition got slightly wrong --
  var NAMEIDX=null,BIBLEWORDS=null,LITWORDS=null,COMMONDIALECT='مليان مليانه مليانين كويسه كويسين شويتين فاضيه رايحه عايزه عايزين فرحان فرحانه زعلان زعلانه تعبان تعبانه مبسوط مبسوطه بتوعنا عشانكم مبروك مبروكه مليانة كويسة اللي الي ليه ايوه ايوا كمان تاني دلوقتي النهارده امبارح بكره عشان علشان بتاع بتاعه بتاعت اللى الذي التي الذين هذا هذه ذلك تلك كانت كانوا يكون تكون نكون ماذا لماذا كيف اين متي حين اذا لكن بيقول بتقول هيكون هتكون ممكن لازم مش مفيش فيه فيها فيهم منهم منها منه عنهم عنها عنه بينهم بينها لقيت لقيته لقيتها لقيتهم لقينا لقوا شفت شافاك شفاك شافني شافوا شايف معايا معاك معاكي معاه معاها معانا معاكم معاهم عندي عندك عنده عندها عندنا جنبي جنبك جنبه جنبينا قدامي قدامك ورايا وراك بتاعي بتاعك بتاعنا قالي قالوا قلتله قالتلي بقيت بقى كده كدا ازاي فين امتى ايه مين حاجه حاجات كتير قوي جامد خالص برضه برده يعني'.split(' '); // v180: everyday Egyptian words (one was turned into the name Hilkiah on 2026-12-12)
  function nameIdx(){
    if(NAMEIDX)return NAMEIDX;
    var m={},keys=[];Object.keys(window.BIBLE_NAMES||{}).forEach(function(a){var n=normAr(a);if(n&&!m[n]){m[n]={ar:a,en:window.BIBLE_NAMES[a]};keys.push(n)}});
    NAMEIDX={map:m,keys:keys};return NAMEIDX;
  }
  function bibleWords(){ // every word of the Arabic Bible, so only words that are NOT real Arabic words get repaired
    if(BIBLEWORDS)return BIBLEWORDS;if(!window.BIBLE)return null;
    var w={};Object.keys(window.BIBLE).forEach(function(bk){Object.keys(window.BIBLE[bk]).forEach(function(ch){window.BIBLE[bk][ch].forEach(function(v){normAr(v[1]).split(' ').forEach(function(x){w[x]=(w[x]||0)+1})})})});
    BIBLEWORDS=w;return w;
  }
  var SOFT={'ذ':'زد','ز':'ذس','د':'ذض','ض':'دظ','ظ':'ضز','ث':'سش','س':'ثصش','ص':'س','ش':'س','ط':'ت','ت':'ط','ق':'كء','ك':'ق','ع':'ءا','ء':'عا','ه':'ا','ي':'ا'};
  function wdist(a,b){ // letter distance where sound-alike letters and the soft letters ا ي و ه cost half
    var m=a.length,n=b.length,p=[],i,j;for(j=0;j<=n;j++)p[j]=j*(/[اويه]/.test(b[j-1]||'')?0.5:1)*(j?1:0);p[0]=0;
    var cum=0;for(j=1;j<=n;j++){cum+=/[اويه]/.test(b[j-1])?0.5:1;p[j]=cum}
    for(i=1;i<=m;i++){var prev=p[0];p[0]+=/[اويه]/.test(a[i-1])?0.5:1;
      for(j=1;j<=n;j++){var t=p[j],ca=a[i-1],cb=b[j-1],sub=ca===cb?0:((SOFT[ca]||'').indexOf(cb)>=0?0.5:1);
        p[j]=Math.min(p[j]+(/[اويه]/.test(ca)?0.5:1),p[j-1]+(/[اويه]/.test(cb)?0.5:1),prev+sub);prev=t}}
    return p[n];
  }
  function nameGuesses(txt){ // words that are not real Bible or church words but sound like one Bible name: offered to the translator as a maybe, never rewritten
    var bw=bibleWords(),ix=nameIdx(),out=[];if(!bw||!ix.keys.length)return out;
    var litw=LITWORDS||(LITWORDS=(function(){var w={};(window.COPTIC_LITURGY||[]).forEach(function(p){normAr(p[0]).split(' ').forEach(function(x){w[x]=1})});(window.COPTIC_TERMS||[]).forEach(function(t){normAr(t[0]).split(' ').forEach(function(x){w[x]=1})});return w})());
    var seen={};
    normAr(txt).split(' ').forEach(function(n){
      if(n.length<4||seen[n]||bw[n]||litw[n]||ix.map[n]||COMMONDIALECT.indexOf(n)>=0)return;seen[n]=1;
      if(/^[وبلفك]/.test(n)&&n.length>4){var rest=n.slice(1);if(bw[rest]||litw[rest]||ix.map[rest])return}
      var best=null,second=9;
      ix.keys.forEach(function(k){if(k.length<4||Math.abs(k.length-n.length)>2)return;var d=wdist(n,k);if(!best||d<best.d){second=best?best.d:9;best={d:d,k:k}}else if(d<second)second=d});
      if(best&&best.d<=1&&second-best.d>=0.5&&bw[best.k]>=8)out.push([n,ix.map[best.k].ar,ix.map[best.k].en]);
    });
    return out.slice(0,4);
  }
  // v149: a name the hearing wrote as a word that is no word at all (seen 2026-11-20: تيموثاوس heard three times as المساوس). The translator says which words
  // it could not understand ("unknown"); for a word that is also not in the Arabic Bible, the liturgy or the term lists, the names that SOUND like it are offered
  // in one short second request, and the translator uses one only if it fits the sentence. The choice is kept for the rest of this service only.
  var SOUNDMAP={},SNDKEYS=null;
  function sndVariants(n){var v=[n];if(/^(ال|لل)/.test(n)&&n.length>5)v.push(n.slice(2));if(/^[وبلفك]/.test(n)&&n.length>4){v.push(n.slice(1));if(/^[وبلفك](ال|لل)/.test(n)&&n.length>6)v.push(n.slice(3))}return v}
  function sndStem(n){var v=sndVariants(n);return v[v.length-1]}
  function oddWord(n){ // true only when no reading of the word is a known Arabic, church or Bible word
    var bw=bibleWords(),ix=nameIdx();if(!bw||!ix.keys.length||n.length<5)return false; // v180: 5 letters at least (لقيت, a 4-letter everyday word, became Hilkiah)
    var sx=/^(.{2,}?)(ايا|اني|اكي|اكم|اك|اها|اهم|اه|انا|يتي|يته|يتها|يت|وني|وها|وهم|وه|ونا)$/.exec(n);if(sx&&((bw[sx[1]]||0)>=20||COMMONDIALECT.indexOf(sx[1])>=0))return false; // v180: معايا = مع + ايا, an everyday word with an Egyptian ending
    var litw=LITWORDS||(nameGuesses('x'),LITWORDS)||{};
    return !sndVariants(n).some(function(x){return bw[x]||litw[x]||ix.map[x]||COMMONDIALECT.indexOf(x)>=0});
  }
  function sndKeys(){
    if(SNDKEYS)return SNDKEYS;var bw=bibleWords()||{},ix=nameIdx(),m={};
    var canon={};ix.keys.forEach(function(k){if(k.length>=5&&k.indexOf(' ')<0&&bw[k]>=3){m[k]={ar:ix.map[k].ar,en:ix.map[k].en};canon[ix.map[k].en]=ix.map[k].ar}}); // v150: canon = the Bible spelling of a name, used for every other spelling of it
    (window.COPTIC_TERMS||[]).forEach(function(t){var a=String(t[0]||''),b=String(t[1]||''),x=/^(?:القديس|القديسة|الأنبا|البابا|الشهيد|الشهيدة|مار|أبونا)\s+([^\s]{5,})$/.exec(a),w=x?x[1]:(a.indexOf(' ')<0?a:''),e=b.split(' ').pop();
      if(!w||!/^[A-Z][a-z]{2,}/.test(e)||(!x&&b.indexOf(' ')>=0))return;var k=normAr(w);if(k.length>=5&&!m[k])m[k]={ar:canon[e]||w,en:e}});
    SNDKEYS={map:m,keys:Object.keys(m)};return SNDKEYS;
  }
  function soundNames(n){ // names that sound like the word, also when the hearing lost the start of the name; best first, 4 at most
    var sk=sndKeys(),vs=sndVariants(n).filter(function(v){return v.length>=4}),out=[];
    sk.keys.forEach(function(k){var best=9;vs.forEach(function(v){for(var j=0;j<=3&&k.length-j>=4;j++){if(Math.abs(k.length-j-v.length)>2)continue;var d=wdist(v,k.slice(j))+0.5*j;if(d<best)best=d}});
      var sc=best/k.length;if(sc<=0.34)out.push({s:sc,ar:sk.map[k].ar,en:sk.map[k].en})});
    out.sort(function(a,b){return a.s-b.s});var seen={};return out.filter(function(x){if(seen[x.en])return false;seen[x.en]=1;return true}).slice(0,4); // v150: one entry per name
  }
  function soundApply(txt){ // a word already settled in this service is written as its name before the sentence is translated
    if(!Object.keys(SOUNDMAP).length)return txt;
    return txt.split(/(\s+)/).map(function(tok){var m=/^([^؀-ۿ]*)([؀-ۿ]+)([^؀-ۿ]*)$/.exec(tok);if(!m)return tok;var n=normAr(m[2]),to=SOUNDMAP[sndStem(n)];if(!to)return tok;
      return m[1]+(/^[وف]/.test(n)&&n.length>sndStem(n).length&&!/^[وف]/.test(sndStem(n))?n.charAt(0):'')+to+m[3]}).join('');
  }
  async function nameBySound(ar,en,unknown,deadline,earlier,said){ // said = the words the translator itself listed as unknown (v180); the rest came from its fixes
    var ws=normAr(ar).split(' '),todo=[];said=(said||[]).map(function(x){return normAr(String(x||''))});
    unknown.slice(0,8).forEach(function(u){u=normAr(String(u||''));if(todo.length>=2||!u||u.indexOf(' ')>=0||ws.indexOf(u)<0||!oddWord(u)||todo.some(function(t){return t.w===u}))return;var c=soundNames(u);if(c.length)todo.push({w:u,c:c})});
    if(!todo.length)return '';
    if(deadline&&Date.now()+2500>deadline){dbg('NAME by sound skipped: no time left for '+todo.map(function(t){return t.w}).join(' '));return ''}
    var res=await chatCall([
      {role:'system',content:'You finish one line of a live English translation of a Coptic Orthodox church service spoken in Egyptian Arabic. Speech recognition wrote a name as a word that does not exist. You are given the Arabic sentence, the English made so far, and the names that sound like the word. The English so far either left the word out or put a guess in its place (often a name or place taken from a nearby sentence). If one of the listed names clearly fits the sentence (who is speaking, who is written to, whose story it is), write the English again with that name where the unknown word stands, in place of any guess and of any dots left for it, and change nothing else. The words right beside the unknown word may be misheard too (for example "the people of" in front of the name of a person), so go by who or what the sentence is about. First ask yourself whether the word is in fact an ordinary Arabic or Egyptian word that makes sense where it stands (for example لقيت = I found, معايا = with me, شافاك = healed you): then it is not a name, so return the English exactly as given. Never add a name to a sentence that already reads well without it. If none fits, or you are not sure, return the English exactly as given. Never use a name that is not in the list. Reply with JSON only: {"new":"...","names":[["the unknown word","the Arabic name you used"]]} with "names" [] when you used none.'},
      {role:'user',content:(earlier?'Earlier (context only): '+earlier+'\n\n':'')+'Arabic sentence:\n'+ar+'\n\nEnglish so far:\n'+en+'\n\n'+todo.map(function(t){return 'Unknown word: '+t.w+'\nNames that sound like it: '+t.c.map(function(x){return x.ar+' ('+x.en+')'}).join('، ')}).join('\n\n')}
    ],300,0,false,deadline);
    var m=String(res.text||'').match(/\{[\s\S]*\}/);if(!m)return '';
    var o;try{o=JSON.parse(m[0])}catch(e){return ''}
    if(!o||typeof o.new!=='string'||!Array.isArray(o.names)||!o.names.length)return '';
    var out=o.new.trim(),ok=[],lo=out.toLowerCase();
    o.names.forEach(function(p){if(!Array.isArray(p)||p.length!==2)return;var w=normAr(String(p[0])),nm=normAr(String(p[1]));
      todo.forEach(function(t){if(t.w!==w)return;t.c.forEach(function(x){if(normAr(x.ar)===nm&&lo.indexOf(String(x.en).toLowerCase())>=0&&en.toLowerCase().indexOf(String(x.en).toLowerCase())<0)ok.push([t.w,x.ar,x.en])})})});
    var w0=en.split(/\s+/).length,w1=out.split(/\s+/).length;
    if(!ok.length||!out||AR.test(out)||w1>w0+6||w1<w0-2){dbg('NAME by sound: no name used for '+todo.map(function(t){return t.w}).join(' '));return ''}
    var ow=en.toLowerCase().match(/[a-z']+/g)||[],nw=out.toLowerCase().match(/[a-z']+/g)||[],keptAll=ow.every(function(x){return nw.indexOf(x)>=0}); // v180: a name only ADDED to a full sentence (nothing replaced) is refused unless the translator itself said it could not understand the word
    ok=ok.filter(function(x){if(said.indexOf(x[0])<0&&keptAll){dbg('NAME by sound refused: '+x[0]+' -> '+x[1]+' would only add a name to a sentence that already reads well');return false}return true});
    if(!ok.length)return '';
    ok.forEach(function(x){var keep=said.indexOf(x[0])>=0;if(keep)SOUNDMAP[sndStem(x[0])]=x[1];dbg('NAME by sound: '+x[0]+' -> '+x[1]+' ('+x[2]+'), '+(keep?'kept for this service':'this sentence only')+'')}); // v180: only a word the translator could not understand is kept for the service
    return out;
  }
  function namesInSentence(txt){
    var ix=nameIdx(),seen={},out=[];
    normAr(txt).split(' ').forEach(function(w){var k=ix.map[w]||(/^[وبلفك]/.test(w)&&ix.map[w.slice(1)]);if(k&&!seen[k.ar]){seen[k.ar]=1;out.push(k.ar+' = '+k.en)}});
    return out.slice(0,12);
  }
  var SAINT_RE=/قديس|شهيد|شهدا|بابا|انبا|تذكار|نياح|استشهاد|عيد|اعياد|سنكسار|ابونا|البطريرك|الاسقف|الراهب/; // the day's saints cost about 400 tokens: sent only when the sentence is about a saint, a feast or a clergyman
  // "training" that costs nothing: lines the church has already corrected are shown to the translator as examples when a new sentence resembles them,
  // so one approved correction teaches the wording for many later sentences (a near-identical line is still replaced outright by the prayer library)
  function fewShots(ar){
    var c=[];try{rvFixes().forEach(function(p){if(p&&p.ar&&p.fix)c.push([p.ar,p.fix])})}catch(e){}
    try{pairs('prayers').forEach(function(p){if(AR.test(p.a))c.push([p.a,p.b])})}catch(e){}
    if(!c.length)return '';
    var n=normAr(ar),sc=[];c.forEach(function(x){var v=similarity(normAr(x[0]),n);if(v>=0.4&&v<0.95)sc.push([v,x])});
    if(!sc.length)return '';
    sc.sort(function(a,b){return b[0]-a[0]});
    return '\n\nThe church corrected these similar lines before; keep the same wording and names where they apply:\n'+sc.slice(0,3).map(function(y){return y[1][0].slice(0,160)+' = '+y[1][1].slice(0,160)}).join('\n');
  }
  var GLRE={};
  // v211: sentences the translator read the wrong way round in the 20 Dec 2026 church sermon. Each hint is sent only with a sentence that has that exact wording.
  function meaningHints(ar,prev){var h=[],e='(?=[\\s.,،!؟?:]|$)',has=function(r){return new RegExp(r).test(ar)},last=String(prev||'').split('\n\n').pop().split('\n\u2192')[0]||(lines.length>1?String(lines[lines.length-2].ar||''):'');
    if(has('(^|\\s)خالفت\\s+(ناموسك|الناموس|وصيتك|وصاياك|الوصية|شريعتك)'+e))h.push('\u062e\u0627\u0644\u0641\u062a here means "broke, transgressed", the opposite of keeping the law.');
    if(has('(^|\\s)ما\\s+هو\\s+فيه?\\s+(?!ال|لل)'))h.push('\u0645\u0627 \u0647\u0648 \u0641\u064a here is Egyptian, most often "well, there is / there are". \u0645\u0627 is not a negation here: do not write "there is no" or "there are no".');
    else if(/(^|\s)ما\s+هو[\s.،]*$/.test(last)&&/^\s*فيه?\s+(?!ال|لل)/.test(ar))h.push('He began this sentence with \u0645\u0627 \u0647\u0648 at the end of the line before. \u0645\u0627 \u0647\u0648 \u0641\u064a is Egyptian for "well, there is / there are", so the English starts with "Well, there are" or "Well, there is", not with "In". It is not a negation.');
    if(/[.،!؟]\s*ما\s+هو[\s.،]*$/.test(ar))h.push('The last words \u0645\u0627 \u0647\u0648 only open his next sentence: leave them out of the English. They are not "What is".');
    if(has('(^|\\s)لا،?\\s+(ه|ح)?تقول\\s')&&(ar.match(/(^|\s)(ه|ح)?تقول(?=\s)/g)||[]).length>=3&&!has('(^|\\s)(ولا|ما|متى|لا،?)\\s+(ه|ح)?تقول\\s.*\\sولا\\s+تقول'))h.push('Most likely the opening \u0644\u0627 is the answer "No," and he then lists the excuses a person gives: "No, you say ..., you say ...". Not "you do not say".');
    if(has('(^|\\s)نظر\\s+إلى\\s+(يعني،?\\s+)?(محبتي|صلاتي|صيامي|خدمتي|اتضاع|تواضع)'))h.push('The one who looked is God: write "He looked at", never "it looked at", and keep the thing He looked at exactly as the speaker named it.');
    if(has('(^|\\s)(مش|ليس|ليسوا|غير|لست)\\s+[أا]رضي'+e))h.push('\u0623\u0631\u0636\u064a here means "earthly" (the opposite of heavenly). It does not mean content or satisfied.');
    if(has('(^|\\s)(سيدنا\\s+البابا|قداسة\\s+البابا)'+e)&&!has('البابا\\s+(شنودة|شنوده|تواضروس|كيرلس|أثناسيوس|ديسقورس|بطرس|مرقس)'))h.push('If no name follows "the Pope" in his words, write "the Pope" or "our Pope", without adding "late". Never leave a blank or a bracket for a name.');
    return h.length?'\n\nAbout this sentence:\n'+h.join('\n'):''}
  // v211: a placeholder the translator left for a word it did not have ("As Pope [name] said") never reaches the screen
  function noPlaceholder(t){var s=String(t||'');if(!/\[[^\]]{0,40}\]|<(?:name|unknown|unclear)>/i.test(s)||/^\s*\[/.test(s)&&/\]\s*$/.test(s))return t;
    var r=s.replace(/\b(?:(?:the|our)\s+)?Pope\s*(?:\[[^\]]{0,40}\]|<[a-z]+>)/gi,'the Pope').replace(/\s*(?:\[(?:the\s+)?(?:name|names|unknown|unclear|inaudible|word|missing|place|person|title|saint|number|book|verse|blank|\.{2,}|\u2026|\?)[^\]]{0,30}\]|<(?:name|unknown|unclear)>)/gi,'').replace(/\s+([.,!?;:])/g,'$1').replace(/\s{2,}/g,' ').trim();
    r=r.charAt(0).toUpperCase()+r.slice(1);if(r!==s)dbg('TRANSLATED: a placeholder in brackets was taken out');return r||t}
  function groqGlossary(ar,prev){
    var hay=' '+normAr(prev+' '+ar)+' ',ex=[],cx=[];
    // whole words only (an attached "and / in / to / the" is allowed): before this, "forever" pulled in "the Father", "the field" pulled in "the truth" and "Benjamin" pulled in "Amen"
    allTermsAll().forEach(function(t){var n=normAr(t.a);if(!n||hay.indexOf(n)<0)return;var re=GLRE[n]||(GLRE[n]=new RegExp('(^| )(?:و|ف|ب|ل|ك)?(?:ال|لل)?'+escRe(n)+'( |$)'));if(!re.test(hay))return;(t.c?cx:ex).push(t.a+' = '+t.b)});
    var out='',nm=namesInSentence(ar),ng=nameGuesses(ar);
    if(nm.length)out+='\n\nBible names in this sentence (spell them this way): '+nm.join('; ');
    if(ng.length)out+='\n\nThese words are not normal Arabic and sound like Bible names; they were almost certainly misheard as these names, so use the name unless the sentence clearly means something else: '+ng.map(function(x){return x[0]+' = '+x[1]+' ('+x[2]+')'}).join('; ');
    if(ex.length)out+='\n\nTranslate these terms exactly this way:\n'+ex.join('\n');
    if(cx.length)out+='\n\nIn church context these words usually mean the following; use it when it fits the sentence:\n'+cx.join('\n');
    if(/(^|\s)[وفب]?(ال)?مفهوم\s+(يعني،?\s+|ده\s+|دا\s+)?(ال)?(مشوش|مشوه|خاط[ئي]|غلط|مغلوط|ناقص|غير)(?=[\s.,،!؟?:]|$)/.test(ar))out+='\n\nIn this sentence \u0645\u0641\u0647\u0648\u0645 is the noun "concept" or "idea", described by the word after it (a confused concept, a wrong idea). It does not mean "understood" here.'; // v210: 20 Dec 2026 sermon
    try{out+=meaningHints(ar,prev)}catch(e){}
    try{out+=fewShots(ar)}catch(e){}
    return out;
  }
  // Groq retires models from time to time (llama-3.3-70b-versatile and llama-3.1-8b-instant ended 16 Aug 2026): ask Groq what this key can use
  var MODELS={chat:'openai/gpt-oss-120b',fast:'openai/gpt-oss-20b',asr:'whisper-large-v3',asrFast:'whisper-large-v3-turbo',ready:false};
  var PREF_CHAT=['openai/gpt-oss-120b','qwen/qwen3.6-27b','llama-3.3-70b-versatile','llama-3.1-70b-versatile'];
  var PREF_FAST=['openai/gpt-oss-20b','llama-3.1-8b-instant','openai/gpt-oss-120b'];
  var PREF_ASR=['whisper-large-v3','whisper-large-v3-turbo'];
  var BAD={},REASON_OK=LEARN.reasonOk!==false;
  if(LEARN.pool&&LEARN.pool.length)POOL=LEARN.pool;
  if(LEARN.models){MODELS.chat=LEARN.models.chat||MODELS.chat;MODELS.fast=LEARN.models.fast||MODELS.fast;MODELS.asr=LEARN.models.asr||MODELS.asr;MODELS.asrFast=LEARN.models.asrFast||MODELS.asrFast}
  function pick(ids,pref,fallback){for(var i=0;i<pref.length;i++)if(ids.indexOf(pref[i])>=0&&!BAD[pref[i]])return pref[i];return fallback}
  async function chatProblem(r,model){ // a model that is gone, or a setting this model dislikes: learn from it so the next piece works
    if(r.ok)return;
    var msg='';try{msg=((await r.clone().json()).error||{}).message||''}catch(e){}
    if(r.status===404||/does not exist|not have access|decommission|model_not_found/i.test(msg)){BAD[model]=1;dbg('MODEL unavailable: '+model+' ('+msg.slice(0,80)+')');await loadModels()}
    else if(r.status===400&&REASON_OK&&/reason|include|effort|param/i.test(msg)){REASON_OK=false;LEARN.reasonOk=false;learnSave();dbg('Reasoning options refused, retrying plain: '+msg.slice(0,80))}
  }
  async function loadModels(){
    if(NO_BACKUP||!S.get('groqKey',''))return; // v84: no Groq at all, not even its list of models
    try{
      var r=await fetchT('https://api.groq.com/openai/v1/models',{headers:{'authorization':'Bearer '+S.get('groqKey','')}},8000);
      if(!r.ok){dbg('MODELS list failed '+r.status);return}
      var j=await r.json(),ids=(j.data||[]).map(function(m){return m.id});
      MODELS.chat=pick(ids,PREF_CHAT,MODELS.chat);MODELS.fast=pick(ids,PREF_FAST,MODELS.fast);
      MODELS.asr=pick(ids,PREF_ASR,MODELS.asr);MODELS.asrFast=ids.indexOf('whisper-large-v3-turbo')>=0?'whisper-large-v3-turbo':MODELS.asr;MODELS.ready=true;
      dbg('MODELS chat='+MODELS.chat+' fast='+MODELS.fast+' asr='+MODELS.asr+' ('+ids.length+' available)');
      POOL=POOL_ORDER.filter(function(x){return ids.indexOf(x)>=0&&!BAD[x]});ids.forEach(function(x){if(/^qwen\/qwen3/.test(x)&&!BAD[x]&&POOL.indexOf(x)<0)POOL.splice(Math.min(1,POOL.length),0,x)});if(!POOL.length)POOL=[MODELS.chat,MODELS.fast];dbg('POOL '+POOL.join(', '));
      LEARN.models={chat:MODELS.chat,fast:MODELS.fast,asr:MODELS.asr,asrFast:MODELS.asrFast};LEARN.pool=POOL;learnSave();
    }catch(e){dbg('MODELS list error '+e.message)}
  }
  // Free plan: each chat model has its own allowance (about 30 requests and 8,000 tokens a minute, 1,000 requests and 200,000 tokens a day).
  // Spread the work across every suitable model the key can use, so a long service never runs one dry.
  var POOL_ORDER=['openai/gpt-oss-120b','qwen/qwen3.8-27b','qwen/qwen3.6-27b','moonshotai/kimi-k2-instruct','meta-llama/llama-4-maverick-17b-128e-instruct','llama-3.3-70b-versatile','openai/gpt-oss-20b','meta-llama/llama-4-scout-17b-16e-instruct','llama-3.1-8b-instant'];
  var POOL=['openai/gpt-oss-120b','openai/gpt-oss-20b'],USE={},COOL={};
  var TPM_SAFE=6500,RPM_SAFE=26,TPD_SAFE=185000,RPD_SAFE=950;
  function useOf(m){var u=USE[m];if(!u){u=USE[m]={min:[],day:{d:today(),tok:0,req:0}};try{var sv=JSON.parse(localStorage.getItem('use_'+m)||'null');if(sv&&sv.d===today())u.day=sv}catch(e){}}if(u.day.d!==today())u.day={d:today(),tok:0,req:0};var cut=Date.now()-60000;while(u.min.length&&u.min[0][0]<cut)u.min.shift();return u}
  function canUse(m,est){
    if(BAD[m]||(COOL[m]&&Date.now()<COOL[m]))return false;
    var u=useOf(m),tok=0;u.min.forEach(function(x){tok+=x[1]});
    return tok+est<TPM_SAFE&&u.min.length<RPM_SAFE&&u.day.tok+est<TPD_SAFE&&u.day.req<RPD_SAFE;
  }
  function noteUse(m,tokens){var u=useOf(m);u.min.push([Date.now(),tokens]);u.day.tok+=tokens;u.day.req++;try{localStorage.setItem('use_'+m,JSON.stringify(u.day))}catch(e){}}
  function budgetLeft(){var tot=0,left=0;POOL.forEach(function(m){if(BAD[m])return;var u=useOf(m);tot+=TPD_SAFE;left+=Math.max(0,TPD_SAFE-u.day.tok)});return tot?left/tot:1}
  function minuteRoom(m){var u=useOf(m),tok=0;u.min.forEach(function(x){tok+=x[1]});return TPM_SAFE-tok}
  function nextFree(est){ // ms until some model can take a request of this size, or Infinity
    var best=Infinity,now=Date.now();
    POOL.forEach(function(m){if(BAD[m])return;var u=useOf(m);if(u.day.tok+est>=TPD_SAFE||u.day.req>=RPD_SAFE)return;var t=0;if(COOL[m]&&now<COOL[m])t=COOL[m]-now;
      var tok=0;u.min.forEach(function(x){tok+=x[1]});var need=tok+est-TPM_SAFE,i=0;while((need>0||u.min.length-i>=RPM_SAFE)&&i<u.min.length){need-=u.min[i][1];t=Math.max(t,u.min[i][0]+60000-now);i++}
      if(t<best)best=t});
    return best;
  }
  var basicCount=0,AVGT={c:0,q:0};
  function pickModel(est,preferFast){
    var order=preferFast?POOL.slice().reverse():POOL;
    for(var i=0;i<order.length;i++)if(canUse(order[i],est))return order[i];
    return null;
  }
  function coolDown(m,r){var ra=parseInt(r.headers.get('retry-after')||'20',10);if(!(ra>0))ra=20;COOL[m]=Date.now()+Math.min(ra,3600)*1000;dbg('MODEL busy, resting '+m+' '+ra+'s')}
  function estTokens(msgs,maxTok){var c=0;msgs.forEach(function(m){c+=m.content.length});return Math.round(c/2.6)+maxTok} // Arabic and English mixed: about 2.6 characters a token
  // v79 Claude Haiku: when it is chosen in Settings and its key is saved, every careful call (finished sentences, the sermon memo) goes to Claude.
  // The quick live words stay on Groq. Any Claude failure falls back to Groq for that call, and a rejected key or empty balance pauses Claude for 10 minutes.
  var CLAUDE_PROXY='https://church-captions.minaypharmd.workers.dev';
  // v122: this device's own id (made once, kept on the device). The church server uses it to show the admin which devices use the app and to refuse a blocked one.
  var DEVSTATE=null,devTold=false;
  function devId(){var v=S.get('devId','');if(/^[a-z0-9]{20}$/.test(v))return v;var a='abcdefghijklmnopqrstuvwxyz0123456789',r=new Uint8Array(20),o='';try{crypto.getRandomValues(r)}catch(e){for(var i=0;i<20;i++)r[i]=Math.floor(Math.random()*256)}for(var j=0;j<20;j++)o+=a[r[j]%36];S.set('devId',o);return o}
  function devCode(){return devId().slice(0,6).toUpperCase()}


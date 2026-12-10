// ---------- quick defect: a photo, then a few spoken words ----------
// The words are cleaned into short site language and the defect is put in the room that was named,
// or else in the room being walked. In Claude the wording is done by Claude, elsewhere by simple rules.
const AI={s:null,d:null,tried:false};
async function aiInit(){if(AI.tried)return;AI.tried=true;[AI.s,AI.d]=await Promise.all([capUse("sample"),capUse("dictation")])}
setTimeout(aiInit,800);
const aiOn=()=>!!AI.s&&S.aiText!==false;

// words of a text, lower case, ё as е
const words=s=>(s||"").toLowerCase().replace(/ё/g,"е").match(/[a-zа-я0-9]+/g)||[];
const stem=w=>/^\d+$/.test(w)?w:w.length>5?w.slice(0,w.length>7?6:5):w;
// Russian room words and the English ones drawings use
const RWORD=[["спальн","bed"],["ванн","bath"],["сануз","bath|wc|toilet"],["туалет","wc|toilet|powder"],["душ","shower"],["кухн","kitchen"],["гостин","living|lounge|majlis"],["столов","dining"],["кабинет","office|study"],["библиот","library"],["гардероб","dress|wardrobe|closet"],["прачеч","laundry"],["постироч","laundry"],["кладов","stor"],["коридор","corridor"],["холл","hall|lobby"],["прихож","entr|foyer"],["тамбур","vestibule"],["лестниц","stair"],["лифт","lift"],["балкон","balcon"],["террас","terrace"],["бассейн","pool"],["мастер","master"],["гостев","guest"],["детск","kid|child|son|daughter"],["няни","nanny"],["водител","driver"],["персонал","staff|maid"],["техпом","plant|tech"],["кинозал","cinema"],["спортзал","gym"],["игров","play"]];
const PREP=new Set(["в","во","на","у","около","возле","рядом","с","со"]);
// the room named in the words: {r, used: indexes of the words that named it}
const NUMW={"один":"1","первый":"1","первом":"1","первой":"1","два":"2","второй":"2","втором":"2","три":"3","третий":"3","третьей":"3","третьем":"3","четыре":"4","четвертый":"4","четвертой":"4","четвертом":"4","пять":"5","пятый":"5","пятой":"5","пятом":"5"};
function roomFromWords(text,prefer){const ws=words(text).map(w=>NUMW[w]||w);if(!ws.length||!S.rooms.length)return null;let best=null,second=-1e9;
 for(const r of S.rooms){const name=(r.name||"").toLowerCase().replace(/ё/g,"е");const nw=words(name);if(!nw.length)continue;const used=new Set();let hit=0,num=0;
  ws.forEach((w,i)=>{if(w.length<3&&!/^\d+$/.test(w))return;const s=stem(w);
   if(/^\d+$/.test(w)){if(nw.includes(w)){used.add(i);num++}return}
   if(nw.some(n=>n.length>=3&&(n.startsWith(s)||s.startsWith(stem(n))))){used.add(i);hit++;return}
   const m=RWORD.find(([ru])=>w.startsWith(ru));if(m&&new RegExp(m[1]).test(name)){used.add(i);hit++}});
  if(!hit)continue;// a number alone is not a room
  const nameNum=nw.find(n=>/^\d+$/.test(n));if(nameNum&&!num&&ws.some(w=>/^\d+$/.test(w)))continue;
  const sc=hit*2+num*3-(nameNum&&!num?1:0)+(r.level===cur.level?.5:0)+(r.id===(prefer||cur.room)?.4:0)-nw.length*.05;
  // the preposition before the room's words goes with them
  const first=Math.min(...used);if(first>0&&PREP.has(ws[first-1]))used.add(first-1);
  if(!best||sc>best.sc){second=best?best.sc:second;best={r,used,sc}}else if(sc>second)second=sc}
 // two rooms that fit the words equally well ("в санузле" with two of them): better none than the wrong one
 return best&&best.sc-second>=.35?best:null}
// the text without the words that named the room ("в мастер спальне")
function dropRoomWords(text,used){if(!used||!used.size)return text;const parts=text.split(/(\s+)/);let wi=-1;const keep=[];
 for(const p of parts){if(/^\s+$/.test(p)||!p){keep.push(p);continue}const n=words(p).length;let u=false;for(let j=1;j<=n;j++)if(used.has(wi+j))u=true;wi+=n;keep.push(u?"":p)}
 let s=keep.join("").replace(/\s+/g," ");
 // a preposition left hanging before the removed words, at the start or the end
 s=s.replace(/(^|[\s,])(?:в|во|на|у)\s*([,.]|$)/gi,"$1$2").replace(/^\s*(?:в|во|на|у)\s+(?=[,.]|$)/i,"");return s.trim()}

// spoken filler out, a few site words in
const FILLER=["ну","вот","короче","типа","значит","слушай","смотри","блин","походу","собственно","кстати","эээ","ээ","э","э-э","э-э-э","мм","м-м","эм","ммм","ага","так-то","тут","здесь","вон","просто","вообще","смотрите","посмотрите","видите","получается","например","кажется","наверное","такой","такая","такое","такие","какой-то","какая-то","какое-то","немножко","чуть-чуть","это","есть","имеется","please","um","uh","like","so","well"];
const FILLER2=["как бы","это самое","в общем","в общем-то","так сказать","то есть","вот здесь","вот тут","вон там","как видишь","как видите","видишь ли","у нас","у меня","я вижу что","я вижу","мы видим","вот это вот","вот это","тут есть","здесь есть","you know","i mean"];
const SITE=[[/дырк[аиуе]?/,"отверстие"],[/дырочк[аиуе]?/,"отверстие"],[/царапк[аиуе]?/,"царапина"],[/лампочк[аиуе]?/,"светильник"],[/не горит/,"не работает"],[/кривая/,"неровная"],[/кривой/,"неровный"],[/кривое/,"неровное"],[/криво/,"неровно"],[/косо/,"с перекосом"],[/болтается/,"шатается"],[/покоцан[аоы]?/,"повреждено"],[/заляпан[аоы]?/,"загрязнено"],[/грязно/,"загрязнение"],[/мазня/,"неаккуратная покраска"],[/щелка/,"щель"],[/капает/,"протечка"],[/подтекает/,"протечка"],[/бежит вода/,"протечка"]];
const B="(^|[^a-zа-яё0-9-])",E="(?=$|[^a-zа-яё0-9-])";
function tidyText(raw){let s=" "+(raw||"").replace(/\s+/g," ")+" ";
 // what has to be done is clear from the defect itself: "её надо заделать", "нужно переделать"
 s=s.replace(/[,.]?\s*(?:и\s+)?(?:(?:её|его|их|это)\s+)?(?:надо|нужно|необходимо|следует|требуется)\s+(?:будет\s+)?[а-яё]+(?:\s+[а-яё]+)?\s*[.!]?\s*$/i," ");
 for(const f of FILLER2)s=s.replace(new RegExp(B+f+E,"gi"),"$1");
 for(const f of FILLER)s=s.replace(new RegExp(B+f+E,"gi"),"$1");
 for(const[re,t]of SITE)s=s.replace(new RegExp(B+re.source+E,"gi"),"$1"+t);
 // "есть трещина", "имеется скол" at the start: just the defect
 s=s.replace(/^\s*(?:есть|имеется|присутствует|видна|виден|видно)\s+/i," ");
 s=s.replace(/\s+([,.!?])/g,"$1").replace(/([,.!?])\1+/g,"$1").replace(/(^|\s)[,.]+/g,"$1").replace(/\s+/g," ").trim().replace(/^[,.\-–\s]+|[,\-–\s]+$/g,"").replace(/\.$/,"");
 return s?s.charAt(0).toUpperCase()+s.slice(1):""}
// the phrase from the library that says the same thing, if the words say little more than it
function libFor(text){const ws=words(text).filter(w=>w.length>=4).map(stem);if(!ws.length)return null;let best=null;
 for(const l of LIB){const lw=words(l[4]+" "+l[3]).filter(w=>w.length>=4).map(stem);const hit=ws.filter(w=>lw.some(x=>x.startsWith(w)||w.startsWith(x))).length;
  if(hit&&(!best||hit>best.hit||hit===best.hit&&lw.length<best.n))best={k:l[0],hit,n:lw.length,all:hit===ws.length}}
 return best&&best.hit>=Math.min(2,ws.length)?best:null}

// a spot inside the room, a little apart from the defects already there
function spotIn(r){const c=centroid(r.pts);const k=roomDefects(r.id).length;const step=Math.sqrt(polyArea(r.pts))/9;
 for(let t=k;t>=0;t--){const a=t*2.4,d=step*Math.sqrt(t);const x=Math.round(c[0]+Math.cos(a)*d),y=Math.round(c[1]+Math.sin(a)*d);if(inPoly(x,y,r.pts))return{x,y}}
 // an L-shaped room: its middle can be outside, take the inside point nearest to it
 let b=null;const xs=r.pts.map(p=>p[0]),ys=r.pts.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 for(let i=1;i<12;i++)for(let j=1;j<12;j++){const x=x0+(x1-x0)*i/12,y=y0+(y1-y0)*j/12;if(inPoly(x,y,r.pts)){const dd=(x-c[0])**2+(y-c[1])**2;if(!b||dd<b.d)b={x:Math.round(x),y:Math.round(y),d:dd}}}
 return b?{x:b.x,y:b.y}:{x:Math.round(c[0]),y:Math.round(c[1])}}
// where a quick defect goes before anything is said: the room open on the plan, or the room of the last defect of the last 20 minutes
function quickSpot(){let L=lvl(cur.level)||S.levels[0]||null;let r=null,how=null;const sel=room(cur.room);
 if(sel&&(!L||sel.level===L.id)&&cur.view==="plan"){r=sel;how="sel"}
 else{const t0=Date.now()-20*60e3;const last=S.defects.filter(d=>d.room&&room(d.room)&&d.log&&d.log[0]&&Date.parse(d.log[0].t)>t0).sort((a,b)=>b.n-a.n)[0];if(last){r=room(last.room);how="walk"}}
 if(r)L=lvl(r.level);return{level:L?L.id:null,room:r?r.id:null,...(r?spotIn(r):{}),how}}

async function quickPhoto(f){if(!f)return;if(SH.on&&!can("add"))return;let id;busy(true,T("Adding photo","Добавляю фото"),"",.5);
 try{id=uid("p");await putBlob(id,await shrink(f))}catch(x){busy(false);toast(T("Could not read the photo","Не удалось прочитать фото"));return}busy(false);
 const at=quickSpot();await newDefect({level:at.level,room:at.room,x:at.x,y:at.y,photos:[id],quick:{how:at.how}});
 // Chrome lets the microphone start right away, Safari and Claude want a tap on the big button
 if(!AI.d)listen(true)}
document.addEventListener("change",e=>{const i=e.target.closest&&e.target.closest("input[data-quick]");if(!i)return;const f=i.files[0];i.value="";if(cur.view==="plan"&&i.dataset.quick&&cur.room!==i.dataset.quick)cur.room=i.dataset.quick;quickPhoto(f)});

// the big button under the photo of a new defect
function voiceBlock(){const q=cur.quick;if(!q||!isNew())return"";const st=q.st||"idle";if(st==="done")return"";
 const t=st==="kb"?[T("Tap 🎤 on the keyboard and speak","Нажмите 🎤 на клавиатуре и говорите"),T("When you stop, the text is shortened by itself","Когда замолчите, текст сам сократится")]:st==="on"?[T("Listening…","Слушаю…"),T("Tap when you are done","Нажмите, когда закончите")]:st==="think"?[T("Writing it up…","Формулирую…"),T("A second","Секунду")]:IOS&&!AI.d?[T("Say what is wrong","Скажите, что не так"),T("Tap here, then 🎤 on the keyboard. The text is shortened and the room found by itself","Нажмите сюда, потом 🎤 на клавиатуре. Текст сократится, комната найдётся сама")]:[T("Say what is wrong","Скажите, что не так"),T("Tap and speak. The text is written for you, the room is found by its name","Нажмите и говорите. Текст запишется сам, комната найдётся по названию")];
 return`<button type="button" class="voice${st==="on"?" on":""}${st==="think"?" think":""}" id="fVoice">${st==="think"?'<span class="spin"></span>':IC.mic}<span><b>${t[0]}</b><span>${t[1]}</span></span></button>`}
function setVoice(st){if(cur.quick)cur.quick.st=st;const v=$("fVoice");if(!v)return;const h=voiceBlock();if(!h){v.remove();return}v.outerHTML=h;$("fVoice").onclick=()=>listen(false)}
function whereLine(d){const q=cur.quick;if(d.noloc||!d.room)return T("No spot on the plan","Без места на плане");
 if(q&&q.how==="voice")return T("Room found by its name","Комната найдена по названию");if(q&&q.how==="photo")return T("Room found from the photo","Комната определена по фото");
 if(q&&q.how==="walk")return T("Same room as the last defect","Та же комната, что у прошлого замечания");if(q&&q.how==="sel")return T("Room open on the plan","Комната, открытая на плане");return T("Spot marked on the plan","Место отмечено на плане")}

// ---------- listening: Claude's dictation, the browser's, or the keyboard microphone ----------
let rec=null;
// on iPhone and iPad the page's own speech recognition does not work from the Home Screen icon or inside Claude, and often not at all:
// the keyboard microphone always works, so the text goes there and is cleaned up when the keyboard closes
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
let srBad=false;
function useKeyboard(){const t=$("fTitle");if(!t)return;setVoice("kb");t.focus();t.scrollIntoView({block:"center",behavior:"smooth"});
 }
function listen(auto){const t=$("fTitle");if(!t)return;
 if(rec){const r=rec;r.stop();// some browsers never report the end: do not stay stuck
  setTimeout(()=>{if(rec===r){rec=null;const m=$("fMic");if(m)m.classList.remove("on");setVoice("idle")}},800);return}
 if(!AI.d&&(IOS||srBad)){if(!auto)useKeyboard();return}
 const base=t.value.trim();const put=s=>{const v=$("fTitle");if(v)v.value=(base?base+" ":"")+(s?s.charAt(0).toUpperCase()+s.slice(1):"")};
 const on=()=>{const m=$("fMic");if(m)m.classList.add("on");setVoice("on")};
 const off=said=>{rec=null;const m=$("fMic");if(m)m.classList.remove("on");if(said&&said.trim())afterSpeech(base,said.trim());else setVoice("idle")};
 if(AI.d){const d=AI.d;let fin="",part="",done=false;
  const end=()=>{if(done)return;done=true;AI.h=null;off((fin+" "+part).trim())};
  // the handlers are set once, they pass to the listening that is going on now
  if(!AI.hooked){AI.hooked=true;d.onPartial(e=>AI.h&&AI.h.p(e.text||""));d.onFinal(e=>AI.h&&AI.h.f(e.text||""));d.onState(e=>{if(!AI.h)return;if(e.state==="idle"){if(AI.h.heard||AI.h.got)AI.h.end()}else AI.h.heard=true})}
  AI.h={p:x=>{part=x;put((fin+" "+part).trim())},f:x=>{fin=(fin+" "+x).trim();part="";put(fin);if(AI.h)AI.h.got=true},end};
  rec={stop:async()=>{try{await d.stop()}catch(e){}end()}};setTimeout(()=>{if(AI.h)AI.h.heard=true},1500);
  d.start().then(on,e=>{rec=null;AI.h=null;setVoice("idle");if(!auto)toast(e&&e.code==="not_granted"?T("The microphone is off for this app","Микрофон для приложения выключен"):T("Dictation did not start, tap again","Диктовка не включилась, нажмите ещё раз"),3000)});return}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){if(!auto)useKeyboard();return}
 try{const r=new SR();r.lang=LANG==="ru"?"ru-RU":"en-US";r.interimResults=true;r.continuous=false;let said="",bad=false;
  r.onresult=e=>{let s="";for(let i=0;i<e.results.length;i++)s+=e.results[i][0].transcript;said=s;put(s)};
  r.onerror=e=>{bad=true;if(e&&/not-allowed|service-not-allowed|audio-capture|language-not-supported/.test(e.error||""))srBad=true;if(!said&&!auto)setTimeout(useKeyboard,50)};
  r.onend=()=>off(bad&&!said?"":said);rec={stop:()=>{try{r.stop()}catch(e){}}};r.start();on()}
 catch(e){rec=null;srBad=true;setVoice("idle");if(!auto)useKeyboard()}}
function dictate(){listen(false)}

// keyboard dictation types the words in: when they stop coming for a moment, the text is cleaned up by itself
function onTitleInput(){clearTimeout(onTitleInput.t);const q=cur.quick;if(!q||!isNew()||rec||q.st==="done"||q.st==="think")return;onTitleInput.t=setTimeout(onTitleDone,2200)}
function onTitleDone(){clearTimeout(onTitleInput.t);const t=$("fTitle"),q=cur.quick;if(!t||!q||!isNew()||rec||q.st==="think")return;const v=t.value.trim();if(!v||v===q.last)return;
 if(q.st!=="kb"&&q.st!=="idle"&&q.st)return;afterSpeech("",v)}
// saved straight from the keyboard: clean the words and find the room without waiting for Claude
function quickCleanNow(){const t=$("fTitle"),q=cur.quick,d=cur.edit;if(!t||!q||!isNew()||q.st==="done"||q.st==="think")return;const v=t.value.trim();if(!v||v===q.last)return;
 let x=v;const m=roomFromWords(v,d.room);if(m){x=dropRoomWords(v,m.used);const r=m.r;d.level=r.level;d.room=r.id;Object.assign(d,spotIn(r));d.noloc=false;const sel=$("fRoom");if(sel){if(![...sel.options].some(o=>o.value===r.id))sel.add(new Option(r.name,r.id));sel.value=r.id}}
 const c=tidyText(x);const lb=libFor(c);t.value=lb&&lb.all&&words(libText(lb.k)).length<=words(c).length+1?libText(lb.k):c;if(lb)applyLib(lb.k);smartParse();q.last=t.value}
// ---------- after the words: room, clean text, then Claude's wording ----------
async function afterSpeech(base,said){const d=cur.edit;if(!d)return;const t=$("fTitle");if(!t)return;let text=said;if(cur.quick)cur.quick.st="think";
 if(isNew()){const m=roomFromWords(said,d.room);if(m){text=dropRoomWords(said,m.used);if(m.r.id!==d.room||d.noloc){await moveTo(m.r,"voice")}else if(cur.quick)cur.quick.how="voice"}}
 const clean=tidyText(text);const lb=libFor(clean);let title=clean;
 if(lb&&lb.all&&words(libText(lb.k)).length<=words(clean).length+1){title=libText(lb.k)}
 const v=$("fTitle");if(!v)return;v.value=base?base+" "+title.charAt(0).toLowerCase()+title.slice(1):title;
 if(lb)applyLib(lb.k);smartParse();
 if(cur.quick)cur.quick.raw=said;
 if(!aiOn()){setVoice("done");if(cur.quick)cur.quick.last=v.value.trim();drawAiNote();return}
 setVoice("think");const ask=v.value;const r=await aiWrite(ask,said);const v2=$("fTitle");
 if(cur.edit!==d||!v2){return}
 if(r&&v2.value===ask){if(r.title)v2.value=r.title;if(cur.quick)cur.quick.ai=r.title||null;
  if(r.trade&&TRADES.some(x=>x[0]===r.trade)){cur.draftD.trade=r.trade;$("fTrade").value=r.trade}
  if(/^[ABC]$/.test(r.pri||"")&&!cur.priTouched){cur.draftD.pri=r.pri;$("fPri").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===r.pri));if(!cur.dueTouched)$("fDue").value=addDays(PRI[r.pri][2])}
  // the photo shows a kind of room that is only once on this level, and the room was only guessed
  if(isNew()&&r.type&&cur.quick&&cur.quick.how!=="voice"){const L=lvl(d.level);const cur_=room(d.room);if(L&&(!cur_||roomType(cur_.name)!==r.type)){const c=levelRooms(L.id).filter(x=>roomType(x.name)===r.type);if(c.length===1)await moveTo(c[0],"photo")}}}
 setVoice("done");if(cur.quick&&$("fTitle"))cur.quick.last=$("fTitle").value.trim();drawAiNote()}
async function moveTo(r,how){const d=cur.edit;keepForm();const keepT=$("fTitle")?$("fTitle").value:d.title;d.level=r.level;d.room=r.id;Object.assign(d,spotIn(r));d.noloc=false;if(cur.quick)cur.quick.how=how;
 const st=cur.quick?cur.quick.st:null;await drawDefect();const t=$("fTitle");if(t)t.value=keepT;if(st)setVoice(st)}
// a line under the text: what was said, and a way back to it
function drawAiNote(){const q=cur.quick,t=$("fTitle");const old=$("fSaid");if(old)old.remove();if(!q||!q.raw||!t)return;const cell=t.closest(".group");if(!cell)return;
 const p=document.createElement("p");p.className="tip said";p.id="fSaid";const s=document.createElement("span");s.textContent=`${q.ai?T("Written up by Claude","Сформулировал Claude"):T("Cleaned up","Записано без лишних слов")}. ${T("You said","Вы сказали")}: «${q.raw}» `;
 const b=document.createElement("button");b.type="button";b.textContent=T("Use as said","Вернуть как сказано");b.onclick=()=>{const v=$("fTitle");if(v)v.value=q.raw.charAt(0).toUpperCase()+q.raw.slice(1);p.remove()};
 p.append(s,b);cell.after(p)}

const AITYPES=["bath","kitchen","dress","bed","living","circ","outdoor","service"];
async function aiWrite(text,said){const d=cur.edit;const L=lvl(d.level);const ru=LANG==="ru";
 const ask=(ru?`Ты инженер технического надзора на приёмке отделки. Прораб сфотографировал дефект и сказал о нём несколько слов. Запиши замечание для подрядчика.
Правила для title: по-русски, языком строительного замечания, 3-12 слов, без воды, без вводных слов, без обращений, без слов «надо», «пожалуйста». Начни с сути дефекта, потом где именно (стена, угол, у окна), размер или количество, если сказаны. Название комнаты не пиши. Ничего не выдумывай: только то, что сказано или явно видно на фото.`:`You are a site inspector at a fit-out handover. The foreman photographed a defect and said a few words about it. Write the defect for the contractor.
Rules for title: English, snag-list language, 3-12 words, no filler, no "please" or "need to". Start with the defect, then exactly where (wall, corner, by the window), size or count if said. Do not name the room. Invent nothing: only what was said or is plainly visible.`)+`
${ru?"Слова прораба":"Foreman's words"}: "${said.replace(/"/g,"'")}"
${ru?"После простой правки":"After a simple clean-up"}: "${text.replace(/"/g,"'")}"
trade: ${TRADES.map(t=>t[0]+" = "+t[2]).join("; ")}
pri: A = ${ru?"срочно (протечка, опасность, не работает дверь, свет, кондиционер, вода)":"urgent (leak, danger, door, light, AC or water not working)"}; B = ${ru?"обычное":"normal"}; C = ${ru?"косметика":"cosmetic"}
type: ${ru?"тип помещения на фото, только если он виден однозначно, иначе null":"the kind of room on the photo, only if it is plain to see, else null"}: ${AITYPES.join(", ")}
${ru?"Ответь только JSON":"Answer with JSON only"}: {"title":"...","trade":"...","pri":"A|B|C","type":null}`;
 const opts={modelTier:"quick"};
 try{if(cur.photos[0]&&AI.s.limits){const lim=await AI.s.limits().catch(()=>null);if(lim&&lim.images){const b=await getBlob(cur.photos[0]);if(b)opts.images=[await shrink(b,1024,.7)]}}}catch(e){}
 const ctl=new AbortController();opts.signal=ctl.signal;const tm=setTimeout(()=>ctl.abort(),15000);
 try{const r=await AI.s.json(ask,opts);clearTimeout(tm);if(!r||typeof r!=="object")return null;
  const title=typeof r.title==="string"?r.title.replace(/\s+/g," ").trim().replace(/\.$/,"").slice(0,140):"";
  return{title:title?title.charAt(0).toUpperCase()+title.slice(1):"",trade:r.trade,pri:r.pri,type:AITYPES.includes(r.type)?r.type:null}}
 catch(e){clearTimeout(tm);if(e&&e.code==="not_granted")AI.s=null;return null}}

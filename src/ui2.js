
// ---------- defect sheet ----------
function newDefect(o,opt={}){const L=lvl(o.level);const r=room(o.room);let x=o.x,y=o.y,noloc=false;if(x==null&&r){[x,y]=centroid(r.pts).map(Math.round)}if(x==null&&L){const{w,h}=size(L);x=Math.round(w/2);y=Math.round(h/2);noloc=true}
 const last=live()[live().length-1];const who=o.who||(last?last.who:S.who[0]);
 openDefect({level:o.level,room:o.room,x,y,title:o.title||"",lib:o.lib||null,trade:o.trade||(last?last.trade:"fin"),who,pri:o.pri||"B",due:addDays(PRI[o.pri||"B"][2]),status:0,note:"",photos:[],after:[],marks:{},returned:0,log:[],noloc,check:o.check||null},opt)}
function openDefect(d,opt={}){if(SH.on&&!can("add")){openDefectRO(d);return}cur.edit=d;cur.snapshot=JSON.parse(JSON.stringify(d));cur.photos=(d.photos||[]).slice();cur.after=(d.after||[]).slice();cur.marks=JSON.parse(JSON.stringify(d.marks||{}));cur.tmp=new Set();cur.dueTouched=!!d.n;cur.priTouched=!!d.n;
 cur.draftD={trade:d.trade,who:d.who,pri:d.pri,status:d.status,lib:d.lib||null};cur.libAll=false;$("toast").classList.remove("on");cur.sheetKind="defect";drawDefect()}
const isNew=()=>cur.edit&&!cur.edit.n;
function libChips(){const d=cur.edit;const used=Object.entries(S.libUse||{}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).filter(libOf);const r=room(d.room);const base=TYPELIB[roomType(r&&r.name)]||TYPELIB.generic;
 const keys=[...new Set([...used.slice(0,3),...base,...used])].slice(0,6);return keys.map(k=>`<button type="button" data-lib="${k}" aria-pressed="${cur.draftD.lib===k}">${esc(libText(k))}</button>`).join("")}
async function photoStrip(list,kind){const parts=await Promise.all(list.map(async id=>{const u=await thumbURL(id);return u?`<figure><img src="${u}" alt="" data-view="${id}"><button type="button" class="rm" data-rm="${id}" data-k="${kind}" aria-label="${T("Remove photo","Удалить фото")}">✕</button>${kind==="b"?`<button type="button" class="mk" data-mark="${id}" aria-label="${T("Mark on the photo","Отметить на фото")}">${IC.pen}</button>`:""}</figure>`:""}));
 return parts.join("")}
async function photoBlock(){const b=cur.photos;let h="";
 if(!b.length)h=`<label class="shot upl">${IC.cam}<span>${T("Take a photo","Сфотографировать")}</span><input type="file" accept="image/*" capture="environment" data-ph="b"></label><label class="under upl">${T("or choose from the gallery","или выбрать из галереи")}<input type="file" accept="image/*" multiple data-ph="b"></label>`;
 else h=`<div class="photos">${await photoStrip(b,"b")}<label class="add upl">${IC.cam}<span>${T("Photo","Фото")}</span><input type="file" accept="image/*" capture="environment" data-ph="b"></label><label class="add upl">${IC.img}<span>${T("Gallery","Галерея")}</span><input type="file" accept="image/*" multiple data-ph="b"></label></div><p class="tip">${T("Tap ✎ on a photo to circle the problem","Нажмите ✎ на фото, чтобы обвести проблему")}</p>`;
 return h}
async function afterBlock(){const a=cur.after;return`<div class="photos">${await photoStrip(a,"a")}<label class="add upl">${IC.cam}<span>${T("Photo after","Фото после")}</span><input type="file" accept="image/*" capture="environment" data-ph="a"></label><label class="add upl">${IC.img}<span>${T("Gallery","Галерея")}</span><input type="file" accept="image/*" multiple data-ph="a"></label></div>`}
async function drawDefect(){const d=cur.edit,dd=cur.draftD;const L=lvl(d.level);const rs=L?levelRooms(L.id):[];const nw=isNew();
 const hasSR=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
 openSheet(`<div class="pnav"><button class="l" id="fCancel">${nw?T("Cancel","Отмена"):T("Close","Закрыть")}</button><b>${nw?T("New defect","Новое замечание"):esc(ref(d))}</b>${nw?`<button class="r" id="fSave">${T("Save","Сохранить")}</button>`:`<button class="r" id="fMore" aria-label="${T("More","Ещё")}">•••</button>`}</div>
 <div class="pbody">
  ${!nw?`<div class="dhead"><span class="circ s${dd.status}">${dd.status===2?IC.check:dd.status===3?"–":""}</span><div><b>${esc(DST()[dd.status])}</b><span>${esc(where(d))}${d.returned?` · ${T("returned","возвратов")} ×${d.returned}`:""}</span></div></div>`:`<div class="dhead"><div><b>${esc(where(d))}</b><span>${d.noloc?T("No spot on the plan","Без места на плане"):T("Spot marked on the plan","Место отмечено на плане")}</span></div></div>`}
  <div style="margin-bottom:22px" id="fPhotos">${await photoBlock()}</div>
  <div class="ghead">${T("What is wrong","Что не так")}</div>
  <div class="group"><div class="cellw"><div class="chips lib" id="fLib">${libChips()}<button type="button" data-lib="*" class="more">${T("All phrases","Все фразы")} ›</button></div></div>
   <div class="cellw ta"><textarea class="plain" id="fTitle" rows="2" placeholder="${T("Or type, or press the microphone on the keyboard","Или напишите, или нажмите микрофон на клавиатуре")}">${esc(d.title)}</textarea><button type="button" class="micb" id="fMic" aria-label="${T("Dictate","Надиктовать")}">${IC.mic}</button></div></div>
  <div class="ghead">${T("Who fixes it","Кто исправляет")}</div>
  <div class="group"><div class="cellw"><div class="chips" id="fWho">${S.who.map(w=>`<button type="button" data-v="${esc(w)}" aria-pressed="${w===dd.who}">${esc(w)}</button>`).join("")}<button type="button" data-v="+" class="more">+ ${T("Add","Добавить")}</button></div></div></div>
  <div class="ghead">${T("How urgent","Срочность")}</div>
  <div class="group"><div class="cellw"><div class="seg pri" id="fPri">${["A","B","C"].map(p=>`<button type="button" data-v="${p}" aria-pressed="${p===dd.pri}">${priName(p)}</button>`).join("")}</div></div>
   <label class="cell"><span class="grow">${T("Fix by","Исправить до")}</span><input type="date" id="fDue" value="${d.due||""}"></label></div>
  ${!nw?`<div class="ghead">${T("Status","Статус")}</div><div class="group"><div class="cellw"><div class="seg" id="fStat">${[T("Open","Открыто"),T("Fixed","Исправлено"),T("Closed","Закрыто")].map((s,i)=>`<button type="button" data-v="${i}" aria-pressed="${i===dd.status}">${s}</button>`).join("")}</div>${dd.status===3?`<p class="tip" style="margin:8px 0 0">${T("Marked as not a defect. Choose a status to bring it back.","Отмечено как не замечание. Выберите статус, чтобы вернуть.")}</p>`:""}</div></div>
   <div class="ghead">${T("After the fix","После исправления")}</div><div style="margin-bottom:22px" id="fAfter">${await afterBlock()}</div>`:""}
  <div class="ghead">${T("Details","Подробнее")}</div>
  <div class="group"><label class="cell"><span class="grow">${T("Room","Комната")}</span><select id="fRoom"><option value="">${T("None","Нет")}</option>${rs.map(r=>`<option value="${r.id}"${r.id===d.room?" selected":""}>${esc(r.name)}</option>`).join("")}</select></label>
   <label class="cell"><span class="grow">${T("Trade","Вид работ")}</span><select id="fTrade">${TRADES.map(t=>`<option value="${t[0]}"${t[0]===dd.trade?" selected":""}>${T(t[1],t[2])}</option>`).join("")}</select></label>
   <div class="cellw"><textarea class="plain" id="fNote" rows="2" style="min-height:48px" placeholder="${T("Notes","Заметки")}">${esc(d.note)}</textarea></div></div>
  ${!nw&&(d.log||[]).length?`<div class="ghead">${T("History","История")}</div><div class="group">${d.log.slice().reverse().map(e=>`<div class="cell"><span class="grow"><span class="t" style="font-size:.94rem">${esc(LOGTXT(e.a))}</span>${e.note?`<span class="s">${esc(e.note)}</span>`:""}</span><span class="v" style="font-size:.82rem">${esc(fmtT(e.t))}</span></div>`).join("")}</div>`:""}
  ${nw?`<button class="btn big" id="fSave2">${T("Save defect","Сохранить замечание")}</button>`:`<div class="group"><button class="cell act" id="fShare">${IC.share}<span class="grow">${T("Send this defect as a picture","Отправить замечание картинкой")}</span></button>${d.level&&!d.noloc?`<button class="cell act" id="fShow"><span class="grow">${T("Show on the plan","Показать на плане")}</span></button>`:""}<button class="cell act" id="fSame"><span class="grow">${T("New defect at the same spot","Новое замечание в этом же месте")}</span></button><button class="cell danger" id="fDel"><span class="grow">${T("Delete defect","Удалить замечание")}</span></button></div>
   <p class="gfoot" style="margin-top:-18px">${T("Added","Создано")} ${fmtY(d.created)}${d.closed?` · ${T("closed","закрыто")} ${fmtY(d.closed)}`:""} · ${T("changes are saved when you close","изменения сохраняются при закрытии")}</p>`}
 </div>`);bindDefect();if(!hasSR)$("fMic").classList.add("kb")}
function applyLib(k){const l=libOf(k);if(!l)return;const d=cur.edit,dd=cur.draftD;const t=$("fTitle");const prevLib=dd.lib;
 if(!t.value.trim()||(prevLib&&(t.value===libText(prevLib,"en")||t.value===libText(prevLib,"ru"))))t.value=libText(k);dd.lib=k;dd.trade=l[1];$("fTrade").value=l[1];
 const w=S.tradeWho&&S.tradeWho[l[1]];if(w&&S.who.includes(w)&&isNew()){dd.who=w;$("fWho").querySelectorAll("button[data-v]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===w))}
 if(!cur.priTouched&&isNew()){dd.pri=l[2];$("fPri").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===l[2]));if(!cur.dueTouched)$("fDue").value=addDays(PRI[l[2]][2],d.created||today())}
 $("fLib").querySelectorAll("button[data-lib]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lib===k))}
function bindDefect(){const d=cur.edit,dd=cur.draftD;
 const pick=(id,key,cast=v=>v)=>{const el=$(id);if(!el)return;el.onclick=async e=>{const b=e.target.closest("button[data-v]");if(!b)return;
  if(b.dataset.v==="+"){keepForm();const w=await askText(T("Company name","Название компании"),"");if(w){if(!S.who.includes(w))S.who.push(w);save();dd.who=w;drawDefect()}return}
  dd[key]=cast(b.dataset.v);el.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));if(key==="pri"){cur.priTouched=true;if(!cur.dueTouched)$("fDue").value=addDays(PRI[dd.pri][2],d.created||today())}}};
 pick("fWho","who");pick("fPri","pri");pick("fStat","status",Number);
 $("fLib").onclick=e=>{const b=e.target.closest("button[data-lib]");if(!b)return;if(b.dataset.lib==="*"){keepForm();openLibrary();return}applyLib(b.dataset.lib)};
 $("fDue").oninput=()=>cur.dueTouched=true;$("fTrade").onchange=e=>dd.trade=e.target.value;
 $("fMic").onclick=dictate;
 const onPh=async e=>{const inp=e.target.closest("input[data-ph]");if(!inp)return;keepForm();const kind=inp.dataset.ph;const fs=[...inp.files];inp.value="";if(!fs.length)return;busy(true,T("Adding photo","Добавляю фото"),"",.5);try{for(const f of fs){const id=uid("p");await putBlob(id,await shrink(f));cur.tmp.add(id);(kind==="a"?cur.after:cur.photos).push(id)}}catch(x){toast(T("Could not read the photo","Не удалось прочитать фото"))}busy(false);await refreshPhotos()};
 $("panel").onchange=onPh;
 $("panel").onclick=async e=>{const rm=e.target.closest("[data-rm]");if(rm){e.preventDefault();const id=rm.dataset.rm;if(rm.dataset.k==="a")cur.after=cur.after.filter(x=>x!==id);else{cur.photos=cur.photos.filter(x=>x!==id)}await refreshPhotos();return}
  const mk=e.target.closest("[data-mark]");if(mk){e.preventDefault();keepForm();openMarkup(mk.dataset.mark);return}
  const vw=e.target.closest("[data-view]");if(vw){viewPhoto(vw.dataset.view);return}};
 $("fCancel").onclick=()=>isNew()?cancelDefect():saveDefect(true);if($("fSave"))$("fSave").onclick=()=>saveDefect();if($("fSave2"))$("fSave2").onclick=()=>saveDefect();
 if($("fMore"))$("fMore").onclick=async()=>{const v=await actions(ref(d),"",[...(d.status!==3?[{t:T("Not a defect","Не замечание"),v:"void"}]:[]),{t:T("Send as a picture","Отправить картинкой"),v:"share"},{t:T("Delete","Удалить"),v:"del",d:1}]);
  if(v==="void"){keepForm();await commitDefect(true);const u=setStatus(d,3);save();cur.edit=null;closeSheet();refresh();toast(T("Marked as not a defect","Отмечено как не замечание"),{undo:()=>{u();save();refresh()}})}
  if(v==="share")$("fShare").click();if(v==="del")$("fDel").click()};
 if($("fDel"))$("fDel").onclick=async()=>{keepForm();await commitDefect(true);trashDefect(d);closeSheet();cur.edit=null;refresh()};
 if($("fShow"))$("fShow").onclick=async()=>{await saveDefect(true,true);cur.edit=null;closeSheet();cur.level=d.level;cur.room=d.room;cur.cand=null;cur.vb=null;location.hash="#plan";route();setTimeout(()=>zoomToDefect(d),160)};
 if($("fSame"))$("fSame").onclick=async()=>{await saveDefect(true,true);newDefect({level:d.level,room:d.room,x:d.x+6,y:d.y+6,who:d.who,trade:d.trade})};
 if($("fShare"))$("fShare").onclick=async()=>{keepForm();await commitDefect(true);prepare(T("Preparing the picture","Готовлю картинку"),()=>defectImage(d),ref(d))}}
async function refreshPhotos(){const p=$("fPhotos");if(p)p.innerHTML=await photoBlock();const a=$("fAfter");if(a)a.innerHTML=await afterBlock()}
function keepForm(){const d=cur.edit;if(!$("fTitle"))return;d.title=$("fTitle").value;d.due=$("fDue").value;d.note=$("fNote").value;d.room=$("fRoom").value||null;cur.draftD.trade=$("fTrade").value}
function cancelDefect(){const d=cur.edit;if(!d){closeSheet();return}const refs=new Set([...(d.photos||[]),...(d.after||[]),...Object.values(d.marks||{}).map(m=>m.orig)]);
 for(const id of cur.tmp||[])if(!refs.has(id))delBlob(id);cur.tmp=new Set();if(d.n)Object.assign(d,cur.snapshot);cur.edit=null;closeSheet();if(cur.after_){const f=cur.after_;cur.after_=null;f()}}
// the sheet's back gesture: tap outside, Escape
function sheetBack(){const k=cur.sheetKind;if(k==="defect"){isNew()?cancelDefect():saveDefect(true)}else if((k==="lib"||k==="markup")&&cur.edit){cur.sheetKind="defect";drawDefect()}else{closeSheet();if(k==="check"||k==="hand"){renderCard();renderMarks()}}}
// applies the form to the defect; returns false if there is nothing to save
async function commitDefect(quiet){const d=cur.edit,dd=cur.draftD;if(!d||!$("fTitle"))return false;let t=$("fTitle").value.trim();
 if(!t&&d.n)t=cur.snapshot.title||T("See photo","См. фото");
 if(!t&&!cur.photos.length){if(!quiet){toast(T("Add a photo or a few words","Добавьте фото или пару слов"));$("fTitle").focus()}return false}
 if(!t)t=T("See photo","См. фото");const was=d.status;
 Object.assign(d,{title:t,lib:dd.lib&&(t===libText(dd.lib,"en")||t===libText(dd.lib,"ru"))?dd.lib:null,who:dd.who,pri:dd.pri,trade:$("fTrade").value,due:$("fDue").value||addDays(PRI[dd.pri][2]),note:$("fNote").value,room:$("fRoom").value||null});
 // photos: keep what is shown, drop the rest (old ones and ones taken then removed in this sheet)
 const marks={};for(const id of cur.photos)if(cur.marks[id])marks[id]=cur.marks[id];
 const keep=new Set([...cur.photos,...cur.after,...Object.values(marks).map(m=>m.orig)]);
 const drop=new Set([...(d.photos||[]),...(d.after||[]),...Object.values(d.marks||{}).map(m=>m.orig),...(cur.tmp||[])]);
 for(const id of drop)if(!keep.has(id))await delBlob(id);cur.tmp=new Set();
 d.photos=cur.photos.slice();d.after=cur.after.slice();d.marks=marks;
 if(d.n&&dd.status!==was)setStatus(d,dd.status);
 const r=room(d.room);if(r&&!inPoly(d.x,d.y,r.pts)){const c=centroid(r.pts);d.x=Math.round(c[0]);d.y=Math.round(c[1])}
 if(!d.n){d.n=++S.seq;d.id="d"+d.n;d.created=today();delete d.noloc;d.log=[{t:nowISO(),a:"new"}];S.defects.push(d);if(d.lib)S.libUse[d.lib]=(S.libUse[d.lib]||0)+1;S.tradeWho[d.trade]=d.who}
 cur.snapshot=JSON.parse(JSON.stringify(d));save();return true}
async function saveDefect(fromClose,stay){const d=cur.edit;const wasNew=!d.n;const prev=JSON.stringify(cur.snapshot);const ok=await commitDefect(fromClose&&!wasNew);const changed=JSON.stringify(d)!==prev;if(!ok){if(fromClose&&!wasNew){closeSheet();cur.edit=null}return}
 if(stay)return;cur.edit=null;closeSheet();refresh();if(wasNew||!fromClose)haptic();
 if(wasNew){if(cur.view==="plan"&&d.room&&d.level===cur.level){cur.room=d.room;renderCard();renderMarks()}
  toast(T(`Defect ${ref(d)} saved`,`Замечание ${ref(d)} сохранено`),{undo:()=>{S.defects=S.defects.filter(x=>x!==d);S.seq=Math.max(S.seq-1,...S.defects.map(x=>x.n),0);for(const id of[...d.photos,...d.after,...Object.values(d.marks||{}).map(m=>m.orig)])delBlob(id);save();refresh()}})}
 else if(fromClose&&changed)toast(T("Saved","Сохранено"),1200);if(cur.after_){const f=cur.after_;cur.after_=null;f()}}
function trashDefect(d){S.defects=S.defects.filter(x=>x!==d);d.deleted=nowISO();(S.trash=S.trash||[]).push(d);save();chrome();
 toast(T(`${ref(d)} deleted`,`${ref(d)} удалено`),{undo:()=>{S.trash=S.trash.filter(x=>x!==d);delete d.deleted;S.defects.push(d);save();refresh()}})}
$("sheet").addEventListener("click",e=>{if(e.target===$("sheet")&&Date.now()-openSheet.t>600)sheetBack()});
// the camera opened straight from the plan tap
$("camIn").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f||!cur.edit)return;busy(true,T("Adding photo","Добавляю фото"),"",.5);try{const id=uid("p");await putBlob(id,await shrink(f));cur.tmp.add(id);cur.photos.push(id)}catch(x){toast(T("Could not read the photo","Не удалось прочитать фото"))}busy(false);if(cur.sheetKind==="defect")await refreshPhotos()});
async function viewPhoto(id){const u=await blobURL(id);if(!u)return;$("viewer").innerHTML=`<img src="${u}" alt=""><button type="button" aria-label="${T("Close","Закрыть")}">✕</button>`;$("viewer").hidden=false;$("viewer").onclick=()=>{$("viewer").hidden=true;$("viewer").innerHTML=""}}

// ---------- dictation ----------
let rec=null;
function dictate(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const t=$("fTitle");
 if(!SR){t.focus();toast(T("Press the microphone key on the keyboard and speak","Нажмите микрофон на клавиатуре и говорите"),3500);return}
 if(rec){try{rec.stop()}catch(e){}return}
 try{rec=new SR();rec.lang=LANG==="ru"?"ru-RU":"en-US";rec.interimResults=true;rec.continuous=false;const base=t.value?t.value.trim()+" ":"";$("fMic").classList.add("on");
  rec.onresult=e=>{let s="";for(let i=0;i<e.results.length;i++)s+=e.results[i][0].transcript;t.value=base+s.charAt(0).toUpperCase()+s.slice(1)};
  rec.onerror=()=>{toast(T("Dictation is not available, use the keyboard microphone","Диктовка недоступна, используйте микрофон на клавиатуре"),3500)};
  rec.onend=()=>{rec=null;const b=$("fMic");if(b)b.classList.remove("on");smartParse()};rec.start()}catch(e){rec=null;t.focus();toast(T("Press the microphone key on the keyboard","Нажмите микрофон на клавиатуре"),3000)}}
// simple words set urgency and trade
function smartParse(){const t=($("fTitle")||{}).value||"";const s=t.toLowerCase();const dd=cur.draftD;if(!dd)return;
 if(/срочн|urgent|протеч|течёт|течет|leak|опасн|danger|не работает кондиц|ac not/.test(s)&&!cur.priTouched){dd.pri="A";$("fPri").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v==="A"));if(!cur.dueTouched)$("fDue").value=addDays(3)}
 const map=[[/камен|плитк|затирк|мрамор|stone|tile|grout|marble/,"stone"],[/покрас|краск|стен|штукатур|обо[ия]|paint|wall|plaster|wallpaper/,"fin"],[/дверь|двер|шпон|ящик|петл|ручк|door|veneer|drawer|hinge|handle/,"join"],[/паркет|пол |ковролин|floor|carpet|parquet/,"floor"],[/стекл|зеркал|glass|mirror/,"glass"],[/свет|светильник|диммер|штор|tv|ав |light|dimmer|curtain|blind/,"light"],[/кондиц|розетк|кран|смесител|трап|вод|ac |socket|drain|water|tap/,"mep"],[/потол|ceiling|gypsum/,"ceil"],[/мебел|диван|furniture|sofa/,"ffe"],[/уборк|грязн|clean|dust|мусор/,"clean"]];
 for(const[re,k]of map)if(re.test(s)){dd.trade=k;const tr=$("fTrade");if(tr)tr.value=k;break}}

// ---------- phrase library ----------
function openLibrary(){cur.sheetKind="lib";const list=q=>TRADES.map(t=>{const items=LIB.filter(l=>l[1]===t[0]&&(!q||l[3].toLowerCase().includes(q)||l[4].toLowerCase().includes(q)));return items.length?`<div class="ghead">${esc(T(t[1],t[2]))}</div><div class="group">${items.map(l=>`<button class="cell" data-k="${l[0]}"><span class="grow">${esc(libText(l[0]))}</span>${l[2]==="A"?`<span class="v" style="color:var(--red)">${priName("A")}</span>`:""}</button>`).join("")}</div>`:""}).join("");
 openSheet(`<div class="pnav"><button class="l" data-back>‹ ${T("Back","Назад")}</button><b>${T("Phrases","Фразы")}</b><span></span></div><div class="pbody"><div class="search">${IC.search}<input id="lq" placeholder="${T("Search","Поиск")}"></div><div id="llist">${list("")}</div></div>`);
 $("lq").oninput=e=>{$("llist").innerHTML=list(e.target.value.trim().toLowerCase())};
 $("panel").onchange=null;$("panel").onclick=async e=>{if(e.target.closest("[data-back]")){cur.sheetKind="defect";await drawDefect();return}const b=e.target.closest("[data-k]");if(!b)return;cur.sheetKind="defect";await drawDefect();applyLib(b.dataset.k)}}

// ---------- marking a photo: arrow, circle, text ----------
async function openMarkup(id){const m=cur.marks[id];const srcId=m?m.orig:id;const u=await blobURL(srcId);if(!u)return;const img=await loadImg(u);const shapes=m?JSON.parse(JSON.stringify(m.shapes)):[];let tool="a",draft=null;
 cur.sheetKind="markup";openSheet(`<div class="pnav dark"><button class="l" data-mx>${T("Cancel","Отмена")}</button><b>${T("Mark the problem","Отметьте проблему")}</b><button class="r" data-mok>${T("Done","Готово")}</button></div>
 <div class="mkwrap"><canvas id="mkc"></canvas></div><div class="mkbar"><div class="seg dark" id="mkt"><button data-t="a" aria-pressed="true">${IC.arrow}<span>${T("Arrow","Стрелка")}</span></button><button data-t="c" aria-pressed="false">${IC.ring}<span>${T("Circle","Круг")}</span></button><button data-t="t" aria-pressed="false">${IC.text}<span>${T("Text","Текст")}</span></button></div><button class="mkundo" data-mu aria-label="${T("Undo","Отменить")}">${IC.undo}</button></div>`,true);
 const c=$("mkc");const wrap=c.parentElement;const k=Math.min(1,2048/Math.max(img.width,img.height));const W=Math.round(img.width*k),H=Math.round(img.height*k);c.width=W;c.height=H;const x=c.getContext("2d");
 const sz=()=>{const r=wrap.getBoundingClientRect();const f=Math.min(r.width/W,r.height/H);c.style.width=W*f+"px";c.style.height=H*f+"px"};sz();
 const lw=Math.max(6,Math.round(Math.max(W,H)/150));
 const drawShape=s=>{x.lineCap="round";x.lineJoin="round";const strokeBoth=fn=>{x.strokeStyle="#fff";x.lineWidth=lw+6;fn();x.stroke();x.strokeStyle="#ff3b30";x.lineWidth=lw;fn();x.stroke()};
  if(s.t==="a"){const ang=Math.atan2(s.y2-s.y1,s.x2-s.x1),hl=lw*4.2;strokeBoth(()=>{x.beginPath();x.moveTo(s.x1,s.y1);x.lineTo(s.x2,s.y2);x.moveTo(s.x2,s.y2);x.lineTo(s.x2-hl*Math.cos(ang-.45),s.y2-hl*Math.sin(ang-.45));x.moveTo(s.x2,s.y2);x.lineTo(s.x2-hl*Math.cos(ang+.45),s.y2-hl*Math.sin(ang+.45))})}
  else if(s.t==="c"){strokeBoth(()=>{x.beginPath();x.ellipse((s.x1+s.x2)/2,(s.y1+s.y2)/2,Math.max(4,Math.abs(s.x2-s.x1)/2),Math.max(4,Math.abs(s.y2-s.y1)/2),0,0,Math.PI*2)})}
  else if(s.t==="t"){const fs=Math.round(Math.max(W,H)/22);x.font=`700 ${fs}px ${FONT}`;const tw=x.measureText(s.s).width;x.fillStyle="rgba(255,59,48,.92)";rrect(x,s.x-fs*.3,s.y-fs*1.05,tw+fs*.6,fs*1.4,fs*.3);x.fill();x.fillStyle="#fff";x.fillText(s.s,s.x,s.y)}};
 const draw=()=>{x.drawImage(img,0,0,W,H);shapes.forEach(drawShape);if(draft)drawShape(draft)};draw();
 const pos=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
 c.onpointerdown=async e=>{e.preventDefault();const[px,py]=pos(e);if(tool==="t"){const s=await askText(T("Text on the photo","Текст на фото"),"",[T("Here","Здесь"),T("Scratch","Царапина"),T("Gap","Зазор"),T("Chip","Скол")]);if(s){shapes.push({t:"t",x:px,y:py,s});draw()}return}
  try{c.setPointerCapture(e.pointerId)}catch(x){}draft={t:tool,x1:px,y1:py,x2:px,y2:py};draw()};
 c.onpointermove=e=>{if(!draft)return;const[px,py]=pos(e);draft.x2=px;draft.y2=py;draw()};
 c.onpointerup=c.onpointercancel=()=>{if(!draft)return;if(Math.hypot(draft.x2-draft.x1,draft.y2-draft.y1)>lw*2)shapes.push(draft);draft=null;draw()};
 $("panel").onchange=null;$("panel").onclick=async e=>{const t=e.target.closest("[data-t]");if(t){tool=t.dataset.t;$("mkt").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b===t));return}
  if(e.target.closest("[data-mu]")){shapes.pop();draw();return}
  if(e.target.closest("[data-mx]")){c.width=c.height=1;cur.sheetKind="defect";await drawDefect();return}
  if(e.target.closest("[data-mok]")){draft=null;draw();if(shapes.length){const b=await canvasBlob(c,"image/jpeg",.86);const nid=uid("p");await putBlob(nid,b);cur.tmp.add(nid);delete cur.marks[id];cur.marks[nid]={orig:srcId,shapes};cur.photos=cur.photos.map(p=>p===id?nid:p);haptic()}
   else if(m){delete cur.marks[id];cur.photos=cur.photos.map(p=>p===id?srcId:p)}c.width=c.height=1;cur.sheetKind="defect";await drawDefect()}}}

// ---------- room inspection checklist ----------
function openChecklist(r){const tpl=CHECKS[roomType(r.name)]||CHECKS.generic;r.checks=r.checks||{};cur.sheetKind="check";
 const allOk=()=>tpl.every(c=>r.checks[c[0]]!==undefined)&&!roomDefects(r.id).some(openD);
 const foot=()=>{const done=tpl.filter(c=>r.checks[c[0]]!==undefined).length;$("ckCount").textContent=`${done} ${T("of","из")} ${tpl.length} ${T("checked","проверено")}`;const ok=allOk();const b=$("ckFin");b.className="btn big"+(ok?" green":"");b.textContent=ok?T("All good, mark the room checked","Всё хорошо, отметить осмотренной"):T("Finish","Закончить")};
 openSheet(`<div class="pnav"><button class="l" data-x>${T("Close","Закрыть")}</button><b>${esc(r.name)}</b><span></span></div><div class="pbody">
  <p class="lead2">${T("Go through each point. Yes if it is fine, No opens a defect with the camera.","Пройдите по пунктам. «Да», если всё хорошо, «Нет» откроет замечание с камерой.")}</p>
  <div class="group">${tpl.map(c=>{const v=r.checks[c[0]];return`<div class="cell chk"><span class="grow">${esc(T(c[1],c[2]))}</span><div class="yn"><button data-y="${c[0]}" aria-pressed="${v===true}">${T("Yes","Да")}</button><button data-n="${c[0]}" aria-pressed="${v===false}">${T("No","Нет")}</button></div></div>`}).join("")}</div>
  <p class="gfoot" id="ckCount"></p><button class="btn big" id="ckFin" data-fin></button></div>`);foot();
 const body=$("panel").querySelector(".pbody");if(cur.ckScroll&&cur.ckRoom===r.id)body.scrollTop=cur.ckScroll;cur.ckRoom=r.id;cur.ckScroll=0;
 const mark=(b,v)=>{const row=b.closest(".yn");row.querySelector("[data-y]").setAttribute("aria-pressed",v===true);row.querySelector("[data-n]").setAttribute("aria-pressed",v===false)};
 $("panel").onchange=null;$("panel").onclick=e=>{if(e.target.closest("[data-x]")){save();closeSheet();renderCard();renderMarks();return}
  const y=e.target.closest("[data-y]");if(y){r.checks[y.dataset.y]=true;save();mark(y,true);foot();return}
  const n=e.target.closest("[data-n]");if(n){const c=tpl.find(q=>q[0]===n.dataset.n);r.checks[c[0]]=false;save();mark(n,false);const l=libOf(c[3]);cur.ckScroll=body.scrollTop;closeSheet();cur.after_=()=>openChecklist(r);
   if(S.autoCam){const ci=$("camIn");ci.value="";ci.click()}const[x0,y0]=centroid(r.pts);newDefect({level:r.level,room:r.id,x:Math.round(x0),y:Math.round(y0),title:libText(c[3]),lib:c[3],trade:l?l[1]:"other",pri:l?l[2]:"B",who:S.tradeWho[l?l[1]:""]});return}
  if(e.target.closest("[data-fin]")){if(allOk()&&!r.checked){r.checked=true;haptic();toast(T("Room marked as checked","Комната отмечена осмотренной"),2000)}save();closeSheet();renderCard();renderMarks();renderLevels();chrome()}}}

// ---------- room handover with two signatures ----------
function sigPad(cv){const x=cv.getContext("2d");const r=()=>{const b=cv.getBoundingClientRect();cv.width=Math.round(b.width*2);cv.height=Math.round(b.height*2);x.lineWidth=5;x.lineCap="round";x.lineJoin="round";x.strokeStyle="#0a1a3a"};r();let on=false,last=null;cv.dataset.ink="";
 const p=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*2,(e.clientY-b.top)*2]};
 cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(z){}on=true;last=p(e);cv.dataset.ink="1"};cv.onpointermove=e=>{if(!on)return;const q=p(e);x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(q[0],q[1]);x.stroke();last=q};cv.onpointerup=cv.onpointercancel=()=>{on=false};
 return{clear:()=>{x.clearRect(0,0,cv.width,cv.height);cv.dataset.ink=""},empty:()=>!cv.dataset.ink}}
function openHandover(r){const ex=roomDefects(r.id).filter(openD);cur.sheetKind="hand";
 openSheet(`<div class="pnav"><button class="l" data-x>${T("Cancel","Отмена")}</button><b>${T("Hand over","Сдача комнаты")}</b><span></span></div><div class="pbody">
 <h2 style="font-size:1.6rem;margin:0 4px 4px">${esc(r.name)}</h2><p class="lead2">${ex.length?T(`${ex.length} open items will be listed as exceptions with their due dates.`,`Открытые замечания (${ex.length}) войдут в акт как исключения со сроками.`):T("No open defects. The room is ready to hand over.","Открытых замечаний нет. Комнату можно сдавать.")}</p>
 <div class="ghead">${T("Owner's representative","Представитель заказчика")}</div><div class="group"><label class="cell"><span style="flex:none">${T("Name","Имя")}</span><input id="hA" value="${esc(S.by||"")}" style="text-align:right;color:var(--label)"></label><div class="cellw"><canvas class="sig" id="sgA"></canvas><button class="clr" data-clr="A">${T("Clear","Стереть")}</button></div></div>
 <div class="ghead">${T("Contractor","Подрядчик")}</div><div class="group"><label class="cell"><span class="grow">${T("Company","Компания")}</span><select id="hC">${S.who.map(w=>`<option>${esc(w)}</option>`).join("")}</select></label><label class="cell"><span style="flex:none">${T("Name","Имя")}</span><input id="hB" style="text-align:right;color:var(--label)" placeholder="${T("Signer","Кто подписывает")}"></label><div class="cellw"><canvas class="sig" id="sgB"></canvas><button class="clr" data-clr="B">${T("Clear","Стереть")}</button></div></div>
 <p class="gfoot">${T("Sign with a finger in the boxes.","Распишитесь пальцем в полях.")}</p><button class="btn big green" data-ok>${T("Sign and accept the room","Подписать и принять комнату")}</button></div>`);
 const A=sigPad($("sgA")),B=sigPad($("sgB"));
 $("panel").onchange=null;$("panel").onclick=async e=>{if(e.target.closest("[data-x]")){closeSheet();return}const c=e.target.closest("[data-clr]");if(c){(c.dataset.clr==="A"?A:B).clear();return}
  if(e.target.closest("[data-ok]")){if(A.empty()||B.empty()){toast(T("Both signatures are needed","Нужны обе подписи"));return}
   const sa=uid("s"),sb=uid("s");await putBlob(sa,await canvasBlob($("sgA"),"image/png"));await putBlob(sb,await canvasBlob($("sgB"),"image/png"));
   r.handover={date:today(),nameA:$("hA").value.trim(),nameB:$("hB").value.trim(),company:$("hC").value,sigA:sa,sigB:sb,open:ex.map(d=>d.id)};r.accepted=true;r.checked=true;if(!S.by&&r.handover.nameA)S.by=r.handover.nameA;save();closeSheet();renderCard();renderMarks();renderLevels();chrome();
   prepare(T("Preparing the certificate","Готовлю акт"),()=>certPdf(r))}}}

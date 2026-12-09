
// ---------- small ui ----------
function toast(t,o){if(typeof o==="number")o={ms:o};o=o||{};const e=$("toast");const act=o.undo?{label:T("Undo","Отменить"),fn:o.undo}:o.action;
 e.innerHTML=`<span>${esc(t)}</span>${act?`<button type="button">${esc(act.label)}</button>`:""}`;e.classList.toggle("act",!!act);e.classList.add("on");clearTimeout(toast.t);
 if(act)e.querySelector("button").onclick=()=>{e.classList.remove("on");act.fn()};toast.t=setTimeout(()=>e.classList.remove("on"),o.ms||(act?5500:2600))}
function alertBox(o){return new Promise(res=>{$("aT").textContent=o.title||"";$("aS").textContent=o.sub||"";$("aS").hidden=!o.sub;const i=$("aI");i.hidden=!o.input;i.type=o.type||"text";i.value=o.val||"";i.placeholder=o.ph||"";
 $("aSug").innerHTML=(o.sug||[]).filter((s,k,a)=>s&&a.indexOf(s)===k).slice(0,6).map(s=>`<button type="button">${esc(s)}</button>`).join("");
 $("aB").className="bt"+(o.buttons.length===1?" one":o.buttons.length>2?" col":"");$("aB").innerHTML=o.buttons.map((b,k)=>`<button type="button" data-k="${k}">${esc(b)}</button>`).join("");$("alert").classList.add("on");if(o.input)setTimeout(()=>{i.focus();i.select()},80);
 const done=v=>{$("alert").classList.remove("on");$("aB").onclick=$("aSug").onclick=i.onkeydown=null;res(v)};
 $("aB").onclick=e=>{const b=e.target.closest("[data-k]");if(b)done(o.input?(+b.dataset.k===o.buttons.length-1?(i.value.trim()||(o.allowEmpty?"":null)):null):+b.dataset.k)};
 $("aSug").onclick=e=>{const b=e.target.closest("button");if(b)done(b.textContent)};i.onkeydown=e=>{if(e.key==="Enter")done(i.value.trim()||null)}})}
async function ask(text,yes,no,sub){const b=no===false?[yes||"OK"]:[no||T("Cancel","Отмена"),yes||T("OK","Да")];const k=await alertBox({title:text,sub,buttons:b});return k===b.length-1}
function askText(text,val="",sug=[],type="text",o={}){return alertBox({title:text,input:true,val,sug,type,buttons:[T("Cancel","Отмена"),o.ok||T("Save","Готово")],...o})}
function actions(title,sub,items){return new Promise(res=>{$("asIn").innerHTML=`<div class="grp">${title||sub?`<div class="ttl">${title?`<b>${esc(title)}</b>`:""}${esc(sub||"")}</div>`:""}${items.map((x,k)=>x.file?`<label class="upl" style="display:block;position:relative"><button type="button" tabindex="-1">${esc(x.t)}</button><input type="file" accept="${x.file}" data-k="${k}"></label>`:`<button type="button" data-k="${k}" class="${x.d?"d":""}">${esc(x.t)}</button>`).join("")}</div><div class="grp"><button type="button" class="c" data-k="-1">${T("Cancel","Отмена")}</button></div>`;$("as").classList.add("on");const t0=Date.now();
 const done=v=>{$("as").classList.remove("on");$("as").onclick=$("asIn").onchange=null;res(v)};
 $("as").onclick=e=>{if(e.target===$("as")){if(Date.now()-t0>600)done(null);return}const b=e.target.closest("button[data-k]");if(b){const k=+b.dataset.k;done(k<0?null:items[k].v)}};
 $("asIn").onchange=e=>{const inp=e.target.closest("input[data-k]");if(inp){const f=[...inp.files];done({v:items[+inp.dataset.k].v,files:f})}}})}
function busy(on,title,sub,p){$("busy").classList.toggle("on",!!on);if(title!=null)$("busyT").textContent=title;if(sub!=null)$("busyS").textContent=sub;if(p!=null)$("busyP").style.width=Math.round(p*100)+"%"}
function openSheet(html,full){openSheet.t=Date.now();$("panel").innerHTML=html;$("panel").classList.toggle("full",!!full);$("sheet").classList.add("on");const b=$("panel").querySelector(".pbody");if(b)b.scrollTop=0}
function closeSheet(){$("sheet").classList.remove("on");$("panel").innerHTML="";cur.sheetKind=null}
const chev=`<svg class="chev" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5l6 6-6 6"/></svg>`;
const RDOT=["#c7c7cc","#ff3b30","#34c759","#248a3d"];
const statusDot=st=>`<span class="status"><i style="background:${RDOT[st]}"></i>${RST()[st]}</span>`;
const dot=c=>`<i class="dotc" style="background:${c}"></i>`;
// a light tap felt in the hand: iPhone gives it for switch controls, Android for vibrate
function haptic(){try{const l=document.createElement("label");l.setAttribute("aria-hidden","true");l.style.display="none";const i=document.createElement("input");i.type="checkbox";i.setAttribute("switch","");l.appendChild(i);document.head.appendChild(l);l.click();l.remove()}catch(e){}try{if(navigator.vibrate)navigator.vibrate(10)}catch(e){}}
// make a long job show progress; files are prepared first, then shared from a fresh tap
async function prepare(title,fn,file){busy(true,title,"",.05);let f;try{f=await fn(p=>busy(true,null,"",.05+.9*p))}catch(e){busy(false);console.error(e);toast(T("Could not prepare the file","Не удалось подготовить файл"));return}busy(false);
 return readyShare(f,file||title,`${f.name} · ${mb(f.size)}`)}

// ---------- tabs ----------
const VIEWS=["plan","defects","report","project"];
function chrome(){document.documentElement.lang=LANG;document.body.classList.toggle("sun",!!(S&&S.sun));const od=live().filter(d=>d.status===0).length;
 $("tabs").innerHTML=[["plan",IC.plan,T("Plan","План")],["defects",IC.list,T("Defects","Замечания")],["report",IC.chart,T("Report","Отчёт")],["project",IC.gear,T("Project","Проект")]].map(([v,i,l])=>`<a href="#${v}"${cur.view===v?' aria-current="page"':""}>${i}<span>${l}</span>${v==="defects"&&od?`<span class="badge" aria-label="${od} ${T("open","открыто")}">${od}</span>`:""}</a>`).join("");
 $("zIn").innerHTML=IC.zin;$("zOut").innerHTML=IC.zout;$("zFit").innerHTML=IC.fit;$("zTint").innerHTML=IC.tint;$("zTint").setAttribute("aria-pressed",!!(S&&S.tint));
 $("zIn").setAttribute("aria-label",T("Zoom in","Приблизить"));$("zOut").setAttribute("aria-label",T("Zoom out","Отдалить"));$("zFit").setAttribute("aria-label",T("Whole plan","Весь план"));$("zTint").setAttribute("aria-label",T("Show room readiness colours","Показать готовность комнат цветом"))}

// ---------- plan: fit to the free area ----------
function freeArea(){const r=svg.getBoundingClientRect();const card=$("card");const wide=innerWidth>=900;const top=($("levels").getBoundingClientRect().bottom||60)-r.top+8;
 const ch=card&&!wide?card.offsetHeight+16:16;const right=wide?412:64;return{r,x:12,y:top,w:Math.max(120,r.width-12-right),h:Math.max(120,r.height-top-ch)}}
function fit(){const L=lvl(cur.level);const{w,h}=size(L);const a=freeArea();if(!a.r.width){cur.vb={x:0,y:0,w,h}}else{const k=Math.max(w/a.w,h/a.h)*1.02;cur.vb={x:-(a.x+(a.w-w/k)/2)*k,y:-(a.y+(a.h-h/k)/2)*k,w:a.r.width*k,h:a.r.height*k}}cur.vbLevel=cur.level;applyVB()}
function zoomTo(pts,minFrac=14){const b=bbox(pts);const a=freeArea();const{w:pw,h:ph}=size(lvl(cur.level));const pad=Math.max(Math.max(b.w,b.h)*.35,Math.max(pw,ph)/minFrac);const bw=b.w+2*pad,bh=b.h+2*pad;const k=Math.max(bw/a.w,bh/a.h);
 cur.vb={x:b.x-pad-(a.x+(a.w-bw/k)/2)*k,y:b.y-pad-(a.y+(a.h-bh/k)/2)*k,w:a.r.width*k,h:a.r.height*k};applyVB()}
const zoomToDefect=d=>{const s=Math.max(size(lvl(d.level)).w,size(lvl(d.level)).h)*.045;zoomTo([[d.x-s,d.y-s],[d.x+s,d.y+s]],40)};

// ---------- plan: taps and modes ----------
const roomAt=(x,y)=>{let best=null;for(const r of levelRooms(cur.level))if(inPoly(x,y,r.pts)&&(!best||polyArea(r.pts)<polyArea(best.pts)))best=r;return best};
function nearRoom(x,y){const r=roomAt(x,y);if(r)return r;const L=lvl(cur.level);const lim=L&&L.scale?1500/L.scale:Math.max(size(L).w,size(L).h)*.02;let best=null,bd=lim;for(const q of levelRooms(cur.level)){const d=polyDist(x,y,q.pts);if(d<bd){bd=d;best=q}}return best}
const pinVisible=d=>d.level===cur.level&&d.status!==3&&(cur.mode==="recheck"?d.status===1:(cur.showClosed||openD(d)));
function defectAt(x,y){const s=scalePx();let best=null,bd=28*s;for(const d of S.defects){if(!pinVisible(d))continue;const dd=Math.hypot(d.x-x,d.y-25*s-y);if(dd<bd){bd=dd;best=d}}return best}
function setMode(m,roomId=null){cur.mode=m;cur.cand=null;cur.modeRoom=roomId;cur.draft=[];cur.vsel=null;cur.measure=m==="measure"?[]:null;$("planBox").classList.toggle("mode",!!m&&m!=="recheck");renderCard();renderMarks();renderOverlay()}
async function onTap(p,clean){const x=Math.round(p.x),y=Math.round(p.y);
 if(cur.mode==="measure"){cur.measure.push([x,y]);renderOverlay();renderCard();if(cur.measure.length===2){const[[a,b],[c,d]]=cur.measure;const dist=Math.hypot(c-a,d-b);const L=lvl(cur.level);
  const v=await askText(T("Real length between the two points, in millimetres","Реальная длина между точками, в миллиметрах"),"",["1000","3000","6000"],"number");
  if(v&&+v>0&&dist>0){L.scale=+v/dist;save();toast(T("Scale set, areas are shown now","Масштаб задан, площади теперь видны"))}setMode(null)}return}
 if(cur.mode==="place"){haptic();const r=nearRoom(x,y);const keep=cur.placeKeep||{};setMode(null);if(S.autoCam&&clean&&lastPtr!=="mouse")cur.pendingCam=Date.now();newDefect({level:cur.level,room:r?r.id:null,x,y,...keep},{cam:!!cur.pendingCam});cur.placeKeep=null;return}
 if(cur.mode==="addroom"){await addRoomAt(x,y);return}
 if(cur.mode==="reshape"){await addRoomAt(x,y,room(cur.modeRoom));return}
 if(cur.mode==="merge"){const a=room(cur.modeRoom),b=roomAt(x,y);if(b&&a&&b!==a)mergeRooms(a,b);else toast(T("Tap the room next to it","Коснитесь соседней комнаты"));return}
 if(cur.mode==="trace"||cur.mode==="split")return;
 const d=defectAt(x,y);if(d){if(cur.mode==="recheck"){cur.ri=Math.max(0,cur.rq.indexOf(d.id));renderCard();renderMarks();return}openDefect(d);return}
 if(cur.mode==="recheck")return;
 const r=roomAt(x,y);if(!r){const L=lvl(cur.level);if(cur.cand||cur.room){selectRoom(null);return}const R=L&&L.mask?await regionAt(L,x,y):{err:1};if(R.pts){const a=polyArea(R.pts);if(!L.scale||a*L.scale*L.scale>.6e6){cur.room=null;cur.cand={pts:R.pts,name:freeName(L,R.pts),x,y};renderMarks();renderCard();return}}selectRoom(null);return}
 selectRoom(r.id!==cur.room?r.id:null);if(cur.room===r.id){const b=bbox(r.pts);if(b.w<cur.vb.w*.18&&b.h<cur.vb.h*.18)zoomTo(r.pts)}}
function selectRoom(id,render=true){cur.room=id;cur.cand=null;if(render){renderMarks();renderCard()}}
$("zIn").onclick=()=>zoomCenter(.66);$("zOut").onclick=()=>zoomCenter(1/.66);$("zFit").onclick=fit;
$("zTint").onclick=()=>{S.tint=!S.tint;save();chrome();renderMarks();toast(S.tint?T("Rooms coloured by readiness","Комнаты раскрашены по готовности"):T("Colours off","Цвета выключены"),1600)};

// ---------- plan: drawing ----------
const smoothCache=new Map();
function shape(r){const k=r.id+":"+r.pts.length+":"+r.pts[0]+":"+r.pts[r.pts.length>>1];if(smoothCache.has(k))return smoothCache.get(k);const L=lvl(r.level);const{w,h}=size(L);
 // a keyhole outline keeps every point, so its bridge stays exactly there and back
 const dup=new Set(r.pts.map(String)).size<r.pts.length;let p=dup?r.pts:rdp(r.pts.concat([r.pts[0]]),Math.max(w,h)*.0003).slice(0,-1);if(p.length<3)p=r.pts;
 // sharp corners: the outline follows the walls exactly
 const f=v=>v.toFixed(1);const pt=q=>f(q[0])+" "+f(q[1]);const o={fill:"M"+p.map(pt).join("L")+"Z",line:strokeRuns(p).map(run=>"M"+run.map(pt).join("L")).join("")};smoothCache.set(k,o);return o}
const smooth=r=>shape(r).fill,outlineD=r=>shape(r).line;
function renderOverlay(){const g=svg.querySelector("#ov");if(!g||!cur.vb)return;const s=scalePx();let o="";
 if(cur.draft.length&&cur.mode==="split")o+=`<line x1="${cur.draft[0][0]}" y1="${cur.draft[0][1]}" x2="${cur.draft[1][0]}" y2="${cur.draft[1][1]}" stroke="#ff3b30" stroke-width="${4*s}" stroke-dasharray="${10*s} ${7*s}" stroke-linecap="round"/>`;
 else if(cur.draft.length)o+=`<polyline points="${cur.draft.map(p=>p.join(",")).join(" ")}" fill="rgba(0,122,255,.12)" stroke="#007aff" stroke-width="${3*s}" stroke-linejoin="round" stroke-linecap="round"/>`;
 if(cur.measure&&cur.measure.length){const m=cur.measure;if(m.length===2)o+=`<line x1="${m[0][0]}" y1="${m[0][1]}" x2="${m[1][0]}" y2="${m[1][1]}" stroke="#007aff" stroke-width="${3*s}"/>`;o+=m.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${8*s}" fill="#007aff" stroke="#fff" stroke-width="${2.5*s}"/>`).join("")}
 g.innerHTML=o}
function pinPath(x,y,r){return`M${x} ${y}c${-r*.15} ${-r*.9} ${-r} ${-r*1.25} ${-r} ${-r*2.1}a${r} ${r} 0 1 1 ${2*r} 0c0 ${r*.85} ${-r*.85} ${r*1.2} ${-r} ${r*2.1}z`}
const PINC=["#ff3b30","#ff9500","#34c759","#8e8e93"];
function renderMarks(){const g=svg.querySelector("#mk");const L=lvl(cur.level);if(!g||!cur.vb||!L)return;const s=scalePx();const v=cur.vb;let o="";
 if(S.tint&&!cur.mode)o+=levelRooms(L.id).map(r=>`<path d="${smooth(r)}" fill="${RDOT[rstate(r)]}" fill-rule="evenodd" fill-opacity="${rstate(r)===0?.22:.3}"/><path d="${outlineD(r)}" fill="none" stroke="${RDOT[rstate(r)]}" stroke-opacity=".85" stroke-width="1.5" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>`).join("");
 if(cur.mode==="addroom"||cur.mode==="merge")o+=levelRooms(L.id).map(r=>`<path d="${smooth(r)}" fill="rgba(0,122,255,.10)" fill-rule="evenodd"/><path d="${outlineD(r)}" fill="none" stroke="#007aff" stroke-opacity=".55" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join("");
 const sel=room(["reshape","trace","merge","split"].includes(cur.mode)?cur.modeRoom:cur.room)||(cur.cand&&!cur.mode?{id:"cand"+cur.cand.x+"_"+cur.cand.y,level:L.id,pts:cur.cand.pts,name:cur.cand.name||T("New space","Новое помещение")}:null);
 if(sel&&sel.level===L.id&&cur.mode!=="place"&&cur.mode!=="recheck"){const d=smooth(sel),dl=outlineD(sel);const warn=sel.check&&!cur.mode;
  o+=`<defs><mask id="spot" maskUnits="userSpaceOnUse" x="${v.x-v.w}" y="${v.y-v.h}" width="${v.w*3}" height="${v.h*3}"><rect x="${v.x-v.w}" y="${v.y-v.h}" width="${v.w*3}" height="${v.h*3}" fill="#fff"/><path d="${d}" fill="#000" fill-rule="evenodd"/></mask></defs>`;
  o+=`<rect x="${v.x-v.w}" y="${v.y-v.h}" width="${v.w*3}" height="${v.h*3}" fill="#000" fill-opacity=".16" mask="url(#spot)"/><path d="${dl}" fill="none" stroke="${warn?"#ff9500":"#007aff"}" stroke-width="2.5" stroke-linejoin="miter" ${warn?`stroke-dasharray="7 5"`:""} stroke-opacity=".95" vector-effect="non-scaling-stroke"/>`;
  if(cur.mode||!cur.room){let[cx,cy]=centroid(sel.pts);const fs=15*s,tw=sel.name.length*fs*.56+24*s;const sb=bbox(sel.pts);if(sb.h<90*s||sb.w<tw){cy=sb.y-22*s}
  o+=`<g><rect x="${cx-tw/2}" y="${cy-16*s}" width="${tw}" height="${32*s}" rx="${16*s}" fill="#fff" fill-opacity=".96" stroke="rgba(0,0,0,.08)" stroke-width="${s}"/><text x="${cx}" y="${cy+fs*.36}" text-anchor="middle" font-family="${FONT}" font-size="${fs}" font-weight="600" fill="#000">${esc(sel.name)}</text></g>`}}
 const pr=(S.sun?14:12)*s;const curId=cur.mode==="recheck"?cur.rq[cur.ri]:null;
 o+=S.defects.filter(pinVisible).sort((a,b)=>a.y-b.y).map(d=>{const c=PINC[d.status];const big=d.id===curId?1.45:1;const r=pr*big;return`<g><path d="${pinPath(d.x,d.y,r)}" fill="${c}" stroke="#fff" stroke-width="${2*s}" style="filter:drop-shadow(0 ${2*s}px ${3*s}px rgba(0,0,0,.3))"/><text x="${d.x}" y="${d.y-r*2.1+r*.38}" text-anchor="middle" font-family="${FONT}" font-size="${r*(d.n>99?.78:1.02)}" font-weight="700" fill="#fff">${d.n}</text></g>`}).join("");
 g.innerHTML=o;svg.setAttribute("aria-label",`${lvName(L)}: ${S.defects.filter(pinVisible).length} ${T("defects shown","замечаний на плане")}`)}
async function renderPlan(){const L=lvl(cur.level);$("emptyPlan").hidden=!!L;$("ctrls").style.display=L?"":"none";
 if(!L){svg.innerHTML="";cur.vb=null;$("card").style.display="none";$("emptyPlan").innerHTML=`<div style="max-width:360px"><h2 style="font-size:24px;margin-bottom:8px">${T("No plan yet","Планировки пока нет")}</h2><p style="color:var(--sec);margin:0 0 20px">${T("Upload the architect's PDF or a photo of the plan.","Загрузите PDF архитектора или фото плана.")}</p>${uploadBtn()}</div>`;return}
 $("card").style.display="";renderCard();const{w,h}=size(L);if(!cur.vb||cur.vbLevel!==cur.level)fit();const img=L.plan?await blobURL(L.plan.img):null;
 let o=`<rect x="0" y="0" width="${w}" height="${h}" fill="#fff" stroke="rgba(0,0,0,.14)" stroke-width="1" vector-effect="non-scaling-stroke"/>`+(img?`<image href="${img}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/>`:`<rect width="${w}" height="${h}" fill="#fff"/>`+levelRooms(L.id).map(r=>`<polygon points="${r.pts.map(p=>p.join(",")).join(" ")}" fill="#f2f2f7" stroke="#3a3a3c" stroke-width="${Math.max(w,h)/300}"/><text x="${centroid(r.pts)[0]}" y="${centroid(r.pts)[1]}" text-anchor="middle" font-family="${FONT}" font-size="${Math.max(w,h)/62}" fill="#3a3a3c">${esc(r.name)}</text>`).join(""));
 o+=`<g id="mk" pointer-events="none"></g><g id="ov" pointer-events="none"></g>`;svg.innerHTML=o;applyVB()}
function renderLevels(){$("levels").innerHTML=S.levels.map(l=>{const od=live().some(d=>d.level===l.id&&d.status===0);return`<button class="pill" data-l="${l.id}" aria-pressed="${l.id===cur.level}">${od&&l.id!==cur.level?'<i class="dot"></i>':""}${esc(levelShort(l))}</button>`}).join("")}
$("levels").onclick=e=>{const b=e.target.closest("[data-l]");if(!b)return;cur.level=b.dataset.l;cur.room=null;cur.cand=null;cur.mode=null;cur.vb=null;renderLevels();renderPlan()};
const uploadBtn=(cls="")=>`<label class="btn ${cls} upl">${IC.file}${T("Upload plan","Загрузить планировку")}<input type="file" accept="application/pdf,.pdf,image/*" multiple data-import="1"></label>`;

// ---------- plan: the card at the bottom ----------
const WHY=()=>({area:T("Its area differs from the one printed on the drawing","Площадь не совпадает с указанной на чертеже"),leak:T("It may run into a corridor or a neighbour","Возможно, захватывает коридор или соседнюю комнату"),small:T("It came out very small","Получилась очень маленькой"),name:T("Its name was guessed, there is none on the drawing","Название угадано, на чертеже его нет")});
function renderCard(){const c=$("card");const L=lvl(cur.level);if(!L)return;const r=room(cur.room);const mr=room(cur.modeRoom);let h="";
 const cancel=`<button class="x" data-c="cancel" aria-label="${T("Cancel","Отмена")}">✕</button>`;
 if(cur.mode==="place")h=`${cancel}<div class="hint">${T("Tap the spot of the defect","Коснитесь места замечания")}</div><div class="sub">${T("Hold and slide your finger: a magnifier shows the exact spot","Удерживайте и ведите пальцем: лупа покажет точное место")}</div><div class="acts"><button class="btn tint" data-c="noloc">${T("Without a spot","Без места на плане")}</button></div>`;
 else if(cur.mode==="addroom")h=`<div class="hint">${T("Tap inside a room to add it","Коснитесь внутри комнаты, чтобы добавить")}</div><div class="sub">${T("Walls are found automatically. Rooms already added are shown in blue.","Стены найдутся сами. Уже добавленные комнаты подсвечены синим.")}</div><div class="acts"><button class="btn" data-c="cancel">${T("Done","Готово")}</button></div>`;
 else if(cur.mode==="reshape")h=`${cancel}<div class="hint">${T(`Tap inside ${mr?mr.name:"the room"}`,`Коснитесь внутри «${mr?mr.name:"комнаты"}»`)}</div><div class="sub">${T("Its walls are found again from this point","Стены будут найдены заново от этой точки")}</div>`;
 else if(cur.mode==="trace")h=`${cancel}<div class="hint">${T("Draw around the room with one finger","Обведите комнату одним пальцем")}</div><div class="sub">${T("Two fingers move the plan","Двумя пальцами двигается план")}</div>`;
 else if(cur.mode==="merge")h=`${cancel}<div class="hint">${T(`Tap the room to join with ${mr?mr.name:""}`,`Коснитесь комнаты, которую объединить с «${mr?mr.name:""}»`)}</div><div class="sub">${T("Defects of both rooms are kept","Замечания обеих комнат сохранятся")}</div>`;
 else if(cur.mode==="split")h=`${cancel}<div class="hint">${T("Draw a line across the room where it should be split","Проведите линию через комнату там, где её разделить")}</div><div class="sub">${T("From wall to wall, with one finger","От стены до стены, одним пальцем")}</div>`;
 else if(cur.mode==="measure")h=`${cancel}<div class="hint">${cur.measure&&cur.measure.length?T("Now tap the other end","Теперь второй конец"):T("Tap both ends of a known size","Коснитесь концов известного размера")}</div><div class="sub">${T("For example a wall with a dimension on the drawing","Например, стена с размером на чертеже")}</div>`;
 else if(cur.mode==="recheck"){const d=S.defects.find(x=>x.id===cur.rq[cur.ri]);
  if(!d){h=`${cancel}<div class="hint">${T("All fixes on this level are checked","Все исправления на этом этаже проверены")}</div><div class="acts"><button class="btn" data-c="cancel">${T("Done","Готово")}</button></div>`}
  else{h=`${cancel}<div class="sub">${T("Check fixes","Проверка исправлений")} · ${cur.ri+1} ${T("of","из")} ${cur.rq.length}</div><h2 style="padding-right:36px;margin-top:2px">${esc(d.title)}</h2><div class="sub">${esc(ref(d))} · ${esc(where(d))} · ${esc(d.who)}</div>
   <div class="ba" id="rcPh"></div>
   <div class="acts"><button class="btn green" data-c="rcok">${IC.check}${T("Accept","Принять")}</button><button class="btn tint redt" data-c="rcno">${IC.undo}${T("Not fixed","Не принято")}</button></div>
   <div class="acts" style="margin-top:8px"><label class="btn plain upl">${IC.cam}${T("Photo after","Фото после")}<input type="file" accept="image/*" capture="environment" data-rcph="${d.id}"></label><button class="btn plain" data-c="rcskip">${T("Next","Дальше")} ›</button></div>`}}
 else if(cur.cand){const a=L.scale?polyArea(cur.cand.pts)*L.scale*L.scale/1e6:null;
  h=`<button class="x" data-c="close" aria-label="${T("Close","Закрыть")}">✕</button><h2 style="padding-right:36px">${esc(cur.cand.name||T("Space without a name","Помещение без названия"))}</h2><div class="sub">${T("Not in the room list yet","Ещё нет в списке комнат")}${a!=null?` · ${fmtA(a)} m²`:""}</div>
  <div class="acts"><button class="btn" data-c="addcand">${T("Add room","В список комнат")}</button><button class="btn red" data-c="canddef">${T("Defect","Замечание")}</button></div>`}
 else if(r&&r.level===L.id){const st=rstate(r);const ds=roomDefects(r.id).sort((a,b)=>a.status-b.status||a.n-b.n);const a=areaM2(r);const od=ds.filter(openD).length;
  h=`<button class="x" data-c="close" aria-label="${T("Close","Закрыть")}">✕</button><h2 style="padding-right:36px">${esc(r.name)}</h2><div class="sub">${esc(levelShort(L))}${a!=null?` · ${fmtA(a)} m²`:""} · ${statusDot(st)}</div>
  ${r.check?`<div class="warnbox"><b>${T("Check this room's borders","Проверьте границы комнаты")}</b><span>${WHY()[r.check]||""}${r.exp&&a!=null?` · ${T("drawing","на чертеже")} ${fmtA(r.exp)} m²`:""}</span><div class="mini"><button data-c="rok">${T("Correct","Верно")}</button><button data-c="rmerge">${T("Join","Объединить")}</button><button data-c="rsplit">${T("Split","Разделить")}</button><button data-c="rnot">${T("Not a room","Не комната")}</button></div></div>`:""}
  <div class="acts"><label class="btn red upl" data-c="quick">${IC.cam}${T("Defect","Замечание")}<input type="file" accept="image/*" capture="environment" data-quick="${r.id}"></label><button class="btn tint" data-c="insp">${IC.clip}${T("Inspect","Осмотр")}</button></div>
  <div class="list">${ds.map(defRow).join("")}
   ${!r.accepted&&!od?`<button class="cell" data-c="hand">${dot("#34c759")}<span class="grow"><span class="t">${T("Hand over the room","Сдать комнату")}</span><span class="s">${T("Signed certificate in PDF","Акт с подписями в PDF")}</span></span>${chev}</button>`:""}
   ${r.accepted&&r.handover?`<button class="cell" data-c="cert">${dot("#248a3d")}<span class="grow"><span class="t">${T("Handover certificate","Акт приёмки")}</span><span class="s">${fmtY(r.handover.date)}</span></span>${chev}</button>`:""}
   <button class="cell" data-c="more"><span class="grow" style="color:var(--blue)">${T("More for this room","Ещё по комнате")}</span>${chev}</button></div>`}
 else{const rs=levelRooms(L.id);const od=live().filter(d=>d.level===L.id&&openD(d)).length;const fx=live().filter(d=>d.level===L.id&&d.status===1).length;const fl=rs.filter(x=>x.check).length;
  h=`<h2>${esc(lvName(L))}</h2><div class="sub">${rs.length} ${T(rs.length===1?"room":"rooms",plural(rs.length,"комната","комнаты","комнат"))} · ${od?`<span style="color:var(--red)">${od} ${T("open","открыто")}</span>`:T("no open defects","открытых замечаний нет")} · ${pct(rs)}% ${T("ready","готово")}</div>
  ${staleLevel(L)?`<div class="infobox"><b>${T("Room borders can be found more precisely","Границы комнат можно найти точнее")}</b><span>${L.src?T("The plan reader got better. Takes about ten seconds, defects stay where they are.","Приложение стало лучше читать чертёж. Займёт секунд десять, замечания останутся на месте."):T("The plan reader got better. Upload this plan's PDF once more, defects stay where they are.","Приложение стало лучше читать чертёж. Загрузите PDF этого этажа ещё раз, замечания останутся на месте.")}</span>${L.src?`<button class="btn" data-c="refind">${T("Find the rooms again","Найти комнаты заново")}</button>`:`<label class="btn upl">${IC.file}${T("Upload the PDF again","Загрузить PDF ещё раз")}<input type="file" accept="application/pdf,.pdf,image/*" data-relevel="${L.id}"></label>`}</div>`:""}
  <div class="acts"><label class="btn red big upl" data-c="quick">${IC.cam}${T("Photo of a defect","Снять замечание")}<input type="file" accept="image/*" capture="environment" data-quick=""></label></div><button class="under" data-c="new">${T("or mark a spot on the plan first","или сначала отметить точку на плане")}</button>
  <div class="list">${fx?`<button class="cell" data-c="recheck">${dot("#ff9500")}<span class="grow"><span class="t">${T("Check fixes","Проверить исправления")}</span><span class="s">${T("Walk the fixed items and accept or return them","Пройдите по исправленным и примите или верните")}</span></span><span class="v">${fx}</span>${chev}</button>`:""}
   <button class="cell" data-c="rooms"><span class="grow">${T("Rooms","Комнаты")}${fl?` <span class="tagw">${fl} ${T("to check","проверить")}</span>`:""}</span><span class="v">${rs.length}</span>${chev}</button></div>`}
 c.innerHTML=h;if(cur.mode==="recheck")fillRecheckPhotos()}
async function fillRecheckPhotos(){const d=S.defects.find(x=>x.id===cur.rq[cur.ri]);const el=$("rcPh");if(!d||!el)return;const b=d.photos[0]?await thumbURL(d.photos[0]):null,a=d.after&&d.after.length?await thumbURL(d.after[d.after.length-1]):null;
 el.innerHTML=b||a?`<figure>${b?`<img src="${b}" alt="">`:`<span></span>`}<figcaption>${T("Before","До")}</figcaption></figure><figure>${a?`<img src="${a}" alt="">`:`<span>${T("No photo yet","Фото нет")}</span>`}<figcaption>${T("After","После")}</figcaption></figure>`:""}
function defRow(d){const late_=late(d);return`<button class="drow" data-open="${d.id}"><span class="circ s${d.status}">${d.status===2?IC.check:""}</span><span class="grow"><span class="t">${esc(d.title)}</span><span class="s">${esc(d.who)} · <span class="${late_?"late":""}">${d.status===2?T("closed ","закрыто ")+fmt(d.closed):d.status===1?T("to check","проверить"):(late_?T("late, ","просрочено, "):T("by ","до "))+fmt(d.due)}</span></span></span><span class="num">${ref(d)}</span></button>`}
function startRecheck(){const L=lvl(cur.level);const list=live().filter(d=>d.level===L.id&&d.status===1);if(!list.length){toast(T("Nothing to check on this level","На этом этаже нечего проверять"));return}
 // walking order: nearest next item
 const v=cur.vb;let px=v?v.x+v.w/2:0,py=v?v.y+v.h/2:0;const left=list.slice(),order=[];while(left.length){let bi=0,bd=1e18;left.forEach((d,i)=>{const dd=(d.x-px)**2+(d.y-py)**2;if(dd<bd){bd=dd;bi=i}});const d=left.splice(bi,1)[0];order.push(d.id);px=d.x;py=d.y}
 cur.rq=order;cur.ri=0;cur.room=null;setMode("recheck");zoomToDefect(S.defects.find(x=>x.id===order[0]))}
function recheckNext(){cur.ri++;const d=S.defects.find(x=>x.id===cur.rq[cur.ri]);renderCard();renderMarks();if(d)zoomToDefect(d)}
$("card").addEventListener("change",async e=>{const rl=e.target.closest("input[data-relevel]");if(rl){const f=rl.files[0];rl.value="";const L=lvl(rl.dataset.relevel);if(f&&L)await importFiles([f],L);return}
 const inp=e.target.closest("input[data-rcph]");if(!inp||!inp.files[0])return;const d=S.defects.find(x=>x.id===inp.dataset.rcph);const id=uid("p");await putBlob(id,await shrink(inp.files[0]));(d.after=d.after||[]).push(id);save();fillRecheckPhotos();toast(T("Photo added","Фото добавлено"),1500)});
$("card").addEventListener("click",async e=>{const o=e.target.closest("[data-open]");if(o){openDefect(S.defects.find(d=>d.id===o.dataset.open));return}
 const b=e.target.closest("[data-c]");if(!b)return;const k=b.dataset.c;const r=room(cur.room);
 if(k==="cancel"){setMode(null);return}
 if(k==="noloc"){const lv=cur.level;const rr=cur.room;setMode(null);newDefect({level:lv,room:rr});return}
 if(k==="close"){selectRoom(null);return}
 if(k==="addcand"&&cur.cand){const c=cur.cand;const nr=await addRoomAt(c.x,c.y,null,{pts:c.pts});cur.cand=null;if(nr)cur.room=nr.id;renderMarks();renderCard();return}
 if(k==="canddef"&&cur.cand){const c=cur.cand;cur.cand=null;renderMarks();renderCard();newDefect({level:cur.level,room:null,x:c.x,y:c.y});return}
 if(k==="new"){setMode("place");return}
 if(k==="refind"){const L=lvl(cur.level);if(L)await refindRooms(L);return}
 if(k==="rooms"){openRooms();return}
 if(k==="recheck"){startRecheck();return}
 if(k==="rcok"||k==="rcno"){const d=S.defects.find(x=>x.id===cur.rq[cur.ri]);if(!d)return;
  if(k==="rcok"){if(d.pri==="A"&&!(d.after||[]).length&&!(await ask(T("Close an urgent item without a photo of the result?","Закрыть срочное замечание без фото результата?"),T("Close","Закрыть"),T("Back","Назад"))))return;haptic();const u=setStatus(d,2);save();chrome();toast(T("Accepted and closed","Принято и закрыто"),{undo:()=>{u();save();cur.ri=Math.max(0,cur.ri-1);renderCard();renderMarks()}})}
  else{const note=await askText(T("What is still wrong? Optional","Что ещё не так? Необязательно"),"",[T("Not fixed","Не исправлено"),T("Partly fixed","Исправлено частично"),T("New damage","Новое повреждение")],"text",{allowEmpty:true,ok:T("Return","Вернуть")});if(note===null)return;const u=setStatus(d,0,note||undefined);save();chrome();toast(T("Returned to the contractor","Возвращено подрядчику"),{undo:()=>{u();save();cur.ri=Math.max(0,cur.ri-1);renderCard();renderMarks()}})}
  recheckNext();return}
 if(k==="rcskip"){recheckNext();return}
 if(!r)return;
 if(k==="add"){setMode("place");return}
 if(k==="insp"){openChecklist(r);return}
 if(k==="hand"){openHandover(r);return}
 if(k==="cert"){prepare(T("Preparing the certificate","Готовлю акт"),()=>certPdf(r));return}
 if(k==="rok"){r.check=null;save();renderCard();renderMarks();toast(T("Marked as correct","Отмечено как верное"),1500);return}
 if(k==="rmerge"){setMode("merge",r.id);return}
 if(k==="rsplit"){setMode("split",r.id);zoomTo(r.pts);return}
 if(k==="rnot"){deleteRoom(r);return}
 if(k==="more"){const v=await actions(r.name,"",[{t:r.accepted?T("Accepted: undo","Принята: отменить"):r.checked?T("Checked: undo","Осмотрена: отменить"):T("Checked, all good","Осмотрена, всё хорошо"),v:"chk"},{t:T("Defect at a spot on the plan","Замечание в точке плана"),v:"place"},{t:T("Room sheet PDF","Лист комнаты PDF"),v:"sheet"},{t:T("Rename","Переименовать"),v:"rn"},{t:T("Join with a neighbour","Объединить с соседней"),v:"mg"},{t:T("Split in two","Разделить на две"),v:"sp"},{t:T("Find the walls again","Найти стены заново"),v:"rs"},{t:T("Draw the shape with a finger","Обвести пальцем"),v:"tr"},{t:T("Delete room","Удалить комнату"),v:"del",d:1}].filter(x=>can("edit")||x.v==="chk"||x.v==="sheet"));
  if(v==="chk"){if(r.accepted||r.checked){r.accepted=false;r.checked=false}else r.checked=true;save();renderCard();renderMarks();renderLevels();chrome();if(r.checked&&roomDefects(r.id).some(openD))toast(T("Turns green when all its defects are closed","Станет зелёной, когда закроют все замечания"),3200)}
  if(v==="place")setMode("place");
  if(v==="sheet")prepare(T("Preparing the room sheet","Готовлю лист комнаты"),p=>roomPdf(r,p));
  if(v==="rn"){const n=await askText(T("Room name","Название комнаты"),r.name,labelsIn(lvl(r.level),r.pts).map(l=>l.t));if(n){r.name=n;r.named=1;save();renderCard();renderMarks()}}
  if(v==="mg")setMode("merge",r.id);
  if(v==="sp"){setMode("split",r.id);zoomTo(r.pts)}
  if(v==="rs")setMode("reshape",r.id);
  if(v==="tr"){setMode("trace",r.id);zoomTo(r.pts)}
  if(v==="del")deleteRoom(r)}});
function deleteRoom(r){const i=S.rooms.indexOf(r);const ds=roomDefects(r.id);ds.forEach(d=>d.room=null);S.rooms.splice(i,1);
 // finding the rooms again does not bring it back
 const L=lvl(r.level),c=centroid(r.pts),g={t:r.name,x:Math.round(c[0]),y:Math.round(c[1])};if(L)(L.gone||(L.gone=[])).push(g);cur.room=null;save();renderCard();renderMarks();chrome();
 toast(T(`${r.name} removed`,`«${r.name}» удалена`),{undo:()=>{S.rooms.splice(i,0,r);ds.forEach(d=>d.room=r.id);if(L&&L.gone)L.gone=L.gone.filter(x=>x!==g);save();cur.room=r.id;renderCard();renderMarks()}})}
function startReview(){const L=lvl(cur.level);const f=levelRooms(L.id).filter(r=>r.check);if(!f.length){toast(T("No rooms to check","Нечего проверять"));return}cur.room=f[0].id;renderCard();renderMarks();zoomTo(f[0].pts);toast(T("Fix or confirm the highlighted room, then the next one from Rooms","Поправьте или подтвердите подсвеченную комнату, следующая будет в списке «Комнаты»"),3800)}
function openRooms(){const L=lvl(cur.level);const rs=levelRooms(L.id).slice().sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
 const row=r=>{const st=rstate(r);const od=roomDefects(r.id).filter(openD).length;return`<button class="cell" data-r="${r.id}">${dot(r.check?"#ff9500":RDOT[st])}<span class="grow"><span class="t">${esc(r.name)}</span>${r.check?`<span class="s">${esc(WHY()[r.check]||"")}</span>`:""}</span><span class="v">${od?`<span style="color:var(--red)">${od}</span>`:""}</span>${chev}</button>`};
 const list=q=>{const f=rs.filter(r=>!q||r.name.toLowerCase().includes(q));const fl=f.filter(r=>r.check);return(fl.length?`<div class="ghead">${T("Check these","Проверьте эти")}</div><div class="group">${fl.map(row).join("")}</div><div class="ghead">${T("All rooms","Все комнаты")}</div>`:"")+`<div class="group">${f.map(row).join("")||`<div class="cellw" style="color:var(--sec)">${T("No rooms yet","Комнат пока нет")}</div>`}</div>`};
 openSheet(`<div class="pnav"><button class="l" data-x>${T("Close","Закрыть")}</button><b>${T("Rooms","Комнаты")}</b><span></span></div><div class="pbody"><div class="search">${IC.search}<input id="rq" placeholder="${T("Search","Поиск")}"></div>
 <div id="rlist">${list("")}</div>
 <div class="group"><button class="cell act" data-add>${IC.plus.replace('stroke-width="2.6"','stroke-width="2.2" width="22" height="22"')}<span class="grow">${T("Add a room by tapping the plan","Добавить комнату касанием плана")}</span></button>${L.mask?`<button class="cell act" data-find><span class="grow">${T("Find more rooms by their names","Найти ещё комнаты по названиям")}</span></button>`:""}</div>
 <div class="ghead">${T("Colours","Цвета")}</div><div class="group">${RST().map((n,i)=>`<div class="cell">${dot(RDOT[i])}<span class="grow">${n}</span></div>`).join("")}<div class="cell">${dot("#ff9500")}<span class="grow">${T("Borders need a look","Границы нужно проверить")}</span></div></div></div>`);
 $("rq").oninput=e=>{$("rlist").innerHTML=list(e.target.value.trim().toLowerCase())};
 $("panel").onclick=async e=>{if(e.target.closest("[data-x]")){closeSheet();return}const b=e.target.closest("[data-r]");if(b){closeSheet();cur.room=b.dataset.r;cur.cand=null;renderCard();renderMarks();zoomTo(room(b.dataset.r).pts);return}
  if(e.target.closest("[data-add]")){closeSheet();selectRoom(null,false);setMode("addroom");return}if(e.target.closest("[data-find]")){closeSheet();await findMissing(L);renderCard()}}}

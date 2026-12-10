// ---------- working together: one project shared through Claude ----------
// The project lives on each device as before. When the owner turns sharing on, it is copied to the artifact's storage in Claude:
// the project, each level, room and defect is one document, photos and plans are uploaded files ("a:" ids).
// Everyone invited opens the same artifact and sees the same project. What each person may change is set by the role
// the owner gives them: site supervision, a contractor (only its own defects) or an observer.
const APPV="v9.1";
const SH={avail:false,on:false,ready:false,cdb:null,user:null,assets:null,me:null,owner:false,role:"owner",who:null,acl:{members:{}},
 base:new Map(),hidden:new Set(),unsub:[],renamed:new Map(),busy:false,again:false,warned:0,writeOk:true,sid:null,people:[],names:{},err:null,ord:{}};
const PKEYS=["name","target","by","who","rlang","dlpMonths","handed","tradeWho"];
const SHROLES=()=>({super:T("Site supervision","Технадзор"),contractor:T("Contractor","Подрядчик"),observer:T("Observer","Наблюдатель")});
// a stable text of a value: keys sorted, so the same data always reads the same
function canon(v){if(v===null||typeof v!=="object")return JSON.stringify(v===undefined?null:v);if(Array.isArray(v))return"["+v.map(canon).join(",")+"]";
 return"{"+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+canon(v[k])).join(",")+"}"}
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
async function capUse(n){try{return window.claude&&typeof window.claude.use==="function"?await window.claude.use(n):null}catch(e){return null}}
const shPath=k=>{const[t,id]=k.split(":");return{p:"hp/main",acl:"hacl/main",lv:"hl/"+id,rm:"hr/"+id,df:"hd/"+id}[t]};
function role(){return SH.on?SH.role:"owner"}
// edit: plans, rooms, companies, project settings. add: new defects, inspections, acts. fix: mark own defects fixed
function can(a){const r=role();if(r==="owner")return true;if(r==="super")return a!=="edit";if(r==="contractor")return a==="fix"||a==="view";return a==="view"}
function projOf(){const o={};for(const k of PKEYS)o[k]=S[k]===undefined?null:S[k];o.sid=S.shareId||null;return o}
function levelOf(L){const o={...L};delete o.src;o.ord=S.levels.indexOf(L);return o}
function localOf(k){const[t,id]=k.split(":");if(t==="p")return projOf();if(t==="acl")return SH.acl;
 if(t==="lv"){const L=S.levels.find(x=>x.id===id);return L?levelOf(L):undefined}if(t==="rm")return S.rooms.find(x=>x.id===id);if(t==="df")return S.defects.find(x=>x.id===id)}
function entities(){const m=new Map();m.set("p",projOf());if(role()==="owner")m.set("acl",SH.acl);
 S.levels.forEach(L=>m.set("lv:"+L.id,levelOf(L)));S.rooms.forEach(r=>m.set("rm:"+r.id,r));S.defects.forEach(d=>m.set("df:"+d.id,d));return m}
const visibleD=d=>role()!=="contractor"||d.who===SH.who;
// put a document's data into the local project (null removes it). Objects keep their identity, so an open sheet keeps working
function applyLocal(k,o){const[t,id]=k.split(":");
 if(t==="p"){if(o){for(const x of PKEYS)if(o[x]!==undefined&&o[x]!==null)S[x]=clone(o[x]);else if(x==="handed")S.handed=null}return}
 if(t==="acl"){SH.acl=o?clone(o):{members:{}};if(!SH.acl.members)SH.acl.members={};return}
 const arr=t==="lv"?S.levels:t==="rm"?S.rooms:S.defects;const i=arr.findIndex(x=>x.id===id);
 if(t==="df"){if(o&&!visibleD(o)){SH.hidden.add(k);if(i>=0)arr.splice(i,1);return}SH.hidden.delete(k)}
 if(!o){if(i>=0){arr.splice(i,1);if(t==="lv"){gridCache.delete(id);if(cur.level===id)cur.level=null}}return}
 const n=clone(o);if(t==="lv"){if(n.ord!=null)SH.ord[id]=n.ord;delete n.ord;if(i>=0&&arr[i].src)n.src=arr[i].src;
  if(i>=0){const was=arr[i];const mk=was.mask&&was.mask.id;for(const x of Object.keys(was))delete was[x];Object.assign(was,n);if(!n.mask||n.mask.id!==mk)gridCache.delete(id)}else arr.push(n);
  const pos=new Map(arr.map((L,j)=>[L.id,SH.ord[L.id]??1000+j]));arr.sort((a,b)=>pos.get(a.id)-pos.get(b.id));return}
 if(i>=0){const was=arr[i];for(const x of Object.keys(was))delete was[x];Object.assign(was,n)}else arr.push(n)}
// who may change what, checked against the last shared state of each document
function onlyFields(a,b,ok){const ks=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);for(const x of ks)if(!ok.includes(x)&&canon(a[x])!==canon(b[x]))return false;return true}
function allowed(k,a,b){const r=role();if(r==="owner")return true;const t=k.split(":")[0];
 if(r==="super"){if(t==="df")return true;if(t==="rm")return!!(a&&b)&&onlyFields(a,b,["checked","accepted","checks","handover"]);return false}
 if(r==="contractor"&&t==="df"&&a&&b&&a.who===SH.who&&b.who===SH.who&&onlyFields(a,b,["status","after","log","closed"])&&(b.status===a.status||a.status===0&&b.status===1))return true;
 return false}
// ---------- files: photos, plans and signatures go up once and are then known by their "a:" id ----------
function refList(k,o){const t=k.split(":")[0];const out=[];const add=x=>{if(x&&typeof x==="string")out.push(x)};
 if(t==="lv"){add(o.plan&&o.plan.img);add(o.mask&&o.mask.id)}
 if(t==="rm"&&o.handover){add(o.handover.sigA);add(o.handover.sigB)}
 if(t==="df"){(o.photos||[]).forEach(add);(o.after||[]).forEach(add);for(const[id,m]of Object.entries(o.marks||{})){add(id);add(m&&m.orig)}}return out}
function renameRefs(k,o,map){const t=k.split(":")[0];const f=x=>map.get(x)||x;
 if(t==="lv"){if(o.plan)o.plan.img=f(o.plan.img);if(o.mask)o.mask.id=f(o.mask.id)}
 if(t==="rm"&&o.handover){o.handover.sigA=f(o.handover.sigA);o.handover.sigB=f(o.handover.sigB)}
 if(t==="df"){o.photos=(o.photos||[]).map(f);o.after=(o.after||[]).map(f);if(o.marks){const m={};for(const[id,v]of Object.entries(o.marks))m[f(id)]=v&&v.orig?{...v,orig:f(v.orig)}:v;o.marks=m}}}
const OKTYPE=["image/png","image/jpeg","image/webp","image/gif"];
async function upBlob(id){if(id.startsWith("a:"))return id;if(SH.renamed.has(id))return SH.renamed.get(id);if(!SH.assets)return null;let b=await getBlob(id);if(!b)return null;
 if(!OKTYPE.includes(b.type)||b.size>18e6){try{b=await shrink(new File([b],"x",{type:b.type||"image/jpeg"}),b.size>18e6?8192:2400,.88)}catch(e){return null}if(!OKTYPE.includes(b.type)||b.size>20e6)return null}
 for(let k=0;k<2;k++){try{const r=await SH.assets.upload(b,{type:b.type});const nid="a:"+r.id;await putBlob(nid,b);SH.renamed.set(id,nid);return nid}
  catch(e){const c=e&&e.code;if(c==="store_unavailable"&&!k){await new Promise(r=>setTimeout(r,1500));continue}if(c==="quota_or_state"){SH.err="quota"}return null}}return null}
async function upRefs(k){const o=localOf(k);if(!o)return;const ids=refList(k,o).filter(x=>!x.startsWith("a:"));if(!ids.length)return;const map=new Map();
 for(const id of ids){const n=await upBlob(id);if(n)map.set(id,n)}if(!map.size)return;
 const[t,eid]=k.split(":");const real=t==="lv"?S.levels.find(x=>x.id===eid):o;renameRefs(k,real,map);
 // an open defect sheet keeps its own lists of photos
 if(cur.edit&&t==="df"&&cur.edit.id===eid){cur.photos=(cur.photos||[]).map(x=>map.get(x)||x);cur.after=(cur.after||[]).map(x=>map.get(x)||x);if(cur.marks){const m={};for(const[id,v]of Object.entries(cur.marks))m[map.get(id)||id]=v&&v.orig?{...v,orig:map.get(v.orig)||v.orig}:v;cur.marks=m}}}
// ---------- sending changes ----------
// a busy or briefly unreachable store gets a few more tries, a refusal does not
async function shWrite(path,data){for(let k=0;;k++){try{return data===null?await SH.cdb.doc(path).delete():await SH.cdb.doc(path).set(data)}catch(e){const c=e&&e.code;if(k<4&&(c==="resource_exhausted"||c==="unavailable")){await new Promise(r=>setTimeout(r,1200*(k+1)));continue}throw e}}}
let shFlushT=null,shBaseT=null,shRenderT=null;
function shareDirty(){if(!SH.on||!SH.ready)return;clearTimeout(shFlushT);shFlushT=setTimeout(shFlush,700)}
function shKeepBase(){clearTimeout(shBaseT);shBaseT=setTimeout(()=>{if(!SH.on)return;const v={sid:SH.sid,base:[...SH.base.entries()]};idb("kv","readwrite",s=>s.put(v,"sync")).catch(()=>{})},600)}
async function shFlush(){if(!SH.on||!SH.ready)return;if(SH.busy){SH.again=true;return}SH.busy=true;let n=0;try{do{SH.again=false;n+=await shFlushOnce()}while(SH.again)}finally{SH.busy=false}
 if(n){saveLocal();shRender()}}
async function shFlushOnce(){const ents=entities();let denied=0,changed=0,failed=false;
 for(const[k,o0]of ents){const b=SH.base.get(k);if(canon(o0)===b)continue;
  const prev=b?JSON.parse(b):null;if(!allowed(k,prev,o0)){applyLocal(k,prev);changed++;if(k!=="p")denied++;continue}
  if(!SH.writeOk){applyLocal(k,prev);changed++;denied++;continue}
  if(k!=="p"&&k!=="acl")await upRefs(k);const o=localOf(k);if(!o)continue;const c=canon(o);if(c===b)continue;
  if(c.length>250000){SH.err="size";continue}
  try{await shWrite(shPath(k),JSON.parse(c));SH.base.set(k,c);shKeepBase()}catch(e){failed=true;if(e&&e.code==="invalid_argument"){SH.writeOk=false;shNoWrite();applyLocal(k,prev);changed++}else if(e&&e.code==="quota_exceeded")SH.err="quota"}}
 for(const k of[...SH.base.keys()]){if(ents.has(k)||SH.hidden.has(k)||k==="acl"&&role()!=="owner")continue;
  const prev=JSON.parse(SH.base.get(k));if(!allowed(k,prev,null)){applyLocal(k,prev);changed++;denied++;continue}
  if(!SH.writeOk){applyLocal(k,prev);changed++;denied++;continue}
  try{await shWrite(shPath(k),null);SH.base.delete(k);shKeepBase()}catch(e){failed=true;if(e&&e.code==="invalid_argument"){SH.writeOk=false;shNoWrite();applyLocal(k,prev);changed++}}}
 if(denied&&Date.now()-SH.warned>4000){SH.warned=Date.now();toast(T("Your role does not allow this change","Ваша роль не позволяет это изменение"),3000)}
 if(failed&&SH.writeOk){clearTimeout(shFlushT);shFlushT=setTimeout(shFlush,15000)}
 return changed}
function shNoWrite(){toast(T("You can only view this project. Ask the owner to invite you with editing rights.","Вы можете только смотреть проект. Попросите владельца пригласить вас с правом редактирования."),6000)}
// the local copy is kept on the device too, without sending anything again
function saveLocal(){const copy=JSON.parse(JSON.stringify(S));if(db)idb("kv","readwrite",s=>s.put(copy,"state")).catch(()=>{});else mem.state=copy}
function shRender(){clearTimeout(shRenderT);shRenderT=setTimeout(()=>{S.seq=Math.max(S.seq||0,...S.defects.map(d=>d.n||0));if(!lvl(cur.level))cur.level=S.levels[0]?.id||null;
 if(cur.room&&!room(cur.room))cur.room=null;const first=!S.levels.length&&!S.defects.length;if(first||$("welcome").classList.contains("on"))route();else refresh()},250)}
// ---------- receiving changes ----------
function onRemote(k,data){const c=data?canon(data):undefined;const b=SH.base.get(k);if(c===b)return false;
 if(c===undefined)SH.base.delete(k);else SH.base.set(k,c);shKeepBase();applyLocal(k,data||null);if(k==="acl")shSetRole();return true}
function shSetRole(){let r="pending",w=null;if(SH.owner)r="owner";else{const m=SH.acl.members&&SH.me?SH.acl.members[SH.me]:null;if(m&&SHROLES()[m.role]){r=m.role;w=m.who||null}}
 const ch=r!==SH.role||w!==SH.who;SH.role=r;SH.who=w;shRoleCss();
 // a contractor sees only its own defects: rebuild the list from the shared state
 if(ch){for(const k of SH.base.keys())if(k.startsWith("df:"))applyLocal(k,JSON.parse(SH.base.get(k)));if(SH.ready)shRender()}}
function shRoleCss(){let st=$("roleCss");if(!st){st=document.createElement("style");st.id="roleCss";document.head.appendChild(st)}const r=role();let css="";
 const hide=s=>css+=s.join(",")+"{display:none!important}";
 if(SH.on)hide(["#bClear","#bDemo","#bFile","#wDemo","#wRest","label.upl:has(#bFile)",".banner:has(#bkNow)"]);
 if(!can("edit"))hide(['[data-c="addcand"]','[data-c="refind"]','#card .warnbox .mini','#fWho .more','#whoAdd','#replyIn','label:has(#replyIn)','[data-import]','label.upl:has([data-import])','.infobox:has([data-c="refind"])']);
 if(!can("add"))hide(['[data-c="quick"]','[data-c="add"]','[data-c="new"]','[data-c="canddef"]','[data-c="noloc"]','[data-c="insp"]','[data-c="hand"]','[data-c="recheck"]','[data-c="more"]','#dAdd','#fab','.fab']);
 if(!can("fix"))hide(['.drow .circ input[data-s]']);
 st.textContent=css;document.body.dataset.role=r}
// actions a role may not take never start, whatever button leads to them
document.addEventListener("click",e=>{if(!SH.on)return;const b=e.target.closest("[data-c],#dAdd,#whoAdd,[data-who],[data-lv]");if(!b)return;const k=b.dataset.c||b.id||(b.dataset.who!=null?"who":"lv");
 const edit=["addcand","refind","rok","rmerge","rsplit","rnot","whoAdd","who","lv"],add=["add","new","quick","canddef","noloc","insp","hand","recheck","rcok","rcno","more","dAdd"];
 if(edit.includes(k)&&!can("edit")||add.includes(k)&&!can("add")){e.preventDefault();e.stopImmediatePropagation();toast(T("Your role does not allow this","Ваша роль этого не позволяет"),2200)}},true);
document.addEventListener("change",e=>{if(!SH.on)return;const t=e.target;if(t.matches&&t.matches(".drow .circ input[data-s]")&&!can("fix")){e.preventDefault();e.stopImmediatePropagation();t.checked=!t.checked}},true);
// ---------- start: is there a shared project in this artifact? ----------
async function shareStart(){const cdb=await capUse("db");if(!cdb)return;SH.cdb=cdb;SH.user=await capUse("user");SH.assets=await capUse("assets");
 try{SH.me=SH.user?await SH.user.id():null}catch(e){}try{SH.owner=SH.user?!!(await SH.user.isOwner()):false}catch(e){}
 let p=null;try{const s=await cdb.doc("hp/main").get();p=s.exists?s.data():null}catch(e){return}
 SH.avail=true;if(!p){if(S.shareId){S.shareId=null;save()}if(cur.view==="project")renderProject();return}
 await shJoin(p)}
async function shJoin(p){SH.on=true;SH.sid=p.sid;SH.role=SH.owner?"owner":"pending";shRoleCss();
 if(S.shareId!==p.sid){
  // this device holds another project: it is kept aside, not mixed in
  if(S.levels.length||S.defects.length){try{await idb("kv","readwrite",s=>s.put(JSON.parse(JSON.stringify(S)),"stash"))}catch(e){}}
  const keep={sun:S.sun,autoCam:S.autoCam,tint:S.tint,lang:S.lang,aiText:S.aiText};S=Object.assign(blank(p.name),keep,{who:[],shareId:p.sid});SH.base=new Map();cur.level=null;cur.room=null}
 else{try{const v=await idb("kv","readonly",s=>s.get("sync"));if(v&&v.sid===p.sid)SH.base=new Map(v.base)}catch(e){}}
 // the roles known from the last visit, until the fresh ones arrive
 if(SH.base.has("acl"))applyLocal("acl",JSON.parse(SH.base.get("acl")));
 const empty=!S.levels.length&&!S.defects.length;if(empty)busy(true,T("Opening the shared project","Открываю общий проект"),"",.2);
 const seen={};const need=["p","acl","lv","rm","df"];let doneT=null;
 const done=()=>{if(SH.ready)return;clearTimeout(doneT);SH.ready=true;shSetRole();busy(false);saveLocal();shRender();shFlush();if(cur.view==="project")renderProject()};
 const got=t=>{seen[t]=1;if(need.every(x=>seen[x]))done()};doneT=setTimeout(done,12000);
 const docSub=(path,k)=>SH.unsub.push(SH.cdb.doc(path).onSnapshot(s=>{const ch=onRemote(k,s.exists?s.data():null);if(!s.metadata.fromCache)got(k);if(ch&&SH.ready)shRender()},e=>{got(k)}));
 const colSub=(col,t)=>SH.unsub.push(SH.cdb.collection(col).onSnapshot(snap=>{let ch=false;
  for(const c of snap.docChanges()){const k=t+":"+c.doc.id;ch=onRemote(k,c.type==="removed"?null:c.doc.data())||ch}
  if(!snap.metadata.fromCache&&!seen[t]){const ids=new Set(snap.docs.map(d=>d.id));for(const k of[...SH.base.keys()])if(k.startsWith(t+":")&&!ids.has(k.slice(t.length+1)))ch=onRemote(k,null)||ch;got(t)}
  if(ch&&SH.ready)shRender()},e=>{got(t)}));
 docSub("hp/main","p");docSub("hacl/main","acl");colSub("hl","lv");colSub("hr","rm");colSub("hd","df")}
// ---------- the owner turns sharing on and off ----------
async function shareOn(){if(!SH.avail||SH.on||!SH.owner)return;
 const ok=await ask(T("Share this project?","Сделать проект общим?"),T("Share","Сделать общим"),T("Cancel","Отмена"),T("Plans, photos and defects are copied to this app's storage in Claude. Everyone you share the app with can open them. Check your NDA first.","Планы, фото и замечания будут скопированы в хранилище этого приложения в Claude. Их смогут открыть все, с кем вы поделитесь приложением. Сначала проверьте условия NDA."));if(!ok)return;
 if(!SH.assets){await ask(T("Files cannot be uploaded here","Файлы здесь не загружаются"),T("OK","Понятно"),false,T("Open the app in Claude as its owner and try again.","Откройте приложение в Claude как его владелец и попробуйте снова."));return}
 S.shareId=uid("sh");SH.sid=S.shareId;SH.on=true;SH.role="owner";SH.acl={members:{}};SH.base=new Map();SH.writeOk=true;SH.err=null;shRoleCss();
 const ents=[...entities().keys()].filter(k=>k!=="p");const all=ents.length+1;let i=0;busy(true,T("Sharing the project","Делаю проект общим"),T("Uploading plans and photos","Загружаю планы и фото"),0);
 try{for(const k of ents){await upRefs(k);const o=localOf(k);const c=canon(o);await shWrite(shPath(k),JSON.parse(c));SH.base.set(k,c);busy(true,null,`${++i} / ${all}`,i/all)}
  const c=canon(projOf());await shWrite("hp/main",JSON.parse(c));SH.base.set("p",c)}
 catch(e){busy(false);await ask(T("Could not share the project","Не удалось сделать проект общим"),T("OK","Понятно"),false,SH.err==="quota"?T("The storage of this app is full.","Хранилище приложения заполнено."):String(e&&(e.code||e.message)||""));SH.on=false;S.shareId=null;shRoleCss();save();renderProject();return}
 busy(false);try{await idb("kv","readwrite",s=>s.put({sid:SH.sid,base:[...SH.base.entries()]},"sync"))}catch(e){}saveLocal();await shJoin({sid:S.shareId,name:S.name});renderProject();toast(T("The project is shared. Now invite people and give them roles.","Проект общий. Теперь пригласите людей и назначьте им роли."),5000)}
async function shareOff(){if(!SH.on||role()!=="owner")return;
 const ok=await ask(T("Stop sharing and delete the shared copy?","Отключить общий доступ и удалить общую копию?"),T("Delete","Удалить"),null,T("Plans, photos and defects stay on this device. Nobody else can open the project any more.","Планы, фото и замечания останутся на этом устройстве. Больше никто не сможет открыть проект."));if(!ok)return;
 busy(true,T("Downloading all photos","Скачиваю все фото"),"",0);
 // every file is kept on this device before the shared copy goes
 const ids=allBlobIds().filter(x=>x.startsWith("a:"));let i=0;for(const id of ids){await getBlob(id);busy(true,null,`${++i} / ${ids.length}`,i/ids.length*.6)}
 SH.unsub.forEach(u=>{try{u()}catch(e){}});SH.unsub=[];const keys=[...SH.base.keys()];i=0;
 for(const k of keys){try{await SH.cdb.doc(shPath(k)).delete()}catch(e){}busy(true,T("Deleting the shared copy","Удаляю общую копию"),"",.6+.3*(++i/keys.length))}
 try{const l=await SH.assets.list();for(const a of l.assets)try{await SH.assets.delete(a.id)}catch(e){}}catch(e){}
 SH.on=false;SH.ready=false;SH.base=new Map();SH.hidden=new Set();SH.role="owner";S.shareId=null;try{await idb("kv","readwrite",s=>s.delete("sync"))}catch(e){}shRoleCss();busy(false);save();refresh();toast(T("Sharing is off. The project is only on this device.","Общий доступ отключён. Проект только на этом устройстве."),4000)}
// ---------- people and roles ----------
async function shPeople(){if(!SH.user)return[];let ids=[];try{const r=await SH.user.search("");ids=(r||[]).map(x=>x.id||x).filter(Boolean)}catch(e){}
 for(const id of Object.keys(SH.acl.members||{}))if(!ids.includes(id))ids.push(id);ids=ids.filter(x=>x!==SH.me);
 try{const ps=await SH.user.profiles(ids);for(const id of ids)SH.names[id]=(ps&&ps[id]&&ps[id].name)||""}catch(e){}return ids}
async function setMember(id,v){const m={...(SH.acl.members||{})};if(!v)delete m[id];else{const[r,...w]=v.split(":");m[id]=r==="contractor"?{role:r,who:w.join(":")}:{role:r}}SH.acl={...SH.acl,members:m};save();shareDirty();renderProject()}
function roleLabel(m){if(!m)return T("No role yet","Роль не назначена");return SHROLES()[m.role]+(m.role==="contractor"&&m.who?" · "+m.who:"")}
// the block on the project page
async function shareBlock(){if(!SH.avail&&!SH.on)return"";const r=role();
 if(!SH.on){if(!SH.owner)return"";return`<div class="ghead">${T("Working together","Совместная работа")}</div><div class="group"><button class="cell act" id="shOn"><span class="grow">${T("Share the project","Сделать проект общим")}</span></button></div>
  <p class="gfoot">${T("Invite site supervision, contractors and observers. Each sees and changes only what the role allows. Plans and photos are then kept in Claude, not only on this phone.","Пригласите технадзор, подрядчиков и наблюдателей. Каждый видит и меняет только то, что разрешает его роль. Планы и фото тогда хранятся в Claude, а не только на этом телефоне.")}</p>`}
 if(r!=="owner"){const m=SH.acl.members&&SH.acl.members[SH.me];
  return`<div class="ghead">${T("Working together","Совместная работа")}</div><div class="group"><div class="cell"><span class="grow"><span class="t">${esc(roleLabel(m))}</span></span></div></div><p class="gfoot">${r==="pending"?T("The owner has not given you a role yet. Until then you can only look.","Владелец ещё не назначил вам роль. Пока вы можете только смотреть."):r==="contractor"?T("You see your company's defects. Mark them fixed with a photo.","Вы видите замечания своей компании. Отмечайте исправленные, с фото."):r==="super"?T("You add defects, check fixes and sign room acts.","Вы добавляете замечания, проверяете исправления и подписываете акты."):T("You can look at the plans, defects and reports.","Вы можете смотреть планы, замечания и отчёты.")}</p>
  ${SH.writeOk?"":`<p class="gfoot">${T("Your changes cannot be saved: ask the owner to share the app with you with editing rights.","Ваши изменения не сохраняются: попросите владельца поделиться приложением с правом редактирования.")}</p>`}`}
 const ids=await shPeople();const opts=m=>{const v=m?(m.role==="contractor"?"contractor:"+(m.who||""):m.role):"";const o=[["",T("No role","Без роли")],["super",SHROLES().super],...S.who.map(w=>["contractor:"+w,SHROLES().contractor+" · "+w]),["observer",SHROLES().observer]];
  return o.map(([k,l])=>`<option value="${esc(k)}"${k===v?" selected":""}>${esc(l)}</option>`).join("")};
 return`<div class="ghead">${T("Working together","Совместная работа")}</div>
 <div class="group">${ids.length?ids.map(id=>{const m=SH.acl.members[id];return`<label class="cell"><span class="grow"><span class="t">${esc(SH.names[id]||T("Someone","Участник"))}</span>${m?"":`<span class="s">${T("No role yet","Роль не назначена")}</span>`}</span><select data-mem="${esc(id)}" aria-label="${T("Role","Роль")}" style="max-width:58%">${opts(m)}</select></label>`}).join(""):`<div class="cell"><span class="grow"><span class="s">${T("Nobody yet. Share the app in Claude, then people appear here.","Пока никого. Поделитесь приложением в Claude, и люди появятся здесь.")}</span></span></div>`}
 <button class="cell danger" id="shOff"><span class="grow">${T("Stop sharing","Отключить общий доступ")}</span></button></div>
 <p class="gfoot">${T("Invite people with Share in Claude: supervision and contractors with editing rights, observers with view only. Then pick a role here. A contractor sees only its own company's defects in the app. Everyone invited can technically read the whole project, so invite only people covered by your NDA.","Приглашайте людей кнопкой «Поделиться» в Claude: технадзор и подрядчиков с правом редактирования, наблюдателей только для просмотра. Потом выберите роль здесь. Подрядчик видит в приложении только замечания своей компании. Технически любой приглашённый может прочитать весь проект, поэтому приглашайте только тех, на кого распространяется ваш NDA.")}${SH.err==="quota"?" "+T("The storage of this app is full: some photos were not uploaded.","Хранилище приложения заполнено: часть фото не загрузилась."):""}</p>`}
function bindShare(){if($("shOn"))$("shOn").onclick=shareOn;if($("shOff"))$("shOff").onclick=shareOff;$("project").querySelectorAll("select[data-mem]").forEach(s=>s.onchange=()=>setMember(s.dataset.mem,s.value))}
// ---------- a defect for people who only look or only fix ----------
async function openDefectRO(d){cur.edit=null;cur.sheetKind="ro";const th=async ids=>(await Promise.all((ids||[]).map(async id=>{const u=await thumbURL(id);return u?`<img src="${u}" alt="" data-view="${esc(id)}" style="width:96px;height:96px;object-fit:cover;border-radius:12px;margin:0 8px 8px 0">`:""}))).join("");
 const fix=can("fix")&&d.who===SH.who;const ph=await th(d.photos),af=await th(d.after);
 openSheet(`<div class="pnav"><button class="l" id="roClose">${T("Close","Закрыть")}</button><b>${esc(ref(d))}</b><span class="r"></span></div><div class="pbody">
  <div class="dhead"><span class="circ s${d.status}">${d.status===2?IC.check:d.status===3?"–":""}</span><div><b>${esc(DST()[d.status])}</b><span>${esc(where(d))}</span></div></div>
  ${ph?`<div style="margin-bottom:14px">${ph}</div>`:""}
  <div class="group"><div class="cellw"><b style="font-size:1.05rem">${esc(titleFor(d))}</b>${d.note?`<p class="tip" style="margin:6px 0 0">${esc(d.note)}</p>`:""}</div>
   <div class="cell"><span class="grow">${T("Company","Компания")}</span><span class="v">${esc(d.who)}</span></div>
   <div class="cell"><span class="grow">${T("Fix by","Исправить до")}</span><span class="v${late(d)?" late":""}">${esc(fmtY(d.due))}${d.pri==="A"?` · ${esc(priName("A"))}`:""}</span></div></div>
  <div class="ghead">${T("After the fix","После исправления")}</div><div style="margin-bottom:18px">${af||`<p class="tip" style="margin:0">${T("No photos yet","Фото пока нет")}</p>`}</div>
  ${fix&&d.status<2?`<div class="group">${d.status===0?`<button class="cell act" id="roFixed">${IC.check}<span class="grow">${T("Mark fixed","Отметить исправленным")}</span></button>`:`<div class="cell"><span class="grow"><span class="s">${T("Waiting for the check","Ждёт проверки")}</span></span></div>`}
   ${SH.assets?`<label class="cell act upl">${IC.cam}<span class="grow">${T("Add a photo of the fix","Добавить фото исправления")}</span><input type="file" accept="image/*" capture="environment" id="roPh"></label>`:""}</div>`:""}
  ${(d.log||[]).length?`<div class="ghead">${T("History","История")}</div><div class="group">${d.log.slice().reverse().map(e=>`<div class="cell"><span class="grow"><span class="t" style="font-size:.94rem">${esc(LOGTXT(e.a))}</span>${e.note?`<span class="s">${esc(e.note)}</span>`:""}</span><span class="v" style="font-size:.82rem">${esc(fmtT(e.t))}</span></div>`).join("")}</div>`:""}
  ${d.level&&!d.noloc?`<div class="group"><button class="cell act" id="roShow"><span class="grow">${T("Show on the plan","Показать на плане")}</span></button></div>`:""}</div>`);
 $("roClose").onclick=()=>{closeSheet();refresh()};
 $("panel").onclick=e=>{const v=e.target.closest("[data-view]");if(v)viewPhoto(v.dataset.view)};
 if($("roShow"))$("roShow").onclick=()=>{closeSheet();cur.level=d.level;cur.room=d.room;cur.cand=null;cur.vb=null;location.hash="#plan";route();setTimeout(()=>zoomToDefect(d),160)};
 if($("roPh"))$("roPh").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;busy(true,T("Adding photo","Добавляю фото"),"",.5);try{const id=uid("p");await putBlob(id,await shrink(f));(d.after=d.after||[]).push(id);save()}catch(x){toast(T("Could not read the photo","Не удалось прочитать фото"))}busy(false);openDefectRO(d)};
 if($("roFixed"))$("roFixed").onclick=async()=>{const note=await askText(T("What was done? Optional","Что сделано? Необязательно"),"",[T("Fixed","Исправлено"),T("Replaced","Заменено"),T("Cleaned","Очищено")],"text",{allowEmpty:true,ok:T("Mark fixed","Отметить")});if(note===null)return;setStatus(d,1,note||undefined);save();chrome();closeSheet();refresh();toast(T("Marked fixed. The owner will check it.","Отмечено исправленным. Заказчик проверит."),3000)}}
// the project page for people who are not the owner
async function renderProjectRO(){$("project").innerHTML=`<div class="wrap"><h1 class="lt">${T("Project","Проект")}</h1>
 <div class="group"><div class="cell"><span class="grow">${T("Name","Название")}</span><span class="v">${esc(S.name)}</span></div><div class="cell"><span class="grow">${T("Handover date","Дата сдачи")}</span><span class="v">${esc(fmtY(S.target))}</span></div>${S.by?`<div class="cell"><span class="grow">${T("Prepared by","Составитель")}</span><span class="v">${esc(S.by)}</span></div>`:""}</div>
 ${await shareBlock()}
 <div class="ghead">${T("Working in the field","Работа на объекте")}</div>
 <div class="group"><label class="cell"><span class="grow">${T("Sunlight mode: stronger contrast","Режим солнца: контрастнее")}</span><input type="checkbox" switch id="sSun"${S.sun?" checked":""}></label><label class="cell"><span class="grow">${T("Room colours on the plan","Цвета готовности на плане")}</span><input type="checkbox" switch id="sTint"${S.tint?" checked":""}></label></div>
 <div class="ghead">${T("Language","Язык")}</div>
 <div class="group"><div class="cell"><span class="grow">${T("App","Приложение")}</span><div class="seg sm" id="lang"><button data-v="ru" aria-pressed="${LANG==="ru"}">RU</button><button data-v="en" aria-pressed="${LANG==="en"}">EN</button></div></div></div>
 <p class="gfoot" style="text-align:center">Handova · ${APPV}</p></div>`;
 $("sSun").onchange=e=>{S.sun=e.target.checked;saveLocal();chrome()};$("sTint").onchange=e=>{S.tint=e.target.checked;saveLocal();chrome()};
 $("lang").onclick=e=>{const b=e.target.closest("[data-v]");if(!b)return;LANG=b.dataset.v;try{localStorage.setItem("ht-lang",LANG)}catch(x){}S.lang=LANG;saveLocal();route()};bindShare()}

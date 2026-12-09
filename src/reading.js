// ---------- reading plans ----------
function loadPdf(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);return new Promise((res,rej)=>{const s=document.createElement("script");s.src=PDFJS+"pdf.min.js";s.onload=()=>{try{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js";res(window.pdfjsLib)}catch(e){rej(e)}};s.onerror=()=>rej(new Error("load"));document.head.appendChild(s)})}
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error("timeout")),ms))]);
const MAXPX=10e6;
const STOPW=/^(key|plan|plans|level|notes?|general|title|project|client|date|check|issue|reason|for|scale|drawing|drawn|sheet|size|rev|revision|intercom|relocated|future|artwork|sqm|sq|m2|ant|a\.n\.t|up|dn|fb|jl|and|of|the|to|area|areas|floor|plate|livable|excluding|core|balconies|architects?|engineers?|record|design|detail|submission|consultant|concept|structural|cost|originator|location|status|north|ffl|sfl|ffe|ff&e|mep|see|refer|typ|typical|existing|new|proposed|approved|approval|construction|tender|for|by|with|all|not|do|dimensions?|govern|drawings?|contractor|shop|coordinated|tower|building)$/i;
function textItems(tc,v1){return tc.items.map(t=>{const str=(t.str||"").replace(/\s+/g," ").trim();if(!str)return null;const m=t.transform,h=Math.hypot(m[2],m[3])||1,dl=Math.hypot(m[0],m[1])||1;const dx=m[0]/dl,dy=m[1]/dl,ux=m[2]/h,uy=m[3]/h,w=t.width||str.length*h*.5;
 const c=v1.convertToViewportPoint(m[4]+dx*w/2+ux*h*.35,m[5]+dy*w/2+uy*h*.35),a=v1.convertToViewportPoint(m[4],m[5]),b=v1.convertToViewportPoint(m[4]+dx*w,m[5]+dy*w);return{s:str,x:c[0],y:c[1],w:Math.hypot(b[0]-a[0],b[1]-a[1]),h}}).filter(Boolean)}
// short room names that look like drawing tags but are rooms
const SHORTROOM=/^(wc|w\.c\.?|gym|spa|bar|с\/у|су)( ?\d{1,2})?$/i;
function roomLabels(it,v1){const words=it.filter(o=>/^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё'’&.\/\- ]*?( ?[-#№]? ?\d{1,3}[A-Za-z]?)?$/.test(o.s.replace(AREA_RE,"").trim()||"x1")&&(SHORTROOM.test(o.s.trim())||/[A-Za-zА-Яа-яЁё]{3,}/.test(o.s)&&o.s.length<=30&&!o.s.split(" ").every(w=>STOPW.test(w.replace(/[.'’]/g,"")))&&!/^[A-Z]{1,3}(\.[A-Z])*\.?$/.test(o.s))).map(o=>({...o}));
 words.sort((a,b)=>a.y-b.y||a.x-b.x);const row=[];
 for(const o of words){const m=row.find(q=>Math.abs(q.y-o.y)<q.h*.5&&Math.abs(q.h-o.h)<q.h*.35&&o.x-o.w/2-(q.x+q.w/2)<q.h*1.2&&o.x>q.x);if(m){const l=m.x-m.w/2,rr=o.x+o.w/2;m.s+=" "+o.s;m.w=rr-l;m.x=(l+rr)/2}else row.push({...o})}
 row.sort((a,b)=>a.y-b.y);const out=[];
 for(const o of row){const m=out.find(q=>Math.abs(q.x-o.x)<Math.max(q.w,o.w)*.6&&o.y-q.ly>0&&o.y-q.ly<q.h*2.4&&Math.abs(q.h-o.h)<q.h*.35&&q.n<3);
  if(m){m.s+=" "+o.s;m.ly=o.y;m.n++;m.y=(m.y0+o.y)/2;m.w=Math.max(m.w,o.w)}else out.push({...o,y0:o.y,ly:o.y,n:1})}
 return out.filter(o=>(o.s.length>=3||SHORTROOM.test(o.s.trim()))&&o.s.length<=48).map(o=>{let t=o.s.replace(/ ?& ?/g," & ").replace(/\s+/g," ").trim(),a=null;const m=t.match(AREA_RE);if(m){a=parseFloat(m[1].replace(",","."));t=t.replace(m[0],"").replace(/\s+/g," ").trim()}return{t,a,x:o.x/v1.width,y:o.y/v1.height,h:o.h/v1.height}}).filter(o=>o.t.length>=3||SHORTROOM.test(o.t))}
const AREA_RE=/(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:sq\.?\s?m|sqm|m²|m2|м²|м2|кв\.?\s?м)\.?/i;
const ROOMRU=/спальн|гостин|кухн|столов|сануз|ванн|душ|туалет|с\/у|кабинет|гардероб|коридор|холл|прихож|кладов|балкон|терраса|лоджи|детск|котельн|прачечн|бассейн|сауна|спортзал|лестниц|тамбур|комнат|постирочн/i;
const isRoomLabel=t=>(ROOMW.test(t)||ROOMRU.test(t))&&!BLOCKW.test(t);
function levelNameFrom(it){const ls=[];const s=it.slice().sort((a,b)=>a.y-b.y||a.x-b.x);for(const o of s){const m=ls.find(q=>Math.abs(q.y-o.y)<o.h*.5&&Math.abs(q.h-o.h)<o.h*.3&&o.x>q.x);if(m){m.s+=" "+o.s;m.x=o.x}else ls.push({...o})}
 const c=ls.filter(o=>/\b(level|lvl|floor)\b|этаж|уровень/i.test(o.s)&&o.s.length<40&&!/floor plate|floor area/i.test(o.s)).sort((a,b)=>b.h-a.h)[0];if(!c)return null;
 let m=c.s.match(/\b(?:level|lvl)\s*[-.]?\s*([A-Z]{0,2}\d+[A-Z]?|[A-Z]{1,3})\b/i);if(m)return T("Level ","Этаж ")+m[1].toUpperCase();
 m=c.s.match(/\b(ground|first|second|third|fourth|roof|basement|mezzanine|podium|typical|upper|lower)\s+(floor|level)\b/i);if(m)return m[0].replace(/\b\w/g,x=>x.toUpperCase());
 m=c.s.match(/(\d+)\s*-?\s*(й|ый|ой)?\s*этаж|этаж\s*(\d+)/i);if(m)return`${T("Level","Этаж")} ${m[1]||m[3]}`;return c.s.replace(/\s*(plan|план)\b.*$/i,"").slice(0,30)}
async function readPdfPage(lib,page,fname,pn,step){const v1=page.getViewport({scale:1});
 step(T("Reading the drawing","Читаю чертёж"),.1);let items=[];const t0=performance.now();try{items=await timeout(readVectors(page,lib,v1.transform,page.__oc||null),60000)}catch(e){console.warn("vectors",e)}if(typeof dbg!=="undefined")dbg.tVec=Math.round(performance.now()-t0);
 let tc={items:[]};try{tc=await timeout(page.getTextContent(),20000)}catch(e){}const it=textItems(tc,v1);
 const raw=it.map(o=>({s:o.s,x:o.x,y:o.y,h:o.h}));
 const mmPt=scaleFromText(raw,v1.width,v1.height);const pw_=pickWalls(items,v1.width,v1.height,raw,mmPt);const keep=pw_.keep;dbg.doors=pw_.doors;dbg.layers=pw_.layers||0;await tick();
 const labs=roomLabels(it,v1).filter(l=>isRoomLabel(l.t));
 for(const o of it){const m=o.s.match(AREA_RE);if(!m||o.s.replace(m[0],"").replace(/[^A-Za-zА-Яа-я]/g,"").length>2)continue;const x=o.x/v1.width,y=o.y/v1.height;let best=null,bd=1e9;
  for(const l of labs){if(l.a)continue;const dx=(x-l.x)*v1.width,dy=(y-l.y)*v1.height;const d=Math.hypot(dx,dy*1.4);if(d<o.h*5&&d<bd){bd=d;best=l}}if(best)best.a=parseFloat(m[1].replace(",","."))}const blk=raw.filter(o=>BLOCKW.test(o.s)).map(o=>({t:o.s,x:o.x/v1.width,y:o.y/v1.height,block:1}));
 const cut=sheetCut(items,titleCut(raw,v1.width,v1.height),v1.width,v1.height);const vector=keep.length>40;
 let crop=vector?findCrop(keep,v1.width,v1.height,labs.concat(blk),cut):[0,0,cut&&cut.x!=null?cut.x:1,cut&&cut.y!=null?cut.y:1];
 if(cut){if(cut.x!=null)crop[2]=Math.min(crop[2],cut.x);if(cut.y!=null)crop[3]=Math.min(crop[3],cut.y)}if(typeof dbg!=="undefined")dbg.crop=crop.slice();
 if((crop[2]-crop[0])*(crop[3]-crop[1])<.04)crop=[0,0,1,1];
 step(T("Preparing a sharp image","Готовлю чёткое изображение"),.35);await tick();
 const cw=(crop[2]-crop[0])*v1.width,ch=(crop[3]-crop[1])*v1.height;const k=Math.min(8192/Math.max(cw,ch),Math.sqrt(MAXPX/(cw*ch)),12);
 const cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(cw*k));cv.height=Math.max(1,Math.round(ch*k));const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);
 await timeout(page.render({canvasContext:cx,viewport:page.getViewport({scale:k}),transform:[1,0,0,1,-crop[0]*v1.width*k,-crop[1]*v1.height*k]}).promise,180000);
 const blob=await canvasBlob(cv,"image/png");const pw=cv.width,ph=cv.height;
 step(T("Finding the rooms","Нахожу комнаты"),.65);await tick();
 const B=vector?buildMask(keep,crop,v1.width,v1.height,mmPt):maskFromImage(cv,pw,ph);if(!B.mmPx)B.mmPx=guessMmPx(B.m,B.W,B.H);cv.width=cv.height=1;
 const inCrop=l=>l.x>crop[0]&&l.x<crop[2]&&l.y>crop[1]&&l.y<crop[3];
 const L=labs.filter(inCrop).map(l=>({t:l.t,a:l.a,u:(l.x-crop[0])/(crop[2]-crop[0]),v:(l.y-crop[1])/(crop[3]-crop[1])}));
 const Bk=blk.filter(inCrop).map(l=>({t:l.t,u:(l.x-crop[0])/(crop[2]-crop[0]),v:(l.y-crop[1])/(crop[3]-crop[1]),block:1}));
 const res=await planRooms(B,L.concat(Bk),pw,ph,!!mmPt);
 return{name:levelNameFrom(it)||`${fname.replace(/\.pdf$/i,"")}${pn?" · "+pn:""}`,plan:{blob,w:pw,h:ph,src:fname+(pn?`, ${T("page","стр.")} ${pn}`:""),labels:L.map(l=>({t:l.t,x:Math.round(l.u*pw),y:Math.round(l.v*ph)}))},scale:mmPt?mmPt/k:null,...res,empty:!vector&&!labs.length}}
async function planRooms(B,labels,pw,ph,realScale){const D=distMap(B.m,B.W,B.H);const out=envelope(B.m,B.W,B.H,B.mmPx,D,B.P);const g={...B,D,out,organize:!(typeof dbg!=="undefined"&&dbg.noOrg)};await tick();
 const iw=B.W-2*B.P,ih=B.H-2*B.P;const seeds0=labels.map((l,i)=>({t:l.t,x:l.u*iw+B.P,y:l.v*ih+B.P,v:i+1,block:l.block}));
 const pxmm=mm=>B.mmPx?mm/B.mmPx:mm/40;
 // one name written twice in one spot ("Staff Quarters" next to "Bedroom Staff Quarters"): keep the fuller one
 for(const a of seeds0)for(const b of seeds0){if(a===b||a.drop||b.drop||a.block||b.block)continue;if(Math.hypot(a.x-b.x,a.y-b.y)>pxmm(1500))continue;const A=a.t.toLowerCase(),Bt=b.t.toLowerCase();if(A!==Bt&&A.includes(Bt))b.drop=1}
 // names standing in an area marked as out of scope (A.N.T and the like) with no wall between: that area is not a room
 const clear=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)));for(let k=0;k<=n;k++){const x=Math.round(a.x+(b.x-a.x)*k/n),y=Math.round(a.y+(b.y-a.y)*k/n);if(x<0||y<0||x>=B.W||y>=B.H||B.m[y*B.W+x])return false}return true};
 for(const s0 of seeds0){if(s0.block||s0.drop)continue;for(const b of seeds0)if(b.block&&Math.hypot(s0.x-b.x,s0.y-b.y)<pxmm(2500)&&clear(s0,b)){s0.block=1;break}}
 const seeds=seeds0.filter(x=>!x.drop);
 const reg=new Int32Array(B.W*B.H);const res=labels.length?growRooms(g,seeds,reg):[];if(typeof dbg!=="undefined"){dbg.B=B;dbg.out=out;dbg.reg=reg;dbg.D=D;dbg.labs=labels}
 const rooms=res.map(r=>{const sp=B.segs?snapPoly(r.pts,B.segs,B.W,B.H,3.5):r.pts;const o={name:r.s.t,pts:sp.map(([x,y])=>[Math.round((x-B.P)/iw*pw),Math.round((y-B.P)/ih*ph)])};
  // rooms the reader is not sure about: area differs from the drawing, grew too far, or tiny
  if(realScale&&B.mmPx){const m2=r.area*B.mmPx*B.mmPx/1e6;const exp=!r.s.synth&&!r.s.merged&&labels[r.s.v-1]&&labels[r.s.v-1].a;if(exp){o.exp=exp;const q=m2/exp;if(q<.8||q>1.25)o.check="area"}if(!o.check&&r.cap)o.check="leak";if(!o.check&&m2<1)o.check="small"}else if(r.cap)o.check="leak";if(!o.check&&r.s.guess)o.check="name";
  return o});
 // same name twice: number them in reading order
 const cnt={};rooms.forEach(r=>cnt[r.name.toLowerCase()]=(cnt[r.name.toLowerCase()]||0)+1);const seen={};
 rooms.map(r=>[r,centroid(r.pts)]).sort((a,b)=>a[1][1]-b[1][1]||a[1][0]-b[1][0]).forEach(([r])=>{const k=r.name.toLowerCase();if(cnt[k]>1){seen[k]=(seen[k]||0)+1;r.name+=" "+seen[k]}});
 gridTemp={m:B.m,out,W:B.W,H:B.H,P:B.P,mmPx:B.mmPx,D};
 return{rooms,mask:{blob:await maskBlob(B.m,out,B.W,B.H),W:B.W,H:B.H,P:B.P,mmPx:B.mmPx}}}
let gridTemp=null;
async function readImage(file,target){const u=URL.createObjectURL(file);let img;try{img=await loadImg(u)}catch(e){URL.revokeObjectURL(u);throw new Error("image")}
 const k=Math.min(1,Math.sqrt(MAXPX/(img.width*img.height)),8192/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);
 // a photo of a printed plan: the sheet is found, straightened and its light evened out, so the plan reads like a scan
 await tick();const pp=photoPrep(c);const pc=pp.canvas;await tick();
 const blob=await canvasBlob(pc,"image/jpeg",.88);const B=photoMask(pc,pc.width,pc.height);await tick();const res=await planRooms(B,[],pc.width,pc.height);const w=pc.width,h=pc.height;
 // a level read from this photo before straightening: its rooms and marks move with the picture
 let remap=null;if(target&&target.plan&&(target.peng||0)<2){const sx=c.width/target.plan.w,sy=c.height/target.plan.h;remap=(a,b)=>pp.fromSrc(a*sx,b*sy)}
 c.width=c.height=1;if(pc!==c)pc.width=pc.height=1;
 return{name:file.name.replace(/\.[a-z]+$/i,""),plan:{blob,w,h,src:file.name,labels:[]},scale:null,photo:1,remap,...res}}
async function storeLevel(r,target){let L=target;const pid=uid("plan"),mid=uid("mask");await putBlob(pid,r.plan.blob);await putBlob(mid,r.mask.blob);const plan={img:pid,w:r.plan.w,h:r.plan.h,src:r.plan.src,labels:r.plan.labels};const mask={id:mid,W:r.mask.W,H:r.mask.H,P:r.mask.P,mmPx:r.mask.mmPx};
 if(!L){L={id:uid("L"),name:r.name,plan,scale:r.scale,mask,eng:ENGINE,...(r.photo?{peng:PENG}:{}),...(r.src?{src:r.src}:{})};S.levels.push(L);r.rooms.forEach(x=>S.rooms.push({id:uid("r"),level:L.id,name:x.name,pts:x.pts,...(x.check?{check:x.check}:{}),...(x.exp?{exp:x.exp}:{})}));gridCache.set(L.id,gridTemp);return{L,added:r.rooms.length,flagged:r.rooms.filter(x=>x.check).length}}
 // replacing the plan of a level: keep rooms by name, keep defects
 const old=size(L);const kx=r.plan.w/old.w,ky=r.plan.h/old.h;const mv=r.remap||((x,y)=>[x*kx,y*ky]);const mvR=(x,y)=>mv(x,y).map(Math.round);if(L.plan)await delBlob(L.plan.img);if(L.mask)await delBlob(L.mask.id);L.plan=plan;L.mask=mask;L.scale=r.scale;L.eng=ENGINE;if(r.photo)L.peng=PENG;if(r.src){const old=L.src;L.src=r.src;if(old&&old.id!==r.src.id&&!S.levels.some(x=>x!==L&&x.src&&x.src.id===old.id))await delBlob(old.id)}gridCache.set(L.id,gridTemp);
 const rs=levelRooms(L.id);const used=new Set();let added=0;const fresh=[];const sc=pts=>pts.map(([x,y])=>mvR(x,y));
 // what the user fixed by hand stays: rooms drawn, joined, split or reshaped keep their outline, and deleted rooms do not come back
 const own=rs.filter(o=>o.own);for(const o of own){o.pts=sc(o.pts);used.add(o)}const ownN=new Set(own.map(o=>o.name.toLowerCase())),ownP=own.map(o=>o.pts);
 if(L.gone)L.gone=L.gone.map(g=>{const[x,y]=mvR(g.x,g.y);return{...g,x,y}});const gone=L.gone||[];
 const found=r.rooms.filter(n=>!ownN.has(n.name.toLowerCase())&&!(ownP.length&&covered(n.pts,ownP)>=.5)&&!gone.some(g=>g.t.toLowerCase()===n.name.toLowerCase()&&inPoly(g.x,g.y,n.pts)));
 // same name on the same floor (numbered names like "Corridor 1" and "Corridor 2" can swap between readings)
 for(const n of found){const o=rs.find(x=>!used.has(x)&&x.name.toLowerCase()===n.name.toLowerCase()&&overlap(sc(x.pts),n.pts)>=.15);if(o){used.add(o);o.pts=n.pts;o.check=n.check||null;o.exp=n.exp||null}else fresh.push(n)}
 // a room the user renamed keeps its name, defects and act: the new outline that covers the same floor goes to it,
 // also when the new outline is bigger (the room now takes in a zone that was separate)
 for(const n of fresh){let best=null,bs=0;for(const o of rs){if(used.has(o))continue;const v=overlap(sc(o.pts),n.pts);if(v>bs){bs=v;best=o}}
  if(!(best&&bs>=.6)){best=null;let ba=0;for(const o of rs){if(used.has(o)||!o.named)continue;const p=sc(o.pts),c=centroid(p);const a=polyArea(p);if(inPoly(c[0],c[1],n.pts)&&a>ba){ba=a;best=o}}}
  // a name the reader gave that is now part of a longer one ("Kitchen" in "Kitchen · Dining") takes the longer one
  if(best){used.add(best);if(!best.named&&n.name.toLowerCase().split(" · ").includes(best.name.toLowerCase()))best.name=n.name;best.pts=n.pts;best.check=n.check||null;best.exp=n.exp||null}else{S.rooms.push({id:uid("r"),level:L.id,name:n.name,pts:n.pts,...(n.check?{check:n.check}:{}),...(n.exp?{exp:n.exp}:{})});added++}}
 // an old room that is now part of a bigger one (the dressing zone of a bedroom): its defects go to that room.
 // A room with a signed act or checklist stays as it is, so nothing signed is lost
 const now=levelRooms(L.id).filter(x=>!rs.includes(x)||used.has(x));const moved=new Set();
 for(const o of rs)if(!used.has(o)){const ds=roomDefects(o.id);const keep=!!(o.handover||o.checks&&Object.keys(o.checks).length);const p=sc(o.pts);const c=centroid(p);
  const host=keep?null:now.find(x=>inPoly(c[0],c[1],x.pts));
  // each defect goes to the new room it stands in (an old room may now be split in two), else to the one that took the room
  if(host){ds.forEach(d=>{const[x,y]=mv(d.x,d.y);const to=now.find(r=>inPoly(x,y,r.pts))||host;d.room=to.id;moved.add(d)});S.rooms=S.rooms.filter(x=>x!==o)}else if(ds.length||keep)o.pts=p;else S.rooms=S.rooms.filter(x=>x!==o)}
 // defects follow the new picture of the plan, and stay inside their room
 S.defects.filter(d=>d.level===L.id).forEach(d=>{[d.x,d.y]=mvR(d.x,d.y);const ro=room(d.room);if(ro&&!inPoly(d.x,d.y,ro.pts)){const c=centroid(ro.pts);d.x=Math.round(c[0]);d.y=Math.round(c[1])}});
 return{L,added:r.rooms.length,newRooms:added,flagged:r.rooms.filter(x=>x.check).length}}
// version of the plan reader. Levels read by an older one can be read again from the stored file
const ENGINE=8;
// version of the photo reader. Photos read before straightening can be read again
const PENG=2;
const photoLevel=L=>!!(L&&(L.src&&L.src.page===0||L.peng));
const staleLevel=L=>!!(L&&L.plan&&((L.eng||0)<ENGINE||photoLevel(L)&&(L.peng||0)<PENG));
async function refindRooms(L){const b=L&&L.src&&await getBlob(L.src.id);if(!b)return false;let f=b;
 if(!(b instanceof File)){try{f=new File([b],(L.plan&&L.plan.src||"plan.pdf").split(",")[0],{type:b.type||"application/pdf"})}catch(e){f=b}}
 try{f.__srcId=L.src.id}catch(e){}await importFiles([f],L);return true}
async function importFiles(files,target){files=[...files];if(!files.length)return;
 const bad=files.find(f=>/\.(dwg|dxf)$/i.test(f.name));if(bad){await ask(T("AutoCAD files cannot be opened in a browser","Файлы AutoCAD не открываются в браузере"),T("OK","Понятно"),false,T("In AutoCAD choose Plot, printer DWG To PDF, one layout per level, then upload the PDF here.","В AutoCAD выберите Печать, принтер DWG To PDF, по листу на этаж, и загрузите PDF сюда."));files=files.filter(f=>f!==bad);if(!files.length)return}
 const made=[];let rooms=0,skipped=0,flagged=0;busy(true,T("Reading the plan","Читаю планировку"),"",0);
 try{for(let fi=0;fi<files.length;fi++){const f=files[fi];const fl=files.length>1?`${T("File","Файл")} ${fi+1}/${files.length} · `:"";
  // the file itself is kept, so the rooms can be found again later without uploading it
  let srcId=f.__srcId||null;if(!srcId){try{srcId=uid("src");await putBlob(srcId,f)}catch(e){srcId=null}}
  if(f.type==="application/pdf"||/\.pdf$/i.test(f.name||"")){busy(true,null,fl+T("Opening PDF","Открываю PDF"),.02);const lib=await timeout(loadPdf(),25000);const doc=await timeout(lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,45000);
   // names of the CAD layers, when the PDF has them
   let oc=null;try{const cfg=await doc.getOptionalContentConfig();const g=cfg&&cfg.getGroups&&cfg.getGroups();if(g){oc={};for(const id in g)oc[id]=g[id].name}}catch(e){}
   const pages=target?[Math.max(1,Math.min(doc.numPages,(target.src&&target.src.page)||1))]:Array.from({length:Math.min(doc.numPages,20)},(_,i)=>i+1);const n=pages.length;
   for(let pi=0;pi<n;pi++){const p=pages[pi];const page=await doc.getPage(p);page.__oc=oc;const pl=n>1?`${T("page","страница")} ${p}/${n} · `:"";
    const r=await readPdfPage(lib,page,f.name,n>1?p:0,(s,x)=>busy(true,null,fl+pl+s,(fi+(pi+x)/n)/files.length));
    if(r.empty&&n>1){skipped++;continue}if(srcId)r.src={id:srcId,page:p};const o=await storeLevel(r,target);made.push(o.L);rooms+=o.added;flagged+=o.flagged||0;save()}}
  else if(f.type.startsWith("image/")||/\.(jpe?g|png|webp|heic)$/i.test(f.name)){busy(true,null,fl+T("Reading the picture","Читаю изображение"),(fi+.3)/files.length);const r=await readImage(f,target);if(srcId)r.src={id:srcId,page:0};const o=await storeLevel(r,target);made.push(o.L);save()}
  else{if(srcId&&!f.__srcId)await delBlob(srcId);toast(T("Use a PDF, JPG or PNG file","Нужен файл PDF, JPG или PNG"))}}}
 catch(e){busy(false);console.error(e);const m=String(e&&e.message);await ask(m.includes("load")||m.includes("timeout")?T("Could not open the PDF","Не удалось открыть PDF"):T("Could not read this file","Не удалось прочитать файл"),T("OK","Понятно"),false,m.includes("load")?T("The PDF reader downloads from the internet the first time. Check the connection and try again.","Модуль чтения PDF загружается из интернета при первом запуске. Проверьте связь и попробуйте снова."):"");save();route();return}
 busy(false);if(!made.length){route();return}
 cur.level=made[0].id;cur.room=null;cur.vb=null;cur.vbLevel=null;save();location.hash="#plan";route();
 const fromPdf=made.some(L=>L.plan&&L.plan.labels&&L.plan.labels.length);
 if(fromPdf){const k=await alertBox({title:target?T("Plan replaced","План заменён"):T(`${made.length===1?"Plan":made.length+" plans"} added`,made.length===1?"Планировка загружена":`Загружено планировок: ${made.length}`),
   sub:T(`Found ${rooms} rooms with their names${skipped?`, ${skipped} pages without a plan skipped`:""}.${flagged?` ${flagged} need a quick look: the reader was not sure about their walls or names.`:""} Tap any room on the plan to see it.`,`Найдено комнат: ${rooms}, с названиями${skipped?`, пропущено страниц без плана: ${skipped}`:""}.${flagged?` ${flagged} стоит проверить: в них стены или названия найдены неуверенно.`:""} Нажмите на любую комнату на плане, чтобы её увидеть.`),
   buttons:flagged?[T("Later","Позже"),T("Check them now","Проверить сейчас")]:[T("OK","Понятно")]});if(flagged&&k===1)startReview()}
 else{await ask(T("Plan added","Планировка загружена"),T("OK","Понятно"),false,T("This plan has no room names inside, so rooms are added by tapping: tap inside each room now, then Done. The walls are found for you.","В этом плане нет названий комнат, поэтому комнаты добавляются касанием: сейчас коснитесь внутри каждой комнаты, потом «Готово». Стены найдутся сами."));selectRoom(null);setMode("addroom")}}
async function findMissing(L){const g=await getGrid(L);if(!g)return;busy(true,T("Finding rooms","Ищу комнаты"),"",.5);await tick();
 const free=(L.plan.labels||[]).filter(l=>!levelRooms(L.id).some(r=>inPoly(l.x,l.y,r.pts)));const reg=takenGrid(L,g,null);
 const seeds=free.map((l,i)=>{const[x,y]=toMask(L,g,l.x,l.y);return{t:l.t,x,y,v:i+1}});const res=seeds.length?growRooms(g,seeds,reg):[];
 res.forEach(r=>S.rooms.push({id:uid("r"),level:L.id,name:r.s.t,pts:r.pts.map(([a,b])=>fromMask(L,g,a,b))}));busy(false);save();chrome();
 if(cur.view==="project")renderProject();toast(res.length?T(`${res.length} rooms added`,`Добавлено комнат: ${res.length}`):T("No more rooms found by name. Add the rest by tapping on the plan.","Больше комнат по названиям не найдено. Остальные добавьте касанием на плане."),4000)}


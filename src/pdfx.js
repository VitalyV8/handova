
// ---------- PDF reports drawn on canvas, written as a small PDF of page images (any language, no fonts needed) ----------
const PG={w:1240,h:1754,m:72};const CW=PG.w-2*PG.m;
const COL={ink:"#000",sec:"#6b6b70",sep:"#dcdce1",red:"#e5352b",orange:"#ef8a00",green:"#2b9a4b",blue:"#0a66d1",fill:"#f2f2f7"};
const PCOL={A:COL.red,B:COL.orange,C:"#7c7c82"};
const planImgs=new Map();
async function planImage(L){if(!L||!L.plan)return null;if(planImgs.has(L.id))return planImgs.get(L.id);const u=await blobURL(L.plan.img);if(!u)return null;try{const i=await loadImg(u);planImgs.set(L.id,i);return i}catch(e){return null}}
async function photoImage(id){const u=await blobURL(id);if(!u)return null;try{return await loadImg(u)}catch(e){return null}}
function pdfFromJpegs(pages,title){const out=[];let len=0;const offs=[];
 const enc=s=>{const a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i)&255;return a};const push=b=>{if(typeof b==="string")b=enc(b);out.push(b);len+=b.length};
 const W=595.28,H=841.89,n=pages.length,count=2+3*n+1;
 push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
 offs[1]=len;push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
 offs[2]=len;push(`2 0 obj\n<< /Type /Pages /Kids [${pages.map((p,i)=>`${3+3*i} 0 R`).join(" ")}] /Count ${n} >>\nendobj\n`);
 pages.forEach((p,i)=>{const pid=3+3*i,cid=4+3*i,iid=5+3*i;const cs=`q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
  offs[pid]=len;push(`${pid} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${iid} 0 R >> >> /Contents ${cid} 0 R >>\nendobj\n`);
  offs[cid]=len;push(`${cid} 0 obj\n<< /Length ${cs.length} >>\nstream\n${cs}\nendstream\nendobj\n`);
  offs[iid]=len;push(`${iid} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`);push(p.bytes);push("\nendstream\nendobj\n")});
 const info=2+3*n+1;const safe=String(title||"Report").replace(/[^\x20-\x7e]/g,"").replace(/[()\\]/g,"")||"Report";
 offs[info]=len;push(`${info} 0 obj\n<< /Title (${safe}) /Producer (Handova) >>\nendobj\n`);
 const xref=len;let x=`xref\n0 ${count+1}\n0000000000 65535 f \n`;for(let i=1;i<=count;i++)x+=String(offs[i]||0).padStart(10,"0")+" 00000 n \n";push(x);
 push(`trailer\n<< /Size ${count+1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`);return new Blob(out,{type:"application/pdf"})}
function newDoc(meta){const c=document.createElement("canvas");c.width=PG.w;c.height=PG.h;const x=c.getContext("2d");const d={c,x,y:PG.m,pages:[],no:0,meta};
 d.start=()=>{x.setTransform(1,0,0,1,0,0);x.fillStyle="#fff";x.fillRect(0,0,PG.w,PG.h);d.y=PG.m;d.no++};d.start();return d}
function footer(d){const x=d.x;x.font=`17px ${FONT}`;x.fillStyle=COL.sec;x.textBaseline="alphabetic";x.textAlign="left";x.fillText(fitT(x,d.meta.foot||"",CW-160),PG.m,PG.h-40);x.textAlign="right";x.fillText(TR("Page ","Стр. ")+d.no,PG.w-PG.m,PG.h-40);x.textAlign="left";
 x.strokeStyle=COL.sep;x.lineWidth=1.5;x.beginPath();x.moveTo(PG.m,PG.h-66);x.lineTo(PG.w-PG.m,PG.h-66);x.stroke()}
async function endPage(d){footer(d);const b=await canvasBlob(d.c,"image/jpeg",.8);d.pages.push({bytes:new Uint8Array(await b.arrayBuffer()),w:PG.w,h:PG.h})}
async function need(d,h){if(d.y+h>PG.h-PG.m-30){await endPage(d);d.start();if(d.meta.cont){const x=d.x;x.font=`600 18px ${FONT}`;x.fillStyle=COL.sec;x.fillText(fitT(x,d.meta.cont,CW),PG.m,d.y+14);d.y+=40}}}
async function finishDoc(d,name){await endPage(d);d.c.width=d.c.height=1;return new File([pdfFromJpegs(d.pages,name)],name,{type:"application/pdf"})}
function fitT(x,s,w){s=String(s||"");if(x.measureText(s).width<=w)return s;while(s.length>1&&x.measureText(s+"…").width>w)s=s.slice(0,-1);return s+"…"}
function lines(x,s,w,max=99){const out=[];for(const para of String(s||"").split("\n")){const words=para.split(/\s+/);let ln="";for(const wd of words){const t=ln?ln+" "+wd:wd;if(x.measureText(t).width>w&&ln){out.push(ln);ln=wd}else ln=t}out.push(ln)}
 if(out.length>max){const r=out.slice(0,max);r[max-1]=fitT(x,r[max-1]+" "+out.slice(max).join(" "),w);return r}return out}
function txt(d,s,o={}){const x=d.x;const size=o.size||22,lh=o.lh||Math.round(size*1.32);x.font=`${o.weight||400} ${size}px ${FONT}`;x.fillStyle=o.color||COL.ink;x.textBaseline="alphabetic";const ls=lines(x,s,o.w||CW,o.max);
 ls.forEach((l,i)=>x.fillText(l,o.x||PG.m,d.y+size+i*lh));const h=ls.length*lh;if(!o.keep)d.y+=h;return h}
function rrect(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
// Safari draws nothing when the source box leaves the picture, so clip it first
function drawSub(x,img,sx,sy,sw,sh,dx,dy,dw,dh){const kx=dw/sw,ky=dh/sh;let x0=Math.max(0,sx),y0=Math.max(0,sy),x1=Math.min(img.width,sx+sw),y1=Math.min(img.height,sy+sh);if(x1<=x0||y1<=y0)return;x.drawImage(img,x0,y0,x1-x0,y1-y0,dx+(x0-sx)*kx,dy+(y0-sy)*ky,(x1-x0)*kx,(y1-y0)*ky)}
function drawCover(x,img,X,Y,W,H){const k=Math.max(W/img.width,H/img.height);const sw=W/k,sh=H/k;x.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,X,Y,W,H)}
function pinShape(x,px,py,r,color,label){x.save();x.beginPath();x.moveTo(px,py);x.bezierCurveTo(px-r*.15,py-r*.9,px-r,py-r*1.25,px-r,py-r*2.1);x.arc(px,py-r*2.1,r,Math.PI,0);x.bezierCurveTo(px+r,py-r*1.25,px+r*.15,py-r*.9,px,py);x.closePath();
 x.fillStyle=color;x.shadowColor="rgba(0,0,0,.3)";x.shadowBlur=r*.4;x.shadowOffsetY=r*.15;x.fill();x.shadowColor="transparent";x.lineWidth=Math.max(1.5,r*.16);x.strokeStyle="#fff";x.stroke();
 if(label!=null){x.fillStyle="#fff";x.font=`700 ${Math.round(r*(String(label).length>2?.8:1.05))}px ${FONT}`;x.textAlign="center";x.textBaseline="middle";x.fillText(String(label),px,py-r*2.08);x.textAlign="left";x.textBaseline="alphabetic"}x.restore()}
const statusColor=d=>[COL.red,COL.orange,COL.green,"#8e8e93"][d.status];
// the plan around a spot, with the pin, so anyone can find it on site
async function planCrop(x,L,cx,cy,X,Y,W,H,o={}){x.save();rrect(x,X,Y,W,H,12);x.clip();x.fillStyle=COL.fill;x.fillRect(X,Y,W,H);const img=await planImage(L);
 if(img){const{w,h}=size(L);let span=o.span||(L.scale?9000/L.scale:Math.max(w,h)*.14);span=Math.min(span,Math.max(w,h));const k=Math.max(W/span,H/(span*H/W));const sw=W/k,sh=H/k;let sx=cx-sw/2,sy=cy-sh/2;
  x.fillStyle="#fff";x.fillRect(X,Y,W,H);drawSub(x,img,sx*img.width/w,sy*img.height/h,sw*img.width/w,sh*img.height/h,X,Y,W,H);
  const tp=(px,py)=>[X+(px-sx)*k,Y+(py-sy)*k];
  if(o.room){x.beginPath();o.room.pts.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);i?x.lineTo(a,b):x.moveTo(a,b)});x.closePath();x.fillStyle="rgba(10,102,209,.10)";x.fill("evenodd");x.beginPath();strokeRuns(o.room.pts).forEach(run=>run.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);i?x.lineTo(a,b):x.moveTo(a,b)}));x.lineWidth=4;x.strokeStyle=COL.blue;x.stroke()}
  for(const d of o.pins||[]){const[a,b]=tp(d.x,d.y);if(a<X-20||b<Y-20||a>X+W+20||b>Y+H+40)continue;pinShape(x,a,b,o.small?11:16,statusColor(d),o.small?null:d.n)}}
 else if(L&&!L.plan){x.fillStyle="#fff";x.fillRect(X,Y,W,H);const{w,h}=size(L);const k=Math.min(W/w,H/h);const ox=X+(W-w*k)/2,oy=Y+(H-h*k)/2;x.strokeStyle="#3a3a3c";x.lineWidth=2;
  for(const r of levelRooms(L.id)){x.beginPath();r.pts.forEach((p,i)=>i?x.lineTo(ox+p[0]*k,oy+p[1]*k):x.moveTo(ox+p[0]*k,oy+p[1]*k));x.closePath();x.fillStyle=o.room&&o.room.id===r.id?"rgba(10,102,209,.15)":"#f7f7f9";x.fill("evenodd");x.beginPath();strokeRuns(r.pts).forEach(run=>run.forEach((p,i)=>i?x.lineTo(ox+p[0]*k,oy+p[1]*k):x.moveTo(ox+p[0]*k,oy+p[1]*k)));x.stroke()}
  for(const d of o.pins||[])pinShape(x,ox+d.x*k,oy+d.y*k,o.small?9:13,statusColor(d),o.small?null:d.n)}
 x.restore();x.lineWidth=1.5;x.strokeStyle=COL.sep;rrect(x,X,Y,W,H,12);x.stroke()}
async function keyPlan(x,L,pins,X,Y,W,H){x.save();rrect(x,X,Y,W,H,12);x.clip();x.fillStyle="#fff";x.fillRect(X,Y,W,H);const img=await planImage(L);const{w,h}=size(L);const k=Math.min(W/w,H/h);const ox=X+(W-w*k)/2,oy=Y+(H-h*k)/2;
 if(img)x.drawImage(img,ox,oy,w*k,h*k);else{x.strokeStyle="#3a3a3c";x.lineWidth=2;for(const r of levelRooms(L.id)){x.beginPath();r.pts.forEach((p,i)=>i?x.lineTo(ox+p[0]*k,oy+p[1]*k):x.moveTo(ox+p[0]*k,oy+p[1]*k));x.closePath();x.stroke()}}
 const many=pins.length>40;for(const d of pins.slice().sort((a,b)=>a.y-b.y))pinShape(x,ox+d.x*k,oy+d.y*k,many?8:12,statusColor(d),many?null:d.n);x.restore();x.strokeStyle=COL.sep;x.lineWidth=1.5;rrect(x,X,Y,W,H,12);x.stroke()}
async function photoBox(x,id,X,Y,W,H,stamp){x.save();rrect(x,X,Y,W,H,12);x.clip();x.fillStyle=COL.fill;x.fillRect(X,Y,W,H);const img=id?await photoImage(id):null;
 if(img){drawCover(x,img,X,Y,W,H);if(stamp){x.font=`600 15px ${FONT}`;const tw=x.measureText(stamp).width;x.fillStyle="rgba(0,0,0,.58)";x.fillRect(X,Y+H-30,tw+20,30);x.fillStyle="#fff";x.fillText(stamp,X+10,Y+H-10)}}
 else{x.fillStyle="#aeaeb2";x.font=`18px ${FONT}`;x.textAlign="center";x.fillText(TR("No photo","Нет фото"),X+W/2,Y+H/2+6);x.textAlign="left"}x.restore()}
function chip(x,s,X,Y,color){x.font=`700 17px ${FONT}`;const w=x.measureText(s).width+20;rrect(x,X,Y,w,30,15);x.fillStyle=color;x.globalAlpha=.13;x.fill();x.globalAlpha=1;x.fillStyle=color;x.fillText(s,X+10,Y+21);return w}
async function defectCard(d,dd,lang,o={}){const x=d.x;const L=lvl(dd.level);const imgH=250,imgW=Math.floor((CW-2*16)/3);
 x.font=`700 30px ${FONT}`;const tl=lines(x,titleFor(dd,lang),CW,2);const noteL=dd.note?lines((x.font=`20px ${FONT}`,x),dd.note,CW,3):[];
 const h=44+tl.length*38+34+imgH+38+noteL.length*27+34;await need(d,h);let y=d.y;
 x.font=`800 24px ${FONT}`;x.fillStyle=COL.ink;x.fillText(ref(dd),PG.m,y+24);let cx=PG.m+x.measureText(ref(dd)).width+14;
 cx+=chip(x,priName(dd.pri,lang),cx,y,PCOL[dd.pri])+8;cx+=chip(x,DST(lang)[dd.status],cx,y,statusColor(dd))+8;if(dd.returned)chip(x,TR(`returned ×${dd.returned}`,`возвратов: ${dd.returned}`,lang),cx,y,COL.red);
 x.font=`600 20px ${FONT}`;x.textAlign="right";const lt=late(dd);x.fillStyle=lt?COL.red:COL.sec;x.fillText(dd.status===2?TR("Closed ","Закрыто ",lang)+fmt(dd.closed,lang):(lt?TR("Late, due ","Просрочено, срок ",lang):TR("Due ","Срок ",lang))+fmt(dd.due,lang),PG.w-PG.m,y+24);x.textAlign="left";y+=44;
 x.font=`700 30px ${FONT}`;x.fillStyle=COL.ink;tl.forEach((l,i)=>x.fillText(l,PG.m,y+30+i*38));y+=tl.length*38+4;
 x.font=`20px ${FONT}`;x.fillStyle=COL.sec;x.fillText(fitT(x,[where(dd,lang),tradeName(dd.trade,lang),o.noCompany?null:dd.who,TR("added ","создано ",lang)+fmt(dd.created,lang),TR(`${daysOpen(dd)} d open`,`открыто ${daysOpen(dd)} дн.`,lang)].filter(Boolean).join(" · "),CW),PG.m,y+22);y+=34;
 const stamp=d2=>`${ref(dd)} · ${fmt(d2||dd.created,lang)}`;
 if(L)await planCrop(x,L,dd.x,dd.y,PG.m,y,imgW,imgH,{pins:[dd]});else{x.fillStyle=COL.fill;rrect(x,PG.m,y,imgW,imgH,12);x.fill()}
 const before=dd.photos||[],after=dd.after||[];
 await photoBox(x,before[0],PG.m+imgW+16,y,imgW,imgH,before[0]?stamp():null);
 const third=after[0]||before[1];if(third)await photoBox(x,third,PG.m+2*(imgW+16),y,imgW,imgH,stamp(after[0]?dd.closed||today():null));
 x.font=`600 17px ${FONT}`;x.fillStyle=COL.sec;const capY=y+imgH+24;x.fillText(TR("Location","Место",lang),PG.m,capY);x.fillText(TR("Photo","Фото",lang),PG.m+imgW+16,capY);x.fillText(after[0]?TR("After the fix","После исправления",lang):before[1]?TR("Photo 2","Фото 2",lang):"",PG.m+2*(imgW+16),capY);y+=imgH+38;
 if(noteL.length){x.font=`20px ${FONT}`;x.fillStyle=COL.ink;noteL.forEach((l,i)=>x.fillText(l,PG.m,y+20+i*27));y+=noteL.length*27}
 y+=14;x.strokeStyle=COL.sep;x.lineWidth=1.5;x.beginPath();x.moveTo(PG.m,y);x.lineTo(PG.w-PG.m,y);x.stroke();d.y=y+20}
function statBoxes(d,items){const x=d.x;const n=items.length,gap=16,w=(CW-gap*(n-1))/n,h=112;items.forEach(([v,l,c],i)=>{const X=PG.m+i*(w+gap);rrect(x,X,d.y,w,h,16);x.fillStyle=COL.fill;x.fill();x.font=`800 46px ${FONT}`;x.fillStyle=c||COL.ink;x.fillText(String(v),X+20,d.y+56);x.font=`18px ${FONT}`;x.fillStyle=COL.sec;x.fillText(fitT(x,l,w-30),X+20,d.y+90)});d.y+=h+26}
function table(d,head,rows,widths){const x=d.x;const rh=40;const draw=async(r,bold,i)=>{await need(d,rh);x.font=`${bold?700:400} 20px ${FONT}`;let X=PG.m;r.forEach((c,j)=>{const w=widths[j]*CW;x.fillStyle=bold?COL.sec:(typeof c==="object"&&c&&c.c)||COL.ink;const s=typeof c==="object"&&c?c.t:String(c??"");if(j>0){x.textAlign="right";x.fillText(fitT(x,s,w-10),X+w-6,d.y+27);x.textAlign="left"}else x.fillText(fitT(x,s,w-10),X,d.y+27);X+=w});
  d.y+=rh;x.strokeStyle=COL.sep;x.lineWidth=1;x.beginPath();x.moveTo(PG.m,d.y);x.lineTo(PG.w-PG.m,d.y);x.stroke()};
 return(async()=>{await draw(head,true);for(let i=0;i<rows.length;i++)await draw(rows[i],false,i);d.y+=20})()}
async function heading(d,s,sub,lang){await need(d,90);txt(d,s,{size:30,weight:800});if(sub)txt(d,sub,{size:20,color:COL.sec});d.y+=12}
function sortWalk(list){return list.slice().sort((a,b)=>{const la=S.levels.findIndex(l=>l.id===a.level),lb=S.levels.findIndex(l=>l.id===b.level);if(la!==lb)return la-lb;const ra=room(a.room),rb=room(b.room);const na=ra?ra.name:"~",nb=rb?rb.name:"~";return na.localeCompare(nb,undefined,{numeric:true})||a.n-b.n})}
async function keyPlans(d,list,lang){const lvIds=[...new Set(list.map(x=>x.level).filter(Boolean))];for(const id of lvIds){const L=lvl(id);if(!L)continue;const{w,h}=size(L);const H=Math.min(560,CW*h/w);await need(d,H+60);txt(d,lvName(L,lang),{size:22,weight:700});d.y+=6;await keyPlan(d.x,L,list.filter(x=>x.level===id),PG.m,d.y,CW,H);d.y+=H+24}}
function fileName(s){return String(s||"report").replace(/[\\/:*?"<>|]+/g," ").replace(/\s+/g," ").trim().slice(0,80)}
// one company: its open items, ready to send in WhatsApp
async function contractorPdf(w,progress){const lang=RL();const list=sortWalk(live().filter(d=>d.who===w&&openD(d)));
 const d=newDoc({foot:`${S.name} · ${w} · ${fmtY(today(),lang)}`,cont:`${w} · ${TR("defect list","список замечаний",lang)}`});
 txt(d,S.name,{size:22,color:COL.sec});txt(d,TR("Defect list","Список замечаний",lang),{size:46,weight:800});txt(d,w,{size:34,weight:700,color:COL.blue});d.y+=4;
 txt(d,`${fmtY(today(),lang)}${S.by?" · "+TR("prepared by ","подготовил ",lang)+S.by:""}`,{size:20,color:COL.sec});d.y+=20;
 statBoxes(d,[[list.length,TR("open items","открыто",lang)],[list.filter(x=>x.pri==="A").length,TR("urgent","срочных",lang),COL.red],[list.filter(late).length,TR("late","просрочено",lang),list.filter(late).length?COL.red:null],[list.filter(x=>x.status===1).length,TR("fixed, to check","исправлено, проверить",lang)]]);
 txt(d,TR("Please fix each item and send a photo of the result. Items are in walking order, level by level.","Исправьте, пожалуйста, каждое замечание и пришлите фото результата. Замечания идут в порядке обхода, по этажам.",lang),{size:20});d.y+=16;
 await keyPlans(d,list,lang);let i=0;for(const dd of list){await defectCard(d,dd,lang,{noCompany:true});if(progress)progress(++i/list.length)}
 await need(d,190);d.y+=10;txt(d,TR("Received by the contractor","Получено подрядчиком",lang),{size:24,weight:700});d.y+=20;const x=d.x;x.strokeStyle="#9a9aa0";x.lineWidth=1.5;
 [[TR("Name","Имя",lang),0],[TR("Signature","Подпись",lang),.36],[TR("Date","Дата",lang),.72]].forEach(([l,f])=>{const X=PG.m+f*CW;x.beginPath();x.moveTo(X,d.y+50);x.lineTo(X+CW*.3,d.y+50);x.stroke();x.font=`18px ${FONT}`;x.fillStyle=COL.sec;x.fillText(l,X,d.y+76)});d.y+=100;
 return finishDoc(d,fileName(`${S.name} - ${w} - ${today()}`)+".pdf")}
// the whole status report for the client
async function fullPdf(progress){const lang=RL();const s=stats();const d=newDoc({foot:`${S.name} · ${TR("handover status","статус сдачи",lang)} · ${fmtY(today(),lang)}`,cont:S.name});
 txt(d,S.name,{size:22,color:COL.sec});txt(d,TR("Handover status report","Отчёт о сдаче объекта",lang),{size:46,weight:800});txt(d,`${fmtY(today(),lang)}${S.by?" · "+TR("prepared by ","подготовил ",lang)+S.by:""}`,{size:20,color:COL.sec});d.y+=24;
 statBoxes(d,[[pct(S.rooms)+"%",TR("rooms ready","комнат готово",lang),COL.green],[s.od.length,TR("open defects","открыто",lang)],[s.late.length,TR("late","просрочено",lang),s.late.length?COL.red:null],[s.check.length,TR("fixed, to check","проверить",lang)]]);
 txt(d,leadText(lang),{size:22});d.y+=24;
 const ws=[...new Set(live().map(x=>x.who))].map(w=>[w,companyStats(w)]).filter(([,c])=>c.all).sort((a,b)=>b[1].open-a[1].open);
 if(ws.length){await heading(d,TR("Companies","Компании",lang));await table(d,[TR("Company","Компания",lang),TR("Open","Открыто",lang),TR("Late","Просрочено",lang),TR("To check","Проверить",lang),TR("Avg days to fix","Ср. дней на исправление",lang),TR("Returned","Возвраты",lang)],ws.map(([w,c])=>[w,c.open,{t:String(c.late),c:c.late?COL.red:null},c.check,c.fix==null?"–":c.fix,c.retPct+"%"]),[.34,.11,.13,.12,.18,.12])}
 if(S.levels.length){await heading(d,TR("Levels","Этажи",lang));await table(d,[TR("Level","Этаж",lang),TR("Rooms ready","Готово комнат",lang),TR("Open","Открыто",lang),TR("Late","Просрочено",lang)],S.levels.map(l=>{const rs=levelRooms(l.id);const od=s.od.filter(x=>x.level===l.id);return[lvName(l,lang),`${readyRooms(rs)} / ${rs.length}`,od.length,{t:String(od.filter(late).length),c:od.filter(late).length?COL.red:null}]}),[.46,.2,.16,.18])}
 const ag=ageing(s.od);await heading(d,TR("How long items stay open","Сколько висят открытые замечания",lang));await table(d,[TR("Days open","Дней открыто",lang),"0–7","8–14","15–30","30+"],[[TR("Items","Замечаний",lang),...ag]],[.36,.16,.16,.16,.16]);
 const list=s.od.slice().sort((a,b)=>a.who.localeCompare(b.who)||a.pri.localeCompare(b.pri)||a.n-b.n);let w=null,i=0;
 for(const dd of list){if(dd.who!==w){w=dd.who;await need(d,560);d.y+=10;txt(d,w,{size:30,weight:800,color:COL.blue});d.y+=8}await defectCard(d,dd,lang,{noCompany:true});if(progress)progress(++i/list.length)}
 return finishDoc(d,fileName(`${S.name} - ${TR("status","статус",lang)} - ${today()}`)+".pdf")}
function ageing(list){const b=[0,0,0,0];for(const d of list){const n=daysOpen(d);b[n<=7?0:n<=14?1:n<=30?2:3]++}return b}
// all items of one room, closed ones with the after photo
async function roomPdf(r,progress){const lang=RL();const L=lvl(r.level);const list=roomDefects(r.id).sort((a,b)=>a.status-b.status||a.n-b.n);const d=newDoc({foot:`${S.name} · ${r.name} · ${fmtY(today(),lang)}`,cont:`${r.name} · ${levelShort(L,lang)}`});
 txt(d,`${S.name} · ${levelShort(L,lang)}`,{size:22,color:COL.sec});txt(d,r.name,{size:46,weight:800});const a=areaM2(r);txt(d,[TR("Room sheet","Лист помещения",lang),a!=null?fmtA(a)+" m²":null,fmtY(today(),lang)].filter(Boolean).join(" · "),{size:20,color:COL.sec});d.y+=20;
 if(L){const H=Math.min(520,CW*.5);await planCrop(d.x,L,...centroid(r.pts),PG.m,d.y,CW,H,{room:r,pins:list,span:Math.max(bbox(r.pts).w,bbox(r.pts).h)*1.6});d.y+=H+24}
 statBoxes(d,[[list.filter(openD).length,TR("open","открыто",lang),list.filter(openD).length?COL.red:null],[list.filter(x=>x.status===2).length,TR("closed","закрыто",lang),COL.green],[list.length,TR("recorded","всего",lang)]]);
 if(r.checks&&Object.keys(r.checks).length){const tpl=CHECKS[roomType(r.name)]||CHECKS.generic;await heading(d,TR("Inspection checklist","Чек-лист осмотра",lang));await table(d,[TR("Check","Пункт",lang),TR("Result","Результат",lang)],tpl.map(c=>[TR(c[1],c[2],lang),{t:r.checks[c[0]]===true?TR("OK","Да",lang):r.checks[c[0]]===false?TR("Defect","Замечание",lang):"–",c:r.checks[c[0]]===false?COL.red:r.checks[c[0]]===true?COL.green:null}]),[.75,.25])}
 let i=0;for(const dd of list){await defectCard(d,dd,lang);if(progress)progress(++i/Math.max(1,list.length))}
 return finishDoc(d,fileName(`${S.name} - ${r.name} - ${today()}`)+".pdf")}
// signed room handover certificate
async function certPdf(r){const lang=RL();const L=lvl(r.level);const h=r.handover||{};const all=roomDefects(r.id);const ex=all.filter(openD);const d=newDoc({foot:`${S.name} · ${r.name} · ${TR("handover certificate","акт приёмки",lang)}`});
 txt(d,S.name,{size:22,color:COL.sec});txt(d,TR("Room handover certificate","Акт приёмки помещения",lang),{size:44,weight:800});d.y+=10;
 const a=areaM2(r);txt(d,`${r.name} · ${lvName(L,lang)}${a!=null?" · "+fmtA(a)+" m²":""}`,{size:30,weight:700,color:COL.blue});txt(d,`${TR("Date","Дата",lang)}: ${fmtY(h.date||today(),lang)}`,{size:22,color:COL.sec});d.y+=24;
 txt(d,ex.length?TR(`The undersigned confirm that this room has been inspected and is accepted, with the ${ex.length} open items listed below to be completed by the dates shown.`,`Нижеподписавшиеся подтверждают, что помещение осмотрено и принято, с ${ex.length} открытыми замечаниями ниже, которые будут устранены в указанные сроки.`,lang):TR("The undersigned confirm that this room has been inspected and is accepted without open defects.","Нижеподписавшиеся подтверждают, что помещение осмотрено и принято без открытых замечаний.",lang),{size:24});d.y+=20;
 statBoxes(d,[[all.length,TR("defects recorded","замечаний всего",lang)],[all.filter(x=>x.status===2).length,TR("closed","закрыто",lang),COL.green],[ex.length,TR("open exceptions","открытые исключения",lang),ex.length?COL.red:null]]);
 if(ex.length){await table(d,["ID",TR("Open item","Открытое замечание",lang),TR("Due","Срок",lang)],ex.map(x=>[ref(x),titleFor(x,lang),fmt(x.due,lang)]),[.16,.64,.2])}
 if(L){const H=420;await need(d,H+30);await planCrop(d.x,L,...centroid(r.pts),PG.m,d.y,CW,H,{room:r,pins:ex,span:Math.max(bbox(r.pts).w,bbox(r.pts).h)*1.7});d.y+=H+30}
 await need(d,300);const x=d.x;const half=(CW-30)/2;
 for(const[k,[role,name,sig]]of[[TR("Owner's representative","Представитель заказчика",lang),h.nameA,h.sigA],[`${TR("Contractor","Подрядчик",lang)}${h.company?" · "+h.company:""}`,h.nameB,h.sigB]].entries()){const X=PG.m+k*(half+30);
  rrect(x,X,d.y,half,230,16);x.fillStyle=COL.fill;x.fill();if(sig){const im=await photoImage(sig);if(im){const kk=Math.min((half-40)/im.width,130/im.height);x.drawImage(im,X+20,d.y+20,im.width*kk,im.height*kk)}}
  x.strokeStyle="#9a9aa0";x.lineWidth=1.5;x.beginPath();x.moveTo(X+20,d.y+160);x.lineTo(X+half-20,d.y+160);x.stroke();x.font=`700 20px ${FONT}`;x.fillStyle=COL.ink;x.fillText(fitT(x,name||"",half-40),X+20,d.y+190);x.font=`18px ${FONT}`;x.fillStyle=COL.sec;x.fillText(fitT(x,role,half-40),X+20,d.y+215)}
 d.y+=260;return finishDoc(d,fileName(`${S.name} - ${r.name} - ${TR("handover","акт",lang)}`)+".pdf")}
// one defect as a picture for a WhatsApp chat
async function defectImage(dd){const lang=RL();const W=1080,H=1350;const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);
 const id=(dd.after&&dd.after[0]&&dd.status===2)?dd.after[0]:(dd.photos||[])[0];const im=id?await photoImage(id):null;const L=lvl(dd.level);if(im)drawCover(x,im,0,0,W,760);else if(L)await planCrop(x,L,dd.x,dd.y,0,0,W,760,{pins:[dd]});else{x.fillStyle=COL.fill;x.fillRect(0,0,W,760)}
 x.font=`800 34px ${FONT}`;const rw=x.measureText(ref(dd)).width+36;rrect(x,32,32,rw,56,28);x.fillStyle="rgba(0,0,0,.62)";x.fill();x.fillStyle="#fff";x.fillText(ref(dd),50,72);
 let y=800;x.font=`700 26px ${FONT}`;let cx=48;const ch=(s,col)=>{const w=x.measureText(s).width+28;rrect(x,cx,y,w,44,22);x.fillStyle=col;x.globalAlpha=.14;x.fill();x.globalAlpha=1;x.fillStyle=col;x.fillText(s,cx+14,y+31);cx+=w+12};
 ch(priName(dd.pri,lang),PCOL[dd.pri]);ch(DST(lang)[dd.status],statusColor(dd));y+=70;
 x.font=`800 48px ${FONT}`;x.fillStyle=COL.ink;lines(x,titleFor(dd,lang),W-96,3).forEach((l,i)=>x.fillText(l,48,y+48+i*60));y+=Math.min(3,lines(x,titleFor(dd,lang),W-96).length)*60+20;
 x.font=`30px ${FONT}`;x.fillStyle=COL.sec;x.fillText(fitT(x,where(dd,lang),W-480),48,y+30);x.fillText(fitT(x,dd.who,W-480),48,y+74);x.fillStyle=late(dd)?COL.red:COL.sec;x.fillText(fitT(x,(late(dd)?TR("Late, due ","Просрочено, срок ",lang):TR("Fix by ","Исправить до ",lang))+fmt(dd.due,lang),W-480),48,y+118);
 if(L&&im)await planCrop(x,L,dd.x,dd.y,W-48-380,H-48-290,380,290,{pins:[dd]});x.font=`22px ${FONT}`;x.fillStyle=COL.sec;x.fillText(fitT(x,S.name,W-480),48,H-50);
 const b=await canvasBlob(c,"image/jpeg",.86);c.width=c.height=1;return new File([b],`${ref(dd)}.jpg`,{type:"image/jpeg"})}

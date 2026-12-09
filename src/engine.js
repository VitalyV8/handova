{
// ---------- automatic plan reading: walls from PDF vectors, rooms from names ----------
const BLOCKW=/^(a\.?n\.?t\.?|n\.?i\.?c\.?|not in (tender|contract|scope)|by others|existing|void|open to below|shaft|riser)$/i;
const ROOMW=/bed|bath|dress|kitchen|prep|living|dining|lobby|stor|office|gym|garden|balcon|terrace|pool|toilet|\bwc\b|powder|laundry|pantry|majlis|cinema|salon|lounge|study|closet|shower|sauna|\bspa\b|quarter|maid|driver|corridor|hall|foyer|entr|recep|library|\bbar\b|prayer|sleep|wardrobe|room|play|family|guest|master|kids|nanny|staff|utility|plant|lift|stair|deck|courtyard|jacuzzi|steam|massage|wine|cellar|media|games|ensuite|vestibule|gallery|studio|nursery|garage|parking|roof|kitchenette|cloak|meeting|board|reception|server|archive|print|copy|break|cafe|canteen|wellness|treatment|yoga|pilates|sitting|\bden\b|loft|attic|mezzanine|porch|veranda|patio|outdoor|indoor|lounge|bbq|majles|diwan|toilet|\bloo\b|\bw\.?c\b|\blav\b|showroom|retail|shop|store|warehouse|workshop|plant|riser|shaft|lobby/i;
const PAPER=[[1189,"A0"],[841,"A1"],[594,"A2"],[420,"A3"],[297,"A4"]];

// Read the PDF drawing commands and keep what looks like walls.
async function readVectors(page,lib,T0,oc){
 const ol=await page.getOperatorList();const O=lib.OPS;
 const items=[];let T=T0.slice();const st=[];
 // CAD layers (optional content): the name of the layer each item is drawn on
 const lys=[];const layer=()=>{for(let i=lys.length-1;i>=0;i--)if(lys[i])return lys[i];return null};
 const bz=(q,t)=>{const u=1-t;return[u*u*u*q[0][0]+3*u*u*t*q[1][0]+3*u*t*t*q[2][0]+t*t*t*q[3][0],u*u*u*q[0][1]+3*u*u*t*q[1][1]+3*u*t*t*q[2][1]+t*t*t*q[3][1]]};
 // curves become short straight pieces, so curved walls keep their shape
 const flat=(sub,q)=>{const L=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])+Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1])+Math.hypot(q[3][0]-q[2][0],q[3][1]-q[2][1]);const n=Math.max(1,Math.min(24,Math.ceil(L/2.5)));for(let t=1;t<=n;t++)sub.push(t===n?q[3]:bz(q,t/n));sub.c=1};
 let lw=1,sc=[0,0,0],fc=[0,0,0],dash=false,pat=false,path=[],sub=null,run=[],arcs=[];
 const endRun=()=>{if(run.length)arcs.push(run);run=[]};
 const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
 const ap=(x,y)=>[T[0]*x+T[2]*y+T[4],T[1]*x+T[3]*y+T[5]];
 const hex=h=>{if(typeof h!=="string"||h[0]!=="#")return null;return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]};
 const rgb=a=>a.length===1?[a[0],a[0],a[0]]:a.length===3?a.slice():a.length===4?[255*(1-Math.min(1,a[0]/255+a[3]/255)),255*(1-Math.min(1,a[1]/255+a[3]/255)),255*(1-Math.min(1,a[2]/255+a[3]/255))]:null;
 const color=args=>{if(typeof args[0]==="string")return hex(args[0]);return rgb(Array.from(args))};
 const emit=(kind)=>{if(sub&&sub.length)path.push(sub);sub=null;if(!path.length)return;
  endRun();const s=Math.sqrt(Math.abs(T[0]*T[3]-T[1]*T[2]));items.push({k:kind,w:lw*s,c:kind==="f"?fc:sc,d:dash,p:pat,path,arcs:arcs.length?arcs:null,ly:layer()});path=[];arcs=[]};
 const fn=ol.fnArray,ar=ol.argsArray;
 for(let i=0;i<fn.length;i++){const f=fn[i],a=ar[i];
  switch(f){
   case O.save:st.push([T,lw,sc,fc,dash,pat]);break;
   case O.restore:if(st.length)[T,lw,sc,fc,dash,pat]=st.pop();break;
   case O.transform:T=mul(T,a);break;
   case O.paintFormXObjectBegin:st.push([T,lw,sc,fc,dash,pat]);if(a[0])T=mul(T,a[0]);break;
   case O.paintFormXObjectEnd:if(st.length)[T,lw,sc,fc,dash,pat]=st.pop();break;
   case O.setLineWidth:lw=a[0];break;
   case O.beginMarkedContentProps:{let n=null;if(a&&a[0]==="OC"&&a[1]&&oc){const id=a[1].id||(a[1].ids&&a[1].ids[0]);n=id&&oc[id]||null}lys.push(n);break}
   case O.beginMarkedContent:lys.push(null);break;
   case O.endMarkedContent:lys.pop();break;
   case O.setDash:dash=!!(a[0]&&a[0].length&&a[0].some(v=>v>0));break;
   case O.setGState:for(const [k,v] of a[0]){if(k==="LW")lw=v;if(k==="D")dash=!!(v&&v[0]&&v[0].length)}break;
   case O.setStrokeRGBColor:case O.setStrokeGray:case O.setStrokeCMYKColor:case O.setStrokeColor:{const c=color(a);if(c){sc=c}break}
   case O.setFillRGBColor:case O.setFillGray:case O.setFillCMYKColor:case O.setFillColor:{const c=color(a);if(c){fc=c;pat=false}break}
   case O.setFillColorN:{const c=a&&a[0]==="TilingPattern"||a&&a[0]==="Shading"?null:color(a);if(c){fc=c;pat=false}else pat=true;break}
   case O.setStrokeColorN:{const c=color(a);if(c)sc=c;break}
   case O.constructPath:{const ops=a[0],args=a[1];let j=0;
    for(const op of ops){
     if(op!==O.curveTo&&op!==O.curveTo2&&op!==O.curveTo3)endRun();
     if(op===O.rectangle){const x=args[j++],y=args[j++],w=args[j++],h=args[j++];if(sub&&sub.length)path.push(sub);path.push([ap(x,y),ap(x+w,y),ap(x+w,y+h),ap(x,y+h),ap(x,y)]);sub=null}
     else if(op===O.moveTo){if(sub&&sub.length)path.push(sub);sub=[ap(args[j++],args[j++])]}
     else if(op===O.lineTo){if(!sub)sub=[];sub.push(ap(args[j++],args[j++]))}
     else if(op===O.curveTo){if(!sub)sub=[];const p0=sub[sub.length-1],c1=ap(args[j],args[j+1]),c2=ap(args[j+2],args[j+3]),p3=ap(args[j+4],args[j+5]);j+=6;if(p0){const q=[p0,c1,c2,p3];run.push(q);flat(sub,q)}else sub.push(p3)}
     else if(op===O.curveTo2||op===O.curveTo3){if(!sub)sub=[];const p0=sub[sub.length-1],c=ap(args[j],args[j+1]),p3=ap(args[j+2],args[j+3]);j+=4;if(p0){const q=op===O.curveTo2?[p0,p0,c,p3]:[p0,c,p3,p3];run.push(q);flat(sub,q)}else sub.push(p3)}
     else if(op===O.closePath){if(sub&&sub.length)sub.push(sub[0])}}
    break}
   case O.stroke:case O.closeStroke:emit("s");break;
   case O.fill:case O.eoFill:emit("f");break;
   case O.fillStroke:case O.eoFillStroke:case O.closeFillStroke:case O.closeEOFillStroke:{const keep=path.concat(sub&&sub.length?[sub]:[]);emit("f");path=keep;sub=null;emit("s");break}
   case O.endPath:path=[];sub=null;break;
  }}
 return items}

// ---- rooms the way a site team counts them ----
// zones inside a room (sleeping area, dressing room, the bathroom of a bedroom suite) are part of that room,
// an unnamed space behind a door of one room belongs to it, other unnamed spaces become corridors,
// and where two rooms meet without a wall the border is one straight line from wall to wall
const ZONE_RE=/^(sleeping( area| zone)?|sleep|dressing( room| area)?|walk[- ]?in( wardrobe| closet| robe)?|wardrobe|closet|robe|store|bath ?room|bath|ensuite|en[- ]suite|shower( room| area)?|wc|w\.?c\.?|toilet|powder( room)?|vanity|study( area)?|seating( area)?|reading( area| nook)?|nook|alcove|спальная зона|зона сна|гардероб(ная)?|ванная( комната)?|санузел|с\/у|душ(евая)?|туалет|кладовая)( \d+)?$/i;
const WETZ_RE=/^(shower( room| area)?|wc|w\.?c\.?|toilet|bath|vanity|powder( room)?|душ(евая)?|туалет)( \d+)?$/i;
const OWNER_RE=/bed ?room|suite|master|guest|living|lounge|family|salon|office|study|gym|nursery|kids|child|спальн|гостин|кабинет|детск|комнат/i;
const WETOWNER_RE=/bath|spa|ensuite|shower|ванн|сануз/i;
const CORR_RE=/corridor|passage|gallery|коридор|проход|галерея/i;
function organize(G,seeds,reg){const{m,W,H,mmPx,D,out,dm}=G;const N=W*H;const pa=mm2=>mmPx?mm2/(mmPx*mmPx):N*mm2/4e8;const px=mm=>mmPx?mm/mmPx:mm/40;
 const real=new Map();for(const s of seeds)if(!s.block&&s.i>=0)real.set(s.v,s);
 const q=new Int32Array(N);
 splitAtOpenings(G,seeds,reg);
 // 1. every unnamed free space gets an id of its own
 const U=new Map();let nu=0;
 for(let s0=0;s0<N;s0++){if(reg[s0]||m[s0]||out[s0])continue;const id=2e6+(++nu);let h=0,t=0;q[t++]=s0;reg[s0]=id;let dmax=0,bi=s0;
  while(h<t){const i=q[h++],x=i%W;if(D[i]>dmax&&D[i]<1e8){dmax=D[i];bi=i}let j;
   j=i-1;if(x>0&&!reg[j]&&!m[j]&&!out[j]){reg[j]=id;q[t++]=j}j=i+1;if(x<W-1&&!reg[j]&&!m[j]&&!out[j]){reg[j]=id;q[t++]=j}
   j=i-W;if(j>=0&&!reg[j]&&!m[j]&&!out[j]){reg[j]=id;q[t++]=j}j=i+W;if(j<N&&!reg[j]&&!m[j]&&!out[j]){reg[j]=id;q[t++]=j}}
  U.set(id,{area:t,dmax,bi})}
 const virt=new Map();for(let i=0;i<N;i++){const v=reg[i];if(v>=1e6&&v<2e6){const o=virt.get(v);if(o){o.area++;if(D[i]>o.dmax&&D[i]<1e8){o.dmax=D[i];o.bi=i}}else virt.set(v,{area:1,bi:i,dmax:D[i]<1e8?D[i]:0})}}
 // a quick table of what each id is: 1 named room, 2 unnamed space, 3 far open area
 const kind=new Uint8Array(2e6+nu+2);for(const[v]of real)kind[v]=1;for(const[v]of U)kind[v]=2;for(const[v]of virt)kind[v]=3;
 const isUn=v=>v>0&&v<kind.length&&kind[v]>1;const isArea=v=>v>0&&v<kind.length&&kind[v]>0;
 // 2. which areas touch: openly, or across a door
 const op=new Map(),dr=new Map();const addT=(M,a,b,w)=>{let L=M.get(a);if(!L)M.set(a,L=new Map());L.set(b,(L.get(b)||0)+w);L=M.get(b);if(!L)M.set(b,L=new Map());L.set(a,(L.get(a)||0)+w)};
 for(let i=0;i<N;i++){const a=reg[i];if(a<=0||a>=kind.length||!kind[a])continue;const x=i%W;
  if(x<W-1){const b=reg[i+1];if(b!==a&&b>0&&b<kind.length&&kind[b])addT(op,a,b,1)}
  if(i+W<N){const b=reg[i+W];if(b!==a&&b>0&&b<kind.length&&kind[b])addT(op,a,b,1)}}
 // across a door: from the room on one side of a door line to the room on the other
 if(dm)for(let j=0;j<N;j++){if(!dm[j])continue;const x=j%W,y=(j/W)|0;
  for(let d=0;d<4;d++){const dx=d===0?1:d===1?-1:0,dy=d===2?1:d===3?-1:0;const xb=x-dx,yb=y-dy;if(xb<0||yb<0||xb>=W||yb>=H)continue;const ib=yb*W+xb;if(dm[ib])continue;const a=reg[ib];if(!isArea(a))continue;
   for(let k=1;k<=6;k++){const x2=x+dx*k,y2=y+dy*k;if(x2<0||y2<0||x2>=W||y2>=H)break;const j2=y2*W+x2;if(dm[j2])continue;if(m[j2]||out[j2])break;const c=reg[j2];if(c!==a&&isArea(c))addT(dr,a,c,1);break}}}
 const nbAll=v=>{const r=new Map();for(const M of[op,dr]){const L=M.get(v);if(L)for(const[o,w]of L)r.set(o,(r.get(o)||0)+w*(M===dr?3:1))}return r};
 const tm=[performance.now()];
 // 3. joining
 const par=new Map();const find=v=>{let r=v;while(par.has(r))r=par.get(r);let c=v;while(par.has(c)&&par.get(c)!==r){const n=par.get(c);par.set(c,r);c=n}return r};
 const join=(a,b)=>{const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb)};
 const nameOf=v=>real.has(v)?String(real.get(v).t||"").trim():"";const isZone=v=>real.has(v)&&ZONE_RE.test(nameOf(v));
 const canOwn=(z,o)=>{if(!real.has(o)||isZone(o))return false;const t=nameOf(o);return OWNER_RE.test(t)||WETZ_RE.test(nameOf(z))&&WETOWNER_RE.test(t)};
 const merged=new Set();
 // zones join the room they open into. Repeated, so a shower off a bathroom off a bedroom ends up in the bedroom
 for(let pass=0;pass<5;pass++){let ch=false;
  for(const[v]of real){if(!isZone(v)||find(v)!==v)continue;const cand=new Map();
   for(const[o,w]of nbAll(v)){const r=find(o);if(r!==v&&canOwn(v,r))cand.set(r,(cand.get(r)||0)+w)}
   let best=0,bw=0;for(const[r,w]of cand)if(w>bw){bw=w;best=r}if(best){join(v,best);merged.add(best);ch=true}}
  if(!ch)break}
 // far open areas that run into each other are one space, and so is a wide unnamed space open to one.
 // A corridor that opens onto such an area stays a corridor
 const wideU=new Set();{const hs=new Map();for(const[u,o]of U)if(o.dmax*2>px(3500)&&op.has(u)&&[...op.get(u).keys()].some(x=>virt.has(x)))hs.set(u,new Int32Array(512));
  if(hs.size)for(let i=0;i<N;i++){const h_=hs.get(reg[i]);if(h_&&D[i]<1e8)h_[Math.min(511,Math.round(D[i]))]++}
  for(const[u,h_]of hs){let tot=0;for(const x of h_)tot+=x;let acc=0;for(let d=0;d<512;d++){acc+=h_[d];if(acc>=tot*.8){if(2.5*d>px(3500))wideU.add(u);break}}}}
 for(const[u]of virt){const L=op.get(u);if(L)for(const[o,w]of L)if((virt.has(o)||wideU.has(o))&&w>=px(600))join(u,o)}
 // one space, one room: a part of a room named on its own (a salon in a bathroom, a garden in a lobby, a bar by a lounge) with
 // no wall, door or opening between it and the room is part of that room, called by both names. Two main rooms in one open
 // space (an office and a dining area) stay two rooms. A zone name (sleeping area, dressing room) is left out as before,
 // and corridors stay corridors.
 // Two areas are one space when the way between their middles is wide (3 m or more, and about as wide as the narrower area)
 // and does not cross an opening in a straight wall. A narrower passage is an opening between two rooms
 // a name for a part of a room rather than a room: its last word (before "area", "zone" or a number) is one of these
 const SEC_W=new Set(["garden","seating","bar","salon","nook","alcove","niche","corner","display","planter","feature","reading"]);
 const secName=t=>{const w=t.toLowerCase().replace(/[^a-zа-яё ]/g," ").split(/\s+/).filter(x=>x&&!/^(area|zone|space)$/.test(x));return w.length>0&&SEC_W.has(w[w.length-1])};
 const KB=4194304,vis=new Int32Array(N),cutm=new Int32Array(N);let stp=0;const wnear=G.wsegs&&G.wsegs.length?wallNear(G):null;
 if(typeof dbg!=="undefined")dbg.space=[];
 const spaceJoin=(cand,skipReal)=>{if(cand.size<2)return;
  const rootOf=new Int32Array(kind.length);for(let v=1;v<kind.length;v++)if(kind[v])rootOf[v]=find(v);
  const rt=j=>{const v=reg[j];return v>0&&v<kind.length&&kind[v]?rootOf[v]:0};
  const size=new Map(),box=new Map();for(let i=0;i<N;i++){const r=rt(i);if(!r||!cand.has(r))continue;size.set(r,(size.get(r)||0)+1);const x=i%W,y=(i/W)|0;const b=box.get(r);if(!b)box.set(r,[x,y,x,y]);else{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}}
  // the middle of each area: from its name (or its widest spot) uphill in clearance, inside the area
  const top=new Map();for(const[r,o]of cand){let i=o.i;if(i==null||i<0||rt(i)!==r){top.set(r,-1);continue}
   for(let st=0;st<4000;st++){const x=i%W,y=(i/W)|0;let bj=-1,bv=D[i];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const j=yy*W+xx;if(D[j]>bv&&D[j]<1e8&&rt(j)===r){bv=D[j];bj=j}}if(bj<0)break;i=bj}top.set(r,i)}
  const touch=new Map();for(const[a,L]of op){const ra=rootOf[a];if(!cand.has(ra))continue;for(const[b,w]of L){const rb=rootOf[b];if(rb<=ra||!cand.has(rb))continue;if(skipReal&&real.has(ra)&&real.has(rb))continue;const k=ra*KB+rb;touch.set(k,(touch.get(k)||0)+w)}}
  // widest path between the two middles: grow from one middle, widest spots first, until the other is reached.
  // The narrowest spot passed on the way is the narrowest place between the two areas
  const hk=[],hv=[];let hn=0;const hpush=(k,v)=>{let i=hn++;while(i>0){const p=(i-1)>>1;if(hk[p]>=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v};
  const hpop=()=>{const v=hv[0];const k=hk[--hn],vv=hv[hn];let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]>hk[c])c++;if(hk[c]<=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=vv;return v};
  const same=(a,b)=>{const ia=top.get(a),ib=top.get(b);if(ia<0||ib<0)return{why:"no middle"};stp++;
   const inU=j=>{const r=rt(j);return r===a||r===b};
   if(wnear){const A=box.get(a),B=box.get(b);const x0=Math.min(A[0],B[0]),y0=Math.min(A[1],B[1]),x1=Math.max(A[2],B[2]),y1=Math.max(A[3],B[3]);const sg=G.wsegs,minFace=px(900),maxL=Math.round(px(6000));
    for(const q of wnear(x0,y0,x1,y1)){const X1=sg[q],Y1=sg[q+1],X2=sg[q+2],Y2=sg[q+3];const L=Math.hypot(X2-X1,Y2-Y1);if(L<minFace)continue;
     for(const[ex,ey,dx,dy]of[[X2,Y2,(X2-X1)/L,(Y2-Y1)/L],[X1,Y1,(X1-X2)/L,(Y1-Y2)/L]]){const w=wallLine(G,ex,ey,dx,dy,inU,maxL,wnear);if(w&&w.bridge&&w.len>=px(500))for(const j of w.pix)cutm[j]=stp}}}
   hn=0;let bott=D[ia];vis[ia]=stp;hpush(D[ia],ia);let got=false;
   while(hn){const k0=hk[0];const i=hpop();if(k0<bott)bott=k0;if(i===ib){got=true;break}const x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||vis[j]===stp||cutm[j]===stp||D[j]>1e8||!inU(j))continue;vis[j]=stp;hpush(D[j],j)}}
   const r={pa:D[ia],pb:D[ib],bott:got?bott:0,sa:size.get(a)||0,sb:size.get(b)||0};
   // one space: the way between them is at least 3 m wide and about as wide as the narrower of them, and neither is a small room
   r.why=!got?"opening in a wall":bott<px(1500)||bott<.75*Math.min(r.pa,r.pb)?"narrow passage":Math.min(r.sa,r.sb)<pa(10e6)?"small room":"";return r};
  const mm=v=>Math.round(v*(mmPx||40))/1000,m2=n=>Math.round(n*(mmPx||40)*(mmPx||40)/1e5)/10;
  // a main room (office, dining, bathroom) as against a part of one (a salon, a bar, a garden, a sleeping zone)
  const prim=r=>real.has(r)&&!isZone(r)&&!secName(nameOf(r).split(" · ")[0]);
  const edges=[];for(const[k,w]of[...touch].sort((x,y)=>y[1]-x[1])){const a=Math.floor(k/KB),b=k%KB;if(w<px(800)||prim(a)&&prim(b))continue;const r=same(a,b);const ok=!r.why;
   if(typeof dbg!=="undefined")dbg.space.push({a:nameOf(a)||cand.get(a).t||a,b:nameOf(b)||cand.get(b).t||b,w:mm(w),pa:mm(r.pa||0),pb:mm(r.pb||0),bott:mm(r.bott||0),sa:m2(r.sa||0),sb:m2(r.sb||0),ok,why:r.why});if(ok)edges.push([a,b,r.bott])}
  // an unnamed hall between two main rooms stays a room of its own
  const between=new Set();{const pn=new Map();for(const[a,b]of edges)for(const[x,y]of[[a,b],[b,a]])if(!real.has(x)&&prim(y)){let st=pn.get(x);if(!st)pn.set(x,st=new Set());st.add(y)}for(const[x,st]of pn)if(st.size>=2)between.add(x)}
  // each space keeps one main room at most: a part joins the main room it opens into most widely
  const gp=new Map(),np=new Map();const gf=v=>{let r=v;while(gp.has(r))r=gp.get(r);return r};for(const r of cand.keys())np.set(r,prim(r)?1:0);
  for(const[a,b]of edges.sort((x,y)=>y[2]-x[2])){if(between.has(a)||between.has(b))continue;const ga=gf(a),gb=gf(b);if(ga===gb||np.get(ga)+np.get(gb)>1)continue;gp.set(ga,gb);np.set(gb,np.get(ga)+np.get(gb))}
  const groups=new Map();for(const r of cand.keys()){const g=gf(r);let l=groups.get(g);if(!l)groups.set(g,l=[]);l.push(r)}
  for(const mem of groups.values()){if(mem.length<2)continue;const reals=mem.filter(r=>real.has(r));if(!reals.length)continue;
   const z=r=>isZone(r)?1:0,sec=r=>prim(r)?0:1;reals.sort((x,y)=>z(x)-z(y)||sec(x)-sec(y)||(size.get(y)||0)-(size.get(x)||0));
   const P=reals[0],main=!isZone(P);const names=[];
   for(const r of reals){if(main&&isZone(r))continue;for(const t of nameOf(r).split(" · ")){const lo=t.toLowerCase();if(names.some(n=>n.toLowerCase().includes(lo)))continue;
     const k=names.findIndex(n=>lo.includes(n.toLowerCase()));if(k>=0){names[k]=t;for(let j=names.length-1;j>k;j--)if(lo.includes(names[j].toLowerCase()))names.splice(j,1)}else names.push(t)}}
   const s=real.get(P);s.t=names.join(" · ");s.contd=1;merged.add(P);
   for(const r of mem)if(r!==P)par.set(r,P)}};
 {const c=new Map();for(const[v,s]of real)if(find(v)===v&&!CORR_RE.test(nameOf(v)))c.set(v,{i:s.i});spaceJoin(c,false)}
 const cl=new Map();
 for(const M of[U,virt])for(const[u,o]of M){const r=find(u);let c=cl.get(r);if(!c)cl.set(r,c={area:0,dmax:0,bi:o.bi,rooms:new Map(),open:new Map(),doors:new Set(),mem:[]});
  c.mem.push(u);c.area+=o.area;if(o.dmax>c.dmax){c.dmax=o.dmax;c.bi=o.bi}
  for(const[x,w]of nbAll(u)){const f=find(x);if(real.has(f))c.rooms.set(f,(c.rooms.get(f)||0)+w)}
  const Lo=op.get(u);if(Lo)for(const[x,w]of Lo){const f=find(x);if(real.has(f))c.open.set(f,(c.open.get(f)||0)+w)}
  const Ld=dr.get(u);if(Ld)for(const[x]of Ld){const f=find(x);if(real.has(f))c.doors.add(f)}}
 // an unnamed space that opens into one room only (a WC alcove, a lobby inside a suite) is part of that room,
 // and so is a narrow or tiny leftover strip with no door of its own (the edge along a pool, a corner by the glass)
 const smallU=pa(25e6),minCorr=pa(4e6);
 const share=new Set();
 // the rest of a corridor that has its name written somewhere along it is part of that corridor
 for(const[r,c]of cl){if(find(r)!==r)continue;let best=0,bw=0;for(const[o,w]of c.open)if(w>bw&&w>=px(800)&&CORR_RE.test(nameOf(o))){bw=w;best=o}if(best){join(r,best);merged.add(find(best));real.get(find(best)).contd=1}}
 for(const[r,c]of cl){if(find(r)!==r)continue;
  if(c.rooms.size===1&&c.area<=(c.open.size?smallU:pa(10e6))){
   // a lobby with only a door into that room stands outside it: it goes with the corridor it opens from
   if(!c.open.size){let host=0;for(const u of c.mem)for(const M2 of[dr,op]){const L=M2.get(u);if(L)for(const[x]of L){if(!isUn(x))continue;const f=find(x);if(f===find(r))continue;const h=cl.get(f);if(h&&h.rooms.size>=2)host=f}}
    if(host){join(r,host);continue}}
   const o=[...c.rooms.keys()][0];join(r,o);merged.add(find(o));continue}
  // open floor left between named areas, with no door of its own: each bit goes to the area next to it
  if(!c.doors.size&&c.open.size&&(2*c.dmax<=px(1500)||c.area<=smallU))share.add(r)}
 // a small unnamed space whose only way out is through a bit that went to one room (the swing of its own door, drawn as an
 // arc that cuts it off) is part of that room too: a WC behind a door inside a bathroom
 // (several such bits that touch each other and that one room count as one)
 for(let pass=0;pass<4;pass++){let ch=0;const info=new Map();
  for(const[r,c]of cl){if(find(r)!==r||c.rooms.size||c.area>pa(10e6))continue;const rn=new Set(),un=new Set();
   for(const u of c.mem)for(const[x]of nbAll(u)){const f=find(x);if(f===r)continue;if(real.has(f))rn.add(f);else un.add(f)}info.set(r,{rn,un})}
  for(const[r,{rn,un}]of info){if(find(r)!==r||rn.size!==1)continue;const o=[...rn][0];
   if([...un].every(f=>{const k=info.get(f);return k&&[...k.rn].every(x=>x===o)})){join(r,o);merged.add(find(o));ch++}}
  if(!ch)break}
 // the rest: spaces between rooms. A long narrow one with doors is a corridor, a compact one with doors a hall
 const synth=[];
 if(typeof dbg!=="undefined")dbg.cl=[...cl].map(([r,c])=>({r,root:find(r),x:c.bi%W,y:(c.bi/W)|0,area:c.area,wid:2*c.dmax,rooms:[...c.rooms].map(([v,w])=>[nameOf(v)||v,w]),open:[...c.open].map(([v,w])=>[nameOf(v)||v,w]),doors:[...c.doors].map(v=>nameOf(v)||v)}));
 // the width of each unnamed space that may become a room: most of it, so an opening at one end does not make it wide
 const w80=new Map();{const want=new Set();for(const[r,c]of cl)if(find(r)===r&&c.area>=minCorr&&c.rooms.size)want.add(r);const hs=new Map();for(const r of want)hs.set(r,new Int32Array(512));
  if(want.size)for(let i=0;i<N;i++){const v=reg[i];if(!isUn(v))continue;const r=find(v);const h_=hs.get(r);if(h_&&D[i]<1e8)h_[Math.min(511,Math.round(D[i]))]++}
  for(const[r,h_]of hs){let tot=0;for(const x of h_)tot+=x;let acc=0;for(let d=0;d<512;d++){acc+=h_[d];if(acc>=tot*.8){w80.set(r,d);break}}}}
 // a space too narrow to walk through (a gap between two walls) is not a room
 for(const[r,c]of cl){if(find(r)!==r||c.area<minCorr||!c.rooms.size||2*c.dmax<px(800))continue;const w2=Math.max(1,2*c.dmax),wn=w80.has(r)?2.5*w80.get(r):w2;const lng=c.area/(w2*w2)>2.5,narrow=Math.min(w2,wn)<=px(3500);
  const hall=c.area<=pa(80e6)&&(c.rooms.size>=2||c.open.size>=1&&c.area>=pa(15e6));
  const t=lng&&narrow?T("Corridor","Коридор"):hall?T("Hall","Холл"):T("Unnamed area","Без названия");synth.push({t,v:r,i:c.bi,x:c.bi%W,y:(c.bi/W)|0,synth:1,corr:lng&&narrow?1:0})}
 // a small closed space with no name, reached only through a door from an unnamed space (a WC off a hall): a room of its own.
 // Its name is a guess, so it is marked for a look
 for(const[r,c]of cl){if(find(r)!==r||c.rooms.size||c.open.size||c.area<pa(1.2e6)||c.area>pa(8e6)||2*c.dmax<px(800))continue;
  let door=false,openU=false;const via=new Set();for(const u of c.mem){const Ld=dr.get(u);if(Ld)for(const[x]of Ld)if(find(x)!==r){door=true;if(!real.has(find(x)))via.add(find(x))}const Lo=op.get(u);if(Lo)for(const[x]of Lo)if(find(x)!==r)openU=true}
  if(!door||openU)continue;synth.push({t:T("WC","Санузел"),v:r,i:c.bi,x:c.bi%W,y:(c.bi/W)|0,synth:1,guess:1,corr:0,via})}
 // a bit left in a space that is not a room (a gap too narrow to walk, joined to it by chance) that has a door into one
 // named room only and touches no other room: it is part of that room (a WC nook behind its own door in a bathroom)
 {const claimed=new Set(synth.map(o=>o.v));const mv=new Map();
  for(const[r,c]of cl){const f=find(r);if(real.has(f)||claimed.has(f)||f===r||c.rooms.size!==1||c.area<pa(.3e6)||2*c.dmax<px(500))continue;const[[v]]=[...c.rooms];if(!real.has(v)||!c.doors.has(v))continue;
   for(const u of c.mem)mv.set(u,v);mv.set(r,v)}
  if(mv.size){for(let i=0;i<N;i++){const t=mv.get(reg[i]);if(t)reg[i]=t}if(typeof dbg!=="undefined")dbg.nookMv=[...mv].map(([r,v])=>[r,nameOf(v)])}}
 // such a room entered only from a hall is part of the hall (a WC or a closet off it); off a corridor it stays a room
 // (through a small unnamed bit in between, such as the floor its door swings over)
 const hallOf=h=>{if(synth.some(o=>o.v===h&&!o.guess))return h;const c=cl.get(h);if(!c||c.area>pa(3e6))return 0;const t=new Set();for(const u of c.mem)for(const M2 of[op,dr]){const L=M2.get(u);if(L)for(const[x]of L){const f=find(x);if(f!==h)t.add(f)}}
  const hs_=[...t].filter(f=>synth.some(o=>o.v===f&&!o.guess));return hs_.length===1?hs_[0]:0};
 for(let k=synth.length-1;k>=0;k--){const s_=synth[k];if(!s_.via||s_.via.size!==1)continue;const h=hallOf([...s_.via][0]);const hs=h&&synth.find(o=>o.v===h&&!o.guess);if(hs&&!hs.corr){join(s_.v,h);join([...s_.via][0],h);synth.splice(k,1)}}
 // an unnamed hall open to named areas is part of their space
 {const c=new Map();for(const[v,s]of real)if(find(v)===v&&!CORR_RE.test(nameOf(v)))c.set(v,{i:s.i});for(const s of synth)if(!s.corr)c.set(s.v,{i:s.i,t:s.t});spaceJoin(c,true);
  for(let k=synth.length-1;k>=0;k--)if(find(synth[k].v)!==synth[k].v)synth.splice(k,1)}
 const keepV=new Set([...[...real.keys()].filter(v=>find(v)===v),...synth.map(s=>s.v)]);
 // 4. one label per pixel; door lines between parts of one room are filled so the room is one piece
 // a space shared out goes to its neighbours, together with anything joined to it
 for(let i=0;i<N;i++){const v=reg[i];if(v>0&&isArea(v)){const r=find(v);if(share.has(r)&&!keepV.has(r)){reg[i]=-1;continue}reg[i]=keepV.has(r)?r:0}}
 if(share.size){let Q=[];const nbs=i=>{const x=i%W;return[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]};
  const first=[];for(let i=0;i<N;i++){if(reg[i]!==-1)continue;for(const j of nbs(i))if(j>=0&&j<N&&keepV.has(reg[j])){first.push(i,reg[j]);break}}
  for(let k=0;k<first.length;k+=2){reg[first[k]]=first[k+1];Q.push(first[k])}
  while(Q.length){const nq=[];const add=[];for(const i of Q)for(const j of nbs(i))if(j>=0&&j<N&&reg[j]===-1){reg[j]=-2;add.push(j,reg[i])}for(let k=0;k<add.length;k+=2){reg[add[k]]=add[k+1];nq.push(add[k])}Q=nq}
  for(let i=0;i<N;i++)if(reg[i]<0)reg[i]=0}
 if(dm)for(let i=0;i<N;i++){if(!dm[i]||reg[i])continue;const x=i%W,y=(i/W)|0;
  for(const[dx,dy]of[[1,0],[0,1]]){let a=0,b=0;for(let k=1;k<=6&&!a;k++){const xx=x-dx*k,yy=y-dy*k;if(xx<0||yy<0)break;const j=yy*W+xx;if(dm[j])continue;a=reg[j];break}
   for(let k=1;k<=6&&!b;k++){const xx=x+dx*k,yy=y+dy*k;if(xx>=W||yy>=H)break;const j=yy*W+xx;if(dm[j])continue;b=reg[j];break}
   if(a&&a===b&&keepV.has(a)){reg[i]=a;break}}}
 tm.push(performance.now());
 // 5. straight borders where two rooms meet without a wall
 const lists=new Map();{const ix=new Int32Array(kind.length).fill(-1);const ids=[...keepV];ids.forEach((v,k)=>{if(v<kind.length)ix[v]=k});const cnt=new Int32Array(ids.length);
  for(let i=0;i<N;i++){const v=reg[i];if(v>0&&v<kind.length&&ix[v]>=0)cnt[ix[v]]++}const arr=ids.map((_,k)=>new Int32Array(cnt[k]));cnt.fill(0);
  for(let i=0;i<N;i++){const v=reg[i];if(v>0&&v<kind.length){const k=ix[v];if(k>=0)arr[k][cnt[k]++]=i}}ids.forEach((v,k)=>{if(arr[k].length)lists.set(v,arr[k])})}
 const pairs=new Map();const pr_=(v,b)=>{const k=v<b?v*KB+b:b*KB+v;pairs.set(k,(pairs.get(k)||0)+1)};
 for(let i=0;i<N;i++){const v=reg[i];if(v<=0)continue;if(i%W<W-1){const b=reg[i+1];if(b!==v&&b>0)pr_(v,b)}if(i+W<N){const b=reg[i+W];if(b!==v&&b>0)pr_(v,b)}}
 if(typeof dbg!=="undefined")dbg.nm=nameOf;
 const order=[...pairs.entries()].filter(e=>e[1]>=8&&keepV.has(Math.floor(e[0]/KB))&&keepV.has(e[0]%KB)).sort((a,b)=>b[1]-a[1]);const mk=new Int32Array(N);const ref=v=>real.has(v)?real.get(v).i:-1;
 for(const[k]of order){const a=Math.floor(k/KB),b=k%KB;const t0=performance.now();straightBorder(G,reg,lists,a,b,ref(a),ref(b),mk);if(typeof dbg!=="undefined"&&dbg.sb&&dbg.sb.length){const e=dbg.sb[dbg.sb.length-1];if(e.a===a&&e.b===b)e.ms=Math.round(performance.now()-t0);else dbg.sb.push({a,b,ms:Math.round(performance.now()-t0),early:1})}}
 tm.push(performance.now());
 tm.push(performance.now());
 // 5b. a room ends at its walls: a gap too narrow to walk (about half a metre or less) that runs on for more than 60 cm from
 // the room's floor is not part of it. That is a dead-end slot (along the glass under a wall that stops short of it), or a long
 // thin gap between two walls that leads to a pocket on the far side (the pocket then falls away as a stray bit).
 // A narrow strip with the same floor on both ends (behind a column) stays
 {const t=px(260),lim=Math.max(3,Math.round(px(600)));const fc=new Int32Array(N);let nf=0;const kf=new Uint8Array(kind.length);for(const v of keepV)if(v<kind.length)kf[v]=1;const kv=v=>v>0&&v<kind.length&&kf[v]===1;
  for(let s0=0;s0<N;s0++){if(fc[s0])continue;const d0=D[s0];if(!(d0>=t)||d0>1e8)continue;const v=reg[s0];if(!kv(v))continue;nf++;let h=0,tl=0;q[tl++]=s0;fc[s0]=nf;
   const add=j=>{if(!fc[j]&&reg[j]===v&&D[j]>=t&&D[j]<1e8){fc[j]=nf;q[tl++]=j}};
   while(h<tl){const i=q[h++],x=i%W;if(x>0)add(i-1);if(x<W-1)add(i+1);if(i>=W)add(i-W);if(i+W<N)add(i+W)}}
  const T1=performance.now();
  // the walk out from the floor starts at its edge
  const dist=new Int16Array(N).fill(-1),org=new Int32Array(N);let Q=[];for(let i=0;i<N;i++)if(fc[i]){dist[i]=0;org[i]=fc[i];const x=i%W;if(x>0&&!fc[i-1]||x<W-1&&!fc[i+1]||i>=W&&!fc[i-W]||i+W<N&&!fc[i+W])Q.push(i)}
  for(let d=1;d<=lim&&Q.length;d++){const nq=[];for(const i of Q){const v=reg[i],x=i%W,o=org[i];const add=j=>{if(dist[j]<0&&reg[j]===v){dist[j]=d;org[j]=o;nq.push(j)}};if(x>0)add(i-1);if(x<W-1)add(i+1);if(i>=W)add(i-W);if(i+W<N)add(i+W)}Q=nq}
  const T2=performance.now();const C=new Uint8Array(N),seedM=new Uint8Array(N);for(const s_ of real.values())if(s_.i>=0&&s_.i<N)seedM[s_.i]=1;const tm_=new Int32Array(N);let stamp=0;
  for(let s0=0;s0<N;s0++){const v=reg[s0];if(dist[s0]>=0||C[s0]||!kv(v))continue;const comp=[s0];C[s0]=1;let seed=false;
   const add=j=>{if(!C[j]&&reg[j]===v&&dist[j]<0){C[j]=1;comp.push(j)}};
   for(let h=0;h<comp.length;h++){const i=comp[h],x=i%W;if(seedM[i])seed=true;if(x>0)add(i-1);if(x<W-1)add(i+1);if(i>=W)add(i-W);if(i+W<N)add(i+W)}
   if(seed)continue;
   // where it meets the rest of the room: in one place it is a dead end; in two or more places of the same floor, a way round
   stamp++;const touch=[],orgs=[];for(const i of comp){const x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&reg[j]===v&&dist[j]>=0){touch.push(i);tm_[i]=stamp;if(!orgs.includes(org[j]))orgs.push(org[j]);break}}
   if(!touch.length)continue;let zones=0;stamp++;const zs=stamp;
   for(const i of touch){if(tm_[i]===zs)continue;zones++;if(zones>=2&&orgs.length===1)break;const st=[i];tm_[i]=zs;while(st.length){const k=st.pop(),x=k%W;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx;if(xx<0||xx>=W)continue;const j=k+dy*W+dx;if(j<0||j>=N)continue;if(tm_[j]===zs-1){tm_[j]=zs;st.push(j)}}}}
   if(orgs.length===1&&zones>=2)continue;
   for(const i of comp)reg[i]=0;if(typeof dbg!=="undefined")dbg.trimN=(dbg.trimN||0)+comp.length}
  if(typeof dbg!=="undefined")dbg.trimT=[Math.round(T1-tm[tm.length-1]),Math.round(T2-T1),Math.round(performance.now()-T2)]}
 tm.push(performance.now());
 // 6. each room is one piece: stray bits cut off from it go back to no room
 {const C=new Int32Array(N);let nc=0;const best=new Map();const sizes=[0];
  for(let s0=0;s0<N;s0++){const v=reg[s0];if(v<=0||C[s0]||!keepV.has(v))continue;nc++;let h=0,t=0;q[t++]=s0;C[s0]=nc;while(h<t){const i=q[h++],x=i%W;let j;
    j=i-1;if(x>0&&!C[j]&&reg[j]===v){C[j]=nc;q[t++]=j}j=i+1;if(x<W-1&&!C[j]&&reg[j]===v){C[j]=nc;q[t++]=j}j=i-W;if(j>=0&&!C[j]&&reg[j]===v){C[j]=nc;q[t++]=j}j=i+W;if(j<N&&!C[j]&&reg[j]===v){C[j]=nc;q[t++]=j}}
   sizes[nc]=t;const bb=best.get(v);if(!bb||t>sizes[bb])best.set(v,nc)}
  for(let i=0;i<N;i++){const v=reg[i];if(v>0&&C[i]&&C[i]!==best.get(v))reg[i]=0}
  const firstOf=new Map();for(let i=0;i<N;i++){const c=C[i];if(c&&!firstOf.has(c))firstOf.set(c,i)}
  for(const s of synth){const c=best.get(s.v);if(c&&firstOf.has(c)){const i=firstOf.get(c);s.i=i;s.x=i%W;s.y=(i/W)|0}}}
 tm.push(performance.now());
 // 7. doors: the floor a door swings over belongs to the room it opens into, up to the line where the leaf closes,
 // so the outline runs straight across the doorway and not along a leaf or arc drawn open
 if(G.swings&&G.swings.length){let nf=0;for(const[h,C,O,r]of G.swings){if(!(r>=2))continue;const uc=[(C[0]-h[0])/r,(C[1]-h[1])/r],uo=[(O[0]-h[0])/r,(O[1]-h[1])/r];
   // which side the leaf swings to, and the angle between closed and open
   const sw=Math.atan2(uc[0]*uo[1]-uc[1]*uo[0],uc[0]*uo[0]+uc[1]*uo[1]);if(Math.abs(sw)<.3||Math.abs(sw)>2.4)continue;
   const inS=(x,y)=>{const dx=x-h[0],dy=y-h[1];const d=Math.hypot(dx,dy);if(d>r+1.5)return-1;const a=Math.atan2(uc[0]*dy-uc[1]*dx,uc[0]*dx+uc[1]*dy);return sw>0?(a>=-.05&&a<=sw+.05?d:-1):(a<=.05&&a>=sw-.05?d:-1)};
   // the room it opens into: what lies just past the swing
   const vote=new Map();for(let k=1;k<12;k++){const a=sw*k/12;const ca=Math.cos(a),sa=Math.sin(a);const ux=uc[0]*ca-uc[1]*sa,uy=uc[0]*sa+uc[1]*ca;
     for(const f of[1.15,1.3,1.5]){const x=Math.round(h[0]+ux*r*f),y=Math.round(h[1]+uy*r*f);if(x<0||y<0||x>=W||y>=H)continue;const v=reg[y*W+x];if(v>0&&keepV.has(v))vote.set(v,(vote.get(v)||0)+1)}}
   let R=0,bv=0,tv=0;for(const[v,c]of vote){tv+=c;if(c>bv){bv=c;R=v}}if(!R||bv<6||bv<tv*.6)continue;
   const x0=Math.max(0,Math.floor(h[0]-r-2)),x1=Math.min(W-1,Math.ceil(h[0]+r+2)),y0=Math.max(0,Math.floor(h[1]-r-2)),y1=Math.min(H-1,Math.ceil(h[1]+r+2));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if(reg[i]===R||inS(x+.5,y+.5)<0)continue;
    // free floor, or the door's own lines, or a bit of floor another space took across the doorway
    if(reg[i]===0&&(!m[i]||dm&&dm[i])||reg[i]>0&&reg[i]!==R){reg[i]=R;nf++}}}
  if(typeof dbg!=="undefined")dbg.swingFill=nf}
 tm.push(performance.now());if(typeof dbg!=="undefined")dbg.tmOrg=tm.map((t,i)=>i?Math.round(t-tm[i-1]):0);
 return[...[...real.values()].filter(s=>keepV.has(s.v)).map(s=>{if(merged.has(s.v))s.merged=1;return s}),...synth]}
// wall segments found by area: returns near(x0,y0,x1,y1) -> indices into G.wsegs (grid made once per plan)
function wallNear(G){const sg=G.wsegs,CS=32;if(!G._wg){const g=new Map();for(let q=0;q<sg.length;q+=4){const c0=Math.floor(Math.min(sg[q],sg[q+2])/CS),c1=Math.floor(Math.max(sg[q],sg[q+2])/CS),r0=Math.floor(Math.min(sg[q+1],sg[q+3])/CS),r1=Math.floor(Math.max(sg[q+1],sg[q+3])/CS);
  for(let cx=c0;cx<=c1;cx++)for(let cy=r0;cy<=r1;cy++){const k=cy*4096+cx;let a=g.get(k);if(!a)g.set(k,a=[]);a.push(q)}}G._wg=g}
 return(x0,y0,x1,y1)=>{const o=new Set();for(let cx=Math.floor(x0/CS);cx<=Math.floor(x1/CS);cx++)for(let cy=Math.floor(y0/CS);cy<=Math.floor(y1/CS);cy++){const a=G._wg.get(cy*4096+cx);if(a)for(const q of a)o.add(q)}return o}}
// the line from the free end (ex,ey) of a wall face along (dx,dy) through pixels where inside(j) holds, up to the next wall.
// Returns {pix,len,stop,bridge}: bridge when the wall goes on in line beyond the far end (the line closes an opening in a straight wall)
function wallLine(G,ex,ey,dx,dy,inside,maxL,near){const{m,W,H,out,wsegs:sg,mmPx}=G;const pix=[];let entered=false,lastIn=0,stop=null;
 // only a free end of a wall carries on: where the face meets another wall running across (a T), it does not
 const cross=mmPx?450/mmPx:11;for(const q of near(ex-3,ey-3,ex+3,ey+3)){const a1=sg[q],b1=sg[q+1],a2=sg[q+2],b2=sg[q+3];const Lq=Math.hypot(a2-a1,b2-b1);if(Lq<cross)continue;const ux=(a2-a1)/Lq,uy=(b2-b1)/Lq;if(Math.abs(ux*dy-uy*dx)<.9)continue;
  const tp=(ex-a1)*ux+(ey-b1)*uy;if(tp<-2||tp>Lq+2)continue;if(Math.abs((ex-a1)*uy-(ey-b1)*ux)>Math.max(3,mmPx?250/mmPx:6))continue;if(tp>cross&&Lq-tp>cross)return null}
 for(let t=1;t<=maxL;t++){const x=Math.round(ex+dx*t),y=Math.round(ey+dy*t);if(x<0||y<0||x>=W||y>=H)return null;const j=y*W+x;
  if(inside(j)){entered=true;pix.push(j);lastIn=t;if(Math.abs(dx)>.05&&Math.abs(dy)>.05&&x+1<W)pix.push(j+1);continue}
  if(!entered){if(t>4)return null;continue}if(out[j]||m[j]){stop=[ex+dx*t,ey+dy*t];break}return{pix,len:lastIn,stop:null,bridge:false,other:j}}
 if(!stop)return null;
 for(let t=-2;t<=0;t++){const x=Math.round(ex+dx*t),y=Math.round(ey+dy*t);if(x<0||y<0||x>=W||y>=H)continue;const j=y*W+x;if(inside(j)){pix.push(j);if(x+1<W&&inside(j+1))pix.push(j+1);if(y+1<H&&inside(j+W))pix.push(j+W)}}
 let bridge=false;for(const q of near(stop[0]-6,stop[1]-6,stop[0]+6,stop[1]+6)){const a1=sg[q],b1=sg[q+1],a2=sg[q+2],b2=sg[q+3];const Lq=Math.hypot(a2-a1,b2-b1);if(Lq<3)continue;const ux=(a2-a1)/Lq,uy=(b2-b1)/Lq;
  if(Math.abs(ux*dy-uy*dx)>.05)continue;if(Math.abs((a1-ex)*dy-(b1-ey)*dx)>3)continue;if(Math.min(Math.hypot(a1-stop[0],b1-stop[1]),Math.hypot(a2-stop[0],b2-stop[1]))<=5){bridge=true;break}}
 return{pix,len:lastIn,stop,bridge}}
// 0. a named room that runs through an opening in a straight wall into a corridor beyond it (a kitchen open to a gallery)
// keeps its own side of the opening: the corridor part goes back to free space, to be found as a corridor
function splitAtOpenings(G,seeds,reg){const{W,H,mmPx,D,dm}=G;const N=W*H;if(!G.wsegs||!G.wsegs.length)return;const sg=G.wsegs;const px=mm=>mmPx?mm/mmPx:mm/40;const pa=mm2=>mmPx?mm2/(mmPx*mmPx):N*mm2/4e8;
 const near=wallNear(G);const ids=seeds.filter(s=>!s.block&&s.i>=0&&reg[s.i]===s.v);if(!ids.length)return;const maxV=Math.max(...ids.map(s=>s.v));
 const bb=new Int32Array((maxV+1)*4);for(let v=0;v<=maxV;v++){bb[v*4]=W;bb[v*4+1]=-1;bb[v*4+2]=H;bb[v*4+3]=-1}
 for(let i=0;i<N;i++){const v=reg[i];if(v<=0||v>maxV)continue;const x=i%W,y=(i/W)|0;const k=v*4;if(x<bb[k])bb[k]=x;if(x>bb[k+1])bb[k+1]=x;if(y<bb[k+2])bb[k+2]=y;if(y>bb[k+3])bb[k+3]=y}
 const mk=new Int32Array(N);let st=0;const stk=new Int32Array(N);const minFace=px(900),maxL=Math.round(px(14000)),minL=px(700);
 const nb4=(i,f)=>{const x=i%W;if(x>0)f(i-1);if(x<W-1)f(i+1);if(i>=W)f(i-W);if(i+W<N)f(i+W)};
 for(const s of ids){const v=s.v,k=v*4;if(bb[k+1]<0)continue;
  // every opening in a straight wall inside this room, closed at once
  const cut=new Set();
  for(const q of near(bb[k]-2,bb[k+2]-2,bb[k+1]+2,bb[k+3]+2)){const x1=sg[q],y1=sg[q+1],x2=sg[q+2],y2=sg[q+3];const L=Math.hypot(x2-x1,y2-y1);if(L<minFace)continue;
   for(const[ex,ey,dx,dy]of[[x2,y2,(x2-x1)/L,(y2-y1)/L],[x1,y1,(x1-x2)/L,(y1-y2)/L]]){const w=wallLine(G,ex,ey,dx,dy,j=>reg[j]===v,maxL,near);if(w&&w.bridge&&w.len>=minL)for(const j of w.pix)cut.add(j)}}
  if(!cut.size||cut.has(s.i))continue;
  // the room as seen from its name, with the openings closed
  st++;let sp=0;stk[sp++]=s.i;mk[s.i]=st;
  while(sp){const i=stk[--sp];nb4(i,j=>{if(mk[j]!==st&&reg[j]===v&&!cut.has(j)){mk[j]=st;stk[sp++]=j}})}
  // each part beyond an opening, together with the free space it runs into: if that is a corridor that leads on
  // (to a door or another room), the part goes back to free space and is found as a corridor with the rest
  const lab=st,x0=bb[k],x1_=bb[k+1],y0=bb[k+2],y1_=bb[k+3];const {m,out}=G;
  for(let y=y0;y<=y1_;y++)for(let x=x0;x<=x1_;x++){const i0=y*W+x;if(reg[i0]!==v||mk[i0]===lab||cut.has(i0))continue;
   st++;const ps=st;const part=[];let sp2=0;stk[sp2++]=i0;mk[i0]=ps;
   while(sp2){const i=stk[--sp2];part.push(i);nb4(i,j=>{if(reg[j]===v&&!cut.has(j)&&mk[j]!==ps){mk[j]=ps;stk[sp2++]=j}})}
   // free space counts only where it is no wider than a corridor: a hall beyond does not make the corridor wide
   const narrowFree=j=>reg[j]===0&&!m[j]&&!out[j]&&D[j]<=px(2000);
   let n=part.length,dmax=0,ways=0;const fr=[];for(const i of part){if(D[i]<1e8&&D[i]>dmax)dmax=D[i];nb4(i,j=>{if(mk[j]!==ps&&narrowFree(j)){mk[j]=ps;fr.push(j)}})}
   for(let h=0;h<fr.length&&fr.length<4e5;h++){const i=fr[h];n++;if(D[i]<1e8&&D[i]>dmax)dmax=D[i];nb4(i,j=>{if(mk[j]===ps)return;if(narrowFree(j)){mk[j]=ps;fr.push(j)}else if(reg[j]>0&&reg[j]!==v||dm&&dm[j])ways++})}
   for(const i of part)nb4(i,j=>{if(reg[j]>0&&reg[j]!==v||dm&&dm[j])ways++});
   // its width: most of it, so a bit of a wider space caught at one end does not count
   {const hist=new Int32Array(1024);let tot=0;for(const L of[part,fr])for(const i of L){if(D[i]>=1e8)continue;hist[Math.min(1023,Math.round(D[i]))]++;tot++}let acc=0;for(let d=0;d<1024;d++){acc+=hist[d];if(acc>=tot*.8){dmax=d;break}}}
   for(const i of part)mk[i]=lab;for(const i of fr)mk[i]=0;
   if(n<pa(4e6))continue;const wd=Math.max(1,2*dmax);if(wd>px(3500)||n/(wd*wd)<=2.5||ways<=4)continue;
   for(const i of part)reg[i]=0;if(typeof dbg!=="undefined")(dbg.split||(dbg.split=[])).push({v,t:s.t,n:part.length,with:fr.length})}}}

// a straight border between rooms a and b where they meet without a wall: a vertical or horizontal line at the narrowest place
// near the old border, or a line between the points where the old border meets walls.
// Each room keeps its name point on its own side and stays one piece
function straightBorder(G,reg,lists,a,b,refA,refB,mk){const{m,W,H,out}=G;const N=W*H;const la=lists.get(a),lb=lists.get(b);if(!la||!lb)return;
 const cm=G._cm||(G._cm=new Uint8Array(N)),stk=G._stk||(G._stk=new Int32Array(N));
 const inU=j=>reg[j]===a||reg[j]===b;
 const bord=[];for(const i of la){const x=i%W;if(x>0&&reg[i-1]===b||x<W-1&&reg[i+1]===b||i>=W&&reg[i-W]===b||i+W<N&&reg[i+W]===b)bord.push(i)}
 if(bord.length<6)return;
 let bx=0,by=0,bx0=W,bx1=0,by0=H,by1=0;for(const i of bord){const x=i%W,y=(i/W)|0;bx+=x;by+=y;if(x<bx0)bx0=x;if(x>bx1)bx1=x;if(y<by0)by0=y;if(y>by1)by1=y}bx/=bord.length;by/=bord.length;
 const pick=(L,v,r)=>{if(r>=0&&reg[r]===v)return r;let best=-1,bd=-1;for(const i of L){const d=(i%W-bx)**2+(((i/W)|0)-by)**2;if(d>bd){bd=d;best=i}}return best};
 const RA=pick(la,a,refA),RB=pick(lb,b,refB);if(RA<0||RB<0)return;
 const cands=[];const M=Math.round(G.mmPx?1200/G.mmPx:30),GAP=Math.round(G.mmPx?900/G.mmPx:22),TOL=Math.round(G.mmPx?600/G.mmPx:15);
 // vertical and horizontal cuts: the run of a+b pixels across the border at a column (row) between the two names.
 // A cut goes on across a column or a short wall standing in the open space, but stops at the outside or at a third room
 const byCol=new Map(),byRow=new Map();for(const i of bord){const x=i%W,y=(i/W)|0;let L=byCol.get(x);if(!L)byCol.set(x,L=[]);L.push(y);let R=byRow.get(y);if(!R)byRow.set(y,R=[]);R.push(x)}
 const ax=RA%W,ay=(RA/W)|0,bx_=RB%W,by_=(RB/W)|0;
 const runs=(vert)=>{const res=[];const lo=vert?Math.min(ax,bx_):Math.min(ay,by_),hi=vert?Math.max(ax,bx_):Math.max(ay,by_);const c0=Math.max(lo+1-TOL,vert?bx0-M:by0-M),c1=Math.min(hi-1+TOL,vert?bx1+M:by1+M);
  for(let c=c0;c<=c1;c++){if(c<1||c>=(vert?W:H)-1)continue;const L=(vert?byCol:byRow).get(c);let t;if(L){L.sort((p,q)=>p-q);t=L[L.length>>1]}else t=Math.round(vert?by:bx);
   const at=k=>vert?k*W+c:c*W+k;if(!inU(at(t)))continue;const lim=vert?H:W;
   const ext=dir=>{let k=t;for(;;){let z=k+dir,g=0;while(z>=0&&z<lim&&!inU(at(z))&&g<=GAP){const j=at(z);if(out[j]||reg[j]>0)return k;z+=dir;g++}if(z<0||z>=lim||g>GAP)return k;k=z}};
   const k0=ext(-1),k1=ext(1);res.push({vert,c,k0,k1,len:k1-k0+1,dc:Math.abs(c-(vert?bx:by))})}
  res.sort((p,q)=>p.len-q.len||p.dc-q.dc);const sel=[];for(const r of res){if(sel.length>=5)break;if(sel.some(s=>Math.abs(s.c-r.c)<3))continue;sel.push(r)}return sel};
 for(const r of[...runs(true),...runs(false)]){const pix=[];for(let k=r.k0;k<=r.k1;k++)pix.push(r.vert?k*W+r.c:r.c*W+k);cands.push({len:r.len,diag:false,pix,side:j=>r.vert?(j%W)-r.c:((j/W)|0)-r.c})}
 // lines between the points where the old border meets walls: the two farthest ones, and any two that line up
 // (a room that took a strip of a corridor gets its border along the corridor's edge, from one wall end to the other)
 {const anc=[];for(const i of bord){const x=i%W,y=(i/W)|0;let hit=false;for(let dy=-2;dy<=2&&!hit;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H){hit=true;break}const j=yy*W+xx;if(m[j]||out[j]||!inU(j)){hit=true;break}}if(hit)anc.push(i)}
  const grp=[];for(const i of anc){const x=i%W,y=(i/W)|0;let g=null;for(const G_ of grp)if(Math.abs(G_.lx-x)<=4&&Math.abs(G_.ly-y)<=4){g=G_;break}if(g){g.lx=x;g.ly=y;g.pts.push([x,y])}else grp.push({lx:x,ly:y,pts:[[x,y]]})}
  const reps=grp.slice(0,10).map(g=>{let sx=0,sy=0;for(const q of g.pts){sx+=q[0];sy+=q[1]}sx/=g.pts.length;sy/=g.pts.length;let b_=g.pts[0],bd=1e18;for(const q of g.pts){const d=(q[0]-sx)**2+(q[1]-sy)**2;if(d<bd){bd=d;b_=q}}return b_});
  const prs=[];for(let u=0;u<reps.length;u++)for(let w=u+1;w<reps.length;w++){const[x0,y0]=reps[u],[x1,y1]=reps[w];const L=Math.hypot(x1-x0,y1-y0);if(L<4)continue;const ang=Math.abs(Math.atan2(y1-y0,x1-x0))%(Math.PI/2);prs.push({x0,y0,x1,y1,L,off:Math.min(ang,Math.PI/2-ang)})}
  const far=prs.slice().sort((p,q)=>q.L-p.L)[0];const lined=prs.filter(p=>p.off<=.1&&p!==far).sort((p,q)=>q.L-p.L).slice(0,5);
  for(const pr of[far,...lined]){if(!pr)continue;const{x0,y0,x1,y1}=pr;const set=new Set();const n=Math.max(1,Math.abs(x1-x0),Math.abs(y1-y0));
   for(let k=-3;k<=n+3;k++){const t=k/n;const x=Math.round(x0+(x1-x0)*t),y=Math.round(y0+(y1-y0)*t);if(x<0||y<0||x>=W||y>=H)continue;set.add(y*W+x);if(x+1<W)set.add(y*W+x+1);if(y+1<H)set.add((y+1)*W+x)}
   const ln=Math.max(1,pr.L);cands.push({len:pr.L,diag:pr.off>.09,pix:[...set],side:j=>((x1-x0)*(((j/W)|0)-y0)-(y1-y0)*((j%W)-x0))/ln})}}
 // walls carried on across the opening: where a wall ends at the open space, its line is where an architect puts the border
 if(G.wsegs){const sg=G.wsegs;const X0=bx0-M,X1=bx1+M,Y0=by0-M,Y1=by1+M;
  const near=wallNear(G);const maxL=Math.round(G.mmPx?14000/G.mmPx:350),minL=Math.round(G.mmPx?700/G.mmPx:18);const wl=[];
  const minFace=Math.round(G.mmPx?900/G.mmPx:22);
  for(const k of near(X0,Y0,X1,Y1)){const x1=sg[k],y1=sg[k+1],x2=sg[k+2],y2=sg[k+3];const L=Math.hypot(x2-x1,y2-y1);if(L<minFace)continue;
   for(const[ex,ey,dx,dy]of[[x2,y2,(x2-x1)/L,(y2-y1)/L],[x1,y1,(x1-x2)/L,(y1-y2)/L]]){if(ex<X0||ex>X1||ey<Y0||ey>Y1)continue;
    const r_=wallLine(G,ex,ey,dx,dy,inU,maxL,near);if(!r_)continue;
    // it may also end at a third room: still a fair line, but only a line that closes an opening in a straight wall is preferred
    let{pix,len:lastIn,bridge}=r_;if(r_.other!=null&&!(reg[r_.other]>0))continue;if(lastIn<minL)continue;
    const ang=Math.abs(Math.atan2(dy,dx))%(Math.PI/2);const off=Math.min(ang,Math.PI/2-ang);
    const mx=ex+dx*lastIn/2,my=ey+dy*lastIn/2;wl.push({pix,len:lastIn,off,ex,ey,dx,dy,bridge,d:Math.hypot(mx-bx,my-by)})}}
  wl.sort((p,q)=>p.d-q.d);const took=[];for(const w of wl){if(took.length>=6)break;if(took.some(o=>Math.abs(o.dx*w.dx+o.dy*w.dy)>.995&&Math.abs((w.ex-o.ex)*o.dy-(w.ey-o.ey)*o.dx)<4))continue;took.push(w)}
  for(const w of took){const{ex,ey,dx,dy}=w;cands.push({len:w.len,diag:w.off>.09,wall:w.bridge?1:0,pix:w.pix,side:j=>(dx*(((j/W)|0)-ey)-dy*((j%W)-ex))})}}
 // floods over a+b, without closures: mode 0 stops at the cut, mode 1 stays out of the pixels stamped s1
 const flood=(start,mode,s1)=>{const stamp=G._st=(G._st||0)+1;let sp=0,n=0;stk[sp++]=start;mk[start]=stamp;
  while(sp){const i=stk[--sp];n++;const x=i%W;
   for(let d=0;d<4;d++){const j=d===0?(x>0?i-1:-1):d===1?(x<W-1?i+1:-1):d===2?i-W:i+W;if(j<0||j>=N||mk[j]===stamp)continue;const r=reg[j];if(r!==a&&r!==b)continue;if(mode===0?cm[j]:mk[j]===s1)continue;mk[j]=stamp;stk[sp++]=j}}
  return{stamp,n}};
 const minAB=Math.min(la.length,lb.length);let best=null;const why=[];
 // bits of either room that are already apart from its name do not count against a cut
 const orph0=(()=>{const f1=flood(RA,0,0),f2=null;void f2;let n1=0,n2=0;for(const i of la)if(mk[i]===f1.stamp)n1++;const f3=flood(RB,0,0);for(const i of lb)if(mk[i]===f3.stamp)n2++;return la.length-n1+lb.length-n2})();
 // a name written right on the new line counts for the side where most of its room is
 const refFor=(R,L,c)=>{const sR=c.side(R);if(Math.abs(sR)>=TOL&&!cm[R])return R;let pos=0,neg=0;for(const i of L){const v=c.side(i);if(v>0)pos++;else if(v<0)neg++}const sg=pos>=neg?1:-1;let bi=-1,bd=0;for(const i of L){const v=c.side(i)*sg;if(v>bd&&!cm[i]){bd=v;bi=i}}return bi};
 // cheapest first: a candidate whose length alone already scores worse than the best found is not tried.
 // A wall carried on across the opening wins over other cuts unless it is far longer than they are
 cands.sort((p,q)=>p.len*(p.diag?1.35:1)-q.len*(q.diag?1.35:1));let bestWall=null;
 for(const c of cands){const lb_=c.len*(c.diag?1.35:1);if(c.wall?(bestWall&&lb_>=bestWall.score||best&&c.len>6*best.c.len):(best&&lb_>=best.score))continue;
  for(const j of c.pix)cm[j]=1;
  try{const ra=refFor(RA,la,c),rb=refFor(RB,lb,c);if(ra<0||rb<0||Math.sign(c.side(ra))===Math.sign(c.side(rb))){why.push([c.len|0,c.diag,"ref"]);continue}c.ra=ra;
   const fa=flood(ra,0,0);if(mk[rb]===fa.stamp){why.push([c.len|0,c.diag,"nosep"]);continue}
   let rem=0;for(const i of la)if(mk[i]!==fa.stamp)rem++;const add=fa.n-(la.length-rem);const changed=rem+add;if(changed>(c.wall?.65:.4)*minAB){why.push([c.len|0,c.diag,"chg",changed,minAB]);continue}
   const nB=la.length+lb.length-fa.n;const fb=flood(rb,1,fa.stamp);if(nB-fb.n>orph0+nB*.03){why.push([c.len|0,c.diag,"bsplit",fb.n,nB]);continue}
   const score=lb_+1.5*changed/Math.max(1,c.len);why.push([c.len|0,c.diag,c.wall?"okW":"ok",changed,Math.round(score)]);if(c.wall){if(!bestWall||score<bestWall.score)bestWall={c,score}}else if(!best||score<best.score)best={c,score}}
  finally{for(const j of c.pix)cm[j]=0}}
 if(bestWall&&(!best||bestWall.c.len<=6*best.c.len))best=bestWall;
 if(typeof dbg!=="undefined"){(dbg.sb||(dbg.sb=[])).push({a,b,bord:bord.length,why})}
 if(!best)return;
 for(const j of best.c.pix)cm[j]=1;const fa=flood(best.c.ra,0,0);for(const j of best.c.pix)cm[j]=0;
 const A2=[],B2=[];for(const i of la)(mk[i]===fa.stamp?A2:B2).push(i);for(const i of lb)(mk[i]===fa.stamp?A2:B2).push(i);
 for(const i of A2)reg[i]=a;for(const i of B2)reg[i]=b;lists.set(a,A2);lists.set(b,B2)}

// CAD layer name -> "w" wall (walls, partitions, columns, facade glazing), "d" door, or null
function layerClass(ly){if(!ly)return null;const b=String(ly).split(/\||\$\d+\$/).pop().toLowerCase();const t=b.split(/[^a-zа-яё]+/).filter(Boolean);const has=re=>t.some(x=>re.test(x));
 if(has(/^(iden|text|txt|tags?|anno|dims?|dimension|label|finish(es)?|cladding|clad|plaster|tiles?|reserved|hidden|above|overhead|below|beyond|demolition|demo|skirting|furniture|furn)$/))return null;
 if(has(/^(doors?|двер[ьи]|дверей)$/))return"d";
 if(has(/^(walls?|shorterwall|partitions?|cols?|columns?|стен[аы]?|стены|перегородк[аи]|колонн[аы])$/))return"w";
 if(has(/^(cw|glaz|glazing|windows?|mullions?|glass|aluminium|facade|fac|curtainwall)$/)||/curtain ?(wall|panel)/.test(b))return"w";
 return null}
// When the PDF keeps its CAD layer names (AutoCAD Plot to PDF does by default), walls come from the wall layers only:
// furniture, hatching, flooring, dimensions and text no longer get in the way
function layerWalls(items,pageW,pageH,texts,mmPt){if(!items.some(it=>it.ly))return null;
 const box=p=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of p)for(const[x,y]of s){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}return[x0,y0,x1,y1]};
 const lum=c=>c?(c[0]*.3+c[1]*.59+c[2]*.11)/255:0;const PM=Math.max(pageW,pageH);
 const cls=new Map();let nw=0,bx=[1e9,1e9,-1e9,-1e9];
 for(const it of items){const c=layerClass(it.ly);if(!c)continue;cls.set(it,c);if(c==="w"){nw++;const b=box(it.path);if(b[2]-b[0]<pageW*.85&&b[3]-b[1]<pageH*.85){bx=[Math.min(bx[0],b[0]),Math.min(bx[1],b[1]),Math.max(bx[2],b[2]),Math.max(bx[3],b[3])]}}}
 if(nw<20||(bx[2]-bx[0])<pageW*.2&&(bx[3]-bx[1])<pageH*.2)return null;
 const CS=PM*.02,tg=new Map();for(const t of texts||[]){const k=Math.floor(t.x/CS)+","+Math.floor(t.y/CS);let a=tg.get(k);if(!a)tg.set(k,a=[]);a.push(t)}
 const hasText=b=>{for(let gx=Math.floor(b[0]/CS);gx<=Math.floor(b[2]/CS);gx++)for(let gy=Math.floor(b[1]/CS);gy<=Math.floor(b[3]/CS);gy++){const a=tg.get(gx+","+gy);if(a)for(const t of a)if(t.x>b[0]&&t.x<b[2]&&t.y>b[1]&&t.y<b[3])return true}return false};
 const keep=[];
 // a line drawn as many short dashes on a wall layer (an overhead line, a hidden edge) is not a wall
 const dz=typeof dbg!=="undefined"&&dbg.noDash?new Map():dashPieces(cls,mmPt,PM);if(typeof dbg!=="undefined"){let n=0;for(const s of dz.values())n+=s.size;dbg.dashes=n}
 for(const[it,c]of cls){const b=box(it.path),bw=b[2]-b[0],bh=b[3]-b[1];if(bw>pageW*.85||bh>pageH*.85)continue;
  if(c==="w"){if(it.k==="s"){if(!it.d){const z=dz.get(it);const path=z?it.path.filter((_,k)=>!z.has(k)):it.path;if(path.length)keep.push({k:"s",w:it.w,path})}}else if(!it.p&&lum(it.c)<.9)keep.push({k:"f",path:it.path});continue}
  // doors: frames, leaves and sliding panels stay, the swing arcs do not (their radii close the opening below)
  if(Math.max(bw,bh)<PM*.035&&hasText(b))continue;const segs=it.path.filter(sp=>!sp.c);if(!segs.length)continue;
  if(it.k==="s"){if(!it.d)keep.push({k:"s",w:it.w,path:segs,door:1})}else if(!it.p&&lum(it.c)<.9)keep.push({k:"f",path:segs,door:1})}
 // a curved sliding door: the door layer often holds only a bit of it, the rest of the same arc sits on a plain line layer.
 // Arcs on any layer with the same centre and radius as a curved piece on a door layer, close to it, are that door
 {const rBig=(mmPt?1700/mmPt:PM*.028)*1.3;const circ3=sp=>{const n=sp.length;if(n<3)return null;const A=sp[0],M=sp[n>>1],E=sp[n-1];const dd=2*(A[0]*(M[1]-E[1])+M[0]*(E[1]-A[1])+E[0]*(A[1]-M[1]));if(Math.abs(dd)<1e-9)return null;
   const ux=((A[0]**2+A[1]**2)*(M[1]-E[1])+(M[0]**2+M[1]**2)*(E[1]-A[1])+(E[0]**2+E[1]**2)*(A[1]-M[1]))/dd,uy=((A[0]**2+A[1]**2)*(E[0]-M[0])+(M[0]**2+M[1]**2)*(A[0]-E[0])+(E[0]**2+E[1]**2)*(M[0]-A[0]))/dd;const r=Math.hypot(A[0]-ux,A[1]-uy);
   for(const P of sp)if(Math.abs(Math.hypot(P[0]-ux,P[1]-uy)-r)>Math.max(.3,r*.01))return null;return{ux,uy,r,A,E}};
  const seeds_=[];for(const[it,c]of cls){if(c!=="d"||it.k!=="s")continue;for(const sp of it.path){if(!sp.c)continue;const o=circ3(sp);if(o&&o.r>rBig)seeds_.push(o)}}
  if(seeds_.length){const took=new Set();for(const it of items){if(it.k!=="s"||it.d||cls.get(it)==="w")continue;const b=box(it.path);if(b[2]-b[0]>pageW*.5||b[3]-b[1]>pageH*.5)continue;
    for(const sp of it.path){if(!sp.c||took.has(sp))continue;const o=circ3(sp);if(!o)continue;
     for(const d of seeds_){if(Math.hypot(o.ux-d.ux,o.uy-d.uy)>d.r*.04||Math.abs(o.r-d.r)>d.r*.08)continue;
      // close to the door piece: an end of this arc within a few door widths of it along the circle
      const near_=Math.min(...[o.A,o.E].flatMap(P=>[d.A,d.E].map(Q=>Math.hypot(P[0]-Q[0],P[1]-Q[1]))));if(near_>d.r*.6)continue;
      took.add(sp);keep.push({k:"s",w:it.w,path:[sp],door:1});break}}}
   if(typeof dbg!=="undefined")dbg.curvedDoor=took.size}}
 const bz=(q,t)=>{const u=1-t;return[u*u*u*q[0][0]+3*u*u*t*q[1][0]+3*u*t*t*q[2][0]+t*t*t*q[3][0],u*u*u*q[0][1]+3*u*u*t*q[1][1]+3*u*t*t*q[2][1]+t*t*t*q[3][1]]};
 // door swings: arcs around the hinge. Dashed swings come as many short pieces, so pieces on one circle are put together
 const rMin=mmPt?400/mmPt:PM*.003,rMax=mmPt?1700/mmPt:PM*.028;let doors=0;const groups=new Map();
 const circ=(A,M,E)=>{const ax=A[0],ay=A[1],bx_=M[0],by=M[1],cx=E[0],cy=E[1];const dd=2*(ax*(by-cy)+bx_*(cy-ay)+cx*(ay-by));if(Math.abs(dd)<1e-9)return null;
  const ux=((ax*ax+ay*ay)*(by-cy)+(bx_*bx_+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/dd,uy=((ax*ax+ay*ay)*(cx-bx_)+(bx_*bx_+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx_-ax))/dd;return[ux,uy,Math.hypot(ax-ux,ay-uy)]};
 const arcOf=sp=>{const n=sp.length;if(n<3||n>96)return null;const S=sp[0],E=sp[n-1];if(Math.hypot(E[0]-S[0],E[1]-S[1])<1e-3)return null;const o=circ(S,sp[n>>1],E);if(!o)return null;const[ux,uy,rr]=o;if(rr<rMin||rr>rMax)return null;
  for(const P of sp)if(Math.abs(Math.hypot(P[0]-ux,P[1]-uy)-rr)>Math.max(.4,rr*.04))return null;let sw=Math.abs(Math.atan2(E[1]-uy,E[0]-ux)-Math.atan2(S[1]-uy,S[0]-ux));if(sw>Math.PI)sw=2*Math.PI-sw;return{h:[ux,uy],r:rr,S,E,span:sw*180/Math.PI}};
 const wMax=mmPt?110/mmPt:PM*.002;
 // wall faces by area, to tell a door's closed position (in line with the wall it is cut in) from its open one
 const WS=[];for(const it of keep){if(it.door)continue;for(const sp of it.path){const n=sp.length;for(let i=1;i<=n;i++){if(i===n&&(it.k!=="f"||n<3))break;const a=sp[i-1],b=sp[i%n];if(Math.hypot(b[0]-a[0],b[1]-a[1])>1e-6)WS.push(a[0],a[1],b[0],b[1])}}}
 const wcs=Math.max(1,rMax/2),wg=new Map();
 for(let q=0;q<WS.length;q+=4){const x0=Math.min(WS[q],WS[q+2]),x1=Math.max(WS[q],WS[q+2]),y0=Math.min(WS[q+1],WS[q+3]),y1=Math.max(WS[q+1],WS[q+3]);
  for(let gx=Math.floor(x0/wcs);gx<=Math.floor(x1/wcs);gx++)for(let gy=Math.floor(y0/wcs);gy<=Math.floor(y1/wcs);gy++){const k=gx+","+gy;let a=wg.get(k);if(!a)wg.set(k,a=[]);a.push(q)}}
 const inLine=(H,u,t0,t1,tol)=>{const xa=H[0]+u[0]*t0,ya=H[1]+u[1]*t0,xb=H[0]+u[0]*t1,yb=H[1]+u[1]*t1;const x0=Math.min(xa,xb)-tol,x1=Math.max(xa,xb)+tol,y0=Math.min(ya,yb)-tol,y1=Math.max(ya,yb)+tol;const seen=new Set();let L=0;
  for(let gx=Math.floor(x0/wcs);gx<=Math.floor(x1/wcs);gx++)for(let gy=Math.floor(y0/wcs);gy<=Math.floor(y1/wcs);gy++){const a=wg.get(gx+","+gy);if(!a)continue;for(const q of a){if(seen.has(q))continue;seen.add(q);
    const ax=WS[q]-H[0],ay=WS[q+1]-H[1],bx_=WS[q+2]-H[0],by=WS[q+3]-H[1];if(Math.abs(ax*u[1]-ay*u[0])>tol||Math.abs(bx_*u[1]-by*u[0])>tol)continue;
    let ta=ax*u[0]+ay*u[1],tb=bx_*u[0]+by*u[1];if(ta>tb){const t=ta;ta=tb;tb=t}const o=Math.min(tb,t1)-Math.max(ta,t0);if(o>0)L+=o}}return L};
 // a leaf from hinge H to P is closed when the wall runs on in line behind the hinge and beyond its tip (the far jamb)
 const align=(H,P)=>{const r=Math.hypot(P[0]-H[0],P[1]-H[1]);if(r<1e-6)return 0;const u=[(P[0]-H[0])/r,(P[1]-H[1])/r];const tol=Math.max(r*.1,wMax);return inLine(H,u,-1.2*r,-.02*r,tol)+inLine(H,u,1.02*r,2.2*r,tol)};
 // door swings found for sure (hinge, closed end, open end, radius): the floor a door swings over is given to the room it opens
 // into once the rooms are found, so a room ends straight across its doorway and not along a leaf drawn open
 const swings=[];
 const addG=(ux,uy,rr,S,E,dash)=>{const g=Math.max(1,rr*.06);const key=Math.round(ux/g)+","+Math.round(uy/g)+","+Math.round(rr/g);let G=groups.get(key);if(!G)groups.set(key,G={ux,uy,rr,a:[],nd:0});if(!dash)G.nd++;for(const P of[S,E])G.a.push(Math.atan2(P[1]-uy,P[0]-ux))};
 for(const[it,c]of cls){if(c!=="d"||!it.arcs)continue;
  for(const run of it.arcs){const S=run[0][0],E=run[run.length-1][3];const M=run.length%2?bz(run[run.length>>1],.5):run[run.length/2][0];const o=circ(S,M,E);if(!o)continue;const[ux,uy,rr]=o;if(rr<rMin||rr>rMax)continue;addG(ux,uy,rr,S,E)}}
 // swings drawn as short polylines (AutoCAD writes dashed arcs this way), or as dashes along a circle
 for(const[it,c]of cls){if(c!=="d")continue;for(const sp of it.path){const a=arcOf(sp);if(a)addG(a.h[0],a.h[1],a.r,a.S,a.E)}}
 // (a swing drawn in dashes only tells which way the door opens: the walls stay as they were)
 {const dd=dashPieces(cls,mmPt,PM,"d");for(const l of dd.lines||[]){const a=arcOf(l.pts);if(a)addG(a.h[0],a.h[1],a.r,a.S,a.E,1)}}
 // a swing drawn on a wall layer: an arc of door size around a hinge, with the leaf drawn from the hinge to one end of it
 {const arcs=[],lines=[];
  for(const it of keep){if(it.door||it.k!=="s")continue;for(const sp of it.path){const n=sp.length;
    if(n===2||n===4||n===5){let A=null,B=null,dm=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const d=Math.hypot(sp[i][0]-sp[j][0],sp[i][1]-sp[j][1]);if(d>dm){dm=d;A=sp[i];B=sp[j]}}
     if(dm>=rMin*.8&&dm<=rMax*1.1){const ux=(B[0]-A[0])/dm,uy=(B[1]-A[1])/dm;let w=0;for(const P of sp)w=Math.max(w,Math.abs((P[0]-A[0])*uy-(P[1]-A[1])*ux));if(w<=wMax*1.5)lines.push({A,B,L:dm})}}
    const a=arcOf(sp);if(a&&a.span>=30&&a.span<=125)arcs.push(a)}}
  if(arcs.length){const cs=Math.max(1,rMax/2),lg=new Map();for(const l of lines)for(const P of[l.A,l.B]){const k=Math.floor(P[0]/cs)+","+Math.floor(P[1]/cs);let a=lg.get(k);if(!a)lg.set(k,a=[]);a.push(l)}
   for(const a of arcs){const tolH=Math.max(a.r*.1,wMax),tolE=Math.max(a.r*.12,wMax*1.5);const ends=new Set();
    for(let gx=Math.floor((a.h[0]-tolH)/cs);gx<=Math.floor((a.h[0]+tolH)/cs);gx++)for(let gy=Math.floor((a.h[1]-tolH)/cs);gy<=Math.floor((a.h[1]+tolH)/cs);gy++){const L=lg.get(gx+","+gy);if(!L)continue;
     for(const l of L){if(l.L<a.r*.85||l.L>a.r*1.15)continue;for(const[P,Q]of[[l.A,l.B],[l.B,l.A]]){if(Math.hypot(P[0]-a.h[0],P[1]-a.h[1])>tolH)continue;for(const e of[a.S,a.E])if(Math.hypot(Q[0]-e[0],Q[1]-e[1])<=tolE)ends.add(e)}}}
    if(ends.size)swings.push([a.h,a.S,a.E,a.r])}}}
 // door leaves (thin bars as long as the opening): the swing lies on a circle around the hinge end,
 // the closed position is the leaf turned towards the swing: in line with the wall when that is clear, else a quarter turn
 {const dp=[];for(const[it,c]of cls){if(c!=="d")continue;for(const sp of it.path)for(const P of sp)dp.push(P)}
  const cs=Math.max(1,rMax/2),grid=new Map();for(const P of dp){const k=Math.floor(P[0]/cs)+","+Math.floor(P[1]/cs);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(P)}
  const around=(H,r,f)=>{for(let gx=Math.floor((H[0]-r)/cs);gx<=Math.floor((H[0]+r)/cs);gx++)for(let gy=Math.floor((H[1]-r)/cs);gy<=Math.floor((H[1]+r)/cs);gy++){const a=grid.get(gx+","+gy);if(a)for(const P of a)f(P)}};
  const done_=new Set();
  for(const[it,c]of cls){if(c!=="d")continue;for(const sp of it.path){const n=sp.length;if(n<4||n>48)continue;let A=null,B=null,dm=0;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const d=Math.hypot(sp[i][0]-sp[j][0],sp[i][1]-sp[j][1]);if(d>dm){dm=d;A=sp[i];B=sp[j]}}
    if(dm<rMin||dm>rMax)continue;let ux=(B[0]-A[0])/dm,uy=(B[1]-A[1])/dm;let w=0;for(const P of sp)w=Math.max(w,Math.abs((P[0]-A[0])*uy-(P[1]-A[1])*ux));if(w>wMax||w<1e-3)continue;
    // the leaf runs along its long sides (the far corners of a thin bar lie across it): its axis from the spread of its points
    {let mx=0,my=0;for(const P of sp){mx+=P[0];my+=P[1]}mx/=n;my/=n;let sxx=0,syy=0,sxy=0;for(const P of sp){const dx=P[0]-mx,dy=P[1]-my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy}
     const th=.5*Math.atan2(2*sxy,sxx-syy);ux=Math.cos(th);uy=Math.sin(th);let t0=1e9,t1=-1e9;for(const P of sp){const t=(P[0]-mx)*ux+(P[1]-my)*uy;t0=Math.min(t0,t);t1=Math.max(t1,t)}
     A=[mx+ux*t0,my+uy*t0];B=[mx+ux*t1,my+uy*t1]}
    let best=null;for(const[H,T]of[[A,B],[B,A]]){const vx=T[0]-H[0],vy=T[1]-H[1];let cnt=0,side=0;
     around(H,dm*1.08,P=>{const px_=P[0]-H[0],py_=P[1]-H[1],d=Math.hypot(px_,py_);if(Math.abs(d-dm)>Math.max(dm*.06,w*2))return;const cr=vx*py_-vy*px_,dt=vx*px_+vy*py_;const ang=Math.atan2(Math.abs(cr),dt)*180/Math.PI;if(ang<12||ang>100)return;cnt++;side+=cr>0?1:-1});
     if(cnt>=3&&Math.abs(side)>=cnt*.6&&(!best||cnt>best.cnt))best={H,T,cnt,s:side>0?1:-1}}
    if(!best)continue;const{H,T}=best;const vx=T[0]-H[0],vy=T[1]-H[1];
    let C=null,bs=0,bt=90,s0=0;for(const deg of[0,15,30,45,60,75,90]){const a=deg*Math.PI/180*best.s,ca=Math.cos(a),sa=Math.sin(a);const P=[H[0]+vx*ca-vy*sa,H[1]+vx*sa+vy*ca];const sc=align(H,P);if(!deg)s0=sc;if(sc>bs+1e-9){bs=sc;C=P;bt=deg}}
    const sure=bt>=30&&bs>=dm*.3&&bs>=2*s0;if(!sure)C=best.s>0?[H[0]-vy,H[1]+vx]:[H[0]+vy,H[1]-vx];else swings.push([H,C,T,dm]);
    const key=Math.round(H[0])+","+Math.round(H[1])+","+Math.round(C[0])+","+Math.round(C[1]);if(done_.has(key))continue;done_.add(key);doors++;keep.push({k:"s",w:.6,path:[[H,C]],door:1})}}}
 for(const G of groups.values()){const a=G.a.slice().sort((x,y)=>x-y);if(a.length<2)continue;let gap=0,gi=0;for(let k=0;k<a.length;k++){const nx=k+1<a.length?a[k+1]:a[0]+2*Math.PI;if(nx-a[k]>gap){gap=nx-a[k];gi=k}}
  const span=(2*Math.PI-gap)*180/Math.PI;if(span<30||span>125)continue;const a0=a[(gi+1)%a.length],a1=a[gi];const h=[G.ux,G.uy],S=[G.ux+G.rr*Math.cos(a0),G.uy+G.rr*Math.sin(a0)],E=[G.ux+G.rr*Math.cos(a1),G.uy+G.rr*Math.sin(a1)];
  // the floor it swings over lies between the two radii, whichever of them is the closed one
  swings.push([h,S,E,G.rr]);
  if(span<60||!G.nd)continue;doors++;keep.push({k:"s",w:.6,path:[[h,S],[h,E]],door:1})}
 if(typeof dbg!=="undefined")dbg.swings=swings.length;
 keep.thin=[];keep.swings=swings;return{keep,mode:0,thr:0,dashed:0,doors,layers:nw}}

// short straight pieces on wall layers that follow each other in line with small, even gaps (a dashed line exploded into pieces).
// Returns item -> set of indices of its sub-paths that are such dashes. Pieces that touch end to end are a wall, not dashes
function dashPieces(cls,mmPt,PM,want="w"){const maxD=Math.min(17,mmPt?300/mmPt:PM*.006),maxG=Math.min(11,mmPt?250/mmPt:PM*.004),minG=.12;const P=[];
 for(const[it,c]of cls){if(c!==want||it.k!=="s"||it.d)continue;
  for(let k=0;k<it.path.length;k++){const sp=it.path[k],n=sp.length;if(n<2||n>12)continue;const A=sp[0],B=sp[n-1];const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.3||L>maxD)continue;
   const ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L;let ok=true,len=0;for(let i=0;i<n;i++){const p=sp[i];if(Math.abs((p[0]-A[0])*uy-(p[1]-A[1])*ux)>Math.max(.2,L*.06)){ok=false;break}if(i)len+=Math.hypot(p[0]-sp[i-1][0],p[1]-sp[i-1][1])}
   if(ok&&len<=L*1.05)P.push({it,k,A,B,L,ux,uy})}}
 const out=new Map();if(P.length<4)return out;
 const cs=maxG+1,grid=new Map();P.forEach((p,n)=>{for(const e of[0,1]){const E=e?p.B:p.A;const kk=Math.floor(E[0]/cs)+","+Math.floor(E[1]/cs);let a=grid.get(kk);if(!a)grid.set(kk,a=[]);a.push(n*2+e)}});
 const cos=Math.cos(Math.PI/7);const best=new Int32Array(P.length*2).fill(-1),bd=new Float64Array(P.length*2).fill(1e9);
 // from each end of a piece: the nearest piece that carries on in line beyond a small gap
 for(let n=0;n<P.length;n++){const p=P[n];for(const e of[0,1]){const E=e?p.B:p.A,ox=e?p.ux:-p.ux,oy=e?p.uy:-p.uy,gx=Math.floor(E[0]/cs),gy=Math.floor(E[1]/cs);
   for(let ax=gx-1;ax<=gx+1;ax++)for(let ay=gy-1;ay<=gy+1;ay++){const a=grid.get(ax+","+ay);if(!a)continue;for(const id of a){const mm=id>>1;if(mm===n)continue;const q=P[mm],f=id&1,F=f?q.B:q.A;
     const dx=F[0]-E[0],dy=F[1]-E[1],g=Math.hypot(dx,dy);if(g<minG||g>maxG)continue;const fw=dx*ox+dy*oy;if(fw/g<cos||Math.abs(p.ux*q.ux+p.uy*q.uy)<cos)continue;
     const Fo=f?q.A:q.B;if((Fo[0]-E[0])*ox+(Fo[1]-E[1])*oy<=fw)continue;if(g<bd[n*2+e]){bd[n*2+e]=g;best[n*2+e]=id}}}}}
 const nb=P.map(()=>[]);for(let id=0;id<best.length;id++){const o=best[id];if(o<0||best[o]!==id||id>o)continue;nb[id>>1].push(o>>1);nb[o>>1].push(id>>1)}
 // chains of four pieces or more with even gaps and pieces of one or two lengths
 const seen=new Uint8Array(P.length);
 for(let n=0;n<P.length;n++){if(seen[n]||!nb[n].length)continue;const comp=[],st=[n];seen[n]=1;while(st.length){const x=st.pop();comp.push(x);for(const y of nb[x])if(!seen[y]){seen[y]=1;st.push(y)}}
  if(comp.length<4)continue;const Ls=comp.map(x=>P[x].L).sort((a,b)=>a-b),Lm=Ls[Ls.length>>1];const gs=[];
  for(const x of comp)for(const e of[0,1]){const id=x*2+e,o=best[id];if(o>=0&&best[o]===id&&id<o)gs.push(bd[id])}gs.sort((a,b)=>a-b);const gm=gs[gs.length>>1];
  if(gs.filter(g=>g>=gm*.5&&g<=gm*2).length<gs.length*.75||Ls.filter(l=>l<=Lm*2.5).length<Ls.length*.75)continue;
  // a short dashed line across an opening (a lift or sliding door drawn dashed) still closes it
  let span=0;for(const L of Ls)span+=L;for(const g of gs)span+=g;if(want==="w"&&(mmPt?span*mmPt<=2000:span<=PM*.025))continue;
  for(const x of comp){const p=P[x];let s=out.get(p.it);if(!s)out.set(p.it,s=new Set());s.add(p.k)}
  // the pieces in order along the line, as one polyline (a dashed door leaf or swing drawn whole)
  if(want!=="w"){let st0=comp.find(x=>nb[x].length<2);if(st0==null)st0=comp[0];const line=[];let prev=-1,cur=st0;const used=new Set();
   while(cur!=null&&!used.has(cur)){used.add(cur);const p=P[cur];let inEnd=0;if(prev>=0){for(const e of[0,1]){const o=best[cur*2+e];if(o>=0&&(o>>1)===prev&&best[o]===cur*2+e)inEnd=e}}
    else{for(const e of[0,1]){const o=best[cur*2+e];if(o>=0&&best[o]===cur*2+e&&used.has(o>>1)===false){inEnd=1-e;break}}}
    const a=inEnd?p.B:p.A,b=inEnd?p.A:p.B;line.push(a,b);const nx=nb[cur].find(y=>!used.has(y));prev=cur;cur=nx}
   (out.lines||(out.lines=[])).push({w:P[st0].it.w,pts:line,sp:comp.map(x=>P[x].it.path[P[x].k])})}}
 return out}
// Decide which drawn items are walls. Widths are in page points (viewport scale 1).
function pickWalls(items,pageW,pageH,texts,mmPt){const byLayer=layerWalls(items,pageW,pageH,texts,mmPt);if(byLayer)return byLayer;
 const neutral=c=>c&&Math.max(...c)-Math.min(...c)<45;
 const lum=c=>(c[0]*.3+c[1]*.59+c[2]*.11)/255;
 const len=p=>{let L=0;for(const s of p)for(let i=1;i<s.length;i++)L+=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);return L};
 const box=p=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of p)for(const[x,y]of s){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}return[x0,y0,x1,y1]};
 const PM=Math.max(pageW,pageH);
 // grid and other dashed lines drawn as many short collinear pieces
 const lines=new Map();items.forEach((it,n)=>{if(it.k!=="s")return;for(const sg of it.path){if(sg.length!==2)continue;const[a,b]=sg;const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.5)continue;
  if(Math.abs(dy)<.3){const k="h"+Math.round(a[1]*2);let g=lines.get(k);if(!g)lines.set(k,g=[]);g.push([n,Math.min(a[0],b[0]),Math.max(a[0],b[0]),L])}
  else if(Math.abs(dx)<.3){const k="v"+Math.round(a[0]*2);let g=lines.get(k);if(!g)lines.set(k,g=[]);g.push([n,Math.min(a[1],b[1]),Math.max(a[1],b[1]),L])}}});
 const dashed=new Set();for(const g of lines.values()){if(g.length<10)continue;const span=Math.max(...g.map(q=>q[2]))-Math.min(...g.map(q=>q[1]));if(span<PM*.2)continue;const ls=g.map(q=>q[3]).sort((a,b)=>a-b);if(ls[ls.length>>1]>=PM*.02)continue;g.sort((a,b)=>a[1]-b[1]);let cov=0,e=-1e9;for(const q of g){if(q[2]<=e)continue;cov+=q[2]-Math.max(q[1],e);e=q[2]}if(cov/span<.86)for(const q of g)dashed.add(q[0])}
 const hist=new Map();items.forEach((it,n)=>{if(it.k==="s"&&it.w>0.01&&!it.d&&!dashed.has(n)&&neutral(it.c)&&lum(it.c)<.8){const k=Math.round(it.w*100)/100;hist.set(k,(hist.get(k)||0)+len(it.path))}});
 let mode=0,best=-1;for(const[k,v]of hist)if(v>best){best=v;mode=k}
 const thr=Math.max(mode*1.5,0.05);const longL=PM*.06;
 const CS=PM*.02,tg=new Map();for(const t of texts||[]){const k=Math.floor(t.x/CS)+","+Math.floor(t.y/CS);let a=tg.get(k);if(!a)tg.set(k,a=[]);a.push(t)}
 const hasText=b=>{for(let gx=Math.floor(b[0]/CS);gx<=Math.floor(b[2]/CS);gx++)for(let gy=Math.floor(b[1]/CS);gy<=Math.floor(b[3]/CS);gy++){const a=tg.get(gx+","+gy);if(a)for(const t of a)if(t.x>b[0]&&t.x<b[2]&&t.y>b[1]&&t.y<b[3])return true}return false};
 const keep=[],thin=[];
 items.forEach((it,n)=>{const b=box(it.path),bw=b[2]-b[0],bh=b[3]-b[1];
  if(bw>pageW*.85||bh>pageH*.85)return; // sheet frame, title block divider
  if(Math.max(bw,bh)<PM*.035&&hasText(b))return; // grid bubbles, tags, markers
  if(it.k==="s"){if(it.d||dashed.has(n)||!neutral(it.c)||lum(it.c)>.72)return;
   if(it.w>=thr){keep.push({k:"s",w:it.w,path:it.path});return}
   if(lum(it.c)<.6)thin.push({k:"s",w:0,path:it.path});
   for(const sg of it.path)if(sg.length===2&&Math.hypot(sg[1][0]-sg[0][0],sg[1][1]-sg[0][1])>=longL&&lum(it.c)<.45)keep.push({k:"s",w:0,path:[sg],long:1})}
  else{if(it.p||!neutral(it.c))return;const l=lum(it.c);if(l>.9)return;
   if(bw*bh>pageW*pageH*.04)return;keep.push({k:"f",path:it.path})}});
 // doors: a quarter arc is the swing, the hinge is its centre. Close the opening with the two radii
 const bz=(q,t)=>{const u=1-t;return[u*u*u*q[0][0]+3*u*u*t*q[1][0]+3*u*t*t*q[2][0]+t*t*t*q[3][0],u*u*u*q[0][1]+3*u*u*t*q[1][1]+3*u*t*t*q[2][1]+t*t*t*q[3][1]]};
 const rMin=mmPt?500/mmPt:PM*.004,rMax=mmPt?1500/mmPt:PM*.025;let doors=0;const seen=new Set();
 for(const it of items){if(!it.arcs||it.k!=="s"||(it.c&&Math.max(...it.c)-Math.min(...it.c)>80))continue;
  for(const run of it.arcs){const S=run[0][0],E=run[run.length-1][3];const M=run.length%2?bz(run[run.length>>1],.5):run[run.length/2][0];
   const ax=S[0],ay=S[1],bx=M[0],by=M[1],cx=E[0],cy=E[1];const dd=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));if(Math.abs(dd)<1e-6)continue;
   const ux=((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/dd,uy=((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/dd;
   const rr=Math.hypot(ax-ux,ay-uy);if(rr<rMin||rr>rMax)continue;
   const v1=[ax-ux,ay-uy],v2=[cx-ux,cy-uy];const ang=Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/(rr*Math.hypot(v2[0],v2[1])))))*180/Math.PI;if(ang<70||ang>110)continue;
   const key=Math.round(ux)+","+Math.round(uy)+","+Math.round(rr);if(seen.has(key))continue;seen.add(key);doors++;
   keep.push({k:"s",w:Math.max(thr,.6),path:[[[ux,uy],S],[[ux,uy],E]],door:1})}}
 keep.thin=thin;return{keep,mode,thr,dashed:dashed.size,doors}}

function rasterWalls(keep,W,H,M,minPx){const a=rasterRaw(keep,W,H,M,minPx);if(!keep.thin)return a;
 // dense hatching (solid facades, poche drawn as many lines) becomes a wall where it is solid
 const b=rasterRaw(keep.thin,W,H,M,1);const e=new Uint8Array(W*H);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;e[i]=b[i]&b[i-1]&b[i+1]&b[i-W]&b[i+W]&b[i-W-1]&b[i-W+1]&b[i+W-1]&b[i+W+1]}
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(e[i]){a[i]=1;a[i-1]=1;a[i+1]=1;a[i-W]=1;a[i+W]=1;a[i-W-1]=1;a[i-W+1]=1;a[i+W-1]=1;a[i+W+1]=1}}
 return a}
function rasterRaw(keep,W,H,M,minPx){const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle="#000";x.strokeStyle="#000";x.lineCap="round";x.lineJoin="round";
 const tp=([a,b])=>[M[0]*a+M[2]*b+M[4],M[1]*a+M[3]*b+M[5]];const s=Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]));
 for(const it of keep){x.beginPath();for(const sp of it.path){const p0=tp(sp[0]);x.moveTo(p0[0],p0[1]);for(let i=1;i<sp.length;i++){const p=tp(sp[i]);x.lineTo(p[0],p[1])}}
  if(it.k==="f")x.fill();else{x.lineWidth=Math.max(minPx,it.w*s);x.stroke()}}
 const d=x.getImageData(0,0,W,H).data;const m=new Uint8Array(W*H);for(let i=0;i<W*H;i++)m[i]=d[i*4]<128?1:0;c.width=c.height=1;return m}

// chamfer distance to nearest wall pixel, in px
function distMap(m,W,H){const D=new Float32Array(W*H);const INF=1e9;for(let i=0;i<W*H;i++)D[i]=m[i]?0:INF;const a=1,b=1.4142;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let v=D[i];if(!v)continue;if(x>0)v=Math.min(v,D[i-1]+a);if(y>0){v=Math.min(v,D[i-W]+a);if(x>0)v=Math.min(v,D[i-W-1]+b);if(x<W-1)v=Math.min(v,D[i-W+1]+b)}D[i]=v}
 for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;let v=D[i];if(!v)continue;if(x<W-1)v=Math.min(v,D[i+1]+a);if(y<H-1){v=Math.min(v,D[i+W]+a);if(x<W-1)v=Math.min(v,D[i+W+1]+b);if(x>0)v=Math.min(v,D[i+W-1]+b)}D[i]=v}
 return D}

function scaleFromText(items,pageW,pageH){ // items: {s,x,y,h} in page points
 const ok=[10,20,25,50,75,100,125,150,200,250,500];let S=null;
 for(const it of items){let m=it.s.match(/\b1\s*:\s*(\d{2,3})\b/);if(m&&ok.includes(+m[1])){S=+m[1];break}
  if(/^1\s*:$/.test(it.s)){const n=items.filter(o=>/^\d{2,3}$/.test(o.s)&&ok.includes(+o.s)&&Math.abs(o.y-it.y)<it.h*3&&o.x>it.x-it.h&&o.x-it.x<it.h*12).sort((a,b)=>Math.abs(a.y-it.y)-Math.abs(b.y-it.y))[0];if(n){S=+n.s;break}}}
 if(!S)return null;
 const longMM=Math.max(pageW,pageH)*25.4/72;let f=1;
 const paper=items.map(o=>o.s.match(/\b(A[0-4])\b/)).find(Boolean);
 if(paper){const want=PAPER.find(p=>p[1]===paper[1]);if(want&&Math.abs(want[0]-longMM)/want[0]>.08)f=want[0]/longMM}
 return S*f*25.4/72} // real mm per page point

// connected components on a small grid, returns label array and count
function components(m,W,H){const L=new Int32Array(W*H);let n=0;const q=new Int32Array(W*H);
 for(let s=0;s<W*H;s++){if(!m[s]||L[s])continue;n++;let h=0,t=0;q[t++]=s;L[s]=n;while(h<t){const i=q[h++],x=i%W,y=(i-x)/W;const nb=[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1];for(const j of nb)if(j>=0&&m[j]&&!L[j]){L[j]=n;q[t++]=j}}}
 return{L,n}}

// find the drawing area: the cluster of walls holding most room names
// the title block: a strip on the right or at the bottom full of sheet words
const TITLEW=/^(scale|drawn|drawn by|checked|check|revision|rev\.?|project|client|title|date|drawing|sheet|originator|number|status|approved|issue|key plan|general notes|proj\.?|location|reason for issue)$/i;
function titleCut(texts,pageW,pageH){const t=texts.filter(o=>TITLEW.test(o.s));if(t.length<4)return null;const xs=t.map(o=>o.x/pageW).sort((a,b)=>a-b),ys=t.map(o=>o.y/pageH).sort((a,b)=>a-b);const mx=xs[xs.length>>1],my=ys[ys.length>>1];
 if(mx>.7)return{x:xs[Math.floor(xs.length*.1)]-.01};if(my>.7)return{y:ys[Math.floor(ys.length*.1)]-.01};return null}
// the sheet frame and the title strip: a line across almost the whole sheet, right or bottom. The plan is cut just before it.
function sheetCut(items,cut,pageW,pageH){if(!items||items.length<40)return cut;const k=600/Math.max(pageW,pageH);const W=Math.ceil(pageW*k),H=Math.ceil(pageH*k);let m;try{m=rasterRaw(items,W,H,[k,0,0,k,0,0],1)}catch(e){return cut}
 const col=x=>{let c=0;for(let y=0;y<H;y++)if(m[y*W+x]||x+1<W&&m[y*W+x+1])c++;return c/H},row=y=>{let c=0;for(let x=0;x<W;x++)if(m[y*W+x]||y+1<H&&m[(y+1)*W+x])c++;return c/W};
 const r=Object.assign({},cut||{});let fx=null,fy=null;
 // a title block found by its words: move the cut to the strip's border line just left of the words
 for(let x=Math.floor(W*.6);x<Math.floor(W*.975);x++)if(col(x)>=.955){fx=x/W;break}
 for(let y=Math.floor(H*.6);y<Math.floor(H*.975);y++)if(row(y)>=.955){fy=y/H;break}
 if(fx!=null&&(r.x==null||Math.abs(r.x-fx)<.08||fx<r.x))r.x=fx-1.5/W;
 if(fy!=null&&(r.y==null||Math.abs(r.y-fy)<.08||fy<r.y))r.y=fy-1.5/H;
 if(r.x!=null&&r.y!=null){if(cut&&cut.x!=null&&cut.y==null&&fy==null)delete r.y}
 return r.x!=null||r.y!=null?r:null}
function findCrop(keep,pageW,pageH,labels,cut){const k=600/Math.max(pageW,pageH);const W=Math.ceil(pageW*k),H=Math.ceil(pageH*k);
 const m=rasterRaw(keep,W,H,[k,0,0,k,0,0],1);if(cut){for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(cut.x!=null&&x/W>cut.x||cut.y!=null&&y/H>cut.y)m[y*W+x]=0;labels=labels.filter(l=>!(cut.x!=null&&l.x>cut.x||cut.y!=null&&l.y>cut.y))}const D=distMap(m,W,H);const g=new Uint8Array(W*H);const R=Math.max(4,Math.round(W*.02));for(let i=0;i<W*H;i++)g[i]=D[i]<=R?1:0;
 const{L,n}=components(g,W,H);if(!n)return[0,0,1,1];const cnt=new Float64Array(n+1),px=new Float64Array(n+1);for(let i=0;i<W*H;i++)if(L[i])px[L[i]]++;
 const rr=Math.round(W*.025);for(const l of labels){const x=Math.min(W-1,Math.round(l.x*W)),y=Math.min(H-1,Math.round(l.y*H));let bl=0,bd=1e9;for(let yy=Math.max(0,y-rr);yy<Math.min(H,y+rr);yy++)for(let xx=Math.max(0,x-rr);xx<Math.min(W,x+rr);xx++){const v=L[yy*W+xx];if(v){const d=(xx-x)**2+(yy-y)**2;if(d<bd){bd=d;bl=v}}}if(bl)cnt[bl]+=1}
 let b=1;for(let i=2;i<=n;i++)if(cnt[i]*1e7+px[i]>cnt[b]*1e7+px[b])b=i;const use=new Uint8Array(n+1);for(let i=1;i<=n;i++)use[i]=i===b||cnt[i]>=1?1:0;
 let x0=W,y0=H,x1=0,y1=0;for(let i=0;i<W*H;i++)if(use[L[i]]&&m[i]){const x=i%W,y=(i-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}

 const mx=(x1-x0)*.03+3,my=(y1-y0)*.03+3;return[Math.max(0,(x0-mx)/W),Math.max(0,(y0-my)/H),Math.min(1,(x1+mx)/W),Math.min(1,(y1+my)/H)]}

// Moore boundary tracing of the largest blob with id v in grid R
function trace(R,W,H,v){let s=-1;for(let i=0;i<W*H;i++)if(R[i]===v){s=i;break}if(s<0)return null;
 const dx=[1,1,0,-1,-1,-1,0,1],dy=[0,1,1,1,0,-1,-1,-1];const at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&R[y*W+x]===v;
 let x=s%W,y=(s-x)/W;const sx=x,sy=y;const pts=[[x,y]];let dir=7;let guard=0;
 do{let found=false;for(let k=0;k<8;k++){const d=(dir+6+k)%8;const nx=x+dx[d],ny=y+dy[d];if(at(nx,ny)){x=nx;y=ny;dir=d;found=true;break}}
  if(!found)break;pts.push([x,y]);if(++guard>W*H*2)break}while(!(x===sx&&y===sy));
 return pts}

// nearly level or plumb edges become exactly level or plumb, like walls on a drawing
function ortho(p){const q=p.map(a=>a.slice());const n=q.length;for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n];const dx=b[0]-a[0],dy=b[1]-a[1];
 if(Math.abs(dy)<=Math.abs(dx)*.12){const m=(a[1]+b[1])/2;a[1]=m;b[1]=m}else if(Math.abs(dx)<=Math.abs(dy)*.12){const m=(a[0]+b[0])/2;a[0]=m;b[0]=m}}
 return q.filter((a,i)=>{const b=q[(i+1)%n];return Math.hypot(b[0]-a[0],b[1]-a[1])>.5})}
function rdpA(pts,eps){if(pts.length<3)return pts.slice();let dm=0,ix=0;const a=pts[0],b=pts[pts.length-1];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;
 for(let i=1;i<pts.length-1;i++){const d=Math.abs(dy*pts[i][0]-dx*pts[i][1]+b[0]*a[1]-b[1]*a[0])/L;if(d>dm){dm=d;ix=i}}
 if(dm>eps){const l=rdpA(pts.slice(0,ix+1),eps),r=rdpA(pts.slice(ix),eps);return l.slice(0,-1).concat(r)}return[a,b]}

// main: segment rooms. labels: {t,x,y} normalised to the crop. Returns rooms with pts normalised to the crop.

// wall mask of the kept area, with a free margin P around it. Returns grid in mask px.
function buildMask(keep,crop,pageW,pageH,mmPt){
 const cw=(crop[2]-crop[0])*pageW,ch=(crop[3]-crop[1])*pageH;const k=1800/Math.max(cw,ch);
 const mmPx=mmPt?mmPt/k:null;const RB=Math.round((mmPx?6000/mmPx:150)),P=RB+4;
 const W=Math.round(cw*k)+2*P,H=Math.round(ch*k)+2*P;
 const M=[k,0,0,k,-crop[0]*pageW*k+P,-crop[1]*pageH*k+P];const m=rasterWalls(keep,W,H,M,1.5);
 // the wall lines themselves, in mask pixels, so room outlines can sit exactly on them
 const sg=[],ws=[];for(const it of keep)for(const sp of it.path)for(let i=1;i<sp.length;i++){const a=sp[i-1],b=sp[i];const x0=M[0]*a[0]+M[4],y0=M[3]*a[1]+M[5],x1=M[0]*b[0]+M[4],y1=M[3]*b[1]+M[5];if((x0<0&&x1<0)||(y0<0&&y1<0)||(x0>W&&x1>W)||(y0>H&&y1>H))continue;sg.push(x0,y0,x1,y1);if(!it.door)ws.push(x0,y0,x1,y1)}
 const dk=keep.filter(it=>it.door);const dm=dk.length?rasterWalls(dk,W,H,M,1.5):null;
 const swings=(keep.swings||[]).map(([h,C,O,r])=>[[M[0]*h[0]+M[4],M[3]*h[1]+M[5]],[M[0]*C[0]+M[4],M[3]*C[1]+M[5]],[M[0]*O[0]+M[4],M[3]*O[1]+M[5]],r*k]);
 return{m,W,H,P,mmPx,segs:new Float32Array(sg),wsegs:new Float32Array(ws),dm,swings}}
// move outline corners onto the nearest wall line or wall corner (within a few pixels)
function snapPoly(pts,segs,W,H,rs){if(!segs||!segs.length||!pts||pts.length<3)return pts;const cs=8,gw=Math.ceil(W/cs)+1;
 let g=segs.grid;if(!g){g=new Map();const add=(cx,cy,s)=>{const k=cy*gw+cx;let a=g.get(k);if(!a)g.set(k,a=[]);if(a[a.length-1]!==s)a.push(s)};
  for(let s=0;s<segs.length;s+=4){const x0=segs[s],y0=segs[s+1],x1=segs[s+2],y1=segs[s+3];const L=Math.hypot(x1-x0,y1-y0);const n=Math.max(1,Math.ceil(L/(cs/2)));
   for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;const cx=Math.floor(x/cs),cy=Math.floor(y/cs);if(cx<0||cy<0||cx>=gw)continue;add(cx,cy,s)}}segs.grid=g}
 const out=[];for(const p of pts){const cx=Math.floor(p[0]/cs),cy=Math.floor(p[1]/cs);let be=null,bd=rs*rs,bs=null,bsd=rs*rs;const seen=new Set();
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=g.get((cy+dy)*gw+cx+dx);if(!a)continue;for(const s of a){if(seen.has(s))continue;seen.add(s);
   const x0=segs[s],y0=segs[s+1],x1=segs[s+2],y1=segs[s+3];for(const[ex,ey]of[[x0,y0],[x1,y1]]){const d=(ex-p[0])**2+(ey-p[1])**2;if(d<bd){bd=d;be=[ex,ey]}}
   const vx=x1-x0,vy=y1-y0,l2=vx*vx+vy*vy||1;const t=Math.max(0,Math.min(1,((p[0]-x0)*vx+(p[1]-y0)*vy)/l2));const qx=x0+t*vx,qy=y0+t*vy;const d=(qx-p[0])**2+(qy-p[1])**2;if(d<bsd){bsd=d;bs=[qx,qy]}}}
  out.push(be&&bd<=(rs*.8)**2?be:bs||p)}
 // drop repeated and straight-through points
 const q=[];for(const p of out){const l=q[q.length-1];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1])>.3)q.push(p)}
 for(let i=0;i<q.length&&q.length>3;){const a=q[(i+q.length-1)%q.length],b=q[i],c=q[(i+1)%q.length];const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(cr<.25)q.splice(i,1);else i++}
 return q.length>=3?q:pts}
// walls from a picture of a plan: dark, grey or black pixels
function maskFromImage(img,iw,ih){const k=Math.min(1,1800/Math.max(iw,ih));const w=Math.round(iw*k),h=Math.round(ih*k);const RB=150,P=RB+4;const W=w+2*P,H=h+2*P;
 const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,P,P,w,h);
 const d=x.getImageData(0,0,W,H).data;const a=new Uint8Array(W*H);for(let i=0;i<W*H;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];a[i]=(r*.3+g*.59+b*.11)<105&&Math.max(r,g,b)-Math.min(r,g,b)<60?1:0}
 // keep strokes at least 2 px thick
 const m=new Uint8Array(W*H);for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X;if(a[i]&&(a[i-1]&&a[i+1]||a[i-W]&&a[i+W])&&(a[i-1]+a[i+1]+a[i-W]+a[i+W]>=3))m[i]=1}
 c.width=c.height=1;return{m,W,H,P,mmPx:guessMmPx(m,W,H)}}
// typical wall thickness in px from short runs of wall pixels, gives a rough mm per px
function guessMmPx(m,W,H){const runs=[];for(let y=0;y<H;y+=3){let n=0;for(let x=0;x<W;x++){if(m[y*W+x])n++;else{if(n>=2&&n<=60)runs.push(n);n=0}}}
 for(let x=0;x<W;x+=3){let n=0;for(let y=0;y<H;y++){if(m[y*W+x])n++;else{if(n>=2&&n<=60)runs.push(n);n=0}}}
 if(runs.length<50)return null;runs.sort((a,b)=>a-b);const t=runs[Math.floor(runs.length*.6)];return Math.max(8,Math.min(80,200/t))}
// everything outside the building: close the walls with a large radius from the sheet edge
function envelope(m,W,H,mmPx,D,P){const RB=Math.min(Math.round(mmPx?6000/mmPx:150),P?P-4:1e9);const N=W*H;const core=new Uint8Array(N);const q=new Int32Array(N);let h=0,t=0;
 for(let x=0;x<W;x++)for(const y of[0,H-1]){const i=y*W+x;if(!core[i]){core[i]=1;q[t++]=i}}for(let y=0;y<H;y++)for(const x of[0,W-1]){const i=y*W+x;if(!core[i]){core[i]=1;q[t++]=i}}
 while(h<t){const i=q[h++],x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!core[j]&&D[j]>RB){core[j]=1;q[t++]=j}}
 const DO=distMap(core,W,H);const out=new Uint8Array(N);for(let i=0;i<N;i++)out[i]=DO[i]<=RB?1:0;return out}
// grow rooms from seeds. seeds: [{x,y,v,block}] in mask px. reg: Int32Array (0 free, -1 taken by something else)
function growRooms(G,seeds,reg){const{m,W,H,mmPx,D,out}=G;const N=W*H;const px=mm=>mmPx?mm/mmPx:mm/40;
 const q=new Int32Array(N);let h=0,t=0;const gd=new Uint16Array(N);const GM=Math.min(65000,Math.round(px(16000)));
 const R1=Math.max(3,Math.round(px(800))),R2=Math.max(2,Math.round(px(380)));
 const capped=new Set();
 // growth is fast in open space and slow through narrow places, so neighbouring rooms meet at the doors and necks between them
 const Dc=Math.max(4,px(2000));const cost=new Int32Array(N);const INF=0x7fffffff;
 const hk=[],hv=[];let hn=0;const hpush=(k,v)=>{let i=hn++;hk[i]=k;hv[i]=v;while(i>0){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v};
 const hpop=()=>{const v=hv[0];const k=hk[--hn],vv=hv[hn];let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=vv;return v};
 const lim=new Map(),nar=new Map();const nrun=new Uint16Array(N);const NRUN=Math.round(px(1200));
 const grow=(R,list,cap=GM)=>{cost.fill(INF);hn=0;for(const s of list){if(!reg[s.i]){reg[s.i]=s.v;gd[s.i]=0;cost[s.i]=0;hpush(0,s.i)}}
  while(hn){const k0=hk[0];const i=hpop();if(k0>cost[i])continue;const x=i%W,v=reg[i];if(gd[i]>=cap){capped.add(v);continue}const lv=lim.get(v)||1e9,nv=nar.get(v)||0;
   for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||out[j]||D[j]<=R||D[j]>lv)continue;if(reg[j]&&cost[j]===INF)continue;
    // a big room does not run on along a long corridor: at most a few metres into a much narrower passage
    // steps towards a wall (filling a big room's edge) do not count, steps along a narrow passage do
    const nr=D[j]<nv?(D[j]<D[i]-.5?nrun[i]:nrun[i]+1):0;if(nr>NRUN)continue;
    const nc=k0+Math.round(10*Dc/Math.min(D[j],Dc));if(nc<cost[j]){reg[j]=v;cost[j]=nc;gd[j]=gd[i]+1;nrun[j]=nr;hpush(nc,j)}}}};
 // open areas at a given clearance, so a name printed on a table or a bath does not end up as a room of its own
 const comps={};const compOf=R=>{if(comps[R])return comps[R];const C=new Int32Array(N),A=[0];let n=0;
  for(let s0=0;s0<N;s0++){if(C[s0]||!(D[s0]>R)||out[s0])continue;n++;let a=0;h=0;t=0;q[t++]=s0;C[s0]=n;while(h<t){const i=q[h++],x=i%W;a++;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!C[j]&&D[j]>R&&!out[j]){C[j]=n;q[t++]=j}}A.push(a)}
  return comps[R]={C,A}};
 const minA=mmPx?1e6/(mmPx*mmPx):N*.0002;
 // where a name starts growing: the nearest roomy spot that can be reached from the name without crossing a wall
 const vis=new Uint8Array(N),sdist=new Uint16Array(N);let sq=new Int32Array(1<<16);
 const reach=(s,lim,f)=>{const x=Math.round(s.x),y=Math.round(s.y);let hh=0,tt=0;const seen=[];const push=(i,d)=>{if(tt>=sq.length){const nq=new Int32Array(sq.length*2);nq.set(sq);sq=nq}vis[i]=1;sdist[i]=d;sq[tt++]=i;seen.push(i)};
  const st0=[[0,0]];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx||dy)st0.push([dx,dy]);st0.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
  for(const[dx,dy]of st0){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const i=yy*W+xx;if(!m[i]&&!out[i]&&!vis[i])push(i,0)}
  let res=-1;while(hh<tt){const i=sq[hh++];const r_=f(i);if(r_){res=i;break}if(sdist[i]>=lim)continue;const xi=i%W;for(const j of[xi>0?i-1:-1,xi<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!vis[j]&&!m[j]&&!out[j])push(j,sdist[i]+1)}
  for(const i of seen)vis[i]=0;return res};
 const spot=(s,R)=>{const{C,A}=compOf(R);const r=Math.round(Math.max(R*2.5,px(900)));let small=-1;
  let d0=-1;const extra=Math.round(px(500));const i=reach(s,r,i=>{if(!C[i]||reg[i])return false;if(A[C[i]]>=minA)return d0<0||sdist[i]<=d0+extra;if(small<0){small=i;d0=sdist[i]}return false});return i>=0?i:small};
 // pass 1: open rooms, openings up to 1.6 m stay closed. pass 2: small rooms with a tighter gap
 const s1=[];for(const s of seeds){s.i=spot(s,R1);if(s.i>=0)s1.push(s)}const reg0=reg.slice();
 // how open the space right around each name is: a name in a lobby sees a narrow space, a name in a hall a wide one
 const dsd=new Map(),rr_=Math.round(px(1200));const openAt=s=>{let m_=0;const x0=Math.round(s.x),y0=Math.round(s.y);for(let y=Math.max(0,y0-rr_);y<Math.min(H,y0+rr_);y++)for(let x=Math.max(0,x0-rr_);x<Math.min(W,x0+rr_);x++){if((x-x0)**2+(y-y0)**2>rr_*rr_)continue;const i=y*W+x;if(!out[i]&&D[i]>m_&&D[i]<1e8)m_=D[i]}return m_};
 // the width of the name's own space: climb the clearance from the name to the middle of its space
 const climb=s=>{let i=s.i;if(i<0)return openAt(s);let steps=0;const maxSteps=Math.round(px(5000));
  for(;;){const x=i%W,y=Math.floor(i/W);let bj=-1,bd=D[i]+.01;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const j=yy*W+xx;if(out[j]||D[j]>1e8)continue;if(D[j]>bd){bd=D[j];bj=j}}
   if(bj<0||++steps>maxSteps)break;i=bj}s.top=i;return D[i]};
 for(const s of seeds)dsd.set(s.v,s.i>=0?climb(s):openAt(s));
 // a name in a narrow space (a lobby, a corridor) does not spill into a much wider open space next to it
 for(const s of seeds){const d=dsd.get(s.v);if(d<px(2200))lim.set(s.v,Math.max(1.5*d,d+px(500)));else nar.set(s.v,.4*d)}
 grow(R1,s1);
 // a big open space far from every name (a terrace past a lobby, a courtyard) gets a seed of its own,
 // so the room whose name sits next to it does not swallow it. These spaces stay unnamed.
 {const far=10*px(12000),near=10*px(4000),wide=Math.max(R1+1,px(2000)),open_=Math.max(R1+1,px(1500)),minA2=mmPx?15e6/(mmPx*mmPx):N*.003;const C=new Int32Array(N);const virt=[];let n=0;
  // how open the space right around each name is: a name in a lobby sees a narrow space, a name in a hall a wide one
  // the widest passage from any name to each spot (a name counts as wide as the space around it)
  const bw=new Float32Array(N);hn=0;for(const s of s1)for(const i0 of[s.i,s.top]){if(i0==null||i0<0)continue;const v0=Math.min(dsd.get(s.v)||0,D[i0]>1e8?0:D[i0]);if(v0>bw[i0]){bw[i0]=v0;hpush(-v0,i0)}}
  while(hn){const k0=-hk[0];const i=hpop();if(k0<bw[i])continue;const x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||out[j]||D[j]<=R1||reg0[j])continue;const nb=Math.min(k0,D[j]);if(nb>bw[j]){bw[j]=nb;hpush(-nb,j)}}}
  // open space far from every name, or reached only through a passage much narrower than itself (a terrace past a lobby)
  const isC=i=>!out[i]&&!reg0[i]&&(D[i]>=wide&&cost[i]>far||D[i]>=open_&&cost[i]>near&&bw[i]<.6*D[i]);
  for(let s0=0;s0<N;s0++){if(C[s0]||!isC(s0))continue;n++;let a=0,bi=s0;h=0;t=0;q[t++]=s0;C[s0]=n;
   while(h<t){const i=q[h++],x=i%W;a++;if(D[i]>D[bi])bi=i;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!C[j]&&isC(j)){C[j]=n;q[t++]=j}}
   if(a>=minA2&&virt.length<40)virt.push({x:bi%W,y:Math.floor(bi/W),v:1e6+virt.length,block:1,virt:1,i:bi})}
  if(typeof dbg!=="undefined")dbg.virt=virt.map(v=>[v.x,v.y]);if(virt.length){reg.set(reg0);capped.clear();grow(R1,s1.concat(virt))}}
 const s2=[];for(const s of seeds)if(s.i<0||reg[s.i]!==s.v){s.i=spot(s,R2);if(s.i>=0)s2.push(s)}grow(R2,s2,Math.min(GM,Math.round(px(6000))));
 // a tiny room no clearance fits (a store, a WC): it gets its own walled space, if that space is small
 {const tinyMax=Math.round(mmPx?12e6/(mmPx*mmPx):N*.002);for(const s of seeds){if(s.block||(s.i>=0&&reg[s.i]===s.v))continue;const got=[];
   const st=reach(s,Math.round(px(1200)),i=>!reg[i]);if(st<0)continue;h=0;t=0;q[t++]=st;reg[st]=s.v;let big=false;
   while(h<t){const i=q[h++],x=i%W;if(t>tinyMax){big=true;break}for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<N&&!reg[j]&&!m[j]&&!out[j]){reg[j]=s.v;q[t++]=j}}
   if(big){for(let k=0;k<t;k++)reg[q[k]]=0;continue}s.i=st}}
 // grow back into the strip next to walls
 // square steps keep right-angle corners square; a diagonal step needs both side cells open
 // far open areas (unnamed) grow back to the walls too, so no thin strip is left round them
 const dist=new Uint16Array(N);h=0;t=0;const own=new Set(seeds.map(s=>s.v));if(G.organize)for(let i=0;i<N;i++){const v=reg[i];if(v>=1e6&&v<2e6)own.add(v)}for(let i=0;i<N;i++)if(own.has(reg[i]))q[t++]=i;
 const ok=j=>j>=0&&j<N&&!reg[j]&&!m[j]&&!out[j];
 while(h<t){const i=q[h++],x=i%W;if(dist[i]>=R1+1)continue;const v=reg[i],dn=dist[i]+1;const L=x>0,Rr=x<W-1;
  const lft=L?i-1:-1,rgt=Rr?i+1:-1,up=i-W,dw=i+W;
  for(const j of[lft,rgt,up,dw])if(ok(j)){reg[j]=v;dist[j]=dn;q[t++]=j}
  const free=j=>j>=0&&j<N&&!m[j];
  if(L&&free(lft)&&free(up)&&ok(up-1)){reg[up-1]=v;dist[up-1]=dn;q[t++]=up-1}if(Rr&&free(rgt)&&free(up)&&ok(up+1)){reg[up+1]=v;dist[up+1]=dn;q[t++]=up+1}
  if(L&&free(lft)&&free(dw)&&ok(dw-1)){reg[dw-1]=v;dist[dw-1]=dn;q[t++]=dw-1}if(Rr&&free(rgt)&&free(dw)&&ok(dw+1)){reg[dw+1]=v;dist[dw+1]=dn;q[t++]=dw+1}}
 // small closed-off pockets (a WC or shower alcove off a bathroom, a niche) join the room they open into
 {const pocketMax=mmPx?6e6/(mmPx*mmPx):N*.001,thick=px(250);const C2=new Int32Array(N);let n2=0;
  for(let s0=0;s0<N;s0++){if(C2[s0]||m[s0]||out[s0]||reg[s0])continue;n2++;h=0;t=0;q[t++]=s0;C2[s0]=n2;let dmax=0,touchOut=false;const cnt=new Map();
   while(h<t){const i=q[h++],x=i%W;if(D[i]>dmax)dmax=D[i];
    for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N)continue;if(out[j]){touchOut=true;continue}if(m[j])continue;const r_=reg[j];if(r_>0){if(own.has(r_))cnt.set(r_,(cnt.get(r_)||0)+1)}else if(r_===0&&!C2[j]){C2[j]=n2;q[t++]=j}}}
   if(t>pocketMax||touchOut||dmax<thick||!cnt.size)continue;let bv=0,bc=0,tot=0;for(const[v,c]of cnt){tot+=c;if(c>bc){bc=c;bv=v}}if(bc<tot*.75)continue;
   for(let k=0;k<t;k++)reg[q[k]]=bv}}
 const tO=performance.now();const final=G.organize?organize(G,seeds,reg):seeds.filter(s=>!s.block&&s.i>=0);if(typeof dbg!=="undefined")dbg.tOrg=Math.round(performance.now()-tO);
 const area=new Map();for(let i=0;i<N;i++)if(reg[i]>0)area.set(reg[i],(area.get(reg[i])||0)+1);
 if(typeof dbg!=="undefined")dbg.seeds=seeds.map(s=>({t:s.t,x:Math.round(s.x),y:Math.round(s.y),sx:s.i>=0?s.i%W:-1,sy:s.i>=0?Math.floor(s.i/W):-1,block:!!s.block,a:area.get(s.v)||0,cap:capped.has(s.v),open:(dsd.get(s.v)||0)*(mmPx||40)/1000,lim:lim.has(s.v)}));
 const tC=performance.now();if(G.organize)closeRooms(G,reg,final.map(s=>s.v),Math.max(2,Math.round(px(225))));if(G.organize)fillPockets(G,reg,final.map(s=>s.v));onePiece(G,reg,final.map(s=>s.v));if(typeof dbg!=="undefined")dbg.tClose=Math.round(performance.now()-tC);const tT=performance.now();
 const res=[];for(const s of final){const a=area.get(s.v)||0;if(a<(mmPx?1.2e6/(mmPx*mmPx):N*.0003))continue;
  const p=trace(reg,W,H,s.v);if(!p||p.length<8)continue;let f=0,fd=0;p.forEach((qq,i)=>{const d=(qq[0]-p[0][0])**2+(qq[1]-p[0][1])**2;if(d>fd){fd=d;f=i}});
  let poly=ortho(rdpA(p.slice(0,f+1),2).slice(0,-1).concat(rdpA(p.slice(f),2).slice(0,-1)));if(poly.length<3)continue;
  // a corridor running round a core has a hole: the outline goes round the outside, then over a bridge round the hole
  if(G.organize)for(const h of holesOf(G,reg,s.v,mmPx?3e6/(mmPx*mmPx):N*.0008))poly=keyhole(poly,h);
  res.push({s,pts:poly,area:a,cap:capped.has(s.v)&&!s.synth&&!s.contd})}
 if(typeof dbg!=="undefined")dbg.tTrace=Math.round(performance.now()-tT);
 return res}
// each room is one piece: a bit cut off from it (a sliver behind a door line) goes back to no room, so the outline is the room's own
function onePiece(G,reg,vs){const{W,H,mmPx,out}=G;const N=W*H;const want=new Set(vs);const C=new Int32Array(N);const sz=[0];const best=new Map();const q=new Int32Array(N);let nc=0;const own=[0];
 const px=mm=>mmPx?mm/mmPx:mm/40;const minA=mmPx?4e5/(mmPx*mmPx):N/1000;const K=Math.max(3,Math.round(px(350)));
 for(let s0=0;s0<N;s0++){const v=reg[s0];if(v<=0||C[s0]||!want.has(v))continue;nc++;let h=0,t=0;q[t++]=s0;C[s0]=nc;
  while(h<t){const i=q[h++],x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||C[j]||reg[j]!==v)continue;C[j]=nc;q[t++]=j}}
  sz[nc]=t;own[nc]=v;const b=best.get(v);if(!b||t>sz[b])best.set(v,nc)}
 // a piece cut off by a door line: join it to the main part by a short bridge across the line, otherwise drop it
 const par=new Int32Array(N),dep=new Int16Array(N),seen=new Int32Array(N);const keep=new Uint8Array(nc+1);
 for(let c=1;c<=nc;c++){const v=own[c];if(best.get(v)===c){keep[c]=1;continue}if(sz[c]<minA)continue;
  let h=0,t=0;for(let i=0;i<N;i++)if(C[i]===c){q[t++]=i;seen[i]=c;par[i]=-1;dep[i]=0}let hit=-1;
  while(h<t&&hit<0){const i=q[h++],x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N||seen[j]===c)continue;
    if(reg[j]===v&&C[j]===best.get(v)){hit=i;break}
    if(reg[j]>0||out&&out[j]||dep[i]>=K)continue;seen[j]=c;par[j]=i;dep[j]=dep[i]+1;q[t++]=j}}
  if(hit<0)continue;keep[c]=1;for(let i=hit;i>=0&&C[i]!==c;i=par[i]){reg[i]=v;const x=i%W;if(x<W-1&&reg[i+1]<=0&&!(out&&out[i+1]))reg[i+1]=v;if(reg[i+W]<=0&&i+W<N&&!(out&&out[i+W]))reg[i+W]=v}}
 for(let i=0;i<N;i++){const c=C[i];if(c&&!keep[c])reg[i]=0}}
function fillPockets(G,reg,vs){
 // 8. a small pocket of floor shut in only by thin lines (a door leaf drawn open against a wall, a WC bowl, a shower screen)
 // is part of the room on the other side of those lines. A gap inside a wall (too narrow to stand in) is not
 const{m,W,H,mmPx,D,out}=G;const N=W*H;const pa=mm2=>mmPx?mm2/(mmPx*mmPx):N*mm2/4e8;const px=mm=>mmPx?mm/mmPx:mm/40;const keepV=new Set(vs);const q=new Int32Array(N);
 {const C=new Int32Array(N);let nc=0;const maxA=pa(1.4e6),minD=px(130),cross=Math.max(2,Math.round(px(200)));let nfill=0;
  for(let s0=0;s0<N;s0++){if(reg[s0]||m[s0]||out[s0]||C[s0])continue;nc++;let h=0,t=0;q[t++]=s0;C[s0]=nc;let dmax=0,touchOut=false;
   while(h<t){const i=q[h++],x=i%W;if(D[i]>dmax&&D[i]<1e8)dmax=D[i];for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=N)continue;if(out[j]){touchOut=true;continue}if(m[j]||C[j]||reg[j])continue;C[j]=nc;q[t++]=j}}
   const pk=(why)=>{if(typeof dbg!=="undefined"&&t>200){let x0=W,y0=H;for(let k=0;k<t;k++){const x=q[k]%W,y=(q[k]/W)|0;if(x<x0)x0=x;if(y<y0)y0=y}(dbg.pk||(dbg.pk=[])).push([x0,y0,t,why])}};
   if(touchOut||t>maxA||dmax<minD){pk(touchOut?'out':t>maxA?'big':'thin');continue}
   const vote=new Map();let tot=0;
   for(let k=0;k<t;k++){const i=q[k],x=i%W,y=(i/W)|0;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x1=x+dx,y1=y+dy;if(x1<0||y1<0||x1>=W||y1>=H||!m[y1*W+x1])continue;
     let hit=0;for(let s=1;s<=cross+1;s++){const xx=x+dx*s,yy=y+dy*s;if(xx<0||yy<0||xx>=W||yy>=H){hit=-1;break}const j=yy*W+xx;if(m[j])continue;if(out[j]){hit=-1;break}hit=reg[j]>0&&keepV.has(reg[j])?reg[j]:-1;break}
     if(hit===0)hit=-1;tot++;if(hit>0)vote.set(hit,(vote.get(hit)||0)+1)}}
   let bv=0,bc=0;for(const[v,c]of vote)if(c>bc){bc=c;bv=v}
   if(!bv||bc<Math.max(6,tot*.08)){pk(['few',bc,tot]);continue}let other=0;for(const[v,c]of vote)if(v!==bv)other+=c;if(other>bc*.15){pk(['mixed',bc,other]);continue}pk(['ok',bv,bc]);
   for(let k=0;k<t;k++)reg[q[k]]=bv;nfill+=t}
  if(typeof dbg!=="undefined")dbg.pocketFill=nfill}
}
// holes of room v: small ones (a column standing in the room) become part of it, big ones come back as outlines
function holesOf(G,reg,v,minPx){const{W,H}=G;let x0=W,x1=-1,y0=H,y1=-1;for(let i=0;i<W*H;i++)if(reg[i]===v){const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return[];x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(W-1,x1+1);y1=Math.min(H-1,y1+1);const w=x1-x0+1,h=y1-y0+1;
 const L=new Int32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(reg[(y0+y)*W+x0+x]===v)L[y*w+x]=-1;
 const q=new Int32Array(w*h);let t=0;for(let x=0;x<w;x++)for(const y of[0,h-1]){const k=y*w+x;if(!L[k]){L[k]=1;q[t++]=k}}for(let y=0;y<h;y++)for(const x of[0,w-1]){const k=y*w+x;if(!L[k]){L[k]=1;q[t++]=k}}
 let hd=0;while(hd<t){const k=q[hd++];const x=k%w;for(const j of[x>0?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(j>=0&&j<w*h&&!L[j]){L[j]=1;q[t++]=j}}
 const out=[];let id=1;
 for(let k0=0;k0<w*h;k0++){if(L[k0])continue;id++;let n=0,other=0;t=0;q[t++]=k0;L[k0]=id;hd=0;
  while(hd<t){const k=q[hd++];n++;const gi=(y0+((k/w)|0))*W+x0+k%w;if(reg[gi]>0&&reg[gi]!==v)other++;const x=k%w;for(const j of[x>0?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(j>=0&&j<w*h&&!L[j]){L[j]=id;q[t++]=j}}
  if(n<minPx&&!other){for(let i=0;i<t;i++){const k=q[i];reg[(y0+((k/w)|0))*W+x0+k%w]=v}continue}
  const R=new Int32Array(w*h);for(let i=0;i<t;i++)R[q[i]]=1;const c=trace(R,w,h,1);if(!c||c.length<8)continue;
  let f=0,fd=0;c.forEach((qq,i)=>{const d=(qq[0]-c[0][0])**2+(qq[1]-c[0][1])**2;if(d>fd){fd=d;f=i}});
  const hp=ortho(rdpA(c.slice(0,f+1),2).slice(0,-1).concat(rdpA(c.slice(f),2).slice(0,-1))).map(([x,y])=>[x+x0,y+y0]);if(hp.length>=3)out.push(hp)}
 return out}
const sArea=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
// one outline from an outer ring and a hole: out to the hole over the shortest (preferably level or plumb) bridge, round it the other way, and back
function keyhole(o,h){if(Math.sign(sArea(o))===Math.sign(sArea(h)))h=h.slice().reverse();let bi=0,bj=0,bd=Infinity;
 for(let i=0;i<o.length;i++)for(let j=0;j<h.length;j++){const dx=Math.abs(o[i][0]-h[j][0]),dy=Math.abs(o[i][1]-h[j][1]);const d=Math.hypot(dx,dy)*(Math.min(dx,dy)<=1?1:1.3);if(d<bd){bd=d;bi=i;bj=j}}
 const hr=h.slice(bj).concat(h.slice(0,bj));return o.slice(0,bi+1).concat(hr,[h[bj].slice()],[o[bi].slice()],o.slice(bi+1))}

// morphological closing of each room with a square: narrow notches in its outline are filled with the wall or free pixels there
function closeRooms(G,reg,vs,r){const{W,H,out}=G;const want=new Set(vs);const bb=new Map();
 for(let i=0;i<W*H;i++){const v=reg[i];if(!want.has(v))continue;const x=i%W,y=(i/W)|0;let b=bb.get(v);if(!b)bb.set(v,b=[x,x,y,y]);if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;if(y<b[2])b[2]=y;if(y>b[3])b[3]=y}
 const pass=(src,dst,w,h,rows,ero)=>{const n=2*r+1;if(rows){for(let y=0;y<h;y++){const o=y*w;let c=0;for(let x=0;x<Math.min(r,w);x++)c+=src[o+x];for(let x=0;x<w;x++){if(x+r<w)c+=src[o+x+r];if(x-r-1>=0)c-=src[o+x-r-1];dst[o+x]=ero?(c===n?1:0):(c>0?1:0)}}}
  else{for(let x=0;x<w;x++){let c=0;for(let y=0;y<Math.min(r,h);y++)c+=src[y*w+x];for(let y=0;y<h;y++){if(y+r<h)c+=src[(y+r)*w+x];if(y-r-1>=0)c-=src[(y-r-1)*w+x];dst[y*w+x]=ero?(c===n?1:0):(c>0?1:0)}}}};
 for(const[v,b]of bb){const pd=2*r+2;const x0=Math.max(0,b[0]-pd),x1=Math.min(W-1,b[1]+pd),y0=Math.max(0,b[2]-pd),y1=Math.min(H-1,b[3]+pd);const w=x1-x0+1,h=y1-y0+1;
  const A=new Uint8Array(w*h),T1=new Uint8Array(w*h),T2=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)A[y*w+x]=reg[(y0+y)*W+x0+x]===v?1:0;
  pass(A,T1,w,h,true,false);pass(T1,T2,w,h,false,false);pass(T2,T1,w,h,true,true);pass(T1,T2,w,h,false,true);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!T2[y*w+x]||A[y*w+x])continue;const j=(y0+y)*W+x0+x;if(reg[j]===0&&!out[j])reg[j]=v}}}


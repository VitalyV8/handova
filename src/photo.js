// ---------- photos of a printed plan: find the sheet, straighten it, even out the light ----------
function otsuT(hist,n){let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,best=0,t=128;for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*hist[i];const mB=sB/wB,mF=(sum-sB)/wF;const v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;t=i}}return t}
function hull2(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
 for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
 for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
 up.pop();lo.pop();return lo.concat(up)}
const triA=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
// the four hull points that span the largest quadrilateral, in hull order
function maxQuad(h){if(h.length<4)return null;if(h.length>64){const s=h.length/64;h=Array.from({length:64},(_,i)=>h[Math.floor(i*s)])}const n=h.length;let best=0,q=null;
 for(let i=0;i<n;i++)for(let k=i+2;k<n;k++){let b1=0,j1=-1;for(let j=i+1;j<k;j++){const a=triA(h[i],h[j],h[k]);if(a>b1){b1=a;j1=j}}let b2=0,l1=-1;for(let l=k+1;l<n+i;l++){const a=triA(h[i],h[k],h[l%n]);if(a>b2){b2=a;l1=l%n}}
  if(j1>=0&&l1>=0&&b1+b2>best){best=b1+b2;q=[h[i],h[j1],h[k],h[l1]]}}return q?{q,area:best}:null}
// homography taking four points a to four points b
function homog(a,b){const A=[],B=[];for(let i=0;i<4;i++){const[x,y]=a[i],[u,v]=b[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v)}
 for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[B[c],B[p]]=[B[p],B[c]];const d=A[c][c];if(Math.abs(d)<1e-12)return null;
  for(let r=0;r<8;r++){if(r===c)continue;const f=A[r][c]/d;if(!f)continue;for(let k=c;k<8;k++)A[r][k]-=f*A[c][k];B[r]-=f*B[c]}}
 const h=B.map((v,i)=>v/A[i][i]);return[h[0],h[1],h[2],h[3],h[4],h[5],h[6],h[7],1]}
const hApply=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]};
// where the sheet of paper is in the photo: a bright, grey region with four corners; null when the sheet fills the frame
function findSheet(src){const SW=src.width,SH=src.height;const ks=Math.min(1,480/Math.max(SW,SH));const w=Math.max(8,Math.round(SW*ks)),h=Math.max(8,Math.round(SH*ks));
 const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.drawImage(src,0,0,w,h);const d=x.getImageData(0,0,w,h).data;c.width=c.height=1;
 const N=w*h,sc=new Uint8Array(N),hist=new Float64Array(256);
 for(let i=0;i<N;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];const l=.3*r+.59*g+.11*b,mx=Math.max(r,g,b),sat=mx?(mx-Math.min(r,g,b))/mx:0;const v=Math.max(0,Math.min(255,Math.round(255*Math.max(0,1-2.2*sat)*Math.sqrt(l/255))));sc[i]=v;hist[v]++}
 const t=otsuT(hist,N);const on=new Uint8Array(N);for(let i=0;i<N;i++)on[i]=sc[i]>t?1:0;
 // the sheet: the biggest bright region; holes in it (the drawing itself) are filled
 const lab=new Int32Array(N);let best=0,bestN=0,id=0;const q=new Int32Array(N);
 for(let s=0;s<N;s++){if(!on[s]||lab[s])continue;id++;let hd=0,tl=0;q[tl++]=s;lab[s]=id;let cnt=0;
  while(hd<tl){const i=q[hd++];cnt++;const X=i%w;for(const j of[X>0?i-1:-1,X<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&on[j]&&!lab[j]){lab[j]=id;q[tl++]=j}}
  if(cnt>bestN){bestN=cnt;best=id}}
 if(bestN<N*.15)return null;
 // outside = not the sheet, reached from the border
 const out=new Uint8Array(N);let hd=0,tl=0;const push=i=>{if(!out[i]&&lab[i]!==best){out[i]=1;q[tl++]=i}};
 for(let X=0;X<w;X++){push(X);push((h-1)*w+X)}for(let Y=0;Y<h;Y++){push(Y*w);push(Y*w+w-1)}
 while(hd<tl){const i=q[hd++];const X=i%w;for(const j of[X>0?i-1:-1,X<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N)push(j)}
 let area=0;const pts=[];let touch=[0,0,0,0];
 for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const i=Y*w+X;if(out[i])continue;area++;const e=(X>0&&out[i-1])||(X<w-1&&out[i+1])||(Y>0&&out[i-w])||(Y<h-1&&out[i+w])||X===0||Y===0||X===w-1||Y===h-1;if(e){pts.push([X,Y]);if(X<=1)touch[0]=1;if(Y<=1)touch[1]=1;if(X>=w-2)touch[2]=1;if(Y>=h-2)touch[3]=1}}
 if(area>N*.93||touch.reduce((a,b)=>a+b)>=3)return null;
 const hl=hull2(pts);const m=maxQuad(hl);if(!m)return null;const ha=polyArea(hl);
 if(m.area<N*.2||m.area<ha*.9||area<m.area*.85)return null;
 // corners in order: top-left first, clockwise
 let qd=m.q.map(([a,b])=>[(a+.5)/ks,(b+.5)/ks]);const cx=qd.reduce((s,p)=>s+p[0],0)/4,cy=qd.reduce((s,p)=>s+p[1],0)/4;
 qd.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));let k0=0;for(let i=1;i<4;i++)if(qd[i][0]+qd[i][1]<qd[k0][0]+qd[k0][1])k0=i;qd=[0,1,2,3].map(i=>qd[(k0+i)%4]);
 // every corner near a right angle once the sheet is flat is not guaranteed in a photo: just refuse very odd shapes
 for(let i=0;i<4;i++){const a=qd[(i+3)%4],b=qd[i],c2=qd[(i+1)%4];const u=[a[0]-b[0],a[1]-b[1]],v=[c2[0]-b[0],c2[1]-b[1]];const cs=(u[0]*v[0]+u[1]*v[1])/Math.hypot(...u)/Math.hypot(...v);if(Math.abs(cs)>.5)return null}
 // pull the corners a little inwards, off the table
 return qd.map(([a,b])=>[a+(cx-a)*.006,b+(cy-b)*.006])}
// dominant direction of straight edges, in degrees, folded into -45..45
function skewAngle(c){const ks=Math.min(1,900/Math.max(c.width,c.height));const w=Math.round(c.width*ks),h=Math.round(c.height*ks);const t=document.createElement("canvas");t.width=w;t.height=h;const x=t.getContext("2d");x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data;t.width=t.height=1;
 const g=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];
 const B=360,hist=new Float64Array(B);for(let y=1;y<h-1;y++)for(let X=1;X<w-1;X++){const i=y*w+X;const gx=g[i+1-w]+2*g[i+1]+g[i+1+w]-g[i-1-w]-2*g[i-1]-g[i-1+w],gy=g[i+w-1]+2*g[i+w]+g[i+w+1]-g[i-w-1]-2*g[i-w]-g[i-w+1];const m=Math.hypot(gx,gy);if(m<120)continue;
  let a=Math.atan2(gy,gx)*180/Math.PI;a=((a%90)+135)%90-45;hist[Math.min(B-1,Math.floor((a+45)/90*B))]+=m}
 const sm=Array.from(hist,(_,i)=>hist[(i+B-1)%B]+2*hist[i]+hist[(i+1)%B]);let bi=0;for(let i=1;i<B;i++)if(sm[i]>sm[bi])bi=i;
 const tot=sm.reduce((a,b)=>a+b,0);if(!tot||sm[bi]/tot<.02)return 0;return(bi+.5)/B*90-45}
// even light: divide each colour by a smooth estimate of the paper under it
function flatten(c){const w=c.width,h=c.height;const x=c.getContext("2d");const im=x.getImageData(0,0,w,h);const d=im.data;
 const f=Math.max(2,Math.round(Math.max(w,h)/400));const sw=Math.ceil(w/f),sh=Math.ceil(h/f);const sm=[new Float32Array(sw*sh),new Float32Array(sw*sh),new Float32Array(sw*sh)];
 // block brightness: the brightest of the block, so thin lines do not darken it
 for(let Y=0;Y<sh;Y++)for(let X=0;X<sw;X++){let br=-1,bi=0;for(let yy=Y*f;yy<Math.min(h,Y*f+f);yy++)for(let xx=X*f;xx<Math.min(w,X*f+f);xx++){const i=(yy*w+xx)*4;const l=d[i]+d[i+1]+d[i+2];if(l>br){br=l;bi=i}}for(let k=0;k<3;k++)sm[k][Y*sw+X]=d[bi+k]}
 const r=Math.max(3,Math.round(Math.max(sw,sh)/90));
 const maxF=a=>{const t=new Float32Array(sw*sh),o=new Float32Array(sw*sh);for(let Y=0;Y<sh;Y++)for(let X=0;X<sw;X++){let m=0;for(let k=Math.max(0,X-r);k<=Math.min(sw-1,X+r);k++)m=Math.max(m,a[Y*sw+k]);t[Y*sw+X]=m}
  for(let Y=0;Y<sh;Y++)for(let X=0;X<sw;X++){let m=0;for(let k=Math.max(0,Y-r);k<=Math.min(sh-1,Y+r);k++)m=Math.max(m,t[k*sw+X]);o[Y*sw+X]=m}return o};
 const box=(a,rr)=>{const t=new Float32Array(sw*sh),o=new Float32Array(sw*sh);for(let Y=0;Y<sh;Y++){let s=0,n=0;for(let k=0;k<=Math.min(sw-1,rr);k++){s+=a[Y*sw+k];n++}for(let X=0;X<sw;X++){t[Y*sw+X]=s/n;const ad=X+rr+1,rm=X-rr;if(ad<sw){s+=a[Y*sw+ad];n++}if(rm>=0){s-=a[Y*sw+rm];n--}}}
  for(let X=0;X<sw;X++){let s=0,n=0;for(let k=0;k<=Math.min(sh-1,rr);k++){s+=t[k*sw+X];n++}for(let Y=0;Y<sh;Y++){o[Y*sw+X]=s/n;const ad=Y+rr+1,rm=Y-rr;if(ad<sh){s+=t[ad*sw+X];n++}if(rm>=0){s-=t[rm*sw+X];n--}}}return o};
 const bg=sm.map(a=>box(box(maxF(a),r),r));
 // the paper level of the sheet as a whole: a dark patch far below it is a drawn area, not shade
 const lv=bg.map(a=>{const s=Array.from(a).sort((p,q)=>p-q);return s[Math.floor(s.length*.9)]||255});
 for(let k=0;k<3;k++){const a=bg[k],L=lv[k];for(let i=0;i<a.length;i++)if(a[i]<L*.25)a[i]=L}
 for(let y=0;y<h;y++){const fy=Math.min(sh-1.001,Math.max(0,(y+.5)/f-.5));const y0=Math.floor(fy),ty=fy-y0;
  for(let X=0;X<w;X++){const fx=Math.min(sw-1.001,Math.max(0,(X+.5)/f-.5));const x0=Math.floor(fx),tx=fx-x0;const j=y0*sw+x0;const i=(y*w+X)*4;
   for(let k=0;k<3;k++){const a=bg[k];const b=(a[j]*(1-tx)+a[j+1]*tx)*(1-ty)+(a[j+sw]*(1-tx)+a[j+sw+1]*tx)*ty;d[i+k]=Math.min(255,d[i+k]*250/Math.max(20,b))}}}
 x.putImageData(im,0,0);return c}
function photoPrep(src){const SW=src.width,SH=src.height;let H=null,out=src,ow=SW,oh=SH;
 const qd=findSheet(src);
 if(qd){const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let w=(L(qd[0],qd[1])+L(qd[3],qd[2]))/2,h=(L(qd[0],qd[3])+L(qd[1],qd[2]))/2;const k=Math.min(1,3000/Math.max(w,h),Math.sqrt(9e6/(w*h)));w=Math.round(w*k);h=Math.round(h*k);
  const Hd=homog([[0,0],[w,0],[w,h],[0,h]],qd);if(Hd){H=Hd;ow=w;oh=h;
   const sd=src.getContext("2d").getImageData(0,0,SW,SH).data;const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");const im=x.createImageData(w,h);const d=im.data;
   for(let y=0;y<h;y++)for(let X=0;X<w;X++){const[u,v]=hApply(H,X+.5,y+.5);const fx=u-.5,fy=v-.5;const x0=Math.floor(fx),y0=Math.floor(fy);const o=(y*w+X)*4;
    if(x0<0||y0<0||x0>=SW-1||y0>=SH-1){d[o]=d[o+1]=d[o+2]=255;d[o+3]=255;continue}const tx=fx-x0,ty=fy-y0;const i=(y0*SW+x0)*4;
    for(let k=0;k<3;k++)d[o+k]=(sd[i+k]*(1-tx)+sd[i+4+k]*tx)*(1-ty)+(sd[i+SW*4+k]*(1-tx)+sd[i+SW*4+4+k]*tx)*ty;d[o+3]=255}
   x.putImageData(im,0,0);out=c}}
 if(!H){const k=Math.min(1,3000/Math.max(SW,SH),Math.sqrt(9e6/(SW*SH)));if(k<1){ow=Math.round(SW*k);oh=Math.round(SH*k);const c=document.createElement("canvas");c.width=ow;c.height=oh;const x=c.getContext("2d");x.drawImage(src,0,0,ow,oh);out=c}else{const c=document.createElement("canvas");c.width=SW;c.height=SH;c.getContext("2d").drawImage(src,0,0);out=c}}
 const sx=H?1:SW/ow,sy=H?1:SH/oh;
 // straighten: walls run along the sheet
 const ang=skewAngle(out);let rot=0;
 if(Math.abs(ang)>.3&&Math.abs(ang)<20){rot=ang*Math.PI/180;const c=document.createElement("canvas");c.width=ow;c.height=oh;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,ow,oh);x.translate(ow/2,oh/2);x.rotate(-rot);x.drawImage(out,-ow/2,-oh/2);if(out!==src)out.width=out.height=1;out=c}
 flatten(out);
 const cs=Math.cos(rot),sn=Math.sin(rot);
 // a point of the result back in the photo, and the other way round
 const toSrc=(a,b)=>{const u=a-ow/2,v=b-oh/2;const p=u*cs-v*sn+ow/2,q=u*sn+v*cs+oh/2;return H?hApply(H,p,q):[p*sx,q*sy]};
 let Hi=null;if(H)Hi=homog([[0,0],[ow,0],[ow,oh],[0,oh]].map(([a,b])=>hApply(H,a,b)),[[0,0],[ow,0],[ow,oh],[0,oh]]);
 const fromSrc=(a,b)=>{const[p,q]=H?hApply(Hi,a,b):[a/sx,b/sy];const u=p-ow/2,v=q-oh/2;return[u*cs+v*sn+ow/2,-u*sn+v*cs+oh/2]};
 return{canvas:out,toSrc,fromSrc,sheet:!!H,angle:rot*180/Math.PI}}
// walls in a straightened, evenly lit photo. Walls are the thick strokes: thin lines (furniture, door swings, text, dimensions) go.
// A plan drawn in thin lines only (walls as two parallel lines) has its walls filled in first.
function inkRuns(m,W,H,maxL){const ink=new Float64Array(maxL+1),gap=new Float64Array(maxL+1);
 const run=(get,n,lines)=>{for(let L=0;L<lines;L++){let s=-1,v=-1,prevInk=false;for(let k=0;k<=n;k++){const c=k<n?get(L,k):-1;if(c!==v){if(v===1){const l=k-s;if(l<=maxL)ink[l]++}else if(v===0&&prevInk&&c===1){const l=k-s;if(l<=maxL)gap[l]++}prevInk=v===1;v=c;s=k}}}};
 run((y,x)=>m[y*W+x],W,H);run((x,y)=>m[y*W+x],H,W);return{ink,gap}}
const modeIn=(h,a,b)=>{let bi=a,bv=-1;for(let i=a;i<=b;i++){const v=h[i-1]+2*h[i]+(h[i+1]||0);if(v>bv){bv=v;bi=i}}return bv>0?bi:0};
// specks: letters, numbers and bits of hatching stand alone and are small
function dropSpecks(m,W,H,lim){const N=W*H;const lab=new Int32Array(N);const q=new Int32Array(N);let id=0;
 for(let s=0;s<N;s++){if(!m[s]||lab[s])continue;id++;let hd=0,tl=0;q[tl++]=s;lab[s]=id;let x0=1e9,y0=1e9,x1=-1,y1=-1;
  while(hd<tl){const i=q[hd++];const X=i%W,Y=(i-X)/W;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;for(const j of[i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1])if(m[j]&&!lab[j]){lab[j]=id;q[tl++]=j}}
  if(Math.max(x1-x0,y1-y0)<lim)for(let t=0;t<tl;t++)m[q[t]]=0}}
// a tap that lands on a line (a name, a piece of furniture): the nearest free spot inside the room
function freeNear(g,x,y,r){const{m,W,H,out}=g;const X=Math.round(x),Y=Math.round(y);const ok=(a,b)=>a>=0&&b>=0&&a<W&&b<H&&!m[b*W+a]&&!(out&&out[b*W+a]);if(ok(X,Y))return[X,Y];
 for(let d=1;d<=r;d++){let best=null,bd=1e9;const tryP=(a,b)=>{if(ok(a,b)){const e=(a-X)**2+(b-Y)**2;if(e<bd){bd=e;best=[a,b]}}};for(let k=-d;k<=d;k++){tryP(X+k,Y-d);tryP(X+k,Y+d);tryP(X-d,Y+k);tryP(X+d,Y+k)}if(best)return best}return[X,Y]}
function photoMask(img,iw,ih){const k=Math.min(1,1800/Math.max(iw,ih));const w=Math.round(iw*k),h=Math.round(ih*k);const RB=150,P=RB+4;const W=w+2*P,H=h+2*P;
 const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,P,P,w,h);
 const d=x.getImageData(0,0,W,H).data;c.width=c.height=1;const N=W*H;let m=new Uint8Array(N);
 for(let i=0;i<N;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];const l=r*.3+g*.59+b*.11;m[i]=l<165&&Math.max(r,g,b)-Math.min(r,g,b)<Math.max(45,l*.45)?1:0}
 const lim=Math.max(6,Math.round(Math.max(w,h)*.011));const specks=a=>dropSpecks(a,W,H,lim);specks(m);
 const not=a=>{const o=new Uint8Array(N);for(let i=0;i<N;i++)o[i]=a[i]?0:1;return o};
 // half the thickness of every stroke, read along its middle line
 const widths=()=>{const Din=distMap(not(m),W,H);const hist=new Float64Array(42);for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X;const v=Din[i];if(!m[i]||v<1)continue;if(v>=Din[i-1]&&v>=Din[i+1]&&v>=Din[i-W]&&v>=Din[i+W])hist[Math.min(41,Math.round(v))]++}return{Din,hist}};
 // the plain reading, kept as a fallback: every dark stroke at least two pixels thick
 const raw=new Uint8Array(N);for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X;if(m[i]&&(m[i-1]&&m[i+1]||m[i-W]&&m[i+W])&&(m[i-1]+m[i+1]+m[i-W]+m[i+W]>=3))raw[i]=1}
 let{Din,hist}=widths();
 // two kinds of strokes: hairlines (furniture, text, door swings) and walls, clearly thicker, with a gap between the two in the widths
 const wallPeak=()=>{let p1=1;for(let b=2;b<=3;b++)if(hist[b]>hist[p1])p1=b;let top=0;for(let b=p1+1;b<=40;b++)top=Math.max(top,hist[b]);
  for(let b=p1+2;b<=40;b++){if(hist[b]<top*.25||hist[b]<hist[b-1]||hist[b]<hist[b+1])continue;let lo=1e18;for(let k=p1+1;k<b;k++)lo=Math.min(lo,hist[k]);if(lo<=hist[b]*.35)return b}return 0};
 let style="walls",bw=wallPeak();
 if(!bw){
  // all strokes alike: a line drawing with each wall drawn as two lines. Close the gap between them
  style="lines";const st=inkRuns(m,W,H,40);const g=modeIn(st.gap,3,30);
  // outer walls are often thicker: the widest common gap up to three times the usual one
  let g2=g;if(g){const top=st.gap[g];for(let l=g+1;l<=Math.min(36,3*g);l++)if(st.gap[l]>=top*.06&&st.gap[l]>=st.gap[l-1]&&st.gap[l]>=(st.gap[l+1]||0))g2=l}
  if(g){const rc=Math.ceil(g2/2)+1;const D1=distMap(m,W,H);const dil=new Uint8Array(N);for(let i=0;i<N;i++)dil[i]=D1[i]<=rc?1:0;const D2=distMap(not(dil),W,H);for(let i=0;i<N;i++)m[i]=D2[i]>rc?1:0;({Din,hist}=widths());bw=wallPeak()}}
 const T=bw?2*bw:0;
 if(bw){const r=style==="lines"?Math.min(2,bw-1):Math.max(1,Math.min(bw-2,Math.round(bw*.5)));const core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=Din[i]>r?1:0;const Do=distMap(core,W,H);for(let i=0;i<N;i++)m[i]=m[i]&&Do[i]<=r+.5?1:0}
 else{const a=m;m=new Uint8Array(N);for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X;if(a[i]&&(a[i-1]&&a[i+1]||a[i-W]&&a[i+W])&&(a[i-1]+a[i+1]+a[i-W]+a[i+W]>=3))m[i]=1}}
 specks(m);
 let mmPx=T?Math.max(3,Math.min(80,150/T)):guessMmPx(m,W,H);
 // cleaning must not open up the building: if much less floor stays inside the outer walls than in the plain reading, use the plain one
 const floor=(a,mm)=>{const D=distMap(a,W,H);const o=envelope(a,W,H,mm,D,P);let n=0;for(let i=0;i<N;i++)if(!a[i]&&!o[i])n++;return n};
 const fc=floor(m,mmPx),fr=floor(raw,guessMmPx(raw,W,H)||mmPx);
 if(fc<fr*.6){m=raw;mmPx=guessMmPx(raw,W,H)||mmPx;style+="-raw"}
 window.__pm={style,T,mmPx,fc,fr};
 return{m,W,H,P,mmPx}}

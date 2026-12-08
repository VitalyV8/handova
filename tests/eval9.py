# tap-a-room test on simulated photos: seed in each true room, grow, compare with the true outline
import asyncio,base64,json,os,sys,time
import numpy as np,cv2
from playwright.async_api import async_playwright
APP=os.environ.get("APP","/home/claude/work/v7/index.html")
LOC="/home/claude/work/pdfjs/package/build/"
JS=r"""
async ([url,seeds])=>{const t0=performance.now();const img=await loadImg(url);
 const k0=Math.min(1,Math.sqrt(10e6/(img.width*img.height)),8192/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*k0);c.height=Math.round(img.height*k0);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
 let pc=c,fromSrc=(a,b)=>[a*k0,b*k0],toSrc=(a,b)=>[a/k0,b/k0];
 if(typeof photoPrep==="function"){const P=photoPrep(c);pc=P.canvas;fromSrc=(a,b)=>P.fromSrc(a*k0,b*k0);toSrc=(a,b)=>{const q=P.toSrc(a,b);return[q[0]/k0,q[1]/k0]}}
 const B=(typeof photoMask==="function"?photoMask:maskFromImage)(pc,pc.width,pc.height);if(!B.mmPx)B.mmPx=guessMmPx(B.m,B.W,B.H);
 const D=distMap(B.m,B.W,B.H);const out=envelope(B.m,B.W,B.H,B.mmPx,D,B.P);const g={...B,D,out};
 const iw=B.W-2*B.P,ih=B.H-2*B.P;const kx=iw/pc.width,ky=ih/pc.height;
 const res=[];for(const s of seeds){const[a,b]=fromSrc(s[0],s[1]);const mx=a*kx+B.P,my=b*ky+B.P;
  if(mx<0||my<0||mx>=B.W||my>=B.H){res.push(null);continue}
  {const ii=Math.round(my)*B.W+Math.round(mx);(window.__sd=window.__sd||[]).push([Math.round(mx),Math.round(my),B.m[ii],out[ii],Math.round(D[ii])])}
  const fp=typeof freeNear==='function'?freeNear(g,mx,my,Math.round(600/(B.mmPx||20))):[mx,my];const reg=new Int32Array(B.W*B.H);let r=[];try{r=growRooms(g,[{x:fp[0],y:fp[1],v:1}],reg)}catch(e){window.__gerr=String(e.stack||e).slice(0,400)}
  res.push(r.length?r[0].pts.map(([p,q])=>toSrc((p-B.P)/kx,(q-B.P)/ky)):null)}
 // mask picture for a look
 const mc=document.createElement("canvas");mc.width=B.W;mc.height=B.H;const mx2=mc.getContext("2d");const im=mx2.createImageData(B.W,B.H);for(let i=0;i<B.W*B.H;i++){const v=B.m[i]?0:(out[i]?200:255);im.data[i*4]=v;im.data[i*4+1]=v;im.data[i*4+2]=v;im.data[i*4+3]=255}mx2.putImageData(im,0,0);
 return{res,ms:performance.now()-t0,mmPx:JSON.stringify(window.__pm||B.mmPx)+(window.__gerr||"")+JSON.stringify(window.__sd||[]),mask:mc.toDataURL("image/png"),plan:pc.toDataURL("image/jpeg",.8)}}
"""
def seeds_for(plan,rooms):
    g=cv2.cvtColor(plan,cv2.COLOR_BGR2GRAY);free=cv2.erode((g>200).astype(np.uint8),np.ones((9,9),np.uint8))
    out=[]
    for r in rooms:
        p=np.array(r["pts"],np.int32);m=np.zeros(g.shape,np.uint8);cv2.fillPoly(m,[p],1);m&=free
        ys,xs=np.nonzero(m)
        if not len(xs):out.append(None);continue
        M=cv2.moments(p.astype(np.float32));cx,cy=(M["m10"]/M["m00"],M["m01"]/M["m00"]) if M["m00"] else (xs.mean(),ys.mean())
        i=np.argmin((xs-cx)**2+(ys-cy)**2);out.append([float(xs[i]),float(ys[i])])
    return out
def iou(a,b,shape,s=.25):
    h,w=int(shape[0]*s)+2,int(shape[1]*s)+2
    A=np.zeros((h,w),np.uint8);Bm=np.zeros((h,w),np.uint8)
    cv2.fillPoly(A,[np.int32(np.array(a)*s)],1);cv2.fillPoly(Bm,[np.int32(np.array(b)*s)],1)
    u=(A|Bm).sum();return (A&Bm).sum()/u if u else 0
async def main():
  cases=sys.argv[1:]
  tag=os.environ.get("TAG","x")
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={"width":1200,"height":800})
    async def handler(route): await route.fulfill(path=LOC+route.request.url.split("/")[-1],content_type="application/javascript")
    await ctx.route("https://cdnjs.cloudflare.com/**",handler)
    pg=await ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.goto("file://"+APP);await pg.wait_for_timeout(300)
    tot=[]
    for case in cases:
      name,kind=case.split("_")
      d="/tmp/nda/ph" if name.startswith("plan") else "/tmp/ph"
      gt=json.load(open(f"{d}/gt{name[4:] if name.startswith('plan') else name}.json"))
      plan=cv2.imread(f"{d}/{name}.png")
      H=np.array(json.load(open(f"{d}/{case}.json"))["H"]);Hi=np.linalg.inv(H)
      seeds=seeds_for(plan,gt["rooms"])
      ps=[]
      for s in seeds:
        if s is None:ps.append([-1,-1]);continue
        q=H@np.array([s[0],s[1],1.0]);ps.append([q[0]/q[2],q[1]/q[2]])
      url="data:image/jpeg;base64,"+base64.b64encode(open(f"{d}/{case}.jpg","rb").read()).decode()
      r=await pg.evaluate(JS,[url,ps])
      open(f"{d}/mask_{case}_{tag}.png","wb").write(base64.b64decode(r["mask"].split(",")[1]))
      open(f"{d}/rect_{case}_{tag}.jpg","wb").write(base64.b64decode(r["plan"].split(",")[1]))
      ious=[]
      for room,poly in zip(gt["rooms"],r["res"]):
        if not poly:ious.append(0);continue
        pp=[]
        for (x,y) in poly:
          q=Hi@np.array([x,y,1.0]);pp.append([q[0]/q[2],q[1]/q[2]])
        ious.append(iou(room["pts"],pp,plan.shape))
      allp=[]
      for room,poly in zip(gt["rooms"],r["res"]):
        allp.append(None if not poly else [[float(v) for v in (Hi@np.array([x,y,1.0]))[:2]/(Hi@np.array([x,y,1.0]))[2]] for (x,y) in poly])
      json.dump({"pred":allp,"seeds":seeds},open(f"{d}/pred_{case}_{tag}.json","w"))
      ious=np.array(ious);tot+=list(ious)
      print(f"{case:14s} rooms {len(ious):3d}  meanIoU {ious.mean():.2f}  >=.8 {np.mean(ious>=.8):.2f}  >=.5 {np.mean(ious>=.5):.2f}  {r['ms']/1000:.1f}s mmPx {r['mmPx']}")
    tot=np.array(tot);print(f"ALL meanIoU {tot.mean():.3f} >=.8 {np.mean(tot>=.8):.3f} >=.5 {np.mean(tot>=.5):.3f}",errs[:3])
    await b.close()
asyncio.run(main())

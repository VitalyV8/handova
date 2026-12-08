# simulated phone photos of a printed plan: paper on a table, tilt, rotation, uneven light, shadow, blur, noise, jpeg
import numpy as np, cv2, json, random, sys, math
def shoot(plan, seed, kind, OW=3000, OH=2250):
    R=random.Random(seed); rng=np.random.default_rng(seed)
    h,w=plan.shape[:2]
    if h>w: OW,OH=OH,OW
    m=int(0.04*max(w,h))
    paper=np.full((h+2*m,w+2*m,3),(234,240,244),np.uint8)  # off-white (BGR)
    paper[m:m+h,m:m+w]=np.minimum(plan,np.array([234,240,244],np.uint8))
    ph,pw=paper.shape[:2]
    src=np.float32([[0,0],[pw,0],[pw,ph],[0,ph]])
    fill={"flat":.97,"tilt":.82,"dark":.80,"close":1.08}[kind]
    persp={"flat":.015,"tilt":.09,"dark":.07,"close":.03}[kind]
    rot={"flat":1.5,"tilt":5,"dark":4,"close":2}[kind]
    s=fill*min(OW/pw,OH/ph)
    cx,cy=OW/2+R.uniform(-.03,.03)*OW,OH/2+R.uniform(-.03,.03)*OH
    a=math.radians(R.uniform(-rot,rot))
    dst=[]
    for (x,y) in src:
        X=(x-pw/2)*s;Y=(y-ph/2)*s
        X,Y=X*math.cos(a)-Y*math.sin(a),X*math.sin(a)+Y*math.cos(a)
        dst.append([cx+X+R.uniform(-persp,persp)*OW,cy+Y+R.uniform(-persp,persp)*OH])
    # keystone: one edge shorter
    if kind in("tilt","dark"):
        k=R.uniform(.03,.07)*OW
        dst[0][0]+=k;dst[1][0]-=k
    dst=np.float32(dst)
    Hp=cv2.getPerspectiveTransform(src,dst)
    # table
    base=np.array([R.randint(60,120),R.randint(80,140),R.randint(110,170)],np.float32)  # brownish BGR
    tab=np.ones((OH,OW,3),np.float32)*base
    tab+=cv2.GaussianBlur(rng.normal(0,18,(OH,OW)).astype(np.float32),(0,0),6)[...,None]
    out=cv2.warpPerspective(paper,Hp,(OW,OH),flags=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0))
    msk=cv2.warpPerspective(np.full((ph,pw),255,np.uint8),Hp,(OW,OH))
    img=np.where(msk[...,None]>0,out.astype(np.float32),tab)
    # light: gradient + vignette + shadow blob
    yy,xx=np.mgrid[0:OH,0:OW].astype(np.float32)
    gx,gy=R.uniform(-1,1),R.uniform(-1,1)
    lo={"flat":.82,"tilt":.6,"dark":.5,"close":.7}[kind]
    g=(xx/OW-.5)*gx+(yy/OH-.5)*gy; g=(g-g.min())/(g.max()-g.min()+1e-6)
    light=lo+(1-lo)*g
    light*=1-.18*(((xx-OW/2)/OW)**2+((yy-OH/2)/OH)**2)*2
    if kind!="flat":
        sh=np.zeros((OH,OW),np.float32)
        cv2.ellipse(sh,(int(R.uniform(.2,.8)*OW),int(R.uniform(.6,1.0)*OH)),(int(.35*OW),int(.25*OH)),R.uniform(0,180),0,360,1,-1)
        sh=cv2.GaussianBlur(sh,(0,0),60)
        light*=1-sh*{"tilt":.3,"dark":.5,"close":.35}[kind]
    img*=light[...,None]
    img*=np.array([.86,.95,1.0],np.float32)  # warm cast
    img=cv2.GaussianBlur(img,(0,0),R.uniform(.9,1.5))
    img+=rng.normal(0,4,img.shape).astype(np.float32)
    img=np.clip(img,0,255).astype(np.uint8)
    # plan px -> photo px
    T=np.float64([[1,0,m],[0,1,m],[0,0,1]])
    H=Hp.astype(np.float64)@T
    return img,H
if __name__=="__main__":
    for name in sys.argv[1:]:
        plan=cv2.imread(f"/tmp/ph/{name}.png") if not name.startswith("plan") else cv2.imread(f"/tmp/nda/ph/{name}.png")
        if name.startswith("plan"):  # NDA renders are large: work at about 2600 px wide like a phone sees it
            k=2600/plan.shape[1];plan=cv2.resize(plan,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
        else: k=1
        outdir="/tmp/nda/ph" if name.startswith("plan") else "/tmp/ph"
        for j,kind in enumerate(["flat","tilt","dark"]):
            img,H=shoot(plan,sum(map(ord,name))*7+j,kind)
            S=np.diag([k,k,1.0]);H2=H@S  # from original plan px
            cv2.imwrite(f"{outdir}/{name}_{kind}.jpg",img,[cv2.IMWRITE_JPEG_QUALITY,80])
            json.dump({"H":H2.tolist()},open(f"{outdir}/{name}_{kind}.json","w"))
        print(name,"ok")

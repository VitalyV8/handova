# synthetic apartment plans with known rooms (no real project data)
import numpy as np, cv2, json, random, sys
def gen(seed, style, S=0.1):
    R=random.Random(seed)  # px per mm  (10 mm per px)
    Wmm=R.randint(13000,18000); Hmm=R.randint(9000,12500)
    ext=250; inn=R.choice([100,120,150])
    M=1200  # margin mm
    W=int((Wmm+2*M)*S); H=int((Hmm+2*M)*S)
    img=np.full((H,W,3),255,np.uint8)
    px=lambda v:int(round(v*S))
    # split building interior into rooms recursively
    rooms=[]
    def split(x0,y0,x1,y1,depth):
        w=x1-x0;h=y1-y0
        if depth>=3 or (w<4500 and h<4500) or (depth>=2 and R.random()<.35):
            rooms.append([x0,y0,x1,y1]);return
        if w>h:
            c=R.uniform(x0+.35*w,x0+.65*w);split(x0,y0,c,y1,depth+1);split(c,y0,x1,y1,depth+1)
        else:
            c=R.uniform(y0+.35*h,y0+.65*h);split(x0,y0,x1,c,depth+1);split(x0,c,x1,y1,depth+1)
    split(M,M,M+Wmm,M+Hmm,0)
    wallc=(0,0,0) if style!="grey" else (90,90,90)
    wall=np.zeros((H,W),np.uint8)
    # exterior wall
    cv2.rectangle(wall,(px(M-ext),px(M-ext)),(px(M+Wmm+ext),px(M+Hmm+ext)),255,-1)
    cv2.rectangle(wall,(px(M),px(M)),(px(M+Wmm),px(M+Hmm)),0,-1)
    # interior walls along shared room edges
    segs=set()
    for r in rooms:
        for (a,b) in [((r[0],r[1]),(r[2],r[1])),((r[2],r[1]),(r[2],r[3])),((r[0],r[3]),(r[2],r[3])),((r[0],r[1]),(r[0],r[3]))]:
            if (abs(a[0]-M)<1 and abs(b[0]-M)<1) or (abs(a[0]-M-Wmm)<1 and abs(b[0]-M-Wmm)<1) or (abs(a[1]-M)<1 and abs(b[1]-M)<1) or (abs(a[1]-M-Hmm)<1 and abs(b[1]-M-Hmm)<1): continue
            segs.add((round(a[0]),round(a[1]),round(b[0]),round(b[1])))
    t=inn/2
    for (x0,y0,x1,y1) in segs:
        cv2.rectangle(wall,(px(min(x0,x1)-t),px(min(y0,y1)-t)),(px(max(x0,x1)+t),px(max(y0,y1)+t)),255,-1)
    # doors: an opening in each interior wall segment with a leaf and a swing arc
    doors=[]
    for (x0,y0,x1,y1) in segs:
        L=abs(x1-x0)+abs(y1-y0)
        if L<1400: continue
        d=R.choice([800,900,900,1000])
        o=R.uniform(300,L-d-300)
        if y0==y1:
            xa=min(x0,x1)+o; cv2.rectangle(wall,(px(xa),px(y0-t-5)),(px(xa+d),px(y0+t+5)),0,-1)
            doors.append(("h",xa,y0,d))
        else:
            ya=min(y0,y1)+o; cv2.rectangle(wall,(px(x0-t-5),px(ya)),(px(x0+t+5),px(ya+d)),0,-1)
            doors.append(("v",x0,ya,d))
    # entrance door in the exterior wall
    if style=="hatch":
        cnts,_=cv2.findContours(wall,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
        hat=np.zeros_like(wall)
        for k in range(-H,W,max(4,px(90))): cv2.line(hat,(k,0),(k+H,H),255,1)
        img[(wall>0)&(hat>0)]=(60,60,60)
        cv2.drawContours(img,cnts,-1,(0,0,0),2)
    elif style=="outline":
        cnts,_=cv2.findContours(wall,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(img,cnts,-1,(0,0,0),2)
    else:
        img[wall>0]=wallc
    # windows: three thin lines in exterior wall gaps
    used=[]
    for k in range(R.randint(4,7)):
        side=R.choice("tblr");d=R.randint(1200,2400)
        pos=R.uniform(0,1)
        if any(u[0]==side and abs(u[1]-pos)<.25 for u in used): continue
        used.append((side,pos))
        if side in "tb":
            xa=M+500+pos*(Wmm-d-1000);yy=M-ext if side=="t" else M+Hmm
            cv2.rectangle(img,(px(xa),px(yy)),(px(xa+d),px(yy+ext)),(255,255,255),-1)
            for q in (0,.5,1): cv2.line(img,(px(xa),px(yy+ext*q)),(px(xa+d),px(yy+ext*q)),(0,0,0),1)
        else:
            ya=M+500+pos*(Hmm-d-1000);xx=M-ext if side=="l" else M+Wmm
            cv2.rectangle(img,(px(xx),px(ya)),(px(xx+ext),px(ya+d)),(255,255,255),-1)
            for q in (0,.5,1): cv2.line(img,(px(xx+ext*q),px(ya)),(px(xx+ext*q),px(ya+d)),(0,0,0),1)
    # door leaves and swing arcs (thin)
    for (o,x,y,d) in doors:
        if o=="h":
            cv2.line(img,(px(x),px(y)),(px(x),px(y+d)),(0,0,0),2)
            cv2.ellipse(img,(px(x),px(y)),(px(d),px(d)),0,0,90,(60,60,60),1)
        else:
            cv2.line(img,(px(x),px(y)),(px(x+d),px(y)),(0,0,0),2)
            cv2.ellipse(img,(px(x),px(y)),(px(d),px(d)),0,0,90,(60,60,60),1)
    names=["Living room","Kitchen","Bedroom","Master bedroom","Bathroom","Dressing","Study","Laundry","Hall","Dining","Guest room","Maid room","Storage","WC"]
    R.shuffle(names)
    gt=[]
    for i,r in enumerate(rooms):
        x0,y0,x1,y1=r
        # furniture: a rectangle and maybe a circle, thin lines
        cx,cy=(x0+x1)/2,(y0+y1)/2;w=x1-x0;h=y1-y0
        if R.random()<.8:
            fw,fh=R.uniform(.25,.45)*w,R.uniform(.2,.4)*h
            fx=R.uniform(x0+inn+200,x1-inn-200-fw);fy=R.uniform(y0+inn+200,y1-inn-200-fh)
            cv2.rectangle(img,(px(fx),px(fy)),(px(fx+fw),px(fy+fh)),(70,70,70),1)
            cv2.line(img,(px(fx),px(fy+fh*.25)),(px(fx+fw),px(fy+fh*.25)),(70,70,70),1)
        if R.random()<.5:
            rr=R.uniform(350,600);ccx=R.uniform(x0+inn+rr+100,x1-inn-rr-100);ccy=R.uniform(y0+inn+rr+100,y1-inn-rr-100)
            if ccx<ccy*0+1e9: cv2.circle(img,(px(ccx),px(ccy)),px(rr),(70,70,70),1)
        nm=names[i%len(names)]
        a=(w-inn)*(h-inn)/1e6
        fs=R.choice([.55,.65,.75])
        for j,txt in enumerate([nm,f"{a:.1f} m2"]):
            (tw,th),_=cv2.getTextSize(txt,cv2.FONT_HERSHEY_SIMPLEX,fs,1)
            cv2.putText(img,txt,(px(cx)-tw//2,px(cy)+j*(th+8)),cv2.FONT_HERSHEY_SIMPLEX,fs,(20,20,20),1,cv2.LINE_AA)
        # room interior = rectangle minus half the walls
        def edge(v,lo,hi): return v+ (ext if abs(v-lo)<1 else t) if True else v
        ix0=x0+(0 if abs(x0-M)<1 else t); iy0=y0+(0 if abs(y0-M)<1 else t)
        ix1=x1-(0 if abs(x1-M-Wmm)<1 else t); iy1=y1-(0 if abs(y1-M-Hmm)<1 else t)
        gt.append({"name":nm,"pts":[[px(ix0),px(iy0)],[px(ix1),px(iy0)],[px(ix1),px(iy1)],[px(ix0),px(iy1)]]})
    # dimension lines outside
    for k in range(R.randint(3,6)):
        xa=R.uniform(M,M+Wmm-2000);xb=xa+R.uniform(1500,4000)
        yy=M-ext-500
        cv2.line(img,(px(xa),px(yy)),(px(xb),px(yy)),(40,40,40),1)
        for xx in (xa,xb): cv2.line(img,(px(xx),px(yy-150)),(px(xx),px(yy+150)),(40,40,40),1)
        cv2.putText(img,str(int(xb-xa)),(px((xa+xb)/2)-20,px(yy)-6),cv2.FONT_HERSHEY_SIMPLEX,.45,(40,40,40),1,cv2.LINE_AA)
    cv2.putText(img,"TYPICAL APARTMENT LAYOUT",(px(M),px(M/3)),cv2.FONT_HERSHEY_SIMPLEX,1.0,(0,0,0),2,cv2.LINE_AA)
    return img,gt
for i,(style,S) in enumerate([("solid",.1),("solid",.1),("grey",.1),("outline",.1),("solid",.1),("grey",.1),("solid",.065),("hatch",.1),("outline",.075),("grey",.07)]):
    img,gt=gen(100+i,style,S)
    cv2.imwrite(f"/tmp/ph/apt{i}.png",img)
    json.dump({"w":img.shape[1],"h":img.shape[0],"rooms":gt},open(f"/tmp/ph/gtapt{i}.json","w"))
    print(i,style,img.shape,len(gt))

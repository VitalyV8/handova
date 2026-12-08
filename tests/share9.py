# several people on one shared project, with a stand-in for the Claude storage
import asyncio,base64,json,os,sys,threading,functools,http.server,socketserver,time
from playwright.async_api import async_playwright
APPDIR=os.environ.get("APPDIR","/home/claude/work/v7");PORT=8765
LOC="/home/claude/work/pdfjs/package/build/"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def serve():
    h=functools.partial(Q,directory=APPDIR);socketserver.TCPServer.allow_reuse_address=True
    with socketserver.TCPServer(("127.0.0.1",PORT),h) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
store={};assets={};pages=[];USERS=[]
RANK={"view":0,"interact":1,"admin":2,"owner":3}
def need(path):
    if path.startswith(("hp/","hacl/","hl/")):return "owner"
    if path.startswith(("hr/","hd/")):return "interact"
    return "admin"
async def broadcast(path,data):
    for p in list(pages):
        try:await p.evaluate("([a,b])=>window.__mockPush&&window.__mockPush(a,b)",[path,data])
        except Exception as e:pass
async def h_store(source,op,path,data,level):
    if op=="users":return USERS
    if op=="get":return store.get(path)
    if op=="list":
        n=path.count("/")+1;return {p.split("/")[-1]:d for p,d in store.items() if p.startswith(path+"/") and p.count("/")==n}
    if RANK[level]<RANK[need(path)]:return {"err":"invalid_argument"}
    if op=="set":store[path]=data;asyncio.ensure_future(broadcast(path,data));return None
    if op=="del":store.pop(path,None);asyncio.ensure_future(broadcast(path,None));return None
async def h_asset(source,op,a=None,b=None):
    if op=="up":
        i="as%04d"%(len(assets)+1);assets[i]=(base64.b64decode(a),b or "application/octet-stream");return i
    if op=="list":return list(assets)
    if op=="del":assets.pop(a,None);return True
MOCK=open("/tmp/mock_claude.js").read()
async def person(b,uid,name,level,owner,assets_ok=True):
    ctx=await b.new_context(viewport={"width":1100,"height":820},locale="ru-RU")
    cfg=json.dumps({"uid":uid,"name":name,"level":level,"owner":owner,"assets":assets_ok})
    await ctx.add_init_script("window.__MOCKCFG="+cfg+";"+MOCK)
    await ctx.expose_binding("__store",h_store);await ctx.expose_binding("__asset",h_asset)
    async def blob(route):
        i=route.request.url.split("/_blob/")[1].split("?")[0]
        if i in assets:await route.fulfill(body=assets[i][0],content_type=assets[i][1])
        else:await route.fulfill(status=404,body="")
    await ctx.route("**/_blob/**",blob)
    async def cdn(route):await route.fulfill(path=LOC+route.request.url.split("/")[-1],content_type="application/javascript")
    await ctx.route("https://cdnjs.cloudflare.com/**",cdn)
    pg=await ctx.new_page();pg.errs=[];pg.on("pageerror",lambda e:pg.errs.append(str(e)))
    pg.on("console",lambda m:pg.errs.append("console: "+m.text) if m.type=="error" else None)
    USERS.append({"uid":uid,"name":name});pages.append(pg)
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_timeout(600)
    return pg
S="__ht.S"
async def confirm(pg):
    await pg.wait_for_selector("#alert.on",timeout=20000);await pg.click("#aB button >> nth=-1");await pg.wait_for_timeout(300)
async def text_ok(pg,txt=None):
    await pg.wait_for_selector("#alert.on",timeout=20000)
    if txt is not None:await pg.fill("#aI",txt)
    await pg.click("#aB button >> nth=-1");await pg.wait_for_timeout(300)
def ok(c,msg):
    print(("PASS " if c else "FAIL ")+msg)
    if not c:ok.fails+=1
ok.fails=0
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    A=await person(b,"u_owner","Owner Vitaly","owner",True)
    # the owner reads a plan photo and adds two defects with photos, for two companies
    await A.set_input_files("#welcome input[data-import]","/tmp/ph/apt5_flat.jpg");await A.wait_for_selector("#alert.on",timeout=60000);await A.click("#aB button >> nth=-1");await A.wait_for_timeout(500)
    await A.evaluate("""async()=>{const S=__ht.S;const L=S.levels[0];S.who=["Main contractor","Joinery"];
      const mk=async c=>{const cv=document.createElement('canvas');cv.width=320;cv.height=240;const x=cv.getContext('2d');x.fillStyle=c;x.fillRect(0,0,320,240);return await new Promise(r=>cv.toBlob(r,'image/jpeg',.8))};
      for(const [i,w,c] of [[1,"Main contractor","#c33"],[2,"Joinery","#3c3"],[3,"Main contractor","#33c"]]){const id="pA"+i;await __ht.put(id,await mk(c));
        S.defects.push({id:"d"+i,n:i,level:L.id,room:null,x:200*i,y:300,title:"Defect "+i,lib:null,trade:"fin",who:w,pri:"B",created:"2026-12-01",due:"2026-12-20",status:0,closed:null,note:"",photos:[id],after:[],marks:{},returned:0,log:[{t:"2026-12-01T09:00:00Z",a:"new"}]})}
      S.seq=3;S.rooms.push({id:"rA",level:L.id,name:"Kitchen",pts:[[100,100],[600,100],[600,500],[100,500]],own:1});__ht.save()}""")
    await A.goto(f"http://127.0.0.1:{PORT}/index.html#project");await A.reload();await A.wait_for_timeout(2500)
    ok(await A.locator("#shOn").count()==1,"owner sees Share the project")
    await A.click("#shOn");await confirm(A);await A.wait_for_timeout(5000)
    ok("hp/main" in store and len([k for k in store if k.startswith("hd/")])==3,"project, 3 defects in shared storage: "+str(sorted(store)[:8]))
    ok(all(x.startswith("a:") for k,v in store.items() if k.startswith("hd/") for x in v["photos"]),"defect photos uploaded as files")
    lv=[v for k,v in store.items() if k.startswith("hl/")][0];ok(lv["plan"]["img"].startswith("a:") and lv["mask"]["id"].startswith("a:") and "src" not in lv,"plan and mask uploaded, source file kept local")
    # the others open the app
    B=await person(b,"u_super","Supervisor Sam","admin",False)
    C=await person(b,"u_con","Joiner Jo","admin",False)
    D=await person(b,"u_obs","Observer Olga","view",False)
    await A.wait_for_timeout(500);await A.evaluate("location.hash='#plan'");await A.wait_for_timeout(300);await A.evaluate("location.hash='#project'");await A.wait_for_timeout(2500)
    n=await A.locator("select[data-mem]").count();ok(n==3,f"owner sees 3 people to give roles ({n})")
    await A.select_option('select[data-mem="u_super"]',"super");await A.wait_for_timeout(1500)
    await A.select_option('select[data-mem="u_con"]',"contractor:Joinery");await A.wait_for_timeout(1500)
    await A.select_option('select[data-mem="u_obs"]',"observer");await A.wait_for_timeout(2500)
    ok(store.get("hacl/main",{}).get("members",{}).get("u_con",{}).get("who")=="Joinery","roles saved: "+json.dumps(store.get("hacl/main")))
    for pg,nm in [(B,"super"),(C,"contractor"),(D,"observer")]:
        await pg.reload();await pg.wait_for_timeout(3500)
    rB=await B.evaluate("document.body.dataset.role");rC=await C.evaluate("document.body.dataset.role");rD=await D.evaluate("document.body.dataset.role")
    ok((rB,rC,rD)==("super","contractor","observer"),f"roles applied {rB} {rC} {rD}")
    nB=await B.evaluate(f"{S}.defects.length");nC=await C.evaluate(f"{S}.defects.map(d=>d.who)");nD=await D.evaluate(f"{S}.defects.length")
    ok(nB==3 and nD==3 and nC==["Joinery"],f"supervisor and observer see 3, contractor sees only Joinery: {nB} {nC} {nD}")
    lvB=await B.evaluate(f"({S}.levels.length,{S}.levels[0].plan.img)");ok(str(lvB).startswith("a:"),"level arrives with its shared plan picture "+str(lvB))
    # supervisor adds a defect through the app's own flow is long: add it in the data and save, like the sheet does
    await B.evaluate(f"""()=>{{const S={S};S.seq=Math.max(S.seq,...S.defects.map(d=>d.n));const n=++S.seq;S.defects.push({{id:"dB1",n,level:S.levels[0].id,room:null,x:900,y:700,title:"From supervisor",lib:null,trade:"stone",who:"Joinery",pri:"A",created:"2026-12-08",due:"2026-12-11",status:0,closed:null,note:"",photos:[],after:[],marks:{{}},returned:0,log:[{{t:"2026-12-08T09:00:00Z",a:"new"}}]}});__ht.save()}}""")
    await B.wait_for_timeout(2500)
    ok("hd/dB1" in store,"supervisor's new defect is shared")
    ok(await A.evaluate(f"{S}.defects.some(d=>d.id==='dB1'&&d.n===4)"),"owner sees it live, numbered 4")
    ok(await C.evaluate(f"{S}.defects.some(d=>d.id==='dB1')"),"contractor sees the new Joinery defect")
    # contractor opens its defect: the simple sheet with Mark fixed
    await C.goto(f"http://127.0.0.1:{PORT}/index.html#defects");await C.wait_for_timeout(1500)
    await C.click('[data-open="d2"] >> nth=0');await C.wait_for_timeout(800)
    ok(await C.locator("#roFixed").count()==1 and await C.locator("#fTitle").count()==0,"contractor gets the simple sheet with Mark fixed")
    await C.set_input_files("#roPh","/tmp/ph/apt0_flat.jpg");await C.wait_for_timeout(2500)
    await C.click("#roFixed");await text_ok(C,"Re-sanded and varnished");await C.wait_for_timeout(2500)
    d2=store.get("hd/d2",{});ok(d2.get("status")==1 and len(d2.get("after",[]))==1 and d2["after"][0].startswith("a:"),"fix and photo shared: "+json.dumps({k:d2.get(k) for k in ["status","after"]}))
    ok(await A.evaluate(f"{S}.defects.find(d=>d.id==='d2').status")==1,"owner sees it as fixed")
    # contractor tries more than allowed: change a title, close a defect, touch another company's defect
    await C.evaluate(f"()=>{{const d={S}.defects.find(d=>d.id==='dB1');d.title='hacked';d.status=2;__ht.save()}}");await C.wait_for_timeout(2500)
    ok(store["hd/dB1"]["title"]=="From supervisor" and store["hd/dB1"]["status"]==0,"contractor's forbidden edit is not shared")
    ok(await C.evaluate(f"{S}.defects.find(d=>d.id==='dB1').title")=="From supervisor","and is put back on the contractor's screen")
    # observer cannot change anything
    await D.evaluate(f"()=>{{{S}.defects[0].status=2;{S}.name='x';__ht.save()}}");await D.wait_for_timeout(2500)
    ok(store["hd/d1"]["status"]==0 and store["hp/main"]["name"]!="x","observer's change is not shared")
    ok(await D.evaluate(f"{S}.defects.find(d=>d.id==='d1').status")==0,"observer's screen is put back")
    # observer UI: no add buttons
    await D.goto(f"http://127.0.0.1:{PORT}/index.html#defects");await D.wait_for_timeout(1200)
    ok(not await D.locator("#dAdd").is_visible(),"observer sees no New defect button")
    if os.environ.get("SHOTS"):
        for pg in [A,B,C,D]: await pg.set_viewport_size({"width":390,"height":844})
        await C.evaluate("location.hash='#plan'");await C.wait_for_timeout(1500);await C.evaluate("()=>{__ht.cur.room='rA';renderCard();renderMarks()}");await C.wait_for_timeout(800);await C.screenshot(path="/tmp/ph/sh_con_plan.png")
        await C.evaluate("location.hash='#defects'");await C.wait_for_timeout(1200);await C.screenshot(path="/tmp/ph/sh_con_list.png")
        await C.click('[data-open="dB1"] >> nth=0');await C.wait_for_timeout(1000);await C.screenshot(path="/tmp/ph/sh_con_sheet.png");await C.click("#roClose")
        await C.evaluate("location.hash='#project'");await C.wait_for_timeout(1200);await C.screenshot(path="/tmp/ph/sh_con_project.png")
        await D.evaluate("location.hash='#project'");await D.wait_for_timeout(1200);await D.screenshot(path="/tmp/ph/sh_obs_project.png")
        await B.evaluate("location.hash='#plan'");await B.wait_for_timeout(1500);await B.evaluate("()=>{__ht.cur.room='rA';renderCard();renderMarks()}");await B.wait_for_timeout(800);await B.screenshot(path="/tmp/ph/sh_sup_plan.png")
        await A.evaluate("location.hash='#plan'");await A.wait_for_timeout(300);await A.evaluate("location.hash='#project'");await A.wait_for_timeout(2000)
        await A.evaluate("document.querySelector('select[data-mem]').scrollIntoView({block:'center'})");await A.wait_for_timeout(400);await A.screenshot(path="/tmp/ph/sh_own_project.png")
        for pg in [A,B,C,D]: await pg.set_viewport_size({"width":1100,"height":820})
    # a contractor invited with view rights only cannot change anything, and is told so
    E=await person(b,"u_view","Viewer Contractor","view",False,False)
    acl=dict(store["hacl/main"]);acl["members"]=dict(acl["members"]);acl["members"]["u_view"]={"role":"contractor","who":"Joinery"};store["hacl/main"]=acl
    await E.reload();await E.wait_for_timeout(3500)
    await E.evaluate(f"()=>{{const d={S}.defects.find(d=>d.id==='dB1');if(d){{d.status=1;d.log.push({{t:'2026-12-08T13:00:00Z',a:'fixed'}});__ht.save()}}}}");await E.wait_for_timeout(2500)
    ok(store["hd/dB1"]["status"]==0,"a view-only contractor's change is not stored")
    ok(await E.evaluate(f"{S}.defects.find(d=>d.id==='dB1').status")==0,"and is put back on its screen")
    pages.remove(E)
    # supervisor can close the fix, cannot rename a room
    await B.evaluate(f"()=>{{const d={S}.defects.find(d=>d.id==='d2');d.status=2;d.closed='2026-12-08';d.log.push({{t:'2026-12-08T12:00:00Z',a:'closed'}});const r={S}.rooms.find(r=>r.id==='rA');r.name='Renamed';__ht.save()}}");await B.wait_for_timeout(2500)
    ok(store["hd/d2"]["status"]==2,"supervisor closes the defect")
    ok(store["hr/rA"]["name"]=="Kitchen","supervisor cannot rename a room")
    ok(await C.evaluate(f"{S}.defects.find(d=>d.id==='d2').status")==2,"contractor sees it closed")
    # owner renames the room: everyone sees it
    await A.evaluate(f"()=>{{{S}.rooms.find(r=>r.id==='rA').name='Show kitchen';__ht.save()}}");await A.wait_for_timeout(2500)
    ok(await B.evaluate(f"{S}.rooms.find(r=>r.id==='rA').name")=="Show kitchen","owner's rename reaches the supervisor")
    # photos made by others open on the owner's device
    ok(await A.evaluate("async()=>{const d=__ht.S.defects.find(d=>d.id==='d2');const b=await __ht.get(d.after[0]);return !!b&&b.size>1000}"),"owner opens the contractor's photo")
    # owner gives the contractor another company: the list changes
    await A.evaluate("location.hash='#plan'");await A.wait_for_timeout(300);await A.evaluate("location.hash='#project'");await A.wait_for_timeout(2000)
    await A.select_option('select[data-mem="u_con"]',"contractor:Main contractor");await A.wait_for_timeout(3000)
    ok(sorted(await C.evaluate(f"{S}.defects.map(d=>d.id)"))==["d1","d3"],"contractor's list follows the new company")
    # reload keeps everything, offline edit is sent later
    await B.reload();await B.wait_for_timeout(3500);ok(await B.evaluate(f"{S}.defects.length")==4,"supervisor after reload sees 4")
    # owner stops sharing
    await A.evaluate("location.hash='#plan'");await A.wait_for_timeout(300);await A.evaluate("location.hash='#project'");await A.wait_for_timeout(2000)
    await A.click("#shOff");await confirm(A);await A.wait_for_timeout(6000)
    ok(not any(k.startswith(("hp/","hd/","hl/","hr/")) for k in store),"shared copy deleted: "+str(list(store)[:5]))
    ok(await A.evaluate(f"{S}.defects.length")==4 and await A.evaluate("async()=>{const d=__ht.S.defects.find(d=>d.id==='d2');return !!(await __ht.get(d.after[0]))}"),"owner keeps all defects and photos")
    for pg in [A,B,C,D,E]:
        e=[x for x in pg.errs if "favicon" not in x and "404" not in x]
        ok(not e,"no errors "+str(e[:3]))
    print("FAILS",ok.fails)
    await b.close()
asyncio.run(main())

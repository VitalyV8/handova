// test stand-in for the artifact runtime: db, user and assets backed by the test driver
(()=>{const CFG=window.__MOCKCFG;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const docL=new Map(),colL=new Map();// path -> Set(cb)
 const mirror=new Map();// collection path -> Map(id -> data)
 const parent=p=>p.split("/").slice(0,-1).join("/");const last=p=>p.split("/").pop();
 const snapDoc=(path,data)=>({id:last(path),exists:data!=null,data:()=>data==null?undefined:JSON.parse(JSON.stringify(data)),metadata:{fromCache:false,hasPendingWrites:false}});
 const err=c=>{const e=new Error(c);e.code=c;return e};
 window.__mockPush=(path,data)=>{const ds=docL.get(path);if(ds)for(const cb of ds)cb(snapDoc(path,data));
  const col=parent(path),id=last(path);const m=mirror.get(col);if(m){const had=m.has(id);let type;if(data==null){if(!had)return;m.delete(id);type="removed"}else{m.set(id,data);type=had?"modified":"added"}
   const docs=[...m.entries()].map(([i,d])=>snapDoc(col+"/"+i,d));const ch=[{type,doc:snapDoc(path,data==null?JSON.parse(JSON.stringify(m.get(id)||{})):data),oldIndex:-1,newIndex:-1}];
   const cs=colL.get(col);if(cs)for(const cb of cs)cb({docs,size:docs.length,empty:!docs.length,docChanges:()=>ch,metadata:{fromCache:false,hasPendingWrites:false}})}};
 const docRef=path=>({id:last(path),path,
  async get(){await sleep(20);return snapDoc(path,await window.__store("get",path,null,CFG.level))},
  async set(d){await sleep(10);const r=await window.__store("set",path,d,CFG.level);if(r&&r.err)throw err(r.err)},
  async update(d){const cur=await window.__store("get",path,null,CFG.level);if(!cur)throw err("invalid_argument");return this.set(Object.assign(cur,d))},
  async delete(){await sleep(10);const r=await window.__store("del",path,null,CFG.level);if(r&&r.err)throw err(r.err)},
  onSnapshot(next,error){let s=docL.get(path);if(!s)docL.set(path,s=new Set());s.add(next);(async()=>{await sleep(30);next(snapDoc(path,await window.__store("get",path,null,CFG.level)))})();return()=>s.delete(next)},
  collection(p){return colRef(path+"/"+p)}});
 const colRef=path=>({path,doc:id=>docRef(path+"/"+(id||Math.random().toString(36).slice(2))),
  async get(){const all=await window.__store("list",path,null,CFG.level);const docs=Object.entries(all).map(([i,d])=>snapDoc(path+"/"+i,d));return{docs,size:docs.length,empty:!docs.length,docChanges:()=>docs.map(d=>({type:"added",doc:d})),metadata:{fromCache:false}}},
  onSnapshot(next,error){let s=colL.get(path);if(!s)colL.set(path,s=new Set());
   (async()=>{await sleep(40);const all=await window.__store("list",path,null,CFG.level);const m=new Map(Object.entries(all));mirror.set(path,m);s.add(next);const docs=[...m.entries()].map(([i,d])=>snapDoc(path+"/"+i,d));
    next({docs,size:docs.length,empty:!docs.length,docChanges:()=>docs.map(d=>({type:"added",doc:d,oldIndex:-1,newIndex:-1})),metadata:{fromCache:false,hasPendingWrites:false}})})();return()=>s.delete(next)}});
 const db={doc:docRef,collection:colRef};
 const user={id:async()=>CFG.uid,isOwner:async()=>CFG.owner,canEdit:async()=>CFG.level==="admin"||CFG.owner,can:async()=>null,me:async()=>({id:CFG.uid,name:CFG.name}),
  search:async()=>(await window.__store("users",null,null,null)).map(u=>({id:u.uid})),profiles:async ids=>{const us=await window.__store("users",null,null,null);const o={};for(const id of ids){const u=us.find(x=>x.uid===id);o[id]={name:u?u.name:""}}return o}};
 const assets=CFG.assets?{upload:async(b,o)=>{const buf=new Uint8Array(await b.arrayBuffer());let s="";for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));const id=await window.__asset("up",btoa(s),(o&&o.type)||b.type);return{id,url:"/_blob/"+id,sizeBytes:buf.length,contentType:b.type}},
  list:async()=>({assets:(await window.__asset("list")).map(id=>({id,url:"/_blob/"+id})),usage:{}}),delete:async id=>{await window.__asset("del",id);return{deleted:true}}}:null;
 window.claude={use:async n=>{await sleep(60);return n==="db"?db:n==="user"?user:n==="assets"?assets:null}}})();

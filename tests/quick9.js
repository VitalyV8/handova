// quick defect: photo, spoken words, room found by its name, text cleaned; then the same with Claude's wording
// run: APPDIR=<repo> PHOTO=<any jpg> node tests/quick9.js
const {chromium}=require("playwright");const http=require("http"),fs=require("fs"),path=require("path");
const DIR=process.env.APPDIR||path.join(__dirname,"..");const PHOTO=process.env.PHOTO;
const srv=http.createServer((q,r)=>{const f=path.join(DIR,decodeURIComponent(q.url.split("?")[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":f.endsWith(".html")?"text/html":"application/octet-stream"});r.end(b)})}).listen(8771);
const SR=`window.__say="";class FakeSR{start(){setTimeout(()=>{this.onresult&&this.onresult({results:[[{transcript:window.__say}]]});setTimeout(()=>this.onend&&this.onend(),60)},80)}stop(){}}Object.defineProperty(window,"webkitSpeechRecognition",{value:FakeSR,configurable:true,writable:true});Object.defineProperty(window,"SpeechRecognition",{value:FakeSR,configurable:true,writable:true});`;
const CL=`window.__asked=[];const D={h:{},onPartial(f){this.h.p=f},onFinal(f){this.h.f=f},onState(f){this.h.s=f},async start(){window.__dstart=(window.__dstart||0)+1;setTimeout(()=>{this.h.p({text:window.__say.slice(0,8)});this.h.f({text:window.__say});this.h.s({state:"idle",reason:"stopped"})},100)},async stop(){}};
window.claude={use:async n=>n==="dictation"?D:n==="sample"?Object.assign(async()=>({text:""}),{limits:async()=>({images:true}),json:async(p,o)=>{window.__asked.push({p,img:!!(o.images&&o.images.length)});await new Promise(r=>setTimeout(r,150));return{title:"Пятна на окраске стены у окна",trade:"fin",pri:"C",type:"bath"}}}):null};`;
let fail=0;const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fail++};
// runs code inside the app, where its variables live
const E=(p,s)=>p.evaluate(s=>window.__ht.ev(s),s);
const done=p=>p.waitForFunction(()=>window.__ht.ev('cur.quick&&cur.quick.st==="done"'),null,{timeout:8000});
(async()=>{const b=await chromium.launch();
 for(const withAI of [false,true]){
  const ctx=await b.newContext({locale:"ru-RU",viewport:{width:430,height:900},hasTouch:true});await ctx.addInitScript(SR+(withAI?CL:""));
  const p=await ctx.newPage();p.on("pageerror",e=>{console.log("pageerror",e.message);fail++});
  await p.goto("http://127.0.0.1:8771/index.html");await p.click("#wDemo");await p.waitForTimeout(1000);
  await E(p,'cur.level="L2";cur.room=null;renderLevels();renderPlan()');await p.waitForTimeout(300);
  const n0=await E(p,"S.defects.length");
  // 1. a room named in the words
  await p.evaluate(()=>{window.__say="ну вот в спальне 3 короче краска пятнами на стене у окна"});
  await p.setInputFiles('#card input[data-quick]',PHOTO);await p.waitForSelector("#fVoice");
  if(withAI)await p.click("#fVoice");// in Claude a tap starts listening
  await done(p);
  const r=await E(p,'({t:$("fTitle").value,where:document.querySelector(".dhead").innerText,room:room(cur.edit.room)&&room(cur.edit.room).name,said:!!$("fSaid"),ph:cur.photos.length,trade:$("fTrade").value,asked:window.__asked})');
  console.log(JSON.stringify(r));
  ok(r.room==="Спальня 3","room from the words");ok(/по названию/.test(r.where),"where line says found by name");ok(r.ph===1,"photo kept");ok(r.said,"what was said is shown");
  if(withAI){ok(r.t==="Пятна на окраске стены у окна","Claude wording used");ok(r.asked.length===1&&r.asked[0].img,"Claude got the photo");ok(!/спальн/i.test(r.asked[0].p.split("После простой правки")[1]||""),"room words removed before Claude")}
  else ok(r.t==="Краска пятнами на стене у окна","clean text without filler or room: "+r.t);
  await p.screenshot({path:"/tmp/qt/filled"+(withAI?"-ai":"")+".png"});
  await p.click("#fSave");await p.waitForTimeout(300);
  const d=await E(p,'(()=>{const d=S.defects[S.defects.length-1];const r=room(d.room);return{room:r.name,inside:inPoly(d.x,d.y,r.pts),photos:d.photos.length,title:d.title}})()');
  ok(await E(p,"S.defects.length")===n0+1,"saved");ok(d.inside,"pin inside the room");ok(d.photos===1,"photo saved");
  // 2. nothing about the room: the room of the last defect, pin apart from it
  await p.evaluate(()=>{window.__say="тут типа как бы трещина на потолке"});await E(p,"cur.room=null;renderCard()");
  await p.setInputFiles('#card input[data-quick]',PHOTO);await p.waitForSelector("#fVoice");if(withAI)await p.click("#fVoice");
  await done(p);
  const r2=await E(p,'({t:$("fTitle").value,room:room(cur.edit.room)&&room(cur.edit.room).name,how:cur.quick.how})');console.log(JSON.stringify(r2));
  ok(r2.room==="Спальня 3","same room as the last defect");
  if(!withAI)ok(r2.t==="Трещина на потолке"&&r2.how==="walk","library wording, walk");
  await p.click("#fSave");await p.waitForTimeout(300);
  ok(await E(p,'(()=>{const a=S.defects.slice(-2);return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)})()')>3,"second pin apart from the first");
  // 3. the big button on a fresh defect, and the plan card
  await p.screenshot({path:"/tmp/qt/card"+(withAI?"-ai":"")+".png"});
  await p.evaluate(()=>{window.__say=""});await p.setInputFiles('#card input[data-quick]',PHOTO);await p.waitForSelector("#fVoice");
  await p.waitForTimeout(500);await p.screenshot({path:"/tmp/qt/sheet"+(withAI?"-ai":"")+".png"});
  await ctx.close()}
 // iPhone: the keyboard microphone; the text is cleaned up when the keyboard closes, or on Save
 {const ctx=await b.newContext({locale:"ru-RU",viewport:{width:390,height:844},hasTouch:true,userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"});await ctx.addInitScript(SR);
  const p=await ctx.newPage();p.on("pageerror",e=>{console.log("pageerror",e.message);fail++});
  await p.goto("http://127.0.0.1:8771/index.html");await p.click("#wDemo");await p.waitForTimeout(1000);
  await E(p,'cur.level="L2";cur.room=null;renderLevels();renderPlan()');await p.waitForTimeout(300);
  await p.setInputFiles('#card input[data-quick]',PHOTO);await p.waitForSelector("#fVoice");await p.waitForTimeout(300);
  ok(await E(p,"!rec"),"iPhone: no automatic start");
  await p.click("#fVoice");await p.waitForTimeout(200);
  ok(await E(p,'document.activeElement===$("fTitle")&&cur.quick.st==="kb"'),"iPhone: the big button opens the keyboard");
  ok(await E(p,'!$("fMic")'),"iPhone: no extra microphone by the text");
  await p.type("#fTitle","ну короче в спальне 3 дырка в стене",{delay:5});// typed in by the keyboard, no Done
  await p.waitForFunction(()=>window.__ht.ev('cur.quick&&cur.quick.st==="done"'),null,{timeout:5000});
  const r=await E(p,'({t:$("fTitle").value,room:room(cur.edit.room).name})');console.log(JSON.stringify(r));
  ok(r.t==="Отверстие в стене"&&r.room==="Спальня 3","iPhone: keyboard text cleaned, room found");
  await p.click("#fSave");await p.waitForTimeout(300);
  // straight to Save without leaving the field
  await p.setInputFiles('#card input[data-quick]',PHOTO);await p.waitForSelector("#fVoice");
  await p.fill("#fTitle","э-э в спальне 2 лампочка не горит");await E(p,"saveDefect()");await p.waitForTimeout(400);
  const d=await E(p,'(()=>{const d=S.defects[S.defects.length-1];return{t:d.title,room:room(d.room).name,inside:inPoly(d.x,d.y,room(d.room).pts)}})()');console.log(JSON.stringify(d));
  ok(d.t==="Светильник не работает","iPhone: cleaned on Save");ok(d.inside,"iPhone: pin inside the named room "+d.room);
  await ctx.close()}
 await b.close();srv.close();console.log(fail?fail+" failed":"all passed");process.exit(fail?1:0)})();

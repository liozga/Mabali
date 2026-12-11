// Privacy: nothing leaves the device before consent; without analytics consent no telemetry; payloads never carry name / exact ages; erase leaves nothing behind.
const L=require("./lib");
(async()=>{const b=await L.launch();
  // 1. first run, before any consent
  {const ctx=await L.ctxFor(b,{family:false});const pg=await L.open(ctx,{wait:7000});
   L.check("first run: no external request before consent",ctx._external.length===0,ctx._external.map(u=>u.slice(0,90)));
   // 2. consent WITHOUT analytics, complete the family form
   await pg.check("#consentTerms");await pg.click("#consentOk");await pg.waitForSelector("#famName",{state:"visible"});
   await pg.fill("#famName","משפחת בדיקה");const inp=pg.locator('#famLoc input[type=text], #famLoc input[type=search]').first();await inp.fill("קרית ים");await pg.waitForTimeout(600);
   await pg.locator('#famLoc .lp-res button').first().click();await pg.fill("#famKidsN","1");await pg.dispatchEvent("#famKidsN","input");await pg.waitForTimeout(200);await pg.fill("#famKidsAges input","3");
   await pg.click('#famDog button[data-v="0"]');const before=ctx._external.length;await pg.click("#famSave");await pg.waitForTimeout(6000);
   await pg.click("#surprise2").catch(()=>{});await pg.keyboard.press("Escape");await pg.evaluate(()=>{const m=document.querySelector("#results [data-more]");m&&m.click()});await pg.waitForTimeout(16000);
   const after=ctx._external.slice(before);const hosts=[...new Set(after.map(u=>new URL(u).host))];
   L.check("no analytics consent: no request to the monitor endpoint",!after.some(u=>/script\.google\.com/.test(u)),after.filter(u=>/script\.google/.test(u)).map(u=>u.slice(0,120)));
   L.check("no analytics consent: no Cloudflare beacon",!after.some(u=>/cloudflareinsights/.test(u)),hosts);
   console.log("INFO hosts contacted after consent (no analytics):",hosts.join(", "));
   const met=after.find(u=>/open-meteo/.test(u));if(met)console.log("INFO forecast request:",met.slice(0,160));
   // 3. erase all
   await pg.click("#tab-hist");await pg.waitForTimeout(300);
   await pg.evaluate(()=>document.getElementById("eraseBtn").scrollIntoView());await pg.click("#eraseBtn");await pg.fill("#eraseWord","מחיקה");await pg.click("#eraseYes");await pg.waitForTimeout(400);
   const left=await pg.evaluate(async()=>({ls:Object.keys(localStorage),ss:Object.keys(sessionStorage),cookies:document.cookie,idb:(indexedDB.databases?(await indexedDB.databases()).map(d=>d.name):[]),caches:("caches" in self)?await caches.keys():[]}));
   await pg.waitForTimeout(2500);const re=await pg.evaluate(()=>({ls:Object.keys(localStorage),consentShown:!document.getElementById("consent").hidden}));
   L.check("after erase + reload, nothing is written before consent",re.ls.length===0,re);
   await pg.screenshot({path:L.SHOTS+"/privacy-after-erase.png"});
   L.check("erase: no fo_* keys remain",!left.ls.some(k=>k.startsWith("fo_")),left);
   L.check("erase: no other storage remains",left.ls.length===0&&left.ss.length===0&&!left.cookies&&left.idb.length===0&&left.caches.length===0,left);
   await ctx.close()}
  // 4. with analytics + segment consent: telemetry payloads carry no name, exact ages, or precise location
  {const ctx=await L.ctxFor(b);const bodies=[];await ctx.unroute(/^https?:\/\/(?!127\.0\.0\.1)/);await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{const q=r.request();bodies.push({u:q.url(),b:q.postData()||""});r.abort()});
   const pg=await ctx.newPage();await pg.addInitScript(()=>{if(!sessionStorage.getItem("c")){localStorage.setItem("fo_consent",JSON.stringify({v:3,terms:true,analytics:true,seg:true,at:new Date().toISOString()}));sessionStorage.setItem("c",1)}});
   await pg.goto(L.URL);await pg.waitForTimeout(4500);await pg.evaluate(()=>{const m=document.querySelector("#results [data-more]");m&&m.click();document.querySelector("#results .navbtn").click();monFlush()});await pg.waitForTimeout(1500);
   const posts=bodies.filter(x=>x.b);const all=posts.map(x=>x.b).join("\n");
   console.log("INFO telemetry POSTs:",posts.length,posts.map(x=>x.b.slice(0,220)).join("\n   "));
   const name=await pg.evaluate(()=>prof().name),home=await pg.evaluate(()=>prof().homeLoc);
   L.check("telemetry has no family name",!all.includes(name),name);
   L.check("telemetry has no exact kid ages array",!/"kids":\[/.test(all));
   L.check("telemetry has no precise home coordinates",!all.includes(String(home.la))&&!all.includes(String(home.lo)),home);
   await ctx.close()}
  await b.close();L.done()})();

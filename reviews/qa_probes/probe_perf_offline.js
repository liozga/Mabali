// Performance (load, long tasks, interaction latency under 4x CPU throttling + Fast-4G-ish network), console errors, offline and missing files.
const L=require("./lib");
(async()=>{const b=await L.launch();
  // ---------- performance ----------
  for(const [label,cpu,net] of [["desktop-unthrottled",1,null],["mobile-4xCPU-fast3g",4,{latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8}]]){
    const ctx=await L.ctxFor(b);const pg=await ctx.newPage();pg._errs=[];pg.on("pageerror",e=>pg._errs.push(e.message));const cons=[];pg.on("console",m=>{if(m.type()==="error"||m.type()==="warning")cons.push(m.type()+": "+m.text().slice(0,140))});
    const cdp=await ctx.newCDPSession(pg);await cdp.send("Emulation.setCPUThrottlingRate",{rate:cpu});if(net){await cdp.send("Network.enable");await cdp.send("Network.emulateNetworkConditions",Object.assign({offline:false},net))}
    await pg.addInitScript(()=>{window.__lt=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({type:"longtask",buffered:true})}catch(e){}});
    const t0=Date.now();await pg.goto(L.URL,{waitUntil:"load",timeout:120000});const tLoad=Date.now()-t0;
    await pg.waitForFunction(()=>document.querySelectorAll("#results article.place").length>0,null,{timeout:120000});const tRes=Date.now()-t0;
    await pg.waitForTimeout(2500);
    const m=await pg.evaluate(()=>{const n=performance.getEntriesByType("navigation")[0];const fcp=(performance.getEntriesByName("first-contentful-paint")[0]||{}).startTime;
      return {transfer:n.transferSize,decoded:n.decodedBodySize,dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),fcp:Math.round(fcp||0),longTasks:window.__lt.length,longest:Math.max(0,...window.__lt),totalBlocking:window.__lt.reduce((s,d)=>s+Math.max(0,d-50),0),heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,dom:document.getElementsByTagName("*").length}});
    // interaction latency: type chip, drive slider, free search
    const lat=await pg.evaluate(async()=>{const t=[];const time=async f=>{const s=performance.now();f();await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));return Math.round(performance.now()-s)};
      t.push(["typeChip",await time(()=>document.querySelector('#typeChips [data-t="park"]').click())]);t.push(["typeAll",await time(()=>document.querySelector('#typeChips [data-t="all"]').click())]);
      t.push(["dateTomorrow",await time(()=>document.querySelectorAll("#when [data-when]")[1].click())]);
      const q=document.getElementById("freeQ");t.push(["search",await time(()=>{q.value="פארק";q.dispatchEvent(new Event("input",{bubbles:true}))})]);return t});
    console.log(`INFO ${label}: load ${tLoad}ms, first results ${tRes}ms, ${JSON.stringify(m)}, interactions ${JSON.stringify(lat)}`);
    L.check(`${label}: first results visible within ${cpu>1?5000:2500} ms`,tRes<=(cpu>1?5000:2500),{tRes});
    L.check(`${label}: no long task > 500 ms`,m.longest<=500,{longest:m.longest,count:m.longTasks,tbt:m.totalBlocking});
    L.check(`${label}: every interaction under 200 ms (INP 'good')`,lat.every(([,v])=>v<=200),lat);
    L.check(`${label}: no uncaught errors`,pg._errs.length===0,pg._errs);
    const realCons=cons.filter(c=>!/ERR_FAILED|net::/.test(c));L.check(`${label}: no console errors/warnings except blocked network`,realCons.length===0,realCons.slice(0,6));
    await ctx.close()}
  // ---------- offline after load ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);await ctx.setOffline(true);
    await pg.click('#typeChips [data-t="nature"]');await pg.click("#surprise2");await pg.waitForTimeout(400);await pg.keyboard.press("Escape");
    L.check("offline after load: filters and surprise keep working without errors",pg._errs.length===0,pg._errs);
    const r=await pg.reload().then(()=>"reloaded",e=>"failed: "+e.message.split("\n")[0]);await pg.screenshot({path:L.SHOTS+"/offline-reload.png"});
    L.check("offline reload: app still opens (service worker / cache)",r==="reloaded"&&await pg.evaluate(()=>!!document.querySelector("#results article")).catch(()=>false),r);
    await ctx.close()}
  // ---------- missing files ----------
  for(const [lbl,re] of [["fonts",/\/fonts\//],["icons",/\/icons\//],["manifest",/manifest\.webmanifest/],["version.json",/version\.json/],["places.json",/places\.json/]]){
    const ctx=await L.ctxFor(b);await ctx.route(re,r=>r.fulfill({status:404,body:"not found"}));const pg=await L.open(ctx);
    const ok=await pg.evaluate(()=>document.querySelectorAll("#results article.place").length);
    L.check(`missing ${lbl} (404): app works, no uncaught error`,ok>0&&pg._errs.length===0,{cards:ok,errs:pg._errs});await ctx.close()}
  await b.close();L.done()})();

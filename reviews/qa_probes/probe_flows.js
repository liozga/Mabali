// Functional flows: rapid clicks, reload persistence, visit date, first-run validation, empty/huge inputs.
const L=require("./lib");
(async()=>{const b=await L.launch();
  // ---------- rapid clicks ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
    await pg.evaluate(()=>{for(let i=0;i<30;i++)document.getElementById("surprise2").click()});await pg.waitForTimeout(300);
    const s=await pg.evaluate(()=>({open:[...document.querySelectorAll(".sheet")].filter(x=>!x.hidden).map(x=>x.id),focusIn:document.getElementById("surpSheet").contains(document.activeElement)}));
    L.check("30 rapid surprise taps: exactly one sheet open, focus inside",s.open.length===1&&s.open[0]==="surpSheet"&&s.focusIn,s);await pg.keyboard.press("Escape");
    const fb=await pg.$("#results [data-fav]");const id=await fb.getAttribute("data-fav");await pg.evaluate(id=>{const q=()=>document.querySelector(`#results [data-fav="${id}"]`);for(let i=0;i<5;i++)q().click()},id);await pg.waitForTimeout(200);
    const f=await pg.evaluate(id=>({inFavs:prof().favs.filter(x=>x===+id).length,pressed:document.querySelector(`#results [data-fav="${id}"]`).getAttribute("aria-pressed")}),id);
    L.check("5 rapid taps on '+ רוצים לבקר': state consistent (odd taps = saved once)",f.inFavs===1&&f.pressed==="true",f);
    await pg.evaluate(()=>{const t=["find","day","groups","hist","about"];for(let i=0;i<60;i++)document.getElementById("tab-"+t[i%5]).click()});await pg.waitForTimeout(300);
    const tb=await pg.evaluate(()=>({sel:document.querySelector("[role=tab][aria-selected=true]").id,shown:["find","day","groups","hist","about"].filter(t=>!document.getElementById("view-"+t).hidden)}));
    L.check("60 rapid tab switches: one panel shown and it matches the selected tab",tb.shown.length===1&&"tab-"+tb.shown[0]===tb.sel,tb);
    await pg.click("#tab-find");await pg.evaluate(()=>{const w=[...document.querySelectorAll("#when [data-when]")];for(let i=0;i<20;i++)w[i%w.length].click()});await pg.waitForTimeout(200);
    const d=await pg.evaluate(()=>{const w=[...document.querySelectorAll("#when [data-when]")];return {F:F.date,pressed:(document.querySelector('#when [aria-pressed="true"]')||{}).dataset}});
    L.check("20 rapid date taps: chosen date and pressed button agree",d.pressed&&d.pressed.when===d.F,d);
    // double-tap "ביקרנו"
    const vid=await pg.evaluate(()=>{const a=document.querySelector("#results article.place");a.querySelector("[data-more]").click();return +a.dataset.pid});
    await pg.evaluate(id=>{const v=document.querySelector(`#results [data-visit="${id}"]`);v.click();const v2=document.querySelector(`#results [data-visit="${id}"]`);if(v2)v2.click()},vid);
    const vc=await pg.evaluate(id=>prof().visits.filter(v=>v.id===id).length,vid);L.check("double tap 'ביקרנו' records one visit",vc===1,vc);
    L.check("no uncaught errors during rapid clicks",pg._errs.length===0,pg._errs);await ctx.close()}
  // ---------- visit recorded on a future outing date ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
    const r=await pg.evaluate(()=>{const t=document.querySelectorAll("#when [data-when]");t[2].click();const a=document.querySelector("#results article.place");a.querySelector("[data-more]").click();const id=+a.dataset.pid;
      document.querySelector(`#results [data-visit="${id}"]`).click();const v=prof().visits.find(x=>x.id===id);return {chosen:F.date,today:todayISO(),visitDate:v&&v.date}});
    L.check("'ביקרנו' while a future date is chosen does not record a visit in the future",r.visitDate<=r.today,r);await ctx.close()}
  // ---------- reload persistence ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
    await pg.click('#typeChips [data-t="water"]');await pg.evaluate(()=>{document.querySelectorAll("#when [data-when]")[1].click();driveSet(90);F.cost="free";render();document.querySelector('#resView [data-v="map"]').click();
      document.getElementById("dispOpen").click();document.querySelector('#dispTheme [data-v="dark"]').click();document.querySelector('#dispFs [data-v="1"]').click();closeSheet("#dispSheet")});await pg.waitForTimeout(500);
    const before=await pg.evaluate(()=>({types:F.types,date:F.date,drive:F.drive,cost:F.cost,view:resView,theme:document.documentElement.dataset.theme,fs:getComputedStyle(document.documentElement).fontSize}));
    await pg.reload();await pg.waitForTimeout(3500);
    const after=await pg.evaluate(()=>({types:F.types,date:F.date,drive:F.drive,cost:F.cost,view:resView,theme:document.documentElement.dataset.theme,fs:getComputedStyle(document.documentElement).fontSize}));
    for(const k of Object.keys(before))L.check(`reload keeps '${k}'`,JSON.stringify(before[k])===JSON.stringify(after[k]),{before:before[k],after:after[k]});
    await ctx.close()}
  // ---------- first-run validation and huge inputs ----------
  {const ctx=await L.ctxFor(b,{family:false});const pg=await L.open(ctx);await pg.waitForSelector("#consentOk",{state:"visible"});await pg.click("#consentOk");
    const ce=await pg.evaluate(()=>({err:!document.getElementById("consentErr").hidden,focus:document.activeElement.id}));L.check("consent without the box: error shown, focus on the box",ce.err&&ce.focus==="consentTerms",ce);
    await pg.check("#consentTerms");await pg.click("#consentOk");await pg.waitForSelector("#famSave",{state:"visible"});
    await pg.click("#famSave");await pg.waitForTimeout(400);const e1=await pg.evaluate(()=>[...document.querySelectorAll("#famForm .ferr")].map(p=>p.textContent));
    L.check("empty family form: an inline error is shown",e1.length>0,e1);
    await pg.fill("#famKidsN","9999");await pg.dispatchEvent("#famKidsN","input");await pg.waitForTimeout(400);const kn=await pg.evaluate(()=>document.querySelectorAll("#famKidsAges input").length);
    L.check("kids count 9999 is capped (<=10 age fields)",kn<=10,kn);
    await pg.fill("#famKidsN","-3");await pg.dispatchEvent("#famKidsN","input");await pg.waitForTimeout(200);const kn2=await pg.evaluate(()=>document.querySelectorAll("#famKidsAges input").length);L.check("negative kids count gives no age fields",kn2===0,kn2);
    await pg.fill("#famKidsN","2");await pg.dispatchEvent("#famKidsN","input");await pg.waitForTimeout(200);const ins=pg.locator("#famKidsAges input");await ins.nth(0).fill("2.5");await ins.nth(1).fill("1e1");
    const inp=pg.locator('#famLoc input[type=text], #famLoc input[type=search]').first();await inp.fill("קרית ים");await pg.waitForTimeout(600);await pg.locator('#famLoc .lp-res button').first().click();await pg.click('#famDog button[data-v="0"]');
    await pg.click("#famSave");await pg.waitForTimeout(800);const k=await pg.evaluate(()=>prof()&&prof().kids);
    L.check("fractional / exponent kid ages are rejected or normalised to integers",!k||k.every(Number.isInteger),k);
    await pg.screenshot({path:L.SHOTS+"/flows-kid-ages.png"});
    L.check("no uncaught errors in first-run flow",pg._errs.length===0,pg._errs);await ctx.close()}
  // ---------- free search edge inputs ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
    for(const q of ["   ","א".repeat(5000),"(((","[a-z","\\","*","🙂","' OR 1=1 --","%00"]){await pg.fill("#freeQ",q);await pg.waitForTimeout(250)}
    L.check("free search: whitespace, 5k chars, regex metachars, emoji – no errors",pg._errs.length===0,pg._errs);
    await pg.fill("#freeQ","   ");await pg.waitForTimeout(300);const ws=await pg.evaluate(()=>document.getElementById("count").textContent);L.check("whitespace-only search shows the normal list",!/תוצאות לחיפוש/.test(ws),ws);
    await pg.fill("#freeQ","א".repeat(5000));await pg.waitForTimeout(300);const o=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
    await pg.screenshot({path:L.SHOTS+"/flows-search-5000.png"});L.check("5k-char search does not overflow horizontally",o.sw<=o.cw+1,o);
    await ctx.close()}
  await b.close();L.done()})();

// After a navigation app is chosen once, is there a visible (non-gesture) way to choose another app?
const L=require("./lib");
(async()=>{const b=await L.launch();const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
  await pg.click("#results .navbtn");await pg.waitForTimeout(300);const first=await pg.evaluate(()=>!document.getElementById("navSheet").hidden);
  L.check("first tap on 'ניווט' opens the app chooser",first);
  const popup=ctx.waitForEvent("page",{timeout:3000}).catch(()=>null);await pg.click('#navApps [data-navapp="waze"]');await popup;await pg.waitForTimeout(500);
  const p2=ctx.waitForEvent("page",{timeout:3000}).catch(()=>null);await pg.click("#results .navbtn");const opened=await p2;await pg.waitForTimeout(300);
  const st=await pg.evaluate(()=>({sheet:!document.getElementById("navSheet").hidden,toast:document.getElementById("toast").textContent}));
  L.check("second tap opens the saved app directly (by design)",!!opened&&!st.sheet,st);
  const ctl=await pg.evaluate(()=>[...document.querySelectorAll("button,a")].filter(e=>e.offsetParent&&/אפליקציית ניווט|החלפת אפליקציה|ניווט עם/.test(e.textContent)).length);
  L.check("a visible control exists to change the navigation app (not only long-press)",ctl>0,{controls:ctl,toast:st.toast});
  await b.close();L.done()})();

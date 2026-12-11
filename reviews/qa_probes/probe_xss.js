// XSS / HTML injection through every user input and every place data field (incl. names rendered via dn()).
// Detection: payload contains <i data-qa-inj> markers; any such element in the DOM = injection. Script-exec flag window.__qa also checked.
const L=require("./lib");
const PAY=`<i data-qa-inj="1">X</i>"'><i data-qa-inj="2"></i><img src=x onerror="window.__qa=1">`;
const inj=pg=>pg.evaluate(()=>({n:document.querySelectorAll("[data-qa-inj]").length,where:[...document.querySelectorAll("[data-qa-inj]")].slice(0,3).map(e=>(e.parentElement.closest("[id]")||{}).id),exec:!!window.__qa}));
async function firstRun(b,name){const ctx=await L.ctxFor(b,{family:false});const pg=await L.open(ctx,{wait:2500});
  await pg.waitForSelector("#consentOk",{state:"visible",timeout:8000});await pg.check("#consentTerms");await pg.click("#consentOk");await pg.waitForSelector("#famName",{state:"visible"});
  await pg.fill("#famName",name);const inp=pg.locator('#famLoc input[type=text], #famLoc input[type=search]').first();await inp.fill("קרית ים");await pg.waitForTimeout(600);
  await pg.locator('#famLoc .lp-res button').first().click();await pg.click('#famDog button[data-v="0"]');await pg.click("#famSave");await pg.waitForTimeout(1500);return {ctx,pg}}
(async()=>{const b=await L.launch();
  // 1. family name through the real form
  {const {ctx,pg}=await firstRun(b,PAY);const tabs=["find","day","groups","hist","about"];for(const t of tabs){await pg.click(`#tab-${t}`).catch(()=>{});await pg.waitForTimeout(300)}
   const r=await inj(pg);L.check("family name payload not injected (all tabs)",r.n===0&&!r.exec,r);
   // [fixer v1.61.1] QA-016 caps the family name at 40 characters, so the payload is stored as text up to that length
   L.check("family name payload persisted as text",await pg.evaluate(p=>prof().name===p.slice(0,40),PAY));await ctx.close()}
  // 2. family name "__proto__" must survive a reload
  {const {ctx,pg}=await firstRun(b,"__proto__");await pg.reload();await pg.waitForTimeout(3500);
   const st=await pg.evaluate(()=>({form:!document.getElementById("famForm").hidden,tabs:!document.getElementById("tabs").hidden,ls:localStorage.getItem("fo_profiles")}));
   await pg.screenshot({path:L.SHOTS+"/xss-proto-name-after-reload.png"});
   L.check("family named '__proto__' is kept after reload",st.tabs&&!st.form,st);await ctx.close()}
  // 3. very long family name (5,000 chars) – no horizontal overflow
  {const {ctx,pg}=await firstRun(b,"משפחת"+"א".repeat(5000));await pg.waitForTimeout(500);const tabOk=await pg.click("#tab-find",{timeout:3000}).then(()=>true,()=>false);L.check("tab bar still clickable with a 5,000-char family name",tabOk);
   const ov=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,len:prof().name.length}));await pg.screenshot({path:L.SHOTS+"/xss-long-name.png"});
   L.check("5,000-char family name does not overflow horizontally",ov.sw<=ov.cw+1,ov);L.check("family name length is capped",ov.len<=60,ov);await ctx.close()}
  // 4. free search, group name, family nickname, suggestion form, feedback text, support text
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
   await pg.fill("#freeQ",PAY);await pg.waitForTimeout(700);let r=await inj(pg);L.check("free search payload not injected",r.n===0,r);
   await pg.fill("#freeQ","");await pg.waitForTimeout(300);
   await pg.click("#tab-groups");await pg.waitForTimeout(400);await pg.fill("#grpName",PAY);await pg.click("#grpCreate");await pg.waitForTimeout(800);
   r=await inj(pg);L.check("group name payload not injected",r.n===0,r);
   // group poll question / plan via share sheet text
   await pg.evaluate(()=>{const ids=Object.keys(groups||{});return ids.length});
   await pg.click("#tab-hist");await pg.waitForTimeout(400);
   await pg.evaluate(p=>{try{LS.set("fo_fam_nick",p)}catch(e){}},PAY);
   r=await inj(pg);L.check("nickname payload not injected",r.n===0,r);
   await pg.evaluate(()=>openSug&&openSug());await pg.waitForTimeout(300);await pg.fill("#sgName",PAY);await pg.fill("#sgCity",PAY);await pg.fill("#sgWhy",PAY);await pg.dispatchEvent("#sgName","input");await pg.click("#sgSend");await pg.waitForTimeout(500);
   r=await inj(pg);L.check("suggestion form payload not injected",r.n===0,r);
   await pg.evaluate(()=>{document.querySelectorAll(".sheet").forEach(s=>s.hidden=true);openFeedback("general")});await pg.fill("#fbText",PAY);await pg.waitForTimeout(200);
   const href=await pg.getAttribute("#fbSend","href");r=await inj(pg);L.check("feedback text payload not injected",r.n===0,r);
   L.check("feedback link scheme is safe",/^(https:|mailto:|#)/.test(href||"#"),href);
   await ctx.close()}
  // 5. every place data field (simulates a hostile row in places.json / the remote override feed fo_ov)
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
   const FIELDS=["n","c","sub","hr","note","fd","accN","dogN","inpaX","op","k","io","web","src"];
   for(const f of FIELDS){
     const r=await pg.evaluate(([f,PAY])=>{document.querySelectorAll("[data-qa-inj]").forEach(e=>e.remove());
       const list=filtered();const tgt=P.find(p=>p.id===list[0].id);const old=tgt[f];tgt[f]=PAY;if(f==="op")tgt.cd="2026-01-01";DEC=null;
       try{render();surprisePick=tgt.id;renderResults();surpShow(decorated().find(p=>p.id===tgt.id));closeSheet("#surpSheet");
         const m=document.querySelector(`#results [data-more="${tgt.id}"]`);if(m)m.click();try{likeOpen(tgt.id);closeSheet("#likeSheet")}catch(e){}
         try{dayAdd(tgt.id,true);showTab("day");showTab("find")}catch(e){}}catch(e){return {err:String(e)}}
       const n=document.querySelectorAll("[data-qa-inj]").length,where=[...document.querySelectorAll("[data-qa-inj]")].slice(0,2).map(e=>(e.closest("[id]")||{}).id);
       tgt[f]=old;delete tgt.cd;DEC=null;try{dayDel(tgt.id)}catch(e){}render();return {n,where,exec:!!window.__qa}},[f,PAY]);
     L.check(`place field '${f}' payload not injected`,!r.err&&r.n===0&&!r.exec,r);
   }
   // remote override channel (fo_ov) – same check end to end through ovApply()
   const r2=await pg.evaluate(PAY=>{const id=filtered()[0].id;ovApply({ov:{[id]:{dogN:PAY,k:'x);--a:"'+PAY}}});render();const m=document.querySelector(`#results [data-more="${id}"]`);if(m)m.click();
     const n=document.querySelectorAll("[data-qa-inj]").length;ovApply(null);render();return n},PAY);
   L.check("remote override (fo_ov) dogN/k payload not injected",r2===0,r2);
   await ctx.close()}
  // 6. invite / hash inputs
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx,{url:L.URL+"#g="+encodeURIComponent(PAY)});const r=await inj(pg);L.check("hostile #g= invite hash not injected",r.n===0,r);
   const pg2=await L.open(ctx,{url:L.URL+"#fam="+encodeURIComponent(PAY)});const r3=await inj(pg2);L.check("hostile #fam= hash not injected",r3.n===0,r3);
   L.check("no uncaught errors on hostile hashes",pg._errs.length+pg2._errs.length===0,[...pg._errs,...pg2._errs]);await ctx.close()}
  await b.close();L.done()})();

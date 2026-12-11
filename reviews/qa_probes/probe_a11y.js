// WCAG 2.2 AA spot checks: contrast (light/dark), target size, names, keyboard & focus traps in sheets (incl. #surpSheet), RTL.
const L=require("./lib"),A=require("./a11y_lib");
const ev=(pg,src,arg)=>pg.evaluate(`(${src})(${arg===undefined?"":arg})`);
(async()=>{const b=await L.launch();
  // ---------- contrast, light & dark ----------
  for(const scheme of ["light","dark"]){const ctx=await L.ctxFor(b,{ctx:{colorScheme:scheme}});const pg=await L.open(ctx);
    let bad=await ev(pg,A.CONTRAST);
    await pg.evaluate(()=>{const m=document.querySelector("#results [data-more]");m&&m.click();document.getElementById("tune").open=true;const mf=document.getElementById("moreFilters");if(mf)mf.open=true});await pg.waitForTimeout(300);
    bad=bad.concat(await ev(pg,A.CONTRAST));
    for(const t of ["day","groups","hist","about"]){await pg.click("#tab-"+t);await pg.waitForTimeout(400);bad=bad.concat(await ev(pg,A.CONTRAST))}
    await pg.click("#tab-find");await pg.waitForTimeout(300);await pg.click("#surprise2");await pg.waitForTimeout(500);bad=bad.concat(await ev(pg,A.CONTRAST,'document.getElementById("surpSheet")'));
    await pg.screenshot({path:`${L.SHOTS}/a11y-surprise-${scheme}.png`});await pg.keyboard.press("Escape");
    await pg.click("#whenCal");await pg.waitForTimeout(300);bad=bad.concat(await ev(pg,A.CONTRAST,'document.getElementById("calSheet")'));await pg.screenshot({path:`${L.SHOTS}/a11y-calendar-${scheme}.png`});await pg.keyboard.press("Escape");
    const seen=new Set();bad=bad.filter(o=>{const k=o.el+o.t;if(seen.has(k))return false;seen.add(k);return true});
    L.check(`contrast ${scheme}: all text meets 4.5:1 (3:1 large)`,bad.length===0,bad.slice(0,14));
    await ctx.close()}
  // ---------- target size ----------
  for(const w of [320,390]){const ctx=await L.ctxFor(b,{ctx:{viewport:{width:w,height:800}}});const pg=await L.open(ctx);
    await pg.evaluate(()=>{const m=document.querySelector("#results [data-more]");m&&m.click();document.getElementById("tune").open=true});await pg.waitForTimeout(300);
    const t=await ev(pg,A.TARGETS);const u24=t.filter(x=>x.w<24||x.h<24),u44=t.filter(x=>x.w<44||x.h<44);
    L.check(`targets @${w}: none below 24x24 CSS px (WCAG 2.5.8 AA)`,u24.length===0,{n:u24.length,of:t.length,ex:u24.slice(0,10)});
    L.check(`targets @${w}: none below 44x44 CSS px (project target)`,u44.length===0,{n:u44.length,of:t.length,ex:u44.slice(0,12)});
    await ctx.close()}
  // ---------- names, ids, lang/dir ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);await pg.evaluate(()=>{const m=document.querySelector("#results [data-more]");m&&m.click()});
    const r=await ev(pg,A.NAMES);L.check("every visible control has an accessible name",r.unnamed.length===0,r.unnamed.slice(0,5));L.check("no duplicate ids",r.dupIds.length===0,r.dupIds.slice(0,10));L.check("all <img> have alt",r.imgNoAlt.length===0,r.imgNoAlt.slice(0,5));
    const h=await pg.evaluate(()=>({lang:document.documentElement.lang,dir:document.documentElement.dir,tabpanels:["find","day","groups","hist","about"].map(t=>{const v=document.getElementById("view-"+t);return t+":"+(v&&v.getAttribute("role"))}),sel:[...document.querySelectorAll("[role=tab]")].map(t=>t.getAttribute("aria-selected")),
      tabsInTablist:[...document.querySelectorAll("[role=tab]")].map(t=>t.getAttribute("tabindex"))}));
    L.check("html lang=he dir=rtl",h.lang==="he"&&h.dir==="rtl",h);L.check("each tab's aria-controls target is a tabpanel",h.tabpanels.every(x=>x.endsWith(":tabpanel")),h.tabpanels);
    // accessible name of a result card nav link contains its visible label (2.5.3)
    const nav=await pg.evaluate(()=>{const a=document.querySelector("#results .navbtn");return {vis:a.childNodes[0].textContent.trim(),name:a.textContent.trim()}});L.check("nav link name contains visible label",nav.name.startsWith(nav.vis),nav);
    // dn() display name vs accessible names
    const mism=await pg.evaluate(()=>[...document.querySelectorAll("#results article.place")].map(a=>({h:a.querySelector("h3").textContent,label:a.getAttribute("aria-label")})).filter(x=>!x.label.includes(x.h)).slice(0,5));
    L.check("card aria-label contains the visible heading (dn)",mism.length===0,mism);
    await ctx.close()}
  // ---------- keyboard: sheets ----------
  const SHEETS=[["#surpSheet",async pg=>{await pg.focus("#surprise2");await pg.keyboard.press("Enter")},"#surprise2"],
                ["#calSheet",async pg=>{await pg.focus("#whenCal");await pg.keyboard.press("Enter")},"#whenCal"],
                ["#dispSheet",async pg=>{const s=await pg.$("#dispOpen,[data-open=disp],#a11yBtn");if(s){await s.focus();await pg.keyboard.press("Enter")}else await pg.evaluate(()=>openSheet("#dispSheet"))},null],
                ["#helpSheet",async pg=>{await pg.evaluate(()=>document.getElementById("helpOpen").click())},null],
                ["#navSheet",async pg=>{const a=await pg.$("#results .navbtn");await a.focus();await pg.keyboard.press("Enter")},"#results .navbtn"],
                ["#icsSheet",async pg=>{await pg.evaluate(()=>{const m=document.querySelector("#results [data-more]");m.click()});const i=await pg.$("#results [data-ics]");await i.focus();await pg.keyboard.press("Enter")},"#results [data-ics]"]];
  for(const [id,openFn,ret] of SHEETS){const ctx=await L.ctxFor(b,{ctx:{isMobile:false,hasTouch:false}});const pg=await L.open(ctx);
    await openFn(pg);await pg.waitForTimeout(500);
    const open=await pg.evaluate(id=>!document.querySelector(id).hidden,id);if(!L.check(`${id} opens from keyboard`,open)){await ctx.close();continue}
    const inside=async()=>pg.evaluate(id=>document.querySelector(id).contains(document.activeElement),id);
    L.check(`${id} moves focus into the sheet on open`,await inside(),await pg.evaluate(()=>document.activeElement.outerHTML.slice(0,90)));
    let esc=0;for(let i=0;i<40;i++){await pg.keyboard.press("Tab");if(!await inside()){esc++;break}}
    const tabEsc=esc?await pg.evaluate(()=>document.activeElement.outerHTML.slice(0,100)):"";
    L.check(`${id} Tab x40 keeps focus inside`,esc===0,tabEsc);
    await pg.evaluate(id=>{const f=[...document.querySelector(id).querySelectorAll("button,a[href],input,select,textarea")].find(e=>!e.disabled&&e.offsetParent);f&&f.focus()},id);
    let esc2=0;for(let i=0;i<40;i++){await pg.keyboard.press("Shift+Tab");if(!await inside()){esc2++;break}}
    L.check(`${id} Shift+Tab x40 keeps focus inside`,esc2===0,esc2?await pg.evaluate(()=>document.activeElement.outerHTML.slice(0,100)):"");
    const bgInert=await pg.evaluate(id=>{const m=document.getElementById("main")||document.querySelector("main");return !!(m&&(m.inert||m.getAttribute("aria-hidden")==="true"))},id);
    L.check(`${id} background is inert / aria-hidden while open`,bgInert);
    await pg.keyboard.press("Escape");await pg.waitForTimeout(300);
    const after=await pg.evaluate(([id,ret])=>({closed:document.querySelector(id).hidden,back:ret?document.activeElement===document.querySelector(ret):true,on:document.activeElement.outerHTML.slice(0,80)}),[id,ret]);
    L.check(`${id} Escape closes and returns focus to the opener`,after.closed&&after.back,after);
    await ctx.close()}
  // ---------- surprise sheet: semantics and "לפרטים" ----------
  {const ctx=await L.ctxFor(b);const pg=await L.open(ctx);await pg.click("#surprise2");await pg.waitForTimeout(400);
    const s=await pg.evaluate(()=>({lab:document.getElementById("surpSheet").getAttribute("aria-labelledby"),h:(document.getElementById("surpH")||{}).textContent,role:document.getElementById("surpSheet").getAttribute("role")}));
    L.check("#surpSheet is a labelled dialog",s.role==="dialog"&&!!s.h,s);await ctx.close()}
  // ---------- tab bar arrow keys in RTL ----------
  {const ctx=await L.ctxFor(b,{ctx:{isMobile:false,hasTouch:false}});const pg=await L.open(ctx);await pg.focus("#tab-find");await pg.keyboard.press("ArrowLeft");
    const r=await pg.evaluate(()=>({id:document.activeElement.id,sel:document.querySelector("[role=tab][aria-selected=true]").id}));
    L.check("RTL tablist: ArrowLeft moves to the next tab (visually left)",r.id==="tab-day",r);await ctx.close()}
  // ---------- zoom / text size 200% reflow ----------
  {const ctx=await L.ctxFor(b,{ctx:{viewport:{width:320,height:640}}});const pg=await L.open(ctx);await pg.evaluate(()=>{document.documentElement.style.fontSize="200%"});await pg.waitForTimeout(400);
    const o=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));await pg.screenshot({path:L.SHOTS+"/a11y-320-text200.png"});
    const wide=await pg.evaluate(()=>{const cw=document.documentElement.clientWidth;return [...document.querySelectorAll("body *")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>cw+1)&&!e.closest("[hidden],.sr")}).slice(0,6).map(e=>(e.id?"#"+e.id:e.tagName+"."+(typeof e.className==="string"?e.className.split(" ")[0]:""))+" "+Math.round(e.getBoundingClientRect().left)+".."+Math.round(e.getBoundingClientRect().right))});
    L.check("320px with root text 200%: no horizontal scroll (1.4.10/1.4.4)",o.sw<=o.cw+1,{o,wide});
    // the app's own largest text setting
    await pg.evaluate(()=>{document.documentElement.style.fontSize="";const b=document.querySelector('#dispFs [data-v="2"]');b&&b.click()});await pg.waitForTimeout(400);
    const o2=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));await pg.screenshot({path:L.SHOTS+"/a11y-320-app-xl-text.png"});
    L.check("320px with app text size 'גדול מאוד': no horizontal scroll",o2.sw<=o2.cw+1,o2);await ctx.close()}
  await b.close();L.done()})();

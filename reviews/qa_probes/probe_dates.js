// Date/time edge cases: late evening, past slots, quick-day buttons, Friday/Shabbat closed days, time zones, overnight session.
const L=require("./lib");
const at=async(b,iso,o={})=>{const ctx=await L.ctxFor(b,o);const pg=await ctx.newPage();pg._errs=[];pg.on("pageerror",e=>pg._errs.push(e.message));
  await pg.clock.setFixedTime(new Date(iso));await pg.goto(L.URL);await pg.waitForTimeout(3500);return {ctx,pg}};
const st=pg=>pg.evaluate(()=>({date:F.date,slot:F.slot,today:todayISO(),chip:document.querySelector("#fchips [data-go=date]").textContent.trim(),hero:document.querySelector("#heroQ").textContent,
  picks:[...document.querySelectorAll("#picks .pick-card")].map(c=>c.querySelector("h3").textContent+" | "+c.querySelector(".pick-hr").textContent)}));
(async()=>{const b=await L.launch();
  // 1. Thursday 21:30 Israel: every slot of today is over
  {const {ctx,pg}=await at(b,"2026-12-10T21:30:00+02:00");const s=await st(pg);
   await pg.screenshot({path:L.SHOTS+"/date-2130-today.png"});
   L.check("21:30 – default outing is not a slot that already ended today",!(s.date===s.today&&s.slot==="afternoon"),s);
   L.check("21:30 – picks do not claim 'open today' for places that close before now",!s.picks.some(t=>/פתוח היום · .*(1[0-9]|20|21):[0-5]\d$/.test(t)&&!/2[2-3]:/.test(t)),s.picks);
   await ctx.close()}
  // 2. 16:00 – choose Saturday morning in the calendar, then tap the "היום" quick button
  {const {ctx,pg}=await at(b,"2026-12-10T16:00:00+02:00");
   await pg.click("#whenCal");await pg.waitForTimeout(300);await pg.click('[data-cal="2026-12-12"]');await pg.click('#calSlot [data-v="morning"]');await pg.click("#calOk");await pg.waitForTimeout(300);
   const s1=await st(pg);L.check("calendar pick Saturday morning applied",s1.date==="2026-12-12"&&s1.slot==="morning",s1);
   await pg.click('[data-when="2026-12-10"]');await pg.waitForTimeout(400);const s2=await st(pg);
   await pg.screenshot({path:L.SHOTS+"/date-1600-today-morning.png"});
   L.check("16:00 – quick 'היום' does not keep a past slot (morning)",!(s2.date==="2026-12-10"&&s2.slot==="morning"),s2);
   // calendar itself disables past slots
   await pg.click("#whenCal");await pg.waitForTimeout(300);const dis=await pg.evaluate(()=>[...document.querySelectorAll("#calSlot button")].map(b=>b.dataset.v+":"+b.disabled));
   L.check("calendar disables past slots for today at 16:00",dis.join()==="morning:true,noon:true,afternoon:false",dis);await ctx.close()}
  // 3. Past stored date resets to today
  {const {ctx,pg}=await at(b,"2026-12-10T09:00:00+02:00",{});await pg.evaluate(()=>{F.date="2026-12-01";LS.set("fo_filters",F)});await pg.reload();await pg.waitForTimeout(3000);
   const s=await st(pg);L.check("stored past date resets to today on load",s.date===s.today,s);await ctx.close()}
  // 4. Shabbat: places whose own hours text lists no Saturday must not be offered as open on Saturday
  {const {ctx,pg}=await at(b,"2026-12-10T09:00:00+02:00");
   const r=await pg.evaluate(()=>{F.date="2026-12-12";F.slot="morning";F.drive=300;F.where="drive";F.closed="hide";render();
     const ids=[1010163794997,1002499198182,1004314855394,1002851098505,1003772153645,9];const f=new Set(filtered().map(p=>p.id));
     return ids.map(id=>{const p=P.find(x=>x.id===id);return {id,n:p.n,hr:p.hr,cl:p.cl||[],offered:f.has(id),line:hoursLine(p)}})});
   for(const x of r)L.check(`Shabbat – ${x.n} (hours "${x.hr}") hidden or marked closed`,!x.offered||!/^פתוח/.test(x.line),x.line);
   await pg.fill("#freeQ","מערת צדקיהו");await pg.waitForTimeout(600);const c=await pg.$("#results article");if(c){await c.scrollIntoViewIfNeeded();await c.screenshot({path:L.SHOTS+"/date-shabbat-open-claim.png"})}
   await ctx.close()}
  // 5. Friday closed-day hiding + hours line vs warning when closed places are shown
  {const {ctx,pg}=await at(b,"2026-12-10T09:00:00+02:00");
   const r=await pg.evaluate(()=>{F.date="2026-12-11";F.slot="morning";F.drive=300;F.closed="hide";F.io="any";render();const hid=filtered().filter(p=>p.cl&&p.cl.includes(5)).length;
     const hint=document.querySelector("#ioHint").textContent;F.closed="show";render();const shown=filtered().filter(p=>p.cl&&p.cl.includes(5));
     F.freeQ="";const p=shown[0];const tmp=document.createElement("div");tmp.innerHTML=card(p,false);const hr=tmp.querySelector(".hrline").textContent,warn=(tmp.querySelector(".warnline")||{}).textContent||"";
     return {hid,hint,shownN:shown.length,name:p&&p.n,hr,warn}});
   L.check("Friday – places closed on Friday are hidden by default",r.hid===0,r);
   L.check("Friday – hidden-closed hint mentions Friday",/סגורים בשישי/.test(r.hint),r.hint);
   L.check("Friday with closed shown – hours line does not say 'open' while warning says usually closed",!(/^פתוח/.test(r.hr)&&/סגור/.test(r.warn)),{hr:r.hr,warn:r.warn});
   const arn=await pg.evaluate(()=>{const p=P.find(x=>x.n==="כפר הארנבונים");return {hr:p.hr,line:hoursLine(p)}});
   L.check("Friday – hours line shows Friday's hours (כפר הארנבונים: ו׳ 9:30–14:30)",/9:30–14:30/.test(arn.line),arn);
   await ctx.close()}
  // 6. Device time zone differs from Israel: Friday 01:00 in Israel = Thursday 18:00 in New York
  {const {ctx,pg}=await at(b,"2026-12-10T23:00:00Z",{ctx:{timezoneId:"America/New_York"}});const s=await st(pg);
   L.check("non-Israel device time zone – 'today' follows Israel date (2026-12-11)",s.today==="2026-12-11",s);await ctx.close()}
  // 7. App left open overnight: Thursday 23:50 -> Friday 08:00, then the tab becomes visible again
  {const {ctx,pg}=await at(b,"2026-12-10T23:50:00+02:00");await pg.clock.setFixedTime(new Date("2026-12-11T08:00:00+02:00"));
   await pg.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));await pg.waitForTimeout(400);
   await pg.evaluate(()=>render());const s=await st(pg);await pg.screenshot({path:L.SHOTS+"/date-overnight.png"});
   L.check("overnight – after the date changes, the outing date is not left in the past",s.date>=s.today,s);await ctx.close()}
  // 8. Corrupt stored date string
  {const {ctx,pg}=await at(b,"2026-12-10T09:00:00+02:00");await pg.evaluate(()=>{F.date="zzz";LS.set("fo_filters",F)});await pg.reload();await pg.waitForTimeout(3000);
   const s=await st(pg);await pg.screenshot({path:L.SHOTS+"/date-corrupt.png"});L.check("corrupt stored date ('zzz') is replaced by a valid date",/^\d{4}-\d\d-\d\d$/.test(s.date),s);await ctx.close()}
  await b.close();L.done()})();

// Layout at 320/390/768/1024/1440 in light and dark: no horizontal overflow, tab bar does not hide content, no overlapping header controls, sheets fit.
const L=require("./lib");
(async()=>{const b=await L.launch();
  for(const scheme of ["light","dark"])for(const w of [320,390,768,1024,1440]){
    const mobile=w<768;const ctx=await L.ctxFor(b,{ctx:{viewport:{width:w,height:mobile?740:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,colorScheme:scheme}});const pg=await L.open(ctx);
    const tag=`${w}-${scheme}`;await pg.screenshot({path:`${L.SHOTS}/resp-${tag}-top.png`});
    const r=await pg.evaluate(()=>{const cw=document.documentElement.clientWidth,sw=document.documentElement.scrollWidth;
      const inScroller=e=>{let x=e.parentElement;while(x&&x!==document.body){const o=getComputedStyle(x).overflowX;if(o==="auto"||o==="scroll"||o==="hidden")return true;x=x.parentElement}return false};
      const off=[...document.querySelectorAll("#main *")].filter(e=>{if(e.closest("[hidden],.sr,.skip")||inScroller(e))return false;const r=e.getBoundingClientRect();return r.width>0&&(r.right>cw+1||r.left<-1)}).slice(0,5).map(e=>(e.id?"#"+e.id:e.tagName.toLowerCase()+"."+(typeof e.className==="string"?e.className.split(" ")[0]:""))+"["+Math.round(e.getBoundingClientRect().left)+","+Math.round(e.getBoundingClientRect().right)+"]");
      // header controls overlap
      const hdr=[...document.querySelectorAll("header .brand, header button, header a")].filter(e=>e.offsetParent).map(e=>({e,r:e.getBoundingClientRect()}));const ov=[];
      for(let i=0;i<hdr.length;i++)for(let j=i+1;j<hdr.length;j++){const a=hdr[i].r,c=hdr[j].r;const x=Math.min(a.right,c.right)-Math.max(a.left,c.left),y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(x>2&&y>2&&!hdr[i].e.contains(hdr[j].e)&&!hdr[j].e.contains(hdr[i].e))ov.push((hdr[i].e.id||hdr[i].e.className)+"×"+(hdr[j].e.id||hdr[j].e.className))}
      return {cw,sw,off,ov}});
    L.check(`${tag}: no horizontal overflow`,r.sw<=r.cw+1&&r.off.length===0,r);
    L.check(`${tag}: header controls do not overlap`,r.ov.length===0,r.ov);
    // scroll to page end: last footer link must be above the fixed tab bar
    await pg.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await pg.waitForTimeout(400);
    const end=await pg.evaluate(()=>{const t=document.getElementById("tabs").getBoundingClientRect();const f=[...document.querySelectorAll("#foot a, #foot p")].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect());const last=f[f.length-1];return {tabTop:Math.round(t.top),tabH:Math.round(t.height),lastBottom:last?Math.round(last.bottom):null,fixed:getComputedStyle(document.getElementById("tabs")).position}});
    await pg.screenshot({path:`${L.SHOTS}/resp-${tag}-end.png`});
    L.check(`${tag}: footer not hidden under the tab bar`,end.fixed!=="fixed"||end.lastBottom==null||end.lastBottom<=end.tabTop+1||end.tabH===0,end);
    // open the first card details and the surprise sheet
    await pg.evaluate(()=>window.scrollTo(0,0));await pg.click("#surprise2");await pg.waitForTimeout(500);
    const sh=await pg.evaluate(()=>{const s=document.querySelector("#surpSheet .wrap").getBoundingClientRect();return {top:Math.round(s.top),bottom:Math.round(s.bottom),vh:innerHeight,left:Math.round(s.left),right:Math.round(s.right),vw:innerWidth}});
    await pg.screenshot({path:`${L.SHOTS}/resp-${tag}-surprise.png`});
    L.check(`${tag}: surprise sheet fits the viewport`,sh.top>=0&&sh.bottom<=sh.vh+1&&sh.left>=0&&sh.right<=sh.vw+1,sh);
    await pg.keyboard.press("Escape");
    // map view
    await pg.evaluate(()=>{const b=document.querySelector('#resView [data-v="map"]');b&&b.click()});await pg.waitForTimeout(800);
    const mo=await pg.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
    if(w===390||w===1440)await pg.screenshot({path:`${L.SHOTS}/resp-${tag}-map.png`});
    L.check(`${tag}: map view no horizontal overflow`,mo.sw<=mo.cw+1,mo);
    await ctx.close()}
  await b.close();L.done()})();

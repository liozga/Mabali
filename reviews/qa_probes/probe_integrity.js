// Data integrity: counts vs list vs picks vs surprise vs map; closed-day hiding everywhere; age fit; dn() names; unique legend colours.
const L=require("./lib");
(async()=>{const b=await L.launch();const ctx=await L.ctxFor(b);const pg=await L.open(ctx);
  const snap=()=>pg.evaluate(()=>{const cnt=+(document.getElementById("count").textContent.match(/^[\d,]+/)||["-1"])[0].replace(/,/g,"");
    const all=+(document.querySelector('#typeChips [data-t="all"] small').textContent.replace(/,/g,""));const typeSum=[...document.querySelectorAll('#typeChips [data-t]:not([data-t="all"]) small')].reduce((s,e)=>s+ +e.textContent.replace(/,/g,""),0);
    const cards=document.querySelectorAll("#results article.place").length;const more=document.getElementById("resMore");const rem=more?+(more.textContent.match(/\((\d+)/)||[0,0])[1]:0;
    const picks=[...document.querySelectorAll("#picks .pick-card")].map(c=>c.getAttribute("aria-label"));const listIds=new Set([...document.querySelectorAll("#results article.place")].map(a=>a.getAttribute("aria-label")));
    return {cnt,all,typeSum,cards,rem,picks}});
  // 1. default
  let s=await snap();
  L.check("count line == 'הכול' chip",s.cnt===s.all,s);
  L.check("type chip counts sum to 'הכול'",s.typeSum===s.all,s);
  L.check("rendered cards + 'remaining' == count",s.cards+s.rem===s.cnt,s);
  const pk=await pg.evaluate(()=>{const l=filtered();const ids=new Set(l.map(p=>p.n));return [...document.querySelectorAll("#picks .pick-card")].map(c=>c.getAttribute("aria-label")).filter(n=>!ids.has(n))});
  L.check("every pick is in the filtered list",pk.length===0,pk);
  // 2. age fit: youngest is 2 -> picks/top results not 'too young' (fitRank 2) when fitting places exist
  const af=await pg.evaluate(()=>{const l=filtered();const fits=l.filter(p=>fitRank(p)===0).length;const names=[...document.querySelectorAll("#picks .pick-card")].map(c=>c.getAttribute("aria-label"));
    const bad=names.map(n=>l.find(p=>p.n===n)).filter(p=>p&&fitRank(p)===2).map(p=>p.n+" "+JSON.stringify(p.ag));
    const top=[...document.querySelectorAll("#results article.place")].slice(0,10).map(a=>decorated().find(p=>p.id===+a.dataset.pid)).filter(p=>p&&fitRank(p)===2).map(p=>p.n+" "+JSON.stringify(p.ag));return {fits,bad,top}});
  L.check("picks never 'too young for the youngest' when fitting places exist",af.bad.length===0,af);
  L.check("top-10 results not 'too young for the youngest'",af.top.length===0,af);
  // 3. type chip selected: count, picks and surprise follow it
  await pg.click('#typeChips [data-t="museum"]');await pg.waitForTimeout(400);s=await snap();
  const tp=await pg.evaluate(()=>{const l=filtered().filter(p=>ptype(p)==="museum");return {n:l.length,picksOk:[...document.querySelectorAll("#picks .pick-card")].every(c=>l.some(p=>p.n===c.getAttribute("aria-label")))}});
  L.check("museum chip: count == museum places",s.cnt===tp.n,{cnt:s.cnt,museums:tp.n});L.check("museum chip: picks are museums",tp.picksOk);
  let wrong=0,noCard=0,noSheet=0;const seen=[];for(let i=0;i<12;i++){await pg.evaluate(()=>{closeSheet("#surpSheet");document.getElementById("surpCard").innerHTML="";document.getElementById("surprise2").click()});await pg.waitForTimeout(150);
    if(await pg.evaluate(()=>document.getElementById("surpSheet").hidden)){noSheet++;continue}
    const r=await pg.evaluate(()=>{const h=document.getElementById("surpH").textContent;const p=decorated().find(x=>dn(x)===h);return {h,t:p?ptype(p):"?",card:!!document.querySelector(`#results article[data-pid="${surprisePick}"]`)}});seen.push(r.h+":"+r.t);if(r.t!=="museum")wrong++;if(!r.card)noCard++}
  await pg.screenshot({path:L.SHOTS+"/integrity-surprise-with-museum-chip.png"});
  L.check("surprise opens on every tap while a type chip is selected (12 taps)",noSheet===0,{noSheet});
  L.check("surprise respects the selected type chip (12 draws)",wrong===0,{wrong,seen:seen.slice(0,6)});
  L.check("surprise 'לפרטים' has a card to scroll to (12 draws)",noCard===0,{noCard});
  await pg.keyboard.press("Escape");await pg.click('#typeChips [data-t="all"]');await pg.waitForTimeout(300);
  // 4. free search: surprise should come from the search results
  await pg.fill("#freeQ","מוזיאון");await pg.waitForTimeout(700);let sw=0;for(let i=0;i<8;i++){await pg.evaluate(()=>{closeSheet("#surpSheet");document.getElementById("surpCard").innerHTML="";document.getElementById("surprise2").click()});await pg.waitForTimeout(150);
    const ok=await pg.evaluate(()=>{const h=document.getElementById("surpH");return !!h&&(/מוזיאון/.test(h.textContent)||!!document.querySelector(`#results article[data-pid="${surprisePick}"]`))});if(!ok)sw++}
  L.check("surprise during a free search stays within the search results (8 draws)",sw===0,{outside:sw});
  await pg.keyboard.press("Escape");await pg.fill("#freeQ","");await pg.waitForTimeout(500);
  // 5. Friday: no closed-on-Friday place in list, picks, surprise or map
  const fr=await pg.evaluate(()=>{setOutingDate("2026-12-11","morning");F.drive=300;render();const l=filtered();const bad=l.filter(p=>p.cl&&p.cl.includes(5)).length;
    const pickBad=[...document.querySelectorAll("#picks .pick-card")].map(c=>l.find(p=>p.n===c.getAttribute("aria-label"))).filter(p=>p&&p.cl&&p.cl.includes(5)).length;
    let sb=0;for(let i=0;i<30;i++){document.getElementById("surprise").click();const p=decorated().find(x=>x.id===surprisePick);if(p&&p.cl&&p.cl.includes(5))sb++}closeSheet("#surpSheet");return {bad,pickBad,sb}});
  L.check("Friday: no Friday-closed place in list / picks / surprise",fr.bad+fr.pickBad+fr.sb===0,fr);
  // 6. map view: legend counts == list count; legend colours unique (light + dark)
  await pg.evaluate(()=>{F.drive=45;setOutingDate(todayISO());document.querySelector('#resView [data-v="map"]').click()});await pg.waitForTimeout(900);
  const mp=await pg.evaluate(()=>{const n=[...document.querySelectorAll("#rmLeg [data-rk]")].reduce((s,b)=>s+ +(b.textContent.match(/\(([\d,]+)\)/)||[0,"0"])[1].replace(/,/g,""),0);
    const cnt=+(document.getElementById("count").textContent.match(/^[\d,]+/)||["-1"])[0].replace(/,/g,"");
    const cols=[...document.querySelectorAll("#rmLeg i, #resMap .mp-leg i")].map(i=>[i.parentElement.textContent.trim().slice(0,16),getComputedStyle(i).backgroundColor]);return {n,cnt,rmList:rmList.length,cols}});
  L.check("map legend total == count line == map list",mp.n===mp.cnt&&mp.rmList===mp.cnt,{legend:mp.n,count:mp.cnt,rmList:mp.rmList});
  const dupCols=c=>{const m={};c.forEach(([l,v])=>(m[v]=m[v]||[]).push(l));return Object.values(m).filter(x=>x.length>1)};
  L.check("map legend colours are unique (light)",dupCols(mp.cols).length===0,dupCols(mp.cols));
  await pg.screenshot({path:L.SHOTS+"/integrity-map-legend-light.png",fullPage:false});
  await pg.emulateMedia({colorScheme:"dark"});await pg.waitForTimeout(300);
  const colsD=await pg.evaluate(()=>[...document.querySelectorAll("#rmLeg i, #resMap .mp-leg i")].map(i=>[i.parentElement.textContent.trim().slice(0,16),getComputedStyle(i).backgroundColor]));
  L.check("map legend colours are unique (dark)",dupCols(colsD).length===0,dupCols(colsD));
  const tc=await pg.evaluate(()=>{const c=[...document.querySelectorAll("#typeChips i")].map(i=>[i.parentElement.textContent.trim().slice(0,14),getComputedStyle(i).backgroundColor]);return c});
  L.check("type-chip colours are unique (dark)",dupCols(tc).length===0,dupCols(tc));
  await pg.emulateMedia({colorScheme:"light"});
  // card colour vs chip/map colour for the same place type
  // [fixer v1.61.1] measures the colour a rendered card actually uses (--kc) against the chip/map token, instead of comparing --k-<kind> with --t-<type> tokens
  const cc=await pg.evaluate(()=>{const o=[];const res=(v,el)=>{const i=document.createElement("i");i.style.background=v;(el||document.body).appendChild(i);const c=getComputedStyle(i).backgroundColor;i.remove();return c};for(const t of ["museum","playground","pick","dogpark"]){const p=decorated().find(x=>ptype(x)===t);if(!p)continue;const box=document.createElement("div");box.innerHTML=card(p,false);document.body.appendChild(box);const a=box.querySelector("article");const k=res(getComputedStyle(a).getPropertyValue("--kc").trim(),a),tt=res("var(--t-"+t+")");box.remove();if(k!==tt)o.push(`${t}: card ${k} vs chip/map ${tt}`)}return o});
  L.check("a place type has one colour across card, chip and map",cc.length===0,cc);
  // 7. dn(): never empty, does not merge two different places into the same name+city in one list
  const dd=await pg.evaluate(()=>{const l=decorated();const empty=l.filter(p=>!dn(p).trim()).length;const m={};l.forEach(p=>{if(p.dup)return;const k=dn(p)+"|"+(p.c||"");(m[k]=m[k]||new Set()).add(p.n)});
    const merged=Object.entries(m).filter(([k,v])=>v.size>1).slice(0,6).map(([k,v])=>k+" <= "+[...v].join(" / "));const short=l.filter(p=>!p.dup&&dn(p).length<=3&&p.n.length>dn(p).length).slice(0,5).map(p=>p.n+" -> "+dn(p));
    return {empty,mergedN:Object.values(m).filter(v=>v.size>1).length,merged,short}});
  L.check("dn(): no empty display names",dd.empty===0,dd.empty);
  L.check("dn(): different source names never collapse to the same name+city",dd.mergedN===0,dd);
  L.check("dn(): no over-shortened names (<=3 chars)",dd.short.length===0,dd.short);
  L.check("no uncaught errors",pg._errs.length===0,pg._errs);
  await b.close();L.done()})();

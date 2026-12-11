// Corrupted / hostile localStorage values for fo_* keys must not crash the app.
// For each key and bad value: load with a completed family, then check: no uncaught error, tabs visible, results rendered.
const L=require("./lib");
const BAD=["null","123","\"str\"","[]","{}","{\"x\":","true"];
const KEYS=process.env.QUICK?[]:["fo_profiles","fo_active","fo_filters","fo_usage","fo_consent","fo_a11y","fo_res_view","fo_resume","fo_groups","fo_ov","fo_onb_hint","fo_near_cats","fo_navapp","fo_tour_done","fo_fam_nick","fo_beta_off","fo_inst_x"];
(async()=>{const b=await L.launch();
  const FAM=JSON.parse(require("fs").readFileSync(L.STATE,"utf8")).origins[0].localStorage.find(x=>x.name==="fo_profiles").value;
  const fam=JSON.parse(FAM);const key=Object.keys(fam)[0];const mut=f=>{const c=JSON.parse(FAM);f(c[key]);return JSON.stringify(c)};
  // structurally valid JSON with wrong inner types
  const STRUCT=[["fo_profiles",mut(p=>p.visits=null),"visits=null"],["fo_profiles",mut(p=>p.favs="x"),"favs=\"x\""],["fo_profiles",mut(p=>p.kids="5"),"kids=\"5\""],["fo_profiles",mut(p=>p.homeLoc={la:"a",lo:null}),"homeLoc={la:\"a\"}"],["fo_profiles",mut(p=>p.op=5),"op=5"],
    ["fo_filters",'{"types":"abc"}'],["fo_filters",'{"date":"zzz"}'],["fo_filters",'{"drive":"abc","budget":null}'],["fo_filters",'{"slot":"midnight"}'],["fo_filters",'{"origin":{"la":"x"}}'],["fo_filters",'{"sort":"__proto__"}'],
    ["fo_consent",'{"terms":"yes"}'],["fo_usage",'{"first":"2026-01-01","days":"x"}']];
  const CASES=[...KEYS.flatMap(k=>BAD.map(v=>[k,v])),...STRUCT];
  for(const [k,v,desc] of CASES){
    const ctx=await L.ctxFor(b);
    const pg=await L.open(ctx,{wait:+(process.env.WAIT||6000),init:{fn:([k,v])=>{if(!sessionStorage.getItem("qa_set")){localStorage.setItem(k,v);sessionStorage.setItem("qa_set","1")}},arg:[k,v]}});
    const st=await pg.evaluate(()=>({tabs:!document.getElementById("tabs").hidden,form:!document.getElementById("famForm").hidden,consent:!document.getElementById("consent").hidden,res:document.querySelectorAll("#results article").length,splash:!!document.getElementById("splash")&&!document.getElementById("splash").classList.contains("out")}));
    // a corrupted key may legitimately reset to first-run (form/consent), but the page must not crash or stay blank
    const lbl=desc?`${k} (family with ${desc})`:`${k}=${v}`;const usable=st.tabs&&st.res>0||st.form||st.consent;
    L.check(`${lbl} no uncaught error`,pg._errs.length===0,pg._errs.slice(0,2).join(" | "));
    L.check(`${lbl} app usable`,usable,st);
    if((!usable||pg._errs.length)&&!require("fs").existsSync(`${L.SHOTS}/storage-${k}-${CASES.findIndex(c=>c[0]===k&&c[1]===v)}.png`))await pg.screenshot({path:`${L.SHOTS}/storage-${k}-${CASES.findIndex(c=>c[0]===k&&c[1]===v)}.png`});
    await ctx.close();
  }
  await b.close();L.done()})();

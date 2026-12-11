// Shared helpers for Mabali QA probes. Usage: const L=require("./lib"); 
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const path=require("path");
const URL=process.env.MABALI_URL||"http://127.0.0.1:8765/index.html";
const SHOTS=path.join(__dirname,"..","qa_shots");
const STATE=path.join(__dirname,"state_family.json");
let fails=0;
function check(name,ok,detail){console.log(`${ok?"PASS":"FAIL"} ${name}${detail!==undefined?" :: "+(typeof detail==="string"?detail:JSON.stringify(detail)):""}`);if(!ok)fails++;return ok}
async function launch(){return chromium.launch()}
async function ctxFor(b,o={}){const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:"he-IL",timezoneId:"Asia/Jerusalem"},o.family===false?{}:{storageState:STATE},o.ctx||{}));
  const external=[];await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{external.push(r.request().url());r.abort()});ctx._external=external;return ctx}
async function open(ctx,o={}){const pg=await ctx.newPage();pg._errs=[];pg._console=[];pg.on("pageerror",e=>pg._errs.push(e.message));pg.on("console",m=>{if(m.type()==="error")pg._console.push(m.text())});
  if(o.init)await pg.addInitScript(o.init.fn||o.init,o.init.arg);
  await pg.goto(o.url||URL,{waitUntil:"load"});await pg.waitForTimeout(o.wait||3500);return pg}
function done(){console.log(fails?`\n${fails} FAIL`:"\nALL PASS");process.exit(fails?1:0)}
module.exports={chromium,URL,SHOTS,STATE,check,launch,ctxFor,open,done,get fails(){return fails}};

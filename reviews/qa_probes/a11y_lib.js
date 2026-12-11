// in-page helpers (stringified into page.evaluate)
module.exports.CONTRAST=`(root)=>{
  const parse=c=>{const m=c&&c.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p[3]===undefined?1:p[3]}};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
  const bgOf=e=>{let stack=[];let x=e;while(x){const s=getComputedStyle(x);const c=parse(s.backgroundColor);if(s.backgroundImage&&s.backgroundImage!=='none'&&!x.matches('body,html')&&!/gradient/.test(s.backgroundImage))return null;if(c&&c.a>0){stack.push(c);if(c.a>=1)break}x=x.parentElement}
    let out={r:255,g:255,b:255};if(!x){const bc=parse(getComputedStyle(document.documentElement).backgroundColor);const bb=parse(getComputedStyle(document.body).backgroundColor);out=bb&&bb.a?bb:bc&&bc.a?bc:out}
    for(let i=stack.length-1;i>=0;i--){const c=stack[i];out={r:c.r*c.a+out.r*(1-c.a),g:c.g*c.a+out.g*(1-c.a),b:c.b*c.a+out.b*(1-c.a)}}return out};
  const out=[];(root||document.body).querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden')return;
    if(e.closest('[hidden],[aria-hidden=true],.sr,#splash'))return;
    const tn=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');if(!tn)return;
    const fg=parse(cs.color);const bg=bgOf(e);if(!fg||!bg)return;let op=1,x=e;while(x){op*=+getComputedStyle(x).opacity;x=x.parentElement}
    const f={r:fg.r*fg.a*op+bg.r*(1-fg.a*op),g:fg.g*fg.a*op+bg.g*(1-fg.a*op),b:fg.b*fg.a*op+bg.b*(1-fg.a*op)};
    const L1=lum(f),L2=lum(bg);const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);const fs=parseFloat(cs.fontSize),fw=+cs.fontWeight;const large=fs>=24||(fs>=18.66&&fw>=700);
    if(cr<(large?3:4.5)&&!e.disabled&&!e.closest('[disabled]'))out.push({t:tn.slice(0,30),el:(e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')),cr:+cr.toFixed(2),need:large?3:4.5,fs});});
  const seen=new Set();return out.filter(o=>{const k=o.el+o.t;if(seen.has(k))return false;seen.add(k);return true})}`;
module.exports.TARGETS=`(root)=>{const out=[];(root||document).querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[tabindex="0"]').forEach(e=>{
  if(e.closest('[hidden],#splash'))return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;
  if(e.tagName==='A'&&getComputedStyle(e).display==='inline'&&e.closest('p,li,dd'))return; /* inline links in text are exempt */
  out.push({el:(e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ')[0]:''))+(e.dataset.v?'[v='+e.dataset.v+']':'')+(e.dataset.t?'[t='+e.dataset.t+']':''),t:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,24),w:Math.round(r.width),h:Math.round(r.height)})});return out}`;
module.exports.NAMES=`()=>{const bad=[];document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab]').forEach(e=>{if(e.closest('[hidden]'))return;const r=e.getBoundingClientRect();if(!r.width)return;
  let n=(e.getAttribute('aria-label')||'').trim();if(!n&&e.getAttribute('aria-labelledby'))n=e.getAttribute('aria-labelledby').split(' ').map(i=>(document.getElementById(i)||{}).textContent||'').join(' ').trim();
  if(!n)n=(e.innerText||e.textContent||'').trim();if(!n&&e.labels&&e.labels.length)n=[...e.labels].map(l=>l.textContent).join(' ').trim();if(!n)n=(e.getAttribute('title')||e.getAttribute('placeholder')||'').trim();
  if(!n&&e.querySelector('img[alt]'))n=e.querySelector('img[alt]').alt;if(!n)bad.push(e.outerHTML.slice(0,140))});
  const ids={};document.querySelectorAll('[id]').forEach(e=>ids[e.id]=(ids[e.id]||0)+1);const dup=Object.entries(ids).filter(([k,v])=>v>1).map(([k])=>k);
  const imgs=[...document.querySelectorAll('img:not([alt])')].map(i=>i.src.slice(-40));return {unnamed:bad,dupIds:dup,imgNoAlt:imgs}}`;

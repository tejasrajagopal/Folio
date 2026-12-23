// Folio type editor. The drawing data is in src/*.json; engine.js turns it into fonts.
{
const T=TypeEngine,$=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),KEY='folio-type-1',IDS=['serif','sans','mono'];
const WN=[[300,'Light'],[400,'Regular'],[500,'Medium'],[600,'SemiBold'],[700,'Bold'],[800,'ExtraBold']];
const SL=[['w','Weight',300,800,1,400],['ring','Logo',0,100,1,0,'Moves letters towards your logo: its thick sides, thin tops and tapered ends'],['width','Width',70,130,1,100],['slant','Slant',0,15,.5,0],['xheight','Lowercase height',86,114,1,100],['soft','Soft corners',0,45,1,0],['flare','Flare',-12,34,1,0],['space','Letter spacing',-40,80,1,0],['word','Word spacing',-120,160,1,0]];
const SAMPLE={name:'Tejas Rajagopal',line:'Every startup starts as a story. I help founders tell it through brand, product and marketing, so the idea feels real from day one.',caps:'HAMBURGEFONTSIV\nBRAND & PRODUCT',nums:'0123456789\n₹45,280 €1,970.50 (36%)'};
const F={},font={},fresh=()=>({w:400,ring:0,name:'',set:{},edits:{}});
let st={fam:'serif',view:'words',text:SAMPLE.name,size:0,glyph:'a',scope:'all',f:{serif:fresh(),sans:fresh(),mono:fresh()}};
let past=[],next=[],sel=new Set(),zoom=null,ver=0,drag=null,pend=0;
const cur=()=>st.f[st.fam],src=()=>F[st.fam],K=()=>T.weights(cur().w,cur().ring);
const G=n=>cur().edits[n]||src().glyphs[n];
const VAR=(w,r)=>`"wght" ${w}, "RING" ${r}`;

/* ---- saving ---- */
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} };
function adopt(o){ if(!o||!o.f) return false; const n={...st,...o,f:{}}; for(const id of IDS){ const a={...fresh(),...(o.f[id]||{})}; a.w=Math.min(800,Math.max(300,+a.w||400)); a.ring=Math.min(100,Math.max(0,+a.ring||0)); a.name=String(a.name||'').slice(0,40);
    const s={}; for(const k in T.DEFAULTS) if(k in (a.set||{})&&isFinite(+a.set[k])) s[k]=+a.set[k]; a.set=s; const e={}; for(const g in a.edits||{}) if(F[id].glyphs[g]&&goodGlyph(a.edits[g])) e[g]=a.edits[g]; a.edits=e; n.f[id]=a; }
  if(!IDS.includes(n.fam)) n.fam='serif'; if(!F[n.fam].glyphs[n.glyph]) n.glyph='a'; n.text=String(n.text??'').slice(0,4000); n.view=n.view==='letters'?'letters':'words'; n.scope=n.scope==='one'?'one':'all'; n.size=+n.size||0; st=n; return true; }
const num6=a=>Array.isArray(a)&&a.length===6&&a.every(isFinite);
const goodGlyph=g=>!!g&&num6(g.a)&&(Array.isArray(g.k)?g.k.every(k=>k&&typeof k.g==='string'&&num6(k.x)&&num6(k.y)):Array.isArray(g.c)&&g.c.every(c=>Array.isArray(c.on)&&c.on.some(v=>v)&&Array.isArray(c.m)&&c.m.length===6&&c.m.every(P=>P.length===c.on.length&&P.every(p=>isFinite(p[0])&&isFinite(p[1])))));
const mark=()=>{ past.push(JSON.stringify(st.f)); if(past.length>80) past.shift(); next=[]; buttons(); };
function step(a,b){ if(!a.length) return; b.push(JSON.stringify(st.f)); st.f=JSON.parse(a.pop()); sel.clear(); all(); }
const buttons=()=>{ $('undo').disabled=!past.length; $('redo').disabled=!next.length; };
let mt; const say=t=>{ $('msg').textContent=t; $('msg').hidden=false; clearTimeout(mt); mt=setTimeout(()=>$('msg').hidden=true,3200); };

/* ---- the live font ---- */
function make(){ const id=st.fam,c=cur(),buf=T.build(F[id],F[id].bytes,{settings:c.set,edits:c.edits}),name='Live '+(++ver),ff=new FontFace(name,buf.buffer,{weight:'300 800'}),my=ver;
  ff.load().then(()=>{ if(my!==ver) return; document.fonts.add(ff); const old=font.face; font.face=ff; font.name=name; paint(); setTimeout(()=>old&&document.fonts.delete(old),120); }).catch(()=>say('That change made a font the browser can’t draw. Undo it and try a smaller one.')); }
const later=()=>{ clearTimeout(pend); pend=setTimeout(make,45); };
function paint(){ const c=cur(); for(const el of[$('text'),$('set')]){ el.style.fontFamily=`"${font.name}"`; el.style.fontVariationSettings=VAR(c.w,c.ring); }
  $('text').style.fontSize=(st.size||Math.max(44,Math.min(150,$('words').clientWidth/7.4)))+'px';
  document.querySelectorAll('#fall span').forEach((s,i)=>{ s.style.fontFamily=`"${font.name}"`; s.style.fontVariationSettings=VAR(WN[i][0],c.ring); s.textContent=st.text.split('\n')[0]||SAMPLE.name; s.parentNode.setAttribute('aria-pressed',c.w===WN[i][0]); }); }

/* ---- sliders ---- */
$('sliders').innerHTML=SL.map(([k,n,a,b,s,,note])=>`<div class="row" data-k="${k}"><label for="r-${k}">${n}</label><input type="number" id="n-${k}" min="${a}" max="${b}" step="${s}" aria-label="${n} value"><input type="range" id="r-${k}" min="${a}" max="${b}" step="${s}">${note?`<p>${note}</p>`:''}</div>`).join('');
const val=k=>k==='w'||k==='ring'?cur()[k]:(cur().set[k]??T.DEFAULTS[k]);
function sliders(){ for(const [k,,,,,d] of SL){ const v=val(k),r=$('r-'+k),n=$('n-'+k); r.value=v; if(document.activeElement!==n) n.value=v; r.closest('.row').classList.toggle('moved',v!==d); r.closest('.row').hidden=k==='flare'&&st.fam!=='serif'; } $('diaRow').hidden=st.fam==='serif'; $('diamond').checked=!!val('diamond'); }
let sliding=null;
function put(k,v){ const s=SL.find(x=>x[0]===k); if(s) v=Math.min(s[3],Math.max(s[2],v)); if(!isFinite(v)) return; if(sliding!==k){ mark(); sliding=k; }
  if(k==='w'||k==='ring'){ cur()[k]=v; if(k==='w'&&st.scope==='one'&&![300,400,800].includes(v)) st.scope='all'; paint(); if(st.view==='letters'){ board(); gridLater(); gpanel(); } } else{ if(v===T.DEFAULTS[k]) delete cur().set[k]; else cur().set[k]=v; later(); }
  sliders(); save(); }
$('sliders').addEventListener('input',e=>{ const k=e.target.closest('.row').dataset.k; if(e.target.value!=='') put(k,+e.target.value); });
$('sliders').addEventListener('change',()=>{ sliding=null; sliders(); });
$('sliders').addEventListener('dblclick',e=>{ if(e.target.tagName!=='LABEL') return; const k=e.target.closest('.row').dataset.k; put(k,SL.find(s=>s[0]===k)[5]); sliding=null; });
$('diamond').onchange=e=>{ put('diamond',e.target.checked?1:0); sliding=null; };
$('reset').onclick=()=>{ mark(); Object.assign(cur(),{w:400,ring:0,set:{}}); all(); };

/* ---- words ---- */
$('text').addEventListener('input',()=>{ st.text=$('text').innerText.replace(/\n$/,''); paint(); save(); });
$('text').addEventListener('paste',e=>{ e.preventDefault(); document.execCommand('insertText',false,e.clipboardData.getData('text/plain')); });
$('samples').addEventListener('click',e=>{ const s=e.target.dataset.s; if(!s) return; if(s==='logo') st.text=st.text+(st.text&&!/\s$/.test(st.text)?' ':'')+':logo:'; else{ st.text=SAMPLE[s]; st.size=0; } $('text').textContent=st.text; paint(); size(); save(); });
const size=()=>{ $('size').value=parseFloat($('text').style.fontSize)||100; };
$('size').oninput=e=>{ st.size=+e.target.value; paint(); save(); };
$('fall').innerHTML=WN.map(([w,n])=>`<button data-w="${w}"><small>${n}</small><span></span></button>`).join('');
$('fall').onclick=e=>{ const b=e.target.closest('button'); if(b){ put('w',+b.dataset.w); sliding=null; } };
addEventListener('resize',()=>{ if(!font.name) return; paint(); if(st.view==='letters') board(); });

/* ---- letters: the list ---- */
const ch=n=>{ const u=src().glyphs[n].u[0]; return u===undefined||u===0xE000?'':String.fromCodePoint(u); };
const label=n=>n==='logo'?'Logo':n==='space'?'Space':ch(n).trim()||n;
const kind=n=>{ const g=src().glyphs[n],u=g.u[0]; if(u===undefined) return 'symbols'; const c=String.fromCodePoint(u); return /\p{Nd}|\p{No}/u.test(c)?'figures':/\p{L}/u.test(c)?(u>0x7f?'accents':'letters'):'symbols'; };
let gt; const gridLater=()=>{ clearTimeout(gt); gt=setTimeout(grid,140); };
function grid(){ const f=$('find').value.trim(),gr=$('group').value,k=K(),E=cur().edits,A=src().glyphs,M=new Proxy({},{get:(_,n)=>G(n)});
  const list=src().order.filter(n=>n!=='.notdef'&&(A[n].k||A[n].c.length||n==='space')&&(gr==='all'||(gr==='edited'?E[n]:kind(n)===gr))&&(!f||[...f].includes(ch(n))||n.toLowerCase().includes(f.toLowerCase())));
  const rank={letters:0,figures:1,symbols:2,accents:3}; list.sort((a,b)=>(a==='logo'?-1:b==='logo'?1:0)||rank[kind(a)]-rank[kind(b)]||(kind(a)==='letters'?(A[a].u[0]-A[b].u[0]):0));
  $('grid').innerHTML=list.map(n=>{ const a=T.mix(G(n).a,k)||400,w=Math.max(a,700); return `<button data-g="${esc(n)}" aria-label="${esc(label(n))}" aria-pressed="${n===st.glyph}" class="${E[n]?'ed':''}"><svg viewBox="${(a-w)/2-60} -960 ${w+120} 1300"><path transform="scale(1,-1)" d="${T.svgPath(T.outline(M,n,k))}"/></svg></button>`; }).join('')||'<p style="grid-column:1/-1;padding:12px;color:var(--mute)">Nothing here yet.</p>'; }
$('grid').onclick=e=>{ const b=e.target.closest('button'); if(b) open(b.dataset.g); };
function open(n){ st.glyph=n; sel.clear(); zoom=null; document.querySelectorAll('#grid button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===n)); board(); gpanel(); save(); }
$('find').oninput=()=>{ grid(); const f=$('find').value.trim(); if([...f].length===1){ const n=src().order.find(x=>ch(x)===f); if(n) open(n); } }; $('group').onchange=grid;

/* ---- letters: the drawing board ---- */
const cv=$('cv');
function fit(){ const a=T.mix(G(st.glyph).a,K())||500,W=cv.clientWidth||600,H=cv.clientHeight||500,h=1290,w=Math.max(h*W/H,a+260),hh=w*H/W; return {x:a/2-w/2,y:-370-hh/2,w,h:hh}; }
let held=null; const view=()=>zoom||held||fit();      // held: the view stays put while something is being dragged
function board(){ const n=st.glyph,g=G(n),k=K(),v=view(),px=v.w/(cv.clientWidth||600),a=T.mix(g.a,k),M=new Proxy({},{get:(_,q)=>G(q)}),low=T.svgPath(T.outline(M,n,k)),S=src();
  cv.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`); let h='';
  for(const [y,t] of[[0,'Baseline'],[S.xh,'Lowercase'],[S.cap,'Capitals'],[-205,'']]) h+=`<path d="M${v.x} ${-y}H${v.x+v.w}" stroke="var(--line)" stroke-width="${px}"/>${t?`<text x="${v.x+10*px}" y="${-y-5*px}" font-size="${13*px}" fill="var(--mute)">${t}</text>`:''}`;
  h+=[[0,'l'],[a,'r']].map(([x,s])=>`<path d="M${x} ${v.y}V${v.y+v.h}" stroke="var(--act)" stroke-width="${px}" stroke-dasharray="${4*px} ${4*px}"/><path data-side="${s}" d="M${x} ${v.y}V${v.y+v.h}" stroke="transparent" stroke-width="${16*px}" style="cursor:ew-resize"/>`).join('');
  h+=`<path d="${low}" transform="scale(1,-1)" fill="${g.k?'var(--ink)':'color-mix(in srgb,var(--ink) 16%,transparent)'}" stroke="var(--ink)" stroke-width="${1.4*px}" pointer-events="none"/>`;
  if(!g.k) g.c.forEach((c,ci)=>{ const P=c.on.map((o,i)=>[T.mix(c.m.map(q=>q[i][0]),k),T.mix(c.m.map(q=>q[i][1]),k),o]),L=P.length;
    P.forEach((p,i)=>{ if(!p[2]) for(const q of[P[(i+L-1)%L],P[(i+1)%L]]) h+=`<path d="M${p[0]} ${-p[1]}L${q[0]} ${-q[1]}" stroke="var(--act)" stroke-width="${.8*px}" opacity=".5"/>`; });
    P.forEach((p,i)=>{ const id=ci+','+i,on=sel.has(id),r=(p[2]?4:3.6)*px,f=on?'var(--act)':'var(--bg)'; h+=p[2]?`<rect x="${p[0]-r}" y="${-p[1]-r}" width="${2*r}" height="${2*r}" fill="${f}" stroke="var(--act)" stroke-width="${1.5*px}"/>`:`<circle cx="${p[0]}" cy="${-p[1]}" r="${r}" fill="${f}" stroke="var(--act)" stroke-width="${1.5*px}"/>`; h+=`<circle data-p="${id}" cx="${p[0]}" cy="${-p[1]}" r="${11*px}" fill="transparent" style="cursor:move"/>`; }); });
  if(drag&&drag.box) h+=`<rect x="${Math.min(drag.x0,drag.x1)}" y="${Math.min(drag.y0,drag.y1)}" width="${Math.abs(drag.x1-drag.x0)}" height="${Math.abs(drag.y1-drag.y0)}" fill="var(--act)" opacity=".12"/>`;
  cv.innerHTML=h; $('gname').textContent=label(n); const has=!g.k&&sel.size>0; $('addpt').disabled=$('delpt').disabled=$('curve').disabled=!has;
  $('hint').textContent=g.k?'This letter is built from '+g.k.map(q=>label(q.g)).join(' + ')+'. Edit those, or separate it below to change only this one.':n==='logo'?'Your logo stays the same at every weight. Type :logo: to use it.':'Drag points to reshape. Arrow keys nudge, Shift moves 10. Drag the dashed lines to change the space on each side.'; }
const at=e=>{ const m=cv.getScreenCTM().inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m); return [p.x,p.y]; };
const own=()=>{ const n=st.glyph; if(!cur().edits[n]){ const g=T.clone(src().glyphs[n]); delete g.u; cur().edits[n]=g; } return cur().edits[n]; };
const targets=()=>{ if(st.scope==='all') return [0,1,2,3,4,5]; const m=cur().w<=350?0:cur().w>=600?2:1; return [m,m+3]; };
function movePts(dx,dy){ const g=own(); for(const id of sel){ const [c,i]=id.split(',').map(Number); for(const m of targets()){ const p=g.c[c].m[m][i]; p[0]+=dx; p[1]+=dy; } } }
function moveSide(s,dx){ const g=own(); for(const m of targets()){ if(s==='r') g.a[m]=Math.max(0,g.a[m]+dx); else{ g.a[m]=Math.max(0,g.a[m]-dx); if(g.k) g.k.forEach(k=>k.x[m]-=dx); else g.c.forEach(c=>c.m[m].forEach(p=>p[0]-=dx)); } } }
cv.addEventListener('pointerdown',e=>{ if(e.button) return; cv.focus({preventScroll:true}); const p=at(e),d=e.target.dataset; cv.setPointerCapture(e.pointerId); held=fit();
  if(d.p){ if(e.shiftKey){ sel.has(d.p)?sel.delete(d.p):sel.add(d.p); } else if(!sel.has(d.p)) sel=new Set([d.p]); drag={kind:'p',x:p[0],y:p[1],rx:0,ry:0}; }
  else if(d.side) drag={kind:'s',side:d.side,x:p[0],r:0}; else{ if(!e.shiftKey) sel.clear(); drag={box:1,x0:p[0],y0:p[1],x1:p[0],y1:p[1]}; }
  board(); gpanel(); });
cv.addEventListener('pointermove',e=>{ if(!drag) return; const p=at(e);
  if(drag.box){ drag.x1=p[0]; drag.y1=p[1]; board(); return; } if(!drag.went){ if(Math.hypot(p[0]-drag.x,p[1]-(drag.y??p[1]))<2) return; mark(); drag.went=1; }
  if(drag.kind==='p'){ const tx=Math.round(p[0]-drag.x),ty=Math.round(drag.y-p[1]); movePts(tx-drag.rx,ty-drag.ry); drag.rx=tx; drag.ry=ty; } else{ const t=Math.round(p[0]-drag.x); moveSide(drag.side,t-drag.r); drag.r=t; }
  board(); gpanel(); });
cv.addEventListener('pointerup',()=>{ const d=drag; drag=held=null; if(!d) return; if(d.box){ const k=K(),g=G(st.glyph),[x0,x1]=[d.x0,d.x1].sort((a,b)=>a-b),[y0,y1]=[-d.y0,-d.y1].sort((a,b)=>a-b); if(!g.k&&x1-x0>3) g.c.forEach((c,ci)=>c.on.forEach((o,i)=>{ const x=T.mix(c.m.map(q=>q[i][0]),k),y=T.mix(c.m.map(q=>q[i][1]),k); if(x>=x0&&x<=x1&&y>=y0&&y<=y1) sel.add(ci+','+i); })); } else if(d.went) done(); board(); gpanel(); });
cv.addEventListener('pointercancel',()=>{ drag=held=null; board(); });
const done=()=>{ later(); gridLater(); save(); };
let nt; cv.addEventListener('keydown',e=>{ const a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key],s=e.shiftKey?10:1; if(a&&sel.size&&!G(st.glyph).k){ e.preventDefault(); if(!nt) mark(); clearTimeout(nt); nt=setTimeout(()=>nt=0,600); movePts(a[0]*s,a[1]*s); board(); gpanel(); done(); } else if((e.key==='Delete'||e.key==='Backspace')&&sel.size){ e.preventDefault(); $('delpt').click(); } else if(e.key==='Escape'){ sel.clear(); board(); gpanel(); } else if((e.metaKey||e.ctrlKey)&&e.key==='a'){ e.preventDefault(); const g=G(st.glyph); if(!g.k) g.c.forEach((c,ci)=>c.on.forEach((o,i)=>sel.add(ci+','+i))); board(); gpanel(); } });
const zoomBy=(f,p)=>{ const v=view(),x=p?p[0]:v.x+v.w/2,y=p?p[1]:v.y+v.h/2,w=Math.min(6000,Math.max(60,v.w*f)),q=w/v.w; zoom={x:x-(x-v.x)*q,y:y-(y-v.y)*q,w,h:v.h*q}; board(); };
cv.addEventListener('wheel',e=>{ if(e.ctrlKey||e.metaKey){ e.preventDefault(); zoomBy(Math.exp(e.deltaY*.004),at(e)); } else if(zoom){ e.preventDefault(); const u=zoom.w/cv.clientWidth; zoom.x+=e.deltaX*u; zoom.y+=e.deltaY*u; board(); } },{passive:false});
$('zin').onclick=()=>zoomBy(.7); $('zout').onclick=()=>zoomBy(1.4); $('zfit').onclick=()=>{ zoom=null; board(); };
const picks=()=>[...sel].map(s=>s.split(',').map(Number)).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
$('delpt').onclick=()=>{ const g0=G(st.glyph); if(g0.k||!sel.size) return; mark(); const g=own(); for(const [c,i] of picks()){ const q=g.c[c]; if(!q) continue; q.on.splice(i,1); q.m.forEach(P=>P.splice(i,1)); if(q.on.length<3||!q.on.some(v=>v)) g.c.splice(c,1); } sel.clear(); board(); gpanel(); done(); };
$('curve').onclick=()=>{ if(G(st.glyph).k) return; mark(); const g=own(); for(const [c,i] of picks()){ const q=g.c[c]; q.on[i]=q.on[i]?0:1; if(!q.on.some(v=>v)) q.on[i]=1; } board(); gpanel(); done(); };
$('addpt').onclick=()=>{ if(G(st.glyph).k) return; mark(); const g=own(),add=[]; for(const [c,i] of picks()){ const q=g.c[c],n=q.on.length,j=(i+1)%n; q.on.splice(i+1,0,1); q.m.forEach(P=>P.splice(i+1,0,[Math.round((P[i][0]+P[j][0])/2),Math.round((P[i][1]+P[j][1])/2)])); add.push([c,i+1]); } sel=new Set(add.map(a=>a.join())); if(add.length>1) sel.clear(); board(); gpanel(); done(); };

/* ---- letters: side panel ---- */
function gpanel(){ if(st.view!=='letters') return; const p=$('gpanel'); if(p.contains(document.activeElement)&&document.activeElement.type==='number'&&!drag) return; const n=st.glyph,g=G(n),k=K(),a=Math.round(T.mix(g.a,k)); let l=1e9,r=-1e9; T.outline(new Proxy({},{get:(_,q)=>G(q)}),n,k).forEach(c=>c.forEach(q=>{ l=Math.min(l,q[0]); r=Math.max(r,q[0]); })); const E=r<l;
  const one=!g.k&&sel.size===1?[...sel][0].split(',').map(Number):null,q=one&&g.c[one[0]]; const f=(id,t,v)=>`<div class="row"><label for="${id}">${t}</label><input type="number" id="${id}" value="${Math.round(v)}"></div>`;
  p.innerHTML=(one&&q?f('px','Point, across',T.mix(q.m.map(m=>m[one[1]][0]),k))+f('py','Point, up',T.mix(q.m.map(m=>m[one[1]][1]),k)):'')+(E?'':f('sl','Space on the left',l)+f('sr','Space on the right',a-r))+f('sa','Total width',a)
   +`<div class="seg" role="group" aria-label="Edit applies to"><button data-c="all" aria-pressed="${st.scope==='all'}" style="flex:1">All weights</button><button data-c="one" aria-pressed="${st.scope==='one'}" style="flex:1">Only ${cur().w<=350?'Light':cur().w>=600?'ExtraBold':'Regular'}</button></div>`
   +`<div class="two"><button class="line" data-c="svg">Replace with SVG</button><button class="line" data-c="undo1" ${cur().edits[n]?'':'disabled'}>Reset letter</button></div>`+(g.k?'<button class="line" data-c="unlink">Separate into one drawing</button>':'')+'<hr style="border:0;border-top:1px solid var(--line);width:100%;margin:4px 0">'; }
$('gpanel').addEventListener('change',e=>{ const id=e.target.id,v=+e.target.value; if(e.target.type!=='number'||!isFinite(v)) return; const k=K(),g=G(st.glyph); e.target.blur(); const old={}; let l=1e9,r=-1e9; T.outline(new Proxy({},{get:(_,q)=>G(q)}),st.glyph,k).forEach(c=>c.forEach(q=>{ l=Math.min(l,q[0]); r=Math.max(r,q[0]); })); const a=T.mix(g.a,k); mark();
  if(id==='px'||id==='py'){ const [c,i]=[...sel][0].split(',').map(Number),ax=id==='px'?0:1,d=Math.round(v-T.mix(g.c[c].m.map(m=>m[i][ax]),k)); movePts(ax?0:d,ax?d:0); } else if(id==='sl') moveSide('l',Math.round(l-v)); else if(id==='sr') moveSide('r',Math.round(v-(a-r))); else if(id==='sa') moveSide('r',Math.round(v-a));
  board(); gpanel(); done(); });
$('gpanel').addEventListener('click',e=>{ const c=e.target.dataset.c,n=st.glyph; if(!c) return; if(c==='all') st.scope='all'; else if(c==='one'){ st.scope='one'; const w=cur().w; cur().w=w<=350?300:w>=600?800:400; paint(); sliders(); gridLater(); }
  else if(c==='undo1'){ mark(); delete cur().edits[n]; sel.clear(); done(); } else if(c==='unlink'){ mark(); const g=T.unlink(src(),n,cur().edits); delete g.u; cur().edits[n]=g; sel.clear(); done(); } else if(c==='svg'){ $('stitle').textContent='Replace '+label(n)+' with SVG'; $('serr').hidden=true; $('ds').showModal(); return; }
  board(); gpanel(); save(); });
const fail=(id,t)=>{ $(id).textContent=t; $(id).hidden=false; };
$('sopen').onclick=()=>$('sfile').click(); $('sfile').onchange=async e=>{ const f=e.target.files[0]; if(f) $('svg').value=await f.text(); e.target.value=''; };
$('sgo').onclick=()=>{ try{ const doc=new DOMParser().parseFromString($('svg').value,'text/html'),ds=[...doc.querySelectorAll('svg path')].map(p=>p.getAttribute('d')||''); if(!ds.length) throw Error($('svg').value.trim()?'There are no paths in that SVG. Convert its shapes to outlines first.':'Paste some SVG code first.');
    const S=src(),n=st.glyph,low=ch(n)&&ch(n)!==ch(n).toUpperCase(),mono=st.fam==='mono',cell=n==='logo'?1240:620,r=T.fromSVG(ds,{x:mono?0:60,y:0,h:low?S.xh:S.cap,w:mono?cell-90:0}); const g={a:Array(6).fill(mono?cell:Math.round(r.width+120)),c:r.c}; if(mono){ const s=Math.round((cell-r.width)/2); g.c.forEach(c=>c.m.forEach(P=>P.forEach(p=>p[0]+=s))); } if(n==='logo') g.fixed=1;
    mark(); cur().edits[n]=g; sel.clear(); zoom=null; $('ds').close(); board(); gpanel(); done(); }catch(e){ fail('serr',e.message); } };

/* ---- files ---- */
let dl=null; if(window.claude&&claude.use) claude.use('downloads').then(d=>dl=d).catch(()=>{});
async function give(name,bytes,type){ const blob=new Blob([bytes],{type}); if(dl){ await dl.save({filename:name,data:blob}); return; } if(window.claude&&claude.use){ dl=await claude.use('downloads'); if(dl){ await dl.save({filename:name,data:blob}); return; } throw Error('Downloads aren’t available here. Open this page signed in, then try again.'); } const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }
const styleName=()=>{ const c=cur(),n=T.STYLE[c.w]||'weight '+c.w; return n+(c.ring?', logo '+c.ring+'%':''); };
$('export').onclick=()=>{ $('xname').value=cur().name||src().family; $('fixlab').textContent='Only what I see now ('+styleName()+')'; $('xerr').hidden=true; $('dx').showModal(); };
$('xgo').onclick=async()=>{ const c=cur(),name=$('xname').value.trim()||src().family,fix=$('kfix').checked,wf=$('fwoff').checked; if(!/[a-z0-9]/i.test(name)) return fail('xerr','Use at least one letter or number in the font name.'); if(!/^[\x20-\x7e]+$/.test(name)) return fail('xerr','Use plain English letters and numbers in the font name.');
  if(st.fam==='serif'&&/faculty/i.test(name)) return fail('xerr','Pick a name without “Faculty”, so it doesn’t clash with the original font.');
  c.name=name===src().family?'':name; save(); try{ let b=T.build(src(),src().bytes,{settings:c.set,edits:c.edits,family:name,at:fix?{w:c.w,ring:c.ring}:undefined}); if(wf) b=await T.woff(b); const f=name.replace(/[^A-Za-z0-9]+/g,'')+(fix?'-'+(T.STYLE[c.w]||'W'+c.w):'-Variable')+(wf?'.woff':'.ttf'); await give(f,b,wf?'font/woff':'font/ttf'); $('dx').close(); say('Exported '+f); }catch(e){ fail('xerr',(e&&e.message)||'The download didn’t go through. Try again.'); } };
$('project').onclick=()=>{ $('perr').hidden=true; $('dp').showModal(); };
$('psave').onclick=async()=>{ try{ await give('folio-type-project.json',JSON.stringify({app:'folio-type',v:1,...st}),'application/json'); say('Project file saved'); }catch(e){ fail('perr',(e&&e.message)||'The download didn’t go through. Try again.'); } };
$('popen').onclick=()=>$('pfile').click();
$('pfile').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; try{ const o=JSON.parse(await f.text()); if(o.app!=='folio-type') throw 0; mark(); adopt(o); sel.clear(); all(); $('dp').close(); say('Project opened'); }catch(x){ fail('perr','That isn’t a project file from this editor.'); } };
$('pclear').onclick=()=>{ mark(); st.f={serif:fresh(),sans:fresh(),mono:fresh()}; sel.clear(); all(); $('dp').close(); say('Back to the original fonts. Undo brings your changes back.'); };
$('css').onclick=async()=>{ const c=cur(),n=c.name||src().family,f=n.replace(/[^A-Za-z0-9]+/g,''); try{ await navigator.clipboard.writeText(`@font-face{\n  font-family:"${n}";\n  src:url(fonts/${f}-Variable.woff) format("woff");\n  font-weight:300 800;\n  font-display:swap;\n}\n.title{\n  font-family:"${n}";\n  font-weight:${c.w};${c.ring?`\n  font-variation-settings:"RING" ${c.ring};`:''}\n}`); say('CSS copied. Export the variable WOFF to go with it.'); }catch(e){ say('The browser blocked copying. Try again.'); } };

/* ---- everything ---- */
const seg=(id,v)=>document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
function all(){ seg('fam',st.fam); seg('view',st.view); $('words').hidden=st.view!=='words'; $('letters').hidden=st.view!=='letters'; $('gpanel').hidden=$('gpanel').style.display=''; $('gpanel').hidden=st.view!=='letters'; $('gpanel').style.display=st.view==='letters'?'grid':'none'; if($('text').innerText!==st.text) $('text').textContent=st.text; if(!src().glyphs[st.glyph]) st.glyph='a'; sliders(); buttons(); make(); if(st.view==='letters'){ grid(); board(); gpanel(); } save(); }
$('fam').onclick=e=>{ if(e.target.dataset.v){ st.fam=e.target.dataset.v; sel.clear(); zoom=null; all(); } };
$('view').onclick=e=>{ if(e.target.dataset.v){ st.view=e.target.dataset.v; all(); size(); } };
$('undo').onclick=()=>step(past,next); $('redo').onclick=()=>step(next,past);
addEventListener('keydown',e=>{ if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('#text,textarea,input[type=search],input:not([type])')&&!document.querySelector('dialog[open]')){ e.preventDefault(); e.shiftKey?step(next,past):step(past,next); } });
async function start(hot){ try{ let n=0; await Promise.all(IDS.map(async id=>{ const r=await fetch('src/'+id+'.json'); if(!r.ok) throw 0; const d=await r.json(); d.bytes=Uint8Array.from(atob(d.base),c=>c.charCodeAt(0)); delete d.base; F[id]=d; $('load').textContent='Loading the three fonts, '+(++n)+' of 3'; })); }catch(e){ $('load').textContent='The font files didn’t load. Reload the page; if you opened it straight from disk, serve the folder instead.'; return; }
  for(const [id,name] of[['sans','Folio UI'],['mono','Folio UI Mono']]) new FontFace(name,T.build(F[id],F[id].bytes).buffer,{weight:'300 800'}).load().then(f=>document.fonts.add(f)).catch(()=>{});
  $('swirl').setAttribute('d',T.svgPath(T.outline(F.sans.glyphs,'logo',T.weights(400,0)).slice(2))); const g=F.sans.glyphs.logo,k=56.161/(F.sans.cap+24); $('swirl').setAttribute('transform',`translate(${-60*k} ${56.161-12*k}) scale(${k} ${-k})`);
  let o=hot&&hot.f?hot:null; if(!o) try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} try{ if(o) adopt(o); }catch(e){}
  $('load').hidden=true; document.querySelector('main').hidden=false; all(); size(); document.documentElement.dataset.ready=1; }
const hot=window.claude&&claude.hot; if(hot&&hot.snapshot) hot.snapshot(()=>st); if(hot&&hot.ready) hot.ready(start); else start(hot&&hot.data);
}

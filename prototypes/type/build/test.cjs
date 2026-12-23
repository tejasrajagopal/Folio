// Drives the editor in a real browser and saves what it exports: node build/test.cjs <url> <output folder>
const {chromium}=require('playwright'),fs=require('fs');const [,,url,out]=process.argv;fs.mkdirSync(out,{recursive:true});
let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true}),p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>['error','warning'].includes(m.type())&&err.push(m.text()));
 const st=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('folio-type-1'))),wait=()=>p.waitForTimeout(260);
 const save=async(kind,fmt,name)=>{await p.click('#export');if(name)await p.fill('#xname',name);await p.check('#k'+kind);await p.check('#f'+fmt);const [d]=await Promise.all([p.waitForEvent('download'),p.click('#xgo')]);const f=out+'/'+d.suggestedFilename();await d.saveAs(f);return f};
 await p.goto(url);await p.waitForSelector('html[data-ready]');await wait();
 // sliders
 for(const [k,v] of [['w',650],['ring',40],['width',90],['slant',8],['soft',18],['flare',12],['space',10]]){await p.fill('#n-'+k,''+v);await p.dispatchEvent('#n-'+k,'change')}await wait();
 let s=await st();ok('sliders are kept',s.f.serif.w===650&&s.f.serif.ring===40&&s.f.serif.set.slant===8&&s.f.serif.set.soft===18);await p.screenshot({path:out+'/styled.png'});
 ok('exports a variable TTF',(await save('var','ttf','Folio Glyphic Test')).endsWith('FolioGlyphicTest-Variable.ttf'));await save('fix','woff');
 await p.click('#reset');await wait();s=await st();ok('reset style',s.f.serif.w===400&&!s.f.serif.set.slant);await p.click('#undo');await wait();s=await st();ok('undo brings it back',s.f.serif.w===650);await p.click('#redo');await wait();
 // letters
 await p.click('#view [data-v=letters]');await p.fill('#find','a');await wait();s=await st();ok('typing a letter opens it',s.glyph==='a');await p.fill('#find','');await wait();
 const pt=async i=>{const q=await p.locator('#cv [data-p]').nth(i).boundingBox();return [q.x+q.width/2,q.y+q.height/2]};
 const get=()=>st().then(s=>s.f[s.fam].edits.a);let [x,y]=await pt(5);const n0=await p.locator('#cv [data-p]').count();
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+30,y-20,{steps:6});await p.mouse.up();await wait();let e=await get();
 const src=JSON.parse(fs.readFileSync(__dirname+'/../src/serif.json')).glyphs;const same=e.c.map((c,ci)=>c.m.map((P,m)=>P.map((q,i)=>q[0]-src.a.c[ci].m[m][i][0])).map(d=>d.reduce((a,b)=>a+Math.abs(b),0)))[0];
 ok('dragging a point changes every weight',same.every(v=>v>20&&v===same[0]));
 await p.click('[data-c=one]');await wait();await p.keyboard.press('Escape');[x,y]=await pt(5);await p.mouse.click(x,y);await p.keyboard.press('Shift+ArrowUp');await wait();const e2=await get();ok('“only this weight” leaves the others alone',JSON.stringify(e2.c[0].m[0])===JSON.stringify(e.c[0].m[0])&&JSON.stringify(e2.c[0].m[1])!==JSON.stringify(e.c[0].m[1]));
 await p.click('[data-c=all]');await p.click('#addpt');ok('add point',await p.locator('#cv [data-p]').count()===n0+1);await p.click('#delpt');ok('delete point',await p.locator('#cv [data-p]').count()===n0);
 const w0=+(await p.inputValue('#sa'));const side=await p.locator('#cv [data-side=l]').boundingBox();await p.mouse.move(side.x+side.width/2,side.y+60);await p.mouse.down();await p.mouse.move(side.x+side.width/2-20,side.y+60,{steps:8});await p.mouse.up();await wait();const w1=+(await p.inputValue('#sa'));ok('dragging the left margin adds space once ('+w0+' → '+w1+')',w1-w0>20&&w1-w0<60);
 await p.screenshot({path:out+'/letter.png'});
 await p.click('[data-g=aacute]').catch(()=>{});await wait();ok('accented letters follow their base',(await p.textContent('#hint')).includes('built from'));await p.click('[data-c=unlink]');await wait();ok('and can be separated',await p.locator('#cv [data-p]').count()>20);
 // svg
 await p.click('[data-g=B]');await p.click('[data-c=svg]');await p.fill('#svg','hello');await p.click('#sgo');ok('bad SVG explains itself',await p.isVisible('#serr'));await p.fill('#svg','<svg><path d="M0 0h40v40h-40zM10 10h20v20h-20z"/><path d="M50 20c0-11 9-20 20-20s20 9 20 20-9 20-20 20-20-9-20-20z"/></svg>');await p.click('#sgo');await wait();s=await st();ok('SVG replaces a letter',s.f.serif.edits.B.c.length===3);await p.screenshot({path:out+'/svg.png'});
 await save('var','ttf','Folio Glyphic Edited');
 // the other fonts
 for(const f of['sans','mono']){await p.click(`#fam [data-v=${f}]`);await wait();await p.click('#view [data-v=words]');await p.check('#diamond');await p.click('[data-s=name]');await p.click('[data-s=logo]');await wait();
  const lw=await p.evaluate(()=>{const f=getComputedStyle(document.getElementById('text')).fontFamily,w=(t,l)=>{const s=document.createElement('span');s.style.cssText='position:absolute;white-space:nowrap;font:100px '+f+';letter-spacing:'+l;s.textContent=t;document.body.append(s);const r=s.getBoundingClientRect().width;s.remove();return r};return [w(':logo:','-3px'),w('\ue000','-3px')]});ok(f+': :logo: becomes the logo, even with letter spacing',Math.abs(lw[0]-lw[1])<1);
  ok(f+': sample text clears the weight list',await p.evaluate(()=>document.getElementById('text').scrollHeight<=document.getElementById('text').clientHeight+2));await save('var','ttf');await save('fix','woff');await p.screenshot({path:out+`/${f}.png`});}
 // project
 await p.click('#project');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#psave')]);const pf=out+'/project.json';await d.saveAs(pf);const before=JSON.stringify((await st()).f);await p.click('#pclear');await wait();s=await st();ok('start over',!Object.keys(s.f.serif.edits).length);await p.click('#project');await p.setInputFiles('#pfile',pf);await wait();ok('a project file opens again',JSON.stringify((await st()).f)===before);
 await p.reload();await p.waitForSelector('html[data-ready]');ok('changes survive a reload',JSON.stringify((await st()).f)===before);
 for(const [n,w,h,t] of [['phone',390,844,'light'],['phone-dark',390,844,'dark'],['pane',720,900,'dark']]){await p.setViewportSize({width:w,height:h});await p.evaluate(t=>document.documentElement.dataset.theme=t,t);for(const v of['words','letters']){await p.click(`#view [data-v=${v}]`);await wait();ok(`${n} ${v}: no sideways scroll`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:out+`/${n}-${v}.png`,fullPage:w<500})}}
 ok('no errors in the console'+(err.length?': '+err.join(' | '):''),!err.length);await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});

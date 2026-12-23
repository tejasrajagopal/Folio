// Folio type engine: masters + your settings → a real TrueType font. No dependencies; runs in the browser and in Node.
// Six masters per glyph: Light, Regular, Black, then the same three pulled towards the logo. Weight runs 300–800, Logo 0–100.
(function(root){
'use strict';
const STEM={serif:[57,95,171],sans:[52,87,160],mono:[52,84,138]};      // upright thickness of each weight, used to keep stems even when the width changes
const DEFAULTS={width:100,slant:0,xheight:100,soft:0,flare:0,space:0,word:0,diamond:0};
const N=6, clone=o=>JSON.parse(JSON.stringify(o));
const isLower=g=>g.u.length>0&&g.u.every(c=>{const s=String.fromCodePoint(c);return s!==s.toUpperCase()||s==='ß'||s==='ĸ'});

/* ---- shaping: apply the settings to every master, so the result stays variable ---- */
function lowerSet(F){
  if(F._low) return F._low; const L=new Set(['dotlessi','dotlessj','uni0237','i.ss01','j.ss01','i.loclTRK','ordfeminine_']);
  for(const n in F.glyphs) if(isLower(F.glyphs[n])) L.add(n);
  Object.defineProperty(F,'_low',{value:L,enumerable:false}); return L;
}
function flares(g){                                                     // points that sit on a flared stem end
  const out=[]; let lo=1e9,hi=-1e9; for(const c of g.c) for(const p of c.m[1]){ if(p[1]<lo)lo=p[1]; if(p[1]>hi)hi=p[1]; }
  if(hi-lo<300) return out;
  g.c.forEach((c,ci)=>{ const P=c.m[1],n=P.length;
    for(let i=0;i<n;i++){ const [x,y]=P[i]; if(Math.abs(y-lo)>1.5&&Math.abs(y-hi)>1.5) continue;
      for(const d of[1,-1]){ const j=(i+d+n)%n,k=(i+2*d+2*n)%n,a=P[j],b=P[k],v=Math.abs(a[1]-y),w=Math.abs(b[1]-a[1]);
        if(v>30&&v<90&&Math.abs(a[0]-x)<30&&w>30&&w<140&&Math.abs(b[0]-a[0])<30&&(b[1]-a[1])*(a[1]-y)>0){ const s=a[0]>x?-1:1; out.push([ci,i,s],[ci,j,s*.4]); } } } });
  return out;
}
function shape(F,S,edits){
  S={...DEFAULTS,...S}; const low=lowerSet(F),V=STEM[F.id],sx=S.width/100,tan=Math.tan(S.slant*Math.PI/180),xh=F.xh,xh2=xh*S.xheight/100,top=F.cap+15;
  const comp=(v,m)=>{                                                   // widen or narrow, then give the stem back what scaling took
    if(sx===1) return v[m]; const b=m<3?0:3,k=m%3,want=V[k]/sx-V[k];
    const [i,j]=(want>0?(k===2?[1,2]:[k,k+1]):(k===0?[0,1]:[k-1,k])); return sx*(v[m]+(v[b+j]-v[b+i])/(V[j]-V[i])*want); };
  const warp=y=>y<=0?y:y<=xh?y*xh2/xh:y<=top?xh2+(y-xh)*(top-xh2)/(top-xh):y;
  const out={};
  for(const name in F.glyphs){
    const g=(edits&&edits[name])||(S.diamond&&F.glyphs[name+'.ss01'])||F.glyphs[name],fixed=!!g.fixed,isLow=low.has(name),r={u:F.glyphs[name].u,a:[]};
    const mark=g.a.every(a=>a===0); const pad=mark?0:S.space;
    const f=fixed?(F.id==='mono'?sx:1):0;
    for(let m=0;m<N;m++){ let a=fixed?g.a[m]*f:comp(g.a,m); if(!mark) a+=(fixed&&F.id==='mono'?2:1)*S.space; if(name==='space'||name==='nbspace'||name==='uni00A0') a+=S.word; r.a.push(Math.round(a)); }
    if(g.k){
      r.k=g.k.map((k,ki)=>{ const base=F.glyphs[g.k[0].g],markOnLow=k!==g.k[0]&&low.has(g.k[0].g),x=[],y=[];
        const isBase=ki===0;
        for(let m=0;m<N;m++){ let oy=k.y[m]; const above=markOnLow&&!/(cedilla|ogonek|commaaccent|uni0326|uni0327|uni0328)/.test(k.g); if(above) oy+=xh2-xh;
          x.push(Math.round(comp(k.x,m)+oy*tan)); y.push(Math.round(oy)); }
        return {g:k.g,x,y}; });
      // tracking lives in the base glyph already; marks have no side padding, so nudge them with it
      if(pad) r.k.forEach((k,i)=>{ const own=!F.glyphs[k.g].a.every(a=>a===0); if(!own) k.x=k.x.map(v=>Math.round(v+pad/2)); });
      out[name]=r; continue;
    }
    const fl=F.id==='serif'&&S.flare&&!fixed?flares(g):[];
    r.c=g.c.map((c,ci)=>{ const n=c.on.length,m6=[];
      for(let m=0;m<N;m++) m6.push([]);
      const mine=fl.filter(q=>q[0]===ci);
      for(let i=0;i<n;i++){ const xs=c.m.map(P=>P[i][0]); let add=0; for(const q of mine) if(q[1]===i) add+=q[2]*S.flare;
        for(let m=0;m<N;m++){ let x,y=c.m[m][i][1];
          if(fixed){ x=xs[m]*f; y=F.id==='mono'?F.cap/2+(y-F.cap/2)*f:y; x+=pad/2*(F.id==='mono'?2:1); }
          else{ x=comp(xs,m)+add; if(isLow) y=warp(y); x+=y*tan-(mark?0:xh/2*tan)+pad/2; if(mark) x+=0; }
          m6[m].push([x,y]); } }
      return {on:c.on.slice(),m:m6}; });
    if(S.soft&&!fixed) r.c=r.c.map(c=>soften(c,S.soft));
    out[name]=r;
  }
  if(tan) for(const n in out) if(out[n].k) out[n].k.forEach(k=>{ if(F.glyphs[k.g].a.every(a=>a===0)) k.x=k.x.map(v=>Math.round(v-xh/2*tan)); });
  return out;
}
function soften(c,r){                                                   // round every real corner; which corners is decided once, in Regular
  const P=c.m[1],n=P.length,on=c.on,O=[],M=c.m.map(()=>[]); if(n<3) return c;
  const L=(Q,i,j)=>Math.hypot(Q[j][0]-Q[i][0],Q[j][1]-Q[i][1]);
  for(let i=0;i<n;i++){ const a=(i-1+n)%n,b=(i+1)%n; let corner=false;
    if(on[i]){ const l0=L(P,a,i),l1=L(P,i,b); if(l0>3&&l1>3){ const cos=((P[i][0]-P[a][0])*(P[b][0]-P[i][0])+(P[i][1]-P[a][1])*(P[b][1]-P[i][1]))/(l0*l1); corner=cos<.86; } }
    if(!corner){ O.push(on[i]); c.m.forEach((Q,m)=>M[m].push(Q[i])); continue; }
    O.push(1,0,1);
    c.m.forEach((Q,m)=>{ const l0=L(Q,a,i),l1=L(Q,i,b),k=Math.min(r,l0*(on[a]?.46:.6),l1*(on[b]?.46:.6)),u=l0?k/l0:0,v=l1?k/l1:0,p=Q[i];
      M[m].push([p[0]+(Q[a][0]-p[0])*u,p[1]+(Q[a][1]-p[1])*u],p,[p[0]+(Q[b][0]-p[0])*v,p[1]+(Q[b][1]-p[1])*v]); });
  }
  return {on:O,m:M};
}

/* ---- positions between the masters ---- */
function weights(w,ring){ const t=w<400?(w-400)/100:(w-400)/400,r=ring/100,l=t<0?-t:0,b=t>0?t:0,c=1-l-b; return [l*(1-r),c*(1-r),b*(1-r),l*r,c*r,b*r]; }
const mix=(v,k)=>{ let s=0; for(let i=0;i<N;i++) s+=v[i]*k[i]; return s; };
function outline(G,name,k,dx=0,dy=0){                                    // flat contours of one glyph at a position
  const g=G[name]; if(!g) return []; if(g.k) return g.k.flatMap(c=>outline(G,c.g,k,dx+mix(c.x,k),dy+mix(c.y,k)));
  return g.c.map(c=>c.on.map((o,i)=>{ let x=0,y=0; for(let m=0;m<N;m++){ x+=c.m[m][i][0]*k[m]; y+=c.m[m][i][1]*k[m]; } return [x+dx,y+dy,o]; }));
}
function svgPath(cs){ let d=''; const r=v=>Math.round(v*10)/10;
  for(const P of cs){ const n=P.length,s=P.findIndex(p=>p[2]); if(s<0) continue; const q=i=>P[(s+i)%n]; d+='M'+r(q(0)[0])+' '+r(q(0)[1]);
    for(let i=1;i<=n;){ const p=q(i); if(p[2]){ d+='L'+r(p[0])+' '+r(p[1]); i++; } else{ const e=q(i+1),x=e[2]?e[0]:(p[0]+e[0])/2,y=e[2]?e[1]:(p[1]+e[1])/2; d+='Q'+r(p[0])+' '+r(p[1])+' '+r(x)+' '+r(y); i+=e[2]?2:1; } }
    d+='Z'; } return d; }

/* ---- writing the font file ---- */
class W{ constructor(n=1<<16){ this.b=new Uint8Array(n); this.v=new DataView(this.b.buffer); this.n=0; }
  room(k){ if(this.n+k>this.b.length){ const b=new Uint8Array(Math.max(this.b.length*2,this.n+k)); b.set(this.b); this.b=b; this.v=new DataView(b.buffer); } }
  u8(x){ this.room(1); this.b[this.n++]=x&255; } u16(x){ this.room(2); this.v.setUint16(this.n,x&65535); this.n+=2; } u32(x){ this.room(4); this.v.setUint32(this.n,x>>>0); this.n+=4; }
  bytes(a){ this.room(a.length); this.b.set(a,this.n); this.n+=a.length; } pad(k){ while(this.n%k) this.u8(0); } out(){ return this.b.slice(0,this.n); } }
function readTables(buf){ const b=new Uint8Array(buf),v=new DataView(b.buffer,b.byteOffset,b.byteLength),T={}; for(let i=0,n=v.getUint16(4);i<n;i++){ const o=12+16*i; T[String.fromCharCode(...b.slice(o,o+4))]=b.slice(v.getUint32(o+8),v.getUint32(o+8)+v.getUint32(o+12)); } return T; }
const dv=t=>new DataView(t.buffer,t.byteOffset,t.byteLength);
function glyphOrder(T,F){ return F.order; }
function packDeltas(w,d){ for(let i=0;i<d.length;){ let j=i;
    if(d[i]===0){ while(j<d.length&&d[j]===0&&j-i<64) j++; w.u8(128|(j-i-1)); }
    else if(d[i]>=-128&&d[i]<=127){ while(j<d.length&&d[j]!==0&&d[j]>=-128&&d[j]<=127&&j-i<64) j++; w.u8(j-i-1); for(let k=i;k<j;k++) w.u8(d[k]); }
    else{ while(j<d.length&&(d[j]<-128||d[j]>127)&&j-i<64) j++; w.u8(64|(j-i-1)); for(let k=i;k<j;k++) w.u16(d[k]); }
    i=j; } }
function names(old,change){ const v=dv(old),n=v.getUint16(2),so=v.getUint16(4),rec=[]; const seen=new Set();
  for(let i=0;i<n;i++){ const o=6+12*i,p=v.getUint16(o),id=v.getUint16(o+6),l=v.getUint16(o+8),off=so+v.getUint16(o+10); if(p!==3) continue; let s=''; for(let k=0;k<l;k+=2) s+=String.fromCharCode(v.getUint16(off+k)); seen.add(id); rec.push([id,id in change?change[id]:s]); }
  for(const id in change) if(!seen.has(+id)) rec.push([+id,change[id]]);
  const R=rec.filter(r=>r[1]!=null).sort((a,b)=>a[0]-b[0]),w=new W(),st=new W(); w.u16(0); w.u16(R.length); w.u16(6+12*R.length);
  for(const [id,s] of R){ w.u16(3); w.u16(1); w.u16(0x409); w.u16(id); w.u16(s.length*2); w.u16(st.n); for(let i=0;i<s.length;i++) st.u16(s.charCodeAt(i)); }
  w.bytes(st.out()); return w.out(); }
const STYLE={300:'Light',400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExtraBold'};

/** build(F, baseBytes, {settings, edits, family, at}) → Uint8Array. Leave `at` out for a variable font, or pass {w,ring} for one fixed style. */
function build(F,base,opt={}){
  const S={...DEFAULTS,...(opt.settings||{})},G=shape(F,S,opt.edits),T=readTables(base),order=F.order,idx={}; order.forEach((n,i)=>idx[n]=i);
  const fixed=opt.at?weights(opt.at.w,opt.at.ring||0):null, pos=m=>fixed?null:m;
  const glyf=new W(1<<18),loca=[],gv=[],hm=new W(),B={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9},mx={p:0,c:0,cp:0,cc:0,comps:0,depth:1}; let advMax=0,minL=1e9,minR=1e9,ext=0,sum=0,cnt=0; const box={},counts={};
  const R=Math.round, def=(v)=>fixed?R(mix(v,fixed)):R(v[1]);
  const TU=[[-1,0],[1,0],[0,1],[-1,1],[1,1]];
  const deltas=v=>{ const r=v.map(R),d=r[1],a=r[0]-d,b=r[2]-d,c=r[3+1]-d; return [a,b,c,r[3]-d-a-c,r[5]-d-b-c]; };
  const boxOf=n=>{ if(box[n]) return box[n]; const g=G[n]; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,np=0,nc=0,dep=0;
    if(g.k) for(const k of g.k){ const b=boxOf(k.g),x=def(k.x),y=def(k.y); np+=counts[k.g].np; nc+=counts[k.g].nc; dep=Math.max(dep,counts[k.g].dep+1); if(b[0]<1e8){ x0=Math.min(x0,b[0]+x); y0=Math.min(y0,b[1]+y); x1=Math.max(x1,b[2]+x); y1=Math.max(y1,b[3]+y); } }
    else for(const c of g.c){ nc++; for(let i=0;i<c.on.length;i++){ np++; const x=def(c.m.map(P=>P[i][0])),y=def(c.m.map(P=>P[i][1])); if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } }
    counts[n]={np,nc,dep}; return box[n]=[x0,y0,x1,y1]; };
  for(const name of order){ const g=G[name]; loca.push(glyf.n); const b=boxOf(name),adv=Math.max(0,def(g.a)),empty=b[0]>1e8; const DX=[[],[],[],[],[]],DY=[[],[],[],[],[]];
    const push=(vx,vy)=>{ if(fixed) return; const a=deltas(vx),c=deltas(vy); for(let t=0;t<5;t++){ DX[t].push(a[t]); DY[t].push(c[t]); } };
    if(!empty){
      glyf.u16(g.k?0xffff:g.c.length); b.forEach(v=>glyf.u16(v));
      if(g.k){ g.k.forEach((k,i)=>{ glyf.u16(3|(i<g.k.length-1?32:0)|(i===0?0x400:0)|(i===0&&k.g!==undefined&&def(G[k.g].a)===adv?0x200:0)); glyf.u16(idx[k.g]); glyf.u16(def(k.x)); glyf.u16(def(k.y)); push(k.x,k.y); });
        mx.cp=Math.max(mx.cp,counts[name].np); mx.cc=Math.max(mx.cc,counts[name].nc); mx.comps=Math.max(mx.comps,g.k.length); mx.depth=Math.max(mx.depth,counts[name].dep); }
      else{ let e=-1; for(const c of g.c){ e+=c.on.length; glyf.u16(e); } glyf.u16(0); const fl=[],xs=[],ys=[]; let px=0,py=0,first=true;
        for(const c of g.c) for(let i=0;i<c.on.length;i++){ const vx=c.m.map(P=>P[i][0]),vy=c.m.map(P=>P[i][1]),x=def(vx),y=def(vy),dx=x-px,dy=y-py; px=x; py=y; push(vx,vy); let f=c.on[i]?1:0; if(first){ f|=64; first=false; }
            if(dx===0) f|=16; else if(Math.abs(dx)<256){ f|=2|(dx>0?16:0); xs.push(Math.abs(dx)); } else xs.push((dx>>8)&255,dx&255);
            if(dy===0) f|=32; else if(Math.abs(dy)<256){ f|=4|(dy>0?32:0); ys.push(Math.abs(dy)); } else ys.push((dy>>8)&255,dy&255); fl.push(f); }
        glyf.bytes(fl); glyf.bytes(xs); glyf.bytes(ys); mx.p=Math.max(mx.p,fl.length); mx.c=Math.max(mx.c,g.c.length); }
      glyf.pad(4); B.x0=Math.min(B.x0,b[0]); B.y0=Math.min(B.y0,b[1]); B.x1=Math.max(B.x1,b[2]); B.y1=Math.max(B.y1,b[3]); minL=Math.min(minL,b[0]); minR=Math.min(minR,adv-b[2]); ext=Math.max(ext,b[2]);
    }
    hm.u16(adv); hm.u16(empty?0:b[0]); advMax=Math.max(advMax,adv); if(adv){ sum+=adv; cnt++; }
    if(!fixed){ const z=[0,0,0,0,0,0]; push(z,z); push(g.a,z); push(z,z); push(z,z);
      const h=[],body=new W(); body.u8(0);
      for(let t=0;t<5;t++){ if(DX[t].every(v=>!v)&&DY[t].every(v=>!v)) continue; const s=body.n; packDeltas(body,DX[t]); packDeltas(body,DY[t]); h.push([body.n-s,t]); }
      if(!h.length) gv.push(new Uint8Array(0)); else{ const w=new W(); w.u16(0x8000|h.length); w.u16(4+4*h.length); for(const [s,t] of h){ w.u16(s); w.u16(t); } w.bytes(body.out()); w.pad(4); gv.push(w.out()); } }
  }
  loca.push(glyf.n); const lw=new W(); loca.forEach(o=>lw.u32(o)); T.glyf=glyf.out(); T.loca=lw.out(); T.hmtx=hm.out();
  if(!fixed){ const w=new W(1<<18),n=order.length; w.u16(1); w.u16(0); w.u16(2); w.u16(TU.length); const st=20+4*(n+1); w.u32(st); w.u16(n); w.u16(1); w.u32(st+TU.length*4); let o=0; for(const g of gv){ w.u32(o); o+=g.length; } w.u32(o); for(const [a,b] of TU){ w.u16(a*16384); w.u16(b*16384); } gv.forEach(g=>w.bytes(g)); T.gvar=w.out(); }
  else for(const t of['fvar','gvar','STAT','avar','HVAR','MVAR']) delete T[t];
  const sl=S.slant,wt=opt.at?R(opt.at.w):400;
  let t=dv(T.head); t.setInt16(36,B.x0); t.setInt16(38,B.y0); t.setInt16(40,B.x1); t.setInt16(42,B.y1); t.setInt16(50,1); t.setUint16(44,(sl?2:0)|(opt.at&&wt===700?1:0));
  t=dv(T.hhea); t.setUint16(10,advMax); t.setInt16(12,minL); t.setInt16(14,minR); t.setInt16(16,ext); t.setInt16(18,1000); t.setInt16(20,R(Math.tan(sl*Math.PI/180)*1000)); t.setUint16(34,order.length);
  { const n=T.maxp.length; t=dv(T.maxp); t.setUint16(4,order.length); if(n>=32){ t.setUint16(6,mx.p); t.setUint16(8,mx.c); t.setUint16(10,mx.cp); t.setUint16(12,mx.cc); t.setUint16(14,1); t.setUint16(16,0); t.setUint16(18,0); t.setUint16(20,0); t.setUint16(22,0); t.setUint16(24,0); t.setUint16(26,0); t.setUint16(28,mx.comps); t.setUint16(30,mx.depth); } }
  t=dv(T['OS/2']); t.setInt16(2,R(sum/cnt)); t.setUint16(4,wt); if(T['OS/2'].length>=90) t.setInt16(86,R(F.xh*S.xheight/100)); t.setUint16(62,(t.getUint16(62)&~(1|32|64))|(sl?1:0)|(opt.at&&wt===700?32:0)|(!sl&&wt===400?64:0));
  t=dv(T.post); t.setInt32(4,R(-sl*65536));
  const fam=(opt.family||F.family).trim()||F.family,ps=fam.replace(/[^A-Za-z0-9]/g,''),st=STYLE[wt]||('W'+wt),it=sl?' Italic':'',style=((opt.at?st:'Regular')+it).replace('Regular Italic','Italic'),psn=ps+'-'+style.replace(/ /g,'');
  const nm={3:'1.000;'+psn,6:psn,4:fam+' '+style};
  if(style==='Regular'||style==='Italic'||style==='Bold') Object.assign(nm,{1:fam,2:style}); else Object.assign(nm,{1:fam+' '+(opt.at?st:''),2:sl?'Italic':'Regular',16:fam,17:style});
  if(!fixed) nm[25]=ps; T.name=names(T.name,nm);
  // assemble
  const tags=Object.keys(T).filter(k=>k!=='DSIG'&&k!=='TTFA').sort(),nT=tags.length,p=2**Math.floor(Math.log2(nT)),w=new W(1<<19); w.u32(0x10000); w.u16(nT); w.u16(p*16); w.u16(Math.log2(p)); w.u16(nT*16-p*16);
  dv(T.head).setUint32(8,0); let off=12+16*nT; const cs=a=>{ let s=0; const n=a.length; for(let i=0;i<n;i+=4) s=(s+(((a[i]<<24)|((a[i+1]||0)<<16)|((a[i+2]||0)<<8)|(a[i+3]||0))>>>0))>>>0; return s; }; let headAt=0;
  for(const k of tags){ for(const c of k) w.u8(c.charCodeAt(0)); w.u32(cs(T[k])); w.u32(off); w.u32(T[k].length); if(k==='head') headAt=off; off+=(T[k].length+3)&~3; }
  for(const k of tags){ w.bytes(T[k]); w.pad(4); }
  const out=w.out(); dv(out).setUint32(headAt+8,(0xB1B0AFBA-cs(out))>>>0); return out;
}
/** wrap a TTF as WOFF for the web (zlib, built into browsers and Node) */
async function woff(ttf){ const v=dv(ttf),n=v.getUint16(4),E=[]; for(let i=0;i<n;i++){ const o=12+16*i,off=v.getUint32(o+8),len=v.getUint32(o+12),raw=ttf.slice(off,off+len);
    const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); E.push({tag:v.getUint32(o),sum:v.getUint32(o+4),len,d:z.length<len?z:raw}); }
  let off=44+20*n; const w=new W(ttf.length); const total=E.reduce((s,e)=>s+((e.d.length+3)&~3),off); w.u32(0x774F4646); w.u32(0x10000); w.u32(total); w.u16(n); w.u16(0); w.u32(12+16*n+E.reduce((s,e)=>s+((e.len+3)&~3),0)); w.u16(1); w.u16(0); for(let i=0;i<5;i++) w.u32(0);
  for(const e of E){ w.u32(e.tag); w.u32(off); w.u32(e.d.length); w.u32(e.len); w.u32(e.sum); off+=(e.d.length+3)&~3; } for(const e of E){ w.bytes(e.d); w.pad(4); } return w.out(); }

/* ---- SVG in: replace a glyph with a drawing ---- */
function fromSVG(ds,box){                                               // ds: path data strings; box: {x,y,w,h} to fit into (y = baseline side)
  const cs=[]; const num=/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
  for(const d of ds){ let x=0,y=0,sx=0,sy=0,cur=null,pc=null,pq=null; const toks=d.match(/[a-zA-Z][^a-zA-Z]*(?:e[+-]?\d+[^a-zA-Z]*)*/g)||[];
    const start=(a,b)=>{ cur=[[a,b,1]]; cs.push(cur); }, line=(a,b)=>{ cur.push([a,b,1]); }, quad=(a,b,c,e)=>{ cur.push([a,b,0],[c,e,1]); };
    const cubic=(x0,y0,x1,y1,x2,y2,x3,y3)=>{ const k=4; let P=[x0,y0]; const at=t=>{ const m=1-t; return [m*m*m*x0+3*m*m*t*x1+3*m*t*t*x2+t*t*t*x3,m*m*m*y0+3*m*m*t*y1+3*m*t*t*y2+t*t*t*y3]; },dt=t=>{ const m=1-t; return [3*m*m*(x1-x0)+6*m*t*(x2-x1)+3*t*t*(x3-x2),3*m*m*(y1-y0)+6*m*t*(y2-y1)+3*t*t*(y3-y2)]; };
      for(let i=0;i<k;i++){ const a=i/k,b=(i+1)/k,A=at(a),C=at(b),u=dt(a),v=dt(b),det=u[0]*v[1]-u[1]*v[0]; let q=[(A[0]+C[0])/2,(A[1]+C[1])/2]; if(Math.abs(det)>1e-6){ const s=((C[0]-A[0])*v[1]-(C[1]-A[1])*v[0])/det,z=[A[0]+u[0]*s,A[1]+u[1]*s]; if(s>0&&s<1/k*2) q=z; } quad(q[0],q[1],C[0],C[1]); } };
    for(const t of toks){ const c=t[0],C=c.toUpperCase(),rel=c!==C,n=(t.slice(1).match(num)||[]).map(Number); let i=0; const need={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,Z:0,A:7}[C]; if(need===undefined) throw Error('This path uses a command I can’t read ('+c+').'); if(C==='A') throw Error('This path uses arc commands. Convert arcs to curves in your drawing app, then paste it again.');
      if(C==='Z'){ x=sx; y=sy; pc=pq=null; continue; } let f=true;
      while(i+need<=n.length){ const o=(k,ax)=>n[i+k]+(rel?(ax?y:x):0);
        if(C==='M'){ x=o(0,0); y=o(1,1); if(f){ sx=x; sy=y; start(x,y); } else line(x,y); pc=pq=null; }
        else{ if(!cur||cur.closed) start(x,y);
          if(C==='L'){ x=o(0,0); y=o(1,1); line(x,y); } else if(C==='H'){ x=n[i]+(rel?x:0); line(x,y); } else if(C==='V'){ y=n[i]+(rel?y:0); line(x,y); }
          else if(C==='C'){ const a=[o(0,0),o(1,1),o(2,0),o(3,1),o(4,0),o(5,1)]; cubic(x,y,...a); pc=[a[2],a[3]]; x=a[4]; y=a[5]; }
          else if(C==='S'){ const a=[o(0,0),o(1,1),o(2,0),o(3,1)],p=pc?[2*x-pc[0],2*y-pc[1]]:[x,y]; cubic(x,y,p[0],p[1],...a); pc=[a[0],a[1]]; x=a[2]; y=a[3]; }
          else if(C==='Q'){ const a=[o(0,0),o(1,1),o(2,0),o(3,1)]; quad(...a); pq=[a[0],a[1]]; x=a[2]; y=a[3]; }
          else if(C==='T'){ const p=pq?[2*x-pq[0],2*y-pq[1]]:[x,y],e=[o(0,0),o(1,1)]; quad(p[0],p[1],e[0],e[1]); pq=p; x=e[0]; y=e[1]; }
          if(!'CS'.includes(C)) pc=null; if(!'QT'.includes(C)) pq=null; }
        i+=need; f=false; } } }
  const good=cs.filter(c=>c.length>2); if(!good.length) throw Error('I couldn’t find a filled shape in that SVG.');
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const c of good) for(const p of c){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); }
  let k=box.h/(y1-y0||1); if(box.w) k=Math.min(k,box.w/(x1-x0||1)); const oy=box.y+(box.h-(y1-y0)*k)/2;
  const area=c=>c.reduce((s,p,i)=>{ const q=c[(i+1)%c.length]; return s+p[0]*q[1]-q[0]*p[1]; },0), inside=(c,p)=>{ let r=false; for(let i=0,j=c.length-1;i<c.length;j=i++){ const a=c[i],b=c[j]; if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) r=!r; } return r; };
  const out=good.map((c,i)=>{ let P=c.map(p=>[(p[0]-x0)*k+box.x,(y1-p[1])*k+oy,p[2]]); if(Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<.6&&P[P.length-1][2]) P.pop(); const depth=good.filter((o,j)=>j!==i&&Math.abs(area(o))>Math.abs(area(c))&&inside(o,c[0])).length; if((area(P)>0)!==(depth%2===1)) P=P.reverse(); const s=P.findIndex(p=>p[2]); return P.slice(s).concat(P.slice(0,s)); });
  return {c:out.map(P=>({on:P.map(p=>p[2]),m:Array.from({length:N},()=>P.map(p=>[Math.round(p[0]),Math.round(p[1])]))})),width:(x1-x0)*k};
}
/** turn an accented letter made of parts into one editable drawing */
function unlink(F,name,edits){ const src=n=>(edits&&edits[n])||F.glyphs[n],flat=(n,ox,oy)=>{ const g=src(n); if(g.k) return g.k.flatMap(k=>flat(k.g,ox.map((v,m)=>v+k.x[m]),oy.map((v,m)=>v+k.y[m]))); return g.c.map(c=>({on:c.on.slice(),m:c.m.map((P,m)=>P.map(p=>[p[0]+ox[m],p[1]+oy[m]]))})); }; const z=[0,0,0,0,0,0]; return {u:F.glyphs[name].u,a:src(name).a.slice(),c:flat(name,z,z)}; }
const api={build,shape,outline,svgPath,weights,mix,woff,fromSVG,unlink,clone,DEFAULTS,STYLE,readTables};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.TypeEngine=api;
})(typeof self!=='undefined'?self:this);

import {THREE,tex} from './lib.js';import {Cine} from './cine.js';import {V as VER} from './versions.js';import * as SC from './scenes.js';
const Q=new URLSearchParams(location.search),v=VER[Q.get('v')||'dawn'],only=Q.get('shot'),W=innerWidth,H=innerHeight;const C=new Cine(W,H,+(Q.get('sub')||4)),vec=a=>new THREE.Vector3(...a);
C.f0=await tex('f0.png',false);
const starts=[];let n=0;for(const s of v.shots){starts.push(n);n+=s[1]}window.total=n;
const made={};const mk={wall:()=>SC.wall(v),run:()=>SC.run(v,false),side:()=>SC.run(v,true),throw:()=>SC.thrown(v),slap:()=>SC.slap(v),under:()=>SC.under(v)};
const cam=new THREE.PerspectiveCamera(36,W/H,.05,1500);const nz=(t,k)=>Math.sin(t*1.7+k*2.1)*.5+Math.sin(t*2.9+k*5.3)*.3+Math.sin(t*5.3+k*1.7)*.12;
/** film frame (60fps) of the opening -> picture */
window.show=async F=>{let i=starts.findLastIndex(x=>F>=x);const [kind,len,o]=v.shots[i],f=F-starts[i],sp=o.speed??1;const key=kind;const B=made[key]??=await mk[kind]();B.cam=cam;
 if(v.rain&&kind!=='under'&&!B.wet){B.wet=1;SC.rain(B,cam,v.rain);if(B.water)B.water.material.uniforms.rain.value=1}
 B.end=(o.t0??0)+len*sp;const last=starts[i]+len>=n;const L=kind==='under'?{sun:B.sun,...v.ug}:{sun:B.sun,...v.air,...v.grade,...(o.grade||{})};
 const at=g=>{const cf=(o.t0??0)+g*sp,t=cf/60,u=Math.min(1,Math.max(0,g/len)),e=o.ease?u*u*(3-2*u):u;const p=vec(o.cam.p[0]).lerp(vec(o.cam.p[1]),e),l=vec(o.cam.l[0]).lerp(vec(o.cam.l[1]),e),fo=B.follow?B.follow(cf):null;if(fo){p.add(fo);l.add(fo)}const sh=(o.cam.shake??1)*.012*(kind==='run'||kind==='side'?1.8:1);p.x+=nz(t,1)*sh;p.y+=nz(t,2)*sh;l.x+=nz(t*1.2,3)*sh;l.y+=nz(t*1.2,4)*sh;
  cam.position.copy(p);cam.lookAt(l);cam.fov=o.cam.f[0]+(o.cam.f[1]-o.cam.f[0])*e;cam.updateProjectionMatrix();cam.updateMatrixWorld();if(fo&&B.aim)B.aim(vec([0,1,-1.2]).add(fo),5);if(B.water){B.water.material.uniforms.t.value=t*(o.wr??1)+3;}
  if(v.flash&&B.h){const fl=v.flash(F-f+g);B.h.intensity=v.hemi[2]*(1+fl*1.2);B.d.intensity=B.d.userData.i*(1+fl*3);L.fogI=v.air.fogI*(1+fl*1.7);L.ex0??=L.ex;L.ex=L.ex0*(1+fl*.35)}
  B.up.forEach(z=>z(cf,t))};
 L.fade=(v.fade??((F,n)=>SC.S(-6,26,F)))(F,n);if(last)L.fk=SC.S(9,0,n-F);{const cc=(o.t0??0)+f*sp,q=kind==='wall'?(cc>152?16:cc>128?12:6):kind==='throw'?7:kind==='under'?(last&&F>n-60?8:4):6;if(!Q.get('fix'))C.sub=q}
 C.frame(B.s,cam,L,B.water,g=>at(g*60),f/60,1/30*.5)};
window.done=1;

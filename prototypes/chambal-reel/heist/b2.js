import {THREE,tex} from './lib.js';import {man} from './man.js';import {Stage,sky,water,pbr,fbm} from './engine.js';import {V,put,terrain,splash,motes,place} from './kit.js';
const S=new Stage(),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,S.W/S.H,.05,1500);const sun=V(.05,.105,-1).normalize();
s.add(sky({zen:'#8a3a22',hor:'#ff9548',sun,sunc:'#ffb45e',sunI:16,size:.034,glow:12,halo:1.0,cloud:.5}));
const rk=await pbr('canyon-rock-002','Canyon_Rock_002',[14,4],{color:'#7a4a30'});
for(const [z,h,k,y] of [[-70,9,.09,-3],[-150,20,.045,-6]]){const t=terrain(z*-2,34,240,30,(x,q)=>h*Math.pow(1-Math.abs(fbm(x*k+z,q*.05)*2-1),1.5)*(1-Math.abs(q)/18),rk);t.position.set(0,y,z);s.add(t)}
const bank=(x,z)=>-.5+1.15*Math.min(1,Math.max(0,(-x-.55+.9*(fbm(z*.5,3)-.5)))*.95)+.16*(fbm(x*2,z*2)-.5);const bk=terrain(9,12,320,360,(x,z)=>bank(x-3.6,z-7.5),await pbr('ground-dirt-009','Ground_Dirt_009',[5,6],{color:'#8a5a3a'}));bk.position.set(-3.6,0,-7.5);s.add(bk);
s.add(new THREE.HemisphereLight('#ff9d5c','#2a1008',.18));const d=new THREE.DirectionalLight('#ffa552',8);d.position.set(2,5,-30);d.castShadow=true;Object.assign(d.shadow.camera,{left:-8,right:8,top:8,bottom:-8,far:80});d.shadow.mapSize.set(2048,2048);d.shadow.normalBias=.02;s.add(d);
const go=async(n,x,z,ry,L)=>{const f=await man(n,L);const h=place(f,n,[x,bank(x,z)-.02,z],ry);s.add(f);return h};
await go('a_throw',-1.18,-5.6,Math.PI/2-.25,{turban:'#8d1a14',scarf:'#b9a684',top:'#a08c66',legs:'#5d5546'});await go('b_stand',-1.9,-7.0,Math.PI/2+.2,{turban:'#cdb78e',scarf:'#6e1712',top:'#9a8a6c',legs:'#4c463c'});
await put(s,4,[.42,1.55,-4.4],[-.25,.40,-.35],{a:.06,by:1.1,bx:.3},{glow:.30});
await put(s,1,[.42,.10,-2.2],[-1.0,.15,.28],{a:.03,bx:.8},{wet:1,glow:.22});await put(s,3,[-.35,.012,-.75],[-Math.PI/2+.02,0,.35],{a:.014,f:6,curl:.5},{wet:1,glow:.16});await put(s,5,[.72,-.16,.35],[-Math.PI/2-.1,.1,-.3],{a:.03,by:.6},{wet:1,glow:.1});
splash(s,.42,-2.3,0,.40,11,'#ffc58a',2.2,1.1);
const w=water({amp:.8,scale:1.0,t:5.2,sun,sunc:'#ffb869',sunI:16,deep:'#120603',shallow:'#3a1a0c',clear:1.2,rings:[[.42,-2.3,.8,1.6],[-.35,-.75,1.3,.7]]});s.add(w);
motes(s,300,9,r=>[(r()-.5)*6,r()*3.5,-7+r()*8],.02,'#ffc98a',.4);
c.position.set(.1,1.35,4.0);c.lookAt(-.02,.55,-3);
S.render(s,c,{sun,fog:'#b04c24',fogI:.55,glow:'#ffb060',glowI:1.3,gp:26,dens:.009,fall:.16,patch:.8,ex:.85,bloom:.6,rays:.45,rayc:'#ffb066',vig:.55,sat:1.08,con:1.27,lift:[.018,.004,.010],grain:.05},w);window.done=1;

import {THREE,tex} from './lib.js';import {man} from './man.js';import {Stage,sky,water,pbr,fbm} from './engine.js';import {V,put,terrain,motes,place} from './kit.js';
const S=new Stage(),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(26,S.W/S.H,.05,900);const sun=V(-.035,.115,-1).normalize();
s.add(sky({zen:'#1d3f60',hor:'#4f86a8',sun,sunc:'#ffc890',sunI:7,size:.022,glow:14,halo:1.1,cloud:.3}));
const rk=await pbr('canyon-rock-002','Canyon_Rock_002',[14,4],{color:'#5c5a58'});for(const [z,h,k,y] of [[-45,7,.10,-2.5],[-90,14,.05,-4]]){const t=terrain(z*-2.4,26,240,30,(x,q)=>h*Math.pow(1-Math.abs(fbm(x*k+z,q*.05)*2-1),1.5)*(1-Math.abs(q)/14),rk);t.position.set(0,y,z);s.add(t)}
const bank=(x,z)=>-.02+.30*(fbm(x*.7+3,z*.5)-.5)+.05*(fbm(x*4,z*4)-.5)+Math.min(0,(z+5.5)*.10);s.add(terrain(24,20,240,200,bank,await pbr('ground-dirt-009','Ground_Dirt_009',[12,10],{color:'#8d8478',roughness:.8})));
s.add(new THREE.HemisphereLight('#9fbdd2','#2a2622',.42));const d=new THREE.DirectionalLight('#ffdcb4',4.2);d.position.set(-5,5,-20);d.castShadow=true;Object.assign(d.shadow.camera,{left:-7,right:7,top:7,bottom:-7,far:60});d.shadow.mapSize.set(2048,2048);d.shadow.normalBias=.02;s.add(d);
const go=async(n,x,z,ry,L)=>{const f=await man(n,L);const h=place(f,n,[x,bank(x,z)-.03,z],ry);s.add(f);return h};
const h1=await go('a_run2',.28,1.7,.30,{turban:'#7a1712',scarf:'#b9a684',top:'#a89877',legs:'#5d5546'});const h2=await go('b_run',-.72,-1.4,.12,{turban:'#cdb78e',scarf:'#6e1712',top:'#9a8a6c',legs:'#4c463c'});await go('b_run2',.78,-4.2,.05,{turban:'#b0672a',scarf:'#8a8272',top:'#8d8c80',legs:'#4c463c'});
let p=h1('wrist.L');await put(s,3,[p.x+.20,p.y-.12,p.z+.05],[-.12,-.55,.16],{a:.06,by:1.2},{glow:.14,w:.57,h:.76});p=h2('wrist.R');await put(s,5,[p.x-.22,p.y-.1,p.z+.02],[.05,.5,-.2],{a:.07,by:1.1},{glow:.16,w:.57,h:.76});
await put(s,4,[-.52,2.18,-.6],[.3,.5,.45],{a:.07,by:1.2,bx:.5},{glow:.2,w:.57,h:.76});
const w=water({amp:.35,scale:1.0,t:2,sun,sunc:'#ffe6c8',sunI:10,deep:'#1c2a30',shallow:'#3b4a4c',clear:1});w.position.set(0,-.38,-206);s.add(w);
motes(s,140,9,r=>[(r()-.5)*4,r()*2.8,-2+r()*6],.014,'#fff0dc',.35);
c.position.set(.12,1.02,7.6);c.lookAt(.02,1.22,0);
S.render(s,c,{sun,fog:'#3f78a0',fogI:.42,glow:'#ffc48a',glowI:1.1,gp:16,dens:.040,fall:.38,patch:.95,ex:.80,bloom:.45,rays:.25,rayc:'#ffe4c4',vig:.5,sat:1.12,con:1.3,gain:[.86,.97,1.10],lift:[.004,.018,.036],grain:.045},w);window.done=1;

import {THREE,tex} from './lib.js';import {man} from './man.js';import {Stage,sky,pbr,fbm} from './engine.js';import {V,put,terrain,motes,place} from './kit.js';
const S=new Stage(),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(15,S.W/S.H,.5,1500);const sun=V(.004,.036,-1).normalize();
s.add(sky({zen:'#b5532a',hor:'#ff9a4a',sun,sunc:'#ffb45e',sunI:14,size:.050,glow:14,halo:1.0,cloud:.75}));
const rk=await pbr('canyon-rock-002','Canyon_Rock_002',[14,4],{color:'#8a5a3a'}),dt=await pbr('ground-dirt-009','Ground_Dirt_009',[16,8],{color:'#a06a42'});
const ridge=(x,z)=>.55*(fbm(x*.35+2,z*.3)-.5)+.10*(fbm(x*2.2,z*2.2)-.5)-Math.max(0,z+.2)*.42-Math.max(0,-z-1.2)*.8-.02*x;
s.add(terrain(26,14,260,160,ridge,dt));
for(const [z,h,k,y] of [[-60,9,.11,-9],[-120,17,.06,-13],[-230,30,.03,-20]]){const t=terrain(z*-1.4,30,200,30,(x,q)=>h*Math.pow(1-Math.abs(fbm(x*k+z,q*.05)*2-1),1.6)*(1-Math.abs(q)/16),rk);t.position.set(0,y,z);s.add(t)}
s.add(new THREE.HemisphereLight('#ff9d5c','#3a1408',.16));const d=new THREE.DirectionalLight('#ffa552',9);d.position.set(.6,2.6,-20);d.castShadow=true;Object.assign(d.shadow.camera,{left:-6,right:6,top:6,bottom:-6,far:60});d.shadow.mapSize.set(2048,2048);d.shadow.normalBias=.02;s.add(d);
const go=async(n,x,z,ry,L)=>{const f=await man(n,L);const h=place(f,n,[x,ridge(x,z)-.03,z],ry);s.add(f);return h};
const h1=await go('a_run',.42,-.3,Math.PI/2+.12,{turban:'#8d1a14',scarf:'#b9a684',top:'#a08c66',legs:'#5d5546'}),h2=await go('b_run2',-1.02,-.8,Math.PI/2-.05,{turban:'#cdb78e',scarf:'#6e1712',top:'#9a8a6c',legs:'#4c463c'});
let p=h1('wrist.R');await put(s,3,[p.x-.36,p.y-.12,p.z-.02],[.06,.75,.30],{a:.07,by:1.2,p:1},{glow:.42,w:.6,h:.8});
p=h2('wrist.L');await put(s,5,[p.x-.30,p.y-.04,p.z-.02],[-.05,.7,-.2],{a:.08,by:1.2,p:3},{glow:.42,w:.6,h:.8});
await put(s,4,[.92,2.35,.2],[.3,-.45,.5],{a:.07,by:1.3,bx:.6},{glow:.42,w:.6,h:.8});
motes(s,900,3,r=>{const k=r();return[(r()-.5)*7-.8,ridge(0,-.3)+Math.pow(r(),2.6)*1.5-.1,-.4+(r()-.5)*3]},.055,'#ff9b4e',.10);motes(s,260,9,r=>[(r()-.5)*5,r()*4.5,2+r()*6],.022,'#ffc98a',.35);
c.position.set(-.08,.62,20.5);c.lookAt(-.08,1.30,0);
S.render(s,c,{sun,fog:'#c4582a',fogI:.6,glow:'#ffb060',glowI:1.5,gp:60,dens:.0045,fall:.10,patch:.7,ex:.85,bloom:.55,rays:.5,rayc:'#ffb066',vig:.5,sat:1.08,con:1.28,lift:[.018,.004,.010],grain:.05,wy:-2});window.done=1;

import {THREE,tex} from './lib.js';import {man} from './man.js';import {Stage,sky,sheet,pbr,fbm} from './engine.js';
const S=new Stage(),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(38,S.W/S.H,.05,300);
const moon=new THREE.Vector3(-.5,.8,.6); s.add(sky({zen:'#020408',hor:'#070c12',sun:moon,sunc:'#000',sunI:0}));
const wg=new THREE.PlaneGeometry(9,7,260,200),p=wg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,(fbm(x*.9+9,y*.9)-.5)*.16+(fbm(x*4,y*4)-.5)*.035)}wg.computeVertexNormals();
const wall=new THREE.Mesh(wg,await pbr('concrete-muddy-001','Concrete_Muddy_001',[4,3.1],{color:'#c99a72',normalScale:new THREE.Vector2(1.6,1.6)}));wall.position.set(0,2.6,-.06);wall.receiveShadow=true;s.add(wall);
const gr=new THREE.PlaneGeometry(14,9,200,140).rotateX(-Math.PI/2),q=gr.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,(fbm(q.getX(i)*1.6,q.getZ(i)*1.6)-.5)*.12);gr.computeVertexNormals();
const g=new THREE.Mesh(gr,await pbr('ground-dirt-009','Ground_Dirt_009',[6,4],{color:'#a98663'}));g.position.set(0,0,3);g.receiveShadow=true;s.add(g);
const put=async(n,x,y,r=0,f)=>{const m=await sheet(n,f||((u,v,w,h)=>[u*w,v*h,.012+.012*Math.sin(u*9+n)*Math.cos(v*7)+(Math.abs(u)>.44&&Math.abs(v)>.42?.03:0)]));m.position.set(x,y,.06);m.rotation.z=r;s.add(m);return m};
await put(2,-.98,2.62,.015);await put(5,-.12,2.68,-.012);await put(3,.74,2.60,.02);
// being torn: free along its right side and bottom, curling into his hands
await put(1,-.62,1.50,-.02);
await put(4,.34,1.52,.0,(u,v,w,h)=>{const k=Math.max(0,(u+.5)*.75+(-v+.5)*.55-.42),a=Math.min(2.2,k*2.3),R=.34;return[u*w-(k>0?(k*w-R*Math.sin(a))*.55:0),v*h+(k>0?k*.10:0),.015+(k>0?R*(1-Math.cos(a))*1.15:0)+.012*Math.sin(v*11)*k]});
const A=await man('a_tear',{turban:'#8d1a14',scarf:'#b9a684',top:'#c8b88e',legs:'#5d5546'});A.position.set(.40,0,.80);A.rotation.y=Math.PI-.10;s.add(A);
const B=await man('b_lamp',{turban:'#cdb78e',scarf:'#6e1712',top:'#9a8a6c',legs:'#4c463c'});B.position.set(-.80,0,1.25);B.rotation.y=2.7;s.add(B);
// lantern
const LP=new THREE.Vector3(-.28,.36,.46),lan=new THREE.Group();const met=new THREE.MeshStandardMaterial({color:'#3a332a',metalness:.8,roughness:.45});
const cy=(r1,r2,h,y,m=met)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,28),m);o.position.y=y;lan.add(o);return o};cy(.075,.085,.05,-.13);cy(.045,.07,.05,.13);cy(.03,.03,.05,.17);
for(const a of[0,1,2,3]){const o=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.27,6),met);o.position.set(.078*Math.cos(a*1.57),0,.078*Math.sin(a*1.57));lan.add(o)}
const hd=new THREE.Mesh(new THREE.TorusGeometry(.09,.004,6,40,Math.PI),met);hd.position.y=.17;lan.add(hd);
const gl=cy(.052,.06,.21,0,new THREE.MeshBasicMaterial({color:new THREE.Color(5,2.3,.7),transparent:true,opacity:.32}));const fl=new THREE.Mesh(new THREE.SphereGeometry(.016,16,16).scale(1,2.6,1),new THREE.MeshBasicMaterial({color:new THREE.Color(60,30,9)}));fl.position.y=-.03;lan.add(fl);lan.position.copy(LP);s.add(lan);const st=new THREE.Mesh(new THREE.IcosahedronGeometry(.17,5),wall.material);{const p=st.geometry.attributes.position;for(let i=0;i<p.count;i++){const k=.85+.4*fbm(p.getX(i)*6+3,p.getY(i)*6+p.getZ(i)*4);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*1.05,p.getZ(i)*k)}st.geometry.computeVertexNormals()}st.position.set(LP.x+.02,.05,LP.z);st.castShadow=st.receiveShadow=true;s.add(st);
const pl=new THREE.PointLight('#ff9d4a',10.5,0,1.5);pl.position.copy(LP);pl.castShadow=true;pl.shadow.mapSize.set(2048,2048);pl.shadow.bias=-.002;pl.shadow.normalBias=.02;pl.shadow.radius=3;pl.shadow.camera.near=.12;s.add(pl);
const ml=new THREE.DirectionalLight('#6f93c8',.22);ml.position.set(-4,7,6);ml.castShadow=true;ml.shadow.mapSize.set(2048,2048);ml.shadow.normalBias=.02;s.add(ml);s.add(new THREE.HemisphereLight('#2a4163','#3a1c0c',.10));
c.position.set(.42,1.30,5.35);c.lookAt(-.10,1.58,0);
S.render(s,c,{sun:LP.clone().sub(c.position),fog:'#1a0d05',fogI:.6,glow:'#ff8a3a',glowI:.35,gp:14,dens:.05,fall:.2,patch:.8,ex:1.25,bloom:.5,vig:.75,sat:1.05,con:1.12,lift:[.004,.010,.018],grain:.055});window.done=1;

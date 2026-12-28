import {THREE,tex} from './lib.js';
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
export {NOISE};
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1); qs.add(quad); quad.frustumCulled=false;
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const pass=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fs,uniforms:u,depthTest:false,depthWrite:false});
export class Stage{
 constructor(W=innerWidth,H=innerHeight){const r=this.r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(W,H);document.body.append(r.domElement);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;this.W=W;this.H=H;
  const o={type:THREE.HalfFloatType,samples:4}; this.main=new THREE.WebGLRenderTarget(W,H,{...o,depthTexture:new THREE.DepthTexture(W,H,THREE.FloatType)}); this.refl=new THREE.WebGLRenderTarget(W*.75|0,H*.75|0,o); this.refr=new THREE.WebGLRenderTarget(W,H,{...o,samples:4,depthTexture:new THREE.DepthTexture(W,H,THREE.FloatType)});
  this.b=[2,4,8,16,32].map(k=>[0,1].map(()=>new THREE.WebGLRenderTarget(W/k|0,H/k|0,{type:THREE.HalfFloatType}))); this.ray=new THREE.WebGLRenderTarget(W/2|0,H/2|0,{type:THREE.HalfFloatType}); this.out=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType});}
 tick(n){const g=this.r.getContext(),b=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);const t=performance.now();console.log(n,Math.round(t-(this._t??0)));this._t=t;}
 blit(m,t){quad.material=m;this.r.setRenderTarget(t);this.r.render(qs,qc);}
 /** scene, camera, look; water = mesh made by water() */
 render(s,c,L={},water){const r=this.r,D=(rt)=>({dt:{value:rt.depthTexture}});
  if(water){water.visible=false; const p=water.position.y,m=c.clone(); // mirrored camera
   const cp=c.position.clone(),d=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(c.quaternion); m.position.set(cp.x,2*p-cp.y,cp.z); d.y*=-1; up.y*=-1; m.up.copy(up); m.lookAt(m.position.clone().add(d)); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse);
   r.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),-p+.004)]; r.setRenderTarget(this.refl); r.clear(); r.render(s,m); r.clippingPlanes=[]; r.setRenderTarget(this.refr); r.clear(); r.render(s,c); water.visible=true;
   const u=water.material.uniforms; u.tR.value=this.refl.texture;u.tT.value=this.refr.texture;u.tD.value=this.refr.depthTexture;u.mR.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);u.mV.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);u.nf.value.set(c.near,c.far);u.cp.value.copy(c.position);}
  this.tick('load');r.setRenderTarget(this.main); r.clear(); r.render(s,c);r.setRenderTarget(null);this.tick('scene');
  const sun=(L.sun||new THREE.Vector3(0,1,0)).clone(),sp=sun.clone().multiplyScalar(500).add(c.position).project(c),fr=c.getWorldDirection(new THREE.Vector3()); const vis=fr.dot(sun.clone().normalize())>0?1:0;
  const inv=new THREE.Matrix4().multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);
  // 1. air: height fog that glows toward the light
  this.fog??=pass(`${NOISE}
   uniform sampler2D t,dt;uniform mat4 inv;uniform vec3 cp,sd,fc,gc;uniform vec4 fg;uniform float gp,wy;
   void main(){vec4 c=texture2D(t,v);float z=texture2D(dt,v).x;vec4 w=inv*vec4(v*2.-1.,z*2.-1.,1.);w.xyz/=w.w;vec3 d=w.xyz-cp;float l=min(length(d),fg.w);d=normalize(d);
    float a=0.;vec3 q;for(int i=0;i<8;i++){q=cp+d*l*(float(i)+.5)/8.;float n=fbm(q.xz*.35+q.y*.6+vec2(q.x*.1,0.));a+=exp(-max(q.y-wy,0.)*fg.y)*mix(1.,n*2.,fg.z);}a*=l/8.*fg.x;
    float g=pow(max(dot(d,normalize(sd)),0.),gp);float k=1.-exp(-a);gl_FragColor=vec4(mix(c.rgb,fc+gc*g,k),1.);}`,{t:{value:null},dt:{value:null},inv:{value:inv},cp:{value:null},sd:{value:null},fc:{value:null},gc:{value:null},fg:{value:null},gp:{value:8},wy:{value:0}});
  const F=this.fog.uniforms; Object.assign(F.t,{value:this.main.texture});F.dt.value=this.main.depthTexture;F.inv.value=inv;F.cp.value=c.position;F.sd.value=sun;F.fc.value=new THREE.Color(L.fog||'#000').multiplyScalar(L.fogI??1);F.gc.value=new THREE.Color(L.glow||'#000').multiplyScalar(L.glowI??0);F.fg.value=new THREE.Vector4(L.dens??0,L.fall??.3,L.patch??.6,L.maxd??200);F.gp.value=L.gp??8;F.wy.value=L.wy??0; this.blit(this.fog,this.out);
  // 2. shafts from the light
  this.rays??=pass(`uniform sampler2D t,dt;uniform vec2 s;uniform float on;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
   void main(){vec3 a=vec3(0.);vec2 d=(s-v)*on/64.;vec2 p=v+d*h(v*999.);float w=1.;for(int i=0;i<64;i++){float z=texture2D(dt,p).x;vec3 c=texture2D(t,p).rgb;a+=max(c-1.,0.)*step(.99995,z)*w;w*=.968;p+=d;}gl_FragColor=vec4(min(a/64.,vec3(6.)),1.);}`,{t:{value:null},dt:{value:null},s:{value:null},on:{value:1}});
  const R=this.rays.uniforms;R.t.value=this.out.texture;R.dt.value=this.main.depthTexture;R.s.value=new THREE.Vector2(sp.x*.5+.5,sp.y*.5+.5);R.on.value=vis;this.blit(this.rays,this.ray);
  // 3. bloom
  this.bl??=pass(`uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 a=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);vec3 c=texture2D(t,v+d*float(i)).rgb;c=max(c-th,0.);a+=min(c,vec3(30.))*k;w+=k;}gl_FragColor=vec4(a/w,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()},th:{value:0}});
  let src=this.out.texture;this.b.forEach(([a,b],i)=>{const u=this.bl.uniforms;u.th.value=i?0:(L.bt??.9);u.t.value=src;u.d.value.set(1.2/a.width,0);this.blit(this.bl,a);u.th.value=0;u.t.value=a.texture;u.d.value.set(0,1.2/a.height);this.blit(this.bl,b);src=b.texture;});
  // 4. print
  this.fin??=pass(`${NOISE} uniform sampler2D t,b0,b1,b2,b3,b4,ry;uniform float ex,bi,ri,vg,gr,sat,ct,seed,wt;uniform vec3 lift,gain,rc;uniform vec2 px;
   vec3 agx(vec3 c){c=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;return mat3(1.19688,-.0528968,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107)*c;}
   vec3 tap(vec2 q){return texture2D(t,q).rgb;}
   void main(){vec2 q=v-.5;float r2=dot(q,q);vec2 ca=q*r2*.006;vec3 c=vec3(tap(v+ca).r,tap(v).g,tap(v-ca).b);
    vec3 b=texture2D(b0,v).rgb*.35+texture2D(b1,v).rgb*.3+texture2D(b2,v).rgb*.3+texture2D(b3,v).rgb*.35+texture2D(b4,v).rgb*.4;c+=b*bi+texture2D(ry,v).rgb*ri*rc;
    c*=ex*(1.-vg*smoothstep(.08,.62,r2));c=agx(c);c=clamp(c,0.,1.);c=pow(c,vec3(ct));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=c*gain+lift*(1.-c);
    float g=(h21(v*px+seed)+h21(v*px+seed+7.7)-1.)*.6+(vn(v*px*.55+seed*3.)-.5)*.5;c+=g*gr*(1.-abs(l*2.-1.)*.55);gl_FragColor=vec4(c,1.);}`,Object.fromEntries(['t','b0','b1','b2','b3','b4','ry','ex','bi','ri','vg','gr','sat','ct','seed','lift','gain','rc','px','wt'].map(k=>[k,{value:null}])));
  const U=this.fin.uniforms;U.t.value=this.out.texture;this.b.forEach((x,i)=>U['b'+i].value=x[1].texture);U.ry.value=this.ray.texture;Object.assign(U.ex,{value:L.ex??1});U.bi.value=L.bloom??.5;U.ri.value=L.rays??0;U.vg.value=L.vig??.5;U.gr.value=L.grain??.05;U.sat.value=L.sat??1.1;U.ct.value=L.con??1.15;U.seed.value=L.seed??1;U.lift.value=new THREE.Vector3(...(L.lift??[0,0,0]));U.gain.value=new THREE.Vector3(...(L.gain??[1,1,1]));U.rc.value=new THREE.Color(L.rayc||'#fff');U.px.value=new THREE.Vector2(this.W,this.H);this.blit(this.fin,null);this.tick('post');}
}
export const sky=({zen,hor,sun,sunc,sunI=20,size=.02,glow=6,halo=1,stars=0,cloud=0})=>{const m=new THREE.Mesh(new THREE.SphereGeometry(800,48,32),new THREE.ShaderMaterial({side:1,depthWrite:false,uniforms:{z:{value:new THREE.Color(zen)},h:{value:new THREE.Color(hor)},s:{value:sun.clone().normalize()},c:{value:new THREE.Color(sunc)},k:{value:new THREE.Vector4(sunI,size,glow,halo)},st:{value:stars},cl:{value:cloud}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999999;}',fragmentShader:`${NOISE} varying vec3 d;uniform vec3 z,h,s,c;uniform vec4 k;uniform float st,cl;void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 o=mix(h,z,pow(1.-exp(-y*4.5),1.));float a=max(dot(v,s),0.);o+=c*(pow(a,k.z)*.35*k.w+pow(a,k.z*12.)*.8*k.w);float n=fbm(v.xz/(y+.18)*1.4+vec2(0.,v.y*3.));o=mix(o,o*.45+c*pow(a,4.)*.5,cl*smoothstep(.45,.75,n));o+=c*k.x*smoothstep(cos(k.y),cos(k.y*.86),a);if(st>0.){vec2 q=v.xz/(v.y+.3)*90.;float r=h21(floor(q));o+=st*step(.985,r)*smoothstep(.35,.0,length(fract(q)-.5))*y;}gl_FragColor=vec4(o,1.);}`}));m.frustumCulled=false;m.renderOrder=-10;return m;};
/** river surface */
export const water=({w=400,d=400,amp=1,scale=1,t=0,deep='#04100e',shallow='#1d3a30',clear=1,sun,sunc='#fff',sunI=40,rings=[],flow=[.1,.3],seg=2,rough=.02})=>{const R=Array.from({length:8},(_,i)=>rings[i]?new THREE.Vector4(...rings[i]):new THREE.Vector4(0,0,-1,0));
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d,seg,seg).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:false,uniforms:{tR:{value:null},tT:{value:null},tD:{value:null},mR:{value:new THREE.Matrix4()},mV:{value:new THREE.Matrix4()},nf:{value:new THREE.Vector2()},cp:{value:new THREE.Vector3()},t:{value:t},amp:{value:amp},sc:{value:scale},dp:{value:new THREE.Color(deep)},sh:{value:new THREE.Color(shallow)},cl:{value:clear},s:{value:sun.clone().normalize()},c:{value:new THREE.Color(sunc)},si:{value:sunI},rg:{value:R},fl:{value:new THREE.Vector2(...flow)},ro:{value:rough},far:{value:0},rain:{value:0}},
 vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`${NOISE} varying vec3 p;uniform sampler2D tR,tT,tD;uniform mat4 mR,mV;uniform vec2 nf,fl;uniform vec3 cp,dp,sh,s,c;uniform float t,amp,sc,cl,si,ro,far,rain;uniform vec4 rg[8];
 float H(vec2 q){float h=0.;vec2 r=q*sc+fl*t;h+=.055*(fbm(r*.55+vec2(0.,t*.12))-.5);h+=.030*(1.-abs(fbm(r*1.7-vec2(t*.2,0.))*2.-1.));h+=.010*(fbm(r*5.3+vec2(t*.5,-t*.3))-.5);h*=amp;if(rain>0.){vec2 c=floor(q*7.);for(int k=0;k<2;k++){vec2 o=vec2(h21(c+float(k)*31.),h21(c+9.+float(k)*17.));float a=fract(t*1.6+o.x*7.+o.y*3.);float d=length(fract(q*7.)-.2-.6*o);h+=rain*.0022*sin((d-a*.5)*60.)*exp(-pow((d-a*.45)*12.,2.))*(1.-a);}}
  for(int i=0;i<8;i++){vec4 g=rg[i];if(g.z<=0.)continue;float d=length(q-g.xy),f=g.z*.95;float e=exp(-pow((d-f*.7)/(.10+.28*g.z),2.))*exp(-g.z*.8);h+=g.w*e*sin((d-f)*26.)*.03;}return h;}
 float lin(float z){z=z*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
 void main(){vec3 v=normalize(cp-p);float D=length(cp-p);float e=.004+D*.0012;float h=H(p.xz);vec3 n=normalize(vec3(h-H(p.xz+vec2(e,0.)),e,h-H(p.xz+vec2(0.,e))));float at=1./(1.+D*D*.0006);n=normalize(mix(vec3(0.,1.,0.),n,at));
  if(dot(n,v)<.02)n=normalize(n+v*.05);float F=.02+.98*pow(1.-max(dot(n,v),0.),5.);
  vec4 r=mR*vec4(p,1.);vec2 ru=r.xy/r.w*.5+.5;vec2 dn=n.xz;ru+=dn*vec2(.16,.34)*clamp(6./D,.15,1.);vec3 R=vec3(0.);for(int i=0;i<4;i++)R+=texture2D(tR,clamp(ru+vec2(0.,(float(i)-1.5)*ro),.002,.998)).rgb;R*=.25;
  vec4 q=mV*vec4(p,1.);vec2 tu=q.xy/q.w*.5+.5;float me=q.w;vec2 to=tu+dn*.10*clamp(3./D,.1,1.);float z=lin(texture2D(tD,to).x);if(z<me)to=tu,z=lin(texture2D(tD,tu).x);float dd=mix(max(z-me,0.),30.,far);
  vec3 T=texture2D(tT,to).rgb;vec3 ab=exp(-dd*vec3(2.1,1.15,1.3)/cl);T=T*ab*.92+mix(sh,dp,1.-exp(-dd*1.2/cl))*(1.-ab.g);
  vec3 hv=normalize(v+s);float sp=pow(max(dot(n,hv),0.),900.)*si+pow(max(dot(n,hv),0.),140.)*si*.05;gl_FragColor=vec4(mix(T,R,F)+c*sp*(.25+F),1.);}`}));return m;};
/** poster sheet. f(u,v)->[x,y,z] with u,v in -.5..5 */
export const sheet=async(n,f,{seg=[40,54],w=.75,h=1,glow=0,wet=0,emis=0}={})=>{const g=new THREE.PlaneGeometry(1,1,...seg),p=g.attributes.position;for(let i=0;i<p.count;i++){const [x,y,z]=f(p.getX(i),p.getY(i),w,h);p.setXYZ(i,x,y,z);}g.computeVertexNormals();const map=await tex(`posters/p${n}.png`);
 const m=new THREE.MeshStandardMaterial({map,side:2,roughness:wet?(wet===2?.55:.34):.72,normalMap:await tex('pbr/wall-plaster-002/Wall_Plaster_002_Normal.jpg',false),normalScale:new THREE.Vector2(.18,.18)});
 m.onBeforeCompile=s=>{s.uniforms.glw={value:glow};s.fragmentShader='uniform float glw;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 mp=texture2D(map,vMapUv);if(!gl_FrontFacing)mp.rgb=mix(vec3(.60,.52,.41),mp.rgb*.55+.12,.30);diffuseColor.rgb*=mp.rgb;`).replace('#include <opaque_fragment>',`outgoingLight+=texture2D(map,vMapUv).rgb*vec3(1.,.72,.45)*glw;
 #include <opaque_fragment>`)};
 const me=new THREE.Mesh(g,m);me.castShadow=me.receiveShadow=true;return me;};
export const pbr=async(dir,pre,rep,o={})=>{const f=async(k,c)=>{const t=(await tex(`pbr/${dir}/${pre}_${k}`,c)).clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.needsUpdate=true;return t};const lc=dir==='canyon-rock-002';return new THREE.MeshStandardMaterial({map:await f(lc?'basecolor.jpg':'BaseColor.jpg',true),normalMap:await f(lc?'normal.jpg':'Normal.jpg',false),roughnessMap:await f(lc?'roughness.jpg':'Roughness.jpg',false),...o});};
export const rnd=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647});
export const vn=(()=>{const h=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),w=g*g*(3-2*g);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-w)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*w}})();
export const fbm=(x,y,o=5)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*vn(x,y);[x,y]=[x*1.6+y*1.2+3.1,-x*1.2+y*1.6+3.1];a*=.5}return s};

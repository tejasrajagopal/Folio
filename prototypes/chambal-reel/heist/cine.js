// moving-picture version of engine.js: several moments averaged per frame (motion blur + clean edges), water, air, print
import {THREE,tex} from './lib.js';import {pass,NOISE} from './engine.js';
const N3=NOISE.replace('for(int i=0;i<6;i++)','for(int i=0;i<4;i++)');
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);qs.add(quad);quad.frustumCulled=false;
const HF={type:THREE.HalfFloatType};
export class Cine{
 constructor(W,H,sub=4){const r=this.r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(W,H);document.body.append(r.domElement);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;r.autoClear=false;this.W=W;this.H=H;this.sub=sub;
  const D=()=>new THREE.DepthTexture(W,H,THREE.FloatType);this.main=new THREE.WebGLRenderTarget(W,H,{...HF,depthTexture:D()});this.refl=new THREE.WebGLRenderTarget(W/2|0,H/2|0,{...HF,samples:4});this.refr=new THREE.WebGLRenderTarget(W,H,{...HF,depthTexture:D()});this.out=new THREE.WebGLRenderTarget(W,H,{...HF,depthBuffer:false});this.ray=new THREE.WebGLRenderTarget(W/2|0,H/2|0,HF);
  this.b=[2,4,8,16,32].map(k=>[0,1].map(()=>new THREE.WebGLRenderTarget(W/k|0,H/k|0,HF)));}
 blit(m,t,clear=true){quad.material=m;this.r.setRenderTarget(t);if(clear)this.r.clear();this.r.render(qs,qc);}
 /** set(t): puts the scene at time t (seconds) */
 frame(s,c,L,water,set,t,shutter){const r=this.r,S=this.sub;set(t);r.shadowMap.needsUpdate=true;
  if(water){water.visible=false;const p=water.position.y,m=this.mc??=c.clone();const cp=c.position,d=new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(c.quaternion);m.position.set(cp.x,2*p-cp.y,cp.z);d.y*=-1;up.y*=-1;m.up.copy(up);m.lookAt(m.position.clone().add(d));m.updateMatrixWorld();m.projectionMatrix.copy(c.projectionMatrix);m.projectionMatrixInverse.copy(c.projectionMatrixInverse);
   if(cp.y>p){r.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),-p+.002)];r.setRenderTarget(this.refl);r.clear();r.render(s,m);r.clippingPlanes=[];}
   if(!water.far_){r.setRenderTarget(this.refr);r.clear();r.render(s,c);}
   water.visible=true;const u=water.material.uniforms;u.tR.value=this.refl.texture;u.tT.value=this.refr.texture;u.tD.value=this.refr.depthTexture;u.mR.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);u.mV.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);u.nf.value.set(c.near,c.far);u.cp.value.copy(c.position);u.far.value=water.far_?1:0;}
  this.fog??=pass(`${N3}
   uniform sampler2D t,dt;uniform float sj;float pc(uvec3 q){q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;return float(q.x>>8u)/16777216.;}uniform mat4 inv;uniform vec3 cp,sd,fc,gc,dr;uniform vec4 fg;uniform float gp,wy,wt,cap;
   void main(){vec4 c=texture2D(t,v);float z=texture2D(dt,v).x;vec4 w=inv*vec4(v*2.-1.,z*2.-1.,1.);w.xyz/=w.w;vec3 d=w.xyz-cp;float l=min(length(d),fg.w);d=normalize(d);float a=0.;float j=pc(uvec3(gl_FragCoord.xy,uint(sj)));
    for(int i=0;i<6;i++){vec3 q=cp+d*l*(float(i)+j)/6.;vec3 k=q+dr;float n=fg.z>0.?fbm(k.xz*.35+k.y*.6+vec2(k.x*.1,0.)):.5;a+=exp(-max(q.y-wy,0.)*fg.y)*mix(1.,n*2.,fg.z);}a*=l/6.*fg.x;
    float g=pow(max(dot(d,normalize(sd)),0.),gp);float k=1.-exp(-a);gl_FragColor=vec4(min(mix(c.rgb,fc+gc*g,k),vec3(cap))*wt,wt);}`,Object.fromEntries(['t','dt','inv','cp','sd','fc','gc','fg','gp','wy','wt','dr','cap','sj'].map(k=>[k,{value:null}])));
  Object.assign(this.fog,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,transparent:true});
  const F=this.fog.uniforms,sun=L.sun;r.setRenderTarget(this.out);r.setClearColor(0,0);r.clear();
  for(let j=0;j<S;j++){const tj=t+((j+.5)/S-.5)*shutter;set(tj);const jx=((j*.7548+.13)%1)-.5,jy=((j*.5698+.31)%1)-.5;c.setViewOffset(this.W,this.H,jx,jy,this.W,this.H);c.updateMatrixWorld();
   r.setRenderTarget(this.main);r.clear();r.render(s,c);
   F.t.value=this.main.texture;F.dt.value=this.main.depthTexture;F.inv.value=new THREE.Matrix4().multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);F.cp.value=c.position;F.sd.value=sun;F.fc.value=new THREE.Color(L.fog).multiplyScalar(L.fogI);F.gc.value=new THREE.Color(L.glow).multiplyScalar(L.glowI);F.fg.value=new THREE.Vector4(L.dens,L.fall??.3,L.patch??.6,L.maxd??200);F.gp.value=L.gp??8;F.wy.value=L.wy??0;F.wt.value=1/S;F.sj.value=Math.round(t*30)*S+j+1;F.cap.value=60;F.dr.value=new THREE.Vector3(tj*.5,tj*.05,-tj*.25);this.blit(this.fog,this.out,false);}
  c.clearViewOffset();c.updateMatrixWorld();
  const sp=sun.clone().normalize().multiplyScalar(500).add(c.position).project(c),vis=c.getWorldDirection(new THREE.Vector3()).dot(sun)>0?1:0;
  this.rays??=pass(`uniform sampler2D t,dt;uniform vec2 s;uniform float on;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
   void main(){vec3 a=vec3(0.);vec2 d=(s-v)*on/48.;vec2 p=v+d*h(fract(v*37.7)*3.1);float w=1.;for(int i=0;i<48;i++){float z=texture2D(dt,p).x;vec3 c=texture2D(t,p).rgb;a+=max(c-.8,0.)*step(.9999,z)*w;w*=.96;p+=d;}gl_FragColor=vec4(min(a/48.,vec3(6.)),1.);}`,{t:{value:null},dt:{value:null},s:{value:null},on:{value:1}});
  const R=this.rays.uniforms;R.t.value=this.out.texture;R.dt.value=this.main.depthTexture;R.s.value=new THREE.Vector2(sp.x*.5+.5,sp.y*.5+.5);R.on.value=vis*(L.rays?1:0);this.blit(this.rays,this.ray);
  this.bl??=pass(`uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 a=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)/11.);vec3 c=texture2D(t,v+d*float(i)).rgb;c=max(c-th,0.);a+=min(c,vec3(30.))*k;w+=k;}gl_FragColor=vec4(a/w,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()},th:{value:0}});
  let src=this.out.texture;this.b.forEach(([a,b],i)=>{const u=this.bl.uniforms;u.th.value=i?0:(L.bt??.9);u.t.value=src;u.d.value.set(1.3/a.width,0);this.blit(this.bl,a);u.th.value=0;u.t.value=a.texture;u.d.value.set(0,1.3/a.height);this.blit(this.bl,b);src=b.texture;});
  this.fin??=pass(`${N3} uniform sampler2D t,b0,b1,b2,b3,b4,ry,f0;uniform float ex,bi,ri,vg,gr,sat,ct,seed,mono,fk,fade;uniform vec3 lift,gain,rc;uniform vec2 px;
   float pc(uvec3 q){q=q*1664525u+1013904223u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;return float(q.x>>8u)/16777216.;}
   vec3 agx(vec3 c){c=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;return mat3(1.19688,-.0528968,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107)*c;}
   vec3 tap(vec2 q){return texture2D(t,q).rgb;}
   void main(){vec2 q=v-.5;float r2=dot(q,q);vec2 ca=q*r2*.005;vec3 c=vec3(tap(v+ca).r,tap(v).g,tap(v-ca).b);
    vec3 b=texture2D(b0,v).rgb*.35+texture2D(b1,v).rgb*.3+texture2D(b2,v).rgb*.3+texture2D(b3,v).rgb*.35+texture2D(b4,v).rgb*.4;c+=b*bi+texture2D(ry,v).rgb*ri*rc;
    c*=ex*(1.-vg*smoothstep(.08,.62,r2));c=agx(c);c=clamp(c,0.,1.);c=pow(c,vec3(ct));float l=dot(c,vec3(.2126,.7152,.0722));float red=smoothstep(.05,.26,c.r-max(c.g,c.b)*1.12)*mono*(1.-smoothstep(.03,.10,c.g-c.b));float bw=dot(c,vec3(.34,.5,.16));c=mix(mix(vec3(l),c,sat),mix(vec3(bw),c*1.08,red),step(.001,mono));c=c*mix(gain,vec3(1.),smoothstep(.55,.95,l))+lift*(1.-c);
    c*=fade;c=mix(c,texture2D(f0,v).rgb,fk);
    uvec2 gp=uvec2(gl_FragCoord.xy);uint sd=uint(seed*100.);vec2 gq=gl_FragCoord.xy*.5;uvec2 gi=uvec2(gq);vec2 gf=fract(gq);gf=gf*gf*(3.-2.*gf);float g=(pc(uvec3(gp,sd))+pc(uvec3(gp,sd+7u))-1.)*.5+(mix(mix(pc(uvec3(gi,sd+3u)),pc(uvec3(gi+uvec2(1u,0u),sd+3u)),gf.x),mix(pc(uvec3(gi+uvec2(0u,1u),sd+3u)),pc(uvec3(gi+uvec2(1u,1u),sd+3u)),gf.x),gf.y)-.5)*.55;c+=g*gr*(1.-abs(l*2.-1.)*.55)*(1.-fk)*(.25+.75*fade);gl_FragColor=vec4(c,1.);}`,Object.fromEntries(['t','b0','b1','b2','b3','b4','ry','f0','ex','bi','ri','vg','gr','sat','ct','seed','lift','gain','rc','px','mono','fk','fade'].map(k=>[k,{value:null}])));
  const U=this.fin.uniforms;U.t.value=this.out.texture;this.b.forEach((x,i)=>U['b'+i].value=x[1].texture);U.ry.value=this.ray.texture;U.f0.value=this.f0??null;U.fk.value=L.fk??0;U.fade.value=L.fade??1;U.ex.value=L.ex;U.bi.value=L.bloom??.5;U.ri.value=L.rays??0;U.vg.value=L.vig??.5;U.gr.value=L.grain??.045;U.sat.value=L.sat??1.1;U.ct.value=L.con??1.15;U.mono.value=L.mono??0;U.seed.value=(Math.round(t*30)*13.37)%97;U.lift.value=new THREE.Vector3(...(L.lift??[0,0,0]));U.gain.value=new THREE.Vector3(...(L.gain??[1,1,1]));U.rc.value=new THREE.Color(L.rayc||'#fff');U.px.value=new THREE.Vector2(this.W,this.H);this.blit(this.fin,null);}
}

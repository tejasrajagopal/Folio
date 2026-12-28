import {THREE,tex} from './lib.js';import {man as _m} from './man.js';
export const bin=async u=>{const b=await(await fetch(u)).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),a={};for(const k in h.arr){const [o,s,d]=h.arr[k],l=s.reduce((x,y)=>x*y,1);a[k]=Object.assign(new (d==='f'?Float32Array:Uint32Array)(b,4+n+o,l),{shape:s})}return{h,a}};
const cache={};const T=(u,c=true)=>cache[u+c]??=tex(u,c);
/** light that comes through or round the edge of a thing when the sun is behind it */
export const back=(m,{thru=0,rim=0,mapped=false,pre}={})=>{m.onBeforeCompile=s=>{pre?.(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
#if NUM_DIR_LIGHTS > 0
 {vec3 Lb=directionalLights[0].direction,Vb=normalize(vViewPosition),Nb=normal;float ba=max(dot(-Vb,Lb),0.);
 outgoingLight+=directionalLights[0].color*(${thru.toFixed(3)}*max(dot(-Nb,Lb),0.)*diffuseColor.rgb*vec3(1.,.82,.66)+${rim.toFixed(3)}*pow(1.-clamp(dot(Nb,Vb),0.,1.),3.)*smoothstep(-.35,.5,dot(Nb,Lb))*(.25+.75*ba)*(diffuseColor.rgb*.8+.12));}
#endif
#include <opaque_fragment>`)};m.customProgramCacheKey=()=>JSON.stringify([thru,rim,mapped,pre?.toString()]);return m};
export class Actor{
 static async make(url,look={}){const A=new Actor(),{h,a}=await bin(url),{turban='#7a1712',scarf='#c9b490',top='#fff',legs='#8a8375',skin='skin_middleage_african_male.jpg'}=look;A.g=new THREE.Group();A.p=[];
  for(let i=0;i<h.parts.length;i++){const {id,mat:q}=h.parts[i],g=new THREE.BufferGeometry(),n=a['p'+i].length/3;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('uv',new THREE.BufferAttribute(a['u'+i],2));g.setIndex(new THREE.BufferAttribute(a['i'+i],1));
   const m=new THREE.MeshStandardMaterial({roughness:.92,side:2});let pre=null;
   if(id==='skin'){m.map=await T('tex/'+skin);m.roughness=.52;m.color.set('#c79a80')}else if(id==='turban'||id==='scarf')m.color.set(id==='turban'?turban:scarf);else if(id==='high-poly'){m.map=await T('tex/eyes_darkbrown.png');m.roughness=.12;m.alphaTest=.5}
   else{m.map=await T('tex/'+q.diffuse);if(q.normal)m.normalMap=await T('tex/'+q.normal,false);if(q.alpha&&q.alpha!=='opaque')m.alphaTest=.4;if(/shoes/.test(id))m.color.set('#3a2a1e');else if(!/eyebrow/.test(id)){m.color.set(top);const L=new THREE.Color(legs).toArray().map(x=>x.toFixed(3));pre=new Function('s',`s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\\nfloat l_=dot(diffuseColor.rgb,vec3(.3,.6,.1));float b_=smoothstep(.0,.06,diffuseColor.b-diffuseColor.r*1.02);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${L})*(.35+l_*1.6),b_);')`)}}
   back(m,{rim:id==='high-poly'?0:.35,thru:/turban|scarf/.test(id)?.10:0,pre});const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.castShadow=me.receiveShadow=true;A.g.add(me);A.p.push({g,P:a['p'+i],N:a['n'+i],K:a['k'+i],W:a['w'+i],n})}return A}
 set(F,nb,f){const mx=F.shape[0]-1;f=Math.min(Math.max(f,0),mx);const i=Math.min(Math.floor(f),mx-1),a=f-i,z=nb*12,M=this.M??=new Float32Array(z),o=i*z;for(let j=0;j<z;j++)M[j]=F[o+j]*(1-a)+F[o+z+j]*a;
  for(const {g,P,N,K,W,n} of this.p){const p=g.attributes.position.array,q=g.attributes.normal.array;for(let v=0;v<n;v++){const k=v*3,w=v*4;let a0=0,a1=0,a2=0,a3=0,b0=0,b1=0,b2=0,b3=0,c0=0,c1=0,c2=0,c3=0;for(let e=0;e<4;e++){const s=W[w+e];if(s<1e-4)continue;const m=K[w+e]*12;a0+=s*M[m];a1+=s*M[m+1];a2+=s*M[m+2];a3+=s*M[m+3];b0+=s*M[m+4];b1+=s*M[m+5];b2+=s*M[m+6];b3+=s*M[m+7];c0+=s*M[m+8];c1+=s*M[m+9];c2+=s*M[m+10];c3+=s*M[m+11]}
    const x=P[k],y=P[k+1],Z=P[k+2],X=N[k],Y=N[k+1],V=N[k+2];p[k]=a0*x+a1*y+a2*Z+a3;p[k+1]=b0*x+b1*y+b2*Z+b3;p[k+2]=c0*x+c1*y+c2*Z+c3;q[k]=a0*X+a1*Y+a2*V;q[k+1]=b0*X+b1*Y+b2*V;q[k+2]=c0*X+c1*Y+c2*V}
   g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true}}}
/** simulated sheet, 16x21 points smoothed up to a fine grid */
const U=3;
export class Paper{
 constructor(mat,nu=16,nv=21){this.nu=nu;this.nv=nv;const A=this.A=(nu-1)*U+1,B=this.B=(nv-1)*U+1,g=this.g=new THREE.PlaneGeometry(1,1,A-1,B-1);g.attributes.position.setUsage(THREE.DynamicDrawUsage);this.m=new THREE.Mesh(g,mat);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true;this.c=new Float32Array(nu*nv*3);this.h=new Float32Array(A*nv*3)}
 static w(t){const a=t*t,b=a*t;return[-.5*b+a-.5*t,1.5*b-2.5*a+1,-1.5*b+2*a+.5*t,.5*b-.5*a]}
 set(F,f,fix){const {nu,nv,A,B,c,h}=this,z=nu*nv*3,mx=F.shape[0]-1;f=Math.min(Math.max(f,0),mx);const i=Math.min(Math.floor(f),mx-1),a=f-i,o=i*z;for(let j=0;j<z;j++)c[j]=F[o+j]*(1-a)+F[o+z+j]*a;fix?.(c,nu,nv);
  const get=(s,S,n,st,k,d)=>k<0?2*s[S+d]-s[S+st+d]:k>=n?2*s[S+(n-1)*st+d]-s[S+(n-2)*st+d]:s[S+k*st+d];
  for(let v=0;v<nv;v++)for(let x=0;x<A;x++){const k=Math.min(Math.floor(x/U),nu-2),w=Paper.w(x/U-k),S=v*nu*3;for(let d=0;d<3;d++)h[(v*A+x)*3+d]=w[0]*get(c,S,nu,3,k-1,d)+w[1]*get(c,S,nu,3,k,d)+w[2]*get(c,S,nu,3,k+1,d)+w[3]*get(c,S,nu,3,k+2,d)}
  const p=this.g.attributes.position.array;for(let y=0;y<B;y++){const k=Math.min(Math.floor(y/U),nv-2),w=Paper.w(y/U-k);for(let x=0;x<A;x++)for(let d=0;d<3;d++){const S=x*3;p[(y*A+x)*3+d]=w[0]*get(h,S,nv,A*3,k-1,d)+w[1]*get(h,S,nv,A*3,k,d)+w[2]*get(h,S,nv,A*3,k+1,d)+w[3]*get(h,S,nv,A*3,k+2,d)}}
  this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals()}}
export const posterMat=async(n,{wet=0,thru=.55,pre}={})=>{const m=new THREE.MeshStandardMaterial({map:await T(`posters/p${n}.png`),side:2,roughness:wet?.95:.9,normalMap:await T('pbr/wall-plaster-002/Wall_Plaster_002_Normal.jpg',false),normalScale:new THREE.Vector2(wet?.06:.16,wet?.06:.16)});
 const b=new Function('s',`s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 mp=texture2D(map,vMapUv);if(!gl_FrontFacing)mp.rgb=mix(vec3(.60,.53,.43),mp.rgb*.55+.12,.30);diffuseColor.rgb*=mp.rgb;');${pre??''}`);return back(m,{thru,pre:b})};
export const cloth=c=>back(new THREE.MeshStandardMaterial({color:c,side:2,roughness:.95}),{thru:.35,rim:.3});

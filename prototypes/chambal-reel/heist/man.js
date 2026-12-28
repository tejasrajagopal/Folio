import {THREE,tex,load} from './lib.js';
const cache={}; const T=(u,c=true)=>cache[u+c]??=tex(u,c);
/** a dressed figure. look: colours of cloth */
export const man=async(file,{turban='#7a1712',scarf='#c9b490',top='#ffffff',legs='#8a8375',skin='skin_middleage_african_male.jpg'}={})=>{
 const m=await load(`m/${file}.bin`),G=new THREE.Group();
 for(const k in m){const q=m[k].mat,mt=new THREE.MeshStandardMaterial({roughness:.9});
  if(k==='skin'){mt.map=await T('tex/'+skin);mt.roughness=.5;mt.color.set('#c79a80');mt.side=2}
  else if(k==='turban'||k==='scarf'){mt.color.set(k==='turban'?turban:scarf);mt.side=2;mt.roughness=.95}
  else if(k==='high-poly'){mt.map=await T('tex/eyes_darkbrown.png');mt.roughness=.12;mt.alphaTest=.5}
  else{mt.side=2;const cl=/shoes/.test(k); mt.map=await T('tex/'+q.diffuse); if(q.normal)mt.normalMap=await T('tex/'+q.normal,false); if(q.alpha&&q.alpha!=='opaque')mt.alphaTest=.4; if(cl)mt.color.set('#3a2a1e');
   else if(!/eyebrow/.test(k)){mt.color.set(top); mt.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1)); float b_=smoothstep(.0,.06,diffuseColor.b-diffuseColor.r*1.02); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${new THREE.Color(legs).toArray().map(x=>x.toFixed(3))})*(.35+l_*1.6),b_);`)}}}
  const me=new THREE.Mesh(m[k].g,mt); me.name=k; me.castShadow=me.receiveShadow=true; G.add(me);} return G};

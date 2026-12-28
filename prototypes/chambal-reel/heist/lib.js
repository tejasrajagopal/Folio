import * as THREE from 'three';
export {THREE};
export const tl=new THREE.TextureLoader(); export const tex=async(u,srgb=true,rep)=>{const t=await tl.loadAsync(u); if(srgb)t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);} return t};
export const load=async(u)=>{const b=await (await fetch(u)).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,out={};
 for(const e of h){const g=new THREE.BufferGeometry(),f=(k,s)=>g.setAttribute(s,new THREE.BufferAttribute(new Float32Array(b,o+e[k][0],e[k][1]),k==='u'?2:3)); f('p','position');f('n','normal');f('u','uv'); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b,o+e.i[0],e.i[1]),1)); out[e.id]={g,mat:e.mat};} return out};

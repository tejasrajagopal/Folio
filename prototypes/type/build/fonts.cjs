// Writes the finished variable fonts with the same engine the editor uses: node build/fonts.cjs  → fonts/*.ttf
const fs=require('fs'),path=require('path'),R=path.dirname(__dirname),E=require('../engine.js');
fs.mkdirSync(R+'/fonts',{recursive:true});
const out={serif:'FolioGlyphic',sans:'FolioSans',mono:'FolioMono'};
for(const id in out){ const F=JSON.parse(fs.readFileSync(`${R}/src/${id}.json`)),b=Buffer.from(F.base,'base64'); const t=Date.now(),f=E.build(F,b); fs.writeFileSync(`${R}/fonts/${out[id]}[RING,wght].ttf`,f); console.log(out[id],f.length,'bytes',Date.now()-t,'ms'); }

// The stage: takes up to five live posters as textures and bends them with one shader.
// Each output frame averages several slightly shifted moments, which gives clean edges and real motion blur.
export const SW = 1080, SH = 1920;
export const MODE = {flat: 0, clamp: 1, fan: 2, twist: 3, tunnel: 4, lines: 5, shock: 6, rings: 7, slats: 8, cards: 9, silk: 10} as const;
export type Look = {
  mode: keyof typeof MODE; a: number; b?: number;
  /** poster rectangle: centre and size */ rect: number[];
  /** visible window; anything between it and the poster is the poster's own edge, stretched */ vis: number[];
  u?: number[]; cards?: number[][]; wall?: number[];
};
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D T0,T1,T2,T3,T4;
uniform int uMode,uA,uB; uniform vec4 uRect,uVis; uniform vec3 uWall; uniform vec2 uJit;
uniform float u[16]; uniform vec4 R; uniform float R5; uniform vec4 uC[5]; uniform vec2 uCw[5];
out vec4 o;
const vec2 S=vec2(${SW}.,${SH}.); const float PI=3.14159265;
vec3 tx(int i,vec2 q,float l){ q.y=(q.y+1./6.)*.75; l=max(0.,l-(i==0?R.x:i==1?R.y:i==2?R.z:i==3?R.w:R5)); q=clamp(q,vec2(.0007),vec2(.9993));
  if(i==0)return textureLod(T0,q,l).rgb; if(i==1)return textureLod(T1,q,l).rgb; if(i==2)return textureLod(T2,q,l).rgb; if(i==3)return textureLod(T3,q,l).rgb; return textureLod(T4,q,l).rgb; }
float lodOf(float w){ return max(0.,log2(1080./max(w,1.))-.35); }
float inBox(vec2 p,vec4 b){ return (p.x>=b.x&&p.y>=b.y&&p.x<b.z&&p.y<b.w)?1.:0.; }
vec3 wallAt(vec2 p){ // black room, with a low grey pool of light behind the posters so dark ones keep their edge
  vec2 d=(p-vec2(540.,850.))/vec2(640.,820.); return uWall+(uWall.r<.1?.105*exp(-dot(d,d)*1.25):0.); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 at(vec2 p){
  vec2 q=(p-uRect.xy)/uRect.zw+.5; float L=lodOf(uRect.z);
  if(uMode==3){ // twist: every row of the poster is turned by its own amount
    float y=(p.y-uRect.y)/uRect.w; if(p.y<uVis.y||p.y>=uVis.w) return wallAt(p);
    float a=u[0]+u[1]*y+u[2]*y*y*y, c=cos(a), s=sin(a), X=(p.x-uRect.x)/uRect.z, D=2.6;
    float x=X*D/(D*c-X*s); if(abs(x)>.5||abs(c)<.002) return wallAt(p);
    float sh=1.-.34*abs(s); return tx(c>0.?uA:uB,vec2(c>0.?x+.5:.5-x,q.y),L+max(0.,-log2(abs(c)+.02))*.5)*sh; }
  if(uMode==9){ vec3 col=wallAt(p); float best=1e9; // cards in space
    for(int i=0;i<5;i++){ vec4 k=uC[i]; float w=uCw[i].x; if(w<=0.)continue; float c=cos(k.w),s=sin(k.w),F=2600.;
      vec2 r=(p-S*.5)/F; // ray (r,1) from z=-F
      float fr=k.x*s+(k.z+F)*c; if(fr<=0.)continue; float t=fr/(r.x*s+c); vec3 h=vec3(r*t,t-F); vec3 e=h-k.xyz; vec2 g=vec2(e.x*c-e.z*s,e.y); vec2 m=g/vec2(w,w*4./3.)+.5;
      if(t>0.&&t<best&&m.x>=0.&&m.x<=1.&&m.y>=0.&&m.y<=1.){ best=t; col=tx(i,m,lodOf(w*abs(c)*F/t))*(1.-uCw[i].y); } }
    return col; }
  if(uMode==4){ // tunnel: the poster's own card opens onto the next poster
    vec4 K=vec4(u[1],u[2]+(u[4]-u[3])*.5,u[3],u[3]); float cut=u[4]/u[3]; vec2 fx=K.xy/(1.-K.zw); float z=u[0]; int N=int(u[5]);
    vec2 g=(p-uRect.xy)/uRect.zw+.5; g=fx+(g-fx)*pow(K.zw,vec2(z)); float w=uRect.z*pow(1./K.z,z);
    if(g.x<0.||g.y<0.||g.x>1.||g.y>1.) return wallAt(p);
    for(int i=0;i<N;i++){ vec2 h=(g-K.xy)/K.zw; float op=i==0?u[6]:1.; if(h.x<0.||h.x>1.||abs(h.y-.5)>.5*op*cut) return tx(uA,g,lodOf(w)); g=h; w*=K.z; }
    return tx(uB,g,lodOf(w)); }
  if(inBox(p,uVis)<.5) return wallAt(p);
  if(uMode==0) return tx(uA,q,L);
  vec2 px=(q-.5)*vec2(3.,4.); // square units
  if(uMode==1){ // clamp: one line of the poster, stretched; opens out from that line
    vec2 n=vec2(cos(u[0]),sin(u[0])); float d=dot(px,n), c=clamp(d,u[1]-u[2],u[1]+u[2]); return tx(uA,(px+n*(c-d))/vec2(3.,4.)+.5,L); }
  if(uMode==2){ // fan: one spoke, swept into circles; opens like a fan
    float r=length(px), a=atan(px.y,px.x)-u[1]; a=mod(a+PI,2.*PI)-PI; a=u[1]+clamp(a,-u[2],u[2]); return tx(uA,vec2(cos(a),sin(a))*r/vec2(3.,4.)+.5,L); }
  if(uMode==5){ // lines: the picture re-engraved with straight strokes that swell with its light
    float s=u[0], c0=cos(u[1]), s0=sin(u[1]); vec2 r=vec2(c0*p.x+s0*p.y,-s0*p.x+c0*p.y); float k=floor(r.y/s)+.5, f=r.y/s-k+.5; vec2 m=vec2(r.x,k*s); vec2 b=vec2(c0*m.x-s0*m.y,s0*m.x+c0*m.y);
    vec2 g=(b-uRect.xy)/uRect.zw+.5; vec3 bg=vec3(.510,.055,.059); vec3 t=tx(uA,g,log2(max(1.,s*.55))); float v=smoothstep(.12,.72,lum(t));
    float ink=step(abs(f-.5),.5*mix(.05,1.02,v)); vec3 e=mix(bg*.62,vec3(1.,.93,.88),ink); return mix(e,tx(uA,q,L),u[2]); }
  if(uMode==6){ // shock: a clean ring of glass travelling out from the muzzle
    vec2 d=p-vec2(u[0],u[1]); float r=length(d); float off=0.; for(int i=0;i<3;i++){ float w=u[3]*(1.+.5*float(i)), x=(r-u[2]+float(i)*u[3]*2.4)/w; off+=u[4]*(1.-.32*float(i))*x*exp(-x*x)*2.3; }
    return tx(uA,(p-d/max(r,1.)*off-uRect.xy)/uRect.zw+.5,L); }
  if(uMode==7){ // rings: concentric cuts, each turning on its own
    float r=length(px)*uRect.z/3., k=floor(r/u[1]); float t=clamp((u[0]-k*u[3])/u[4],0.,1.); t=t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)*.5;
    float a=(mod(k,2.)<.5?1.:-1.)*u[2]; int i=uA; float z=a*t; if(uB>=0&&t>=.5){ i=uB; z=a*(t-1.); } float c=cos(z),s=sin(z); return tx(i,mat2(c,s,-s,c)*px/vec2(3.,4.)+.5,L); }
  if(uMode==8){ // slats: a tri-vision board, prisms turning from one poster to the next
    bool h=u[1]>.5; float n=u[0], g=h?(p.y-uVis.y)/(uVis.w-uVis.y):(p.x-uVis.x)/(uVis.z-uVis.x), k=floor(g*n), f=fract(g*n);
    float t=clamp((u[2]*(1.+u[3])-u[3]*(u[4]>.5?n-1.-k:k)/max(1.,n-1.)),0.,1.); t=t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)*.5; float a=t*PI*.5, m=cos(a)/(cos(a)+sin(a)); if(u[4]>.5)f=1.-f;
    bool A=f<m; float w=A?f/max(m,1e-4):(f-m)/max(1.-m,1e-4); if(u[4]>.5)w=1.-w; float G=(k+w)/n; vec2 P=h?vec2(p.x,mix(uVis.y,uVis.w,G)):vec2(mix(uVis.x,uVis.z,G),p.y);
    float sh=A?mix(1.,.5,sin(a)):mix(.5,1.,sin(a)); return tx(A?uA:uB,(P-uRect.xy)/uRect.zw+.5,L)*sh; }
  if(uMode==10){ // silk: the sheet ripples
    float y=q.y*4.; float x=u[0]*(sin(y*2.1-u[1])+.5*sin(y*4.7-u[1]*1.4)); return tx(uA,q+vec2(x,0.),L); }
  return uWall; }
void main(){ vec2 p=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y)+uJit; o=vec4(at(p),1.); }`;
const FS2 = `#version 300 es
precision highp float; uniform sampler2D T; out vec4 o; float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){ vec2 p=gl_FragCoord.xy; o=vec4(texelFetch(T,ivec2(p),0).rgb+(h(p)+h(p+71.)-1.)/255.,1.); }`;

export const makeStage = (cv: HTMLCanvasElement) => {
  const gl = cv.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false, alpha: false})!;
  if (!gl) throw new Error('WebGL2 is not available: render with --gl=swangle');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
  const prog = (fs: string) => {
    const pr = gl.createProgram()!;
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => {
      const sh = gl.createShader(t as number)!; gl.shaderSource(sh, s as string); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
      gl.attachShader(pr, sh);
    });
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); return pr;
  };
  const main = prog(FS), copy = prog(FS2), loc = new Map<string, WebGLUniformLocation | null>();
  const U = (n: string) => { if (!loc.has(n)) loc.set(n, gl.getUniformLocation(main, n)); return loc.get(n)!; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = [0, 1, 2, 3, 4].map((i) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  });
  gl.activeTexture(gl.TEXTURE5); const acc = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, acc); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, SW, SH);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, acc, 0);
  const res = [0, 0, 0, 0, 0]; // how many halvings below 1080 each texture is
  return {
    upload: (i: number, c: HTMLCanvasElement) => { res[i] = Math.log2(1080 / c.width); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); },
    /** look(t) is sampled n times across the shutter. */
    draw: (looks: Look[]) => {
      gl.viewport(0, 0, SW, SH); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(main); gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.blendColor(0, 0, 0, 1 / looks.length);
      [0, 1, 2, 3, 4].forEach((i) => gl.uniform1i(U('T' + i), i)); gl.uniform4fv(U('R'), res.slice(0, 4)); gl.uniform1f(U('R5'), res[4]);
      looks.forEach((k, j) => {
        gl.uniform1i(U('uMode'), MODE[k.mode]); gl.uniform1i(U('uA'), k.a - 1); gl.uniform1i(U('uB'), (k.b ?? 0) - 1);
        gl.uniform4fv(U('uRect'), k.rect); gl.uniform4fv(U('uVis'), k.vis); gl.uniform3fv(U('uWall'), k.wall ?? WALL);
        gl.uniform2f(U('uJit'), (((j * 0.7548) % 1) - 0.5) * 0.8, (((j * 0.5698 + 0.31) % 1) - 0.5) * 0.8);
        const u = new Float32Array(16); (k.u ?? []).forEach((v, i) => (u[i] = v)); gl.uniform1fv(U('u[0]'), u);
        const c = new Float32Array(20), w = new Float32Array(10); (k.cards ?? []).forEach((q, i) => { c.set(q.slice(0, 4), i * 4); w.set([q[4], q[5] ?? 0], i * 2); });
        gl.uniform4fv(U('uC[0]'), c); gl.uniform2fv(U('uCw[0]'), w);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(copy); gl.uniform1i(gl.getUniformLocation(copy, 'T'), 5); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
    },
  };
};
export const WALL = [0.02, 0.02, 0.022];

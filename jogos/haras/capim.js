// Capim de verdade só em volta da câmera: as mesmas touceiras se repetem pelo terreno e a máscara diz onde e quanto crescem.
import * as T from 'three';
import { sorteio } from '../../nucleo/ruido.js';
import { AREA, mascara, QUADRO, relevoTex } from './chao.js';
import { tempo } from './maquete/superficies.js';

const LADO = 46;
/** Touceira: lâminas curvas de dois trechos e ponta. uv.x = lado, uv.y = altura na lâmina. */
function touceira(n, r) { const p = [], uv = [], l = [], ix = []; for (let k = 0; k < n; k++) { const a = r() * 6.283, d = 0.02 + r() * 0.17, x = Math.cos(a) * d, z = Math.sin(a) * d, g = a + (r() - 0.5) * 1.6, cx = Math.cos(g), cz = Math.sin(g), h = 0.55 + r() * 0.45, cu = 0.18 + r() * 0.42, w = 0.013 + r() * 0.010, b = p.length / 3; for (const [t, e] of [[0, 1], [0.5, 0.82]]) for (const s of [-1, 1]) { p.push(x + cx * cu * t * t - cz * w * e * s, h * t * (1 - 0.12 * cu * t), z + cz * cu * t * t + cx * w * e * s); uv.push(s, t); l.push(k / n); } p.push(x + cx * cu, h * (1 - 0.35 * cu), z + cz * cu); uv.push(0, 1); l.push(k / n); ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); } return { p, uv, l, ix }; }

export function criarCapim(app, n = 9000) {
  const r = sorteio(31), t = touceira(7, r), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(t.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(t.uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(t.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('lam', new T.Float32BufferAttribute(t.l, 1)); g.setIndex(t.ix); g.instanceCount = n;
  const s = new Float32Array(n * 4), m = Math.ceil(Math.sqrt(n)); for (let i = 0; i < n; i++) s.set([((i % m) + r()) / m * LADO, (Math.floor(i / m) + r()) / m * LADO, r() * 6.283, r()], i * 4); g.setAttribute('sem', new T.InstancedBufferAttribute(s, 4));
  const u = { uC: { value: new T.Vector2() }, uT: tempo, uMasc: { value: mascara }, uRelevo2: { value: relevoTex }, uQ: { value: QUADRO }, uCampo: { value: app.ruido.campo }, uG: { value: new T.Vector4(AREA.x0, AREA.z0, 1 / (AREA.nx * AREA.p), 1 / (AREA.nz * AREA.p)) }, uPisa: { value: [0, 1, 2, 3].map(() => new T.Vector3(0, 0, 0)) } };
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide }); mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute vec4 sem; attribute float lam; uniform vec2 uC; uniform float uT; uniform sampler2D uMasc,uRelevo2,uCampo; uniform vec4 uQ,uG; uniform vec3 uPisa[4]; varying vec3 vCo; varying float vAl;\n` + sh.vertexShader.replace('#include <begin_vertex>', /* glsl */`
      vec2 ce=mod(sem.xy-uC+${LADO / 2}.,${LADO}.)-${LADO / 2}.+uC; vec2 uvm=(ce-uQ.xy)*uQ.zw; vec4 mk=texture2D(uMasc,uvm); vec4 n1=texture2D(uCampo,ce*.021), n2=texture2D(uCampo,ce*.17+.4), n3=texture2D(uCampo,ce*.0047+.2);
      vec2 df=abs(ce-uC)/${LADO / 2}.; float bo=1.-smoothstep(.78,.99,max(df.x,df.y)); float alto=mk.b*bo; alto*=step(.045,mk.b)*(uvm.x>0.&&uvm.y>0.&&uvm.x<1.&&uvm.y<1.?1.:0.);
      float hh=alto*(.50+.62*sem.w)*.92*(.72+.6*n2.b); float cs=cos(sem.z),sn=sin(sem.z); vec3 pl=position; pl.xz=mat2(cs,sn,-sn,cs)*pl.xz; float larga=mix(.75,1.45,min(alto*1.4,1.)); vec3 transformed=vec3(ce.x+pl.x*larga,0.,ce.y+pl.z*larga);
      float on=uT*1.9-dot(ce,vec2(.24,.13)), ve=(sin(on)+.5*sin(on*2.3+sem.z)+.35*sin(uT*6.+sem.w*20.))*uv.y*uv.y*hh; transformed.xz+=vec2(.86,.47)*ve*.13; float ab=0.; for(int i=0;i<4;i++){ vec2 q=transformed.xz-uPisa[i].xy; float d=length(q); float f=smoothstep(1.15,.25,d)*uPisa[i].z; transformed.xz+=q/max(d,.05)*f*.30*uv.y; ab=max(ab,f); }
      float y0=texture2D(uRelevo2,(ce-uG.xy)*uG.zw+.5*uG.zw*${AREA.p}.).r; transformed.y=y0-.03+pl.y*hh*(1.-ab*.62); if(alto<.03) transformed=vec3(0.,-90.,0.);
      vec3 verde=mix(vec3(.052,.078,.014),vec3(.150,.170,.040),clamp(n1.r*1.0-.16+sem.w*.38,0.,1.)); verde=mix(verde,vec3(.250,.205,.080),smoothstep(.50,.86,n1.b*.6+n3.g*.55)*.70); vCo=verde*(.72+.62*n2.r)*mix(.50,mix(1.05,1.55,min(alto*1.6,1.)),uv.y); float fl=step(.962,fract(sem.w*37.7+lam*3.))*step(.9,uv.y)*step(.30,mk.b); vCo=mix(vCo,fract(sem.w*91.)>.5?vec3(.85,.62,.10):vec3(.80,.74,.66),fl); vAl=uv.y;`);
    sh.fragmentShader = 'varying vec3 vCo; varying float vAl;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vCo;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>', `{ vec3 so=directionalLights[0].direction; float tr=pow(max(dot(-normalize(vViewPosition),so),0.),4.); outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vAl*(.03+.24*tr)*vec3(1.1,.95,.4)*(reflectedLight.directDiffuse.g>.012?1.:.12); }\n#include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'capim'; const o = new T.Mesh(g, mat); o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; const d = new T.Vector3();
  return { obj: o, pisa: u.uPisa.value, /** O quadrado de capim fica à frente da câmera, onde se olha. */ atualizar(cam) { cam.getWorldDirection(d); const l = Math.hypot(d.x, d.z) || 1, f = LADO * 0.40; u.uC.value.set(cam.position.x + d.x / l * f, cam.position.z + d.z / l * f); } };
}

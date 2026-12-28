// Ruído: versão CPU (para geometria e colisão) e texturas geradas na GPU (para os shaders).
import * as T from 'three';
import { passe } from './passe.js';

function h3(x, y, z) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
const s = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/** Ruído de valor 3D em [-1, 1]. */
export function ruido(x, y = 0, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const a = h3(i, j, k), b = h3(i + 1, j, k), c = h3(i, j + 1, k), d = h3(i + 1, j + 1, k);
  const e = h3(i, j, k + 1), f = h3(i + 1, j, k + 1), g = h3(i, j + 1, k + 1), h = h3(i + 1, j + 1, k + 1);
  const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, t = g + (h - g) * u;
  const m = p + (q - p) * v, n = r + (t - r) * v;
  return (m + (n - m) * w) * 2 - 1;
}
export function fbm(x, y, z, oitavas = 4) {
  let soma = 0, amp = 0.5, f = 1;
  for (let o = 0; o < oitavas; o++) { soma += amp * ruido(x * f + o * 17.3, y * f, z * f - o * 9.1); f *= 2.03; amp *= 0.5; }
  return soma;
}
/** Cristas afiadas em [0, 1], para rocha e montanha. */
export function cristas(x, y, z, oitavas = 4) {
  let soma = 0, amp = 0.55, f = 1;
  for (let o = 0; o < oitavas; o++) { const n = 1 - Math.abs(ruido(x * f + o * 31.7, y * f, z * f)); soma += amp * n * n; f *= 2.1; amp *= 0.48; }
  return soma;
}
/** Gerador pseudoaleatório com semente: mesmo mundo em toda partida. */
export function sorteio(semente = 1) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const GLSL = /* glsl */`
varying vec2 vUv;
vec2 hh(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float gg(vec2 i,vec2 o,vec2 f,float per){ return dot(normalize(hh(mod(i+o,per))*2.-1.+1e-4),f-o); }
float gr(vec2 p,float per){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(gg(i,vec2(0,0),f,per),gg(i,vec2(1,0),f,per),u.x),mix(gg(i,vec2(0,1),f,per),gg(i,vec2(1,1),f,per),u.x),u.y); }
float fb(vec2 p,float per){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*gr(p,per); p*=2.; per*=2.; a*=.5; } return s; }
float ri(vec2 p,float per){ float s=0.,a=.5; for(int i=0;i<6;i++){ float n=1.-min(1.,abs(gr(p,per))*1.9); s+=a*n*n; p*=2.; per*=2.; a*=.5; } return s; }
float wo(vec2 p,float per){ vec2 i=floor(p),f=fract(p); float d=1.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=hh(mod(i+g,per)); d=min(d,length(g+o-f)); } return d; }
`;

/** Duas texturas repetíveis de 512²: `campo` (fbm, cristas, células, fino) e `relevo` (normal + altura). */
export function texturasRuido(renderer) {
  const cria = () => new T.WebGLRenderTarget(512, 512, { type: T.UnsignedByteType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping,
    minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 4 });
  const campo = cria(), relevo = cria();
  const base = { depthTest: false, depthWrite: false, vertexShader: passe.VERT };
  passe(renderer, campo, new T.ShaderMaterial({ ...base, fragmentShader: GLSL + /* glsl */`
    void main(){ float a=fb(vUv*4.,4.)*.95+.5, b=ri(vUv*4.,4.)*.95; float c=1.-(wo(vUv*6.,6.)*.6+wo(vUv*12.,12.)*.27+wo(vUv*24.,24.)*.13); float d=fb(vUv*16.,16.)*1.1+.5;
      gl_FragColor=clamp(vec4(a,b,c,d),0.,1.); }` }));
  passe(renderer, relevo, new T.ShaderMaterial({ ...base, uniforms: { t: { value: campo.texture } }, fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D t; float h(vec2 o){ vec4 c=texture2D(t,vUv+o/512.); return c.r*.5+c.g*.35+c.a*.55; }
    void main(){ float dx=h(vec2(1.5,0))-h(vec2(-1.5,0)), dy=h(vec2(0,1.5))-h(vec2(0,-1.5)); vec3 n=normalize(vec3(-dx,-dy,.09)); gl_FragColor=vec4(n*.5+.5,h(vec2(0))*.75); }` }));
  return { campo: campo.texture, relevo: relevo.texture };
}

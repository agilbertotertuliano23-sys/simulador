// Material de desenho animado (faixas de luz + luz de borda) e o contorno por casca.
import * as T from 'three';
import { CAMADA } from './constantes.js';

const N = 64, faixa = new Uint8Array(N);
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (let i = 0; i < N; i++) { const x = i / (N - 1); faixa[i] = 255 * (0.42 + 0.26 * suave(0.47, 0.51, x) + 0.32 * suave(0.68, 0.73, x)); }
const degrau = new T.DataTexture(faixa, N, 1, T.RedFormat); degrau.minFilter = degrau.magFilter = T.LinearFilter; degrau.needsUpdate = true;

/** Relógio e vento comuns a todos os materiais que se mexem. */
export const comum = { uTempo: { value: 0 }, uRastro: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0.001, 0)) } };

/**
 * pintar: GLSL opcional `vec3 pintar(vec3 p, vec3 base)` com p na posição do próprio objeto; dá cor nítida sem textura.
 * mover: GLSL opcional que altera `transformed`.
 */
export function tinta({ cor = '#ffffff', vertices = false, pintar = '', mover = '', cabeca = '', borda = 0.22, lados = T.FrontSide, uniforms = {}, chave = '', recorte = 1 } = {}) {
  const m = new T.MeshToonMaterial({ color: cor, gradientMap: degrau, vertexColors: vertices, side: lados });
  m.userData.u = { uBrilho: { value: 0 }, uBorda: { value: borda }, uRecorte: { value: recorte }, ...uniforms, ...comum };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; uniform float uTempo; uniform vec4 uRastro[10];\n${cabeca}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position;\n${mover}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; uniform float uBrilho, uBorda, uRecorte, uTempo;\n${pintar}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${pintar ? 'diffuseColor.rgb = pintar(vObj, diffuseColor.rgb);' : ''}`)
      .replace('#include <opaque_fragment>', `float bordaLuz = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 3.);
        outgoingLight += diffuseColor.rgb * vec3(1., .93, .8) * smoothstep(.25, .55, bordaLuz) * uBorda;
        outgoingLight = mix(outgoingLight, vec3(1., .97, .9), uBrilho);
        #include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = uRecorte;'); // < 0.8: a vista de pixels não contorna
  };
  m.customProgramCacheKey = () => `tinta|${chave}|${pintar.length}|${mover.length}`;
  return m;
}

const casca = new T.ShaderMaterial({
  side: T.BackSide, uniforms: { uCor: { value: new T.Color('#1a1730') } },
  vertexShader: `void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal);
    p.xyz += n * (.0011 * -p.z); gl_Position = projectionMatrix * p; }`,
  fragmentShader: 'uniform vec3 uCor; void main(){ gl_FragColor = vec4(uCor, 1.); \n#include <colorspace_fragment>\n }',
});
/** Contorno que só a câmera 3D enxerga (em pixels o contorno é feito na imagem). */
export function contornar(malha) { const c = new T.Mesh(malha.geometry, casca); c.layers.set(CAMADA.contorno); malha.add(c); return malha; }

/** Junta formas simples numa geometria só, cada uma com sua cor. */
export class Junta {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this._cor = new T.Color(); }
  por(geo, cor, { pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1], tom = 0 } = {}) {
    const g = geo.index ? geo : geo.clone(); const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...(Array.isArray(esc) ? esc : [esc, esc, esc]))), mn = new T.Matrix3().getNormalMatrix(m);
    const P = g.attributes.position, Nn = g.attributes.normal, base = this.p.length / 3, v = new T.Vector3(), c = this._cor.set(cor);
    if (tom) c.offsetHSL(0, 0, tom);
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(Nn, k).applyMatrix3(mn).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r, c.g, c.b); }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  pronta() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
/** Sorteio repetível: a fazenda nasce sempre igual. */
export function sorte(semente) { let s = semente >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

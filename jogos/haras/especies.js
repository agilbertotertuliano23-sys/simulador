// Árvores do haras. Cada espécie vira duas versões: a malha completa, para perto, e fotos dela tiradas em oito ângulos, para longe.
import * as T from 'three';
import { SOL } from './luz.js';
import { foto } from './mundo-fotos.js';

export const NA = 8, CEL = 256; const { PI, sin, cos, max } = Math;
const LISTA = [ // nome, partes [nó do modelo, textura, tipo, cor]
  { nome: 'copada', nos: ['arvoreA'], tom: [0.98, 0.78, 0.50] }, { nome: 'mata', nos: ['arvoreB'], tom: [0.80, 0.76, 0.50] }, { nome: 'grande', nos: ['arvoreGrande'], tom: [0.86, 0.76, 0.46] },
  { nome: 'ipe', nos: ['arvoreA'], tom: [1, 1, 1], flor: 1 }, { nome: 'coqueiro', nos: ['palm-3'], tom: [0.80, 0.72, 0.50] }, { nome: 'salgueiro', nos: ['salgueiro', 'salgueiro_copa'], tom: [0.95, 0.88, 0.60] }, { nome: 'arbusto', nos: ['arbusto'], tom: [0.80, 0.76, 0.46], semCasca: true }];

export function criarEspecies(modelos) {
  const fotos = {}, f = (n) => (fotos[n] ||= (() => { const t = foto('mata/' + n); t.flipY = /palm|fern/.test(n) ? t.flipY : false; return t; })());
  return LISTA.map((e, id) => {
    const partes = []; for (const n of e.nos) { const o = modelos.getObjectByName(n); o.updateMatrixWorld(true); o.traverse((q) => { if (!q.isMesh) return; const bruto = q.material.name.split(':').pop(), lenho = /casca|tronco|trunk|top/.test(bruto); if (lenho && e.semCasca) return; const g = q.geometry.clone(); if (e.nome === 'coqueiro') g.applyMatrix4(q.matrixWorld); partes.push({ geo: g, nome: bruto, map: f(bruto), lenho }); }); }
    const cx = new T.Box3(); partes.forEach((p) => { p.geo.computeBoundingBox(); cx.union(p.geo.boundingBox); }); if (e.nome === 'coqueiro') { const s = 1 / cx.max.y; partes.forEach((p) => p.geo.scale(s, s, s)); cx.min.multiplyScalar(s); cx.max.multiplyScalar(s); }
    let raio = 0; partes.forEach((p) => { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) raio = max(raio, Math.hypot(a.getX(i), a.getZ(i))); }); const tam = max(raio * 2, 1.04) * 1.05, meio = e.nome === 'coqueiro' ? 0.84 : 0.60;
    return { ...e, id, partes, raio, tam, meio, base: 0.5 - 0.5 / tam };
  });
}

const VB = 'attribute vec3 color; varying vec2 vU; varying vec3 vN,vC,vL; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vL=position; vC=COR; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
/** Cor da folha, igual na malha e na foto. */
export const GLSL_FOLHA = /* glsl */`vec3 corFolha(vec3 c,vec3 tom,float flor,vec3 p){ float l=dot(c,vec3(.3,.6,.1)); c=c*tom; if(flor>.5){ float m=smoothstep(.0,.05,c.g-c.r*.8)*smoothstep(.30,.42,p.y+.05*sin(p.x*31.)*sin(p.z*27.)); c=mix(c,mix(vec3(.26,.045,.12),vec3(.66,.25,.40),clamp(l*2.6,0.,1.)),m); } return c; }`;

/** Fotografa todas as espécies: atlas de cor (raiz quadrada, com alfa) e de direção da superfície. A última coluna é a vista do sol, para a sombra. */
export function fotografar(r, esp) {
  const alvo = () => new T.WebGLRenderTarget((NA + 1) * CEL, esp.length * CEL, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 4 }), cor = alvo(), nor = alvo(), cena = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), g = new T.Group(); cena.add(g);
  const antes = r.getRenderTarget(), auto = r.autoClear, cl = r.getClearColor(new T.Color()).clone(), ca = r.getClearAlpha(); r.autoClear = false;
  for (const [t, modo] of [[cor, 0], [nor, 1]]) { r.setRenderTarget(t); if (modo) r.setClearColor(new T.Color(0.5, 0.95, 0.5), 0); else r.setClearColor(new T.Color(0.24, 0.27, 0.12), 0); r.clear();
    for (const e of esp) { g.clear(); for (const p of e.partes) { const temCor = !!p.geo.attributes.color; g.add(new T.Mesh(p.geo, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: p.map }, uTom: { value: new T.Color(...e.tom) }, uM: { value: modo }, uLenho: { value: p.lenho ? 1 : 0 }, uFlor: { value: e.flor || 0 }, uMeio: { value: e.meio } }, vertexShader: temCor ? VB.replace('attribute vec3 color; ', 'attribute vec4 color; ').replace('vC=COR', 'vC=color.rgb') : VB.replace('attribute vec3 color; ', '').replace('vC=COR', 'vC=vec3(1.)'),
      fragmentShader: `varying vec2 vU; varying vec3 vN,vC,vL; uniform sampler2D map; uniform vec3 uTom; uniform float uM,uLenho,uFlor,uMeio; ${GLSL_FOLHA} void main(){ vec4 c=texture2D(map,vU); if(uLenho<.5&&c.a<.4) discard; vec3 k=uLenho>.5?c.rgb*vec3(1.,.86,.68):corFolha(c.rgb,uTom,uFlor,vL); k*=vC; vec3 n=normalize(vN); if(uLenho<.5){ n*=sign(n.y+1e-4); n=normalize(n*.45+normalize(vL-vec3(0.,uMeio-.18,0.))); } gl_FragColor=vec4(uM<.5?sqrt(k):n*.5+.5,1.); }` }))); }
      const m = e.tam / 2; cam.left = -m; cam.right = m; cam.top = m; cam.bottom = -m; cam.updateProjectionMatrix();
      for (let a = 0; a <= NA; a++) { if (a < NA) { const q = a / NA * 2 * PI; cam.position.set(sin(q) * 5, 0.5, cos(q) * 5); } else cam.position.copy(SOL).multiplyScalar(5).add(new T.Vector3(0, 0.5, 0)); cam.lookAt(0, 0.5, 0); t.viewport.set(a * CEL, e.id * CEL, CEL, CEL); t.scissor.set(a * CEL + 1, e.id * CEL + 1, CEL - 2, CEL - 2); t.scissorTest = true; r.setRenderTarget(t); r.clearDepth(); r.render(cena, cam); } } }
  r.autoClear = auto; r.setClearColor(cl, ca); r.setRenderTarget(antes); g.children.forEach((o) => o.material.dispose()); return { cor: cor.texture, nor: nor.texture };
}

// Monomotor acrobático de asa baixa, 8 m de envergadura. Nariz em -Z, topo em +Y. Ailerons, profundor e leme mexem de verdade.
import * as T from 'three';
import { loft, secao, asa, juntar, caixa, cilindro, mover, pintar } from '../../nucleo/geo.js';
import { curva } from '../../nucleo/esculpir.js';

const VERM = 0xd00812, PRETO = 0x101114, CINZA = 0x8a8d92, S = [-1, 1];
/** Pontos que contam como contato com o cânion. */
export const PONTOS = [[-4, 0.05, -0.5], [4, 0.05, -0.5], [0, 0.1, -3.4], [0, 0.2, 3.5], [0, 1.45, 3.3], [-0.95, -1.05, -1.3], [0.95, -1.05, -1.3], [-1.55, 0.32, 3.1], [1.55, 0.32, 3.1], [-2, 0, -0.6], [2, 0, -0.6]];

// fuselagem — z: meia-largura, altura acima e abaixo do eixo, eixo, quadratura
const FUS = curva([[-3.02, 0.30, 0.29, 0.31, 0.02, 2.2], [-2.97, 0.40, 0.39, 0.42, 0.02, 2.3], [-2.82, 0.475, 0.46, 0.50, 0.02, 2.4], [-2.4, 0.525, 0.52, 0.56, 0.01, 2.5], [-1.7, 0.535, 0.55, 0.58, 0.01, 2.6], [-0.9, 0.51, 0.56, 0.57, 0.02, 2.6], [0, 0.465, 0.56, 0.53, 0.04, 2.5], [0.9, 0.38, 0.52, 0.43, 0.09, 2.3], [1.8, 0.265, 0.42, 0.30, 0.145, 2.1], [2.7, 0.145, 0.29, 0.18, 0.20, 2.0], [3.4, 0.06, 0.18, 0.10, 0.23, 2.0], [3.66, 0.022, 0.10, 0.05, 0.24, 2.0]], 260);
const anel = (z, F, pts = 44) => Array.from({ length: pts }, (_, i) => { const a = i / pts * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = 2 / F(z, 4); return [F(z) * Math.sign(c) * Math.abs(c) ** n, F(z, 3) + (s > 0 ? F(z, 1) : F(z, 2)) * Math.sign(s) * Math.abs(s) ** n, z]; });
const fatias = (z0, z1, n, f = (k) => k) => Array.from({ length: n + 1 }, (_, i) => z0 + (z1 - z0) * f(i / n));
// bolha: a mesma leitura, só a metade de cima aparece
const BOL = curva([[-1.42, 0.10, 0.05], [-1.22, 0.30, 0.22], [-0.85, 0.42, 0.50], [-0.35, 0.462, 0.70], [0.2, 0.452, 0.725], [0.7, 0.395, 0.61], [1.1, 0.30, 0.42], [1.5, 0.18, 0.22], [1.85, 0.05, 0.05]]), BY = 0.44;
const bolha = (z, a, f = 1) => [BOL(z) * f * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.9, BY + BOL(z, 1) * f * Math.sin(a), z];

// asa: raiz alargada faz a carenagem; os pares de estações vizinhas separam as superfícies móveis
export const ATAQUE = (x) => -1.56 + x * 0.115, CORDA = (x) => 1.62 - x * 0.185;
const estacoes = (() => {
  const l = [[0.30, 2.15, 0.235, -1.86], [0.42, 1.98, 0.205, -1.74], [0.52, 1.80, 0.175, -1.63], [0.64, 1.62, 0.155, -1.545]];
  for (const x of [0.86, 0.87, 1.4, 1.88, 1.89, 2.4, 2.9, 3.44, 3.45]) l.push([x, CORDA(x), 0.145 - x * 0.006, ATAQUE(x)]);
  for (const k of [0.25, 0.5, 0.7, 0.85, 0.95, 1]) { const x = 3.45 + 0.55 * k, e = Math.sqrt(Math.max(0.015, 1 - k * k)), c = CORDA(3.45) * (0.42 + 0.58 * e) * (k > 0.9 ? 0.72 : 1); l.push([x, c, 0.12 * e + 0.02, ATAQUE(3.45) + (CORDA(3.45) - c) * 0.62]); }
  return l;
})();
const asaLado = (s) => { const l = estacoes.map(([x, corda, esp, z]) => ({ x: s * x, z, corda, esp, y: -0.235 + x * 0.032 })); return asa(s > 0 ? l : l.reverse(), { cor: VERM, pontos: 34 }); };
const profundor = () => { const l = [[0.02, 1.02, 0.10, 2.58], [0.16, 0.90, 0.095, 2.66], [0.17, 0.895, 0.095, 2.665], [0.8, 0.79, 0.09, 2.74], [1.28, 0.71, 0.085, 2.80], [1.44, 0.655, 0.075, 2.825], [1.53, 0.55, 0.06, 2.87], [1.58, 0.40, 0.045, 2.94], [1.60, 0.20, 0.03, 3.03]]; return S.map((s) => { const e = l.map(([x, corda, esp, z]) => ({ x: s * x, z, corda, esp, y: 0.29 })); return asa(s > 0 ? e : e.reverse(), { cor: VERM, pontos: 26 }); }); };
const deriva = () => asa([[0.16, 1.62, 0.05, 1.98], [0.32, 1.42, 0.065, 2.20], [0.48, 1.24, 0.08, 2.40], [0.8, 1.06, 0.085, 2.60], [1.1, 0.91, 0.08, 2.77], [1.32, 0.76, 0.07, 2.91], [1.43, 0.60, 0.055, 3.03], [1.49, 0.36, 0.035, 3.18]].map(([x, corda, esp, z]) => ({ x, corda, esp, z })), { eixo: 'y', cor: VERM, pontos: 26 });

function trem() {
  const l = [];
  for (const s of S) {
    const perna = Array.from({ length: 9 }, (_, i) => { const k = i / 8, x = s * (0.30 + 0.63 * k), y = -0.44 - 0.52 * k ** 1.15, c = 0.13 - 0.05 * k; return Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2; return [x + Math.sin(a) * 0.024 * s, y + Math.sin(a) * 0.024, -1.22 - 0.03 * k + Math.cos(a) * c]; }); });
    const sapata = curva([[-1.83, 0.01, 0.02], [-1.77, 0.055, 0.08], [-1.62, 0.095, 0.145], [-1.40, 0.108, 0.172], [-1.15, 0.092, 0.150], [-0.90, 0.055, 0.095], [-0.62, 0.012, 0.025]]);
    l.push(loft(perna, { cor: VERM }), loft(fatias(-1.83, -0.62, 22).map((z) => secao(z, sapata(z), sapata(z, 1), -0.97 + (z + 1.4) * 0.03, 2.2, 22, s * 0.95)), { cor: VERM }), cilindro(0.155, 0.155, 0.10, [s * 0.95, -1.09, -1.36], [0, 0, Math.PI / 2], PRETO, 24), cilindro(0.05, 0.05, 0.225, [s * 0.95, -0.98, -1.36], [0, 0, Math.PI / 2], CINZA, 14));
  }
  const mola = new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.12, 3.30], [0, 0.0, 3.52], [0, -0.14, 3.66]].map((p) => new T.Vector3(...p))), 12, 0.026, 8); l.push(pintar(mola, PRETO), cilindro(0.075, 0.075, 0.05, [0, -0.19, 3.70], [0, 0, Math.PI / 2], PRETO, 18), cilindro(0.03, 0.03, 0.07, [0, -0.19, 3.70], [0, 0, Math.PI / 2], CINZA, 10));
  return l;
}
/** Capô: bocas de ar com lábio, tomada inferior e escapes. */
const capo = () => [...S.flatMap((s) => [pintar(mover(new T.SphereGeometry(1, 22, 14), [s * 0.265, 0.07, -2.965], [0, s * 0.25, 0], [0.105, 0.135, 0.05]), 0x050506), pintar(mover(new T.TorusGeometry(1, 0.13, 8, 30), [s * 0.265, 0.07, -2.985], [0, s * 0.25, 0], [0.108, 0.138, 0.10]), VERM), cilindro(0.048, 0.055, 0.46, [s * 0.20, -0.60, -2.10], [1.15, 0, 0], CINZA, 16), cilindro(0.040, 0.040, 0.47, [s * 0.20, -0.602, -2.10], [1.15, 0, 0], PRETO, 14)]),
  pintar(mover(new T.SphereGeometry(1, 20, 12), [0, -0.27, -2.965], [0.25, 0, 0], [0.16, 0.075, 0.05]), 0x050506), caixa(0.10, 0.16, 0.03, [0, -0.60, -1.9], [0.5, 0, 0], VERM)];
function piloto() {
  return [pintar(mover(new T.SphereGeometry(0.138, 22, 16), [0, 0.80, 0.02], [0, 0, 0], [0.95, 1.05, 1.08]), 0xe9e9ec), pintar(mover(new T.SphereGeometry(0.128, 20, 10, 0, 6.3, 0.9, 0.85), [0, 0.795, -0.022], [0, 0, 0], [0.95, 1, 1.06]), 0x0a0c10), ...S.map((s) => cilindro(0.05, 0.05, 0.045, [s * 0.13, 0.79, 0.03], [0, 0, Math.PI / 2], PRETO, 14)),
    mover(loft([secao(-0.26, 0.17, 0.12, 0, 3, 20), secao(0.02, 0.215, 0.13, 0, 3, 20), secao(0.10, 0.13, 0.09, 0, 2.6, 20)], { cor: 0x26313d }), [0, 0.56, 0.05], [-Math.PI / 2, 0, 0]), ...S.map((s) => caixa(0.045, 0.24, 0.015, [s * 0.085, 0.53, -0.085], [0.1, 0, s * 0.12], 0xb9a23a)),
    caixa(0.40, 0.62, 0.09, [0, 0.62, 0.27], [-0.16, 0, 0], PRETO), caixa(0.24, 0.16, 0.08, [0, 0.94, 0.33], [-0.16, 0, 0], PRETO), mover(loft([secao(-0.95, 0.22, 0.05, 0.52, 4), secao(-0.62, 0.30, 0.09, 0.55, 4), secao(-0.50, 0.29, 0.10, 0.55, 4)], { cor: PRETO })), cilindro(0.014, 0.014, 0.3, [0, 0.42, -0.25], [0.2, 0, 0], PRETO, 8)];
}
/** Pá com torção: 55° na raiz, 18° na ponta. */
const pa = () => loft(fatias(0.10, 1.0, 12).map((r) => { const k = (r - 0.1) / 0.9, c = 0.042 + 0.055 * Math.sin(Math.min(1, k * 1.25) * 2.5) ** 0.8 * (k > 0.93 ? 0.7 : 1), e = 0.022 * (1 - k * 0.7), t = 0.96 - 0.64 * k; return Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, u = Math.cos(a) * c, v = Math.sin(a) * e; return [r, u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t) - 0.05]; }); }), { cor: 0x17181b });

// pintura e superfícies móveis, tudo medido na posição da peça
const MOVEL = /* glsl */`
  vec3 q=position; float ax=abs(q.x), cor=1.62-ax*.185, zh=-1.56+ax*.115+cor*.74;
  if(ax>1.885&&ax<3.446&&q.z>zh&&q.z<.4&&q.y<.2) transformed.y+=(q.z-zh)*uLeme.x*sign(q.x);
  else if(ax>.165&&ax<1.7&&q.z>3.13&&q.y>.2&&q.y<.4) transformed.y+=(q.z-3.13)*uLeme.y;
  else if(ax<.09&&q.y>.45&&q.z>3.20) transformed.x+=(q.z-3.20)*uLeme.z;`;
const PINTURA = /* glsl */`
  if(diffuseColor.r>.3&&diffuseColor.g<.05){ vec3 q=vO; float ax=abs(q.x), px=length(fwidth(q))*.6+.001, L=0.; vec3 br=vec3(.88,.87,.84); float W=0.; float cor=1.62-ax*.185, za=-1.56+ax*.115, zh=za+cor*.74;
    #define TRACO(d) (1.-smoothstep(.004,.004+px*1.3,abs(d)))
    #define ENTRE(a,b,v) (smoothstep(a-px,a+px,v)*(1.-smoothstep(b-px,b+px,v)))
    if(ax>.62&&q.z<.6&&q.y<.15&&q.y>-.4){ // asa
      W=ENTRE(3.10,3.30,ax)+ENTRE(3.42,3.49,ax); diffuseColor.rgb*=1.-.45*ENTRE(3.30,3.42,ax);
      L=max(TRACO(q.z-zh)*step(.87,ax)*step(ax,3.45),max(TRACO(ax-1.885),max(TRACO(ax-3.447),TRACO(ax-.868)))*step(zh,q.z)); L=max(L,.35*(TRACO(ax-1.45)+TRACO(ax-2.55))*step(za+.10,q.z)*step(q.z,zh)); L=max(L,.35*TRACO(q.z-za-cor*.22)*step(ax,3.4));
      if(vOn.y>.3) { float w=ENTRE(.64,.86,ax)*ENTRE(-1.0,-.12,q.z); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),w); } }
    else if(q.z>2.5&&ax>.10&&q.y>.2&&q.y<.4){ W=ENTRE(1.24,1.36,ax); L=max(TRACO(q.z-3.13)*step(.17,ax)*step(ax,1.56),TRACO(ax-.168)*step(3.13,q.z)); } // profundor
    else if(q.y>.50&&q.z>2.2){ W=ENTRE(1.10,1.20,q.y)+ENTRE(1.25,1.285,q.y); L=TRACO(q.z-3.20); } // deriva
    else if(q.y>-.62){ // fuselagem: raio branco no flanco, filetes no dorso, juntas do capô
      float k=clamp((q.z+2.75)/6.1,0.,1.), c=.13+.10*k+.06*sin(k*3.1), w=.046*(1.-k)*smoothstep(0.,.10,k)+.006; float lado=step(.35,abs(vOn.x)); W=ENTRE(c-w,c+w,q.y)*lado*step(.001,k)*step(k,.995); W=max(W,ENTRE(c-w-.045,c-w-.026,q.y)*lado*step(.05,k)*step(k,.9));
      float dx=.215*(1.-(q.z-1.0)/2.5); W=max(W,TRACO((abs(ax-dx)-.010)*.5)*step(.55,vOn.y)*step(1.3,q.z)*step(q.z,3.2));
      L=max(TRACO(q.z+1.72),TRACO(q.z-1.62)*.6)*step(ax,.6); L=max(L,TRACO(q.y-.02)*step(q.z,-1.72)*lado); if(q.z<-1.72){ vec2 r=vec2(abs(q.z+1.80),fract(q.y*7.)-.5); L=max(L,(1.-smoothstep(.012,.016,length(vec2(r.x,r.y/7.))))*.7*lado); } }
    if(vOn.y>.2&&q.y>.42&&dot(vec2(ax/.445,(q.z-.16)/1.50),vec2(ax/.445,(q.z-.16)/1.50))<1.) { diffuseColor.rgb=vec3(.012,.016,.018); W=0.; L=0.; } // cabine escura sob a bolha
    diffuseColor.rgb=mix(diffuseColor.rgb,br,clamp(W,0.,1.)); diffuseColor.rgb*=1.-.78*clamp(L,0.,1.); }`;

export function criarAviao(envMap) {
  const leme = { value: new T.Vector3() };
  const pintura = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.30, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.07, envMap, envMapIntensity: 0.75 });
  pintura.onBeforeCompile = (s) => {
    s.uniforms.uLeme = leme; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vOn; uniform vec3 uLeme;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vOn=normal; {${MOVEL}}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vOn;').replace('#include <color_fragment>', `#include <color_fragment>\n${PINTURA}`);
  };
  const casco = loft([...fatias(-3.02, -2.4, 12), ...fatias(-2.3, 3.66, 46)].map((z) => anel(z, FUS)), { cor: VERM });
  const corpo = new T.Mesh(juntar([casco, asaLado(1), asaLado(-1), ...profundor(), deriva(), ...trem(), ...capo()]), pintura);
  const dentro = new T.Mesh(juntar(piloto()), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMap }));
  // bolha de vidro com moldura
  const arco = (z, f = 1.006) => Array.from({ length: 21 }, (_, i) => new T.Vector3(...bolha(z, 0.16 + i / 20 * (Math.PI - 0.32), f))), beira = (s) => fatias(-1.30, 1.66, 28).map((z) => { const h = BOL(z, 1), y = Math.max(0.02, FUS(z, 3) + FUS(z, 1) - BY - 0.02), k = Math.min(0.98, y / h); return new T.Vector3(...bolha(z, Math.asin(k), 1.01)).multiply(new T.Vector3(s, 1, 1)); });
  const vidro = new T.Mesh(loft(fatias(-1.42, 1.85, 38).map((z) => Array.from({ length: 36 }, (_, i) => bolha(z, i / 36 * Math.PI * 2))), { tampas: false }), new T.MeshPhysicalMaterial({ color: 0x0c3f4c, roughness: 0.03, metalness: 0, clearcoat: 1, envMap, envMapIntensity: 1.7, emissive: 0x03181e, transparent: true, opacity: 0.78, depthWrite: false }));
  const tubo = (p, r) => new T.TubeGeometry(new T.CatmullRomCurve3(p), p.length * 2, r, 6), moldura = new T.Mesh(juntar([tubo(arco(-0.66), 0.019), tubo(arco(0.86), 0.016), tubo(beira(1), 0.020), tubo(beira(-1), 0.020)]), new T.MeshStandardMaterial({ color: 0x14161a, roughness: 0.4, metalness: 0.4, envMap }));
  // hélice
  const helice = new T.Group(); helice.position.z = -3.14;
  const bico = curva([[-0.46, 0.004], [-0.43, 0.06], [-0.34, 0.135], [-0.18, 0.215], [0.0, 0.262], [0.13, 0.275]]), cone = loft(fatias(-0.46, 0.13, 18).map((z) => secao(z, bico(z), bico(z), 0, 2, 30)), { cor: 0xe6e4de });
  const disco = new T.Mesh(new T.CircleGeometry(1, 64), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uR: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform float uR; void main(){ float r=length(v), a=atan(v.y,v.x); float p=pow(.5+.5*cos(a*3.+uR),6.); gl_FragColor=vec4(mix(vec3(.05),vec3(.9,.85,.7),smoothstep(.90,.93,r)),(.07+.20*p)*smoothstep(1.,.97,r)*smoothstep(.12,.25,r)); }' }));
  helice.add(new T.Mesh(juntar([...[0, 1, 2].map((i) => mover(pa(), [0, 0, 0], [0, 0, i * 2.0944])), cone]), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, envMap, envMapIntensity: 0.8 })), disco);
  const g = new T.Group(); g.name = 'veiculo'; g.add(corpo, dentro, moldura, vidro, helice); g.userData = { helice, disco, leme: leme.value };
  return g;
}

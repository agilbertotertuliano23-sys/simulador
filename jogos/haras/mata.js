// A mata: onde cada árvore nasce, quem aparece inteiro (perto) e quem aparece em foto (longe).
import * as T from 'three';
import { sorteio, fbm } from '../../nucleo/ruido.js';
import { suave } from '../../nucleo/util.js';
import { altura, areia, vias, naCasa, noLago, riacho } from './chao.js';
import { NA, GLSL_FOLHA, fotografar } from './especies.js';
import { SOL } from './luz.js';
import { em, perto, VOLTA } from './trilha.js';
import { tempo } from './maquete/superficies.js';

const { PI, hypot, min, max, abs, floor } = Math; export const RAIO = 40; const FAIXA = 7;
const [COPADA, MATA, GRANDE, IPE, COQUEIRO, SALGUEIRO, ARBUSTO] = [0, 1, 2, 3, 4, 5, 6];

function semear() {
  const r = sorteio(77), L = [], livre = (x, z, f = 0) => { const t = perto(x, z); return min(t.dist - t.meia, areia(x, z) - 0.5, vias(x, z), naCasa(x, z), (noLago(x, z) - 1.05) * 12, riacho(x, z) - 3.2) > f; };
  const por = (e, x, z, h, a = r() * 2 * PI) => { L.push({ e, x, z, h, a, y: altura(x, z) - 0.06 * h / 8 }); };
  // jardim do haras, como no projeto original: coqueiros na alameda, ipês e copadas em volta das casas
  for (const s of [-1, 1]) { for (const z of [-18, -26]) por(COQUEIRO, s * 14.2, z, 9 + r()); for (let z = 14; z < 118; z += 7) if (livre(4.9 * s, z, -1.5) && abs(z - 48) > 2) por(COQUEIRO, 4.9 * s, z, 8 + r() * 2.6); } for (const [x, z] of [[-17, 12], [14, 13], [16, -24], [-37, 14], [-40, -36], [-12, -34], [34, 6], [-60, 2]]) por(IPE, x, z, 6 + r() * 1.4);
  for (const [x, z] of [[-62, 16], [-61, -22], [-34, -34], [-58, -36], [32, -20], [34, -36], [-36, 24], [38, 34], [30, 44], [-34, -2]]) por([COPADA, MATA][L.length % 2], x, z, 7 + r() * 2.4); for (const [x, z, h] of [[-54, 57, 9.6], [-49, 68, 7.6], [-22, 63, 7.9], [-19, 52, 7], [-36, 72, 8.4], [-52, 46, 7.4]]) por(SALGUEIRO, x, z, h); for (const [x, z, h] of [[-58, 64, 11], [-24, 46, 8.6], [-31, 76, 8], [-70, 40, 11]]) if (livre(x, z, 1)) por(GRANDE, x, z, h);
  // mata nativa: densa do lado de fora, com clareiras; do lado de dentro só bosques soltos
  const P = 5.6; for (let j = -62; j <= 52; j++) for (let i = -66; i <= 56; i++) { const x = (i + 0.15 + r() * 0.7) * P, z = (j + 0.15 + r() * 0.7) * P - 12, q = r(), q2 = r(), t = perto(x, z), fora = max(-66 - x, x - 84, -72 - z, z - 90), n = fbm(x / 46, 6, z / 46, 3); if (!livre(x, z, 2.6)) continue; const d = t.dist - t.meia; let k = fora > 0 ? 0.30 + 0.60 * suave(-0.20, 0.32, n) : 0.22 * suave(0.10, 0.42, n); if (fora <= 0 && x > -62 && x < 44 && z > -58 && z < 46) k = 0; k *= 1 - 0.55 * suave(110, 260, max(abs(x + 20), abs(z + 30))); if (d < 9) k *= 0.75; if (q > k) continue;
    const e = n > 0.18 ? (q2 < 0.55 ? MATA : q2 < 0.80 ? GRANDE : COPADA) : q2 < 0.44 ? COPADA : q2 < 0.70 ? MATA : q2 < 0.80 ? GRANDE : q2 < 0.87 ? IPE : COQUEIRO; por(e, x, z, [7.6, 8.4, 11.5, 6.8, 9][e] * (0.78 + 0.5 * r())); }
  // arbustos na beira da trilha e no pé da mata
  for (let s = 0; s < VOLTA; s += 3.1) for (const l of [-1, 1]) { if (r() > 0.52) continue; const m = em(s), o = em(s, l * (m.meia + 1.8 + r() * 7)); if (livre(o.x, o.z, 0.9) && !(o.x > -60 && o.x < 44 && o.z > -60 && o.z < 60)) por(ARBUSTO, o.x, o.z, 0.8 + r() * 1.3); }
  return L;
}

/** Material das partes de perto: luz pela forma da copa, sol atravessando a folha e vento. */
function materialPerto(e, p, u) {
  const op = { map: p.map, alphaTest: p.lenho ? 0 : 0.42, side: p.lenho ? T.FrontSide : T.DoubleSide, vertexColors: !!p.geo.attributes.color }, m = new T.MeshLambertMaterial(op); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { uTom: { value: new T.Color(...e.tom) }, uFlor: { value: e.flor || 0 }, uMeio: { value: e.meio } });
    s.vertexShader = `uniform float uT,uMeio; varying vec3 vL; varying float vD;\n` + s.vertexShader.replace('#include <beginnormal_vertex>', p.lenho ? '#include <beginnormal_vertex>' : 'vec3 objectNormal=normalize(normal*sign(normal.y+1e-4)*.45+normalize(position-vec3(0.,uMeio-.18,0.)));').replace('#include <begin_vertex>', /* glsl */`vec3 transformed=position; vL=position; vec3 raizA=instanceMatrix[3].xyz; vD=distance(raizA.xz,cameraPosition.xz);
      { vec3 ve=normalize(vec3(.86,.03,.47)*mat3(instanceMatrix)); float on=uT*1.32-dot(raizA.xz,vec2(.17,.09)), ra=sin(on)+.34*sin(on*1.73+position.y*2.7), fl=smoothstep(.2,1.,position.y); transformed+=ve*ra*fl*.008; ${p.lenho ? '' : 'transformed+=(ve*ra+vec3(0.,sin(on*3.8+dot(position,vec3(21.,9.,14.))),0.))*.0032;'} }`);
    s.fragmentShader = `varying vec3 vL; varying float vD; uniform vec3 uTom; uniform float uFlor,uRaio; ${GLSL_FOLHA}\n` + s.fragmentShader.replace('#include <map_fragment>', `{ float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(h<smoothstep(uRaio-${FAIXA}.,uRaio,vD)||h>smoothstep(.9,3.2,length(vViewPosition))) discard; } vec4 lam=texture2D(map,vMapUv${p.lenho ? '' : ',-.5'}); diffuseColor*=lam; diffuseColor.rgb=${p.lenho ? 'diffuseColor.rgb*vec3(1.,.86,.68)' : 'corFolha(diffuseColor.rgb,uTom,uFlor,vL)'};`)
      .replace('#include <normal_fragment_begin>', p.lenho ? '#include <normal_fragment_begin>' : 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    if (!p.lenho) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 so=directionalLights[0].direction; float tr=pow(max(dot(-normalize(vViewPosition),so),0.),3.); outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.030+.20*tr)*vec3(1.05,.92,.40); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `perto${p.lenho ? 1 : 0}${op.vertexColors ? 1 : 0}`; return m;
}
/** Material das fotos: gira para a câmera e mistura os dois ângulos mais próximos. */
function materialLonge(at, u, n) {
  const m = new T.MeshLambertMaterial({ map: at.cor, side: T.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { tNor: { value: at.nor } });
    s.vertexShader = `attribute vec4 aA; attribute vec4 aB; varying vec2 vU1,vU2; varying float vMx,vD,vGi,vTo; varying vec3 vEx,vEz;\n` + s.vertexShader.replace('#include <begin_vertex>', /* glsl */`vec3 pe=aA.xyz; vec2 pc=cameraPosition.xz-pe.xz; vD=length(pc); vec2 di=pc/max(vD,.01); vec3 la=vec3(di.y,0.,-di.x); float al=aA.w*aB.y; vec3 transformed=pe+la*position.x*al+vec3(0.,(position.y+.5/aB.y)*al,0.);
      float an=(atan(di.x,di.y)-aB.x)/6.2831853*${NA}.; an=mod(an+${NA * 4}.,${NA}.); float i0=floor(an); vMx=an-i0; float i1=mod(i0+1.,${NA}.); vec2 q=position.xy+.5; vec2 ce=vec2(${(1 / (NA + 1)).toFixed(8)},${(1 / n).toFixed(8)}); vU1=(vec2(i0,aB.z)+q)*ce; vU2=(vec2(i1,aB.z)+q)*ce; vGi=aB.x; vTo=aB.w;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
    s.fragmentShader = `varying vec2 vU1,vU2; varying float vMx,vD,vGi,vTo; uniform sampler2D tNor; uniform float uRaio; vec3 nLonge;\n` + s.fragmentShader.replace('#include <map_fragment>', /* glsl */`float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(h>=smoothstep(uRaio-${FAIXA}.,uRaio,vD)) discard; float mx=smoothstep(.30,.70,vMx); vec4 f1=texture2D(map,vU1,-.5),f2=texture2D(map,vU2,-.5); f1.a*=1.-mx; f2.a*=mx; vec4 ft=vec4((f1.rgb*f1.a+f2.rgb*f2.a)/max(f1.a+f2.a,.001),f1.a+f2.a); if(ft.a<.40) discard; diffuseColor.rgb=ft.rgb*ft.rgb*vTo; vec3 nn=texture2D(tNor,mx>.5?vU2:vU1).xyz*2.-1.; float cg=cos(vGi),sg=sin(vGi); nLonge=vec3(nn.x*cg+nn.z*sg,nn.y,-nn.x*sg+nn.z*cg);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(mat3(viewMatrix)*nLonge); vec3 nonPerturbedNormal=normal;').replace('#include <opaque_fragment>', /* glsl */`{ vec3 so=directionalLights[0].direction; float tr=pow(max(dot(-normalize(vViewPosition),so),0.),3.); outgoingLight=outgoingLight*.92+diffuseColor.rgb*directionalLights[0].color*(.02+.16*tr)*vec3(1.05,.92,.40); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'longe'; return m;
}

export function criarMata(app, esp) {
  const g = new T.Group(), arv = semear(), at = fotografar(app.r, esp), u = { uT: tempo, uRaio: { value: RAIO } }, n = esp.length, r = sorteio(5);
  // longe: um quadrado por árvore, em regiões
  const quad = new T.PlaneGeometry(1, 1), mL = materialLonge(at, u, n), mapa = new Map(); arv.forEach((a) => { const k = `${floor(a.x / 90)},${floor(a.z / 90)}`; let l = mapa.get(k); if (!l) mapa.set(k, l = []); l.push(a); a.tom = 0.80 + r() * 0.42; });
  for (const l of mapa.values()) { const q = new T.InstancedBufferGeometry(); q.setAttribute('position', quad.attributes.position); q.setAttribute('normal', quad.attributes.normal); q.setAttribute('uv', quad.attributes.uv); q.setIndex(quad.index); q.instanceCount = l.length; const A = new Float32Array(l.length * 4), B = new Float32Array(l.length * 4), cx = new T.Box3(), v = new T.Vector3(); l.forEach((a, i) => { const e = esp[a.e]; A.set([a.x, a.y + (0.5 - e.tam / 2) * a.h, a.z, a.h], i * 4); B.set([a.a, e.tam, a.e, a.tom], i * 4); cx.expandByPoint(v.set(a.x - a.h, a.y, a.z - a.h)); cx.expandByPoint(v.set(a.x + a.h, a.y + a.h * 1.2, a.z + a.h)); }); q.setAttribute('aA', new T.InstancedBufferAttribute(A, 4)); q.setAttribute('aB', new T.InstancedBufferAttribute(B, 4)); q.boundingSphere = cx.getBoundingSphere(new T.Sphere()); const o = new T.Mesh(q, mL); o.matrixAutoUpdate = false; g.add(o); }
  // sombra: a árvore vista pelo sol, recortada num plano virado para ele. Só existe enquanto a sombra é desenhada.
  const sombras = new T.Group(), giro = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(SOL, new T.Vector3(), new T.Vector3(0, 1, 0))), V = new T.Vector3(), E = new T.Vector3(); for (const e of esp) { const l = arv.filter((a) => a.e === e.id && abs(a.x + 22) < 210 && abs(a.z + 30) < 210); if (!l.length) continue; const q = quad.clone(), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (NA + uv.getX(i)) / (NA + 1), (e.id + uv.getY(i)) / n); const o = new T.InstancedMesh(q, new T.MeshBasicMaterial({ map: at.cor, alphaTest: 0.45, side: T.DoubleSide }), l.length), M = new T.Matrix4(); l.forEach((a, i) => { E.setScalar(a.h * e.tam); M.compose(V.set(a.x, a.y + a.h * 0.5, a.z), giro, E); o.setMatrixAt(i, M); }); o.castShadow = true; o.frustumCulled = false; sombras.add(o); } g.add(sombras);
  // perto: malhas completas, escolhidas a cada poucos metros
  const vivos = esp.map((e) => { const l = arv.filter((a) => a.e === e.id), M = l.map((a) => new T.Matrix4().compose(new T.Vector3(a.x, a.y, a.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a.a), new T.Vector3(a.h, a.h, a.h))), cap = 46, ms = e.partes.map((p) => { const o = new T.InstancedMesh(p.geo, materialPerto(e, p, u), cap); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; const c = new T.Color(); o.setColorAt(0, c); g.add(o); return o; }); return { l, M, ms, cap }; });
  const ult = new T.Vector3(1e9, 0, 0), dir = new T.Vector3(), ud = new T.Vector3(), cor = new T.Color();
  function atualizar(cam) { cam.getWorldDirection(dir); if (hypot(ult.x - cam.position.x, ult.z - cam.position.z) < 1.2 && ud.dot(dir) > 0.985) return; ult.copy(cam.position); ud.copy(dir); const hx = dir.x, hz = dir.z, hl = hypot(hx, hz) || 1, R = RAIO + 1.5; for (const v of vivos) { let k = 0; for (let i = 0; i < v.l.length && k < v.cap; i++) { const a = v.l[i], x = a.x - ult.x, z = a.z - ult.z, d = x * x + z * z; if (d > R * R) continue; const fr = (x * hx + z * hz) / hl; if (d > 90 && fr < sqrt(d) * 0.35 - a.h * 0.6) continue; for (const o of v.ms) { o.setMatrixAt(k, v.M[i]); o.setColorAt(k, cor.setScalar(a.tom)); } k++; } for (const o of v.ms) { o.count = k; o.visible = k > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } } }
  const sqrt = Math.sqrt, troncos = arv.filter((a) => a.e !== ARBUSTO).map((a) => ({ x: a.x, z: a.z, r: [0.034, 0.034, 0.040, 0.034, 0.024, 0.05][a.e] * a.h + 0.10 }));
  return { grupo: g, sombras, atualizar, troncos, arvores: arv, atlas: at };
}

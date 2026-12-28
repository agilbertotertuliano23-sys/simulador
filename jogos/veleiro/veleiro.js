// Veleiro de 13 m: casco branco com friso marinho, convés de teca, capota azul, roda de leme e mastreação completa.
import * as T from 'three';
import { juntar, caixa, cilindro, mover, pintar, loft, secao } from '../../nucleo/geo.js';
import { COMP, PROA, POCO, borda, boca, tDeZ, pele, espelhoPopa, conves } from './veleiro-forma.js';
import { panoMaterial, mestra, genoa } from './velas.js';

const BRANCO = 0xf4f3ee, MARINHO = 0x14254f, TECA = 0xb07a45, METAL = 0xc9ced2, PRETO = 0x14161a, S = [-1, 1], ZM = -1.15, TOPO = 16.5;
const cabo = (pts, r = 0.016, cor = METAL, seg = null) => { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, 'catmullrom', 0.2); return pintar(new T.TubeGeometry(c, seg ?? Math.max(1, (pts.length - 1) * 5), r, 6), cor); };
const reto = (a, b, r = 0.014, cor = METAL) => cabo([a, b], r, cor, 1);
/** Ponto na borda, a d metros para dentro e h acima. */
const naBorda = (z, s, d = 0.09, h = 0) => { const t = tDeZ(z); return [s * Math.max(0.02, boca(t) - d), borda(t) + h, z]; };

/** Brilho da água dançando por baixo do que está perto da linha d'água. */
export function banhar(m, u, extraV = '', extraF = '') {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vNo; varying vec2 vS;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vNo=normal; vS=uv; ${extraV}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vNo; varying vec2 vS; uniform float uCamada[7],uTempo,uMetros; uniform sampler2D uCampo,tCaus;').replace('#include <color_fragment>', `#include <color_fragment>\n${extraF}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float da=texture2D(tCaus,(vO.zy*vec2(1.,1.)+vec2(vO.x*.4+uTempo*.06,uTempo*.03))/uMetros*1.5).r; reflectedLight.indirectDiffuse+=diffuseColor.rgb*uCamada[6]*vec3(.04,.165,.165)*exp(-max(vO.y,0.)*.75)*(.55+.45*max(-vNo.y+.2,0.))*(.45+.55*da*uCamada[3]); }'); }; return m;
}
/** Tábuas de teca com calafeto escuro, acompanhando a borda. */
const TECA_GLSL = /* glsl */`{ float x=vO.x*(1.+.05*sin(vO.z*.2)), w=fwidth(x)*8.; float k=x*13.5, id=floor(k), f=abs(fract(k)-.5)*2.; float cal=smoothstep(.86-w*1.6,.93,f)*(1.-smoothstep(.25,.9,w)); float ve=texture2D(uCampo,vec2(id*.173,vO.z*.09+id*.37)).r, fi=texture2D(uCampo,vec2(vO.x*2.1,vO.z*.35+id)).a; float topo=smoothstep(.96,.99,abs(fract(vO.z*.29+id*.37)-.5)*2.);
  vec3 t=vec3(.66,.445,.245)*(.80+ve*.40+(fi-.5)*.30); t=mix(t,vec3(.05,.045,.04),max(cal,topo*.6*(1.-smoothstep(.2,.7,w)))*.80); diffuseColor.rgb=mix(vec3(.60,.42,.25),t,uCamada[1]); }`;

export function criarVeleiro(env, u) {
  const g = new T.Group(); g.name = 'veiculo'; const por = (geo, m, pai = g) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const mCasco = banhar(new T.MeshPhysicalMaterial({ color: BRANCO, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.06, envMap: env, envMapIntensity: 0.75 }), u, '', /* glsl */`{ float px=fwidth(vO.y)+.002; vec3 az=vec3(.012,.026,.095); float b=vS.x; float fr=smoothstep(.150-px,.150+px,b)*(1.-smoothstep(.195-px,.195+px,b)); float l=smoothstep(.27+px,.27-px,vO.y)*(1.-smoothstep(.20+px,.20-px,vO.y)*step(.14,vO.y))*1.; l=max(l,smoothstep(.135+px,.135-px,vO.y)); diffuseColor.rgb=mix(diffuseColor.rgb,az,max(fr,l)); }`);
  const mPeca = banhar(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.0, envMap: env, envMapIntensity: 0.7 }), u), mMetal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.85, envMap: env, envMapIntensity: 1.1 }), mTeca = banhar(new T.MeshStandardMaterial({ roughness: 0.72, envMap: env, envMapIntensity: 0.4 }), u, '', TECA_GLSL), mLona = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide, envMap: env, envMapIntensity: 0.35 });
  por(pele(), mCasco); { const p = espelhoPopa(), uv = new Float32Array(p.attributes.position.count * 2); for (let i = 0; i < uv.length / 2; i++) uv[i * 2] = borda(1) - p.attributes.position.getY(i); p.setAttribute('uv', new T.BufferAttribute(uv, 2)); mCasco.side = T.DoubleSide; por(p, mCasco); }
  // teca: convés, bancos e estrado do poço
  const pecaTeca = (l, a, p, pos) => mover(new T.BoxGeometry(l, a, p), pos); const cv = conves(); por(juntar([cv, pecaTeca(1.98, 0.03, 4.4, [0, 0.60, 4.25]), ...S.map((s) => pecaTeca(0.46, 0.04, 2.0, [s * 0.77, 1.02, 3.2])), pecaTeca(1.3, 0.03, 0.55, [0, 0.55, 6.35])]), mTeca);

  const pc = [], mt = [], ln = [];
  // verdugo de madeira na borda
  for (const s of S) pc.push(cabo(Array.from({ length: 24 }, (_, i) => naBorda(PROA + 0.02 + (COMP - 0.08) * i / 23, s, 0.015, 0.035)), 0.034, 0x8a5a30, 90)); pc.push(cabo([naBorda(6.42, -1, 0.02, 0.035), naBorda(6.42, -0.62 / 1.6, 0.02, 0.035)], 0.03, 0x8a5a30, 2), cabo([naBorda(6.42, 1, 0.02, 0.035), naBorda(6.42, 0.62 / 1.6, 0.02, 0.035)], 0.03, 0x8a5a30, 2));
  // poço
  for (const s of S) pc.push(caixa(0.05, 0.66, 4.45, [s * (POCO.l - 0.01), 0.93, 4.27], undefined, BRANCO), caixa(0.44, 0.40, 2.0, [s * 0.78, 0.80, 3.2], undefined, BRANCO)); pc.push(caixa(2.0, 0.74, 0.05, [0, 0.92, POCO.z0 + 0.02], undefined, BRANCO), caixa(1.24, 0.04, 0.6, [0, 0.52, 6.4], undefined, BRANCO));
  // cabine com vigias escuras, trilhos de madeira e gaiutas
  const cab = [[-3.75, 0.30, 0.02], [-3.55, 0.60, 0.15], [-3.0, 0.82, 0.27], [-2.0, 1.00, 0.37], [-0.5, 1.10, 0.43], [1.0, 1.12, 0.46], [2.02, 1.08, 0.46], [2.12, 1.04, 0.44]].map(([z, l, h]) => { const y = borda(tDeZ(z)) - 0.06; return Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = 0.42; return [Math.sign(c) * Math.abs(c) ** n * l * (s > 0 ? 1 - 0.10 * s : 1), y + (s > 0 ? Math.abs(s) ** n * (h + 0.06) + 0.05 * (1 - c * c) * s : -0.05), z]; }); }); pc.push(loft(cab, { cor: BRANCO }));
  for (const s of S) { for (const [z, c] of [[-1.55, 1.15], [0.15, 1.35], [1.45, 0.62]]) { const l = 0.985 + (z + 1.55) * 0.028 + (z > 1 ? -0.01 : 0); pc.push(caixa(0.03, 0.17, c, [s * l, borda(tDeZ(z)) + 0.20, z], [0, s * (z < -1 ? -0.075 : -0.02), s * 0.07], PRETO)); } pc.push(cabo([[s * 0.62, 1.72, -2.3], [s * 0.70, 1.755, -0.8], [s * 0.72, 1.745, 0.7]], 0.026, TECA, 10)); }
  const gaiuta = (x, z, l, y) => { pc.push(caixa(l + 0.08, 0.06, l + 0.08, [x, y, z], [0.03, 0, 0], METAL), caixa(l, 0.075, l, [x, y + 0.004, z], [0.03, 0, 0], PRETO)); }; gaiuta(0, -4.35, 0.52, 1.46); gaiuta(0, -2.65, 0.56, 1.66); pc.push(cilindro(0.15, 0.17, 0.10, [0.0, 1.50, -5.05], undefined, METAL, 20), cilindro(0.05, 0.05, 0.16, [0.0, 1.56, -5.05], undefined, PRETO, 12));
  // toalha listrada na cabine
  for (let i = 0; i < 9; i++) ln.push(caixa(0.062, 0.02, 0.98, [0.16 + i * 0.062, 1.755 - 0.0022 * i * i, -0.35], [0, 0.0, -0.02 - i * 0.006], i % 2 ? 0x2f86c4 : 0xf2f3f1));
  // capota: arco marinho na frente, corpo claro atrás
  const domo = (z0, z1, cor, f = 1) => { const sec = []; for (let i = 0; i <= 10; i++) { const k = i / 10, z = z0 + (z1 - z0) * k, q = Math.max(-0.999, (z - 2.35) / 1.18), r = Math.sqrt(1 - q * q) * f; sec.push(Array.from({ length: 25 }, (_, j) => { const a = j / 24 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.72 * 1.20 * Math.min(1, 0.30 + r * 0.76), 1.28 + Math.abs(s) ** 0.80 * 1.02 * r, z]; })); } return loft(sec, { fechado: false, tampas: false, cor }); }; ln.push(domo(1.20, 2.50, MARINHO, 1.012), domo(2.46, 2.92, 0xeceae2)); ln.push(pintar(mover(new T.CircleGeometry(1, 32, 0, Math.PI), [0, 1.28, 2.90], undefined, [1.10, 0.90, 1]), 0xf1efe8)); mt.push(cabo(Array.from({ length: 15 }, (_, j) => { const a = j / 14 * Math.PI; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72 * 1.2, 1.28 + Math.sin(a) ** 0.8 * 1.035, 2.51]; }), 0.018));
  // roda de leme no pedestal
  pc.push(loft([secao(0, 0.17, 0.15, 0, 3, 20), secao(0.5, 0.12, 0.11, 0, 3, 20), secao(0.86, 0.16, 0.13, 0.03, 3, 20), secao(0.98, 0.15, 0.10, 0.05, 3, 20)], { cor: BRANCO }).applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2)).translate(0, 0.6, 4.75), cilindro(0.10, 0.10, 0.05, [0, 1.62, 4.68], [0.5, 0, 0], PRETO, 20));
  const roda = new T.Group(); roda.position.set(0, 1.42, 4.98); por(juntar([pintar(new T.TorusGeometry(0.62, 0.024, 10, 48), 0xe4e6e7), ...Array.from({ length: 8 }, (_, i) => mover(cilindro(0.011, 0.011, 0.6, [0, 0.3, 0], undefined, METAL, 6), [0, 0, 0], [0, 0, i * Math.PI / 4])), cilindro(0.06, 0.06, 0.09, [0, 0, 0], [Math.PI / 2, 0, 0], METAL, 14)]), mMetal, roda); g.add(roda);
  // catracas, cunhos, balaústres e cabos de guarda
  for (const s of S) { for (const z of [2.35, 3.75]) mt.push(cilindro(0.085, 0.12, 0.13, [...naBorda(z, s, 0.42, 0.06)], undefined, METAL, 20), cilindro(0.095, 0.075, 0.09, [...naBorda(z, s, 0.42, 0.165)], undefined, 0xe8eaeb, 20)); for (const z of [-5.6, -0.2, 6.0]) { const [x, y] = naBorda(z, s, 0.16, 0.05); mt.push(caixa(0.03, 0.035, 0.26, [x, y, z], undefined, METAL)); }
    const zs = [-5.0, -3.6, -2.1, -0.6, 0.9, 2.4, 3.9, 5.3]; zs.forEach((z) => mt.push(reto(naBorda(z, s, 0.07), naBorda(z, s, 0.05, 0.64), 0.013))); for (const h of [0.34, 0.63]) mt.push(cabo([naBorda(-6.0, s, 0.05, h), ...zs.map((z) => naBorda(z, s, 0.055, h)), naBorda(6.2, s, 0.05, h)], 0.0075, METAL, 40)); }
  mt.push(cabo([naBorda(-5.5, -1, 0.05, 0.02), naBorda(-5.9, -1, 0.02, 0.64), [0, 2.16, -6.72], naBorda(-5.9, 1, 0.02, 0.64), naBorda(-5.5, 1, 0.05, 0.02)], 0.017, METAL, 40), cabo([naBorda(-6.0, -1, 0.05, 0.34), [0, 1.86, -6.62], naBorda(-6.0, 1, 0.05, 0.34)], 0.013, METAL, 20));
  for (const s of S) mt.push(cabo([naBorda(5.3, s, 0.06, 0.02), naBorda(5.5, s, 0.05, 0.62), [s * 1.50, 1.88, 6.35], [s * 0.72, 1.88, 6.42], [s * 0.72, 1.24, 6.38]], 0.016, METAL, 30));
  mt.push(mover(caixa(0.07, 0.10, 0.62, [0, 0, 0], undefined, METAL), [0, 1.52, -6.66], [0.18, 0, 0]), mover(caixa(0.30, 0.03, 0.22, [0, 0, 0], undefined, 0x9aa0a5), [0, 1.42, -6.98], [0.5, 0, 0]));
  // boia salva-vidas e bandeira de popa
  const boia = pintar(new T.TorusGeometry(0.30, 0.085, 14, 40), 0xf06a1c); { const c = boia.attributes.color, p = boia.attributes.position, b = new T.Color(0xf5f3ee); for (let i = 0; i < p.count; i++) if (Math.abs(((Math.atan2(p.getY(i), p.getX(i)) / 1.5708 + 4.5) % 1) - 0.5) < 0.12) c.setXYZ(i, b.r, b.g, b.b); } ln.push(mover(boia, [-1.18, 1.62, 6.42], [0.1, 0, 0]));
  mt.push(reto([1.30, 1.25, 6.42], [1.38, 2.65, 6.78], 0.016, 0xc9a26a)); const pano = new T.PlaneGeometry(0.78, 0.50, 12, 6); pintar(pano, 0xb3151c); pano.translate(0.39, 0, 0); const band = por(pano, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9, envMap: env, emissive: 0x3a0406 })); band.position.set(1.375, 2.36, 6.76); const bp = pano.attributes.position.array.slice();
  // mastro, cruzetas e cabos fixos
  const mastro = cilindro(0.075, 0.115, TOPO - 1.6, [0, 1.6 + (TOPO - 1.6) / 2, ZM], undefined, 0xdfe2e4, 20); mover(mastro, [0, 0, 0], [0, 0, 0], [1, 1, 1]); mt.push(mastro, cilindro(0.01, 0.01, 0.8, [0, TOPO + 0.4, ZM], undefined, PRETO, 6), caixa(0.05, 0.05, 0.5, [0, TOPO + 0.02, ZM + 0.1], undefined, METAL));
  const cr = [[6.6, 0.95], [11.2, 0.70]]; for (const s of S) { const ch = naBorda(ZM + 0.15, s, 0.10, 0.02); for (const [y, l] of cr) mt.push(reto([0, y, ZM], [s * l, y + 0.05, ZM + 0.18], 0.026, 0xdfe2e4)); mt.push(cabo([ch, [s * 0.95, 6.65, ZM + 0.18], [s * 0.70, 11.25, ZM + 0.18], [0, TOPO - 0.5, ZM]], 0.011, METAL, 24), reto(naBorda(ZM - 0.45, s, 0.12, 0.02), [0, 6.4, ZM], 0.011), reto(naBorda(ZM + 0.75, s, 0.12, 0.02), [0, 6.4, ZM], 0.011), reto([s * 0.95, 6.65, ZM + 0.18], [0, 11.0, ZM], 0.009)); }
  mt.push(reto([0, 1.62, -6.45], [0, 14.3, ZM - 0.12], 0.016, 0xe6e8e9), reto([0, TOPO - 0.05, ZM], [0, 5.0, 5.2], 0.012), reto([0, 5.0, 5.2], [-1.2, 1.3, 6.4], 0.011), reto([0, 5.0, 5.2], [1.2, 1.3, 6.4], 0.011));
  por(juntar(pc), mPeca); por(juntar(mt), mMetal); por(juntar(ln), mLona);
  // retranca: gira com a escota
  const ret = new T.Group(); ret.position.set(0, 2.62, ZM); por(juntar([cilindro(0.075, 0.075, 5.35, [0, 0.0, 2.72], [Math.PI / 2, 0, 0], 0xdfe2e4, 16), cilindro(0.09, 0.09, 0.06, [0, 0, 5.40], [Math.PI / 2, 0, 0], PRETO, 16)]), mMetal, ret); g.add(ret); const burro = por(new T.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: 0xd8dadb, roughness: 0.6 })), escota = burro.clone(), escG = burro.clone(); g.add(escota, escG);
  const mP = panoMaterial(u); mP.envMap = env; const vm = mestra(mP, ZM), vg = genoa(mP, -6.42, ZM); g.add(vm.obj, vg.obj); const a = new T.Vector3(), b = new T.Vector3(), Y = new T.Vector3(0, 1, 0); const liga = (o, p, q) => { o.position.copy(p); b.subVectors(q, p); o.scale.set(1, b.length(), 1); o.quaternion.setFromUnitVectors(Y, b.normalize()); };
  /** ang: retranca (rad, + boreste); enche: -1..1 lado do pano; bate: 0..1. */
  g.userData = { roda, arrumar(ang, enche, bate, leme, t, ventoLocal) {
    ret.rotation.y = ang; vm.armar(ang, enche, bate, t); const ag = Math.sign(ang || enche || 1) * (0.20 + Math.abs(ang) * 0.72); vg.armar(ag, enche, bate, t + 1.7); roda.rotation.z = -leme * 2.2;
    const s = Math.sin(ang), k = Math.cos(ang), f = new T.Vector3(); a.set(s * 4.2, 2.55, ZM + k * 4.2); liga(escota, f.set(0, 1.25, 2.95), a.clone()); a.set(s * 1.5, 2.55, ZM + k * 1.5); liga(burro, f.set(0, 1.75, ZM + 0.1), a.clone()); a.set(Math.sin(ag) * 4.3, 1.74, -6.42 + Math.cos(ag) * 4.3); liga(escG, f.set(Math.sign(ag) * 1.5, 1.3, 2.35), a.clone());
    band.rotation.y = -ventoLocal - Math.PI / 2; const q = pano.attributes.position; for (let i = 0; i < q.count; i++) { const x = bp[i * 3]; q.setZ(i, Math.sin(x * 7 - t * 9) * 0.07 * x); q.setY(i, bp[i * 3 + 1] - x * x * 0.10); } q.needsUpdate = true; pano.computeVertexNormals(); } };
  g.userData.arrumar(0.35, 1, 0, 0, 0, 1.5); return g;
}

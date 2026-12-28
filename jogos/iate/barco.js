// Iate esportivo de 16 m: costado dourado com janela facetada, fundo azul-marinho, teto rígido, solários e popa aberta. Proa em -Z.
import * as T from 'three';
import { juntar, pintar, mover, caixa, cilindro, loft, secao } from '../../nucleo/geo.js';
import { Z0, zt, tz, boca, alto, borda, cinta, quina, quilha, costado, conves, JANELA as J, BARRIGA, faixa, manto, cano, aoLongo } from './barco-forma.js';

const OURO = 0xffffff, NAVAL = 0x0a1a33, BEGE = 0xc3b5a2, TAUPE = 0x7d6d60, PRETO = 0x090b10, ESCURO = 0x15181f;
const S = [-1, 1], esp = (p, s) => [p[0] * s, p[1], p[2]];
/** Estofado: caixa de cantos bem redondos. l largura, a altura, p comprimento. */
const estofado = (l, a, p, pos, rot = [0, 0, 0], cor = BEGE) => mover(loft([[-0.5, 0.80, 0.55], [-0.485, 0.92, 0.80], [-0.44, 0.985, 0.95], [-0.36, 1, 1], [0.36, 1, 1], [0.44, 0.985, 0.95], [0.485, 0.92, 0.80], [0.5, 0.80, 0.55]].map(([k, fx, fy]) => secao(k * p, l / 2 * fx, a / 2 * fy, 0, 5, 28)), { cor }), pos, rot);

function costados() {
  const dentro = (d, h) => (t) => [Math.max(0, boca(t) - d), alto(t) + h, zt(t)];
  const ouro = [...faixa(borda, cinta, OURO, { barriga: BARRIGA, m: 8, n: 96 }), ...faixa(dentro(0.07, 0.05), borda, OURO, { m: 2, n: 96 }), // costado e quebra da borda
    ...S.map((s) => manto((u, v) => { const t = 0.002 + u * 0.448, x = (boca(t) - 0.07) * v, z = zt(t); return [s * x, conves(x, z), z]; }, OURO, 60, 12)), // convés de proa
    ...faixa(dentro(0.56, 0.05), dentro(0.07, 0.05), OURO, { de: 0.45, ate: 1, m: 2 }), ...faixa((t) => [boca(t) - 0.58, 0.95, zt(t)], dentro(0.56, 0.05), OURO, { de: 0.45, ate: 0.99, m: 1 }), // ombros da cabine
    ...S.map((s) => mover(loft([[-0.62, 0.12, 0.05, -0.14], [-0.50, 0.255, 0.16, -0.05], [-0.25, 0.30, 0.25, 0], [0.42, 0.31, 0.27, 0], [0.53, 0.30, 0.25, 0], [0.57, 0.26, 0.21, 0]].map(([z, rx, ry, cy]) => secao(z, rx, ry, cy, 6, 28)), { cor: OURO }), [s * 1.84, 1.38, 7.08])), // ombreiras da popa
    ...S.map((s) => mover(loft([secao(-0.30, 0.16, 0.02, 0, 5), secao(-0.24, 0.20, 0.045, 0, 5), secao(0.26, 0.20, 0.045, 0, 5), secao(0.32, 0.16, 0.02, 0, 5)], { cor: OURO }), [s * 1.84, 1.655, 7.18])),
    loft([secao(-0.16, 0.03, 0.02, 0, 3), secao(-0.06, 0.13, 0.055, 0, 3), secao(0.25, 0.34, 0.07, 0, 3), secao(0.6, 0.55, 0.06, 0, 3)], { cor: OURO }).translate(0, 1.76, Z0 + 0.02), // bico
    ...S.flatMap((s) => [mover(caixa(0.42, 1.12, 0.10, [0, 0, 0], [0, 0, 0], OURO), [s * 1.84, 0.80, 7.62])])];
  const naval = [...faixa(cinta, quina, NAVAL, { m: 3 }), ...faixa(quina, quilha, NAVAL, { m: 4 }), ...faixa((t) => { const q = quina(t); return [q[0] + 0.05 * Math.min(1, t * 6), q[1] - 0.02, q[2]]; }, (t) => { const q = quina(t); return [q[0] - 0.03, q[1] - 0.05, q[2]]; }, NAVAL, { m: 1, de: 0.06 })];
  return { ouro, naval };
}
function janelas() {
  const op = { de: J.de, ate: J.ate, n: 126, m: 2 }, trilho = [...aoLongo(J.topo, J.de, J.ate, 126), ...aoLongo(J.base, J.ate, J.de, 126).slice(1, -1)];
  return { clara: faixa(J.topo, J.meio, 0xffffff, op), escura: faixa(J.meio, J.base, 0xffffff, op), friso: S.map((s) => cano(trilho.map((p) => esp(p, s)), 0.024, 260, true)),
    juntas: S.flatMap((s) => [0.45, 0.545, 0.64, 0.735, 0.83, 0.905].map((t) => cano([J.topo(t), J.meio(t), J.meio(t), J.base(t + 0.004)].map((p) => esp([p[0] + 0.004, p[1], p[2]], s)), 0.007, 14))) };
}
/** Teto rígido: casca abaulada com cantos redondos; f = +1 pele de cima, -1 forro. */
const teto = (u, v, f = 1) => { const z = 0.05 + u * 5.15, a = v * 2 - 1, larg = 1.20 + 0.50 * Math.sin(Math.min(1, u * 3.2) * Math.PI / 2) - 0.10 * Math.max(0, u - 0.7) / 0.3, curva_ = 0.10 * Math.sin(u * 2.6), fundo = 0.28 * (1 - a * a) * (u < 0.5 ? -1 : 0.7) * Math.abs(u * 2 - 1) ** 4; return [a * larg, 3.03 + curva_ + 0.13 * (1 - Math.abs(a) ** 2.6) + f * 0.035 * (1 - Math.abs(a) ** 8) * Math.min(1, u * 12, (1 - u) * 12), z + fundo]; };
/** Para-brisa envolvente: base no convés, topo na frente do teto. */
const base = [[0, -1.95], [0.62, -1.82], [1.16, -1.36], [1.52, -0.55], [1.66, 0.55], [1.68, 1.75]], topo = [[0, -0.10], [0.55, -0.05], [0.98, 0.16], [1.28, 0.62], [1.46, 1.35], [1.56, 2.30]];
const noArco = (l, k) => { const q = Math.min(l.length - 1.001, k * (l.length - 1)), i = q | 0, f = q - i, h = (a, b, c, d) => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3), P = (j, c) => (j < 0 ? (c ? l[-j][1] : -l[-j][0]) : l[Math.min(l.length - 1, j)][c]); return [0, 1].map((c) => h(P(i - 1, c), P(i, c), P(i + 1, c), P(i + 2, c))); };
const vidroP = (k, v) => { const a = Math.abs(k), s = Math.sign(k) || 1, b = noArco(base, a), c = noArco(topo, a), yb = Math.max(conves(b[0], b[1]), alto(tz(b[1])) + 0.05) - 0.01, yt = 3.03 + 0.02 * a; return [s * (b[0] + (c[0] - b[0]) * v + 0.05 * Math.sin(v * 3.14)), yb + (yt - yb) * v, b[1] + (c[1] - b[1]) * v]; };

function pessoa(x, y, z) {
  const pele = 0xb98463, camisa = 0xe9e6e0; return [pintar(mover(new T.SphereGeometry(0.115, 18, 14), [x, y + 0.72, z - 0.02], [0, 0, 0], [0.92, 1.12, 1]), pele), pintar(mover(new T.SphereGeometry(0.122, 18, 10, 0, 6.3, 0, 1.45), [x, y + 0.745, z + 0.012], [0.22, 0, 0], [0.96, 1.08, 1.04]), 0x241a14), cilindro(0.05, 0.06, 0.12, [x, y + 0.58, z], [0, 0, 0], pele, 12),
    mover(loft([secao(-0.30, 0.17, 0.12, 0, 3, 20), secao(-0.05, 0.19, 0.125, 0, 3, 20), secao(0.16, 0.225, 0.12, 0, 3, 20), secao(0.24, 0.12, 0.08, 0, 2.5, 20)], { cor: camisa }), [x, y + 0.30, z], [-Math.PI / 2, 0, 0]),
    ...S.flatMap((s) => [pintar(cano([[x + s * 0.215, y + 0.47, z], [x + s * 0.27, y + 0.26, z - 0.10], [x + s * 0.15, y + 0.24, z - 0.40]], 0.045, 14), camisa), pintar(mover(new T.SphereGeometry(0.045, 10, 8), [x + s * 0.14, y + 0.245, z - 0.42]), pele), pintar(cano([[x + s * 0.09, y + 0.02, z], [x + s * 0.11, y + 0.02, z - 0.42], [x + s * 0.11, y - 0.42, z - 0.46]], 0.07, 14), 0x2b3242)])];
}
function interior() {
  const enc = (x) => [estofado(0.62, 0.17, 0.62, [x, 1.62, 2.05], [0.05, 0, 0], ESCURO), estofado(0.58, 0.17, 0.86, [x, 2.02, 2.38], [1.42, 0, 0], ESCURO), estofado(0.36, 0.13, 0.24, [x, 2.52, 2.46], [1.42, 0, 0], ESCURO), cilindro(0.08, 0.14, 0.6, [x, 1.25, 2.1], [0, 0, 0], PRETO, 16)];
  const ripas = Array.from({ length: 11 }, (_, i) => caixa(0.012, 0.006, 0.95, [-1.6 + i * 0.32, 0.503, 7.92], [0, 0, 0], 0x3c322b));
  return [caixa(3.3, 0.05, 7.2, [0, 0.93, 1.6], [0, 0, 0], TAUPE), ...enc(-0.62), ...enc(0.62), ...pessoa(-0.62, 1.72, 2.02),
    estofado(2.9, 0.62, 0.75, [0, 1.80, 0.15], [0.16, 0, 0], PRETO), caixa(0.9, 0.30, 0.03, [-0.62, 2.13, 0.40], [-0.5, 0, 0], 0x0d1d2c), mover(pintar(new T.TorusGeometry(0.19, 0.022, 8, 28), 0x2a2d33), [-0.62, 1.98, 1.42 - 0.72], [-0.45, 0, 0]),
    caixa(2.72, 0.42, 2.7, [0, 1.12, 5.75], [0, 0, 0], TAUPE), ...[-1, 0, 1].flatMap((k) => [estofado(0.86, 0.24, 1.95, [k * 0.885, 1.43, 5.65]), estofado(0.86, 0.30, 0.52, [k * 0.885, 1.40, 6.82]), estofado(0.88, 0.20, 0.80, [k * 0.885, 1.80, 4.50], [1.30, 0, 0])]), // solário de popa com encosto
    ...S.map((s) => estofado(0.27, 0.40, 2.5, [s * 1.55, 1.76, 5.05], [0.125, 0, s * 0.10], PRETO)), // rolos laterais
    caixa(2.95, 0.10, 0.62, [0, 1.22, 7.28], [0, 0, 0], TAUPE), caixa(2.90, 0.36, 0.10, [0, 0.99, 7.55], [0, 0, 0], PRETO), caixa(2.95, 0.34, 0.16, [0, 0.66, 7.58], [0, 0, 0], TAUPE),
    mover(loft([secao(-0.62, 1.86, 0.06, 0, 8, 32), secao(-0.55, 1.95, 0.08, 0, 8, 32), secao(0.40, 1.95, 0.08, 0, 7, 32), secao(0.52, 1.86, 0.075, 0, 6, 32), secao(0.58, 1.70, 0.05, 0, 5, 32)], { cor: TAUPE }), [0, 0.42, 7.92]), ...ripas,
    ...S.map((s) => estofado(1.02, 0.17, 2.75, [s * 0.86, conves(0.86, -4.1) + 0.07, -4.1], [-0.022, 0, -s * 0.07])), estofado(0.62, 0.17, 1.35, [0, conves(0, -3.4) + 0.07, -3.4], [-0.02, 0, 0])]; // solário de proa
}

/** Luz da água no casco: sobe da linha d'água e some acima do costado. */
const banhar = (m, uB) => { m.onBeforeCompile = (s) => { s.uniforms.uBanho = uB; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlt; uniform float uBanho;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.004,.050,.135)*uBanho*pow(1.-smoothstep(-.1,1.25,vAlt),1.6);'); }; return m; };

export function criarBarco(env) {
  const uB = { value: 0 };
  const { ouro, naval } = costados(), jan = janelas(), fis = (o) => new T.MeshPhysicalMaterial({ envMap: env, side: T.DoubleSide, ...o });
  const mOuro = banhar(fis({ color: 0xdfb24c, metalness: 0.78, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 1.8, emissive: 0x3a2809 }), uB), mFriso = new T.MeshStandardMaterial({ color: 0xffcf6a, metalness: 0.9, roughness: 0.22, envMap: env, envMapIntensity: 1.8, emissive: 0x33210a });
  const mNaval = banhar(fis({ vertexColors: true, metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 }), uB), mInt = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMap: env, envMapIntensity: 0.65, side: T.DoubleSide });
  const mPreto = fis({ color: 0x07090d, metalness: 0.3, roughness: 0.25, clearcoat: 1, envMapIntensity: 1 }), mVidro = fis({ color: 0x070c14, metalness: 0.1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.3, transparent: true, opacity: 0.62, depthWrite: false }), mAco = new T.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 1, roughness: 0.16, envMap: env, envMapIntensity: 1.8, emissive: 0x15161a });
  const g = new T.Group(); g.name = 'veiculo'; g.userData.banho = uB; const por = (l, m) => { const q = new T.Mesh(juntar(l), m); g.add(q); return q; };
  por(ouro, mOuro); por(naval, mNaval); por(interior(), mInt);
  por(jan.clara, fis({ color: 0xa9a594, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5, emissive: 0x14130f })); por(jan.escura, banhar(fis({ color: 0x071022, metalness: 0.3, roughness: 0.07, clearcoat: 1, envMapIntensity: 1.2 }), uB));
  // teto: pele azul-marinho, forro bege, friso dourado na volta
  por([manto((u, v) => teto(u, v, 1), 0x101a2c, 32, 24)], mNaval); por([manto((u, v) => teto(u, v, -1), 0x8f8374, 32, 24)], mInt);
  por([...jan.friso, cano([...aoLongo((k) => teto(k, 0), 1, 0, 30), ...aoLongo((k) => teto(0, k), 0.04, 0.96, 20), ...aoLongo((k) => teto(k, 1), 0, 1, 30)], 0.036, 200), cano(aoLongo((k) => teto(1, k), 0, 1, 16), 0.026, 40)], mFriso);
  // estrutura preta: colunas, molduras do vidro, arco da antena, escotilha de proa
  const coluna = (a, b, l, p) => { const d = new T.Vector3(...b).sub(new T.Vector3(...a)), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), c = new T.BoxGeometry(l, d.length(), p); c.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...a).addScaledVector(d, 0.5), q, new T.Vector3(1, 1, 1))); return c; };
  por([...S.flatMap((s) => [coluna([s * 1.66, 1.92, 3.45], [s * 1.60, 3.06, 4.45], 0.09, 0.30), coluna([s * 1.67, 2.02, 1.80], [s * 1.56, 3.05, 2.36], 0.07, 0.13), cano(aoLongo((v) => vidroP(s * 0.52, v), 0, 1, 10), 0.038, 20)]), cano(aoLongo((v) => vidroP(0, v), 0, 1, 10), 0.020, 20), cano(aoLongo((k) => vidroP(k, 0.0), -1, 1, 40), 0.045, 90), cano(aoLongo((k) => vidroP(k, 1.0), -1, 1, 40), 0.035, 90),
    cano([[-0.30, 3.24, 3.35], [-0.34, 3.52, 3.50], [-0.30, 3.60, 3.54], [0.30, 3.60, 3.54], [0.34, 3.52, 3.50], [0.30, 3.24, 3.35]], 0.032, 50), estofado(1.12, 0.15, 1.55, [0, conves(0, -5.0) + 0.12, -4.95], [-0.03, 0, 0]), ...jan.juntas], mPreto);
  por([manto((u, v) => vidroP(u * 2 - 1, v), 0xffffff, 48, 6)], mVidro).renderOrder = 6;
  // aço: verdugos, corrimão baixo da proa e cunhos
  por(S.flatMap((s) => [cano(aoLongo((t) => esp([boca(t) + 0.022, alto(t) - 0.03, zt(t)], s), 0.0, 0.965, 60), 0.020, 160), cano(aoLongo((t) => esp(costado(t, alto(t) - 0.17, 0.012), s), 0.015, 0.955, 60), 0.011, 160), cano(aoLongo((t) => esp([boca(t) - 0.17, alto(t) + 0.07 + 0.13 * Math.sin(Math.min(1, (t - 0.03) * 22, (0.37 - t) * 22) * 1.57), zt(t)], s), 0.03, 0.37, 30), 0.014, 90),
    ...[0.075, 0.13, 0.19, 0.25, 0.31].map((t) => cilindro(0.011, 0.011, 0.16, [s * (boca(t) - 0.17), alto(t) + 0.12, zt(t)], [0, 0, 0], 0xffffff, 6)), ...[0.045, 0.22, 0.60, 0.88].flatMap((t) => [cilindro(0.016, 0.016, 0.26, [s * (boca(t) - 0.10), alto(t) + 0.10, zt(t)], [Math.PI / 2, 0, 0], 0xffffff, 8), cilindro(0.018, 0.018, 0.08, [s * (boca(t) - 0.10), alto(t) + 0.06, zt(t)], [0, 0, 0], 0xffffff, 8)])]), mAco);
  const luz = (cor, k, ...l) => g.add(new T.Mesh(juntar(l), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(k) })));
  luz(0xff2412, 2.6, ...S.flatMap((s) => [0, 1, 2].map((i) => new T.BoxGeometry(0.40, 0.045, 0.04).translate(s * 1.84, 1.50 - i * 0.065, 7.655))));
  luz(0xffd9a0, 1.5, new T.BoxGeometry(2.8, 0.022, 0.03).translate(0, 0.80, 7.62), ...S.map((s) => new T.BoxGeometry(0.02, 0.018, 3.6).translate(s * 1.62, 1.02, 3.0)), new T.BoxGeometry(2.2, 0.018, 0.03).translate(0, 2.99, 3.2));
  luz(0x38ff7a, 2.2, new T.SphereGeometry(0.045, 10, 8).scale(1, 0.6, 1.6).translate(boca(0.43) - 0.05, alto(0.43) + 0.07, zt(0.43))); luz(0xff3030, 2.2, new T.SphereGeometry(0.045, 10, 8).scale(1, 0.6, 1.6).translate(-boca(0.43) + 0.05, alto(0.43) + 0.07, zt(0.43))); luz(0xffffff, 2.6, new T.SphereGeometry(0.035, 10, 8).translate(0, 3.65, 3.54));
  return g;
}

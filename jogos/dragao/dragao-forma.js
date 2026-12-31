// Anatomia do dragão: tronco magro e musculoso, cauda longa com lâminas serrilhadas dos dois lados e asas de braço nu até o cotovelo. Frente = -Z, metros.
import * as T from 'three';
import { une, tira, elipsoide, capsula, malhar, pousar } from '../../nucleo/esculpir.js';

/** Meia largura da cauda em z (de 3 a 21). */
const cauda = (z) => { const k = Math.min(1, Math.max(0, (z - 2.5) / 18.7)); return 0.68 * (1 - k) ** 0.80 + 0.045; };
export function campo(x, y, z) {
  let d = 9;
  if (z < 9) {
    d = une(elipsoide(x, y + 0.10, z + 1.75, 1.02, 1.22, 2.35), elipsoide(x, y + 0.02, z - 1.0, 0.72, 0.80, 2.6), 0.55); // caixa do peito e cintura
    d = une(d, elipsoide(x - 0.34, y + 0.95, z + 2.35, 0.42, 0.42, 1.25), 0.30); // peitoral
    d = une(d, elipsoide(x - 0.42, y - 0.62, z + 1.1, 0.36, 0.34, 2.3), 0.28); // músculo do dorso
    d = une(d, elipsoide(x - 0.86, y - 0.42, z + 2.25, 0.56, 0.50, 0.95), 0.30); // ombro
    for (let i = 0; i < 6; i++) { const zi = -2.6 + i * 0.52; d = une(d, capsula(x, y, z, [0.80 - i * 0.05, 0.35, zi], [0.74 - i * 0.07, -0.72, zi + 0.42], 0.17, 0.13), 0.16); } // costelas
    // pescoço em S, com tendões
    d = une(d, capsula(x, y, z, [0, 0.10, -3.2], [0, 0.72, -5.2], 0.74, 0.50), 0.50); d = une(d, capsula(x, y, z, [0, 0.72, -5.2], [0, 1.18, -7.0], 0.50, 0.39), 0.30); d = une(d, capsula(x, y, z, [0, 1.18, -7.0], [0, 1.20, -8.3], 0.39, 0.37), 0.25); d = une(d, capsula(x, y, z, [0.52, 0.25, -2.9], [0.20, 1.02, -7.0], 0.24, 0.17), 0.20);
    // coxa, joelho, canela, pé
    d = une(d, elipsoide(x - 0.62, y + 0.12, z - 2.3, 0.50, 0.66, 1.05), 0.38); d = une(d, capsula(x, y, z, [0.74, -0.35, 2.2], [1.02, -1.35, 3.1], 0.46, 0.27), 0.24); d = une(d, capsula(x, y, z, [1.02, -1.35, 3.1], [0.92, -1.72, 4.55], 0.25, 0.13), 0.10); d = une(d, capsula(x, y, z, [0.98, -1.30, 3.3], [0.93, -1.62, 4.3], 0.20, 0.09), 0.10); d = une(d, capsula(x, y, z, [0.92, -1.72, 4.55], [0.96, -2.02, 5.15], 0.13, 0.17), 0.08);
    for (const [a, b] of [[0.72, 5.75], [0.98, 5.92], [1.24, 5.75]]) { d = une(d, capsula(x, y, z, [0.96, -2.04, 5.12], [a, -2.16, b - 0.25], 0.11, 0.085), 0.06); d = une(d, capsula(x, y, z, [a, -2.16, b - 0.25], [a, -2.22, b], 0.095, 0.06), 0.03); }
  }
  if (z > -1) { const r = cauda(z), e = Math.max(0, 4.2 - z) * 0.34, q = Math.hypot(x * 1.0, y * 1.12) - r + e; d = z < 9 ? une(d, q, 0.5) : q; d = une(d, Math.hypot(x, y - r * 0.80) - r * 0.30 + e, r * 0.35); } // cauda com quilha
  if (z < -7) { // cabeça
    let c = elipsoide(x, y - 1.24, z + 8.75, 0.50, 0.43, 0.86); c = une(c, capsula(x, y, z, [0, 1.20, -9.1], [0, 1.03, -10.75], 0.35, 0.20, 1.2), 0.20); c = une(c, capsula(x, y, z, [0.34, 1.50, -8.35], [0.24, 1.33, -9.75], 0.13, 0.055), 0.07); c = une(c, capsula(x, y, z, [0.33, 1.02, -8.2], [0.24, 0.98, -9.4], 0.20, 0.10), 0.10); c = une(c, elipsoide(x - 0.13, y - 1.17, z + 10.66, 0.10, 0.085, 0.16), 0.05);
    c = tira(c, elipsoide(x - 0.44, y - 1.33, z + 9.12, 0.13, 0.085, 0.17), 0.04); c = tira(c, elipsoide(x - 0.17, y - 1.21, z + 10.83, 0.045, 0.04, 0.09), 0.02); c = une(c, capsula(x, y, z, [0, 1.38, -9.0], [0, 1.22, -10.5], 0.07, 0.04), 0.09);
    c = une(c, capsula(x, y, z, [0.17, 0.84, -8.4], [0.06, 0.62, -10.35], 0.17, 0.10), 0.05); d = une(d, c, 0.16);
  }
  return d;
}
/** Quanto o céu enxerga o ponto (0..1), lido do próprio campo. */
const oclusao = (p, n) => { let o = 0; for (const [h, k] of [[0.12, 0.5], [0.35, 0.32], [0.8, 0.2]]) o += k * Math.max(0, h - campo(Math.abs(p[0] + n[0] * h), p[1] + n[1] * h, p[2] + n[2] * h)) / h; return Math.max(0.12, 1 - o * 1.15); };

// tipo: 0 couro, 1 lâmina ou chifre, 2 garra, 3 olho, 4 dente
class Malha { constructor() { this.P = []; this.N = []; this.D = []; this.I = []; }
  por(g, dado) { const p = g.attributes.position, n = g.attributes.normal, b = this.P.length / 3; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], m = [n.getX(i), n.getY(i), n.getZ(i)]; this.P.push(...a); this.N.push(...m); this.D.push(...dado(a, m, i)); } const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.I.push(b + ix.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(b + i); return this; }
  fim() { const g = new T.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new T.Float32BufferAttribute(v, k)); a('position', this.P, 3); a('normal', this.N, 3); a('dado', this.D, 3); g.setIndex(this.I); return g; } }
/** Lâmina curva: base larga no couro, ponta para trás. fora = direção de saída; dado = [oclusão, tipo, altura 0..1]. */
function lamina(M, base, fora, alt, larg, esp, varre = 0.75, tipo = 1) {
  const N = 7, S = 8, P = [], I = [], F = new T.Vector3(...fora).normalize(), Z = new T.Vector3(0, 0, 1), L = new T.Vector3().crossVectors(F, Z).normalize(), a = new T.Vector3(), H = [];
  for (let i = 0; i <= N; i++) { const t = i / N, w = larg * 0.5 * (1 - t) ** 0.85 * (1 + 0.25 * (1 - t)), e = esp * (1 - t) ** 0.7 * 0.5; a.set(...base).addScaledVector(F, alt * (t - 0.10)).addScaledVector(Z, varre * alt * t ** 1.7); for (let j = 0; j < S; j++) { const b = j / S * Math.PI * 2, c = Math.cos(b), s = Math.sin(b); P.push(a.x + Z.x * c * w + L.x * s * e, a.y + L.y * s * e, a.z + c * w + L.z * s * e); H.push(t); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const p = i * S + j, q = i * S + (j + 1) % S; I.push(p, p + S, q, q, p + S, q + S); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); M.por(g, (p, n, i) => [0.35 + 0.65 * H[i], tipo, H[i]]);
}
/** Chifre de a até b, com barriga em dobra. */
function chifre(M, a, b, r, dobra = [0, 0, 0], tipo = 1, seg = 10) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), c = new T.QuadraticBezierCurve3(A, A.clone().lerp(B, 0.5).add(new T.Vector3(...dobra)), B), g = new T.TubeGeometry(c, 12, 1, seg), p = g.attributes.position, v = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i <= 12; i++) { c.getPointAt(i / 12, q); const k = r * (1 - (i / 12) ** 1.3 * 0.96) * (1 + 0.07 * Math.sin(i * 2.6)); for (let j = 0; j <= seg; j++) { const o = i * (seg + 1) + j; v.fromBufferAttribute(p, o).sub(q).multiplyScalar(k).add(q); p.setXYZ(o, v.x, v.y, v.z); } } g.computeVertexNormals(); M.por(g, (_, n, i) => { const t = Math.floor(i / (seg + 1)) / 12; return [0.5 + 0.5 * t, tipo, t]; });
}
export function geoCorpo() {
  const M = new Malha(), couro = (p, n) => [oclusao(p, n), 0, 0], pele = (min, max, cel) => M.por(malhar(campo, { min, max, cel }), couro);
  pele([0, 0.3, -11.2], [0.95, 1.95, -7.55], 0.042); pele([0, -2.5, -7.70], [1.7, 1.75, 6.05], 0.088); pele([0, -1.0, 5.85], [0.85, 1.05, 21.6], 0.085);
  // serrilha lateral: do pescoço à ponta da cauda
  const tam = (z) => (z < -3.2 ? 0.30 + (z + 7.6) * 0.030 : z < 2.6 ? 0.36 : z < 6 ? 0.36 + (z - 2.6) * 0.135 : 0.82 * (1 - (z - 6) / 15.5) ** 0.60 + 0.10);
  const lado = (z, a) => { const cx = z < -3.2 ? 0.10 + (-3.2 - z) * 0.27 : 0; let x = 0, y = cx; for (let i = 0; i < 40; i++) { const d = campo(x, y, z); if (d > -0.004) break; x += Math.cos(a) * Math.max(0.01, -d * 0.8); y += Math.sin(a) * Math.max(0.01, -d * 0.8); } return [x, y]; };
  for (let z = -7.5; z < 20.9;) { const k = tam(z), a = z < 2 ? 0.82 : z < 7 ? 0.82 - (z - 2) * 0.108 : 0.28, [x, y] = lado(z, a); for (const s of [-1, 1]) lamina(M, [s * x, y, z], [s * Math.cos(a), Math.sin(a), 0], k, k * 1.15, 0.09 + k * 0.10, 0.80); z += Math.max(0.22, k * (z > 3 ? 1.22 : 0.85)); }
  // placas baixas na quilha
  for (let z = -7.4; z < 20; z += z < 3 ? 0.34 : 0.42) { const y = pousar(campo, 0, z, 2.4, -1), k = z < 3 ? 0.17 : 0.17 * (1 - (z - 3) / 20); lamina(M, [0, y, z], [0, 1, 0], k, k * 2.6, k * 0.9, 1.1); }
  for (const s of [-1, 1]) {
    chifre(M, [s * 0.28, 1.52, -8.30], [s * 1.12, 1.92, -6.65], 0.155, [s * 0.10, 0.30, 0.10]); chifre(M, [s * 0.44, 1.34, -8.28], [s * 1.22, 1.32, -7.45], 0.11, [s * 0.12, 0.10, 0]); chifre(M, [s * 0.42, 1.08, -8.30], [s * 0.98, 0.82, -7.75], 0.085); chifre(M, [s * 0.12, 1.60, -8.35], [s * 0.34, 1.98, -7.40], 0.08, [0, 0.10, 0]); chifre(M, [s * 0.30, 0.86, -8.55], [s * 0.62, 0.52, -8.05], 0.06);
    for (let i = 0; i < 3; i++) chifre(M, [s * (0.36 - i * 0.03), 1.50 - i * 0.04, -8.75 - i * 0.30], [s * (0.50 - i * 0.05), 1.64 - i * 0.06, -8.45 - i * 0.30], 0.045);
    for (let i = 0; i < 11; i++) { const z = -10.72 + i * 0.165, x = 0.165 + i * 0.012, l = i === 1 || i === 4 ? 0.24 : 0.13; chifre(M, [s * x, 0.97 + i * 0.006, z], [s * x * 0.98, 0.97 - l, z + 0.03], 0.032, [0, 0, -0.01], 4, 6); if (i < 9) chifre(M, [s * (x - 0.05), 0.70 + i * 0.016, z + 0.32], [s * (x - 0.03), 0.70 + l * 0.8 + i * 0.016, z + 0.33], 0.028, [0, 0, 0], 4, 6); }
    for (const [a, b] of [[0.72, 5.75], [0.98, 5.92], [1.24, 5.75]]) chifre(M, [s * a, -2.20, b - 0.04], [s * a, -2.52, b + 0.36], 0.075, [0, 0.07, 0.10], 2, 8); chifre(M, [s * 0.95, -2.02, 4.75], [s * 0.93, -2.36, 4.45], 0.07, [0, 0, -0.05], 2, 8);
    M.por(new T.SphereGeometry(0.092, 14, 10).translate(s * 0.375, 1.335, -9.12), () => [1, 3, 0]);
  }
  return M.fim();
}

// articulações da asa direita aberta (y = 0.55 é o plano da asa)
export const OMBRO = [0.82, 0.55, -2.35], COTO = [4.5, 0.55, -1.25], PULSO = [9.2, 0.55, -3.55];
const DEDOS = [[10.6, 2.5], [9.0, 7.3], [5.4, 9.5], [0.9, 8.6]], PELE = 0.90; // pontas a partir do pulso (x, z); a pele acaba em 90% do dedo
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], ang = (x, z) => Math.atan2(z - PULSO[2], x - PULSO[0]);
/** Ponto do dedo i em t (0 pulso, 1 ponta da garra): arqueado para trás e caindo na ponta. */
const dedo = (i, t) => { const [x, z] = DEDOS[i], m = Math.hypot(x, z), c = [0.85, 0.30, -0.25, -0.60][i] * Math.sin(Math.PI * t); return [PULSO[0] + x * t + z / m * c, PULSO[1] - (1.5 - i * 0.22) * t * t, PULSO[2] + z * t - x / m * c]; };
const FIM = lerp3(COTO, OMBRO, 0.42);

/**
 * Asa direita. osso = (corpo, braço, antebraço, mão); dado = (ângulo do dedo, estufa, beira 0..1, tipo: 0 pele, 1 osso, 2 garra);
 * gr = inclinação da estufa; uv = (posição entre dedos, distância ao pulso).
 */
export function geoAsa() {
  const P = [], N = [], O = [], D = [], G = [], U = [], I = [];
  const painel = (nu, nv, em, abre = 1) => { const base = P.length / 3, est = [], W = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = em(i / nu, j / nv), k = abre * Math.sin(Math.PI * i / nu) * Math.sin(Math.PI * Math.min(1, 0.10 + j / nv * 0.76)); P.push(...q.p); O.push(...q.o); D.push(q.a, k, j / nv, 0); U.push(q.u, q.v); est.push(k); }
    const A = new T.Vector3(), B = new T.Vector3(), n = new T.Vector3(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const e = (a, b) => Math.max(0, Math.min(nu, a)) * W + Math.max(0, Math.min(nv, b)), a = e(i - 1, j), b = e(i + 1, j), c = e(i, j - 1), d = e(i, j + 1), at = (q, k) => P[(base + q) * 3 + k], ux = at(b, 0) - at(a, 0), uz = at(b, 2) - at(a, 2), vx = at(d, 0) - at(c, 0), vz = at(d, 2) - at(c, 2), du = est[b] - est[a], dv = est[d] - est[c], det = ux * vz - uz * vx; if (Math.abs(det) < 1e-4) G.push(0, 0); else G.push(Math.max(-0.8, Math.min(0.8, (du * vz - dv * uz) / det)), Math.max(-0.8, Math.min(0.8, (dv * ux - du * vx) / det))); A.set(ux, at(b, 1) - at(a, 1), uz); B.set(vx, at(d, 1) - at(c, 1), vz); n.crossVectors(B, A); if (n.lengthSq() < 1e-8) n.set(0, 1, 0); n.normalize(); if (n.y < 0) n.negate(); N.push(n.x, n.y, n.z); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * W + j; I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } };
  const corte = (s) => Math.sin(Math.PI * s) ** 0.75;
  for (let i = 0; i < 3; i++) painel(22, 26, (s, r) => { const t = r * (PELE - 0.29 * corte(s)), p = lerp3(dedo(i, t), dedo(i + 1, t), s); return { p, o: [0, 0, 0, 1], a: ang(p[0], p[2] + 1e-6), u: i + s, v: r }; });
  // do último dedo ao braço, com a beira em arco fundo: entre a asa e o corpo fica um vão
  const arm = (s) => (s < 0.62 ? lerp3(PULSO, COTO, s / 0.62) : lerp3(COTO, FIM, (s - 0.62) / 0.38)), F4 = dedo(3, PELE), a4 = ang(dedo(3, 1)[0], dedo(3, 1)[2]), meioC = [COTO[0] + 1.9, COTO[1] - 0.15, COTO[2] + 1.7], bz = (s) => lerp3(lerp3(F4, meioC, s), lerp3(meioC, FIM, s), s);
  painel(30, 22, (s, r) => { const p = s < 0.02 ? dedo(3, r * PELE) : lerp3(arm(s), bz(s), r), w = Math.min(1, Math.max(0, (0.70 - s) / 0.16)), m = r * (1 - s) ** 1.6; return { p, o: [0, (1 - m) * (1 - w), (1 - m) * w, m], a: a4, u: 3 + s * 1.5, v: r }; });
  // pele curta na frente do braço (do ombro ao pulso)
  painel(14, 4, (s, r) => { const a = s < 0.44 ? lerp3(OMBRO, COTO, s / 0.44) : lerp3(COTO, PULSO, (s - 0.44) / 0.56), b = lerp3(OMBRO, PULSO, s), p = lerp3(a, [b[0], b[1], b[2] + 0.18 * Math.sin(Math.PI * s)], r * 0.92), w = Math.min(1, Math.max(0, (s - 0.36) / 0.16)); return { p, o: [0, 1 - w, w, 0], a: 0, u: 5 + s, v: r * 0.5 }; }, 0.3);
  // ossos: raio com músculo, achatados
  const tubo = (n, em, raio, os, a, tipo) => { const S = 10, base = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, p = em(t), q = em(Math.min(1, t + 0.01)), o = em(Math.max(0, t - 0.01)), tx = q[0] - o[0], tz = q[2] - o[2], m = Math.hypot(tx, tz) || 1, r = raio(t), l = os(t); for (let j = 0; j <= S; j++) { const b = j / S * Math.PI * 2, c = Math.cos(b), y = Math.sin(b); P.push(p[0] - tz / m * c * r, p[1] + y * r * 0.88, p[2] + tx / m * c * r); N.push(-tz / m * c, y, tx / m * c); O.push(...l); D.push(a, 0, t, typeof tipo === 'function' ? tipo(t) : tipo); G.push(0, 0); U.push(b, t * 10); } } for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) { const x = base + i * (S + 1) + j; I.push(x, x + 1, x + S + 1, x + 1, x + S + 2, x + S + 1); } };
  const osso = (k) => () => [0, 0, 0, 0].map((_, i) => (i === k ? 1 : 0)), junta = (a, b) => (t) => { const v = [0, 0, 0, 0], f = Math.min(1, 0.5 + (1 - t) * 4); v[a] = f; v[b] = 1 - f; return v; }, bojo = (t, c, l) => Math.exp(-(((t - c) / l) ** 2));
  tubo(22, (t) => lerp3([OMBRO[0] - 0.35, OMBRO[1] - 0.05, OMBRO[2]], COTO, t), (t) => 0.25 + 0.27 * bojo(t, 0.16, 0.30) + 0.07 * bojo(t, 1, 0.09), junta(1, 2), 0, 1); tubo(22, (t) => lerp3(COTO, PULSO, t), (t) => 0.155 + 0.17 * bojo(t, 0.17, 0.22) + 0.09 * bojo(t, 1, 0.06), junta(2, 3), 0, 1);
  tubo(10, (t) => [COTO[0] - 0.62 + 1.24 * t, COTO[1], COTO[2] + 0.10 - 0.16 * t], (t) => 0.02 + 0.34 * Math.sin(Math.PI * t) ** 0.55, () => [0, 0.5, 0.5, 0], 0, 1); // cotovelo
  for (let i = 0; i < 4; i++) tubo(34, (t) => dedo(i, t), (t) => (t > PELE ? 0.085 * (1 - (t - PELE) / (1 - PELE)) ** 0.8 + 0.004 : (0.175 - i * 0.014) * (1 - t * 0.60) + 0.045 * (bojo(t, 0.36, 0.03) + bojo(t, 0.66, 0.025))), osso(3), ang(PULSO[0] + DEDOS[i][0], PULSO[2] + DEDOS[i][1]), (t) => (t > PELE - 0.005 ? 2 : 1));
  tubo(8, (t) => [PULSO[0] + 0.30 * t, PULSO[1] + 0.35 * t, PULSO[2] - 1.35 * t], (t) => 0.17 * (1 - t) ** 0.8 + 0.004, osso(3), 0, (t) => (t > 0.25 ? 2 : 1));
  for (let i = 0; i < 5; i++) { const t0 = 0.28 + i * 0.15, b = lerp3(COTO, PULSO, t0); tubo(5, (t) => [b[0] - 0.10 * t, b[1] + 0.10 + 0.10 * t, b[2] - 0.10 - 0.42 * t], (t) => 0.085 * (1 - t) + 0.004, osso(2), 0, 2); }
  const g = new T.BufferGeometry(), b = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); b('position', P, 3); b('normal', N, 3); b('osso', O, 4); b('dado', D, 4); b('gr', G, 2); b('uv', U, 2); g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(9, 0, 2), 20); return g;
}

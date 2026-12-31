// Carrocerias paramétricas: todas usam a mesma grade (t = da frente para trás, v = da soleira ao teto), então uma vira a outra ponto a ponto.
import * as T from 'three';
import { curva } from '../../nucleo/esculpir.js';

// linhas: [t, z, meia largura, soleira, ombro, largura no ombro, topo, largura do teto]
// t fixo por função: .07 fim do para-choque, .18 eixo, .34 pé do para-brisa, .46 e .62 teto, .80 fim do vidro, .93 traseira
export const CORPOS = {
  turbo: { roda: 0.345, eixos: [-1.27, 1.20], bitola: 0.80, arco: 0.395, lanterna: [0.735, 0.026, 0.80], farol: [0.60, 0.085, 0.62], asa: [0.905, 1.98, 1.30, 0.27, 0.35], escape: [0.30, 0.50], retro: [0.90, 0.95, -0.30],
    l: [[0, -2.24, 0.82, 0.15, 0.58, 0.66, 0.62, 0.45], [0.07, -1.98, 0.88, 0.13, 0.70, 0.76, 0.70, 0.48], [0.18, -1.27, 0.93, 0.15, 0.83, 0.79, 0.80, 0.50], [0.34, -0.62, 0.895, 0.17, 0.85, 0.76, 0.90, 0.56], [0.46, 0.06, 0.90, 0.17, 0.88, 0.74, 1.27, 0.52], [0.62, 0.72, 0.935, 0.17, 0.91, 0.76, 1.275, 0.50], [0.80, 1.66, 0.965, 0.18, 0.93, 0.82, 1.00, 0.50], [0.93, 2.12, 0.93, 0.22, 0.84, 0.80, 0.87, 0.50], [1, 2.30, 0.86, 0.25, 0.74, 0.72, 0.78, 0.45]] },
  lamina: { roda: 0.35, eixos: [-1.38, 1.27], bitola: 0.86, arco: 0.395, lanterna: [0.76, 0.014, 0.92], farol: [0.52, 0.030, 0.70], asa: [1.07, 2.05, 1.62, 0.34, 1.3], escape: [0.27, 0.30], retro: [0.96, 0.86, -0.50],
    l: [[0, -2.36, 0.86, 0.09, 0.36, 0.72, 0.40, 0.4], [0.07, -2.05, 0.95, 0.08, 0.53, 0.82, 0.50, 0.4], [0.18, -1.38, 1.00, 0.09, 0.77, 0.85, 0.63, 0.42], [0.34, -0.92, 0.95, 0.10, 0.73, 0.76, 0.74, 0.50], [0.46, -0.10, 0.94, 0.10, 0.80, 0.70, 1.115, 0.44], [0.62, 0.42, 0.985, 0.11, 0.87, 0.74, 1.11, 0.42], [0.80, 1.55, 1.03, 0.14, 0.90, 0.86, 0.90, 0.36], [0.93, 2.10, 1.00, 0.19, 0.83, 0.88, 0.84, 0.5], [1, 2.30, 0.95, 0.26, 0.76, 0.82, 0.78, 0.5]] },
  bruta: { roda: 0.43, eixos: [-1.42, 1.45], bitola: 0.82, arco: 0.50, lanterna: [1.00, 0.075, 0.84], farol: [0.93, 0.085, 0.74], asa: [1.765, 2.03, 1.22, 0.22, 0.05], escape: [0.50, 0.60], retro: [1.02, 1.27, -0.50],
    l: [[0, -2.36, 0.90, 0.36, 1.00, 0.80, 1.04, 0.6], [0.07, -2.14, 0.97, 0.34, 1.08, 0.86, 1.10, 0.62], [0.18, -1.42, 1.00, 0.36, 1.13, 0.88, 1.17, 0.64], [0.34, -0.78, 0.98, 0.36, 1.15, 0.87, 1.21, 0.66], [0.46, -0.16, 0.98, 0.36, 1.17, 0.86, 1.80, 0.64], [0.62, 0.80, 0.98, 0.36, 1.18, 0.86, 1.84, 0.64], [0.80, 1.95, 1.00, 0.36, 1.18, 0.87, 1.76, 0.62], [0.93, 2.22, 0.98, 0.38, 1.16, 0.87, 1.44, 0.64], [1, 2.38, 0.93, 0.42, 1.08, 0.84, 1.20, 0.62]] },
  classico: { roda: 0.335, eixos: [-1.22, 1.24], bitola: 0.73, arco: 0.375, lanterna: [0.66, 0.050, 0.62], farol: [0.64, 0.085, 0.60], asa: [0.835, 2.04, 1.06, 0.12, 0.05], escape: [0.29, 0.44], retro: [0.80, 0.93, 0.06],
    l: [[0, -2.34, 0.66, 0.24, 0.56, 0.50, 0.62, 0.36], [0.07, -2.02, 0.77, 0.19, 0.70, 0.62, 0.72, 0.38], [0.18, -1.22, 0.85, 0.18, 0.84, 0.72, 0.85, 0.40], [0.34, -0.14, 0.82, 0.19, 0.83, 0.70, 0.91, 0.48], [0.46, 0.36, 0.83, 0.19, 0.84, 0.68, 1.20, 0.44], [0.62, 0.86, 0.86, 0.19, 0.87, 0.70, 1.185, 0.42], [0.80, 1.72, 0.86, 0.21, 0.88, 0.72, 0.93, 0.36], [0.93, 2.06, 0.80, 0.25, 0.80, 0.68, 0.83, 0.36], [1, 2.20, 0.72, 0.30, 0.70, 0.60, 0.74, 0.34]] },
  // trânsito
  seda: { roda: 0.33, eixos: [-1.42, 1.38], bitola: 0.77, arco: 0.375, lanterna: [0.80, 0.075, 0.74], farol: [0.66, 0.07, 0.68],
    l: [[0, -2.40, 0.80, 0.20, 0.64, 0.66, 0.68, 0.5], [0.07, -2.16, 0.87, 0.18, 0.78, 0.74, 0.80, 0.52], [0.18, -1.42, 0.90, 0.19, 0.88, 0.78, 0.92, 0.56], [0.34, -0.80, 0.90, 0.20, 0.92, 0.79, 0.98, 0.60], [0.46, -0.10, 0.90, 0.20, 0.94, 0.78, 1.42, 0.58], [0.62, 0.70, 0.90, 0.20, 0.95, 0.78, 1.42, 0.57], [0.80, 1.55, 0.90, 0.21, 0.96, 0.79, 1.06, 0.58], [0.93, 2.22, 0.88, 0.24, 0.94, 0.78, 1.02, 0.58], [1, 2.40, 0.82, 0.28, 0.84, 0.72, 0.92, 0.55]] },
  furgao: { roda: 0.36, eixos: [-1.65, 1.60], bitola: 0.82, arco: 0.41, lanterna: [1.05, 0.22, 0.90], farol: [0.84, 0.10, 0.76],
    l: [[0, -2.62, 0.88, 0.26, 0.92, 0.80, 0.98, 0.66], [0.07, -2.44, 0.96, 0.25, 1.06, 0.88, 1.10, 0.70], [0.18, -1.90, 0.98, 0.25, 1.14, 0.90, 1.24, 0.74], [0.34, -1.52, 0.98, 0.25, 1.18, 0.90, 1.36, 0.78], [0.46, -0.80, 0.98, 0.25, 1.20, 0.92, 2.16, 0.80], [0.62, 0.60, 0.98, 0.25, 1.20, 0.92, 2.24, 0.80], [0.80, 2.05, 0.98, 0.26, 1.20, 0.92, 2.24, 0.80], [0.93, 2.46, 0.97, 0.28, 1.20, 0.92, 2.20, 0.80], [1, 2.58, 0.94, 0.32, 1.16, 0.90, 2.10, 0.78]] },
};

const NC = 9, P = Array.from({ length: NC }, () => [0, 0]);
/** Ponto da casca: [x, y, z] do lado direito (x >= 0). */
function ponto(c, t, v) {
  const z0 = c(0, 0), zF = c(0.07, 0), zT = c(0.93, 0), z1 = c(1, 0), n = 2 / 2.7; let z = c(t, 0), e = 1;
  if (t < 0.07) { const f = t / 0.07 * Math.PI / 2; z = zF - (zF - z0) * Math.max(0, Math.cos(f)) ** n; e = Math.sin(f) ** n; } else if (t > 0.93) { const f = (1 - t) / 0.07 * Math.PI / 2; z = zT + (z1 - zT) * Math.max(0, Math.cos(f)) ** n; e = Math.max(0, Math.sin(f)) ** n; }
  const wm = c(t, 1), yb = c(t, 2), ys = c(t, 3), ws = c(t, 4), yt = Math.max(c(t, 5), ys - 0.03), wt = c(t, 6), H = ys - yb, alto = yt - ys;
  const q = [[0, yb], [wm - 0.05, yb + 0.05 * H], [wm, yb + 0.52 * H], [ws + (wm - ws) * 0.62, ys - 0.10 * H], [ws, ys], [ws + (wt - ws) * 0.52 + 0.022, ys + alto * 0.52], [wt + 0.02, yt - 0.055 - alto * 0.02], [wt * 0.66, yt - 0.012], [0, yt]];
  for (let i = 0; i < NC; i++) { P[i][0] = q[i][0]; P[i][1] = q[i][1]; }
  const u = Math.min(v, 0.99999) * (NC - 1), i = Math.floor(u), f = u - i, a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], g = i + 2 < NC ? P[i + 2] : [-P[NC - 2][0], P[NC - 2][1]];
  const cr = (k) => { const m1 = (d[k] - a[k]) * 0.5, m2 = (g[k] - b[k]) * 0.5, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * b[k] + (f3 - 2 * f2 + f) * m1 + (3 * f2 - 2 * f3) * d[k] + (f3 - f2) * m2; };
  const x = v >= 1 ? 0 : cr(0), y = cr(1), yc = yb + H * 0.52;
  return [Math.max(0, x) * (0.80 + 0.20 * e), yc + (y - yc) * e, z];
}
/** Fatias: mais juntas nas pontas, onde a curva é forte. */
const fatia = (k) => (k < 0.16 ? k / 0.16 * 0.07 : k > 0.84 ? 1 - (1 - k) / 0.16 * 0.07 : 0.07 + (k - 0.16) / 0.68 * 0.86);

/** Posições e normais de uma carroceria na grade comum (lado direito e espelho). */
export function malhaCorpo(nome, nt = 132, nv = 44) {
  const c = curva(CORPOS[nome].l, 300), W = nv + 1, n = (nt + 1) * W, p = new Float32Array(n * 6), nor = new Float32Array(n * 6);
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= nv; j++) {
    const t = fatia(i / nt), v = j / nv, o = (i * W + j) * 3; p.set(ponto(c, t, v), o);
    const A = ponto(c, Math.max(0.0004, t - 0.004), v), B = ponto(c, Math.min(0.9996, t + 0.004), v), C = ponto(c, t, Math.max(0, v - 0.012)), D = ponto(c, t, Math.min(1, v + 0.012));
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = D[0] - C[0], wy = D[1] - C[1], wz = D[2] - C[2]; let nx = wy * uz - wz * uy, ny = wz * ux - wx * uz, nz = wx * uy - wy * ux; if (j === nv) nx = 0;
    let m = Math.hypot(nx, ny, nz); if (m < 1e-7) { nx = 0; ny = 0; nz = i < nt / 2 ? -1 : 1; m = 1; } nor[o] = nx / m; nor[o + 1] = ny / m; nor[o + 2] = nz / m;
  }
  for (let k = 0; k < n * 3; k += 3) { p[n * 3 + k] = -p[k]; p[n * 3 + k + 1] = p[k + 1]; p[n * 3 + k + 2] = p[k + 2]; nor[n * 3 + k] = -nor[k]; nor[n * 3 + k + 1] = nor[k + 1]; nor[n * 3 + k + 2] = nor[k + 2]; }
  return { p, n: nor };
}
/** Índices e coordenadas (t, v) da grade comum. */
export function grade(nt = 132, nv = 44) {
  const W = nv + 1, n = (nt + 1) * W, uv = new Float32Array(n * 4), idx = [];
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= nv; j++) { const o = (i * W + j) * 2; uv[o] = uv[n * 2 + o] = fatia(i / nt); uv[o + 1] = uv[n * 2 + o + 1] = j / nv; }
  for (let i = 0; i < nt; i++) for (let j = 0; j < nv; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c, n + a, n + c, n + b, n + b, n + c, n + d); }
  return { uv, idx };
}
/** Geometria pronta de uma carroceria só (trânsito). */
export function geoCorpo(nome, nt = 54, nv = 20) {
  const m = malhaCorpo(nome, nt, nv), g0 = grade(nt, nv), g = new T.BufferGeometry(), a = (d, k) => new T.BufferAttribute(d, k);
  g.setAttribute('position', a(m.p, 3)); g.setAttribute('normal', a(m.n, 3)); g.setAttribute('tv', a(g0.uv, 2)); g.setIndex(g0.idx); return g;
}

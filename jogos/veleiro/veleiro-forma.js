// Casco do veleiro por trilhos: t = 0 na proa, 1 na popa. Tudo em metros, proa em -Z.
import * as T from 'three';
import { curva } from '../../nucleo/esculpir.js';

export const COMP = 13.2, PROA = -6.7;
// meia-boca na borda, altura da borda, quilha, forma do costado (p) e do fundo (q)
const F = curva([[0, 0.035, 1.50, 0.34, 1.0, 0.95], [0.04, 0.33, 1.475, 0.02, 1.05, 0.90], [0.12, 0.88, 1.42, -0.27, 1.25, 0.80], [0.24, 1.44, 1.34, -0.46, 1.65, 0.70], [0.38, 1.83, 1.27, -0.56, 2.1, 0.62], [0.54, 2.02, 1.22, -0.57, 2.4, 0.58], [0.70, 1.99, 1.20, -0.46, 2.5, 0.56], [0.86, 1.83, 1.21, -0.24, 2.5, 0.56], [1, 1.62, 1.23, -0.02, 2.4, 0.58]]);
export const borda = (t) => F(t, 1), boca = (t) => F(t, 0);
/** Lançamento da proa e popa inclinada: o fundo recua em cada ponta. */
const zDe = (t, y) => PROA + COMP * t + (F(t, 1) - y) * (0.62 * Math.exp(-t * 9) + 0.42 * Math.max(0, (t - 0.82) / 0.18) ** 2);
export const tDeZ = (z) => Math.min(1, Math.max(0, (z - PROA) / COMP));
/** Ponto do costado: v = 0 na borda, 1 na quilha. */
export function costado(t, v) { const ys = F(t, 1), yk = F(t, 2), y = ys + (yk - ys) * v; return [F(t) * Math.max(0, 1 - v ** F(t, 3)) ** F(t, 4), y, zDe(t, y)]; }

/** Pele do casco com uv = (metros abaixo da borda, lado). */
export function pele() {
  const P = [], U = [], I = [], N = 72, M = 26; for (const s of [1, -1]) { const b = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const t = i / N, v = (j / M) ** 1.15, [x, y, z] = costado(t, v); P.push(x * s, y, z); U.push(borda(t) - y, s); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = b + i * (M + 1) + j, c = a + M + 1; if (s > 0) I.push(a, c, a + 1, a + 1, c, c + 1); else I.push(a, a + 1, c, a + 1, c + 1, c); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Espelho de popa: fecha a última seção, com a escada de banho recortada no meio. */
export function espelhoPopa() {
  const P = [], I = [], M = 18, K = 10; for (let j = 0; j <= M; j++) { const v = (j / M) ** 1.1, [x, y, z] = costado(1, v); for (let k = -K; k <= K; k++) P.push(x * k / K, y, z); }
  const W = 2 * K + 1; for (let j = 0; j < M; j++) for (let k = 0; k < W - 1; k++) { const a = j * W + k; const xm = (P[a * 3] + P[(a + 1) * 3]) / 2, ym = P[a * 3 + 1]; if (Math.abs(xm) < 0.62 && ym > 0.52) continue; I.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Convés com caimento leve; o poço do leme fica aberto. */
export const POCO = { z0: 2.05, z1: 6.55, l: 1.02 };
export function conves() {
  const P = [], I = [], zs = []; for (let i = 0; i <= 60; i++) zs.push(PROA + 0.06 + (COMP - 0.10) * i / 60); zs.push(POCO.z0); zs.sort((a, b) => a - b); const X = [-1, -0.8, -0.6, 0, 0.6, 0.8, 1];
  zs.forEach((z) => { const t = tDeZ(z), b = Math.max(0.02, boca(t) - 0.05), l = Math.min(POCO.l, b * 0.7); const xs = [-b, -(b + l) / 2, -l, 0, l, (b + l) / 2, b]; xs.forEach((x) => P.push(x, borda(t) - 0.03 + 0.055 * (1 - (x / b) ** 2), z)); });
  for (let i = 0; i < zs.length - 1; i++) for (let k = 0; k < X.length - 1; k++) { if ((k === 2 || k === 3) && zs[i] >= POCO.z0 - 1e-4) continue; const a = i * 7 + k, b = a + 7; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

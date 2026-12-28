// Linhas do iate: cada trilho dá o ponto do casco na fração t do comprimento (0 = bico da proa, 1 = popa). Linha d'água em y = 0.
import * as T from 'three';
import { pintar } from '../../nucleo/geo.js';
import { curva } from '../../nucleo/esculpir.js';

export const Z0 = -8.4, L = 16.0, zt = (t) => Z0 + L * t, tz = (z) => (z - Z0) / L;
// t: meia-boca, altura
const BORDA = curva([[0, 0.12, 1.74], [0.02, 0.50, 1.78], [0.05, 0.84, 1.82], [0.1, 1.18, 1.88], [0.2, 1.62, 1.98], [0.35, 1.96, 2.05], [0.5, 2.15, 2.07], [0.65, 2.24, 2.00], [0.8, 2.24, 1.76], [0.92, 2.18, 1.49], [1, 2.12, 1.39]]);
const CINTA = curva([[0, 0.03, 1.62], [0.03, 0.17, 1.50], [0.06, 0.33, 1.42], [0.1, 0.60, 1.24], [0.15, 0.93, 0.86], [0.2, 1.20, 0.58], [0.28, 1.52, 0.38], [0.36, 1.74, 0.33], [0.5, 1.95, 0.32], [0.7, 2.08, 0.33], [1, 2.02, 0.38]]);
const QUINA = curva([[0, 0.02, 1.56], [0.03, 0.06, 1.36], [0.06, 0.12, 1.08], [0.1, 0.24, 0.78], [0.15, 0.45, 0.46], [0.2, 0.70, 0.24], [0.28, 1.08, 0.06], [0.36, 1.38, -0.03], [0.5, 1.68, -0.08], [0.7, 1.82, -0.10], [1, 1.80, -0.10]]);
const QUILHA = curva([[0, 1.50], [0.03, 1.24], [0.06, 0.80], [0.1, 0.22], [0.15, -0.20], [0.2, -0.42], [0.3, -0.56], [0.5, -0.62], [1, -0.50]]);
export const BARRIGA = 0.055;
export const boca = (t) => BORDA(t), alto = (t) => BORDA(t, 1);
export const borda = (t) => [BORDA(t), BORDA(t, 1), zt(t)], cinta = (t) => [CINTA(t), CINTA(t, 1), zt(t)], quina = (t) => [QUINA(t), QUINA(t, 1), zt(t)], quilha = (t) => [0, QUILHA(t), zt(t)];
/** Ponto do costado na altura y, afastado "fora" para o lado. */
export function costado(t, y, fora = 0) { const a = borda(t), b = cinta(t), f = Math.min(1, Math.max(0, (a[1] - y) / (a[1] - b[1]))); return [a[0] + (b[0] - a[0]) * f + 4 * f * (1 - f) * BARRIGA + fora, y, a[2]]; }
/** Convés de proa: abaulado, sobe para o centro. */
export const conves = (x, z) => { const t = tz(z), b = boca(t); return alto(t) + 0.05 + 0.17 * Math.max(0, 1 - (x / b) ** 2) * Math.min(1, t * 9); };

const reta = (l) => (t, c = 0) => { let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; const a = l[i], b = l[i + 1], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return a[c + 1] + (b[c + 1] - a[c + 1]) * f; };
// janela facetada do costado: aresta no meio salta para fora
const JAN = reta([[0.335, 0.92, 0.92, 0.92], [0.375, 1.20, 0.97, 0.47], [0.43, 1.55, 1.02, 0.455], [0.50, 1.62, 1.04, 0.45], [0.58, 1.63, 1.05, 0.45], [0.66, 1.575, 1.03, 0.455], [0.74, 1.46, 0.99, 0.46], [0.82, 1.28, 0.91, 0.48], [0.90, 1.03, 0.79, 0.51], [0.965, 0.63, 0.60, 0.57]]);
export const JANELA = { de: 0.335, ate: 0.965, topo: (t) => costado(t, JAN(t, 0), 0.018), meio: (t) => costado(t, JAN(t, 1), 0.018 + 0.085 * Math.min(1, (t - 0.335) * 11, (0.965 - t) * 9)), base: (t) => costado(t, JAN(t, 2), 0.018) };

/** Superfície entre dois trilhos, com barriga opcional; espelhada nos dois bordos. */
export function faixa(A, B, cor, { n = 72, m = 4, de = 0, ate = 1, barriga = 0, lados = [1, -1] } = {}) {
  return lados.map((s) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const t = de + (ate - de) * i / n, a = A(t), b = B(t); for (let j = 0; j <= m; j++) { const f = j / m, g = 4 * f * (1 - f) * barriga; pos.push(s * (a[0] + (b[0] - a[0]) * f + g), a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); uv.push(i / n, f); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1; if (s > 0) idx.push(a, c, b, b, c, c + 1); else idx.push(a, b, c, b, c + 1, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return pintar(g, cor);
  });
}
/** Superfície livre p(u, v) com u, v de 0 a 1. */
export function manto(p, cor, n = 24, m = 12) {
  const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { pos.push(...p(i / n, j / m)); uv.push(i / n, j / m); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1; idx.push(a, c, b, b, c, c + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return pintar(g, cor);
}
export const cano = (pts, r = 0.02, seg = 80, fechado = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), fechado, 'centripetal'), seg, r, 6, fechado);
export const aoLongo = (f, de, ate, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(de + (ate - de) * i / n));

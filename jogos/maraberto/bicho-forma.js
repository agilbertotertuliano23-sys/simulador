// Baleia-jubarte (9 m, focinho em -Z) por campo de distância, peixe e tentáculo.
import * as T from 'three';
import { capsula, curva, elipsoide, malhar, tira, une } from '../../nucleo/esculpir.js';

const R = curva([[-4.6, 0.10, 0.08, 0.02], [-4.2, 0.40, 0.27, 0.06], [-3.3, 0.72, 0.52, 0.10], [-2.4, 0.93, 0.86, 0.02], [-1.2, 1.08, 1.12, -0.06], [0.2, 1.00, 1.03, 0.0], [1.6, 0.68, 0.76, 0.10], [2.8, 0.34, 0.47, 0.17], [3.7, 0.17, 0.29, 0.19], [4.3, 0.09, 0.13, 0.19]]);
/** Nódulos do focinho e do queixo: [x, y, z, raio]. */
const NOS = [[0.02, 0.30, -4.15], [0.05, 0.42, -3.72], [0.0, 0.55, -3.25], [0.03, 0.66, -2.8], [0.26, 0.29, -4.0], [0.40, 0.34, -3.6], [0.50, 0.40, -3.15], [0.56, 0.47, -2.7], [0.72, -0.20, -4.05], [0.86, -0.22, -3.65], [0.95, -0.24, -3.2], [0.98, -0.25, -2.75], [0.52, -0.30, -4.38], [0.25, -0.38, -4.60]].map((n, i) => [...n, 0.058 + 0.018 * Math.sin(i * 2.7)]);
export function campoBaleia(x, y, z) {
  const k = Math.min(4.3, Math.max(-4.6, z)), rx = R(k, 0), ry = R(k, 1), cy = R(k, 2); let d = (Math.hypot(x / rx, (y - cy) / ry) - 1) * Math.min(rx, ry) * 0.9; if (z < -4.6 || z > 4.3) d = Math.hypot(Math.max(d, 0), Math.abs(z - k)); d = une(d, elipsoide(x, y - 0.55, z + 0.1, 0.42, 0.62, 2.1), 0.4);
  // mandíbula larga e papo cheio, com a linha da boca marcada
  d = une(d, elipsoide(x, y + 0.42, z + 3.05, 0.98, 0.52, 1.72), 0.10); d = une(d, elipsoide(x, y + 0.52, z + 1.2, 0.98, 0.80, 2.3), 0.35); if (z < -1.9) { const by = -0.04 + 0.13 * Math.sin((z + 4.7) * 1.15) - 0.34 * Math.max(0, z + 2.75) ** 1.4; d = tira(d, Math.max(Math.abs(y - by) - 0.014, 0.25 - x, z + 2.15), 0.05); }
  if (z < -2.4) for (const [a, b, c, r] of NOS) d = une(d, Math.hypot(x - a, y - b, z - c) - r, 0.05);
  // nadadeiras de um terço do corpo, com a borda da frente nodosa
  if (x > 0.4 && z > -2.6 && z < 1.6) { d = une(d, capsula(x, y, z, [0.70, -0.52, -1.75], [1.95, -0.98, -0.85], 0.40, 0.33, 3.6), 0.16); d = une(d, capsula(x, y, z, [1.95, -0.98, -0.85], [3.05, -1.18, 0.55], 0.33, 0.12, 3.6), 0.10); for (let i = 0; i < 8; i++) { const t = i / 7, a = 1.05 + t * 2.0, c = t < 0.45 ? -1.86 + t * 2.0 : -0.96 + (t - 0.45) * 2.5; d = une(d, Math.hypot(x - a, (y + 0.66 + t * 0.52) * 1.5, z - c + 0.02) - 0.085, 0.07); } }
  // cauda larga com entalhe e ponta virada
  if (z > 2.9) { d = une(d, capsula(x, y, z, [0.03, 0.20, 3.95], [1.15, 0.20, 4.35], 0.34, 0.42, 5.2), 0.12); d = une(d, capsula(x, y, z, [1.15, 0.20, 4.35], [2.05, 0.27, 4.98], 0.40, 0.06, 5.2), 0.10); d = tira(d, Math.hypot(x, z - 4.86) - 0.20 + Math.abs(y - 0.2) * 0.2, 0.08); }
  d = une(d, capsula(x, y, z, [0, 1.02, 0.75], [0, 1.20, 1.45], 0.24, 0.05, 1), 0.28); for (let i = 0; i < 5; i++) d = une(d, Math.hypot(x, y - 0.93 + i * 0.105, z - 1.95 - i * 0.36) - 0.10, 0.14);
  return une(d, elipsoide(x - 0.90, y + 0.02, z + 2.35, 0.09, 0.085, 0.12), 0.06);
}
export const geoBaleia = () => malhar(campoBaleia, { min: [0, -1.7, -4.95], max: [3.3, 1.5, 5.4], cel: 0.064 });

export function geoPeixe() { // contorno lateral girado e achatado, com cauda e nadadeiras
  const P = [], I = [], U = [], n = 12, m = 8, h = (t) => 0.23 * Math.sin(Math.min(1, t * 1.12 + 0.03) * Math.PI) ** 0.8 * (1 - t * 0.45) + 0.012; for (let i = 0; i <= n; i++) { const t = i / n; for (let j = 0; j < m; j++) { const a = j / m * Math.PI * 2; P.push(Math.cos(a) * h(t) * 0.42, Math.sin(a) * h(t), -0.5 + t * 0.86); U.push(t, Math.sin(a) * 0.5 + 0.5); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
  const tri = (...v) => { for (const [x, y, z] of v) { I.push(P.length / 3); P.push(x, y, z); U.push(0.96, 0.5); } }; tri([0, 0.02, 0.34], [0, 0.24, 0.62], [0, 0, 0.47]); tri([0, -0.02, 0.34], [0, 0, 0.47], [0, -0.24, 0.62]); tri([0, 0.17, -0.18], [0, 0.31, 0.10], [0, 0.10, 0.20]); tri([0, -0.15, 0.02], [0, -0.26, 0.18], [0, -0.08, 0.22]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function geoTentaculo(seg = 110, lados = 26) { const P = [], I = []; for (let i = 0; i <= seg; i++) for (let j = 0; j <= lados; j++) P.push(i / seg, j / lados, 0); for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + 1, c = a + lados + 1; I.push(a, c, b, b, c, c + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; }

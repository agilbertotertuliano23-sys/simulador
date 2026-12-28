// Contorno da enseada: ilhas desenhadas por pontos [x, z, altura da falésia, praia 0..1] e tudo o que se mede a partir delas.
import * as T from 'three';
import { fbm, cristas } from '../../nucleo/ruido.js';
import { suave } from '../../nucleo/util.js';

export const LADO = 1400, MEIO = { x: 40, z: -40 }, RAIO = 470, D = 560;
const DC = LADO / D, X0 = MEIO.x - LADO / 2, Z0 = MEIO.z - LADO / 2;
const ILHAS = [
  [[-640, -40, 46, 0], [-520, -20, 50, 0], [-420, 10, 44, 0], [-330, -10, 52, 0], [-275, -80, 48, 0], [-262, -160, 30, 0.6], [-225, -215, 18, 1], [-170, -232, 20, 1], [-128, -200, 40, 0.1], [-98, -140, 58, 0], [-62, -112, 62, 0], [-22, -122, 60, 0], [4, -165, 44, 0], [30, -215, 24, 0.9], [78, -236, 20, 1], [128, -214, 30, 0.8], [158, -160, 54, 0], [196, -116, 66, 0], [250, -96, 60, 0], [306, -122, 48, 0], [345, -182, 24, 0.9], [398, -200, 22, 1], [444, -150, 44, 0], [520, -92, 54, 0], [650, -60, 50, 0], [720, -640, 60, 0], [-660, -640, 60, 0]],
  [[-196, 42, 25, 0], [-176, 24, 29, 0], [-158, 34, 27, 0], [-156, 56, 22, 0], [-174, 68, 20, 0]],
  [[-143, 74, 13, 0], [-131, 70, 16, 0], [-128, 83, 14, 0], [-139, 88, 12, 0]],
  [[178, 40, 34, 0], [214, 12, 42, 0], [262, 18, 40, 0], [292, 52, 30, 0.1], [284, 98, 16, 1], [240, 112, 16, 1], [200, 92, 30, 0.2]],
  [[-330, 210, 34, 0], [-282, 176, 44, 0], [-230, 190, 38, 0], [-214, 236, 18, 0.9], [-250, 276, 20, 0.9], [-312, 262, 36, 0]],
  [[88, 222, 15, 0], [106, 210, 19, 0], [122, 224, 16, 0], [108, 240, 13, 0]],
  [[372, 214, 40, 0], [424, 190, 46, 0], [462, 236, 38, 0], [430, 290, 34, 0], [380, 272, 30, 0]],
];
/** Arco de pedra entre a falésia e a agulha: dá para passar por baixo. */
export const ARCO = { x: -112, z: -20, vao: 24, alt: 33, raio: 7.5, prof: 1.15, base: -7, semente: 4 };

function contorno(pts, semente) {
  const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal'), n = pts.length, bruto = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 80; j++) { const f = j / 80, p = c.getPoint((i + f) / n), a = pts[i], b = pts[(i + 1) % n], k = suave(0, 1, f); bruto.push([p.x, p.z, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]); }
  // passo constante e reentrâncias irregulares
  const l = [bruto[0]]; let falta = 2.1; for (let i = 1; i < bruto.length; i++) { const a = l[l.length - 1], b = bruto[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= falta) l.push(b); }
  const m = l.length, nor = (i, q) => { const a = l[(i - q + m) % m], b = l[(i + q) % m], dx = b[0] - a[0], dz = b[1] - a[1], h = Math.hypot(dx, dz) || 1; return [dz / h, -dx / h]; };
  let area = 0; for (let i = 0; i < m; i++) { const a = l[i], b = l[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; } const s = area > 0 ? 1 : -1, porte = Math.min(1, Math.sqrt(Math.abs(area) / 2) / 90);
  const p = l.map(([x, z, h, b], i) => { const [nx, nz] = nor(i, 3), r = (fbm(x * 0.035 + semente, 0, z * 0.035, 4) * 9 + fbm(x * 0.14, 4, z * 0.14, 2) * 2.4) * (1 - b * 0.75) * (0.35 + 0.65 * porte); return { x: x + nx * s * r, z: z + nz * s * r, h: h * (0.92 + fbm(x * 0.03, 9, z * 0.03, 3) * 0.55), b, nx: 0, nz: 0 }; });
  for (let i = 0; i < m; i++) { const q = porte < 0.4 ? 2 : 4, a = p[(i - q + m) % m], b = p[(i + q) % m], dx = b.x - a.x, dz = b.z - a.z, h = Math.hypot(dx, dz) || 1; p[i].nx = dz / h * s; p[i].nz = -dx / h * s; }
  return { p, porte, cx: p.reduce((a, q) => a + q.x, 0) / m, cz: p.reduce((a, q) => a + q.z, 0) / m };
}
export const COSTAS = ILHAS.map((l, i) => contorno(l, i * 7.3));

// grade: dentro/fora, distância com sinal e dados da margem mais próxima
const terra = new Uint8Array(D * D), dist = new Float32Array(D * D), perto = new Int32Array(D * D).fill(-1), TODOS = COSTAS.flatMap((c) => c.p);
for (const { p } of COSTAS) for (let j = 0; j < D; j++) { const z = Z0 + (j + 0.5) * DC, xs = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a.z > z) !== (b.z > z)) xs.push(a.x + (z - a.z) / (b.z - a.z) * (b.x - a.x)); } xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - X0) / DC - 0.5)); i < D && X0 + (i + 0.5) * DC < xs[q + 1]; i++) terra[j * D + i] = 1; }
dist.fill(1e6); TODOS.forEach((q, n) => { const i = Math.floor((q.x - X0) / DC), j = Math.floor((q.z - Z0) / DC); if (i < 0 || j < 0 || i >= D || j >= D) return; const k = j * D + i, d = Math.hypot(X0 + (i + 0.5) * DC - q.x, Z0 + (j + 0.5) * DC - q.z); if (d < dist[k]) { dist[k] = d; perto[k] = n; } });
const olha = (k, i, j, v) => { const n = perto[v]; if (n < 0) return; const q = TODOS[n], d = Math.hypot(X0 + (i + 0.5) * DC - q.x, Z0 + (j + 0.5) * DC - q.z); if (d < dist[k]) { dist[k] = d; perto[k] = n; } };
for (let volta = 0; volta < 2; volta++) { for (let j = 1; j < D - 1; j++) for (let i = 1; i < D - 1; i++) { const k = j * D + i; olha(k, i, j, k - 1); olha(k, i, j, k - D); olha(k, i, j, k - D - 1); olha(k, i, j, k - D + 1); } for (let j = D - 2; j > 0; j--) for (let i = D - 2; i > 0; i--) { const k = j * D + i; olha(k, i, j, k + 1); olha(k, i, j, k + D); olha(k, i, j, k + D + 1); olha(k, i, j, k + D - 1); } }

// altura: fundo de areia raso na enseada, fundo largo lá fora, platô em terra
const A = new Float32Array(D * D);
for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
  const k = j * D + i, x = X0 + (i + 0.5) * DC, z = Z0 + (j + 0.5) * DC, q = TODOS[Math.max(0, perto[k])], d = dist[k] > 1e5 ? 300 : dist[k], b = q.b, h = q.h;
  if (terra[k]) { const praia = Math.min(3.4, 0.25 + d * 0.11), base = 26 * b; A[k] = d < base ? praia : praia * b + (h * (1 - b * 0.15)) * suave(base, base + 7, d) + Math.min(26, d * 0.16) * (0.55 + cristas(x * 0.012, 0, z * 0.012, 4) * 0.8); }
  else { const banco = fbm(x * 0.013, 0, z * 0.013, 3), falesia = 2.4 + 3.6 * (1 - Math.exp(-d / 11)), praia = 0.15 + d * 0.072, raso = Math.min(5.6 + banco * 2.2, falesia + (praia - falesia) * b); A[k] = -Math.max(0.12, raso + 30 * suave(75, 330, d + banco * 40) + 14 * suave(120, 420, z)); }
}
{ const B = new Float32Array(A); for (let v = 0; v < 3; v++) { for (let j = 1; j < D - 1; j++) for (let i = 1; i < D - 1; i++) { const k = j * D + i; if (terra[k]) continue; let s = 0, n = 0; for (const o of [0, -1, 1, -D, D, -D - 1, -D + 1, D - 1, D + 1]) if (!terra[k + o]) { s += A[k + o]; n++; } B[k] = s / n; } A.set(B); } }

const amostra = (V, x, z) => { const u = Math.min(D - 1.001, Math.max(0, (x - X0) / DC - 0.5)), v = Math.min(D - 1.001, Math.max(0, (z - Z0) / DC - 0.5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * D + i; return (V[k] * (1 - f) + V[k + 1] * f) * (1 - g) + (V[k + D] * (1 - f) + V[k + D + 1] * f) * g; };
/** Altura do terreno: negativa dentro da água. */
export const altura = (x, z) => amostra(A, x, z);
const sinal = new Float32Array(D * D); for (let k = 0; k < D * D; k++) sinal[k] = (terra[k] ? -1 : 1) * Math.min(dist[k], 400);
/** Metros de água livre até a margem; negativo em terra. */
export const margem = (x, z) => amostra(sinal, x, z);
/** Sol na posição: 0 = na sombra das falésias, 1 = pleno. */
export function sol(x, y, z, d) { let l = 1; for (let t = 5; t < 260; t *= 1.28) { const h = altura(x + d.x * t, z + d.z * t); l = Math.min(l, (y + d.y * t - h) / (t * 0.10) + 0.5); if (l <= 0) return 0; } return Math.min(1, l); }

/** Mapa para a água: profundidade, distância da margem, sol e praia. */
export function mapaFundo(solDir) {
  const h = T.DataUtils.toHalfFloat, t = new Uint16Array(D * D * 4);
  for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const k = j * D + i, x = X0 + (i + 0.5) * DC, z = Z0 + (j + 0.5) * DC; t[k * 4] = h(Math.max(-60, A[k])); t[k * 4 + 1] = h(sinal[k]); t[k * 4 + 2] = h(terra[k] ? 1 : sol(x, 0.5, z, solDir)); t[k * 4 + 3] = h(TODOS[Math.max(0, perto[k])].b); }
  const m = new T.DataTexture(t, D, D, T.RGBAFormat, T.HalfFloatType); m.minFilter = m.magFilter = T.LinearFilter; m.needsUpdate = true; return m;
}
export const ORIGEM = new T.Vector3(X0, Z0, LADO);

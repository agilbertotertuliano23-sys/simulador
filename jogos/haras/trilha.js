// O circuito: curva fechada que sai da pista de vaquejada, entra na mata, contorna o haras e volta pela arquibancada.
import * as T from 'three';
import { limitar } from '../../nucleo/util.js';

const { floor, hypot, atan2, sin, cos, round } = Math;
const PONTOS = [[56, 12], [56, -28], [56.5, -66], [61, -98], [44, -134], [4, -150], [-40, -140], [-70, -108], [-104, -84], [-116, -42], [-95, -6], [-103, 34], [-88, 68], [-56, 85], [-28, 80], [0, 73], [23, 82], [43, 91], [60, 89], [68, 76], [63.5, 60], [57, 42]];
/** Meia largura útil: larga na pista de areia, estreita na mata. */
const LARGO = [[0, 7.5], [70, 6.4], [98, 5.4], [185, 4.8], [330, 5.2], [480, 5.0], [600, 5.4], [645, 6.2], [2000, 7.0]];

const curva = new T.CatmullRomCurve3(PONTOS.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal'); curva.arcLengthDivisions = 1200;
export const VOLTA = curva.getLength(), N = round(VOLTA / 1.5), PASSO = VOLTA / N;
export const px = new Float32Array(N), pz = new Float32Array(N), tx = new Float32Array(N), tz = new Float32Array(N), curvatura = new Float32Array(N), meia = new Float32Array(N);
{ const p = curva.getSpacedPoints(N); for (let i = 0; i < N; i++) { px[i] = p[i].x; pz[i] = p[i].z; }
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, l = hypot(px[b] - px[a], pz[b] - pz[a]); tx[i] = (px[b] - px[a]) / l; tz[i] = (pz[b] - pz[a]) / l; const s = i * PASSO; let k = 0; while (k < LARGO.length - 2 && s > LARGO[k + 1][0]) k++; const [s0, m0] = LARGO[k], [s1, m1] = k >= LARGO.length - 2 ? [VOLTA, 7.5] : LARGO[k + 1]; meia[i] = m0 + (m1 - m0) * limitar((s - s0) / (s1 - s0), 0, 1); }
  const c = new Float32Array(N); for (let i = 0; i < N; i++) { const a = (i + N - 3) % N, b = (i + 3) % N; c[i] = Math.asin(limitar(tx[a] * tz[b] - tz[a] * tx[b], -1, 1)) / (6 * PASSO); } for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += c[(i + k + N) % N]; curvatura[i] = s / 9; } }

// índice do ponto mais próximo, guardado em malha grossa para achar rápido em qualquer lugar do mapa
const CEL = 6, X0 = -270, Z0 = -290, NX = 90, NZ = 90, perto0 = new Int16Array(NX * NZ);
const bruto = (x, z) => { let m = 0, q = 1e12; for (let i = 0; i < N; i += 2) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < q) { q = d; m = i; } } return m; };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) perto0[j * NX + i] = bruto(X0 + (i + 0.5) * CEL, Z0 + (j + 0.5) * CEL);

const saida = { i: 0, s: 0, d: 0, dist: 0, tx: 0, tz: 0, meia: 5, k: 0 };
/** Onde (x, z) cai na trilha. d > 0 = à direita de quem corre. dica: índice anterior, para não pular de trecho. */
export function perto(x, z, dica = -1, o = saida) {
  let m = dica, q = 1e12; if (m < 0) { const i = floor((x - X0) / CEL), j = floor((z - Z0) / CEL); m = i >= 0 && j >= 0 && i < NX && j < NZ ? perto0[j * NX + i] : bruto(x, z); }
  const c = m, R = dica < 0 ? 5 : 12; for (let k = -R; k <= R; k++) { const i = (c + k + N) % N, d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < q) { q = d; m = i; } }
  const f = limitar(((x - px[m]) * tx[m] + (z - pz[m]) * tz[m]) / PASSO, -0.5, 0.5), n = (m + (f < 0 ? N - 1 : 1)) % N, g = Math.abs(f), cx = px[m] + (px[n] - px[m]) * g, cz = pz[m] + (pz[n] - pz[m]) * g; let a = tx[m] + (tx[n] - tx[m]) * g, b = tz[m] + (tz[n] - tz[m]) * g; const l = hypot(a, b); a /= l; b /= l;
  o.i = m; o.s = ((m + f) * PASSO + VOLTA) % VOLTA; o.d = (x - cx) * -b + (z - cz) * a; o.dist = hypot(x - cx, z - cz); o.tx = a; o.tz = b; o.meia = meia[m]; o.k = curvatura[m]; return o;
}
/** Ponto da trilha em s metros, deslocado d para a direita. */
export function em(s, d = 0, o = {}) { const f = ((s % VOLTA + VOLTA) % VOLTA) / PASSO, i = floor(f) % N, n = (i + 1) % N, g = f - floor(f), a = tx[i] + (tx[n] - tx[i]) * g, b = tz[i] + (tz[n] - tz[i]) * g; o.x = px[i] + (px[n] - px[i]) * g - b * d; o.z = pz[i] + (pz[n] - pz[i]) * g + a * d; o.rumo = atan2(a, -b); o.meia = meia[i]; o.k = curvatura[i]; o.i = i; return o; }
export const rumoDe = (x, z) => atan2(x, -z), frente = (r) => [sin(r), -cos(r)];

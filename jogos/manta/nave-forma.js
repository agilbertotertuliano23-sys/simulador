// A forma da nave-arraia: fuselagem cheia com bico longo, asas que viram chifres, dois motores fundidos no corpo e entradas de ar escavadas.
import { une, tira, elipsoide, curva, malhar } from '../../nucleo/esculpir.js';

export const MOTOR = { x: 1.08, y: 0.13, z: 2.95, rx: 0.66, ry: 0.41 };
// z: meia-largura, altura acima do eixo, abaixo do eixo, eixo
const FUS = curva([[-4.75, 0.03, 0.03, 0.03, -0.04], [-4.3, 0.17, 0.13, 0.11, -0.01], [-3.6, 0.42, 0.34, 0.21, 0.04], [-2.8, 0.74, 0.62, 0.30, 0.08], [-2.0, 0.98, 0.88, 0.38, 0.10], [-1.0, 1.14, 1.05, 0.46, 0.12], [0, 1.22, 1.13, 0.52, 0.12], [1.0, 1.18, 1.03, 0.52, 0.12], [2.0, 1.0, 0.74, 0.46, 0.12], [2.7, 0.70, 0.42, 0.34, 0.12]]);
const MOT = curva([[-1.0, 0.10, 0.08], [0, 0.56, 0.42], [1, 0.78, 0.56], [2, 0.85, 0.60], [3, 0.79, 0.53]]);
// envergadura: x, altura, bordo de ataque, bordo de fuga, meia-espessura
const ASA = [[0, 0.10, -3.0, 2.50, 0.36], [1.2, 0.08, -2.30, 2.50, 0.33], [2.2, 0.11, -1.15, 2.40, 0.27], [3.1, 0.24, -0.10, 2.12, 0.185], [3.9, 0.58, 0.72, 1.95, 0.125], [4.6, 1.15, 1.36, 1.98, 0.082], [5.0, 1.78, 1.80, 2.16, 0.052], [5.2, 2.55, 2.26, 2.36, 0.036]];
const VAO = (() => { const c = curva(ASA.map((l, i) => [i, ...l])), n = 44; return Array.from({ length: n + 1 }, (_, i) => { const k = i / n * (ASA.length - 1); return [0, 1, 2, 3, 4].map((q) => c(k, q)); }); })();

let ux = NaN, uy = NaN; const perto = { d: 0, zl: 0, zt: 0, th: 0, s: 0 };
/** Ponto da envergadura mais próximo de (x, y): a asa é medida ao longo da curva, por isso o chifre sobe sem afinar. */
function vao(x, y) {
  if (x === ux && y === uy) return perto; ux = x; uy = y; let m = 1e9;
  for (let i = 0; i < VAO.length - 1; i++) { const a = VAO[i], b = VAO[i + 1], bx = b[0] - a[0], by = b[1] - a[1], h = Math.min(1, Math.max(0, ((x - a[0]) * bx + (y - a[1]) * by) / (bx * bx + by * by))), d = Math.hypot(x - a[0] - bx * h, y - a[1] - by * h); if (d < m) { m = d; perto.d = d; perto.s = (i + h) / (VAO.length - 1); perto.zl = a[2] + (b[2] - a[2]) * h; perto.zt = a[3] + (b[3] - a[3]) * h; perto.th = a[4] + (b[4] - a[4]) * h; } }
  return perto;
}
function asa(x, y, z) { const p = vao(x, y), v = (z - p.zl) / (p.zt - p.zl), dz = v < 0 ? p.zl - z : v > 1 ? z - p.zt : 0, q = Math.min(1, Math.max(0, v)), e = Math.max(0.060 - 0.022 * p.s, p.th * Math.min(1, 2.75 * Math.sqrt(q) * (1 - q) ** 0.9)); return Math.hypot(p.d, dz) - e; }
function fuselagem(x, y, z) { const rx = FUS(z), cy = FUS(z, 3), d = y - cy, r = d > 0 ? FUS(z, 1) : FUS(z, 2), n = d > 0 ? 1.72 : 2.2, k = ((x / rx) ** n + (Math.abs(d) / r) ** n) ** (1 / n); return Math.max((k - 1) * Math.min(rx, r), -4.75 - z, z - 2.62); }
export const cabine = (x, y, z) => elipsoide(x, y - 0.46, z + 1.62, 0.70, 0.86, 1.95);
/** Entrada de ar: gota deitada ao longo do flanco, larga atrás e fina na frente. */
export function entrada(x, y, z) { const a = (x - 0.92) * 0.287 + (z + 2.26) * 0.958, b = (x - 0.92) * 0.958 - (z + 2.26) * 0.287, f = Math.min(1, Math.max(0, 0.5 - a)), ry = 0.34 * (1 - 0.46 * f); return (Math.hypot(a / (a < 0 ? 1.10 : 0.70), (y - 0.33 + 0.17 * f) / ry, b / 0.55) - 1) * 0.34; }

export function campo(x, y, z) {
  let d = une(fuselagem(x, y, z), asa(x, y, z), 0.62);
  const rx = MOT(z), ry = MOT(z, 1), m = Math.max((Math.hypot((x - MOTOR.x) / rx, (y - MOTOR.y) / ry) - 1) * Math.min(rx, ry), -1.0 - z, z - MOTOR.z);
  d = une(d, m, 0.38); d = une(d, cabine(x, y, z), 0.10);
  const boca = Math.max((Math.hypot((x - MOTOR.x) / MOTOR.rx, (y - MOTOR.y) / MOTOR.ry) - 1) * MOTOR.ry, 2.05 - z);
  return tira(tira(d, boca, 0.05), entrada(x, y, z), 0.08);
}
export const forma = () => malhar(campo, { min: [0, -0.75, -4.95], max: [5.4, 2.65, 3.15], cel: 0.062, uv: (x, y, z) => { const p = vao(x, y); return [p.s, (z - p.zl) / (p.zt - p.zl)]; } });

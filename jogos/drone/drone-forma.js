// Forma do microdrone: carcaça branca aberta em V que termina em dois chifres, chassi preto e braços fundidos nos dutos. Proa em -Z, 1 = 1 cm.
import { une, tira, elipsoide, capsula, curva, malhar } from '../../nucleo/esculpir.js';

export const DUTO = { x: 1.08, zf: -0.93, zt: 0.98, r: 0.845, dentro: 0.69 };
// z: meia-largura, altura acima e abaixo do eixo, eixo
const CASCA = curva([[-1.84, 0.03, 0.03, 0.03, 0.03], [-1.74, 0.17, 0.11, 0.06, 0.06], [-1.35, 0.33, 0.19, 0.09, 0.09], [-0.9, 0.43, 0.225, 0.11, 0.12], [-0.4, 0.475, 0.235, 0.12, 0.13], [0.1, 0.46, 0.22, 0.12, 0.13], [0.42, 0.40, 0.18, 0.10, 0.12]]);
const FENDA = curva([[-1.84, -0.20], [-1.2, -0.05], [-0.95, 0.05], [-0.5, 0.16], [0, 0.215], [0.6, 0.24]]);
const CHASSI = curva([[-1.93, 0.155, 0.150], [-1.80, 0.195, 0.175], [-1.45, 0.245, 0.175], [-0.8, 0.29, 0.17], [0.3, 0.30, 0.17], [0.85, 0.235, 0.15], [1.12, 0.13, 0.10]]);
const tubo = (T, x, y, z, cy, n = 2.3) => { const rx = T(z), d = y - cy, ry = d > 0 || T === CHASSI ? T(z, 1) : T(z, 2); return (((x / rx) ** n + (Math.abs(d) / ry) ** n) ** (1 / n) - 1) * Math.min(rx, ry); };
const CHIFRE = [[0.34, 0.17, 0.22, 0.105], [0.39, 0.27, 0.60, 0.090], [0.42, 0.47, 0.93, 0.066], [0.42, 0.74, 1.20, 0.038], [0.39, 1.04, 1.40, 0.010]];

export function branco(x, y, z) {
  let d = Math.max(tubo(CASCA, x, y, z, CASCA(z, 3)), -1.84 - z, z - 0.44);
  d = tira(d, x - FENDA(z), 0.035);
  for (let i = 0; i < CHIFRE.length - 1; i++) { const a = CHIFRE[i], b = CHIFRE[i + 1]; d = une(d, capsula(x, y, z, a, b, a[3], b[3]), i ? 0.02 : 0.10); }
  d = une(d, capsula(x, y, z, [0.37, 0.14, -0.10], [0.67, 0.10, 0.30], 0.062, 0.045, 1.3), 0.06); // escora: fecha o triângulo com o chifre
  d = une(d, capsula(x, y, z, [0.67, 0.10, 0.30], [0.40, 0.25, 0.60], 0.045, 0.045, 1.2), 0.05);
  return une(d, capsula(x, y, z, [0.24, 0.05, -1.32], [0.47, 0.02, -1.45], 0.055, 0.035, 1.2), 0.05);
}
const anel = (x, y, z, zc) => Math.max(Math.hypot(x - DUTO.x, z - zc) - DUTO.r + 0.02, Math.abs(y) - 0.12);
export function preto(x, y, z) {
  let d = Math.max(tubo(CHASSI, x, y, z, -0.02, 2.6), -1.93 - z, z - 1.12);
  d = une(d, elipsoide(x, y - 0.235, z - 0.14, 0.205, 0.215, 1.16), 0.04); // cápsula da bateria
  d = une(d, capsula(x, y, z, [0.15, -0.02, -0.82], [0.46, -0.01, -0.86], 0.13, 0.10, 1.3), 0.10); d = une(d, capsula(x, y, z, [0.15, -0.02, 0.86], [0.46, -0.01, 0.92], 0.13, 0.10, 1.3), 0.10);
  d = une(d, capsula(x, y, z, [0.62, 0.02, 0.025], [1.42, 0.0, 0.025], 0.10, 0.10, 1.1), 0.05);
  const a = anel(x, y, z, DUTO.zf), b = anel(x, y, z, DUTO.zt); d = une(d, Math.min(a, b), 0.17); // filetes entre braço e duto
  return tira(tira(d, Math.hypot(x - DUTO.x, z - DUTO.zf) - DUTO.r + 0.07, 0.01), Math.hypot(x - DUTO.x, z - DUTO.zt) - DUTO.r + 0.07, 0.01);
}
export const formaBranca = () => malhar(branco, { min: [0, -0.25, -1.95], max: [0.85, 1.12, 1.50], cel: 0.027 });
export const formaPreta = () => malhar(preto, { min: [0, -0.30, -2.02], max: [2.0, 0.52, 1.95], cel: 0.036 });

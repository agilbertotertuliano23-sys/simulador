// Forma do submarino de exploração: berço para a esfera de acrílico, dois flutuadores com propulsores e casco de pressão atrás.
import { une, tira, capsula, caixaR, curva, malhar } from '../../nucleo/esculpir.js';

export const BOLHA = { y: 0.30, z: -1.75, r: 1.36 }, FLUT = { x: 1.78, y: -0.52 }, MOTOR = { x: 1.78, y: -0.46, z: 3.42, r: 0.50 };
const FL = curva([[-2.95, 0.05, 0.05], [-2.75, 0.27, 0.26], [-2.2, 0.47, 0.46], [-1.2, 0.60, 0.60], [0.6, 0.64, 0.64], [2.0, 0.55, 0.55], [2.9, 0.36, 0.36], [3.35, 0.20, 0.20]]);
const CASCO = curva([[-1.9, 1.10, 1.02], [-0.8, 1.22, 1.12], [0.6, 1.16, 1.10], [1.9, 0.92, 0.90], [2.9, 0.55, 0.56], [3.7, 0.22, 0.24]]);
export function campo(x, y, z) {
  const rf = FL(z), f = Math.max(Math.hypot(x - FLUT.x, (y - FLUT.y) * 0.94) - rf, -2.95 - z, z - 3.35), rc = CASCO(z), c = Math.max((Math.hypot(x / rc, (y - 0.18) / CASCO(z, 1)) - 1) * rc, -1.9 - z, z - 3.7);
  let d = une(c, caixaR(x, y - 1.10, z - 0.55, 0.62, 0.34, 1.75, 0.26), 0.30); // convés com a escotilha
  d = une(d, caixaR(x - 0.9, y + 0.42, z - 0.45, 1.0, 0.17, 1.35, 0.14), 0.34); d = une(d, f, 0.22); // braços que seguram os flutuadores
  d = une(d, caixaR(x, y - 1.02, z - 2.9, 0.07, 0.72, 0.62, 0.06), 0.22); // deriva
  d = une(d, capsula(x, y, z, [1.0, 0.95, 0.9], [1.42, 1.02, 0.9], 0.13, 0.11), 0.12);
  d = tira(d, Math.hypot(x, y - BOLHA.y, z - BOLHA.z) - BOLHA.r - 0.05, 0.05); // berço da esfera
  d = tira(d, Math.max(Math.hypot(x, z - 0.35) - 0.40, 1.36 - y), 0.03); // poço da escotilha
  d = tira(d, caixaR(x - FLUT.x, y - 0.16, z - 0.35, 0.16, 0.10, 0.85, 0.06), 0.05); // grade do flutuador
  return d;
}
export const forma = () => malhar(campo, { min: [0, -1.35, -3.15], max: [2.6, 1.95, 3.95], cel: 0.056 });

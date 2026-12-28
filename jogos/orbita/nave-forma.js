// Forma da nave: fuselagem de nariz longo, cabine em bolha, duas naceles com boca e bocal escavados, asas para baixo e lemes inclinados.
import { asa, juntar, mover } from '../../nucleo/geo.js';
import { une, tira, elipsoide, capsula, caixaR, curva, malhar } from '../../nucleo/esculpir.js';

export const MOTOR = { x: 1.95, y: 0.10, z0: -0.95, z1: 4.35, r: 0.60 }, PONTA = { x: 4.72, y: -0.62, z: 1.7 }, MEIO = { y: 0.16, z: 4.55, r: 0.36 };
// z: meia-largura, acima, abaixo, eixo
const FUS = curva([[-6.4, 0.05, 0.05, 0.05, -0.10], [-6.0, 0.20, 0.14, 0.13, -0.09], [-5.0, 0.42, 0.29, 0.24, -0.05], [-3.8, 0.66, 0.46, 0.34, 0.00], [-2.4, 0.88, 0.62, 0.45, 0.05], [-0.8, 1.02, 0.74, 0.54, 0.08], [1.0, 1.02, 0.76, 0.56, 0.10], [2.8, 0.88, 0.66, 0.50, 0.12], [4.0, 0.62, 0.50, 0.40, 0.14], [4.6, 0.46, 0.42, 0.36, 0.16]]);
const NAC = curva([[-0.98, 0.56], [-0.80, 0.66], [-0.2, 0.755], [1.2, 0.79], [2.8, 0.76], [3.7, 0.68], [4.36, 0.60]]);
export const cabine = (x, y, z) => elipsoide(x, y - 0.42, z + 2.55, 0.50, 0.62, 1.72);
const fus = (x, y, z) => { const rx = FUS(z), d = y - FUS(z, 3), r = d > 0 ? FUS(z, 1) : FUS(z, 2), n = d > 0 ? 2.0 : 2.7, k = ((x / rx) ** n + (Math.abs(d) / r) ** n) ** (1 / n); return Math.max((k - 1) * Math.min(rx, r), -6.4 - z, z - 4.55); };
const RAIZ = [[0, 1.9], [0.12, 1.42], [0.30, 1.12], [0.55, 1]], raiz = (d) => { for (let i = 1; i < RAIZ.length; i++) if (d < RAIZ[i][0]) { const [a, b] = RAIZ[i - 1], [c, e] = RAIZ[i]; return b + (e - b) * (d - a) / (c - a); } return 1; };
/** Asas, lemes e aletas: perfis lisos, com a raiz engrossada encostando no casco. */
export function superficies() {
  const fatia = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), l = [];
  const ponta = (v) => Math.sqrt(Math.max(0.10, 1 - Math.max(0, (v - 0.94) / 0.06) ** 2)); // arredonda o fim
  for (const s of [-1, 1]) {
    const ordem = (e) => (s > 0 ? e : e.reverse());
    l.push(asa(ordem(fatia(2.45, 4.72, 26).map((x) => { const v = (x - 1.2) / 3.5, za = -0.10 + 1.55 * v, c = 3.55 - 2.10 * v; return { x: s * x, z: za, corda: c, esp: (0.115 - 0.03 * v) * raiz(x - 2.72), y: -0.02 - (x - 1.2) * 0.172 }; })), { pontos: 36 }));
    const k = 0.384, lm = asa(fatia(-0.10, 1.66, 24).map((h) => { const v = h / 1.66, c = (2.45 - 1.0 * v) * ponta(v); return { x: h, z: 1.75 + 1.75 * v + (1 - ponta(v)) * 0.5, corda: c, esp: (0.085 - 0.02 * v) * raiz(h - 0.10) }; }), { eixo: 'y', pontos: 32 }); l.push(mover(lm, [s * 2.12, 0.62, 0], [0, 0, -s * k]));
    l.push(asa(ordem(fatia(0.35, 1.68, 18).map((x) => { const v = Math.max(0, (x - 0.5) / 1.18), c = (1.15 - 0.55 * v) * ponta(v); return { x: s * x, z: -4.20 + 0.75 * v + (1 - ponta(v)) * 0.25, corda: c, esp: 0.10 * raiz(x - 0.52), y: -0.06 + (x - 0.5) * 0.06 }; })), { pontos: 28 }));
  }
  return juntar(l);
}

export function campo(x, y, z) {
  let d = une(fus(x, y, z), cabine(x, y, z), 0.16); const m = MOTOR, rn = NAC(z), nx = x - m.x, ny = y - m.y;
  const nac = Math.max((Math.hypot(nx, ny * 1.02) - rn), m.z0 - z, z - m.z1); d = une(d, nac, 0.30);
  d = une(d, capsula(x, y, z, [PONTA.x, PONTA.y, 0.2], [PONTA.x, PONTA.y, 2.9], 0.15, 0.13), 0.10); // casulo do canhão
  d = une(d, caixaR(x, y - 0.72, z - 1.7, 0.30, 0.16, 1.9, 0.12), 0.18); // dorso com os tanques
  d = tira(d, Math.max(Math.hypot(nx, ny) - 0.50 + (z + 0.98) * 0.10, z - 0.75), 0.05); d = tira(d, Math.max(Math.hypot(nx, ny) - 0.52, 3.55 - z), 0.03); // boca e bocal
  d = tira(d, Math.max(Math.hypot(x, y - MEIO.y) - 0.33, 3.95 - z), 0.03); // motor central
  d = tira(d, caixaR(x - 1.02, y - 0.28, z + 1.55, 0.13, 0.17, 0.62, 0.06), 0.05); // respiro atrás da cabine
  return d;
}
export const forma = () => malhar(campo, { min: [0, -1.15, -6.55], max: [5.05, 1.35, 4.70], cel: 0.058 });

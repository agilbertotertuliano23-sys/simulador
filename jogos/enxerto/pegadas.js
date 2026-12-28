// Onde cada mão segura o rifle e a ampola. Calculado uma vez: os dedos fecham sozinhos sobre a forma.
import { capsula, caixaR, une } from '../../nucleo/esculpir.js';
import { apoio, POSES } from './luvas.js';
import { raioAmpola } from './rifle.js';

const punho = (x, y, z) => une(capsula(x * 1.12, y, z, [0, -0.055, -0.082], [0, -0.146, -0.030], 0.0165, 0.0165), caixaR(x, y + 0.056, z + 0.184, 0.0128, 0.0220, 0.106, 0.004), 0.004);
const corpo = (x, y, z) => { const r = Math.hypot(x, y) - 0.0375, d = Math.max(r, Math.abs(z + 0.215) - 0.075); return Math.min(d, caixaR(x, y + 0.056, z + 0.184, 0.0128, 0.0220, 0.106, 0.004)); };
const ampola = (x, y, z) => { const r = Math.hypot(x, y), v = r - raioAmpola(Math.min(0.069, Math.max(-0.0999, z))), c = Math.max(r - 0.0550, Math.abs(z - 0.082) - 0.024), t = Math.max(r - 0.0445, Math.abs(z + 0.107) - 0.018); return Math.min(Math.max(v, Math.abs(z + 0.015) - 0.085), c, t); };
const semente = (x, y, z) => Math.hypot(x, y, z) - 0.0066;

/** Devolve as pegadas: { p, q, dedos } no espaço do rifle (ou da ampola). */
export function criarPegadas({ dir, esq }) {
  const pegar = (m, ap, sdf, op) => { m.obj.position.copy(ap.p); m.obj.quaternion.copy(ap.q); m.obj.updateMatrixWorld(true); return { ...ap, dedos: m.fechar(sdf, op) }; };
  const g = [0, -0.868, 0.496], b = [0, 0.496, 0.868], mix = (k) => [Math.sqrt(1 - k * k), b[1] * k, b[2] * k], volta = (k) => { const c = Math.sqrt(1 - k * k); return [-k, b[1] * c, b[2] * c]; };
  const P = {};
  P.punho = pegar(dir, apoio([0.0170, -0.0960, -0.0600], mix(0.30), volta(0.30), { longe: 0.058, fundo: 0.0215, ao: -0.004 }), punho); P.punho.dedos.set([0.28, 0.62, 0.42, 0.10], 4); // indicador no gatilho
  P.gatilho = Float32Array.from(P.punho.dedos); P.gatilho.set([0.34, 0.86, 0.60, 0.10], 4);
  P.apoio = pegar(esq, apoio([0, -0.0835, -0.222], [0.02, -0.30, -1], [0.20, -0.90, 0.30], { longe: 0.060, fundo: 0.004, ao: -0.031 }), corpo, { abre: [-0.10, -0.06, -0.02, 0.02, 0.05], max: [0.24, 0.34, 0.24] }); // em V: polegar de um lado, dedos do outro
  P.lado = pegar(dir, apoio([0.0170, -0.1000, -0.0560], [0.86, -0.42, 0.10], [0.05, -0.80, 0.55], { longe: 0.046, fundo: 0.0205 }), punho, { max: [1.25, 1.55, 1.0] }); P.lado.dedos.set([0.10, 0.22, 0.16, 0.06], 4); // segura o punho de lado, indicador esticado
  P.ampola = pegar(esq, apoio([-0.0352, 0.0264, 0.010], [-0.8, 0.6, 0], [0.33, 0.44, 0.83], { longe: 0.052, fundo: 0.0290 }), ampola, { abre: [-0.35, -0.02, 0, 0.02, 0.04], max: [0.75, 0.95, 0.65], maxP: [0.30, 0.35, 0.30] }); // palma atrás do vidro
  P.pinca = { dedos: Float32Array.from(POSES.pinca) }; P.solta = { dedos: Float32Array.from(POSES.solta) }; P.aberta = { dedos: Float32Array.from(POSES.aberta) }; void g; void semente; return P;
}

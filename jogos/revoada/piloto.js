// Quem joga sozinho: a corrida que aparece atrás do menu e o robô que os testes usam para terminar a jornada.
import { caminho } from './chao.js';

/** Corre em oito pelo terreiro, investe, golpeia e solta a rajada de vez em quando. */
export function vitrine(jogo) {
  const t = jogo.tempo * 1.05, h = jogo.heroi, dx = Math.sin(t) * 3.6 - h.x, dz = Math.sin(t * 2) * 2.2 - 3.4 - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d / 1.1), c = jogo.tempo % 9;
  return { x: dx / d * k, z: dz / d * k, investir: c > 3 && c < 3.02, bater: c > 4.6 && c < 5.8, rajada: c > 7.5 && c < 7.52, chamar: false };
}

export class Piloto {
  constructor(jogo) { this.j = jogo; this.lado = 1; }
  comando() {
    const { j } = this, h = j.heroi, vivos = j.inimigos.filter((i) => i.vida > 0), c = { x: 0, z: 0, investir: false, bater: false, chamar: false, rebater: false, rajada: false }, ir = (x, z, f = 1) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz) || 1; c.x = dx / d * f; c.z = dz / d * f; return d; };
    const perigo = vivos.find((i) => { if (i.estado === 'avisoPisa') return Math.hypot(i.x - h.x, i.z - h.z) < 4.4; if (i.estado === 'aviso' && i.gx !== undefined) return Math.hypot(i.gx - h.x, i.gz - h.z) < 2; return ['aviso', 'avisoCorre', 'corre'].includes(i.estado) && Math.abs((h.x - i.x) * i.uz - (h.z - i.z) * i.ux) < 1.9; });
    if (perigo) { const p = perigo; let dx = h.x - p.x, dz = h.z - p.z; if (p.ux !== undefined && p.estado !== 'avisoPisa') { const s = Math.sign(dx * p.uz - dz * p.ux) || 1; dx = p.uz * s; dz = -p.ux * s; } const d = Math.hypot(dx, dz) || 1; c.x = dx / d; c.z = dz / d; c.investir = p.t > 0.3; return c; }
    if (!vivos.length) { const z = Math.max(-64, h.z - 3); if (h.z > -52 && h.z < -14) ir(caminho(z), z); else if (Math.abs(h.x) > 0.7) ir(0, h.z); else ir(0, z); if (Math.abs(h.x - caminho(h.z)) > 2.4 && h.z > -52) ir(caminho(h.z), h.z - 0.5); return c; }
    const a = vivos.sort((p, q) => Math.hypot(p.x - h.x, p.z - h.z) - Math.hypot(q.x - h.x, q.z - h.z))[0], d = Math.hypot(a.x - h.x, a.z - h.z) - a.raio; if (d > 1.1) ir(a.x, a.z); if (a.estado === 'gira') { const x = a.x - h.x, z = a.z - h.z, n = Math.hypot(x, z) || 1; c.x += z / n * 1.4; c.z -= x / n * 1.4; }
    c.bater = d < 1.85; c.rajada = d > 3 && d < 8 && h.recRajada <= 0; c.investir = d > 6 && h.penas === 3; c.chamar = vivos.length > 1 || !!a.chefe; if (this.parado(h) && d > 1.2) { c.x += Math.cos(j.tempo) * 1.5; c.z += Math.sin(j.tempo) * 1.5; } return c;
  }
  parado(h) { const s = Math.hypot(h.x - (this.ux ?? 99), h.z - (this.uz ?? 99)) < 0.01; this.ux = h.x; this.uz = h.z; this.n = s ? (this.n || 0) + 1 : 0; return this.n > 20; }
}

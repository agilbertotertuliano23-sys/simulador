// Quem anda pelo fundo do mar: passo, surfe, encontrões e nado quando a água fecha. E o piloto que mostra o caminho.
import { limitar, seguir, suave } from '../../nucleo/util.js';
import { base, centro, rumoCaminho, CHEGADA } from './fenda.js';

export const OLHO = 1.68, ANDA = 5.6, SURFA = 15.5;
export class Jogador {
  constructor(mundo) { this.mundo = mundo; this.reiniciar(); }
  reiniciar(s = 0) { Object.assign(this, { x: centro(s), z: -s, y: this.mundo.solo(centro(s), s), psi: rumoCaminho(s), olho: 0, vx: 0, vz: 0, passo: 0, lado: 0, sub: 0, ar: 1, surfe: 0, sobe: 0, maior: 0, semMouse: 9 }); }
  get s() { return -this.z; }
  /** c = {x: lado, y: frente, gira, olha, surfa}. */
  passoDe(dt, c, fenda) {
    const s = this.s, m = this.mundo; this.semMouse = c.livre ? 0 : this.semMouse + dt; this.psi += c.gira; this.olho = limitar(this.olho + c.olha, -1.25, 1.35); if (this.semMouse > 1.2 && c.y > 0.2) { const e = rumoCaminho(s + 6) - this.psi; this.psi += Math.atan2(Math.sin(e), Math.cos(e)) * (1 - Math.exp(-1.7 * dt)); this.olho = seguir(this.olho, 0.05, 1, dt); }
    this.surfe = seguir(this.surfe, c.surfa ? 1 : 0, 3.2, dt); const v = (c.surfa ? SURFA : ANDA) * (this.sub > 0.5 ? 0.5 : 1), fy = c.surfa ? Math.max(0.75, c.y) : c.y > 0 ? c.y : c.y * 0.7, n = Math.hypot(c.x, fy) || 1, k = Math.min(1, n) / n * v, sp = Math.sin(this.psi), cp = Math.cos(this.psi); this.vx = seguir(this.vx, (sp * fy + cp * c.x) * k, c.surfa ? 2.6 : 9, dt); this.vz = seguir(this.vz, (-cp * fy + sp * c.x) * k, c.surfa ? 2.6 : 9, dt); this.lado += c.x * v * dt; const vel = Math.hypot(this.vx, this.vz); this.maior = Math.max(this.maior, vel);
    let x = this.x + this.vx * dt, z = this.z + this.vz * dt; for (const q of m.circ) { if (Math.abs(q.z - z) > 4 || (this.surfe > 0.6 && q.y < 1.5)) continue; const dx = x - q.x, dz = z - q.z, R = q.r + 0.45, d = Math.hypot(dx, dz); if (d < R && d > 1e-4) { x = q.x + dx / d * R; z = q.z + dz / d * R; } } this.trava = false; for (const b of m.barras) if (b.inteira && -z > b.s - 1.9 && this.s < b.s + 1.5) { z = -(b.s - 1.9); this.trava = true; }
    let ns = -z, d = x - centro(ns); ns = limitar(ns, -14, 1300); const lim = ns < 26 || ns > 1226 ? 40 : this.sub > 0.5 ? 9 : Math.max(0.6, Math.min(9.4, fenda.livre(ns, Math.sign(d) || 1) - 0.5)); d = limitar(d, -lim, lim); this.x = centro(ns) + d; this.z = -ns; const y = m.solo(this.x, ns); this.y = seguir(this.y, y, 12, dt); this.passo += vel * dt * (1 - this.surfe); this.sobe = seguir(this.sobe, this.surfe * 1.75, 4, dt);
    // a água alcança o rosto quando a fenda fica estreita
    const seco = base(ns) + OLHO > 28.1 || fenda.livre(ns, 1) + fenda.livre(ns, -1) > 2.1; this.sub = seguir(this.sub, seco ? 0 : 1, seco ? 3.5 : 5, dt); this.ar = limitar(this.ar + (this.sub > 0.5 ? -dt / 13 : dt / 9), 0, 1); return vel;
  }
}
const dif = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Piloto: decide como uma pessoa decidiria. Devolve o que apertar. */
export function piloto(j, fenda, bichos, barras, est) {
  const s = j.s, d = j.x - centro(s), c = { x: 0, y: 1, giro: 0, abre: 0, ergue: 0, tromba: 0, surfa: 0 }; est.abre ??= false; const falta = fenda.frente - s; if (est.abre) { if (fenda.forca < 0.10 || (falta > 165 && fenda.abre > 0.97)) est.abre = false; } else if ((falta < 62 || fenda.abre < 0.62) && s < 1215 && (fenda.forca > 0.30 || fenda.abre < 0.3)) est.abre = true; c.abre = est.abre ? 1 : 0; let alvoD = 0; c.giro = limitar(dif(rumoCaminho(s + 5) - j.psi) * 2, -1, 1);
  if (falta < 16 && s > 8 && s < 1200) c.y = 0; const b = bichos.encalhadas.find((q) => !q.livre && q.s > s - 3 && q.s - s < 15); if (b) { const a = Math.atan2(b.x - j.x, -(b.z - j.z)); c.giro = limitar(dif(a - j.psi) * 2.4, -1, 1); if (Math.hypot(b.x - j.x, b.z - j.z) < 12) { c.y = 0; if (Math.abs(dif(a - j.psi)) < 0.25) c.ergue = 1; } return c; }
  const w = barras.find((q) => q.inteira && q.s > s && q.s - s < 22), k = bichos.tent.find((q) => q.vivo > 0 && q.ergue > 0.6 && Math.abs(q.s - s) < 20); if (w) { if (w.s - s < 16) { c.tromba = 1; if (w.s - s < 6) c.y = 0; } alvoD = 0; } if (k) { const a = Math.atan2(centro(k.s) + k.lado * 5 - j.x, k.s - s); if (k.s - s > -4) { c.giro = limitar(dif(a - j.psi) * 2.4, -1, 1); if (Math.abs(dif(a - j.psi)) < 0.35) c.tromba = 1; c.y = k.s - s < 9 ? -0.5 : 0; } }
  for (const q of j.mundo.circ) { const az = -q.z - s, lx = q.x - centro(-q.z); if (az > 0 && az < 9 && Math.abs(lx - d) < q.r + 1.1) alvoD = lx + (lx > 0 ? -1 : 1) * (q.r + 1.7); } c.x = limitar((alvoD - d) * 0.8, -1, 1); if (Math.abs(c.x) < 0.12) c.x = 0; const livre = !b && !w && !k && !barras.some((q) => q.inteira && q.s > s && q.s - s < 42) && !bichos.encalhadas.some((q) => !q.livre && q.s > s && q.s - s < 34) && !bichos.tent.some((q) => q.vivo > 0 && q.s > s && q.s - s < 38); est.surfa = livre && s > 30 && s < CHEGADA - 20 && falta > 50 && fenda.forca > (est.surfa ? 0.14 : 0.45); c.surfa = est.surfa ? 1 : 0; return c;
}

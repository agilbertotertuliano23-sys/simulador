// Voo do caça: avião de verdade em velocidade, helicóptero parado; `pairar` gira o bocal e passa de um para o outro.
import * as T from 'three';
import { limitar, mistura, seguir, suave } from '../../nucleo/util.js';

const G = 9.81;
export class Voo {
  constructor(mundo) { this.mundo = mundo; this.pos = new T.Vector3(); this.reiniciar(); }
  reiniciar(x = 0, y = 1250, z = 9400, psi = 0, v = 190) { this.pos.set(x, y, z); Object.assign(this, { psi, teta: 0, rolo: 0, v, vy: 0, k: 0, gira: 0, turbo: 0, pouso: false, toque: 0, forca: 0, maior: 0 }); }
  /** c = {x, y, turbo, paira}. Devolve o tranco em m/s. */
  passo(dt, c) {
    const p = this.pos; this.k = seguir(this.k, c.paira ? 1 : 0, c.paira ? 1.3 : 0.9, dt); this.turbo = seguir(this.turbo, c.turbo && !c.paira ? 1 : 0, 3, dt); const alvo = c.paira ? 0 : c.turbo ? 292 : 150, a = limitar((alvo - this.v) * 0.9, c.paira ? -30 : -22, c.turbo ? 38 : 24); this.v = Math.max(0, this.v + a * dt - G * Math.sin(this.teta) * dt * 0.5 * (1 - this.k)); if (this.v < 0.3 && c.paira) this.v = 0; const w = suave(18, 78, this.v); this.maior = Math.max(this.maior, this.v);
    this.rolo = seguir(this.rolo, c.x * mistura(0.20, 1.18, w), mistura(2.2, 3.6, w), dt); this.teta = seguir(this.teta, mistura(limitar(-a * 0.006 * this.k, -0.05, 0.16), c.y * 0.62, w), 2.4, dt); this.gira = seguir(this.gira, c.x * 0.95 * (1 - w), 3, dt); this.psi += (this.gira + Math.tan(limitar(this.rolo, -1.2, 1.2)) * G / Math.max(65, this.v) * 2.1 * w) * dt;
    const alvoY = mistura(c.y * 24, Math.sin(this.teta) * this.v, w); this.vy = seguir(this.vy, alvoY, mistura(1.7, 9, w), dt); const h = Math.cos(this.teta * w) * this.v; p.x += Math.sin(this.psi) * h * dt; p.z -= Math.cos(this.psi) * h * dt; p.y += this.vy * dt; if (p.y > 2300) { p.y = 2300; this.teta = Math.min(this.teta, 0); } this.toque -= dt;
    let tranco = 0; const chao = this.mundo.piso(p.x, p.z), altura = p.y - chao; this.pouso = false; const min = chao > 1 ? 2.2 : 3.2; if (altura < min) { if (chao > 1 && this.v < 6 && this.k > 0.7) { p.y = chao + min; this.pouso = true; this.vy = Math.max(0, this.vy); } else { const queda = -this.vy; p.y = chao + min; this.vy = Math.max(0, this.vy); if (w > 0.4) this.teta = Math.max(this.teta, 0.05); if (queda > 22) tranco = queda; } }
    for (const s of this.mundo.solidos()) { const dx = p.x - s.x, dy = p.y - s.y, dz = p.z - s.z, q = (dx / s.rx) ** 2 + (dy / s.ry) ** 2 + (dz / s.rz) ** 2; if (q < 1) { const m = Math.sqrt(q) || 0.01, nx = dx / s.rx ** 2, ny = dy / s.ry ** 2, nz = dz / s.rz ** 2, l = Math.hypot(nx, ny, nz) || 1; p.x += dx * (1 / m - 1) + nx / l; p.y += Math.max(0, dy * (1 / m - 1) + ny / l); p.z += dz * (1 / m - 1) + nz / l; const f = Math.max(0, -(Math.sin(this.psi) * nx - Math.cos(this.psi) * nz) / l) * this.v; if (f > 6 && this.toque < 0) { tranco = Math.max(tranco, f); this.toque = 0.8; } this.v *= 1 - Math.min(0.6, f / 200); this.psi += (Math.sin(this.psi) * nz + Math.cos(this.psi) * nx > 0 ? 1 : -1) * 0.5 * Math.min(1, f / 40); this.teta = Math.max(this.teta, 0.3 * Math.min(1, f / 40)); this.vy = Math.max(this.vy, 6); } }
    return tranco;
  }
}
const dif = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Piloto: voa até o alvo, solta o sinal por cima e segue. alvo = {x, y, z, sinal}. */
export function piloto(v, alvo) { const p = v.pos, dx = alvo.x - p.x, dz = alvo.z - p.z, d = Math.hypot(dx, dz), e = dif(Math.atan2(dx, -dz) - v.psi), longe = d > 1500; const volta = Math.abs(e) > 1.2 && d < 620; const quer = d < 700 ? alvo.y : d < 3200 ? Math.max(alvo.y, 230 + (d - 700) * 0.2) : 900; let y = limitar((quer - p.y) * 0.006 - v.teta * 0.9, -0.75, 0.8); for (const s of v.mundo.solidos()) { const ax = s.x - p.x, az = s.z - p.z, a = Math.hypot(ax, az); if (a < 90 + v.v * 2.2 && Math.abs(dif(Math.atan2(ax, -az) - v.psi)) < Math.atan((s.rx + 40) / a) + 0.1 && p.y < s.y + s.ry + 45) y = 0.9; } if (p.y < 45 && y < 0.3) y = 0.3;
  return { x: volta ? 0 : limitar(e * 1.6, -1, 1), y, turbo: longe ? 1 : 0, paira: 0, sinal: alvo.sinal && d < 210 ? 1 : 0 }; }

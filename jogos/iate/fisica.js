// Casco planante: empuxo, arrasto, leme que depende da água passando, derrapagem, banda e caturro nas ondas.
import { limitar, seguir } from '../../nucleo/util.js';
import { MEIO, RAIO } from './baia.js';
const PONTAS = [[0, -7.6], [2, -3], [-2, -3], [2, 3], [-2, 3], [1.9, 7], [-1.9, 7]];

export class Casco {
  constructor(baia, mar) { this.baia = baia; this.mar = mar; this.reiniciar(0, 0, 0); }
  reiniciar(x, z, rumo, u = 0) { Object.assign(this, { x, z, rumo, u, v: 0, r: 0, y: 0, vy: 0, arf: 0, varf: 0, ban: 0, vban: 0, motor: 0, leme: 0, batida: 0 }); }
  /** rumo 0 aponta para -Z; positivo gira a boreste. c = {acel -1..1, leme -1..1, turbo} */
  passo(dt, c) {
    this.motor = seguir(this.motor, c.acel, 1.6, dt); this.leme = seguir(this.leme, c.leme, 3.2, dt);
    const plan = limitar((Math.abs(this.u) - 6) / 7, 0, 1), max = c.turbo ? 27 : 20, emp = this.motor > 0 ? this.motor * (c.turbo ? 5.2 : 3.6) : this.motor * 2.2;
    const arr = 0.10 * this.u + (3.6 * (0.55 + 0.45 * plan) - 2.0) / (max * max) * this.u * Math.abs(this.u) * (c.turbo ? 1.45 : 1) + Math.sign(this.u) * 0.5 * Math.exp(-(((Math.abs(this.u) - 7) / 3) ** 2));
    this.u += (emp - arr - Math.abs(this.r) * Math.abs(this.u) * 0.16) * dt;
    const efic = limitar(Math.abs(this.u) / 7, 0, 1) * Math.sign(this.u || 1) + this.motor * 0.12 * (1 - plan);
    this.r = seguir(this.r, this.leme * efic * (0.74 - 0.20 * plan), 2.4, dt); this.v = seguir(this.v, -this.r * this.u * 0.42, 1.7, dt); this.rumo += this.r * dt;
    const s = Math.sin(this.rumo), k = Math.cos(this.rumo); this.x += (s * this.u + k * this.v) * dt; this.z += (-k * this.u + s * this.v) * dt;
    // flutuação em quatro pontos
    const em = (l, f) => this.mar.nivel(this.x + k * l + s * f, this.z + s * l - k * f), pr = em(0, 6), po = em(0, -6), be = em(2, 0), bb = em(-2, 0);
    const ay = ((pr + po + be + bb) / 4 + plan * 0.16 - this.y) * 26 - this.vy * 5.5; this.vy += ay * dt; this.y += this.vy * dt;
    const aArf = Math.atan2(pr - po, 12) * (1 - plan * 0.35) + 0.052 * Math.exp(-(((this.u - 9) / 4.5) ** 2)) + 0.020 * plan + this.motor * 0.012, aBan = Math.atan2(bb - be, 4) * 0.8 + this.r * this.u * 0.022;
    this.varf += ((aArf - this.arf) * 14 - this.varf * 4.6) * dt; this.arf += this.varf * dt; this.vban += ((aBan - this.ban) * 17 - this.vban * 4.2) * dt; this.ban += this.vban * dt;
    // margem: empurra para fora e gasta velocidade
    this.batida = 0;
    for (const [l, f] of PONTAS) { const x = this.x + k * l - s * f, z = this.z + s * l + k * f, h = this.baia.altura(x, z); if (h > -0.5) { const e = 1.5, gx = this.baia.altura(x + e, z) - this.baia.altura(x - e, z), gz = this.baia.altura(x, z + e) - this.baia.altura(x, z - e), m = Math.hypot(gx, gz) || 1, q = Math.min(1.2, (h + 0.5) * 0.5 + 0.05); this.x -= gx / m * q; this.z -= gz / m * q; this.batida = Math.max(this.batida, Math.abs(this.u)); const n = (gx * s - gz * k) / m; if (n * this.u > 0) this.u *= 1 - Math.min(0.9, 5 * dt); this.r += (l || 0.3) * -0.1 * Math.sign(n || 1) * dt * 8; } }
    const dx = this.x - MEIO.x, dz = this.z - MEIO.z, R = Math.hypot(dx, dz); if (R > RAIO) { this.x = MEIO.x + dx / R * RAIO; this.z = MEIO.z + dz / R * RAIO; this.limite = true; } else this.limite = false;
  }
  get frente() { return { x: Math.sin(this.rumo), z: -Math.cos(this.rumo) }; }
}
/** Escolhe um rumo livre de terra em direção ao alvo. */
export function timoneiro(b, baia, ax, az, veloz = 1) {
  const alvo = Math.atan2(ax - b.x, -(az - b.z)); let melhor = alvo, nota = 1e9, livreMelhor = 60;
  for (let i = -9; i <= 9; i++) { const a = alvo + i * 0.17; let livre = 78; for (let d = 6; d < 78; d += 5) { if (baia.margem(b.x + Math.sin(a) * d, b.z - Math.cos(a) * d) < 10) { livre = d; break; } } const giro = Math.abs(Math.atan2(Math.sin(a - b.rumo), Math.cos(a - b.rumo))), perto = Math.min(78, Math.hypot(ax - b.x, az - b.z)), n = Math.abs(i) * 0.17 + giro * 0.32 + Math.max(0, Math.min(perto, 78) - livre) * 0.11; if (n < nota) { nota = n; melhor = a; livreMelhor = livre; } }
  const e = Math.atan2(Math.sin(melhor - b.rumo), Math.cos(melhor - b.rumo));
  let proa = 60; for (let d = 6; d < 60; d += 6) if (baia.margem(b.x + Math.sin(b.rumo) * d, b.z - Math.cos(b.rumo) * d) < 8) { proa = d; break; } // terra à frente: alivia antes de curvar
  if (proa < 45) veloz *= proa < 24 ? 0.35 : 0.65;
  return { leme: limitar(e * 2.4, -1, 1), acel: limitar((Math.abs(e) > 1.1 ? 0.45 : 1) * (livreMelhor < 30 ? 0.55 : 1) * veloz, 0, 1), turbo: false };
}

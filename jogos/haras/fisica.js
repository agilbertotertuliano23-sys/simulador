// Como o cavalo anda: acelera pelas andaduras, faz curva inclinado, salta, cansa e respeita o que é sólido.
import { limitar, mistura, seguir, suave } from '../../nucleo/util.js';
import { altura, LAGO, noLago, riacho } from './chao.js';
import { perto } from './trilha.js';

const { sin, cos, hypot, max, min, abs, floor, atan2, PI } = Math; export const VEL = { passo: 1.7, trote: 4.4, galope: 12.2, largo: 16.6 }, GRAV = 13.5;

/** Tudo que é sólido, guardado por quadras de 8 m. */
export class Solidos {
  constructor(troncos, cercas, casas) {
    this.q = new Map(); const por = (x0, z0, x1, z1, o) => { for (let i = floor(min(x0, x1) / 8); i <= floor(max(x0, x1) / 8); i++) for (let j = floor(min(z0, z1) / 8); j <= floor(max(z0, z1) / 8); j++) { const k = i * 4096 + j; let l = this.q.get(k); if (!l) this.q.set(k, l = []); l.push(o); } };
    for (const t of troncos) por(t.x - 1.4, t.z - 1.4, t.x + 1.4, t.z + 1.4, { t: 0, x: t.x, z: t.z, r: t.r + 0.42 }); for (const [a, b, c, d] of cercas) por(min(a, c) - 1, min(b, d) - 1, max(a, c) + 1, max(b, d) + 1, { t: 1, a, b, c, d, r: 0.62 }); for (const [x, z, w, h] of casas) por(x - w - 1, z - h - 1, x + w + 1, z + h + 1, { t: 2, x, z, w: w + 0.5, h: h + 0.5 });
  }
  /** Empurra p = {x, z} para fora do que encontrar; devolve a força da batida contra (vx, vz). */
  resolver(p, vx, vz) { let bate = 0; const l = this.q.get(floor(p.x / 8) * 4096 + floor(p.z / 8)); if (l) for (const o of l) { let nx, nz, f; if (o.t === 0) { nx = p.x - o.x; nz = p.z - o.z; const d = hypot(nx, nz) || 0.01; f = o.r - d; nx /= d; nz /= d; } else if (o.t === 1) { const u = o.c - o.a, v = o.d - o.b, t = limitar(((p.x - o.a) * u + (p.z - o.b) * v) / (u * u + v * v), 0, 1); nx = p.x - o.a - u * t; nz = p.z - o.b - v * t; const d = hypot(nx, nz) || 0.01; f = o.r - d; nx /= d; nz /= d; } else { const dx = p.x - o.x, dz = p.z - o.z, a = o.w - abs(dx), b = o.h - abs(dz); f = min(a, b); if (f > 0) { if (a < b) { nx = Math.sign(dx) || 1; nz = 0; } else { nx = 0; nz = Math.sign(dz) || 1; } } } if (f > 0) { p.x += nx * f; p.z += nz * f; bate = max(bate, -(vx * nx + vz * nz)); p.nx = nx; p.nz = nz; } } return bate; }
}

export class Cavalo {
  constructor(solidos) { this.solidos = solidos; this.t = {}; this.forca = 1; this.reiniciar(0, 0, 0); }
  reiniciar(x, z, rumo) { Object.assign(this, { x, z, rumo, v: 0, y: altura(x, z), vy: 0, giro: 0, folego: 100, salto: -1, noAr: 0, durAr: 1, turbo: 0, freio: 0, arf: 0, ban: 0, fora: 0, agua: 0, batida: 0, tropeco: 0, dica: -1, turboLiga: false, lento: 0, caiu: false }); perto(x, z, -1, this.t); this.dica = this.t.i; }
  /** c: { frente -1..1, vira -1..1, turbo, salta } */
  passo(dt, c) {
    const t = perto(this.x, this.z, this.dica >= 0 && this.t.dist < 60 ? this.dica : -1, this.t); this.dica = t.i; this.fora = seguir(this.fora, suave(-0.3, 1.8, t.dist - t.meia), 4, dt); const dentroLago = noLago(this.x, this.z) < 0.98; this.agua = seguir(this.agua, (riacho(this.x, this.z) < 3 || dentroLago) && altura(this.x, this.z) < LAGO.nivel ? 1 : 0, 8, dt);
    // fôlego: só o galope largo cobra; recupera sozinho, mais rápido no trote
    const quer = c.turbo && c.frente > 0.3 && this.v > 7; if (quer && !this.turboLiga && this.folego > 14) this.turboLiga = true; if (!quer || this.folego <= 0) this.turboLiga = false; if (this.turboLiga) this.folego = max(0, this.folego - dt * 13.5); else this.folego = min(100, this.folego + dt * (this.v > 9 ? 4.6 : 9)); this.turbo = seguir(this.turbo, this.turboLiga ? 1 : 0, 3, dt); this.tropeco = max(0, this.tropeco - dt); this.freio = seguir(this.freio, c.frente < -0.1 && this.v > 0.6 ? 1 : 0, 7, dt);
    let alvo = c.frente > 0 ? mistura(VEL.galope, VEL.largo, this.turbo) * (c.frente > 0.6 ? 1 : c.frente * 1.2) * this.forca : 0; alvo *= (1 - 0.38 * this.fora) * (1 - 0.30 * this.agua) * (1 - 0.10 * suave(0.5, 1, abs(this.giro) / 1.2)); if (c.frente < -0.1 && this.v < 0.7) alvo = -1.3; const ar = this.salto >= 0;
    const k = alvo > this.v ? (this.v < 5 ? 4.6 : mistura(3.4, 2.4, limitar(this.v / 14, 0, 1)) + this.turbo * 1.6) : c.frente < -0.1 ? 8.5 : 2.6; if (!ar) this.v += limitar(alvo - this.v, -k * dt, k * dt); if (this.tropeco > 0) this.v = min(this.v, max(4, this.v - dt * 9));
    // quanto mais rápido, mais aberta a curva
    const g = c.vira * mistura(1.95, 0.80, suave(2, 16, abs(this.v))) * suave(0, 1.5, abs(this.v) + 0.55) * (ar ? 0.35 : 1) * (this.v < -0.1 ? -1 : 1); this.giro = seguir(this.giro, g, ar ? 2 : 5.5, dt); this.rumo += this.giro * dt; this.ban = seguir(this.ban, limitar(this.giro * this.v * 0.021, -0.24, 0.24), 6, dt);
    const vx = sin(this.rumo) * this.v, vz = -cos(this.rumo) * this.v; this.x += vx * dt; this.z += vz * dt; this.batida = 0; const b = this.solidos.resolver(this, vx, vz); if (b > 0.4) { this.batida = b; const r = (vx * this.nx + vz * this.nz), tx = vx - r * this.nx, tz = vz - r * this.nz, l = hypot(tx, tz); if (this.v > 0.5 && l > 0.3) { const q = Math.atan2(tx, -tz), d = atan2(sin(q - this.rumo), cos(q - this.rumo)); this.rumo += d * min(1, dt * 9); } this.v *= 1 - min(0.9, b / max(1, abs(this.v))) * min(1, dt * 14); if (this.v < 0) this.v *= 0.5; }
    if (dentroLago && noLago(this.x, this.z) < 0.72) { const dx = this.x - LAGO.x, dz = this.z - LAGO.z, l = hypot(dx, dz) || 1; this.x += dx / l * dt * 4; this.z += dz / l * dt * 4; this.v *= 1 - dt * 2; } { const L = 205, dx = this.x + 20, dz = this.z + 38, l = hypot(dx, dz); if (l > L) { this.x -= dx / l * (l - L); this.z -= dz / l * (l - L); } }
    // salto
    const h = altura(this.x, this.z), f = 0.95, ha = altura(this.x + sin(this.rumo) * f, this.z - cos(this.rumo) * f), hb = altura(this.x - sin(this.rumo) * f, this.z + cos(this.rumo) * f), rampa = atan2(ha - hb, 2 * f); this.caiu = false;
    if (!ar && c.salta && this.v > 4.2) { this.vy = 4.5 + this.v * 0.055; this.salto = 0; this.noAr = 0; this.durAr = 2 * this.vy / GRAV; this.y = h; }
    if (this.salto >= 0) { this.noAr += dt; this.vy -= GRAV * dt; this.y += this.vy * dt; this.salto = limitar(this.noAr / this.durAr, 0, 1); if (this.y <= h && this.vy < 0) { this.y = h; this.salto = -1; this.vy = 0; this.caiu = true; } } else this.y = seguir(this.y, h, 22, dt);
    this.arf = seguir(this.arf, this.salto >= 0 ? mistura(0.24, -0.20, this.salto) : limitar(rampa, -0.45, 0.45), this.salto >= 0 ? 9 : 7, dt);
  }
}
/** Quem corre sozinho: mira um ponto à frente na linha dele, poupa fôlego nas curvas e salta na hora certa. */
export function condutor(b, { linha = 0, folga = 1, turbo = true, obstaculos = [], olha = 1 } = {}, em) {
  const D = 7 + b.v * 0.62 * olha, q = em(b.t.s + D, linha, alvoTmp), a = atan2(q.x - b.x, -(q.z - b.z)), d = atan2(sin(a - b.rumo), cos(a - b.rumo)), c = { frente: folga, vira: limitar(d * 2.3, -1, 1), turbo: false, salta: false }; let kk = 0; for (let i = 0; i < 5; i++) kk = max(kk, abs(em(b.t.s + 8 + i * 9, 0, alvoTmp).k)); if (kk > 0.048 && b.v > 12.5) c.frente = 0.55; c.turbo = turbo && kk < 0.026 && b.folego > 22 && abs(d) < 0.35; if (b.turboLiga && turbo && b.folego > 4 && kk < 0.034) c.turbo = true;
  for (const o of obstaculos) { const f = o.falta(b.t.s); if (f > 0 && f < 1.5 + b.v * 0.235 && f > b.v * 0.12 && abs(b.t.d - (o.d || 0)) < o.meia + 0.6) c.salta = true; } if (b.v < 1.2 && abs(d) > 1.3) c.vira = Math.sign(d); return c;
}
const alvoTmp = {}; export { PI };

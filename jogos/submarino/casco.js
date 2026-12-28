// Física: empuxo, arrasto da água, lastro para subir e descer. Devagar para começar e devagar para parar.
import { limitar, seguir } from '../../nucleo/util.js';
import { altura, normal, LIM } from './fundo.js';

export class Casco {
  constructor(lugares, esferas) { this.lug = lugares; this.esf = esferas; this.reiniciar(0, -9, 330, 0); }
  reiniciar(x, y, z, rumo) { Object.assign(this, { x, y, z, rumo, u: 0, w: 0, r: 0, lado: 0, arf: 0, ban: 0, pot: 0, batida: 0, chao: 20 }); }
  /** c = {frente, vira, sobe, turbo} de -1 a 1. */
  passo(dt, c) {
    const F = c.frente * (c.frente > 0 ? (c.turbo ? 6.6 : 4.2) : 2.6); this.pot = seguir(this.pot, Math.abs(c.frente) * (c.turbo ? 1 : 0.65) + Math.abs(c.sobe) * 0.25 + 0.05, 3, dt);
    this.u += (F - this.u * (0.16 + 0.036 * Math.abs(this.u))) * dt; this.w += (c.sobe * 3.4 - this.w * (0.38 + 0.10 * Math.abs(this.w))) * dt; this.r += (c.vira * (0.62 + Math.abs(this.u) * 0.045) - this.r * 1.5) * dt; this.lado += (-this.lado * 0.9 - this.r * this.u * 0.10) * dt;
    this.rumo += this.r * dt; const s = Math.sin(this.rumo), k = Math.cos(this.rumo); let vx = s * this.u + k * this.lado, vz = -k * this.u + s * this.lado, vy = this.w; this.x += vx * dt; this.y += vy * dt; this.z += vz * dt; if (this.y > -0.35) { this.y = -0.35; this.w = Math.min(0, this.w); }
    this.batida = 0; const bate = (nx, ny, nz, fundo) => { this.x += nx * fundo; this.y += ny * fundo; this.z += nz * fundo; const vn = vx * nx + vy * ny + vz * nz; if (vn < 0) { vx -= vn * nx * 1.25; vy -= vn * ny * 1.25; vz -= vn * nz * 1.25; this.u = vx * s - vz * k; this.lado = vx * k + vz * s; this.w = vy; this.batida = Math.max(this.batida, -vn); } };
    this.chao = 99; for (const d of [0, -3, 3]) { const px = this.x + s * -d, pz = this.z + k * d, h = altura(px, pz), f = h + 1.65 - this.y; this.chao = Math.min(this.chao, -f); if (f > 0) { const n = normal(px, pz); bate(n.x, n.y, n.z, f * Math.max(0.35, n.y)); } }
    for (const e of this.esf) { const dx = this.x - e.x, dy = this.y - e.y, dz = this.z - e.z, R = e.r + 2.2; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const d = Math.hypot(dx, dy, dz); if (d < R && d > 0.01) bate(dx / d, dy / d, dz / d, R - d); }
    for (const e of this.lug.cil) { const dx = this.x - e.x, dz = this.z - e.z, R = e.r + 2.2, d = Math.hypot(dx, dz); if (d < R && this.y < e.y + 1.2 && d > 0.01) bate(dx / d, 0, dz / d, R - d); }
    const nv = this.lug.navio(this.x, this.y, this.z); if (nv < 1.7) { const e = 0.4, f = this.lug.navio, nx = f(this.x + e, this.y, this.z) - f(this.x - e, this.y, this.z), ny = f(this.x, this.y + e, this.z) - f(this.x, this.y - e, this.z), nz = f(this.x, this.y, this.z + e) - f(this.x, this.y, this.z - e), l = Math.hypot(nx, ny, nz) || 1; bate(nx / l, ny / l, nz / l, 1.7 - nv); }
    this.limite = false; for (const [e, a, b] of [['x', -LIM.x, LIM.x], ['z', LIM.z0 + 20, LIM.z1 - 10]]) { const v = limitar(this[e], a, b); if (v !== this[e]) { this[e] = v; this.limite = true; } }
    this.arf = seguir(this.arf, limitar(Math.atan2(this.w, Math.abs(this.u) + 5) * 0.75 + c.frente * 0.02, -0.5, 0.5), 1.8, dt); this.ban = seguir(this.ban, limitar(this.r * 0.42, -0.3, 0.3), 2, dt);
  }
  get vel() { return Math.hypot(this.u, this.w, this.lado); }
}
/** Piloto: segue até o alvo mantendo altura do fundo e desce quando chega perto. */
export function piloto(c, alvo) {
  const dx = alvo.x - c.x, dz = alvo.z - c.z, D = Math.hypot(dx, dz), a = Math.atan2(dx, -dz) - c.rumo; let e = Math.atan2(Math.sin(a), Math.cos(a)), alto = -999; const s = Math.sin(c.rumo), k = Math.cos(c.rumo); for (let i = 0; i <= 6; i++) alto = Math.max(alto, altura(c.x + s * i * 9, c.z - k * i * 9) + 7);
  const perto = D < 26, y = perto ? alvo.y + 2.6 : Math.min(-5.5, Math.max(alto, Math.min(alvo.y + 9, -7))); if (!perto) { const nv = c.lug.navio(c.x + s * 14, c.y, c.z - k * 14); if (nv < 5) alto += 12; } const sobe = limitar((Math.max(y, perto ? -999 : alto) - c.y) * 0.45 - c.w * 0.55, -1, 1), livre = c.y > alto - 5 || perto;
  return { vira: limitar(e * 2.2 - c.r * 1.1, -1, 1), frente: Math.abs(e) > 0.9 || !livre ? 0.05 : perto ? limitar((D - 2) * 0.16 - c.u * 0.12, -0.6, 0.6) : 1, sobe, turbo: false };
}

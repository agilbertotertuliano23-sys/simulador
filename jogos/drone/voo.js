// Percurso, distância até os sólidos e física do microdrone (centímetros).
import * as T from 'three';
import { limitar, seguir } from '../../nucleo/util.js';
import { INICIO } from './gabinete.js';
import { MESA } from './quarto.js';

export const ANEIS = [[-15, 5.6, 7.2], [-4, 4.4, 7.6], [5.2, 4.4, 5.6], [6.6, 11.6, 6.4], [-5.1, 15.8, 4.6], [-15, 14.6, 5.0], [-18.2, 23.4, 5.4], [-11, 25.8, -3.4], [-1, 26.2, -5.0], [6.6, 27.0, -4.2], [4.6, 34, -1.0], [-6, 33.4, -3.2], [-13, 43.4, 3.2], [2, 43.6, 3.0], [14.6, 38, 2.8], [16.4, 28, 3.6], [16, 21.9, 5.2], [2, 25.4, 7.6], [0, 25.6, 20], [-5, 34, 78]];
const curva = new T.CatmullRomCurve3([INICIO, ...ANEIS, [-12, 40, 120]].map((v) => new T.Vector3(...v)), false, 'centripetal', 0.5); curva.arcLengthDivisions = 900;
export const COMP = curva.getLength(), noPonto = (s, v = new T.Vector3()) => curva.getPointAt(limitar(s / COMP, 0, 1), v);
/** Posição de cada anel ao longo da curva. */
export const SANEL = (() => { const r = [], v = new T.Vector3(); let s = 0; for (const a of ANEIS) { let m = 1e9, b = s; for (let q = s; q < Math.min(COMP, s + 90); q += 0.25) { noPonto(q, v); const d = v.distanceToSquared(new T.Vector3(...a)); if (d < m) { m = d; b = q; } } r.push(b); s = b; } return r; })();

export function criarDistancia(sol) {
  const est = { aberta: false }, caixa = (x, y, z, [a, b, c, i, j, k]) => { const u = Math.abs(x - a) - i, v = Math.abs(y - b) - j, w = Math.abs(z - c) - k, m = Math.max(u, v, w); return m < 0 ? m : Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)); };
  const TORRE = [0, 24.4, 0.3, 25.1, 25.1, 11.2], MON = [-88, 105, -36, 56, 34, 8];
  // a câmera enxerga através do vidro, então para ela o vão está sempre livre
  est.dCam = (x, y, z) => { const a = est.aberta; est.aberta = true; const d = est.d(x, y, z); est.aberta = a; return d; };
  est.d = (x, y, z) => {
    const vao = est.aberta && Math.abs(x) < 23.6 && y > 0.4 && y < 48; let d;
    if (Math.abs(x) > 25 || y > 49.6 || z > 11.4) { d = Math.min(y + 2.4, 278 - y, z + 58, 400 - z, x + 420, 320 - x, caixa(x, y, z, MESA), caixa(x, y, z, MON)); if (!vao) d = Math.min(d, caixa(x, y, z, TORRE)); return d; }
    d = Math.min(x + 23.9, 23.9 - x, y - 0.1, 48.8 - y, z + 9.9, vao ? 1e9 : 11.1 - z);
    for (const c of sol.caixas) { if (Math.abs(x - c[0]) - c[3] > d || Math.abs(y - c[1]) - c[4] > d || Math.abs(z - c[2]) - c[5] > d) continue; d = Math.min(d, caixa(x, y, z, c)); }
    for (const [a, b, r] of sol.capsulas) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, t = limitar(((x - a.x) * bx + (y - a.y) * by + (z - a.z) * bz) / (bx * bx + by * by + bz * bz), 0, 1); d = Math.min(d, Math.hypot(x - a.x - bx * t, y - a.y - by * t, z - a.z - bz * t) - r); }
    for (const f of sol.ventos) { const px = x - f.p.x, py = y - f.p.y, pz = z - f.p.z, h = px * f.n.x + py * f.n.y + pz * f.n.z, q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - h * h)); d = Math.min(d, Math.hypot(Math.max(0, q - f.r * 1.06), Math.max(0, Math.abs(h) - f.r * 0.17)) || Math.abs(h) - f.r * 0.17); }
    return d;
  };
  return est;
}

const E = 0.05, n = new T.Vector3(), a = new T.Vector3(), alvoV = new T.Vector3(), eu = new T.Euler(0, 0, 0, 'YXZ');
export class Voo {
  constructor(sol, dist) { this.sol = sol; this.dist = dist; this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.ac = new T.Vector3(); this.q = new T.Quaternion(); this.manual = false; this.reiniciar(new T.Vector3(...INICIO), 0); }
  reiniciar(p, rumo) { this.pos.copy(p); this.vel.set(0, 0, 0); this.ac.set(0, 0, 0); this.rumo = rumo; this.giro = 0; this.arf = this.rol = 0; this.batida = 0; this.folga = 9; this.vento = 0; this.potencia = 0; this.cai = false; }
  /** c = {frente, lado, sobe, gira: -1..1, turbo}. rumo 0 aponta para -Z; positivo gira à direita. */
  passo(dt, c) {
    const s = Math.sin(this.rumo), k = Math.cos(this.rumo), V = c.v || (c.turbo ? 30 : 16); this.giro = seguir(this.giro, c.gira * 2.3, 7, dt); this.rumo += this.giro * dt; a.set(0, 0, 0);
    if (this.cai) a.set(-this.vel.x * 0.4, -150, -this.vel.z * 0.4);
    else {
      alvoV.set((s * c.frente + k * c.lado * 0.8) * V, c.sobe * V * 0.72, (-k * c.frente + s * c.lado * 0.8) * V);
      if (this.manual) { a.x = (s * c.frente + k * c.lado) * 34 * (c.turbo ? 1.5 : 1) - this.vel.x * 0.55; a.z = (-k * c.frente + s * c.lado) * 34 * (c.turbo ? 1.5 : 1) - this.vel.z * 0.55; a.y = (alvoV.y - this.vel.y) * 3; } else a.subVectors(alvoV, this.vel).multiplyScalar(3.6);
      const m = a.length(); if (m > 95) a.multiplyScalar(95 / m);
    }
    this.vento = 0; for (const f of this.sol.ventos) { const x = this.pos.x - f.p.x, y = this.pos.y - f.p.y, z = this.pos.z - f.p.z, h = x * f.n.x + y * f.n.y + z * f.n.z; if (h < 0 || h > f.r * 2.6) continue; const q = Math.sqrt(Math.max(0, x * x + y * y + z * z - h * h)); if (q > f.r * 1.05) continue; const w = f.forca * (1 - h / (f.r * 2.6)) * (1 - (q / (f.r * 1.05)) ** 2) * (c.semVento ? 0 : 1); a.addScaledVector(f.n, w); this.vento = Math.max(this.vento, Math.abs(w)); }
    this.vel.addScaledVector(a, dt); this.pos.addScaledVector(this.vel, dt); this.ac.lerp(a, 1 - Math.exp(-9 * dt)); this.potencia = seguir(this.potencia, this.cai ? 0 : limitar(0.42 + this.ac.length() / 130 + c.sobe * 0.2, 0.2, 1), 6, dt);
    // contato: esfera contra os sólidos
    this.batida = 0; const R = 1.35, d = this.dist.d; for (let i = 0; i < 3; i++) { const p = this.pos, f = d(p.x, p.y, p.z); this.folga = f - R; if (f >= R) break; n.set(d(p.x + E, p.y, p.z) - d(p.x - E, p.y, p.z), d(p.x, p.y + E, p.z) - d(p.x, p.y - E, p.z), d(p.x, p.y, p.z + E) - d(p.x, p.y, p.z - E)); if (n.lengthSq() < 1e-9) n.set(0, 1, 0); n.normalize(); p.addScaledVector(n, R - f + 0.002); const vn = this.vel.dot(n); if (vn < 0) { this.batida = Math.max(this.batida, -vn); this.vel.addScaledVector(n, -vn * 1.35); } }
    // inclinação que produz a aceleração
    const fr = this.ac.x * s - this.ac.z * k, la = this.ac.x * k + this.ac.z * s, vf = this.vel.x * s - this.vel.z * k, vl = this.vel.x * k + this.vel.z * s; this.arf = seguir(this.arf, limitar(-fr * 0.010 - vf * 0.012, -0.6, 0.6), 9, dt); this.rol = seguir(this.rol, limitar(la * 0.010 + vl * 0.012 + this.giro * 0.13, -0.7, 0.7), 9, dt); this.q.setFromEuler(eu.set(this.arf, -this.rumo, -this.rol));
  }
}
const pa = new T.Vector3(), pb = new T.Vector3();
/** Piloto: segue a curva dos anéis. Guarda o avanço em m.s */
export function piloto(voo, m, v = 9) {
  while (m.s < COMP - 0.5 && noPonto(m.s + 0.4, pa).distanceToSquared(voo.pos) <= noPonto(m.s, pb).distanceToSquared(voo.pos)) m.s += 0.4;
  noPonto(m.s + 2.2, pa); noPonto(m.s + 6, pb); const dx = pa.x - voo.pos.x, dy = pa.y - voo.pos.y, dz = pa.z - voo.pos.z, L = Math.hypot(dx, dy, dz) || 1, s = Math.sin(voo.rumo), k = Math.cos(voo.rumo), al = Math.atan2(pb.x - voo.pos.x, -(pb.z - voo.pos.z)), e = Math.atan2(Math.sin(al - voo.rumo), Math.cos(al - voo.rumo));
  return { frente: (dx * s - dz * k) / L, lado: (dx * k + dz * s) / L / 0.8, sobe: dy / L / 0.72, gira: limitar(e * 1.3, -1, 1), v, semVento: true };
}

// Navegar à vela: o vento empurra conforme o rumo e o ajuste do pano; perto demais do vento, a vela bate e o barco para.
import { limitar, seguir, suave } from '../../nucleo/util.js';
import { altura, margem, MEIO, RAIO, ARCO } from './costa.js';
const PONTAS = [[0, -6.4], [1.7, -2], [-1.7, -2], [1.7, 3], [-1.7, 3], [0, 6.3]], N = 1.944;
/** Rendimento por ângulo com o vento (rad): zero de frente, máximo de través. */
export const rende = (a) => (a < 0.52 ? 0 : a < 0.95 ? 0.80 * suave(0.52, 0.95, a) : a < 1.8 ? 0.80 + 0.20 * Math.sin((a - 0.95) / 0.85 * 1.571) : 1 - 0.24 * suave(1.8, 3.14, a));
export const ideal = (a) => limitar((a - 0.45) * 0.60, 0.10, 1.42);
export const dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Veleiro {
  constructor(mar, esferas = []) { this.mar = mar; this.esferas = esferas.filter((e) => e.y < 18); this.reiniciar(0, 0, 0); }
  reiniciar(x, z, rumo, u = 0) { Object.assign(this, { x, z, rumo, u, v: 0, r: 0, y: 0, vy: 0, arf: 0, varf: 0, ban: 0, vban: 0, leme: 0, escota: 0.5, auto: true, bate: 0, ang: 0.4, lado: 1, batida: 0, ef: 1, t: 0, forcaVento: 9, de: -1.15 }); }
  /** Vento verdadeiro: direção de onde vem e força, com rajadas largas. */
  vento(t) { this.de = -1.15 + Math.sin(t * 0.031) * 0.13 + Math.sin(t * 0.083 + 1) * 0.05; this.forcaVento = 9.2 + Math.sin(t * 0.11) * 1.5 + Math.sin(t * 0.29 + 2) * 0.8; }
  /** c = {leme -1..1, caca -1..1 (+ = caçar), auto, motor 0..1} */
  passo(dt, c) {
    this.t += dt; this.vento(this.t); this.leme = seguir(this.leme, c.leme, 4, dt);
    const rel = dif(this.de, this.rumo), a = Math.abs(rel); this.rel = rel; // rel > 0: vento entra por boreste
    const alvoLado = rel > 0 ? -1 : 1; if (a > 0.14) this.lado = seguir(this.lado, alvoLado, a > 2.6 ? 1.6 : 3, dt);
    if (c.auto) this.auto = true; if (c.caca) { this.auto = false; this.escota = limitar(this.escota - c.caca * dt * 0.75, 0.05, 1.45); } if (this.auto) this.escota = seguir(this.escota, ideal(a), 1.8, dt);
    const solto = suave(0.16, 0.52, this.escota - ideal(a)), frente = 1 - suave(0.40, 0.58, a); this.bate = seguir(this.bate, Math.max(solto, frente), 4, dt);
    this.ef = Math.exp(-(((this.escota - ideal(a)) / 0.30) ** 2)) * 0.86 + 0.14; this.ang = seguir(this.ang, this.lado * Math.min(this.escota, a > 0.3 ? 1.45 : 0.2), 5, dt);
    const vel = rende(a) * this.forcaVento * 0.80 * this.ef, mot = (c.motor || 0) * 3.4; this.alvo = Math.max(vel, mot);
    this.u += (this.alvo - this.u) * (this.alvo > this.u ? 0.30 : 0.22) * dt - Math.abs(this.r) * this.u * 0.22 * dt; if (a < 0.45 && !c.motor) this.u -= Math.min(this.u, 0.35 * dt);
    const ef = limitar(0.16 + this.u / 4.2, 0, 1); this.r = seguir(this.r, this.leme * ef * 0.62, 2.6, dt); this.rumo += this.r * dt;
    const cai = -Math.sign(rel) * Math.sin(a) * this.forcaVento * 0.028 * (1 - this.bate * 0.6); this.v = seguir(this.v, cai - this.r * this.u * 0.20, 1.6, dt);
    const s = Math.sin(this.rumo), k = Math.cos(this.rumo); this.x += (s * this.u + k * this.v) * dt; this.z += (-k * this.u + s * this.v) * dt;
    // flutuação e banda: o vento deita o barco, a quilha segura
    const em = (l, f) => this.mar.nivel(this.x + k * l + s * f, this.z + s * l - k * f), pr = em(0, 5), po = em(0, -5), be = em(1.6, 0), bb = em(-1.6, 0);
    this.vy += (((pr + po + be + bb) / 4 - this.y) * 22 - this.vy * 5) * dt; this.y += this.vy * dt; const deita = -Math.sign(rel) * Math.sin(Math.min(a, 2.4)) * this.forcaVento * 0.0345 * this.ef * (1 - this.bate * 0.8) + this.r * this.u * 0.03;
    this.varf += ((Math.atan2(pr - po, 10) + 0.012 * this.u / 7 - this.arf) * 12 - this.varf * 4.4) * dt; this.arf += this.varf * dt; this.vban += ((Math.atan2(bb - be, 3.2) * 0.7 + deita - this.ban) * 7 - this.vban * 3.2) * dt; this.ban += this.vban * dt;
    // fundo raso, pedras e pilares do arco
    this.batida = 0; for (const [l, f] of PONTAS) { const x = this.x + k * l - s * f, z = this.z + s * l + k * f, h = altura(x, z); if (h > -1.5) { const e = 2.5, gx = altura(x + e, z) - altura(x - e, z), gz = altura(x, z + e) - altura(x, z - e), m = Math.hypot(gx, gz) || 1, q = Math.min(0.6, (h + 1.5) * 0.25 + 0.02); this._toca(-gx / m, -gz / m, q, s, k, dt); }
      for (const o of this.esferas) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) || 1; if (d < o.r + 1) this._toca(dx / d, dz / d, Math.min(0.6, o.r + 1 - d), s, k, dt); } }
    const dx = this.x - MEIO.x, dz = this.z - MEIO.z, R = Math.hypot(dx, dz); this.limite = R > RAIO; if (this.limite) { this.x = MEIO.x + dx / R * RAIO; this.z = MEIO.z + dz / R * RAIO; }
  }
  _toca(nx, nz, q, s, k, dt) { this.x += nx * q; this.z += nz * q; const n = nx * s - nz * k; if (n < 0) { this.batida = Math.max(this.batida, this.u); this.u *= 1 - Math.min(0.8, 4 * dt); this.r += Math.sign(nx * k + nz * s || 1) * dt * 1.4; } }
  get frente() { return { x: Math.sin(this.rumo), z: -Math.cos(this.rumo) }; } get nos() { return this.u * N; }
}
/** Distância livre à frente num rumo. */
function livre(b, a, max) { const s = Math.sin(a), k = Math.cos(a); for (let d = 5; d < max; d += 5) { const x = b.x + s * d, z = b.z - k * d; if (margem(x, z) < 9 || altura(x, z) > -2.1) return d; for (const l of [-1, 1]) if (Math.hypot(x - ARCO.x - l * ARCO.vao, z - ARCO.z) < 16) return d; } return max; }
/** Timoneiro: escolhe o rumo que mais aproxima do alvo com o vento que há, e só cambia quando compensa. */
export function timoneiro(b, ax, az) {
  const D = Math.hypot(ax - b.x, az - b.z), alvo = Math.atan2(ax - b.x, -(az - b.z)); let nota = -1e9, melhor = alvo;
  for (let i = -18; i <= 18; i++) { const a = alvo + i * 0.1745, w = Math.abs(dif(b.de, a)), lv = livre(b, a, 80), g = Math.abs(dif(a, b.rumo)), cruza = Math.sign(dif(b.de, a)) !== Math.sign(dif(b.de, b.rumo)) ? 0.10 : 0; const n = rende(w) * Math.cos(dif(a, alvo)) - Math.max(0, Math.min(D, 78) - lv) * 0.022 - g * 0.045 - cruza; if (n > nota) { nota = n; melhor = a; } }
  const e = dif(melhor, b.rumo); return { leme: limitar(e * 2.2 - b.r * 0.9, -1, 1), caca: 0, auto: true, motor: b.u < 1.2 ? 1 : 0, rumo: melhor };
}

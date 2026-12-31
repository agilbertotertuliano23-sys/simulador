// Voo por energia: altura vira velocidade e velocidade vira altura; bater as asas é a única fonte de força.
import * as T from 'three';
import { limitar, seguir, suave } from '../../nucleo/util.js';
import { meio, meia } from './vale.js';

const G = 9.81, n = new T.Vector3();
export class Voo {
  constructor(vale) { this.vale = vale; this.pos = new T.Vector3(); this.reiniciar(); }
  reiniciar(z = 1480) { this.pos.set(meio(z), 62, z); Object.assign(this, { psi: 0, teta: 0, rolo: 0, vira: 0, v: 38, bate: 0.2, fecha: 0, fogo: 0, toque: 0, agua: 0, dano: 0, chao: 0 }); this.psi = Math.atan2(meio(z - 200) - meio(z), 200); }
  /** c = {x, y, asas, mergulho}. Devolve o tranco da batida em m/s (0 se livre). */
  passo(dt, c) {
    const p = this.pos, v0 = this.v; this.fecha = c.mergulho; const alvoT = c.mergulho ? Math.min(-0.42, -0.85 + c.y * 0.5) : c.y * 0.78; this.rolo = seguir(this.rolo, c.x * 1.12, 3.4, dt); const antes = this.teta; this.teta = seguir(this.teta, alvoT, c.mergulho ? 3.4 : 2.1, dt); this.vira = seguir(this.vira, limitar((this.teta - antes) / Math.max(dt, 1e-4), -1, 1), 5, dt);
    this.psi += Math.tan(limitar(this.rolo, -1.1, 1.1)) * G / Math.max(20, v0) * 1.15 * dt;
    // força das asas: a pedido, e sozinha quando falta velocidade ou na subida
    const falta = Math.max(suave(31, 22, v0), Math.max(0, this.teta) * 0.9 * suave(52, 30, v0)), forca = c.mergulho ? 0 : Math.max(c.asas, falta * 0.85); this.bate = Math.max(forca, c.mergulho ? 0 : 0.07);
    const arr = (c.mergulho ? 0.00032 : 0.00078 + Math.abs(this.rolo) * 0.00025) * v0 * v0; this.v = limitar(v0 + (-G * Math.sin(this.teta) * (c.mergulho ? 1 : 0.80) - arr + forca * 11.5 * (1 - v0 / 74)) * dt, 15, 98);
    const h = Math.cos(this.teta) * this.v; p.x += Math.sin(this.psi) * h * dt; p.z -= Math.cos(this.psi) * h * dt; p.y += Math.sin(this.teta) * this.v * dt; if (p.y > 460) { p.y = 460; this.teta = Math.min(this.teta, 0); }
    // chão, água, pedra
    let tranco = 0; const ch = this.chao = this.vale.chao(p.x, p.z), nivel = Math.max(ch, 0); this.toque -= dt; this.agua = 0;
    if (ch < 0 && p.y < 2.6) { this.agua = 1; p.y = Math.max(p.y, 2.1); if (this.teta < 0.03) { this.teta = seguir(this.teta, 0.06, 9, dt); this.v *= 1 - 0.25 * dt; } }
    else if (p.y < nivel + 3.4) { const e = 6; n.set(this.vale.chao(p.x - e, p.z) - this.vale.chao(p.x + e, p.z), 2 * e, this.vale.chao(p.x, p.z - e) - this.vale.chao(p.x, p.z + e)).normalize(); tranco = this.bater(n, nivel + 3.4 - p.y); }
    for (const s of this.vale.esferas) { const dx = p.x - s.x, dy = p.y - s.y, dz = p.z - s.z, r = s.r + 2.6, q = dx * dx + dy * dy + dz * dz; if (q < r * r) { const m = Math.sqrt(q) || 1; n.set(dx / m, dy / m, dz / m); tranco = Math.max(tranco, this.bater(n, r - m)); } }
    return tranco;
  }
  bater(nr, fundo) {
    const p = this.pos, cx = Math.sin(this.psi) * Math.cos(this.teta), cy = Math.sin(this.teta), cz = -Math.cos(this.psi) * Math.cos(this.teta), vn = -(cx * nr.x + cy * nr.y + cz * nr.z) * this.v; p.addScaledVector(nr, fundo + 0.05); if (vn <= 0) return 0;
    const k = 1.25, x = cx * this.v + nr.x * vn * k, y = cy * this.v + nr.y * vn * k, z = cz * this.v + nr.z * vn * k; this.v = Math.max(18, Math.hypot(x, y, z) * 0.88); this.psi = Math.atan2(x, -z); this.teta = limitar(Math.atan2(y, Math.hypot(x, z)), -0.2, 0.75); const novo = this.toque <= 0; this.toque = 0.6; return novo ? vn : 0;
  }
}
const dif = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
/** Piloto: segue o lago até perto da pira, aponta para ela e sopra. rasante: prefere voar baixo no caminho. */
export function piloto(v, alvo, rasante = 0) {
  const p = v.pos, dz = alvo ? alvo.z - p.z : -400, perto = alvo ? Math.hypot(alvo.x - p.x, dz) : 1e9; let ax, az, ay;
  if (!alvo || Math.abs(dz) > 230) { az = p.z + Math.sign(dz) * 190; ax = meio(az) + (alvo ? limitar((alvo.x - meio(alvo.z)) * 0.3, -40, 40) : 0); ay = rasante && Math.abs(dz) > 330 ? 5 : 42; } else { ax = alvo.x; az = alvo.z; ay = alvo.y + 7; }
  let psi = Math.atan2(ax - p.x, -(az - p.z)); if (alvo && perto < 90 && Math.abs(dif(psi - v.psi)) > 1.3) { psi = Math.atan2(meio(p.z) - p.x, -(Math.sign(-Math.cos(v.psi)) * 160)); }
  let e = dif(psi - v.psi), alt = 0; for (const d of [18, 45, 80, 130, 190]) { const x = p.x + Math.sin(v.psi) * d, z = p.z - Math.cos(v.psi) * d; alt = Math.max(alt, v.vale.chao(x, z) + 13 - Math.max(0, d - 60) * 0.35); for (const s of v.vale.esferas) if (Math.hypot(s.x - x, s.z - z) < s.r + 9 && d < 140 && !(alvo && Math.hypot(s.x - alvo.x, s.z - alvo.z) < 8 && s.y < alvo.y)) { const l = dif(Math.atan2(s.x - p.x, -(s.z - p.z)) - v.psi); if (Math.abs(p.y - s.y) < s.r + 10) e -= Math.sign(l || 1) * 0.35; } }
  if (alt - p.y > 60) e = dif(Math.atan2(meio(p.z - Math.cos(v.psi) * 120) - p.x, Math.cos(v.psi) * 120) - v.psi) || e; const quer = Math.max(ay, alt), mira = alvo ? Math.abs(dif(Math.atan2(alvo.x - p.x, -(alvo.z - p.z)) - v.psi)) : 9;
  return { x: limitar(e * 1.9, -1, 1), y: limitar((quer - p.y) * 0.030 - v.teta * 0.5, -0.8, 1), asas: v.v < 44 ? 0.9 : 0, mergulho: 0, fogo: alvo && perto < 95 && mira < 0.34 ? 1 : 0, larg: meia(p.z) };
}

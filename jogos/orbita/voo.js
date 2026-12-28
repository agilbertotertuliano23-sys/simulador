// Voo no vácuo: a nave aponta para um lado e a inércia ainda leva para o outro; os propulsores corrigem aos poucos.
import * as T from 'three';
import { limitar, seguir } from '../../nucleo/util.js';
import { PONTOS, PORTAIS } from './percurso.js';

const ER = new T.Euler(0, 0, 0, 'YXZ');
export class Voo {
  constructor() { this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.q = new T.Quaternion(); this.dir = new T.Vector3(0, 0, -1); this.reiniciar(new T.Vector3(), 0, 0); }
  reiniciar(p, psi, teta, V = 70) { this.pos.copy(p); Object.assign(this, { psi, teta, phi: 0, V, wx: 0, wy: 0, giro: 0, forca: 0.5 }); this._eixo(); this.vel.copy(this.dir).multiplyScalar(V); }
  _eixo() { const c = Math.cos(this.teta); this.dir.set(Math.sin(this.psi) * c, Math.sin(this.teta), -Math.cos(this.psi) * c); this.q.setFromEuler(ER.set(this.teta, -this.psi, -this.phi)); }
  /** c = {x, y, turbo, freia, giro}: y positivo sobe. */
  passo(dt, c) {
    this.wx = seguir(this.wx, c.x * 1.12, 5, dt); this.wy = seguir(this.wy, c.y * 0.95, 5, dt); this.psi += this.wx * dt; this.teta = limitar(this.teta + this.wy * dt, -1.3, 1.3); if (Math.abs(c.y) < 0.05) this.teta = seguir(this.teta, 0, 0.12, dt);
    this.giro = seguir(this.giro, c.giro || 0, 4, dt); this.phi = seguir(this.phi, this.wx * 0.78 + this.giro * 1.75, 4.5, dt);
    const alvo = c.freia ? 30 : c.turbo ? 158 : 82; this.forca = seguir(this.forca, c.freia ? 0.08 : c.turbo ? 1 : 0.45, 5, dt); this.V = seguir(this.V, alvo, c.turbo ? 1.3 : 1.0, dt); this._eixo();
    const k = 1 - Math.exp(-2.3 * dt); this.vel.x += (this.dir.x * this.V - this.vel.x) * k; this.vel.y += (this.dir.y * this.V - this.vel.y) * k; this.vel.z += (this.dir.z * this.V - this.vel.z) * k; this.pos.addScaledVector(this.vel, dt);
  }
}
const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3();
/** Piloto: mira o portal da vez pela trilha e desvia do que está no caminho. */
export function piloto(v, prox, cinturao) {
  const alvo = PORTAIS[Math.min(prox, PORTAIS.length - 1)]; let i0 = v._i || 0, m = 1e9; for (let i = Math.max(0, i0 - 12); i < Math.min(PONTOS.length, i0 + 30); i++) { const d = PONTOS[i].distanceToSquared(v.pos); if (d < m) { m = d; v._i = i; } } if (m > 90000) { m = 1e9; PONTOS.forEach((p, i) => { const d = p.distanceToSquared(v.pos); if (d < m) { m = d; v._i = i; } }); }
  A.copy(PONTOS[Math.min(PONTOS.length - 1, v._i + 4)]); if (alvo.distanceTo(v.pos) < 130 && alvo.z < v.pos.z) A.lerp(alvo, 0.75); D.copy(v.vel).normalize(); let tiro = false;
  for (const dz of [0, -160]) for (const o of cinturao.perto(v.pos.z + dz)) { if (!o.vivo) continue; B.set(o.x, o.y, o.z).sub(v.pos); const f = B.dot(D); if (f < -o.r || f > 170) continue; B.addScaledVector(D, -f); const l = B.length(), r = o.r * 1.12 + 7; if (l < 7 + o.r && o.r < 14) tiro = true; if (l < r) A.addScaledVector(B, -(r - l) / Math.max(l, 0.5) * (1.3 - f / 170) * 1.6); }
  D.copy(A).sub(v.pos); const psi = Math.atan2(D.x, -D.z), teta = Math.atan2(D.y, Math.hypot(D.x, D.z)), e = Math.atan2(Math.sin(psi - v.psi), Math.cos(psi - v.psi)); return { x: limitar(e * 3.2 - v.wx * 0.35, -1, 1), y: limitar((teta - v.teta) * 3.2 - v.wy * 0.3, -1, 1), turbo: false, freia: Math.abs(e) > 0.9, tiro };
}

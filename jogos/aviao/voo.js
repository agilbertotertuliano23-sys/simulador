// Física de voo. Assistido: o avião segura altitude e nivela sozinho. Realista: sustentação, arrasto, estol e deriva.
import * as T from 'three';
import { limitar, seguir } from '../../nucleo/util.js';
const G = 9.81, eu = new T.Euler(0, 0, 0, 'YXZ'), qi = new T.Quaternion(), v = new T.Vector3(), f = new T.Vector3();

export class Voo {
  constructor() { this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.q = new T.Quaternion(); this.w = new T.Vector3(); this.realista = false; this.reiniciar(0, 62, 0); }
  reiniciar(x, y, z) {
    this.pos.set(x, y, z); this.psi = 0; this.teta = 0; this.phi = 0; this.wphi = 0; this.V = 74; this.g = 1; this.lado = 1; this.faca = 0; this.acel = 0.6; this.estol = false;
    this.vel.set(0, 0, -this.V); this.q.identity(); this.w.set(0, 0, 0);
  }
  /** c = {x, y, faca, turbo, freio} */
  passo(dt, c) {
    this.acel = seguir(this.acel, c.turbo ? 1 : c.freio ? 0.15 : 0.6, 2.5, dt);
    if (this.realista) this._real(dt, c); else this._assistido(dt, c);
  }
  _assistido(dt, c) {
    if (Math.abs(c.x) > 0.3 && !c.faca) this.lado = Math.sign(c.x);
    this.faca = seguir(this.faca, c.faca ? 1 : 0, 7, dt);
    const alvo = c.faca ? this.lado * Math.PI / 2 : c.x * 1.18;
    this.wphi = limitar(this.wphi + ((alvo - this.phi) * 30 - this.wphi * 9.5) * dt, -4.6, 4.6); this.phi += this.wphi * dt;
    const curva = Math.tan(limitar(this.phi, -1.2, 1.2)) * G / this.V * 1.75 * (1 - this.faca) + c.x * 0.42 * this.faca;
    this.psi += curva * dt; this.teta = seguir(this.teta, c.y * 0.58 - this.faca * 0.018, 2.6, dt);
    this.V = seguir(this.V, 52 + this.acel * 38 - Math.sin(this.teta) * 16, 0.9, dt);
    v.set(Math.sin(this.psi) * Math.cos(this.teta), Math.sin(this.teta), -Math.cos(this.psi) * Math.cos(this.teta)); this.vel.copy(v).multiplyScalar(this.V);
    this.pos.addScaledVector(this.vel, dt);
    this.g = seguir(this.g, Math.hypot(Math.cos(this.teta), curva * this.V / G) + c.y * 0.9, 5, dt);
    const alfa = 0.035 * this.g * (1 - this.faca);
    this.q.setFromEuler(eu.set(this.teta + alfa, -this.psi, -this.phi, 'YXZ')); this.q.multiply(qi.setFromEuler(eu.set(this.faca * 0.03, 0, 0, 'YXZ')));
  }
  _real(dt, c) {
    const M = 820, S = 10.7, rho = 1.1; qi.copy(this.q).invert(); v.copy(this.vel).applyQuaternion(qi);
    const fr = Math.max(-v.z, 1), al = Math.atan2(-v.y, fr), be = Math.atan2(v.x, fr), V = this.vel.length(), Q = 0.5 * rho * V * V * S;
    const lim = 0.3; this.estol = Math.abs(al) > lim;
    const cl = (Math.abs(al) < lim ? 5.3 * al : Math.sign(al) * 5.3 * lim * Math.max(0.35, 1 - (Math.abs(al) - lim) * 2.6)) + 0.12, cd = 0.034 + 0.062 * cl * cl + Math.max(0, Math.abs(al) - lim) * 1.6, cy = -1.5 * be;
    const L = Q * cl, D = Q * cd, Y = Q * cy, E = Math.min(7200, 235000 / Math.max(V, 20)) * (0.1 + this.acel);
    f.set(Y, L * Math.cos(al), -E + D - L * Math.sin(al)).applyQuaternion(this.q).divideScalar(M); f.y -= G;
    this.g = seguir(this.g, L / (M * G), 8, dt); this.vel.addScaledVector(f, dt); this.pos.addScaledVector(this.vel, dt);
    const efi = limitar(V / 60, 0.15, 1.15), arf = c.y * 1.55 * efi - al * 1.1 + 0.02, rol = -((c.faca ? limitar((this.lado * Math.PI / 2 - this.phi) * 1.4, -1, 1) : c.x) * 4.2 * efi), gui = -(c.leme || 0) * 0.7 * efi - be * 1.7;
    this.w.x = seguir(this.w.x, arf, 7, dt); this.w.z = seguir(this.w.z, rol, 9, dt); this.w.y = seguir(this.w.y, gui, 4, dt);
    qi.setFromEuler(eu.set(this.w.x * dt, this.w.y * dt, this.w.z * dt, 'XYZ')); this.q.multiply(qi).normalize();
    eu.setFromQuaternion(this.q, 'YXZ'); this.psi = -eu.y; this.teta = Math.asin(limitar(this.vel.y / Math.max(V, 1), -1, 1)); this.phi = -eu.z; this.V = V;
    if (Math.abs(c.x) > 0.3) this.lado = Math.sign(c.x);
    this.faca = Math.abs(Math.sin(this.phi)) > 0.94 ? 1 : 0;
  }
}

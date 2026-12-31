// O navio em rota: mantém o rumo, desvia do gelo que o vigia enxerga e, se bater, afunda de proa.
import * as T from 'three';
import { limitar, suave } from '../../nucleo/util.js';
import { geoNavio, geoBote } from './navio-forma.js';
import { materialNavio } from './pintura.js';

export const VEL = 11.5, INICIO = 260; // 22,4 nós
export class Navio {
  constructor(u) {
    this.mat = materialNavio(u); this.obj = new T.Group(); this.obj.rotation.order = 'YXZ'; this.obj.add(new T.Mesh(geoNavio(), this.mat)); this.botes = new T.InstancedMesh(geoBote(), this.mat, 14); this.botes.frustumCulled = false; this.grupo = new T.Group(); this.grupo.add(this.obj, this.botes); this.p = new T.Vector3(); this.reiniciar();
  }
  reiniciar(z = INICIO) { Object.assign(this, { x: 0, z, psi: 0, rumo: 0, vel: VEL, batida: null, tB: 0, desce: 0, incl: 0 }); this.botes.visible = false; this.mat.uniforms.uLuzes.value = 1; }
  /** gelo: lista de blocos da rota. Devolve o bloco atingido, uma vez. */
  passo(dt, t, gelo) {
    if (this.batida) { this.tB += dt; this.vel = Math.max(0, this.vel - dt * 0.8); const k = this.tB; this.incl = -0.055 * suave(2, 16, k) - 0.10 * suave(14, 27, k) - 0.62 * suave(27, 40, k); this.desce = 5 * suave(2, 16, k) + 16 * suave(15, 30, k) + 175 * suave(33, 52, k) ** 1.4; this.mat.uniforms.uLuzes.value = k > 34 ? 0 : k > 32.5 ? (Math.sin(k * 40) > 0 ? 1 : 0.1) : 1; }
    else {
      let xA = 0; for (const b of gelo) { const d = this.z - b.z; if (b.visto >= 1 && d > -(b.r + 150) && d < 640) { b.lado ??= Math.abs(this.x - b.x) > 6 ? Math.sign(this.x - b.x) : (b.i % 2 ? 1 : -1); xA = b.x + b.lado * (b.r * 1.1 + 48); break; } } const alvo = limitar((xA - this.x) / 210, -0.27, 0.27); this.rumo += limitar(alvo - this.rumo, -0.026 * dt, 0.026 * dt); this.psi = this.rumo;
      for (const b of gelo) for (let l = -130; l <= 130; l += 20) { const x = this.x + Math.sin(this.psi) * l, z = this.z - Math.cos(this.psi) * l; if (!b.bateu && Math.hypot(x - b.x, (z - b.z) / 0.86) < b.r * 0.98 + (Math.abs(l) > 90 ? 4 : 12)) { b.bateu = true; this.batida = b; return b; } } }
    this.x += Math.sin(this.psi) * this.vel * dt; this.z -= Math.cos(this.psi) * this.vel * dt; return null;
  }
  desenhar(t) {
    const o = this.obj; o.position.set(this.x, Math.sin(t * 0.32) * 0.12 - this.desce, this.z); o.rotation.set(this.incl + Math.sin(t * 0.4) * 0.0009, -this.psi, this.batida ? 0.05 * suave(3, 20, this.tB) : 0); this.botes.visible = !!this.batida && this.tB > 6; if (this.botes.visible) { const m = new T.Object3D(); for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, k = suave(6 + i * 1.3, 20 + i * 1.3, this.tB), a = this.psi; const lx = s * (18 + k * (40 + i * 7)), lz = -60 + i * 11; m.position.set(this.x + Math.cos(a) * lx - Math.sin(a) * lz, 0.05 + Math.sin(t * 0.9 + i) * 0.1 - (k <= 0 ? 60 : 0), this.z + Math.sin(a) * lx + Math.cos(a) * lz); m.rotation.set(0, i * 1.3, 0); m.updateMatrix(); this.botes.setMatrixAt(i, m.matrix); } this.botes.instanceMatrix.needsUpdate = true; } }
}

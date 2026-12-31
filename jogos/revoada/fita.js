// Tira de pano presa ao corpo: segue o movimento, é empurrada pelo vento e não entra no chão.
import * as T from 'three';
import { tinta } from './materiais.js';

const a = new T.Vector3(), lado = new T.Vector3(), q = new T.Quaternion(), e = new T.Vector3(), d = new T.Vector3(), nn = new T.Vector3();

export class Fita {
  /** larguras: meia largura em cada ponto; preso: Object3D; local: posição no osso; queda: direção de repouso no osso. */
  constructor({ preso, local, larguras, comprimento, cor, camada, queda = [0, -0.4, -1], leve = 0.5, giro = 0 }) {
    this.preso = preso; this.local = new T.Vector3(...local); this.queda = new T.Vector3(...queda).normalize(); this.leve = leve; this.giro = giro;
    this.n = larguras.length; this.larg = larguras; this.passo = comprimento / (this.n - 1);
    this.p = Array.from({ length: this.n }, () => new T.Vector3()); this.v = Array.from({ length: this.n }, () => new T.Vector3()); this.solto = true;
    const g = this.geo = new T.BufferGeometry(), I = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.n * 6), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n * 6), 3));
    for (let i = 0; i < this.n - 1; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    g.setIndex(I);
    this.malha = new T.Mesh(g, tinta({ cor, lados: T.DoubleSide, borda: 0.1 })); this.malha.frustumCulled = false; this.malha.castShadow = true; this.malha.layers.set(camada);
  }
  reiniciar() { this.solto = true; }
  passar(dt, tempo) {
    this.preso.updateWorldMatrix(true, false); a.copy(this.local).applyMatrix4(this.preso.matrixWorld); this.preso.getWorldQuaternion(q);
    lado.set(Math.cos(this.giro), Math.sin(this.giro), 0).applyQuaternion(q); d.copy(this.queda).applyQuaternion(q);
    if (this.solto || a.distanceToSquared(this.p[0]) > 16) { this.p.forEach((p, i) => { p.copy(a).addScaledVector(d, this.passo * i); this.v[i].set(0, 0, 0); }); this.solto = false; }
    const passos = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), h = Math.min(dt, 0.05) / passos;
    const de = this.p[0].clone();
    for (let s = 1; s <= passos; s++) {
      this.p[0].lerpVectors(de, a, s / passos);
      for (let i = 1; i < this.n; i++) {
        const p = this.p[i], v = this.v[i], w = i / this.n;
        v.y -= 9 * (1 - this.leve) * h; v.x += (0.9 + Math.sin(tempo * 3.1 + i * 0.7)) * 1.5 * w * h * this.leve; v.z += Math.cos(tempo * 2.3 + i * 0.9) * 1.6 * w * h;
        v.addScaledVector(d, 5 * (1 - w) * h); v.multiplyScalar(Math.exp(-4.5 * h)); e.copy(p); p.addScaledVector(v, h);
        d.normalize(); const an = this.p[i - 1]; nn.subVectors(p, an); const l = nn.length() || 1e-5; p.copy(an).addScaledVector(nn, this.passo / l);
        if (p.y < 0.04) p.y = 0.04;
        v.subVectors(p, e).divideScalar(h); const m = v.length(); if (m > 14) v.multiplyScalar(14 / m);
      }
    }
    const P = this.geo.attributes.position, Nn = this.geo.attributes.normal;
    for (let i = 0; i < this.n; i++) {
      nn.subVectors(this.p[Math.min(this.n - 1, i + 1)], this.p[Math.max(0, i - 1)]).normalize(); e.copy(lado).addScaledVector(nn, -lado.dot(nn)); if (e.lengthSq() < 1e-4) e.set(1, 0, 0); e.normalize();
      const p = this.p[i], w = this.larg[i]; P.setXYZ(i * 2, p.x - e.x * w, p.y - e.y * w, p.z - e.z * w); P.setXYZ(i * 2 + 1, p.x + e.x * w, p.y + e.y * w, p.z + e.z * w);
      nn.cross(e); if (nn.y < 0) nn.negate(); Nn.setXYZ(i * 2, nn.x, nn.y, nn.z); Nn.setXYZ(i * 2 + 1, nn.x, nn.y, nn.z);
    }
    P.needsUpdate = Nn.needsUpdate = true;
  }
}

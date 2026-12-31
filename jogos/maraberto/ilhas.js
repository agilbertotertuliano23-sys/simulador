// Ilhas de pedra no horizonte, vistas da praia antes de o mar abrir.
import * as T from 'three';
import { pedra } from '../../nucleo/formas.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { sorteio } from '../../nucleo/ruido.js';
import { suave } from '../../nucleo/util.js';
import { NIVEL } from './fenda.js';

export function criarIlhas(amb) {
  const mat = materialTerreno(amb, { rochaA: 0x2b2822, rochaB: 0x8a8068, gramaA: 0x1d3312, gramaB: 0x4f7a2a, escala: 0.6, ambForca: 1.6, agua: NIVEL }), obj = new T.Group(), r = sorteio(8), g = pedra(21, 3, { planos: 12, rugas: 0.14, detalhe: 5 }), p = g.attributes.position, w = g.attributes.peso; for (let i = 0; i < p.count; i++) w.setXYZW(i, suave(0.1, 0.5, p.getY(i)), 0, 0, 0);
  const n = 16, m = new T.InstancedMesh(g, mat, n), o = new T.Object3D(); g.setAttribute('luzI', new T.InstancedBufferAttribute(new Float32Array(n * 2).fill(1), 2)); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 3.4 + (r() - 0.5) * 0.12, d = 620 + r() * 1300, R = 26 + r() * 62; const x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d; if (Math.abs(x) < 150 && z < -900) o.position.set(x + 260 * Math.sign(x || 1), NIVEL - R * 0.2, z); else o.position.set(x + Math.sign(x) * 140, NIVEL - R * 0.2, z); o.rotation.set(0, r() * 6.28, 0); o.scale.set(R, R * (0.55 + r() * 0.6), R * 0.8); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; obj.add(m); return obj;
}

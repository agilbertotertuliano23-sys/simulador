// O trigal: tufos que balançam ao vento, abrem caminho para quem passa e caem quando a lâmina corta.
import * as T from 'three';
import { tinta, sorte } from './materiais.js';
import { AREAS } from './constantes.js';
import { CLAREIRAS, caminho } from './chao.js';

const TALHAO = 8, VOLTA = 22; // s até o trigo cortado crescer de novo
export const temTrigo = (x, z) => { const a = AREAS.trigal; if (x < a.x0 + 0.5 || x > a.x1 - 0.5 || z < a.z0 + 0.5 || z > a.z1 - 0.5 || Math.abs(x - caminho(z)) < 1.9) return false; return CLAREIRAS.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r + 0.1); };

function tufo() {
  const P = [], N = [], C = [], I = [], s = sorte(5), baixo = new T.Color('#a8812f'), meio = new T.Color('#d9ab42'), ponta = new T.Color('#f6d678');
  const v = (x, y, z, c) => { P.push(x, y, z); N.push(0, 0.92, 0.38); C.push(c.r, c.g, c.b); return P.length / 3 - 1; };
  for (let k = 0; k < 5; k++) {
    const a = k * 1.257 + s(), r = 0.06 + 0.13 * s(), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.44 + 0.2 * s(), ix = Math.cos(a) * 0.07, iz = Math.sin(a) * 0.07, w = 0.013, b = a + 0.8, dx = Math.cos(b), dz = Math.sin(b);
    const p = [v(x - dx * w, 0, z - dz * w, baixo), v(x + dx * w, 0, z + dz * w, baixo), v(x + ix - dx * w, h, z + iz - dz * w, meio), v(x + ix + dx * w, h, z + iz + dz * w, meio)]; I.push(p[0], p[1], p[2], p[1], p[3], p[2]);
    for (const q of [b, b + 1.57]) { const ex = Math.cos(q) * 0.034, ez = Math.sin(q) * 0.034, X = x + ix, Z = z + iz, e = [v(X, h - 0.03, Z, meio), v(X - ex, h + 0.07, Z - ez, meio), v(X + ex, h + 0.07, Z + ez, ponta), v(X + ix * 0.4, h + 0.2, Z + iz * 0.4, ponta)]; I.push(e[0], e[2], e[1], e[1], e[2], e[3]); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

export class Trigal {
  constructor(cena, densidade = 3.6) {
    const s = sorte(21), a = AREAS.trigal, base = tufo(), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); this.talhoes = []; this.cortados = [];
    this.mat = tinta({ vertices: true, lados: T.DoubleSide, borda: 0, recorte: 0.5, chave: 'trigo', cabeca: 'attribute float aCorte;', mover: `
      vec4 pe = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float alt = smoothstep(0., .75, position.y); alt *= alt;
      float onda = sin(uTempo * 1.8 + pe.x * .32 + pe.z * .21) * .6 + sin(uTempo * 3.3 + pe.x * .9 - pe.z * .5) * .25; vec2 emp = vec2(.1 + onda * .2, onda * .07);
      for (int i = 0; i < 10; i++) { vec2 d = pe.xz - uRastro[i].xy; float l = length(d); emp += d / (l + .08) * uRastro[i].w * (1. - smoothstep(0., uRastro[i].z, l)); }
      transformed.y *= mix(1., .2, aCorte); transformed.xz *= mix(1., 1.25, aCorte);
      transformed += transpose(mat3(instanceMatrix)) * vec3(emp.x, -.5 * dot(emp, emp), emp.y) * alt * (1. - aCorte);` });
    for (let x = a.x0; x < a.x1; x += TALHAO) for (let z = a.z0; z < a.z1; z += TALHAO) {
      const pts = []; for (let k = 0; k < TALHAO * TALHAO * densidade; k++) { const px = x + s() * TALHAO, pz = z + s() * TALHAO; if (temTrigo(px, pz)) pts.push([px, pz, s(), s()]); }
      if (!pts.length) continue; const g = base.clone(), corte = new T.InstancedBufferAttribute(new Float32Array(pts.length), 1); g.setAttribute('aCorte', corte);
      const m = new T.InstancedMesh(g, this.mat, pts.length);
      pts.forEach(([px, pz, r, t], i) => { const k = 0.92 + 0.38 * t; m.setMatrixAt(i, M.compose(new T.Vector3(px, 0, pz), q.setFromEuler(e.set(0, r * 6.28, 0)), new T.Vector3(k, k, k))); });
      m.receiveShadow = true; m.computeBoundingSphere(); cena.add(m); this.talhoes.push({ m, corte, pts, x, z });
    }
    this.total = this.talhoes.reduce((n, t) => n + t.pts.length, 0);
  }
  /** Corta o setor do golpe; devolve os pontos cortados para soltar palha. */
  cortar(x, z, rumo, alcance, abertura) {
    const caidos = [];
    for (const t of this.talhoes) {
      if (x + alcance < t.x || x - alcance > t.x + TALHAO || z + alcance < t.z || z - alcance > t.z + TALHAO) continue; let mudou = false;
      t.pts.forEach(([px, pz], i) => { if (t.corte.array[i] > 0) return; const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d > alcance) return; const a = Math.atan2(dx, dz) - rumo; if (d > 0.5 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > abertura / 2) return; t.corte.array[i] = 1; mudou = true; caidos.push([px, pz]); this.cortados.push({ t, i, falta: VOLTA + Math.random() * 6 }); });
      if (mudou) t.corte.needsUpdate = true;
    }
    return caidos;
  }
  passar(dt) {
    if (!this.cortados.length) return;
    for (const c of this.cortados) { c.falta -= dt; if (c.falta < 1) { c.t.corte.array[c.i] = Math.max(0, c.falta); c.t.corte.needsUpdate = true; } }
    this.cortados = this.cortados.filter((c) => c.falta > 0);
  }
  reiniciar() { this.cortados = []; this.talhoes.forEach((t) => { t.corte.array.fill(0); t.corte.needsUpdate = true; }); }
}

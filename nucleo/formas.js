// Formas naturais prontas para o material de terreno (trazem peso e luz).
import * as T from 'three';
import { cristas, sorteio } from './ruido.js';

/** Bloco facetado de raio ~1, cortado por planos ao acaso. canal: 0 grama, 1 neve, 2 lava, 3 gelo. */
export function pedra(semente, canal = 1, { planos = 26, rugas = 0.16, forca = 1, detalhe = 5 } = {}) {
  const g = new T.IcosahedronGeometry(1, detalhe), p = g.attributes.position, n = p.count, s = sorteio(Math.round(semente * 97) + 3), cortes = [];
  for (let i = 0; i < planos; i++) { const y = s() * 2 - 1, a = s() * 6.283, r = Math.sqrt(1 - y * y); cortes.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.62 + s() * 0.34]); }
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let d = 1.25;
    for (const [a, b, c, h] of cortes) { const k = a * x + b * y + c * z; if (k > 0.05) d = Math.min(d, h / k); }
    d *= 1 - rugas + cristas(x * 2.3 + semente, y * 2.3, z * 2.3, 3) * rugas * 1.6; p.setXYZ(i, x * d, y * d * 1.1, z * d);
  }
  const m = soldar(g); m.computeVertexNormals(); const q = m.attributes.position.count;
  m.setAttribute('peso', new T.BufferAttribute(new Float32Array(q * 4).map((_, i) => (i % 4 === canal ? forca : 0)), 4)); m.setAttribute('luz', new T.BufferAttribute(new Float32Array(q * 2).fill(1), 2));
  return m;
}
/** Une vértices repetidos do icosaedro para a normal ficar contínua. */
function soldar(g) {
  const p = g.attributes.position, mapa = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; let j = mapa.get(k); if (j === undefined) { j = pos.length / 3; mapa.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(j); }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); r.setIndex(idx); return r;
}
/** Montanha de raio 1 e altura ~1. */
export function pico(sem, canal = 1, malha = 44) {
  const g = new T.PlaneGeometry(2, 2, malha, malha); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.max(0, 1 - r); p.setY(i, a ** 1.25 * (0.72 + cristas(x * 1.7 + sem, z * 1.7, sem, 5) * 0.5) - 0.12); }
  g.computeVertexNormals();
  g.setAttribute('peso', new T.BufferAttribute(new Float32Array(p.count * 4).map((_, i) => (i % 4 === canal ? 1 : 0)), 4)); g.setAttribute('luz', new T.BufferAttribute(new Float32Array(p.count * 2).fill(1), 2));
  return g;
}

/** Arco de rocha entre dois pontos. Devolve a geometria e as esferas de colisão. */
export function arco({ x, z, vao, alt, raio, prof = 1, base = -8, semente = 1, canal = 0, extra = 0 }) {
  const N = 46, M = 20, pos = [], idx = [], esferas = [];
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI, c = Math.cos(a), s = Math.sin(a), cx = x + c * vao, cy = base + s ** 0.8 * (alt - base), gros = raio * (1.45 - 0.45 * s);
    for (let j = 0; j <= M; j++) {
      const b = j % M / M * Math.PI * 2, r = gros * (0.74 + cristas(cx * 0.05 + semente, cy * 0.045, Math.cos(b) * 1.1 + Math.sin(b) * 2.3, 3) * 0.55);
      pos.push(cx + c * Math.cos(b) * r, cy + s * Math.cos(b) * r, z + Math.sin(b) * r * prof);
    }
    esferas.push({ x: cx, y: cy, z, r: gros * 0.88 });
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1; idx.push(a, b, c, b, c + 1, c); }
  const g = new T.BufferGeometry(), n = pos.length / 3, w = new Float32Array(n * 4), l = new Float32Array(n * 2);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  for (let i = 0; i < n; i++) { w[i * 4 + canal] = 1; if (extra) w[i * 4 + 1] = extra; const y = g.attributes.normal.getY(i); l[i * 2] = y > -0.1 ? 1 : 0; l[i * 2 + 1] = 0.45 + 0.4 * Math.max(0, y); }
  g.setAttribute('peso', new T.BufferAttribute(w, 4)); g.setAttribute('luz', new T.BufferAttribute(l, 2));
  return { geo: g, esferas };
}

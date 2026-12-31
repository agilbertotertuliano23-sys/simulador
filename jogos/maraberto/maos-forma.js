// Mão direita e antebraço: dedos em -Z, dorso em +Y, punho na origem. A esquerda é o espelho.
import * as T from 'three';
import { suave } from '../../nucleo/util.js';
import { ESCALA, JUNTAS, LUZ, OSSO, PESO, POS, TRI } from './maos-dados.js';

/** Juntas de cada dedo: base, duas dobras e ponta. */
export { JUNTAS };
const ler = (t) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };

/** Uma volta de subdivisão de Loop: `v` tem `k` números por vértice, os três primeiros são a posição. */
function alisar(v, k, I) {
  const n = v.length / k, meio = new Map(), A = [], viz = Array.from({ length: n }, () => []), beira = Array.from({ length: n }, () => []);
  for (let t = 0; t < I.length; t += 3) for (let j = 0; j < 3; j++) { const a = I[t + j], b = I[t + (j + 1) % 3], c = I[t + (j + 2) % 3], q = a < b ? a * n + b : b * n + a; let e = meio.get(q); if (e === undefined) { e = A.length; meio.set(q, e); A.push([a, b, c, -1]); } else A[e][3] = c; }
  for (const [a, b, , d] of A) { viz[a].push(b); viz[b].push(a); if (d < 0) { beira[a].push(b); beira[b].push(a); } }
  const s = new Float32Array((n + A.length) * k), J = [];
  for (let i = 0; i < n; i++) { const L = beira[i].length === 2 ? beira[i] : viz[i], m = L.length, w = beira[i].length === 2 ? 0.125 : m === 3 ? 0.1875 : 3 / (8 * m); for (let c = 0; c < k; c++) { let r = v[i * k + c] * (1 - m * w); for (const o of L) r += v[o * k + c] * w; s[i * k + c] = r; } }
  A.forEach(([a, b, c, d], e) => { for (let q = 0; q < k; q++) s[(n + e) * k + q] = d < 0 ? (v[a * k + q] + v[b * k + q]) / 2 : (v[a * k + q] + v[b * k + q]) * 0.375 + (v[c * k + q] + v[d * k + q]) * 0.125; });
  const em = (a, b) => n + meio.get(a < b ? a * n + b : b * n + a); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], x = em(a, b), y = em(b, c), z = em(c, a); J.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  return [s, J];
}

/** Referencial da unha de cada dedo: início, direção, lado e altura. */
const quadro = JUNTAS.map((J, k) => { const a = new T.Vector3(...J[2]), p = new T.Vector3(...J[3]), d = p.clone().sub(k ? a : new T.Vector3(...J[1])).normalize(), u = k ? new T.Vector3(0, 1, 0) : new T.Vector3(-0.62, 0.74, -0.1); u.addScaledVector(d, -u.dot(d)).normalize(); return { p, d, u, s: d.clone().cross(u) }; });

export function geoMao() {
  const pos = new Int16Array(ler(POS).buffer), osso = ler(OSSO), peso = ler(PESO), luz = ler(LUZ), n0 = luz.length, k = 21; let v = new Float32Array(n0 * k), I = Array.from(new Uint16Array(ler(TRI).buffer));
  for (let i = 0; i < n0; i++) { for (let c = 0; c < 3; c++) v[i * k + c] = pos[i * 3 + c] / 32767 * ESCALA; v[i * k + 3] = luz[i] / 255; for (let c = 0; c < 4; c++) v[i * k + 4 + osso[i * 4 + c]] += peso[i * 4 + c] / 255; }
  [v, I] = alisar(v, k, I);
  const n = v.length / k, P = new Float32Array(n * 3), U = new Float32Array(n * 2), M = new Float32Array(n * 2), W = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), g = new T.BufferGeometry(), q = new T.Vector3();
  for (let i = 0; i < n; i++) P.set(v.subarray(i * k, i * k + 3), i * 3); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array;
  for (let i = 0; i < n; i++) {
    const w = []; for (let o = 0; o < 17; o++) w.push([o, v[i * k + 4 + o]]); const dedo = w.slice(2).reduce((a, b) => (b[1] > a[1] ? b : a)); w.sort((a, b) => b[1] - a[1]); const s = w.slice(0, 4).reduce((a, b) => a + b[1], 0) || 1; for (let c = 0; c < 4; c++) { si[i * 4 + c] = w[c][0]; sw[i * 4 + c] = w[c][1] / s; }
    // posição ao longo do dedo (0 na base, 3 na ponta) e o quanto a face olha para o dorso
    const [x, y, z] = P.subarray(i * 3, i * 3 + 3), f = Math.floor((dedo[0] - 2) / 3), J = JUNTAS[f]; let m = -1, melhor = 1; for (let t = 0; t < 3; t++) { const a = J[t], b = J[t + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), hh = Math.min(t < 2 ? 1 : 2, Math.max(t ? 0 : -0.3, h)), d = Math.hypot(x - a[0] - bx * hh, y - a[1] - by * hh, z - a[2] - bz * hh); if (d < melhor) { melhor = d; m = t + hh; } }
    const F = quadro[f]; M[i * 2] = dedo[1] > 0.05 ? m : -1; M[i * 2 + 1] = Math.max(0, N[i * 3] * F.u.x + N[i * 3 + 1] * F.u.y + N[i * 3 + 2] * F.u.z); q.set(x, y, z).sub(F.p); W[i * 3] = dedo[1] > 0.3 ? q.dot(F.d) : -1; W[i * 3 + 1] = q.dot(F.s); if (!f && dedo[1] > 0.05) M[i * 2] = Math.max(-0.3, 3 + Math.min(0, q.dot(F.d)) / 0.030); W[i * 3 + 2] = M[i * 2 + 1]; U[i * 2 + 1] = suave(0.05, 0.95, v[i * k + 3]);
  }
  g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('dobra', new T.BufferAttribute(M, 2)); g.setAttribute('unha', new T.BufferAttribute(W, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); return g;
}

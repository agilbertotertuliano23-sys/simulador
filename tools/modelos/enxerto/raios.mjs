// Raios curtos em paralelo: a árvore é montada uma vez e dividida entre os núcleos por memória compartilhada.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import os from 'node:os';

const compart = (T, a) => { const s = new T(new SharedArrayBuffer(a.length * T.BYTES_PER_ELEMENT)); s.set(a); return s; };
export function montar(tri) {
  const n = tri.length / 9, ord = Uint32Array.from({ length: n }, (_, i) => i), c = [0, 1, 2].map((e) => Float32Array.from({ length: n }, (_, i) => (tri[i * 9 + e] + tri[i * 9 + 3 + e] + tri[i * 9 + 6 + e]) / 3)), cx = [], inf = [];
  const fazer = (a, q) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], id = inf.length / 3; for (let i = a; i < a + q; i++) { const o = ord[i] * 9; for (let k = 0; k < 9; k++) { const e = k % 3, v = tri[o + k]; if (v < b[e]) b[e] = v; if (v > b[e + 3]) b[e + 3] = v; } } cx.push(...b); inf.push(a, 0, 0);
    if (q <= 5) { inf[id * 3 + 1] = q; return id; } const l = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], e = l[0] > l[1] ? (l[0] > l[2] ? 0 : 2) : l[1] > l[2] ? 1 : 2, k = c[e]; ord.subarray(a, a + q).sort((x, y) => k[x] - k[y]); const m = q >> 1; fazer(a, m); inf[id * 3] = e; inf[id * 3 + 2] = fazer(a + m, q - m); return id; }; fazer(0, n);
  return { cx: compart(Float32Array, cx), inf: compart(Int32Array, inf), ord: compart(Uint32Array, ord), t: compart(Float32Array, tri) };
}
const pilha = new Int32Array(128);
function raio({ cx, inf, ord, t }, ox, oy, oz, dx, dy, dz, max) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, sg = [dx, dy, dz]; let s = 0, m = max; pilha[s++] = 0;
  while (s) {
    const id = pilha[--s], c = id * 6, ax = (cx[c] - ox) * ix, bx = (cx[c + 3] - ox) * ix, ay = (cx[c + 1] - oy) * iy, by = (cx[c + 4] - oy) * iy, az = (cx[c + 2] - oz) * iz, bz = (cx[c + 5] - oz) * iz;
    const lo = Math.max(ax < bx ? ax : bx, ay < by ? ay : by, az < bz ? az : bz, 0), hi = Math.min(ax > bx ? ax : bx, ay > by ? ay : by, az > bz ? az : bz); if (hi < lo || lo > m) continue;
    const n = inf[id * 3 + 1]; if (!n) { const d = inf[id * 3 + 2]; if (sg[inf[id * 3]] > 0) { pilha[s++] = d; pilha[s++] = id + 1; } else { pilha[s++] = id + 1; pilha[s++] = d; } continue; }
    for (let i = inf[id * 3], f = i + n; i < f; i++) { const o = ord[i] * 9, vx = t[o], vy = t[o + 1], vz = t[o + 2], e1x = t[o + 3] - vx, e1y = t[o + 4] - vy, e1z = t[o + 5] - vz, e2x = t[o + 6] - vx, e2y = t[o + 7] - vy, e2z = t[o + 8] - vz, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-15 && det > -1e-15) continue; const q = 1 / det, tx = ox - vx, ty = oy - vy, tz = oz - vz, u = (tx * px + ty * py + tz * pz) * q; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * q; if (v < 0 || u + v > 1) continue; const h = (e2x * qx + e2y * qy + e2z * qz) * q; if (h > 1e-5 && h < m) m = h; }
  } return m;
}
function trecho({ arv, P, N, ao, borda, a, b, raios, alcance }) {
  const dirs = Array.from({ length: raios }, (_, i) => { const u = (i + 0.5) / raios, g = i * 2.399963, r = Math.sqrt(u); return [Math.cos(g) * r, Math.sin(g) * r, Math.sqrt(1 - u)]; });
  for (let i = a; i < b; i++) { const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], s = nz >= 0 ? 1 : -1, w0 = -1 / (s + nz), w1 = nx * ny * w0, ux = 1 + s * nx * nx * w0, uy = s * w1, uz = -s * nx, vy = s + ny * ny * w0; let so = 0, fi = 0, nf = 0;
    for (let k = 0; k < raios; k++) { const [p, q, w] = dirs[k], h = raio(arv, x + nx * 2e-4, y + ny * 2e-4, z + nz * 2e-4, ux * p + w1 * q + nx * w, uy * p + vy * q + ny * w, uz * p - ny * q + nz * w, alcance); so += h >= alcance ? 1 : (h / alcance) ** 0.6; if (k % 3 === 0) { nf++; fi += raio(arv, x - nx * 1e-4, y - ny * 1e-4, z - nz * 1e-4, ux * p + w1 * q - nx * w, uy * p + vy * q - ny * w, uz * p - ny * q - nz * w, 0.004) / 0.004; } }
    ao[i] = so / raios; borda[i] = 1 - fi / nf; }
}
if (!isMainThread && workerData?.enxerto) { trecho(workerData.enxerto); parentPort.postMessage(1); }
export async function lancar(arv, m, op) {
  const n = m.P.length / 3, P = compart(Float32Array, m.P), N = compart(Float32Array, m.N), ao = compart(Float32Array, new Float32Array(n)), borda = compart(Float32Array, new Float32Array(n)), nu = n < 4000 ? 1 : Math.max(1, Math.min(6, os.cpus().length - 2));
  const cada = Math.ceil(n / nu), base = { arv, P, N, ao, borda, ...op }; if (nu === 1) trecho({ ...base, a: 0, b: n }); else await Promise.all(Array.from({ length: nu }, (_, i) => new Promise((ok, ruim) => { const w = new Worker(new URL(import.meta.url), { workerData: { enxerto: { ...base, a: i * cada, b: Math.min(n, (i + 1) * cada) } } }); w.on('message', ok); w.on('error', ruim); })));
  m.ao = Float32Array.from(ao); m.borda = Float32Array.from(borda);
}

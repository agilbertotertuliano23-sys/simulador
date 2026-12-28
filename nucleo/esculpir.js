// Escultura por campo de distância: funde volumes com curvas suaves, escava aberturas e devolve a malha pronta.
import * as T from 'three';

/** União suave: k é o raio do filete entre as duas peças. */
export const une = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Escava b de dentro de a, com a borda arredondada em k. */
export const tira = (a, b, k) => -une(-a, b, k);
export const elipsoide = (x, y, z, rx, ry, rz) => { const k = Math.hypot(x / rx, y / ry, z / rz); return (k - 1) * Math.min(rx, ry, rz); };
/** Cápsula de raio variável entre dois pontos; achata = quanto o eixo y conta a mais. */
export function capsula(x, y, z, a, b, ra, rb, achata = 1) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), r = ra + (rb - ra) * h;
  return (Math.hypot(px - bx * h, (py - by * h) * achata, pz - bz * h) - r) / Math.max(1, achata);
}
export const caixaR = (x, y, z, lx, ly, lz, r) => { const a = Math.abs(x) - lx + r, b = Math.abs(y) - ly + r, c = Math.abs(z) - lz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };

/** Curva suave por linhas [k, v1, v2, ...]: devolve f(k, coluna). Guardada em tabela para ser rápida. */
export function curva(linhas, n = 160) {
  const K = linhas.map((l) => l[0]), C = linhas[0].length - 1, k0 = K[0], k1 = K[K.length - 1], T_ = new Float64Array((n + 1) * C);
  for (let i = 0; i <= n; i++) {
    const k = k0 + (k1 - k0) * i / n; let j = 0; while (j < K.length - 2 && k > K[j + 1]) j++;
    const h = K[j + 1] - K[j], t = (k - K[j]) / h, t2 = t * t, t3 = t2 * t;
    for (let c = 0; c < C; c++) {
      const v = (q) => linhas[Math.min(K.length - 1, Math.max(0, q))][c + 1], s = (q) => (q <= 0 ? (v(1) - v(0)) / (K[1] - K[0]) : q >= K.length - 1 ? (v(q) - v(q - 1)) / (K[q] - K[q - 1]) : (() => { const a = (v(q) - v(q - 1)) / (K[q] - K[q - 1]), b = (v(q + 1) - v(q)) / (K[q + 1] - K[q]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); })());
      T_[i * C + c] = (2 * t3 - 3 * t2 + 1) * v(j) + (t3 - 2 * t2 + t) * h * s(j) + (3 * t2 - 2 * t3) * v(j + 1) + (t3 - t2) * h * s(j + 1);
    }
  }
  return (k, c = 0) => { const u = Math.min(n, Math.max(0, (k - k0) / (k1 - k0) * n)), i = Math.min(n - 1, u | 0), f = u - i; return T_[i * C + c] * (1 - f) + T_[(i + 1) * C + c] * f; };
}

/**
 * Malha de um campo f(x, y, z) simétrico em x (f recebe x >= 0). Calcula só o lado direito e espelha.
 * uv(x, y, z) opcional grava duas marcas por vértice.
 */
export function malhar(f, { min, max, cel, uv = null, B = 6 }) {
  const X0 = -cel / 2, nx = Math.ceil((max[0] - X0) / cel) + 1, ny = Math.ceil((max[1] - min[1]) / cel) + 1, nz = Math.ceil((max[2] - min[2]) / cel) + 1;
  const V = new Float32Array(nx * ny * nz), at = (i, j, k) => (i * ny + j) * nz + k, F = (x, y, z) => f(Math.abs(x), y, z), raio = cel * B * 0.87 * 1.5;
  for (let bi = 0; bi < nx; bi += B) for (let bj = 0; bj < ny; bj += B) for (let bk = 0; bk < nz; bk += B) {
    const c = F(X0 + (bi + B / 2) * cel, min[1] + (bj + B / 2) * cel, min[2] + (bk + B / 2) * cel), longe = Math.abs(c) > raio;
    for (let i = bi; i < Math.min(nx, bi + B); i++) for (let j = bj; j < Math.min(ny, bj + B); j++) { const x = X0 + i * cel, y = min[1] + j * cel; for (let k = bk; k < Math.min(nz, bk + B); k++) V[at(i, j, k)] = longe ? c : F(x, y, min[2] + k * cel); }
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], U = [], lado = [], e = cel * 0.35;
  const grad = (p) => { const [x, y, z] = p; return [F(x + e, y, z) - F(x - e, y, z), F(x, y + e, z) - F(x, y - e, z), F(x, y, z + e) - F(x, y, z - e)].map((v) => v / (2 * e)); };
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    let m = 0; const v = []; for (let q = 0; q < 8; q++) { const d = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const r = q | b; if ((v[q] < 0) !== (v[r] < 0)) { const t = v[q] / (v[q] - v[r]); sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); n++; } }
    let p = [X0 + (i + sx / n) * cel, min[1] + (j + sy / n) * cel, min[2] + (k + sz / n) * cel], g;
    for (let r = 0; r < 2; r++) { g = grad(p); const d = F(...p), l2 = Math.max(0.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2), w = Math.max(-cel * 0.6, Math.min(cel * 0.6, d)) / l2; p = [p[0] - g[0] * w, p[1] - g[1] * w, p[2] - g[2] * w]; }
    if (i === 0) p[0] = 0; g = grad(p); if (i === 0) g[0] = 0; const l = Math.hypot(...g) || 1;
    id[at(i, j, k)] = P.length / 3; P.push(...p); N.push(g[0] / l, g[1] / l, g[2] / l); if (uv) U.push(...uv(Math.abs(p[0]), p[1], p[2])); lado.push(i);
  }
  const I = [], quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let i = 0; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const o = V[at(i, j, k)] < 0;
    if (o !== (V[at(i + 1, j, k)] < 0)) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
    if (i > 0 && o !== (V[at(i, j + 1, k)] < 0)) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
    if (i > 0 && o !== (V[at(i, j, k + 1)] < 0)) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
  }
  const base = P.length / 3, esp = new Int32Array(base); // espelho: a coluna do meio é compartilhada
  for (let q = 0; q < base; q++) { if (lado[q] === 0) { esp[q] = q; continue; } esp[q] = P.length / 3; P.push(-P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); N.push(-N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); if (uv) U.push(U[q * 2], U[q * 2 + 1]); }
  for (let q = 0, n = I.length; q < n; q += 3) I.push(esp[I[q]], esp[I[q + 2]], esp[I[q + 1]]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv ? U : new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}

/** Altura da superfície do campo na vertical de (x, z), vindo de cima. */
export function pousar(f, x, z, alto = 3, baixo = -3) { let y = alto; for (let i = 0; i < 120 && y > baixo; i++) { const d = f(Math.abs(x), y, z); if (d < 0.001) return y; y -= Math.max(0.002, d * 0.7); } return y; }

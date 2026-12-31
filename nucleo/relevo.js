// Relevo em grade: uma função de altura vira malha em blocos (com sombra assada) e textura de profundidade para a água.
import * as T from 'three';

/**
 * altura(x, z) em metros; peso(x, y, z, ny) → [grama, neve, lava, gelo].
 * Devolve { obj, mapa } — mapa: altura em R (float), para o shader da água.
 */
export function criarRelevo({ altura, peso = () => [1, 0, 0, 0], material, x0, z0, larg, prof, cel = 4, bloco = 40, sol, minimo = -1e9, textura = 0 }) {
  const nx = Math.round(larg / cel) + 1, nz = Math.round(prof / cel) + 1, H = new Float32Array(nx * nz); let topo = -1e9;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const h = H[j * nx + i] = altura(x0 + i * cel, z0 + j * cel); if (h > topo) topo = h; }
  const em = (i, j) => H[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  // sombra do sol: anda na direção da luz enquanto algo ainda puder tapar
  const luz = new Float32Array(nx * nz * 2), hx = sol ? Math.hypot(sol.x, sol.z) : 1, sx = sol ? sol.x / hx : 0, sz = sol ? sol.z / hx : 0, inc = sol ? sol.y / hx : 1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const h = em(i, j) + 0.6; let l = 1; if (sol) for (let d = 1.5; d < 260; d *= 1.16) { const y = h + d * cel * inc; if (y > topo) break; const q = em(Math.round(i + sx * d), Math.round(j + sz * d)); l = Math.min(l, (y - q) / (d * cel * 0.09) + 0.5); if (l <= 0) { l = 0; break; } }
    let f = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let m = 0; for (const d of [2, 5, 11]) m = Math.max(m, (em(i + a * d, j + b * d) - h) / (d * cel)); f += Math.atan(m) / 1.571; } luz[(j * nx + i) * 2] = l; luz[(j * nx + i) * 2 + 1] = Math.max(0.25, 1 - f / 4 * 1.1);
  }
  const obj = new T.Group();
  for (let bj = 0; bj < nz - 1; bj += bloco) for (let bi = 0; bi < nx - 1; bi += bloco) {
    const w = Math.min(bloco, nx - 1 - bi), h = Math.min(bloco, nz - 1 - bj), n = (w + 1) * (h + 1), p = new Float32Array(n * 3), N = new Float32Array(n * 3), P = new Float32Array(n * 4), L = new Float32Array(n * 2), cx = x0 + (bi + w / 2) * cel, cz = z0 + (bj + h / 2) * cel; let mx = -1e9;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const o = j * (w + 1) + i, a = bi + i, b = bj + j, y = em(a, b); mx = Math.max(mx, y); p[o * 3] = (i - w / 2) * cel; p[o * 3 + 1] = y; p[o * 3 + 2] = (j - h / 2) * cel; const gx = em(a - 1, b) - em(a + 1, b), gz = em(a, b - 1) - em(a, b + 1), m = Math.hypot(gx, 2 * cel, gz); N[o * 3] = gx / m; N[o * 3 + 1] = 2 * cel / m; N[o * 3 + 2] = gz / m; P.set(peso(x0 + a * cel, y, z0 + b * cel, 2 * cel / m), o * 4); L[o * 2] = luz[(b * nx + a) * 2]; L[o * 2 + 1] = luz[(b * nx + a) * 2 + 1]; }
    if (mx < minimo) continue; const idx = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('peso', new T.BufferAttribute(P, 4)); g.setAttribute('luz', new T.BufferAttribute(L, 2)); g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(idx, 1) : new T.Uint16BufferAttribute(idx, 1));
    const m = new T.Mesh(g, material); m.position.set(cx, 0, cz); obj.add(m);
  }
  let mapa = null; if (textura) { const L = textura, half = new Uint16Array(L * L); for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) half[j * L + i] = T.DataUtils.toHalfFloat(Math.max(-600, Math.min(600, altura(x0 + (i + 0.5) / L * larg, z0 + (j + 0.5) / L * prof)))); mapa = new T.DataTexture(half, L, L, T.RedFormat, T.HalfFloatType); mapa.minFilter = mapa.magFilter = T.LinearFilter; mapa.needsUpdate = true; }
  /** Altura da própria malha (interpolada na grade): barata, para colisão. */
  const chao = (x, z) => { const u = (x - x0) / cel, v = (z - z0) / cel, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (em(i, j) * (1 - f) + em(i + 1, j) * f) * (1 - g) + (em(i, j + 1) * (1 - f) + em(i + 1, j + 1) * f) * g; };
  const sombra = (x, z) => { const i = Math.min(nx - 1, Math.max(0, Math.round((x - x0) / cel))), j = Math.min(nz - 1, Math.max(0, Math.round((z - z0) / cel))); return luz[(j * nx + i) * 2]; };
  return { obj, mapa, chao, sombra };
}

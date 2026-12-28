// Terreno em faixa: uma sequência de perfis transversais ao longo do percurso (p cresce, z = -p).
// O mesmo dado gera a malha, a sombra assada e a colisão, então o que se vê é o que se bate.
import * as T from 'three';

export class Faixa {
  /** perfil(p, X, Y, peso, k0) preenche `colunas` pontos da esquerda para a direita. */
  constructor({ p0, p1, passo, colunas, perfil, solDir, celula = 5, trecho = 32 }) {
    const L = Math.floor((p1 - p0) / passo) + 1, C = colunas;
    Object.assign(this, { p0, p1, passo, L, C, trecho });
    this.X = new Float32Array(L * C); this.Y = new Float32Array(L * C); this.peso = new Float32Array(L * C * 4);
    const lx = new Float32Array(C), ly = new Float32Array(C), lw = new Float32Array(C * 4);
    for (let r = 0; r < L; r++) {
      lw.fill(0); perfil(p0 + r * passo, lx, ly, lw);
      this.X.set(lx, r * C); this.Y.set(ly, r * C); this.peso.set(lw, r * C * 4);
    }
    this._normais(); this._raster(celula); this._luz(solDir);
    this._a = new Float32Array(C); this._b = new Float32Array(C);
  }

  _normais() {
    const { X, Y, L, C, passo } = this, N = this.N = new Float32Array(L * C * 3);
    for (let r = 0; r < L; r++) for (let k = 0; k < C; k++) {
      const i = r * C + k, e = r * C + Math.max(k - 1, 0), d = r * C + Math.min(k + 1, C - 1);
      const t = Math.max(r - 1, 0) * C + k, f = Math.min(r + 1, L - 1) * C + k, dz = -passo * (Math.min(r + 1, L - 1) - Math.max(r - 1, 0));
      const ax = X[d] - X[e], ay = Y[d] - Y[e], bx = X[f] - X[t], by = Y[f] - Y[t];
      const nx = ay * dz, ny = -ax * dz, nz = ax * by - ay * bx, m = Math.hypot(nx, ny, nz) || 1;
      N[i * 3] = nx / m; N[i * 3 + 1] = ny / m; N[i * 3 + 2] = nz / m;
    }
  }

  /** Mapa de alturas em grade regular, usado para projetar a sombra do sol. */
  _raster(cel) {
    let x0 = 1e9, x1 = -1e9;
    for (const x of this.X) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    const nx = Math.ceil((x1 - x0) / cel) + 1, nz = Math.ceil((this.p1 - this.p0) / cel) + 1, H = new Float32Array(nx * nz).fill(-1e4);
    for (let j = 0; j < nz; j++) {
      const r = Math.min(this.L - 1, Math.round(j * cel / this.passo)), b = r * this.C;
      for (let k = 0; k < this.C - 1; k++) {
        const xa = this.X[b + k], xb = this.X[b + k + 1], n = Math.max(1, Math.ceil(Math.abs(xb - xa) / cel));
        for (let s = 0; s <= n; s++) {
          const f = s / n, i = Math.round((xa + (xb - xa) * f - x0) / cel), y = this.Y[b + k] + (this.Y[b + k + 1] - this.Y[b + k]) * f;
          if (i >= 0 && i < nx && y > H[j * nx + i]) H[j * nx + i] = y;
        }
      }
    }
    this.H = H; this.hx = nx; this.hz = nz; this.x0 = x0; this.cel = cel;
  }
  alturaRaster(x, z) {
    const i = Math.round((x - this.x0) / this.cel), j = Math.round((-z - this.p0) / this.cel);
    return i < 0 || j < 0 || i >= this.hx || j >= this.hz ? -1e4 : this.H[j * this.hx + i];
  }
  /** 0 = sombra, 1 = sol pleno. */
  sol(x, y, z, d) {
    let luz = 1;
    for (let t = this.cel * 1.6; t < 900; t *= 1.22) {
      const h = this.alturaRaster(x + d.x * t, z + d.z * t);
      luz = Math.min(luz, (y + d.y * t - h) / (t * 0.07) + 0.5);
      if (luz <= 0) return 0;
    }
    return Math.min(1, luz);
  }
  _luz(d) {
    const { X, Y, N, L, C, p0, passo } = this, S = this.S = new Float32Array(L * C * 2);
    for (let r = 0; r < L; r++) for (let k = 0; k < C; k++) {
      const i = r * C + k, x = X[i] + N[i * 3] * 2, y = Y[i] + N[i * 3 + 1] * 2, z = -(p0 + r * passo) + N[i * 3 + 2] * 2;
      S[i * 2] = this.sol(x, y, z, d);
      let fech = 0; // quanto do céu está tapado: 8 direções curtas
      for (let a = 0; a < 8; a++) {
        const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785);
        let m = 0;
        for (let t = 8; t < 130; t *= 2.2) m = Math.max(m, (this.alturaRaster(x + cx * t, z + cz * t) - y) / t);
        fech += Math.atan(m) / 1.571;
      }
      S[i * 2 + 1] = Math.max(0.24, 1 - fech / 8 * 0.95);
    }
  }

  malha(material) {
    const { X, Y, N, S, peso, L, C, p0, passo, trecho } = this, grupo = new T.Group();
    const idx = [];
    for (let r = 0; r < trecho; r++) for (let k = 0; k < C - 1; k++) { const a = r * C + k, b = a + 1, c = a + C, d = c + 1; idx.push(a, b, c, b, d, c); }
    const cheio = new T.BufferAttribute(new Uint16Array(idx), 1);
    for (let r0 = 0; r0 < L - 1; r0 += trecho) {
      const n = Math.min(trecho, L - 1 - r0) + 1, pos = new Float32Array(n * C * 3);
      for (let r = 0; r < n; r++) for (let k = 0; k < C; k++) { const i = (r0 + r) * C + k, o = (r * C + k) * 3; pos[o] = X[i]; pos[o + 1] = Y[i]; pos[o + 2] = -(p0 + (r0 + r) * passo); }
      // centro do trecho na posição da malha: o Three ordena da frente para trás e a rocha escondida nem é sombreada
      const meio = Math.floor(n / 2) * C + (C >> 1), cx = pos[meio * 3], cz = pos[meio * 3 + 2]; for (let i = 0; i < pos.length; i += 3) { pos[i] -= cx; pos[i + 2] -= cz; }
      const g = new T.BufferGeometry(), a = r0 * C, b = (r0 + n) * C;
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(N.slice(a * 3, b * 3), 3));
      g.setAttribute('peso', new T.BufferAttribute(peso.slice(a * 4, b * 4), 4));
      g.setAttribute('luz', new T.BufferAttribute(S.slice(a * 2, b * 2), 2));
      g.setIndex(n === trecho + 1 ? cheio : new T.BufferAttribute(new Uint16Array(idx.slice(0, (n - 1) * (C - 1) * 6)), 1));
      const m = new T.Mesh(g, material); m.position.set(cx, 0, cz); grupo.add(m);
    }
    return grupo;
  }

  /** Corte transversal interpolado em p. */
  _corte(p) {
    const f = Math.min(Math.max((p - this.p0) / this.passo, 0), this.L - 1.001), r = Math.floor(f), t = f - r, C = this.C, i = r * C;
    for (let k = 0; k < C; k++) { this._a[k] = this.X[i + k] + (this.X[i + C + k] - this.X[i + k]) * t; this._b[k] = this.Y[i + k] + (this.Y[i + C + k] - this.Y[i + k]) * t; }
  }
  /** Consulta de colisão: está dentro da rocha? Qual a distância e para que lado sair? */
  consulta(x, y, z, saida = {}) {
    if (-z < this.p0 || -z > this.p1) { saida.dentro = false; saida.dist = 1e3; saida.nx = 0; saida.ny = 1; return saida; }
    this._corte(-z);
    const A = this._a, B = this._b; let d2 = 1e12, cx = 0, cy = 0, cruz = 0;
    for (let k = 0; k < this.C - 1; k++) {
      const ax = A[k], ay = B[k], bx = A[k + 1] - ax, by = B[k + 1] - ay;
      const t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by + 1e-9)));
      const qx = ax + bx * t - x, qy = ay + by * t - y, q = qx * qx + qy * qy;
      if (q < d2) { d2 = q; cx = qx; cy = qy; }
      if ((ax <= x) !== (A[k + 1] <= x) && ay + by * ((x - ax) / bx) < y) cruz++;
    }
    const m = Math.sqrt(d2) || 1e-6;
    saida.dentro = cruz % 2 === 0; saida.dist = saida.dentro ? -m : m;
    const s = saida.dentro ? 1 : -1; saida.nx = cx / m * s; saida.ny = cy / m * s;
    return saida;
  }
  /** Altura do chão mais alto abaixo de y nesse x. */
  chao(x, z, y = 1e9) {
    this._corte(-z);
    let h = -1e4;
    for (let k = 0; k < this.C - 1; k++) {
      const a = this._a[k], b = this._a[k + 1];
      if ((a <= x) !== (b <= x)) { const v = this._b[k] + (this._b[k + 1] - this._b[k]) * ((x - a) / (b - a)); if (v < y && v > h) h = v; }
    }
    return h;
  }
}

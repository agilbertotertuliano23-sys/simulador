// "Assa" desenhos em pixel: pequenos volumes vistos de cima, com luz em quatro tons, contorno e uma folha única de textura.

const TILT = 0.92, UP = [0, Math.sin(TILT), Math.cos(TILT)], FR = [0, Math.cos(TILT), -Math.sin(TILT)], LUZ = (() => { const v = [-0.52, 0.34, 0.78], l = Math.hypot(...v); return v.map((q) => q / l); })();
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const bola = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const ovo = (x, y, z, cx, cy, cz, a, b, c) => { const u = (x - cx) / a, v = (y - cy) / b, w = (z - cz) / c, k = Math.hypot(u, v, w); return (k - 1) * Math.min(a, b, c); };
export const cano = (x, y, z, a, b, ra, rb = ra) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * h, y - a[1] - dy * h, z - a[2] - dz * h) - ra - (rb - ra) * h; };

export class Folha {
  constructor(l = 512) { this.l = l; this.px = new Uint8Array(l * l * 4); this.x = 0; this.y = 0; this.alt = 0; }
  vaga(w, h) { if (this.x + w + 1 > this.l) { this.x = 0; this.y += this.alt + 1; this.alt = 0; } const r = { x: this.x, y: this.y, w, h }; this.x += w + 1; this.alt = Math.max(this.alt, h); if (this.y + h > this.l) throw new Error('folha cheia'); return r; }
  por(r, x, y, c, a = 255) { if (x < 0 || y < 0 || x >= r.w || y >= r.h) return; const k = ((r.y + y) * this.l + r.x + x) * 4; this.px[k] = c[0]; this.px[k + 1] = c[1]; this.px[k + 2] = c[2]; this.px[k + 3] = a; }
  tem(r, x, y) { return x >= 0 && y >= 0 && x < r.w && y < r.h && this.px[((r.y + y) * this.l + r.x + x) * 4 + 3] > 0; }
  /** Contorno escuro em volta do que já foi pintado. */
  contornar(r, cor) { const l = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (!this.tem(r, x, y) && (this.tem(r, x - 1, y) || this.tem(r, x + 1, y) || this.tem(r, x, y - 1) || this.tem(r, x, y + 1))) l.push([x, y]); for (const [x, y] of l) this.por(r, x, y, cor); }
  /** Volume: `f(x,y,z)` devolve [distância, material]; `paleta[material]` tem quatro tons do escuro ao claro. `pe` = altura do chão no desenho. */
  volume(w, h, pe, f, paleta, { contorno = '#0b0a10', ruido = null } = {}) {
    const r = this.vaga(w, h), P = paleta.map((l) => l.map(hex));
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const u = px + 0.5 - w / 2, v = py + 0.5 - pe; let t = 0, x = 0, y = 0, z = 0, q = null, bateu = false;
      const ox = u, oy = UP[1] * v - FR[1] * 46, oz = UP[2] * v - FR[2] * 46;
      for (let i = 0; i < 44 && t < 92; i++) { x = ox; y = oy + FR[1] * t; z = oz + FR[2] * t; q = f(x, y, z); if (q[0] < 0.06) { bateu = true; break; } t += q[0] * 0.92; }
      if (!bateu || z < -0.6) continue; const m = q[1], e = 0.35, d0 = q[0], nx = f(x + e, y, z)[0] - d0, ny = f(x, y + e, z)[0] - d0, nz = f(x, y, z + e)[0] - d0, l = Math.hypot(nx, ny, nz) || 1, s = (nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]) / l, k = s * 0.5 + 0.5 + (ruido ? ruido(x, y, z) : 0) + ((px + py) % 2 ? 0.025 : -0.025);
      this.por(r, px, py, P[m][k > 0.86 ? 3 : k > 0.64 ? 2 : k > 0.36 ? 1 : 0]);
    }
    if (contorno) this.contornar(r, hex(contorno)); r.pe = pe; return r;
  }
}

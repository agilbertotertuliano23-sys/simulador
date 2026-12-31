// A vida em volta: cardumes que fogem das ondas, caranguejos, pegadas, gotas, sombras de gaivota e o fogo.
import { sorteio } from '../../nucleo/ruido.js';
import { limitar } from '../../nucleo/util.js';
import { FOGO } from './mapa.js';

export class Vida {
  constructor(mapa) {
    this.mapa = mapa; const r = this.r = sorteio(8); this.gotas = []; this.pegadas = []; this.gaivota = { t: 4, x: 0, y: 0, a: 0 }; this.cardumes = []; this.carangos = [];
    for (let i = 0; i < 900 && this.cardumes.length < 11; i++) { const x = 90 + r() * 844, y = 140 + r() * 780, h = mapa.altura(x, y); if (h < -0.5 && h > -1.7) this.cardumes.push({ x, y, a: r() * 6.28, v: 9, medo: 0, p: Array.from({ length: 7 }, () => ({ x: x + (r() - 0.5) * 22, y: y + (r() - 0.5) * 16, a: 0, dx: (r() - 0.5) * 26, dy: (r() - 0.5) * 18, s: r() })) }); }
    for (let i = 0; i < 3000 && this.carangos.length < 14; i++) { const x = 60 + r() * 900, y = 40 + r() * 900, h = mapa.altura(x, y); if (h > 0.08 && h < 1.1 && this.carangos.every((c) => Math.hypot(c.x - x, c.y - y) > 30)) this.carangos.push({ x, y, dx: 0, dy: 0, t: r() * 3, f: 0 }); }
  }
  gota(x, y, n, forca, cor = 0) { for (let i = 0; i < n && this.gotas.length < 150; i++) { const a = this.r() * 6.283, v = (0.3 + this.r()) * forca; this.gotas.push({ x, y, z: 1, vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v * 0.5, vz: forca * (0.7 + this.r() * 0.9), t: 0.9, cor }); } }
  pisar(x, y, a, lado) { this.pegadas.push({ x: x - Math.sin(a) * 2.6 * lado, y: y + Math.cos(a) * 2.0 * lado, a, t: 0 }); if (this.pegadas.length > 110) this.pegadas.shift(); }
  atualizar(dt, t, nivel, jog, cam) {
    const M = this.mapa, r = this.r; for (const g of this.gotas) { g.t -= dt; g.vz -= 150 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.cor) { g.vz += 172 * dt; } if (g.z < 0) g.t = 0; } this.gotas = this.gotas.filter((g) => g.t > 0); for (const p of this.pegadas) { p.t += dt; if (nivel + 0.02 > M.altura(p.x, p.y)) p.t += dt * 14; } this.pegadas = this.pegadas.filter((p) => p.t < 30);
    if (Math.hypot(jog.x - FOGO.x, jog.y - FOGO.y) < 260 && r() < dt * 9) this.gotas.push({ x: FOGO.x + (r() - 0.5) * 8, y: FOGO.y, z: 9, vx: (r() - 0.5) * 10, vy: 0, vz: 16 + r() * 16, t: 0.7 + r() * 0.8, cor: 1 });
    for (const c of this.cardumes) { const dj = Math.hypot(jog.x - c.x, jog.y - c.y); if (dj < 62 && jog.anda && !c.medo) { c.medo = 1.6; c.a = Math.atan2(c.y - jog.y, c.x - jog.x) + (r() - 0.5); } c.medo = Math.max(0, c.medo - dt); c.a += (r() - 0.5) * 2.2 * dt; c.v += ((c.medo ? 62 : 8) - c.v) * 3 * dt; const nx = c.x + Math.cos(c.a) * c.v * dt, ny = c.y + Math.sin(c.a) * c.v * dt, d = nivel - M.altura(nx, ny); if (d < 0.35 || d > 2.4) c.a += 2.6 * dt + (d < 0.2 ? 0.4 : 0); else { c.x = nx; c.y = ny; } for (const p of c.p) { const ax = c.x + p.dx - p.x, ay = c.y + p.dy - p.y, l = Math.hypot(ax, ay), v = limitar(l * 1.7, 2, 70); if (l > 0.5) { p.x += ax / l * v * dt; p.y += ay / l * v * dt; const q = l > 5 ? Math.atan2(ay, ax) : c.a; p.a += Math.atan2(Math.sin(q - p.a), Math.cos(q - p.a)) * Math.min(1, 7 * dt); } if (r() < dt * 0.4) { p.dx = (r() - 0.5) * 28; p.dy = (r() - 0.5) * 20; } } }
    for (const c of this.carangos) { c.t -= dt; const dj = Math.hypot(jog.x - c.x, jog.y - c.y); if (dj < 34) { const l = dj || 1, s = c.x > jog.x ? 1 : -1; c.dx = (s * 0.86 + (c.x - jog.x) / l * 0.3) * 44; c.dy = (c.y - jog.y) / l * 16; c.t = 0.5; } else if (c.t < 0) { const anda = r() < 0.45; c.dx = anda ? (r() < 0.5 ? -1 : 1) * 13 : 0; c.dy = anda ? (r() - 0.5) * 5 : 0; c.t = 0.6 + r() * 2.2; } const nx = c.x + c.dx * dt, ny = c.y + c.dy * dt, h = M.altura(nx, ny); if (h > nivel - 0.10 && h < 1.4 && M.livre(nx, ny, 3)) { c.x = nx; c.y = ny; c.f += Math.hypot(c.dx, c.dy) * dt * 0.22; } else { c.dx *= -1; } }
    const g = this.gaivota; g.t -= dt; if (g.t < 0) { g.t = 9 + r() * 9; g.a = r() < 0.5 ? 0.35 : 2.8; g.x = cam.x - Math.cos(g.a) * 260; g.y = cam.y - Math.sin(g.a) * 190 + (r() - 0.5) * 90; g.s = r(); } g.x += Math.cos(g.a) * 78 * dt; g.y += Math.sin(g.a) * 78 * dt;
  }
  pintar(tela, folha, t, nivel, dia) {
    const { marcas, desenhos, gotas } = tela, M = this.mapa; for (const p of this.pegadas) if (tela.ve(p.x, p.y)) marcas.por(1, p.x, p.y, 1.9, 1.2, p.a, 0.42 * Math.min(1, (30 - p.t) / 12)); for (const c of this.cardumes) if (tela.ve(c.x, c.y, 60)) for (const p of c.p) marcas.por(2, p.x, p.y, 4.4, 2.0, p.a, 0.78, p.s); if (dia > 0.15 && this.gaivota.t < 20) marcas.por(3, this.gaivota.x, this.gaivota.y, 8, 13, this.gaivota.a, 0.26 * dia, this.gaivota.s);
    for (const c of this.carangos) if (tela.ve(c.x, c.y)) { const d = nivel - M.altura(c.x, c.y); marcas.por(0, c.x, c.y, 7, 3, 0, 0.22); desenhos.por(folha.caranguejo[Math.floor(c.f) % 2], c.x, c.y, { sub: Math.max(0, Math.round(d * 9)) }); } for (const g of this.gotas) gotas.por(4, g.x, g.y + g.z * 0.8, g.t > 0.35 && !g.cor ? 1 : 0.5, 1, 0, Math.min(1, g.t * 3), g.cor);
  }
}

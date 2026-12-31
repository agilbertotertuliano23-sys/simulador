// O barco no mar: flutua nos cinco pontos do casco, aderna, bate de proa, embarca água e pode virar.
import { limitar, seguir } from '../../nucleo/util.js';

const G = 9.81;
export class Barco {
  constructor(ondas, costa) { this.o = ondas; this.costa = costa; this.reiniciar(); }
  reiniciar(x = 0, z = 0, psi = 0) { Object.assign(this, { x, z, y: 0, psi, v: 0, l: 0, r: 0, arf: 0, rol: 0, vy: 0, va: 0, vr: 0, agua: 0, casco: 1, farol: false, batida: 0, pancada: 0, embarca: 0, ar: 0, virou: false, toque: 0, maxRol: 0 }); this.y = this.o.nivel(x, z); }
  /** Ponto do casco no mundo: a = para a proa, b = para boreste. */
  ponto(a, b) { const s = Math.sin(this.psi), c = Math.cos(this.psi); return [this.x + s * a + c * b, this.z - c * a + s * b]; }
  /** c = {x: leme, y: motor, bomba}. */
  passo(dt, c) {
    const o = this.o, h = (a, b) => { const p = this.ponto(a, b); return o.nivel(p[0], p[1]); }, hp = h(4.3, 0), hr = h(-3.9, 0), hb = h(0.2, -1.45), he = h(0.2, 1.45), hc = h(0.2, 0), media = (hp + hr + hb + he + hc) / 5; this.batida = this.pancada = this.embarca = 0; this.toque -= dt;
    // sobe e desce: empuxo quando a água alcança o casco, queda livre quando ela foge
    const alvo = media - this.agua * 0.62, ar = this.y - alvo; this.ar = Math.max(0, ar - 0.35); const ay = ar > 0.55 ? -G : -ar * 32 - this.vy * 7.6; const antes = this.vy; this.vy += ay * dt; this.y += this.vy * dt; if (this.y < alvo - 0.7) { this.y = alvo - 0.7; this.vy = Math.max(this.vy, 0); }
    // arfagem e balanço
    const A = Math.atan((hp - hr) / 8.2), B = Math.atan((hb - he) / 2.9), solto = ar > 0.55 ? 0.15 : 1, prende = 9.5 - this.agua * 6; this.va += ((A - this.arf) * 24 * solto - this.va * 6.6) * dt; this.vr += ((B * 1.12 - this.rol) * prende * solto - this.vr * (1.9 - this.agua * 0.9) + this.r * this.v * 0.16) * dt;
    // vagalhão de lado empurra o costado
    for (const v of o.vagas) { if (v.alt < 0.5) continue; const q = this.x * v.x + this.z * v.z - v.s, lado = v.x * Math.cos(this.psi) + v.z * Math.sin(this.psi); if (q > -5 && q < 8) { this.vr += lado * v.alt * 0.72 * dt * (1 + this.agua); this.l += lado * v.alt * 0.8 * dt; if (Math.abs(lado) > 0.45) this.agua += Math.abs(lado) * v.alt * 0.016 * dt; } }
    this.arf = limitar(this.arf + this.va * dt, -0.95, 0.95); this.rol += this.vr * dt; this.maxRol = Math.max(this.maxRol, Math.abs(this.rol)); if (Math.abs(this.rol) > 1.22) this.virou = true;
    // proa cavando: pancada proporcional à velocidade com que o casco encontra a água
    const encontro = -(antes + this.va * 4) + (hp > this.y + 0.2 ? 1.2 : 0); if (encontro > 2.6 && hp > this.y + 4.3 * Math.sin(this.arf) - 0.2 && this.toque < 0) { this.batida = encontro; this.toque = 0.7; this.v *= 0.90; }
    // água por cima da borda
    const bp = this.y + 4.4 * Math.sin(this.arf) + 1.75 * Math.cos(this.arf), bb = this.y + 1.62 * Math.sin(this.rol) + 1.05 * Math.cos(this.rol), be = this.y - 1.62 * Math.sin(this.rol) + 1.05 * Math.cos(this.rol), entra = Math.max(0, hp - bp) * 0.07 + (Math.max(0, hb - bb) + Math.max(0, he - be)) * 0.17; this.embarca = entra; this.agua += (entra + 0.0028 * this.o.mar.altura + (1 - this.casco) * 0.022 - (c.bomba ? 0.085 : 0)) * dt; this.agua = limitar(this.agua, 0, 1);
    // motor, arrasto e a ladeira da onda
    const f = 3.9 * limitar(c.y, -0.5, 1) * (c.bomba ? 0.55 : 1) * (1 - this.agua * 0.45) * (ar > 0.55 ? 0.1 : 1); this.v += (f - 0.0265 * this.v * Math.abs(this.v) - 0.055 * this.v - G * Math.sin(this.arf) * 0.42) * dt; this.v = limitar(this.v, -4, 15); this.l += (-this.l * 1.5 + G * Math.sin(B) * 0.22) * dt;
    const gira = limitar(c.x, -1, 1) * (0.10 + 0.050 * Math.min(9, Math.abs(this.v))) * (this.v < -0.3 ? -1 : 1) + (hb - he) * 0.018; this.r = seguir(this.r, gira, 2.2, dt); this.psi += this.r * dt;
    const s = Math.sin(this.psi), k = Math.cos(this.psi); this.x += (s * this.v + k * this.l) * dt; this.z += (-k * this.v + s * this.l) * dt; this.bater();
  }
  bater() {
    for (const [a, b] of [[4.4, 0], [1.5, 1.3], [1.5, -1.3], [-3.8, 0.9], [-3.8, -0.9]]) { const [x, z] = this.ponto(a, b); let nx = 0, nz = 0, fundo = 0; const t = this.costa.chao(x, z) + 0.9; if (t > 0) { const e = 5; nx = this.costa.chao(x - e, z) - this.costa.chao(x + e, z); nz = this.costa.chao(x, z - e) - this.costa.chao(x, z + e); fundo = Math.min(1.2, t * 0.5); } for (const s of this.costa.solidos) { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d < s.r) { nx = dx; nz = dz; fundo = s.r - d; break; } }
      if (fundo <= 0) continue; const m = Math.hypot(nx, nz) || 1; nx /= m; nz /= m; this.x += nx * fundo; this.z += nz * fundo; const s = Math.sin(this.psi), k = Math.cos(this.psi), vx = s * this.v + k * this.l, vz = -k * this.v + s * this.l, vn = -(vx * nx + vz * nz); if (vn > 0) { const wx = vx + nx * vn * 1.35, wz = vz + nz * vn * 1.35; this.v = (wx * s - wz * k) * 0.8; this.l = (wx * k + wz * s) * 0.8; this.r += (a > 0 ? 1 : -1) * limitar((nx * k + nz * s) * vn * 0.12, -0.5, 0.5); if (vn > 1.1) { this.pancada = Math.max(this.pancada, vn); this.casco = Math.max(0, this.casco - vn * vn * 0.0065 - 0.015); this.vr += (nx * k + nz * s) * vn * 0.10; } } }
  }
}
const dif = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Piloto: segue o canal pelas boias, põe a proa no vagalhão e encosta devagar no trapiche. */
export function piloto(b, alvo, meio, porto) {
  const chegando = b.z < porto.z + 170, frente = chegando ? 0 : 34; let ax, az; if (chegando) { ax = porto.x - 3; az = porto.z + 3; if (Math.abs(b.x - ax) > 6 && b.z > az + 45) az = b.z - 40; } else { az = b.z - frente; ax = meio(az); if (alvo && b.z - alvo.z < 60 && b.z > alvo.z + 4) { ax = alvo.x; az = alvo.z; } }
  let psi = Math.atan2(ax - b.x, -(az - b.z)), y = 1; for (const v of b.o.vagas) if (v.alvo > 1 && !v.passou) { const q = b.x * v.x + b.z * v.z - v.s; if (q > -4 && q < 75) { psi += limitar(dif(Math.atan2(-v.x, v.z) - psi), -0.62, 0.62) * 0.9; y = q < 22 ? 0.75 : 1; } }
  for (const s of b.costa.solidos) { const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz); if (d < 42 && d > 1 && !chegando) { const l = dif(Math.atan2(dx, -dz) - b.psi), folga = Math.asin(Math.min(1, (s.r + 5) / d)); if (Math.abs(l) < folga) psi = b.psi + l - Math.sign(l || 1) * folga * 1.15; } }
  const dp = Math.hypot(porto.x - b.x, porto.z - b.z); if (chegando) y = limitar((Math.min(9, 1.2 + Math.max(0, dp - 9) * 0.085) - b.v) * 0.9, -0.5, 1); return { x: limitar(dif(psi - b.psi) * 2.4 - b.r * 1.1, -1, 1), y, bomba: b.agua > 0.16 ? 1 : 0 };
}

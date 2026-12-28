// Voo da MANTA: ágil, com mar que segura, mergulho só na água e parede que empurra de volta.
import * as T from 'three';
import { limitar, seguir } from '../../nucleo/util.js';
import { linha, meio, relevo } from './percurso.js';
const eu = new T.Euler(0, 0, 0, 'YXZ');
//          metal        água         gelo         fogo
export const VELOC = [[158, 296], [148, 236], [146, 226], [176, 290]];

export class Voo {
  constructor(mundo) { this.mundo = mundo; this.pos = new T.Vector3(); this.vel = new T.Vector3(); this.q = new T.Quaternion(); this.f = {}; this.reiniciar(0); }
  reiniciar(p) { const l = linha(p); this.pos.set(l.x, l.y, -p); const m = linha(p + 30); this.psi = Math.atan2(m.x - l.x, 30); this.teta = 0; this.phi = 0; this.wphi = 0; this.V = 130; this.giro = 0; this.fundo = false; this.toque = 0; this.batida = null; this.rasante = 0; }
  /** c = {x, y, turbo, freio}; devolve em this.batida o que tocou. */
  passo(dt, c, elem, zonaCerta) {
    const { pos, mundo } = this, [cruz, max] = VELOC[elem], nivel = mundo.mar.nivel(pos.x, pos.z), sub = pos.y < nivel - 0.5;
    const vAlvo = (c.turbo ? max : c.freio ? cruz * 0.55 : cruz) * (zonaCerta ? 1 : 0.82) * (sub ? 0.84 : 1);
    this.V = seguir(this.V, vAlvo - Math.sin(this.teta) * 22, c.turbo ? 1.7 : 0.9, dt);
    const agil = 1.05 * limitar(170 / this.V, 0.72, 1.15), alvo = c.x * 1.12;
    this.wphi = limitar(this.wphi + ((alvo - this.phi) * 34 - this.wphi * 10) * dt, -5.5, 5.5); this.phi += this.wphi * dt;
    this.psi += (c.x * 0.35 + Math.sin(this.phi) * 0.65) * agil * dt; this.teta = seguir(this.teta, c.y * 0.62, 3.4, dt);
    // chão: sobe junto com o relevo antes de encostar
    const frente = 0.32 * this.V, ch = mundo.faixa.chao(pos.x + Math.sin(this.psi) * frente, pos.z - Math.cos(this.psi) * frente, pos.y + 60);
    const piso = elem === 1 ? ch + 4 : Math.max(ch + 5, -1e3); if (pos.y + Math.sin(this.teta) * frente < piso) this.teta = seguir(this.teta, limitar((piso - pos.y) / frente + 0.05, -0.2, 0.7), 7, dt);
    if (this.giro > 0) this.giro = Math.max(0, this.giro - dt * 1.7);
    this.vel.set(Math.sin(this.psi) * Math.cos(this.teta), Math.sin(this.teta), -Math.cos(this.psi) * Math.cos(this.teta)).multiplyScalar(this.V); pos.addScaledVector(this.vel, dt);
    this.batida = null; this.rasante = Math.max(0, 1 - Math.abs(pos.y - nivel) / 9);
    const estava = this.fundo; this.fundo = pos.y < nivel - 0.5;
    if (elem !== 1) { const m = nivel + 2.3; if (pos.y < m) { pos.y = seguir(pos.y, m, 14, dt); if (this.teta < 0) this.teta = seguir(this.teta, 0.05, 14, dt); } }
    this.cruzou = estava !== this.fundo ? (this.fundo ? -1 : 1) : 0;
    // paredes, chão e gelo: nariz, centro e pontas
    const c0 = Math.cos(this.psi), s0 = Math.sin(this.psi), cr = Math.cos(this.phi), sr = Math.sin(this.phi);
    for (const [dx, dz, r] of [[0, 0, 2.6], [0, -4, 1.4], [-4.6, 1, 1.0], [4.6, 1, 1.0]]) {
      const x = pos.x + dx * cr * c0 - dz * s0, y = pos.y - dx * sr + 0.3, z = pos.z + dx * cr * s0 + dz * c0, f = mundo.folga(x, y, z, this.f);
      if (f.dist < r) { this.batida = { gelo: f.gelo, forca: Math.min(1, (r - f.dist) / 3 + 0.2) }; if (f.gelo) { this.batida.x = x; break; } const e = Math.min(r - f.dist, 6); pos.x += f.nx * e; pos.y += f.ny * e; this.V *= 1 - 0.9 * dt; const n = Math.sign(f.nx) * Math.abs(f.nx); this.psi += n * 1.6 * dt; if (f.ny > 0.5) this.teta = Math.max(this.teta, 0.05); }
    }
    const p = -pos.z, w = relevo(p)[0] + 160, fora = pos.x - meio(p); if (Math.abs(fora) > w) { pos.x = meio(p) + Math.sign(fora) * w; } if (pos.y > 190) pos.y = seguir(pos.y, 190, 4, dt);
    this.psi = limitar(this.psi, -1.25, 1.25);
    this.q.setFromEuler(eu.set(this.teta * 0.85 + 0.03, -this.psi, -this.phi - (this.giro > 0 ? this.giroLado * Math.PI * 2 * (1 - this.giro) : 0), 'YXZ'));
  }
}
/** Piloto automático: persegue a linha dos portais. */
export function piloto(v, V) {
  const p = -v.pos.z, o = 0.42 * V, a = linha(p + o), psi = Math.atan2(a.x - v.pos.x, o);
  return { x: limitar((psi - v.psi) * 4.2, -1, 1), y: limitar(Math.atan2(a.y - v.pos.y, o) / 0.62, -1, 1), turbo: false, freio: false };
}

// Física do carro em coordenadas da pista (s = distância, x = lado): aderência por piso, transferência de peso, molas e giro do motor.
import { limitar, seguir } from '../../nucleo/util.js';

// piso: aderência relativa em [tarde, neve, noite de chuva, sol]
export const TIPOS = [
  { nome: 'Turbo', max: 83, acel: 9.6, ader: 1.18, piso: [1, 0.82, 0.95, 1], massa: 1640, altCg: 0.46, marchas: 7, corte: 7200, ganho: 1, larg: 0.95 },
  { nome: 'Lâmina', max: 95, acel: 11.2, ader: 1.34, piso: [1, 0.50, 0.80, 1], massa: 1480, altCg: 0.38, marchas: 7, corte: 8600, ganho: 1, larg: 1.02 },
  { nome: 'Bruta', max: 70, acel: 8.0, ader: 0.98, piso: [1, 1.55, 1.22, 1], massa: 2350, altCg: 0.72, marchas: 8, corte: 5600, ganho: 1, larg: 1.00, forte: true },
  { nome: 'Clássico', max: 76, acel: 7.8, ader: 1.02, piso: [1, 0.72, 0.84, 1], massa: 1120, altCg: 0.48, marchas: 5, corte: 6800, ganho: 2, larg: 0.86 },
];
const EIXO = 2.5, TRILHO = 1.6;

export class Carro {
  constructor(tipo = 0) { this.cargas = [0, 0, 0, 0]; this.mola = [0, 0, 0, 0]; this.vmola = [0, 0, 0, 0]; this.forcas = [[0, 0], [0, 0], [0, 0], [0, 0]]; this.reiniciar(0, 0, 0, tipo); }
  reiniciar(s, x, v, tipo = this.tipo) { Object.assign(this, { s, x, v, vx: 0, tipo, ax: 0, al: 0, arf: 0, rol: 0, alto: 0, guina: 0, esterco: 0, giro: 0, rpm: 1000, marcha: 1, batida: 0, desliza: 0, freando: false, leme: 0, troca: 0, aderencia: 1 }); this.mola.fill(0.1); this.vmola.fill(0); this.cargas.fill(this.massa * 9.81 / 4); }
  get t() { return TIPOS[this.tipo]; }
  get massa() { return this.t.massa; }
  /** c = {acel -1..1, leme -1..1}; curva: curvatura da pista (1/m, + à direita); clima: índice; piso: aderência do clima. */
  passo(dt, c, curva, clima, piso, borda = 9.9) {
    const t = this.t, g = 9.81; this.leme = seguir(this.leme, c.leme, 7, dt); const ad = this.aderencia = t.ader * piso * t.piso[clima], lim = ad * g; this.troca = Math.max(0, this.troca - dt);
    const f = this.v / t.max, acel = c.acel > 0 ? Math.min(t.acel * c.acel * (1 - f * f) * (0.62 + 0.38 * Math.min(1, f * 6)), lim * 0.9) * (this.troca > 0 ? 0.35 : 1) : 0, freio = c.acel < 0 ? -c.acel * lim * 0.95 : 0; this.freando = freio > 0.5;
    this.ax = acel - (this.v > 0.2 ? freio : 0) - 0.35 - 0.00035 * this.v * this.v * (c.acel > 0 ? 0 : 1); this.v = Math.max(0, this.v + this.ax * dt);
    // lateral: o que a curva consome sobra menos para mudar de faixa
    const ac = this.v * this.v * curva, resta = Math.sqrt(Math.max(0.04, 1 - Math.min(1, Math.abs(ac) / lim) ** 2)) * lim, alvo = this.leme * Math.min(13, 1.5 + this.v * 0.20) * Math.min(1, this.v / 6), cmd = limitar((alvo - this.vx) * 5.2, -resta, resta), foge = Math.max(0, Math.abs(ac) - lim * 0.92); this.desliza = seguir(this.desliza, foge > 0 ? 1 : Math.abs((alvo - this.vx) * 5.2) > resta * 1.4 ? 0.6 : 0, 6, dt);
    this.vx += (cmd - Math.sign(curva) * foge * 1.3) * dt; this.x += this.vx * dt; this.s += this.v * dt; this.al = seguir(this.al, cmd + ac, 9, dt);
    this.batida = 0; if (Math.abs(this.x) > borda) { this.batida = Math.abs(this.vx) + 2; this.x = Math.sign(this.x) * borda; this.vx *= -0.35; this.v *= 1 - Math.min(0.10, this.batida * 0.006); }
    this.guina = Math.atan2(this.vx, Math.max(8, this.v)) * 1.35 + this.desliza * Math.sign(this.al) * 0.05; this.esterco = seguir(this.esterco, this.leme * 0.24 / (1 + this.v * 0.035) + Math.atan(curva * EIXO) - this.desliza * Math.sign(this.al) * 0.06, 10, dt); this.giro += this.v * dt / 0.345;
    // peso em cada roda: frente esq., frente dir., trás esq., trás dir.
    const W = t.massa * g / 4, dl = t.massa * this.ax * t.altCg / EIXO / 2, dt_ = t.massa * this.al * t.altCg / TRILHO / 2; let q = 0;
    for (let i = 0; i < 4; i++) { const fr = i < 2 ? -1 : 1, la = i % 2 ? -1 : 1; const alvoC = Math.max(0, W + fr * dl + la * dt_ + Math.sin(this.s * (0.9 + i * 0.13) + i * 2) * W * 0.035 * Math.min(1, this.v / 40)); this.cargas[i] = seguir(this.cargas[i], alvoC, 16, dt); const comp = 0.10 * this.cargas[i] / W; this.vmola[i] += ((comp - this.mola[i]) * 260 - this.vmola[i] * 17) * dt; this.mola[i] = limitar(this.mola[i] + this.vmola[i] * dt, 0.01, 0.26); q += this.mola[i];
      const parte = this.cargas[i] / (W * 4); this.forcas[i][0] = this.al / g * parte * 2.2; this.forcas[i][1] = (this.ax > 0 ? (i > 1 ? 2 : 0) : 1) * this.ax / g * parte * 2.2; }
    this.alto = -(q / 4 - 0.10); const m = this.mola; this.arf = seguir(this.arf, Math.atan2((m[2] + m[3] - m[0] - m[1]) / 2, EIXO), 18, dt); this.rol = seguir(this.rol, Math.atan2((m[0] + m[2] - m[1] - m[3]) / 2, TRILHO), 18, dt);
    // câmbio
    const faixa = t.max * 1.02 / t.marchas, alvoM = limitar(Math.floor(this.v / faixa + 0.02) + 1, 1, t.marchas); if (alvoM !== this.marcha) { if (alvoM > this.marcha) this.troca = 0.16; this.marcha = alvoM; } const pos = limitar((this.v - (this.marcha - 1) * faixa) / faixa, 0, 1); this.rpm = seguir(this.rpm, t.corte * (this.marcha === 1 ? 0.18 + 0.80 * pos : 0.58 + 0.40 * pos), 14, dt);
  }
}

// Som feito na hora. A música é própria: cordas dedilhadas em ritmo de baião; na vista de pixels vira onda quadrada.
const ESCALA = [0, 2, 4, 5, 7, 9, 10], RE = 146.83, nota = (g, base = RE) => base * 2 ** ((ESCALA[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7)) / 12);
const BAIXO = [0, 0, 3, 3, 0, 0, 4, 6], FRASES = [[4, null, 6, 7, null, 6, 4, null], [2, null, 4, 5, null, 4, 2, 1], [3, null, 5, 7, null, 8, 7, 5], [4, 5, 4, 2, null, 1, 0, null]];

export class Som {
  constructor() { this.ctx = null; this.mudo = false; this.pixel = false; this.luta = false; this.passo16 = 0; this.prox = 0; this.toca = false; }
  ligar() {
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (this.ctx || !C) { this.ctx?.resume?.(); return; }
    const c = this.ctx = new C(); this.saida = c.createGain(); this.saida.gain.value = this.mudo ? 0 : 0.5; this.saida.connect(c.createDynamicsCompressor()).connect(c.destination); this.musica = c.createGain(); this.musica.gain.value = 0.34; this.musica.connect(this.saida);
    const b = this.branco = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.prox = c.currentTime + 0.1;
  }
  alternar() { this.mudo = !this.mudo; if (this.ctx) this.saida.gain.setTargetAtTime(this.mudo ? 0 : 0.5, this.ctx.currentTime, 0.04); return this.mudo; }
  tom(f, dur, vol, { tipo = 'triangle', ate = 0, t = 0, saida = this.saida, corte = 0 } = {}) {
    if (!this.ctx) return; const c = this.ctx, q = t || c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, q); if (ate) o.frequency.exponentialRampToValueAtTime(ate, q + dur); g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(vol, q + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, q + dur);
    if (corte) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(corte, q); l.frequency.exponentialRampToValueAtTime(corte * 0.25, q + dur); o.connect(l).connect(g); } else o.connect(g); g.connect(saida); o.start(q); o.stop(q + dur + 0.02);
  }
  ruido(f, dur, vol, { ate = f, q = 1, tipo = 'bandpass', t = 0, saida = this.saida } = {}) { if (!this.ctx) return; const c = this.ctx, h = t || c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.branco; l.type = tipo; l.Q.value = q; l.frequency.setValueAtTime(f, h); l.frequency.exponentialRampToValueAtTime(ate, h + dur); g.gain.setValueAtTime(vol, h); g.gain.exponentialRampToValueAtTime(0.0001, h + dur); s.connect(l).connect(g).connect(saida); s.start(h, Math.random() * 0.5); s.stop(h + dur); }
  efeito(n, v = 1) {
    if (!this.ctx) return; const p = this.pixel ? 'square' : 'triangle';
    ({ passo: () => this.ruido(420, 0.05, 0.05, { q: 0.8 }), investida: () => { this.ruido(500, 0.24, 0.42, { ate: 3200, q: 1.4 }); if (this.pixel) this.tom(300, 0.14, 0.08, { tipo: 'square', ate: 900 }); }, golpe: () => this.ruido(2600 - v * 400, 0.15, 0.3, { ate: 700, q: 1.6 }), piao: () => { this.ruido(1500, 0.3, 0.36, { ate: 3400, q: 1.8 }); this.ruido(3000, 0.22, 0.24, { ate: 600, q: 1.6, t: this.ctx.currentTime + 0.12 }); }, guarda: () => { this.ruido(900, 0.3, 0.22, { ate: 2000, q: 2.4 }); this.tom(740, 0.16, 0.08, { tipo: p, ate: 990 }); }, rebote: () => { this.tom(130, 0.4, 0.5, { tipo: 'sine', ate: 44 }); [14, 16, 18].forEach((g, i) => this.tom(nota(g), 0.34, 0.15, { tipo: p, t: this.ctx.currentTime + i * 0.035 })); this.ruido(3200, 0.28, 0.4, { ate: 500, q: 1.4 }); }, rajada: () => { this.ruido(420, 0.46, 0.5, { ate: 2800, q: 1.2 }); this.tom(190, 0.3, 0.16, { ate: 520 }); }, tesoura: () => { this.ruido(3600, 0.22, 0.4, { ate: 600, q: 2 }); this.tom(1900, 0.2, 0.06, { ate: 1200 }); },
      acerto: () => { this.tom(210, 0.12, 0.34, { tipo: p, ate: 70 }); this.ruido(1300, 0.08, 0.34); }, lata: () => { this.tom(620, 0.24, 0.16, { tipo: 'square', ate: 540 }); this.tom(930, 0.18, 0.1); }, queda: () => { this.ruido(900, 0.3, 0.32, { ate: 240 }); this.tom(330, 0.26, 0.16, { tipo: p, ate: 110 }); }, ferido: () => { this.tom(260, 0.26, 0.34, { tipo: 'sawtooth', ate: 90, corte: 1400 }); this.ruido(500, 0.12, 0.3); },
      pisada: () => { this.tom(90, 0.5, 0.7, { tipo: 'sine', ate: 34 }); this.ruido(240, 0.4, 0.5, { tipo: 'lowpass' }); }, pena: () => this.tom(880, 0.09, 0.06, { ate: 1174 }), porteira: () => { for (let i = 0; i < 4; i++) this.tom(nota(i * 2 + 7), 0.4, 0.14, { tipo: p, t: this.ctx.currentTime + i * 0.09 }); }, chamado: () => { for (let i = 0; i < 9; i++) this.tom(1500 + Math.random() * 1500, 0.1, 0.07, { t: this.ctx.currentTime + i * 0.05, ate: 2600 }); this.ruido(700, 0.7, 0.35, { ate: 2600 }); },
      vitoria: () => [7, 9, 11, 14, 11, 14].forEach((g, i) => this.tom(nota(g), 0.5, 0.18, { tipo: p, t: this.ctx.currentTime + i * 0.13 })), derrota: () => [7, 5, 3, 0].forEach((g, i) => this.tom(nota(g), 0.6, 0.18, { t: this.ctx.currentTime + i * 0.2 })) })[n]?.();
  }
  /** Agenda a música um pouco à frente; chamar a cada quadro. */
  passar() {
    if (!this.ctx || !this.toca) return; const c = this.ctx, s = 60 / (this.luta ? 118 : 100) / 4; if (this.prox < c.currentTime) this.prox = c.currentTime + 0.05;
    while (this.prox < c.currentTime + 0.14) {
      const i = this.passo16++, q = i % 16, comp = Math.floor(i / 16), b = BAIXO[comp % 8], t = this.prox, m = this.musica, corda = this.pixel ? { tipo: 'square' } : { tipo: 'sawtooth', corte: 2300 }, vol = this.pixel ? 0.13 : 0.3;
      if (q % 2 === 0) { const g = b + [0, 2, 4, 7, 4, 2, 4, 2][q / 2]; this.tom(nota(g), this.pixel ? 0.1 : 0.34, vol * 0.55, { ...corda, t, saida: m }); const f = FRASES[(comp >> 1) % 4 ^ (comp % 16 > 11 ? 1 : 0)][(q / 2 + (comp % 2) * 4) % 8]; if (f !== null && comp % 8 > 1) this.tom(nota(f + 7), this.pixel ? 0.15 : 0.5, vol, { ...corda, t, saida: m }); }
      if (q === 0 || q === 6 || q === 8) this.tom(nota(b - 7), 0.3, 0.5, { tipo: 'triangle', t, saida: m }); if (q === 0 || q === 6) this.tom(110, 0.18, this.luta ? 0.8 : 0.42, { tipo: 'sine', ate: 48, t, saida: m }); if (this.luta && (q === 4 || q === 12)) this.ruido(2200, 0.07, 0.3, { t, saida: m }); if (q % 2 === 1 || this.luta) this.ruido(8200, 0.03, 0.1, { tipo: 'highpass', t, saida: m });
      this.prox += s;
    }
  }
}

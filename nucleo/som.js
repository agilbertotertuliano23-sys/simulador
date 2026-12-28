// Som sintetizado na hora (WebAudio): motores, vento, água e avisos. Nenhum arquivo de áudio.
export class Som {
  constructor() { this.ctx = null; this.mudo = false; this.canais = {}; }
  ligar() {
    const C = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (this.ctx || !C) { this.ctx?.resume?.(); return; }
    const c = this.ctx = new C();
    this.saida = c.createGain(); this.saida.gain.value = this.mudo ? 0 : 0.55;
    const lim = c.createDynamicsCompressor(); this.saida.connect(lim).connect(c.destination);
    const b = this.branco = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  alternarMudo() { this.mudo = !this.mudo; if (this.ctx) this.saida.gain.setTargetAtTime(this.mudo ? 0 : 0.55, this.ctx.currentTime, 0.05); return this.mudo; }
  silencio(sim) { if (this.ctx) this.saida.gain.setTargetAtTime(sim || this.mudo ? 0 : 0.55, this.ctx.currentTime, 0.08); }

  /** Motor contínuo: osciladores em harmônicos + filtro. */
  motor(id, f, vol, { tipo = 'sawtooth', harm = [1, 2.01], corte = 6 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    let m = this.canais[id];
    if (!m) {
      const g = this.ctx.createGain(), fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; g.gain.value = 0;
      const os = harm.map((h, i) => { const o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = tipo; a.gain.value = 1 / (i + 1.5); o.connect(a).connect(fl); o.start(); return [o, h]; });
      fl.connect(g).connect(this.saida); m = this.canais[id] = { g, fl, os };
    }
    m.os.forEach(([o, h]) => o.frequency.setTargetAtTime(f * h, t, 0.05));
    m.fl.frequency.setTargetAtTime(Math.min(12000, f * corte), t, 0.05); m.g.gain.setTargetAtTime(vol, t, 0.06);
  }
  /** Ruído contínuo filtrado: vento, água, chama. */
  sopro(id, f, vol, q = 0.7) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    let m = this.canais[id];
    if (!m) {
      const s = this.ctx.createBufferSource(); s.buffer = this.branco; s.loop = true;
      const fl = this.ctx.createBiquadFilter(); fl.type = 'bandpass'; const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(fl).connect(g).connect(this.saida); s.start(); m = this.canais[id] = { g, fl };
    }
    m.fl.Q.value = q; m.fl.frequency.setTargetAtTime(f, t, 0.08); m.g.gain.setTargetAtTime(vol, t, 0.08);
  }
  bip(f = 880, dur = 0.12, vol = 0.18, tipo = 'sine', ate = null, atraso = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + atraso, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.saida); o.start(t); o.stop(t + dur + 0.02);
  }
  estouro(f = 400, dur = 0.5, vol = 0.4, atraso = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + atraso, s = this.ctx.createBufferSource(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.branco; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * 6, t); fl.frequency.exponentialRampToValueAtTime(f, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl).connect(g).connect(this.saida); s.start(t, Math.random()); s.stop(t + dur);
  }
  portal(n = 1) { const b = 523 * 2 ** (Math.min(n, 10) / 12); this.bip(b, 0.22, 0.16, 'triangle'); this.bip(b * 1.5, 0.35, 0.12, 'sine', null, 0.06); }
  parar() { for (const id in this.canais) this.canais[id].g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); }
}

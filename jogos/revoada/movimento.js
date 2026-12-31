// O jeito de se mover: anda livre em 360°, arranca e para na hora, investe na direção pedida, golpeia em sequência, rebate e solta a rajada.
import { MOV, GOLPES, ESPECIAIS, HEROI } from './constantes.js';

const TAU = Math.PI * 2, OCUPADO = ['ferido', 'chamado', 'festa', 'devolve'], { rebote: RB, rajada: RJ } = ESPECIAIS;

export class Movimento {
  constructor() { this.eventos = {}; this.reiniciar(0, 4); }
  reiniciar(x, z) {
    Object.assign(this, { x, z, vx: 0, vz: 0, rumo: Math.PI, acao: '', tAcao: 0, durAcao: 1, n: 0, fase: 0, v: 0, penas: MOV.investida.penas, tPena: 0, vida: HEROI.vida, carga: 0, piscaDano: 0, invul: 0, pediuGolpe: 0, pediuInvestida: 0, pediuRebote: 0, pediuRajada: 0, recRebote: 0, recRajada: 0, descanso: 0, bateu: false, dirX: 0, dirZ: 1, infinito: false });
  }
  get vivo() { return this.vida > 0; }
  /** Retrato do instante para as poses. */
  quadro(t) { return { acao: this.acao, k: Math.min(1, this.tAcao / this.durAcao), n: this.n, fase: this.fase, v: this.v, t }; }
  comecarAcao(nome, dur) { this.acao = nome; this.tAcao = 0; this.durAcao = dur; }

  /** cmd = { x, z, investir, bater, chamar, rebater, rajada }; mundo.resolver empurra para fora dos sólidos; mira(x, z, rumo) sugere um alvo. */
  atualizar(dt, cmd, mundo, mira) {
    this.tAcao += dt; this.invul = Math.max(0, this.invul - dt); this.piscaDano = Math.max(0, this.piscaDano - dt); this.descanso = Math.max(0, this.descanso - dt);
    this.pediuGolpe = cmd.bater ? 0.16 : this.pediuGolpe - dt; this.pediuInvestida = cmd.investir ? 0.14 : this.pediuInvestida - dt; this.pediuRebote = cmd.rebater ? 0.16 : this.pediuRebote - dt; this.pediuRajada = cmd.rajada ? 0.16 : this.pediuRajada - dt;
    this.recRebote = Math.max(0, this.recRebote - dt); this.recRajada = Math.max(0, this.recRajada - dt);
    if (this.penas < MOV.investida.penas && (this.tPena += dt) >= (this.infinito ? 0.25 : MOV.investida.recarga)) { this.penas++; this.tPena = 0; this.eventos.pena?.(this.penas); }
    if (!this.vivo) { this.mover(dt, 0, 0, mundo, MOV.parada); return; }

    let mx = cmd.x, mz = cmd.z; const m = Math.hypot(mx, mz), pede = m > 0.12; if (m > 1) { mx /= m; mz /= m; }
    if (this.acao && this.tAcao >= this.durAcao && this.acao !== 'festa') this.terminar();
    const livre = !OCUPADO.includes(this.acao);
    if (this.pediuInvestida > 0 && this.penas > 0 && livre && this.acao !== 'investida') this.investir(pede ? mx : Math.sin(this.rumo), pede ? mz : Math.cos(this.rumo));
    else if (this.pediuRebote > 0 && this.recRebote <= 0 && livre && this.acao !== 'rebote') this.guardar(pede ? Math.atan2(mx, mz) : this.rumo, mira);
    else if (cmd.chamar && this.carga >= HEROI.carga && livre) { this.carga = this.infinito ? HEROI.carga : 0; this.invul = 0.7; this.comecarAcao('chamado', 0.6); this.eventos.chamado?.(this); }
    else if (this.pediuRajada > 0 && this.recRajada <= 0 && !this.acao) this.soprar(pede ? Math.atan2(mx, mz) : this.rumo, mira);
    else if (this.pediuGolpe > 0 && !this.acao) this.golpear(pede ? Math.atan2(mx, mz) : this.rumo, mira);

    if (this.acao === 'investida') { const v = MOV.investida.dist / MOV.investida.dur; this.v = 1; this.mover(dt, this.dirX * v, this.dirZ * v, mundo, 0); return; }
    if (this.acao === 'golpe') {
      const g = GOLPES[this.n], k = this.tAcao / g.dur, v = k < 0.45 ? g.avanco / (0.45 * g.dur) : 0;
      if (!this.bateu && this.tAcao >= g.ativo) { this.bateu = true; this.eventos.golpe?.(g, this.n, this); }
      this.v = 0; this.mover(dt, Math.sin(this.rumo) * v, Math.cos(this.rumo) * v, mundo, 0.02); return;
    }
    if (this.acao === 'rajada') {
      const k = this.tAcao / RJ.dur, v = k < 0.4 ? RJ.avanco / (0.4 * RJ.dur) : 0; if (!this.bateu && this.tAcao >= RJ.ativo) { this.bateu = true; this.eventos.rajada?.(this); }
      this.v = 0; this.mover(dt, Math.sin(this.rumo) * v, Math.cos(this.rumo) * v, mundo, 0.03); return;
    }
    if (this.acao === 'rebote' && pede) this.rumo = Math.atan2(mx, mz);
    if (this.acao) { this.v = 0; this.mover(dt, 0, 0, mundo, this.acao === 'ferido' ? 0.12 : MOV.parada); return; }
    if (pede) this.rumo = Math.atan2(mx, mz);
    this.mover(dt, mx * MOV.velocidade, mz * MOV.velocidade, mundo, pede ? MOV.partida : MOV.parada);
    const real = Math.hypot(this.vx, this.vz), antes = Math.floor(this.fase / Math.PI); this.v = real / MOV.velocidade;
    if (real > 0.4) { this.fase = (this.fase + dt * (5.5 + real * 1.55)) % TAU; if (Math.floor(this.fase / Math.PI) !== antes) this.eventos.passo?.(this); } else this.fase = 0;
  }
  /** Chega à velocidade em `resposta` segundos e anda em passos curtos para não atravessar muro. */
  mover(dt, vx, vz, mundo, resposta) {
    const r = resposta > 0 ? Math.min(1, dt / resposta) : 1; this.vx += (vx - this.vx) * r; this.vz += (vz - this.vz) * r;
    const n = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / 0.18));
    for (let i = 0; i < n; i++) { this.x += this.vx * dt / n; this.z += this.vz * dt / n; mundo.resolver(this, MOV.raio); }
  }
  investir(dx, dz) {
    const l = Math.hypot(dx, dz) || 1; this.dirX = dx / l; this.dirZ = dz / l; this.rumo = Math.atan2(dx, dz); if (this.penas === MOV.investida.penas) this.tPena = 0; this.penas--; this.pediuInvestida = 0;
    this.invul = Math.max(this.invul, MOV.investida.invulneravel); this.descanso = 0; this.comecarAcao('investida', MOV.investida.dur); this.eventos.investida?.(this);
  }
  golpear(rumo, mira) {
    this.n = this.descanso > 0 ? (this.n + 1) % GOLPES.length : 0; this.rumo = mira?.(this.x, this.z, rumo) ?? rumo; this.bateu = false; this.pediuGolpe = 0; this.comecarAcao('golpe', GOLPES[this.n].dur);
  }
  guardar(rumo, mira) { this.rumo = mira?.(this.x, this.z, rumo) ?? rumo; this.pediuRebote = 0; this.descanso = 0; this.recRebote = this.infinito ? 0.35 : RB.recarga; this.comecarAcao('rebote', RB.dur); this.eventos.guarda?.(this); }
  /** Acertou o tempo da guarda: vira para quem bateu, não leva dano e a recarga quase some. */
  devolver(dx, dz) { if (dx || dz) this.rumo = Math.atan2(-dx, -dz); this.invul = Math.max(this.invul, 0.65); this.recRebote = 0.25; this.ganharCarga(RB.carga); this.comecarAcao('devolve', RB.volta); this.eventos.rebote?.(this); }
  soprar(rumo, mira) { this.rumo = mira?.(this.x, this.z, rumo) ?? rumo; this.bateu = false; this.pediuRajada = 0; this.descanso = 0; this.recRajada = this.infinito ? 0.45 : RJ.recarga; this.comecarAcao('rajada', RJ.dur); }
  terminar() {
    if (this.acao === 'golpe') this.descanso = HEROI.descansoCombo;
    if (this.acao === 'investida') { const k = MOV.velocidade * MOV.investida.dur / MOV.investida.dist; this.vx *= k; this.vz *= k; }
    this.acao = '';
  }
  /** Devolve true se o dano entrou. */
  sofrer(dano, dx, dz) {
    if (!this.vivo || this.acao === 'festa') return false;
    if (this.acao === 'rebote') { this.devolver(dx, dz); return false; }
    if (this.invul > 0) return false;
    if (!this.infinito) this.vida = Math.max(0, this.vida - dano);
    this.invul = 0.75; this.piscaDano = 0.6; const l = Math.hypot(dx, dz) || 1; this.vx = dx / l * 9; this.vz = dz / l * 9; this.rumo = Math.atan2(-dx, -dz);
    this.comecarAcao(this.vida > 0 ? 'ferido' : 'caido', this.vida > 0 ? 0.24 : 0.8); this.eventos.ferido?.(this); return true;
  }
  ganharCarga(q) { this.carga = Math.min(HEROI.carga, this.carga + q); }
}

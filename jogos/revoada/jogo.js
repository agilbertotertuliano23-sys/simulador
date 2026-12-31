// A partida: junta herói, inimigos e fazenda; cuida das etapas (terreiro, trigal, salina), dos acertos e do que cada vista desenha.
import * as T from 'three';
import { Mundo } from './mundo.js';
import { Movimento } from './movimento.js';
import { CorpoHeroi } from './heroi.js';
import { Espantalho, Latao, Moenda } from './inimigos.js';
import { Ciscos, Cortes, Rajadas, Guarda, Avisos, Barras, Voadores } from './efeitos.js';
import { Vistas } from './vistas.js';
import { comum } from './materiais.js';
import { ESPECIAIS, HEROI, MOV } from './constantes.js';

const curto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ONDAS = [['e', 'e', 'e'], ['e', 'e', 'l'], ['e', 'e', 'e', 'l', 'l'], ['e', 'e', 'e', 'e', 'l', 'l']], NASCE = [[-9, -26], [9, -31], [0, -35], [-8, -40], [7, -44], [2, -22]];

export class Jogo {
  constructor({ canvas, gl, som }) {
    this.cena = new T.Scene(); this.som = som; this.vistas = new Vistas(canvas, { gl, cena: this.cena }); this.mundo = new Mundo(this.cena); this.heroi = new Movimento(); this.corpo = new CorpoHeroi(this.cena); this.sprite = new CorpoHeroi(this.cena, { sprite: true });
    this.ciscos = new Ciscos(this.cena); this.cortes = new Cortes(this.cena); this.rajadas = new Rajadas(this.cena); this.guarda = new Guarda(this.cena); this.avisos = new Avisos(this.cena); this.voadores = new Voadores(this.cena); this.barras = new Barras(this.cena); this.inimigos = []; this.tempo = 0; this.trilha = []; this.modo = 'vitrine'; this.ligar(); this.comecar('vitrine');
  }
  ligar() {
    const h = this.heroi, c = this.ciscos, s = this.som;
    h.eventos = {
      passo: () => { s.efeito('passo'); c.soltar(h.x, 0.05, h.z, '#e2c08a', { n: 2, vel: 0.7, sobe: 0.9, tam: 0.06, dura: 0.35, peso: 3, dx: -h.vx * 0.15, dz: -h.vz * 0.15 }); },
      investida: () => { s.efeito('investida'); this.atropelou = new Set(); c.soltar(h.x, 0.2, h.z, '#f3dcb0', { n: 9, vel: 1.6, sobe: 1.6, tam: 0.1, dura: 0.42, peso: 3, dx: -h.dirX * 4, dz: -h.dirZ * 4 }); this.feitos.investidas++; },
      golpe: (g, n) => this.golpear(g, n), pena: () => s.efeito('pena'), ferido: () => { s.efeito('ferido'); this.vistas.tremor = Math.max(this.vistas.tremor, 0.55); this.pausaT = 0.06; this.combo = 0; c.soltar(h.x, 0.9, h.z, '#d8432f', { n: 8, vel: 3 }); },
      guarda: () => { s.efeito('guarda'); this.tentarRebote(); }, rebote: () => this.rebater(),
      rajada: () => { s.efeito('rajada'); this.anunciar('Rajada'); this.feitos.rajadas++; this.cortes.abrir(h.x, h.z, h.rumo, 2.3, 2.3, 1, 0, 0.18); this.rajadas.soltar(h.x + Math.sin(h.rumo) * 0.6, h.z + Math.cos(h.rumo) * 0.6, h.rumo, ESPECIAIS.rajada); this.vistas.tremor = Math.max(this.vistas.tremor, 0.25); },
      chamado: () => { this.anunciar('Revoada'); s.efeito('chamado'); this.voadores.chamar(h.x, h.z, HEROI.aves, HEROI.danoAve); this.vistas.tremor = 0.3; },
    };
  }
  /** modo: 'vitrine' (atrás do menu), 'jornada' ou 'treino'. */
  comecar(modo) {
    this.modo = modo; this.inimigos.forEach((i) => i.remover()); this.inimigos = []; this.voadores.limpar(); this.rajadas.limpar(); this.avisos.limpar(); this.mundo.trigal.reiniciar(); this.mundo.fecharTudo(); this.heroi.reiniciar(0, modo === 'vitrine' ? -3.4 : 6); this.corpo.reiniciar(); this.sprite.reiniciar(); this.trilha = [];
    Object.assign(this, { etapa: 0, onda: -1, espera: 0, relogio: 0, combo: 0, tCombo: 0, melhorCombo: 0, pausaT: 0, fim: null, tFim: 0, chefe: null, repor: [], letreiro: '', tLetreiro: 0, feitos: { andou: 0, investidas: 0, golpes: 0, rajadas: 0, rebotes: 0 }, abates: 0, atropelou: new Set() });
    if (modo === 'treino') { this.heroi.infinito = true; this.heroi.carga = HEROI.carga; this.mundo.abrir(0); this.mundo.abrir(1); }
    const lugar = modo === 'vitrine' ? [] : modo === 'treino' ? [[-4, -3], [0, -5], [4, -3], [-3, -27], [6, -33]] : [[-3.5, -2], [0, -4.5], [3.5, -2]]; lugar.forEach(([x, z]) => this.nascer('b', x, z)); this.som.luta = false;
  }
  nascer(t, x, z) { const i = t === 'l' ? new Latao(this.cena, x, z) : t === 'm' ? new Moenda(this.cena, x, z) : new Espantalho(this.cena, x, z, { boneco: t === 'b' }); this.inimigos.push(i); this.ciscos.soltar(x, 0.4, z, t === 'l' ? '#b9bccb' : '#e8c25a', { n: t === 'm' ? 40 : 14, vel: t === 'm' ? 6 : 3, sobe: 4, tam: 0.09, fino: 0.4 }); return i; }
  get objetivo() {
    if (this.modo === 'vitrine') return ''; if (this.modo === 'treino') return 'Treino livre: fazenda aberta, sem dano e sem espera';
    const b = this.inimigos.filter((i) => i.vida > 0).length; return [b ? `Derrube os bonecos do terreiro (${b})` : 'A porteira abriu: siga para o norte', this.onda < 0 ? 'Entre no trigal' : `Limpe o trigal: leva ${Math.min(this.onda + 1, ONDAS.length)} de ${ONDAS.length}`, 'Siga para a salina, ao norte', 'Derrube a Dona Moenda: o rebote devolve as sementes'][this.etapa];
  }

  // ---- combate ----
  anunciar(t) { if (this.modo !== 'vitrine') { this.letreiro = t; this.tLetreiro = 0.9; } }
  mira(x, z, rumo) { let m = null, q = 9; for (const i of this.inimigos) { if (i.vida <= 0) continue; const dx = i.x - x, dz = i.z - z, d = Math.hypot(dx, dz) - i.raio, a = Math.atan2(dx, dz), f = Math.abs(curto(a - rumo)); if (d < 3.2 && f < 1.35 && d + f * 1.2 < q) { q = d + f * 1.2; m = a; } } return m; }
  golpear(g) {
    const h = this.heroi, L = g.lado, { cortes: c, vistas: v } = this, treme = (q) => { v.tremor = Math.max(v.tremor, q); }; this.feitos.golpes++; this.som.efeito({ corte: 'golpe', piao: 'piao', tesoura: 'tesoura' }[g.tipo], L + 1);
    if (g.tipo === 'corte') c.abrir(h.x, h.z, h.rumo, g.alcance, g.abertura, -L, L * 0.38);
    else if (g.tipo === 'piao') { c.abrir(h.x, h.z, h.rumo, g.alcance, 6.28, 1, 0.1, 0.26, 'piao'); c.abrir(h.x, h.z, h.rumo + Math.PI, g.alcance * 0.86, 6.28, 1, -0.1, 0.24, 'piao'); treme(0.18); }
    else { this.anunciar('Tesourada'); for (const s of [1, -1]) c.abrir(h.x, h.z, h.rumo, g.alcance, g.abertura * 0.85, s, s * 0.72, 0.3, 'tesoura'); treme(0.36); }
    const volta = g.abertura > 6, noSetor = (x, z, r) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); return d - r < g.alcance && (volta || d < r + 0.6 || Math.abs(curto(Math.atan2(dx, dz) - h.rumo)) < g.abertura / 2 + 0.15); };
    let pegou = false; for (const i of this.inimigos) if (i.vida > 0 && noSetor(i.x, i.z, i.raio)) { const dx = i.x - h.x, dz = i.z - h.z, d = Math.hypot(dx, dz) || 1; this.acertar(i, g.dano, dx / d, dz / d, g.empurra); pegou = true; }
    if (pegou) this.pausaT = g.trava; this.voadores.sem.forEach((s) => { if (noSetor(s.x, s.z, 0.2)) { s.fim = true; this.ciscos.soltar(s.x, 0.6, s.z, '#e2432c', { n: 4 }); } });
    this.palha(g.alcance + 0.1, g.abertura);
  }
  /** Corta o trigo em volta do herói e joga a palha para a frente. */
  palha(alcance, abertura) { const h = this.heroi; this.mundo.trigal.cortar(h.x, h.z, h.rumo, alcance, abertura).slice(0, 26).forEach(([x, z]) => this.ciscos.soltar(x, 0.4, z, '#e8c25a', { n: 2, vel: 1.6, sobe: 3, tam: 0.07, fino: 0.35, dx: Math.sin(h.rumo) * 2, dz: Math.cos(h.rumo) * 2 })); }
  /** Com a guarda de pé, uma semente que chega perto já dispara o rebote. */
  tentarRebote() { const h = this.heroi, s = this.voadores.sem.find((q) => !q.fim && Math.hypot(q.x - h.x, q.z - h.z) < ESPECIAIS.rebote.raio); if (s) h.devolver(s.vx, s.vz); }
  rebater() {
    const h = this.heroi, R = ESPECIAIS.rebote; this.som.efeito('rebote'); this.anunciar('Rebote'); this.feitos.rebotes++; this.vistas.tremor = Math.max(this.vistas.tremor, 0.6); this.pausaT = 0.085;
    this.cortes.abrir(h.x, h.z, h.rumo, R.alcance, 6.28, 1, 0.08, 0.32, 'rebote'); this.cortes.abrir(h.x, h.z, h.rumo, R.alcance * 0.8, 3.4, -1, -0.4, 0.28); this.ciscos.soltar(h.x, 0.9, h.z, '#fff4d6', { n: 18, vel: 6, sobe: 3.6, tam: 0.09, dura: 0.55, peso: 4 }); this.voadores.devolver(h.x, h.z, 5.4, this.inimigos);
    for (const i of this.inimigos) { const dx = i.x - h.x, dz = i.z - h.z, d = Math.hypot(dx, dz) || 1; if (i.vida > 0 && d - i.raio < R.alcance) this.acertar(i, R.dano, dx / d, dz / d, 13); } this.palha(R.alcance, 6.28);
  }
  acertar(i, dano, dx, dz, forca = 4) {
    if (i.vida <= 0) return; i.sofrer(dano, dx, dz, forca); this.combo++; this.tCombo = 1.8; this.melhorCombo = Math.max(this.melhorCombo, this.combo); this.heroi.ganharCarga(5); this.som.efeito(i instanceof Latao ? 'lata' : 'acerto'); this.ciscos.soltar(i.x - dx * i.raio, 0.9, i.z - dz * i.raio, i instanceof Latao ? '#ffd76a' : '#e8c25a', { n: 7, vel: 3.4, sobe: 3, tam: 0.08, fino: 0.4, dx: dx * 3, dz: dz * 3 });
    if (i.vida > 0) return; this.abates++; this.som.efeito('queda'); this.heroi.vida = Math.min(HEROI.vida, this.heroi.vida + 4); this.ciscos.soltar(i.x, 0.8, i.z, i instanceof Latao ? '#b9bccb' : '#e8c25a', { n: i.chefe ? 70 : 22, vel: i.chefe ? 8 : 4.5, sobe: i.chefe ? 8 : 5, tam: 0.11, fino: 0.4, dura: 0.9 }); if (i.boneco && this.modo === 'treino') this.repor.push([1.6, i.x, i.z]); if (i.chefe) { this.vistas.tremor = 1; this.pausaT = 0.25; this.som.efeito('pisada'); }
  }
  /** O que os inimigos enxergam e podem fazer. */
  get contexto() {
    return (this._c ??= { heroi: this.heroi, mundo: this.mundo, avisos: this.avisos, vez: (q) => this.heroi.vivo && this.inimigos.filter((i) => i !== q && i.estado.startsWith('aviso')).length < 2, semear: (...a) => this.voadores.semear(...a), tremer: (v) => { this.vistas.tremor = Math.max(this.vistas.tremor, v); if (v > 0.5) this.som.efeito('pisada'); },
      poeira: (x, z, r) => { for (let k = 0; k < 16; k++) this.ciscos.soltar(x + Math.cos(k * 0.393) * r * 0.7, 0.1, z + Math.sin(k * 0.393) * r * 0.7, '#fff8f0', { n: 3, vel: 1.5, sobe: 3.2, tam: 0.12, dx: Math.cos(k * 0.393) * 4, dz: Math.sin(k * 0.393) * 4 }); }, reforco: () => [[-10, -70], [10, -70], [0, -84]].forEach(([x, z]) => this.nascer('e', x, z)),
      bater: (x, z, r, dano) => { this.ciscos.soltar(x, 0.05, z, '#d9b98a', { n: 7, vel: 2.6, sobe: 2, tam: 0.08 }); const dx = this.heroi.x - x, dz = this.heroi.z - z; if (Math.hypot(dx, dz) < r + MOV.raio * 0.6) this.heroi.sofrer(dano, dx, dz); } });
  }

  // ---- andamento ----
  etapas(dt) {
    const h = this.heroi, vivos = this.inimigos.filter((i) => i.vida > 0).length; this.espera = Math.max(0, this.espera - dt);
    if (this.etapa === 0) { if (!vivos && !this.mundo.porteiras[0].alvo) { this.mundo.abrir(0); this.som.efeito('porteira'); } if (h.z < -16.5) { this.etapa = 1; this.espera = 0.5; } }
    else if (this.etapa === 1 && !vivos && this.espera <= 0) {
      if (this.pronta !== this.onda) { this.pronta = this.onda; this.espera = 1; if (this.onda >= 0) h.vida = Math.min(HEROI.vida, h.vida + 22); return; } this.onda++;
      if (this.onda < ONDAS.length) { this.som.luta = true; [...NASCE].sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z)).slice(1).concat([NASCE[0]]).slice(0, ONDAS[this.onda].length).forEach(([x, z], k) => this.nascer(ONDAS[this.onda][k], x + Math.random() - 0.5, z + Math.random() - 0.5)); }
      else { this.etapa = 2; this.som.luta = false; this.mundo.abrir(1); this.som.efeito('porteira'); h.vida = Math.min(HEROI.vida, h.vida + 40); }
    } else if (this.etapa === 2 && h.z < -60) { this.etapa = 3; this.mundo.abrir(1, false); this.som.luta = true; this.chefe = this.nascer('m', 0, -76); this.vistas.tremor = 0.8; this.som.efeito('pisada'); }
    else if (this.etapa === 3 && this.chefe?.vida <= 0 && !this.fim) this.terminar('vitoria');
    if (!h.vivo && !this.fim) this.terminar('derrota');
  }
  terminar(r) { this.fim = r; this.tFim = 0; this.som.luta = false; this.som.efeito(r); this.voadores.sem = []; if (r === 'vitoria') { this.inimigos.forEach((i) => { if (i.vida > 0) i.sofrer(1e4, 0, 1); }); this.heroi.comecarAcao('festa', 1e9); this.heroi.rumo = 0; } }
  atualizar(dt, cmd) {
    this.tempo += dt; this.vistas.passar(dt, this.heroi.x, this.heroi.z); if (this.fim) this.tFim += dt; if (this.pausaT > 0) { this.pausaT -= dt; return; }
    const h = this.heroi, ax = h.x, az = h.z; if (this.modo !== 'vitrine' && !this.fim) this.relogio += dt; if ((this.tCombo -= dt) <= 0) this.combo = 0; if ((this.tLetreiro -= dt) <= 0) this.letreiro = '';
    h.atualizar(dt, this.fim ? { x: 0, z: 0 } : cmd, this.mundo, (x, z, r) => this.mira(x, z, r)); this.feitos.andou += Math.hypot(h.x - ax, h.z - az); if (h.acao === 'rebote') this.tentarRebote();
    if (h.acao === 'investida') for (const i of this.inimigos) if (i.vida > 0 && !this.atropelou.has(i) && Math.hypot(i.x - h.x, i.z - h.z) < i.raio + 0.7) { this.atropelou.add(i); this.acertar(i, 6, h.dirX, h.dirZ, 2); }
    const c = this.contexto; this.inimigos = this.inimigos.filter((i) => { const fica = i.passar(dt, c); if (!fica) i.remover(); return fica; }); this.separar();
    this.voadores.passar(dt, { heroi: h, inimigos: this.inimigos, mundo: this.mundo, acertou: (i, d, x, z) => this.acertar(i, d, x, z, 3) }); this.rajadas.passar(dt, { inimigos: this.inimigos, mundo: this.mundo, ciscos: this.ciscos, sementes: this.voadores.sem, acertou: (i, d, x, z, f) => this.acertar(i, d, x, z, f) }); this.guarda.passar(h); if (this.modo === 'jornada') this.etapas(dt);
    this.repor = this.repor.filter((r) => { r[0] -= dt; if (r[0] <= 0) this.nascer('b', r[1], r[2]); return r[0] > 0; }); this.mundo.passar(dt); this.ciscos.passar(dt); this.cortes.passar(dt); this.avisos.passar(dt); this.rastroNoTrigo(dt);
    const a = this.vistas.alinhar(h.x, h.z); if (this.vistas.modo !== 'pixel') this.corpo.passar(dt, h, this.tempo); if (this.vistas.modo !== '3d') this.sprite.passar(dt, h, this.tempo, a.x, a.z);
    const b = this.inimigos.filter((i) => i.vida > 0 && !i.chefe && (!i.boneco || i.vida < i.cheia)).map((i) => [i.x, i.altura, i.z, 0.95, i.vida / i.cheia, 0]); if (this.modo !== 'vitrine') b.push([h.x, 2, h.z, 0.95, h.vida / HEROI.vida, 1]); this.barras.mostrar(b);
  }
  separar() { const L = this.inimigos, h = this.heroi; for (let a = 0; a < L.length; a++) { for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01, f = p.raio + q.raio + 0.15 - d; if (f > 0) { const t = p.massa + q.massa; p.x -= dx / d * f * q.massa / t; p.z -= dz / d * f * q.massa / t; q.x += dx / d * f * p.massa / t; q.z += dz / d * f * p.massa / t; } } if (L[a].vida > 0 && h.acao !== 'investida') { const p = L[a], dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz) || 0.01, f = p.raio + MOV.raio - 0.08 - d; if (f > 0) { h.x += dx / d * f; h.z += dz / d * f; this.mundo.resolver(h, MOV.raio); } } } }
  rastroNoTrigo(dt) {
    const h = this.heroi, U = comum.uRastro.value, v = Math.min(1.6, Math.hypot(h.vx, h.vz) / MOV.velocidade); U[0].set(h.x, h.z, 1.05, 0.35 + 0.35 * v); this.tTrilha = (this.tTrilha || 0) - dt; if (this.tTrilha <= 0 && v > 0.2) { this.tTrilha = h.acao === 'investida' ? 0.03 : 0.09; this.trilha.unshift({ x: h.x, z: h.z, f: h.acao === 'investida' ? 0.95 : 0.4, r: h.acao === 'investida' ? 1.7 : 1.1 }); this.trilha.length = Math.min(9, this.trilha.length); }
    for (let i = 0; i < 9; i++) { const t = this.trilha[i]; if (t) { t.f = Math.max(0, t.f - dt * 1.1); U[i + 1].set(t.x, t.z, t.r, t.f); } else U[i + 1].set(0, 0, 0.001, 0); }
  }
  mudarVista(m) { this.vistas.mudar(m); this.corpo.reiniciar(); this.sprite.reiniciar(); this.som.pixel = m === 'pixel'; }
  desenhar() { this.vistas.desenhar(this.tempo, (v) => { for (const i of this.inimigos) i.posar(v === 'pixel'); }); }
}

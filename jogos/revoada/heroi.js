// O corpo do Tesourinha montado: ossos, peças, olhos, cauda e cachecol. Há dois: o 3D e o de proporção de sprite.
import * as T from 'three';
import { pecas, MED, PARTE, PINTURA } from './corpo.js';
import { tinta, contornar } from './materiais.js';
import { Fita } from './fita.js';
import { Rastro } from './rastro.js';
import { pose, NEUTRA } from './poses.js';
import { CAMADA, GOLPES, MOV, PIXEL } from './constantes.js';

const VELOZ = { golpe: 60, devolve: 60, rajada: 60, rebote: 45, investida: 45 }; // quão depressa o corpo 3D alcança a pose
const giroCurto = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class CorpoHeroi {
  constructor(cena, { sprite = false } = {}) {
    this.sprite = sprite; this.camada = sprite ? CAMADA.heroiPixel : CAMADA.heroi3d; this.cab = sprite ? PIXEL.cabeca : 1; this.per = sprite ? PIXEL.pernas : 1;
    const G = pecas(), O = this.osso = {}, no = (nome, pai, x, y, z) => { const o = O[nome] = new T.Object3D(); o.position.set(x, y, z); o.rotation.order = 'YXZ'; pai.add(o); return o; };
    this.uParte = []; this.malhas = [];
    const por = (nome, pai, cfg = {}) => {
      const m = new T.Mesh(G[nome], tinta({ pintar: PINTURA, uniforms: { uParte: { value: PARTE[nome] } }, chave: 'heroi', lados: nome === 'cabeca' ? T.DoubleSide : T.FrontSide }));
      m.castShadow = true; m.receiveShadow = nome !== 'rosto'; m.layers.set(this.camada); if (cfg.esc) m.scale.set(...cfg.esc); if (cfg.rot) m.rotation.set(...cfg.rot); if (cfg.pos) m.position.set(...cfg.pos);
      pai.add(m); this.malhas.push(m); if (!sprite) contornar(m); return m;
    };
    const raiz = this.raiz = no('raiz', cena, 0, 0, 0), q = no('quadril', raiz, 0, 0.66, 0), t = no('tronco', q, 0, 0.02, 0); por('tronco', t);
    const c = no('cabeca', t, 0, MED.tronco, 0.01); c.scale.setScalar(this.cab); por('cabeca', c); por('rosto', c); por('gola', t, { pos: [0, MED.tronco - 0.03, 0] });
    for (const [L, s] of [['E', 1], ['D', -1]]) {
      const o = no('omb' + L, t, MED.ombroX * s, MED.ombroY, -0.01), k = no('cot' + L, o, 0, -MED.braco, 0); por('braco', o); por('manopla', k, sprite ? { esc: [1.25, 1.1, 1.25] } : {}); por('lamina', k, { rot: [0, s > 0 ? 0 : Math.PI, 0], esc: sprite ? [1.35, 1.25, 1.6] : [1, 1, 1] });
      const x = no('cox' + L, q, MED.quadrilX * s, 0, 0), j = no('joe' + L, x, 0, -MED.coxa * this.per, 0), p = no('pe' + L, j, 0, -MED.canela * this.per, 0); por('coxa', x, { esc: [1, this.per, 1] }); por('canela', j, { esc: [1, this.per, 1] }); por('pe', p, sprite ? { esc: [1.15, 1.1, 1.15] } : {});
    }
    this.montarOlhos(c);
    const fita = (d) => { const f = new Fita({ camada: this.camada, ...d }); cena.add(f.malha); return f; }, w = sprite ? 1.25 : 1;
    this.fitas = [
      fita({ preso: t, local: [0.075, 0.06, -0.1], larguras: [0.075, 0.095, 0.1, 0.088, 0.066, 0.036, 0.004].map((l) => l * w), comprimento: 0.98, cor: '#28336e', queda: [0.22, -0.75, -0.8], leve: 0.35 }),
      fita({ preso: t, local: [-0.075, 0.06, -0.1], larguras: [0.075, 0.095, 0.1, 0.088, 0.066, 0.036, 0.004].map((l) => l * w), comprimento: 0.98, cor: '#28336e', queda: [-0.22, -0.75, -0.8], leve: 0.35 }),
      fita({ preso: t, local: [0.05, 0.4, -0.16], larguras: [0.035, 0.05, 0.055, 0.055, 0.052, 0.05, 0.05, 0.048].map((l) => l * w), comprimento: 0.92, cor: '#e2432c', queda: [0.35, 0.05, -1], leve: 0.78, giro: 0.5 }),
      fita({ preso: t, local: [-0.05, 0.4, -0.16], larguras: [0.035, 0.05, 0.055, 0.052, 0.05, 0.048].map((l) => l * w), comprimento: 0.62, cor: '#c93522', queda: [-0.35, 0, -1], leve: 0.72, giro: -0.5 }),
    ];
    this.rastro = new Rastro(cena, this.malhas, this.camada);
    this.p = { ...NEUTRA }; this.rumo = 0; this.passoT = 0; this.brilho = 0; this.quadro = -1;
  }
  montarOlhos(c) {
    const e = new T.SphereGeometry(1, 14, 10), mat = (cor) => new T.MeshBasicMaterial({ color: cor }), k = this.sprite ? 1.3 : 1; this.olhos = [];
    for (const s of [1, -1]) {
      const g = new T.Group(); g.position.set(0.075 * s, 0.197, 0.186); g.rotation.y = 0.36 * s; g.scale.set(k, k, 1); c.add(g); this.olhos.push(g);
      for (const [cor, x, y, z, a, b, d] of [['#fff6df', 0, 0, 0, 0.041, 0.05, 0.014], ['#e08a16', -0.004 * s, -0.004, 0.009, 0.028, 0.037, 0.01], ['#1b1326', -0.004 * s, -0.006, 0.015, 0.016, 0.026, 0.008], ['#ffffff', 0.008, 0.014, 0.022, 0.0075, 0.0095, 0.004]]) {
        const m = new T.Mesh(e, mat(cor)); m.position.set(x, y, z); m.scale.set(a, b, d); m.layers.set(this.camada); g.add(m);
      }
    }
  }
  reiniciar() { this.fitas.forEach((f) => f.reiniciar()); this.rastro.apagar(); }
  /** e: estado do herói (movimento.js). No sprite, tempo e direção andam em degraus. */
  passar(dt, e, tempo, x = e.x, z = e.z) {
    let est = e.quadro(tempo), passo = dt;
    if (this.sprite) {
      const alvo = Math.round(e.rumo / (2 * Math.PI) * PIXEL.direcoes) * 2 * Math.PI / PIXEL.direcoes; this.rumo = alvo;
      this.passoT += dt; const n = Math.floor(tempo * PIXEL.quadros); this.trocou = n !== this.quadro || est.acao !== this.acao || est.n !== this.golpe; this.acao = est.acao; this.golpe = est.n;
      if (this.trocou) { this.quadro = n; est.k = Math.floor(est.k * 4 + 0.5) / 4; est.fase = Math.round(est.fase / (Math.PI / 4)) * Math.PI / 4; this.p = pose(est); passo = this.passoT; this.passoT = 0; }
    } else {
      this.rumo += giroCurto(e.rumo - this.rumo) * Math.min(1, MOV.giro * dt); const alvo = pose(est), r = Math.min(1, dt * (VELOZ[est.acao] || 22));
      for (const n in alvo) this.p[n] += (n === 'gira' ? giroCurto(alvo[n] - this.p[n]) : alvo[n] - this.p[n]) * r; /* o giro segue pelo lado curto: o pião não desenrola ao acabar */ this.trocou = true;
    }
    this.aplicar(e, tempo, x, z);
    if (this.trocou) this.fitas.forEach((f) => f.passar(Math.max(passo, 1e-3), tempo));
    this.rastro.passar(dt, est.acao === 'investida' || est.acao === 'devolve' || (est.acao === 'golpe' && GOLPES[est.n].lado === 0 && est.k > 0.14 && est.k < 0.75), this.sprite ? 0.05 : 0.028, x, z);
    const b = e.piscaDano > 0 ? 0.75 * (Math.sin(tempo * 45) > 0 ? 1 : 0) : 0; if (b !== this.brilho) { this.brilho = b; this.malhas.forEach((m) => { m.material.userData.u.uBrilho.value = b; }); }
  }
  aplicar(e, tempo, x, z) {
    const O = this.osso, p = this.p, L1 = MED.coxa * this.per, L2 = MED.canela * this.per, perna = (c, j) => L1 * Math.cos(c) + L2 * Math.cos(c + j);
    O.raiz.position.set(x, 0, z); O.raiz.rotation.y = this.rumo + p.gira;
    O.quadril.position.y = Math.max(perna(p.coxE, p.joeE), perna(p.coxD, p.joeD)) + MED.pe + p.alto; // sempre há um pé no chão (menos nos saltos)
    O.quadril.rotation.set(p.incl * 0.25, 0, p.tomba); O.tronco.rotation.set(p.incl * 0.75, p.torce, 0); O.cabeca.rotation.set(p.cabX, p.cabY, 0);
    O.ombE.rotation.set(p.ombEx, p.ombEy, p.ombEz); O.ombD.rotation.set(p.ombDx, p.ombDy, p.ombDz); O.cotE.rotation.x = p.cotE; O.cotD.rotation.x = p.cotD;
    O.coxE.rotation.set(p.coxE - p.incl * 0.25, 0, p.abre); O.coxD.rotation.set(p.coxD - p.incl * 0.25, 0, -p.abre); O.joeE.rotation.x = p.joeE; O.joeD.rotation.x = p.joeD;
    O.peE.rotation.x = -(p.coxE + p.joeE) * 0.75; O.peD.rotation.x = -(p.coxD + p.joeD) * 0.75;
    const pisca = tempo % 3.7 < 0.11 || e.acao === 'caido' ? 0.12 : 1; this.olhos.forEach((o) => { o.scale.y = pisca * (this.sprite ? 1.3 : 1); });
  }
}

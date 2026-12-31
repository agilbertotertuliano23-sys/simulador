// Quem guarda a fazenda: o espantalho que pula num pé só, o latão que atropela e a Dona Moenda, um moinho que anda.
import * as T from 'three';
import { tinta, contornar, Junta } from './materiais.js';
import { velas } from './mundo.js';
import { PIXEL } from './constantes.js';

const cil = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), cx = (l, a, p) => new T.BoxGeometry(l, a, p), torno = (pts, n = 18) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n), PI = Math.PI;
const curto = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const MODELOS = {
  espantalho() {
    const pau = new Junta().por(cil(0.045, 0.055, 0.8, 8), '#8a5a3a', { pos: [0, 0.42, 0] }).por(cil(0.11, 0.13, 0.08, 10), '#5c3a2a', { pos: [0, 0.04, 0] }), c = new Junta(), palha = new T.ConeGeometry(0.035, 0.26, 4);
    c.por(torno([[0.3, 0], [0.27, 0.12], [0.19, 0.36], [0.17, 0.52], [0.06, 0.58]]), '#4d6a9a').por(cx(0.14, 0.15, 0.02), '#e0a63a', { pos: [0.12, 0.17, 0.235], rot: [-0.25, 0.3, 0.2] }).por(cx(0.12, 0.12, 0.02), '#d8584a', { pos: [-0.11, 0.35, 0.18], rot: [-0.2, -0.3, -0.3] }).por(cil(0.205, 0.215, 0.05, 16), '#e6cda2', { pos: [0, 0.32, 0] });
    for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2; c.por(palha, k % 2 ? '#e8c25a' : '#cf9a35', { pos: [Math.cos(a) * 0.25, -0.05, Math.sin(a) * 0.25], rot: [Math.sin(a) * -0.4 + PI, 0, Math.cos(a) * 0.4] }); if (k % 2) c.por(palha, '#e8c25a', { pos: [Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13], rot: [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], esc: 0.7 }); }
    c.por(new T.SphereGeometry(0.2, 18, 14), '#e0bf8c', { pos: [0, 0.76, 0], esc: [1, 1.02, 0.94] }); for (const s of [-1, 1]) c.por(cil(0.042, 0.042, 0.025, 12), '#231f33', { pos: [s * 0.078, 0.79, 0.178], rot: [PI / 2 - 0.1, 0, -s * 0.35] });
    for (let k = -3; k <= 3; k++) c.por(cx(0.013, 0.045, 0.012), '#5c2f2a', { pos: [k * 0.032, 0.685 + Math.abs(k) * 0.008, 0.176 - Math.abs(k) * 0.006] }); c.por(cx(0.2, 0.011, 0.012), '#5c2f2a', { pos: [0, 0.688, 0.177] }).por(new T.ConeGeometry(0.03, 0.12, 6), '#d8584a', { pos: [0, 0.745, 0.23], rot: [PI / 2, 0, 0] });
    c.por(torno([[0.42, 0], [0.4, 0.035], [0.2, 0.09], [0.17, 0.2], [0.03, 0.34], [0, 0.34]], 20), '#e8c25a', { pos: [0, 0.86, -0.01], rot: [-0.12, 0, 0.08] }).por(torno([[0.4, 0.01], [0.18, 0.07], [0, 0.07]], 20), '#a8772c', { pos: [0, 0.85, -0.01], rot: [-0.12, 0, 0.08] }).por(cil(0.183, 0.205, 0.05, 18), '#d8432f', { pos: [0, 0.98, -0.02], rot: [-0.12, 0, 0.08] });
    const b = new Junta().por(cil(0.03, 0.03, 0.96, 8), '#8a5a3a', { rot: [0, 0, PI / 2] }); for (const s of [-1, 1]) { b.por(cil(0.075, 0.1, 0.3, 10), '#4d6a9a', { pos: [s * 0.25, 0, 0], rot: [0, 0, s * PI / 2] }); for (let k = 0; k < 5; k++) b.por(palha, '#e8c25a', { pos: [s * 0.52, 0, 0], rot: [k * 1.25, 0, -s * (PI / 2 + 0.25)], esc: 0.9 }); }
    b.por(cil(0.024, 0.024, 1.25, 7), '#a87048', { pos: [-0.46, 0.02, 0.3], rot: [PI / 2 - 0.2, 0, 0] }).por(cx(0.27, 0.035, 0.2), '#8a8ba4', { pos: [-0.46, 0.04, 0.9], rot: [0.9, 0, 0] }).por(cil(0.045, 0.045, 0.09, 8), '#5c5c78', { pos: [-0.46, 0.13, 0.88], rot: [PI / 2, 0, 0] });
    return { pau: pau.pronta(), corpo: c.pronta(), bracos: b.pronta() };
  },
  latao() {
    const c = new Junta().por(torno([[0, 0], [0.34, 0], [0.38, 0.06], [0.38, 0.52], [0.34, 0.64], [0.21, 0.76], [0.2, 0.88], [0.26, 0.92]], 22), '#b9bccb').por(cil(0.392, 0.392, 0.17, 22), '#3d7fa0', { pos: [0, 0.3, 0] }).por(torno([[0.27, 0], [0.28, 0.06], [0.1, 0.12], [0, 0.12]], 20), '#8a8ba4', { pos: [0, 0.91, 0] }).por(new T.TorusGeometry(0.085, 0.022, 6, 14, PI), '#5c5c78', { pos: [0, 1.02, 0] });
    for (const y of [0.09, 0.56]) c.por(new T.TorusGeometry(0.385, 0.022, 6, 24), '#8a8ba4', { pos: [0, y, 0], rot: [PI / 2, 0, 0] }); for (const s of [-1, 1]) { c.por(new T.TorusGeometry(0.12, 0.025, 6, 12), '#5c5c78', { pos: [s * 0.36, 0.62, 0], rot: [0, 0, 0] }).por(cx(0.13, 0.05, 0.03), '#ffcf4a', { pos: [s * 0.1, 0.5, 0.375], rot: [0, s * 0.25, -s * 0.32] }).por(cx(0.16, 0.035, 0.05), '#231f33', { pos: [s * 0.1, 0.545, 0.378], rot: [0, s * 0.25, -s * 0.32] }); }
    const r = new Junta(); for (const s of [-1, 1]) { r.por(cil(0.25, 0.25, 0.08, 18), '#7a4a35', { pos: [s * 0.42, 0, 0], rot: [0, 0, PI / 2] }).por(cil(0.17, 0.17, 0.09, 18), '#c98a3a', { pos: [s * 0.42, 0, 0], rot: [0, 0, PI / 2] }); for (let k = 0; k < 3; k++) r.por(cx(0.1, 0.44, 0.04), '#7a4a35', { pos: [s * 0.42, 0, 0], rot: [k * PI / 3, 0, 0] }); }
    return { corpo: c.pronta(), rodas: r.pronta() };
  },
  moenda() {
    const c = new Junta().por(torno([[0, 0], [1.2, 0], [1.24, 0.1], [1.1, 1], [0.95, 2], [0.84, 2.7], [0, 2.7]], 26), '#fbf1dc').por(torno([[1.27, 0], [1.29, 0.12], [1.2, 0.55], [1.17, 0.55]], 26), '#3d7fa0').por(torno([[1.12, 0], [1.1, 0.08], [0.6, 0.62], [0.05, 1.05], [0, 1.05]], 22), '#c4573a', { pos: [0, 2.66, 0] });
    for (let k = 0; k < 22; k++) { const a = k / 22 * PI * 2; c.por(cil(0.03, 0.06, 1.42, 5), '#e07a55', { pos: [Math.sin(a) * 0.6, 3.2, Math.cos(a) * 0.6], rot: [-Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78] }); }
    for (const s of [-1, 1]) { c.por(cil(0.25, 0.25, 0.14, 20), '#326a88', { pos: [s * 0.4, 1.78, 0.9], rot: [PI / 2 - 0.12, 0, -s * 0.4] }).por(cil(0.185, 0.185, 0.17, 20), '#ffb52e', { pos: [s * 0.4, 1.78, 0.905], rot: [PI / 2 - 0.12, 0, -s * 0.4] }).por(cx(0.06, 0.2, 0.2), '#5c1f24', { pos: [s * 0.4, 1.78, 0.93], rot: [0, s * 0.4, 0] }).por(cx(0.55, 0.1, 0.14), '#7a4a35', { pos: [s * 0.4, 2.06, 0.93], rot: [0, s * 0.4, -s * 0.35] }); }
    c.por(cx(0.95, 0.62, 0.2), '#3a1d2e', { pos: [0, 0.95, 1.03], rot: [-0.13, 0, 0] }).por(cx(1.12, 0.12, 0.26), '#326a88', { pos: [0, 1.3, 1.0], rot: [-0.13, 0, 0] }); for (let k = -2; k <= 2; k++) c.por(new T.ConeGeometry(0.095, 0.22, 4), '#fff4d6', { pos: [k * 0.19, 1.16, 1.11], rot: [PI, 0.78, 0] }).por(new T.ConeGeometry(0.085, 0.18, 4), '#fff4d6', { pos: [k * 0.19 + 0.05, 0.73, 1.15], rot: [0, 0.78, 0] });
    c.por(cil(0.11, 0.11, 0.5, 10), '#8a5a3a', { pos: [0, 2.42, 1.0], rot: [PI / 2, 0, 0] }); const p = new Junta().por(cil(0.17, 0.13, 0.95, 10), '#8a5a3a', { pos: [0, -0.42, 0] }).por(cil(0.185, 0.185, 0.12, 10), '#e0a63a', { pos: [0, -0.7, 0] }); for (const k of [-1, 0, 1]) p.por(new T.ConeGeometry(0.13, 0.62, 8), '#c98a3a', { pos: [k * 0.2, -0.95, 0.2], rot: [PI / 2, 0, -k * 0.35] }); p.por(new T.ConeGeometry(0.1, 0.4, 8), '#c98a3a', { pos: [0, -0.95, -0.25], rot: [-PI / 2, 0, 0] });
    return { corpo: c.pronta(), perna: p.pronta(), pas: velas(1.75, '#fff4d6', '#e2432c') };
  },
};
const feitos = {}, modelo = (n) => (feitos[n] ??= MODELOS[n]());

class Inimigo {
  constructor(cena, x, z, nome) { Object.assign(this, { cena, x, z, nome, rumo: 0, estado: 'anda', t: Math.random(), relogio: Math.random() * 3, pisca: 0, kx: 0, kz: 0, aviso: null, some: 0, idade: 0 }); this.grupo = new T.Group(); cena.add(this.grupo); this.mat = tinta({ vertices: true, borda: 0.25, chave: 'fixo' }); this.partes = {}; }
  peca(nome, geo, pai = this.grupo) { const m = new T.Mesh(geo, this.mat); m.castShadow = m.receiveShadow = true; contornar(m); pai.add(m); return (this.partes[nome] = m); }
  mudar(e) { this.estado = e; this.t = 0; }
  sofrer(dano, dx, dz, forca = 6) { if (this.vida <= 0) return; this.vida -= this.estado === 'tonto' ? dano * 1.5 : dano; this.pisca = 0.12; this.kx = dx * forca / this.massa; this.kz = dz * forca / this.massa; if (this.vida <= 0) { this.vida = 0; this.largarAviso(); this.mudar('morto'); } }
  largarAviso() { this.aviso?.dono.soltar(this.aviso.marca); this.aviso = null; }
  marcar(c, x, z, tx, tz, rumo, dur, faixa) { const marca = c.avisos.marcar(x, z, tx, tz, rumo, dur, faixa); this.aviso = marca && { marca, dono: c.avisos }; }
  passar(dt, c) {
    this.t += dt; this.idade += dt; this.relogio += dt; this.pisca = Math.max(0, this.pisca - dt); this.mat.userData.u.uBrilho.value = this.pisca > 0 ? 0.8 : 0;
    this.x += this.kx * dt; this.z += this.kz * dt; const f = Math.exp(-8 * dt); this.kx *= f; this.kz *= f;
    if (this.estado === 'morto') { this.some = Math.min(1, this.t / 0.45); return this.some < 1; }
    const dx = c.heroi.x - this.x, dz = c.heroi.z - this.z; this.d = Math.hypot(dx, dz) || 1; this.paraHeroi = Math.atan2(dx, dz); this.agir(dt, c, dx / this.d, dz / this.d); c.mundo.resolver(this, this.raio); return true;
  }
  virar(dt, v) { this.rumo += curto(this.paraHeroi - this.rumo) * Math.min(1, v * dt); }
  /** Cada vista pede a pose: contínua no 3D, em degraus e 4 direções no pixel. */
  posar(pixel) {
    const r = this.relogio, t = this.t, rumo = pixel ? Math.round(this.rumo / (PI / 2)) * PI / 2 : this.rumo, passo = (v) => (pixel ? Math.floor(v * PIXEL.quadros) / PIXEL.quadros : v), k = (1 - this.some) * Math.min(1, 0.1 + this.idade * 3.5);
    this.grupo.position.set(this.x, 0, this.z); this.grupo.rotation.set(0, rumo + this.some * 4, 0); this.grupo.scale.set((this.escala || 1) * (1 + this.some * 0.3) * Math.max(k, 0.01), (this.escala || 1) * Math.max(k, 0.01), (this.escala || 1) * (1 + this.some * 0.3) * Math.max(k, 0.01)); this.mexer(passo(r), passo(t));
  }
  remover() { this.largarAviso(); this.cena.remove(this.grupo); this.mat.dispose(); }
}

export class Espantalho extends Inimigo {
  constructor(cena, x, z, { boneco = false } = {}) { super(cena, x, z, 'Espantalho'); const G = modelo('espantalho'); this.vida = this.cheia = 40; this.raio = 0.42; this.massa = 1; this.altura = 2.25; this.boneco = boneco; this.valor = 9; this.peca('pau', G.pau); const c = this.peca('corpo', G.corpo); c.position.y = 0.72; this.peca('bracos', G.bracos, c).position.y = 0.44; }
  agir(dt, c, ux, uz) {
    if (this.boneco) { this.virar(dt, 4); return; }
    if (this.estado === 'anda') { this.virar(dt, 6); const s = this.relogio % 0.52 / 0.52, v = s < 0.62 ? 4.4 : 0; if (this.d > 1.5) { this.x += ux * v * dt; this.z += uz * v * dt; } if (this.d < 2 && this.t > 0.5 && c.vez(this)) { this.mudar('aviso'); this.gx = this.x + Math.sin(this.rumo) * 1.15; this.gz = this.z + Math.cos(this.rumo) * 1.15; this.marcar(c, this.gx, this.gz, 2.7, 2.7, 0, 0.52, false); } }
    else if (this.estado === 'aviso' && this.t > 0.52) { this.mudar('golpe'); this.aviso = null; c.bater(this.gx, this.gz, 1.35, 9, this); }
    else if (this.estado === 'golpe' && this.t > 0.95) this.mudar('anda');
  }
  mexer(r, t) {
    const s = r % 0.52 / 0.52, { pau, corpo, bracos } = this.partes, pula = this.estado === 'anda' && !this.boneco ? Math.max(0, Math.sin(PI * Math.min(1, s / 0.62))) * 0.34 : 0, amassa = this.estado === 'anda' && !this.boneco && s > 0.62 ? 0.12 * Math.sin(PI * (s - 0.62) / 0.38) : 0, inc = this.pisca > 0 ? -0.35 : 0;
    pau.position.y = pula; corpo.position.y = 0.72 + pula - amassa; corpo.rotation.set(inc + 0.1 * Math.sin(r * 3), 0, 0.07 * Math.sin(r * 5)); let y = 0.12 * Math.sin(r * 4), x = 0;
    if (this.estado === 'aviso') { const k = Math.min(1, t / 0.35); x = -1.5 * k; y = -0.35 * k; corpo.rotation.x = -0.22 * k; } else if (this.estado === 'golpe') { const k = Math.min(1, t / 0.09), v = Math.max(0, (t - 0.45) / 0.5); x = (-1.5 + 2.2 * k) * (1 - v); corpo.rotation.x = 0.5 * k * (1 - v); y = 0.2 * k; } bracos.rotation.set(x, y, 0);
  }
}

export class Latao extends Inimigo {
  constructor(cena, x, z) { super(cena, x, z, 'Latão'); const G = modelo('latao'); this.vida = this.cheia = 55; this.raio = 0.5; this.massa = 2; this.altura = 1.6; this.valor = 13; this.peca('rodas', G.rodas).position.y = 0.25; this.peca('corpo', G.corpo).position.y = 0.24; this.giro = 0; }
  agir(dt, c, ux, uz) {
    if (this.estado === 'anda') { this.virar(dt, 3.5); const v = this.d > 5.5 ? 2.6 : this.d < 3.5 ? -1.8 : 0; this.x += ux * v * dt; this.z += uz * v * dt; this.giro += v * dt * 4; if (this.d < 8.5 && this.t > 1.1 && c.vez(this)) { this.mudar('aviso'); this.rumo = this.paraHeroi; this.ux = ux; this.uz = uz; this.marcar(c, this.x + ux * 4.4, this.z + uz * 4.4, 1.15, 8.8, this.rumo + PI, 0.68, true); } }
    else if (this.estado === 'aviso' && this.t > 0.68) { this.mudar('corre'); this.aviso = null; this.pegou = false; }
    else if (this.estado === 'corre') { const v = 15; let bate = false; for (let i = 0; i < 2; i++) { this.x += this.ux * v * dt / 2; this.z += this.uz * v * dt / 2; bate ||= c.mundo.resolver(this, this.raio); } this.giro += v * dt * 4; if (!this.pegou && Math.hypot(c.heroi.x - this.x, c.heroi.z - this.z) < 1) this.pegou = c.heroi.sofrer(14, this.ux, this.uz); if (bate) { this.mudar('tonto'); c.tremer(0.25); } else if (this.t > 0.58) this.mudar('freia'); }
    else if (this.estado === 'freia' && this.t > 0.5) this.mudar('anda'); else if (this.estado === 'tonto' && this.t > 1.5) this.mudar('anda');
  }
  mexer(r, t) { const { corpo, rodas } = this.partes; rodas.rotation.x = this.giro; corpo.position.y = 0.24 + 0.02 * Math.abs(Math.sin(r * 9)); corpo.position.x = this.estado === 'aviso' ? 0.03 * Math.sin(r * 60) : 0; corpo.rotation.set(this.estado === 'aviso' ? -0.32 : this.estado === 'corre' ? 0.34 : this.estado === 'freia' ? -0.2 * (1 - t * 2) : 0, 0, this.estado === 'tonto' ? 0.28 * Math.sin(r * 9) : 0); }
}

export class Moenda extends Inimigo {
  constructor(cena, x, z) { super(cena, x, z, 'Dona Moenda'); const G = modelo('moenda'); this.vida = this.cheia = 760; this.raio = 1.25; this.massa = 60; this.altura = 5.4; this.valor = 0; this.chefe = true; this.n = 0; this.pas = 0; this.velPas = 1.2; const c = this.peca('corpo', G.corpo); c.position.y = 0.95; this.peca('pas', G.pas, c).position.set(0, 2.42, 1.28); this.peca('pE', G.perna).position.set(0.55, 0.98, 0); this.peca('pD', G.perna).position.set(-0.55, 0.98, 0); }
  get brava() { return this.vida < this.cheia / 2; }
  agir(dt, c, ux, uz) {
    this.velPas += ((this.estado === 'gira' || this.estado === 'avisoGira' ? 16 : 1.4) - this.velPas) * Math.min(1, dt * 3); if (this.estado !== 'tonto') this.pas += this.velPas * dt;
    if (this.estado === 'anda') {
      this.virar(dt, 2.4); const v = this.brava ? 2.7 : 2.1; if (this.d > 2.4) { this.x += ux * v * dt; this.z += uz * v * dt; } if (this.t < (this.brava ? 1 : 1.5)) return; const g = this.n++ % 3;
      if (g === 0 || (g === 2 && this.d < 4)) { this.mudar('avisoPisa'); this.marcar(c, this.x, this.z, 7.2, 7.2, 0, 0.85, false); } else if (g === 1) { this.mudar('avisoGira'); this.rajada = 0; } else { this.mudar('avisoCorre'); this.rumo = this.paraHeroi; this.ux = ux; this.uz = uz; this.marcar(c, this.x + ux * 5.5, this.z + uz * 5.5, 2.8, 11, this.rumo + PI, 0.9, true); }
    } else if (this.estado === 'avisoPisa' && this.t > 0.85) { this.mudar('cansa'); this.aviso = null; c.bater(this.x, this.z, 3.6, 16, this); c.tremer(0.7); c.poeira(this.x, this.z, 3.2); if (this.brava) for (let k = 0; k < 10; k++) c.semear(this.x, this.z, k / 10 * PI * 2, 6.5, 8); }
    else if (this.estado === 'avisoGira') { this.virar(dt, 2.5); if (this.t > 0.7) this.mudar('gira'); }
    else if (this.estado === 'gira') { this.virar(dt, 1.2); const total = this.brava ? 7 : 5; if (this.rajada < total && this.t > this.rajada * 0.33) { const m = this.brava ? 7 : 5; for (let k = 0; k < m; k++) c.semear(this.x + Math.sin(this.rumo) * 1.4, this.z + Math.cos(this.rumo) * 1.4, this.rumo + (k - (m - 1) / 2) * 0.3 + (this.rajada % 2 ? 0.15 : 0), 7, 8); this.rajada++; } if (this.t > total * 0.33 + 0.2) this.mudar('tonto'); }
    else if (this.estado === 'avisoCorre' && this.t > 0.9) { this.mudar('corre'); this.aviso = null; this.pegou = false; }
    else if (this.estado === 'corre') { let bate = false; for (let i = 0; i < 2; i++) { this.x += this.ux * 7 * dt; this.z += this.uz * 7 * dt; bate ||= c.mundo.resolver(this, this.raio); } if (!this.pegou && Math.hypot(c.heroi.x - this.x, c.heroi.z - this.z) < 1.8) this.pegou = c.heroi.sofrer(18, this.ux, this.uz); if (bate) c.tremer(0.6); if (bate || this.t > 0.65) this.mudar(bate ? 'tonto' : 'cansa'); }
    else if (this.estado === 'cansa' && this.t > 0.8) this.mudar('anda'); else if (this.estado === 'tonto' && this.t > 2.1) { this.mudar('anda'); if (this.brava && !this.chamou) { this.chamou = true; c.reforco(); } }
  }
  mexer(r, t) {
    const { corpo, pas, pE, pD } = this.partes, e = this.estado, anda = e === 'anda' || e === 'corre', f = r * (e === 'corre' ? 13 : 6.5), a = anda ? Math.sin(f) * 0.55 : 0; pas.rotation.z = this.pas; let y = 0.95, x = 0, z = anda ? Math.sin(f) * 0.07 : 0;
    pE.rotation.x = a; pD.rotation.x = -a; pE.position.y = 0.98 + (anda ? Math.max(0, Math.cos(f)) * 0.2 : 0); pD.position.y = 0.98 + (anda ? Math.max(0, -Math.cos(f)) * 0.2 : 0); if (anda) y += Math.abs(Math.cos(f)) * 0.07;
    if (e === 'avisoPisa') { const k = Math.min(1, t / 0.75), s = Math.sin(PI * 0.5 * k) * 1.1; y += s; pE.position.y += s; pD.position.y += s; x = -0.08; } else if (e === 'cansa') { const k = Math.max(0, 1 - t / 0.35); y -= 0.38 * k; } else if (e === 'tonto') { y -= 0.42 * Math.min(1, t * 4) * (t > 1.8 ? (2.1 - t) / 0.3 : 1); z = 0.09 * Math.sin(r * 5); x = 0.12; } else if (e === 'avisoCorre') { x = -0.2 * Math.min(1, t * 2); } else if (e === 'corre') x = 0.2; else if (e === 'avisoGira') x = -0.07 * Math.sin(r * 30); corpo.position.y = y; corpo.rotation.set(x, 0, z);
  }
}

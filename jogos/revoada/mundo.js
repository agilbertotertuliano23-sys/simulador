// A fazenda de vento: muros, porteiras, casa, fardos, montes de sal, ipês e moinhos; e os sólidos que barram quem anda.
import * as T from 'three';
import { tinta, contornar, Junta, sorte } from './materiais.js';
import { AREAS, PASSAGEM } from './constantes.js';
import { criarChao } from './chao.js';
import { Trigal } from './trigo.js';

const E = 0.8, cx = (l, a, p) => new T.BoxGeometry(l, a, p), cil = (r0, r1, h, n = 12) => new T.CylinderGeometry(r0, r1, h, n);

export class Mundo {
  constructor(cena) {
    this.cena = cena; this.caixas = []; this.rodas = []; this.giram = []; this.s = sorte(77); cena.add(criarChao()); this.trigal = new Trigal(cena);
    const t = AREAS.terreiro, g = AREAS.trigal, s = AREAS.salina, P = PASSAGEM;
    const muro = new Junta(), cerca = new Junta(), sal = new Junta();
    const volta = (a, feitio, junta, norte, sul) => {
      const seg = (x0, z0, x1, z1) => { this.caixas.push({ x0, z0, x1, z1 }); feitio.call(this, junta, x0, z0, x1, z1); };
      seg(a.x0 - E, a.z0 - E, a.x0, a.z1 + E); seg(a.x1, a.z0 - E, a.x1 + E, a.z1 + E);
      for (const [z0, z1, vao] of [[a.z0 - E, a.z0, norte], [a.z1, a.z1 + E, sul]]) if (vao) { seg(a.x0, z0, -P, z1); seg(P, z0, a.x1, z1); } else seg(a.x0, z0, a.x1, z1);
    };
    volta(t, this.pedra, muro, true, false); volta(g, this.estacas, cerca, true, true); volta(s, this.blocos, sal, false, true);
    for (const [z0, z1] of [[g.z1 + E, t.z0 - E], [s.z1 + E, g.z0 - E]]) for (const x of [-P - E, P]) { this.caixas.push({ x0: x, z0, x1: x + E, z1 }); this.pedra(muro, x, z0, x + E, z1); }
    for (const j of [muro, cerca, sal]) this.fixo(j.pronta(), true, false);
    this.porteiras = [this.porteira((g.z1 + t.z0) / 2), this.porteira((s.z1 + g.z0) / 2)];
    this.casa(-10.6, -7.3); this.sacaria(10.6, -7.6); this.soltos(); this.arvores(); this.moinhos();
  }
  fixo(geo, sombra = true, traco = true) { const m = new T.Mesh(geo, this.mat ??= tinta({ vertices: true, borda: 0.12, chave: 'fixo' })); m.castShadow = sombra; m.receiveShadow = true; if (traco) contornar(m); this.cena.add(m); return m; }

  // ---- muros ----
  pedra(j, x0, z0, x1, z1) {
    const longo = x1 - x0 > z1 - z0, L = longo ? x1 - x0 : z1 - z0, s = this.s, cores = ['#efe2cb', '#e2d0b2', '#d6c2a4', '#f5ead6'];
    for (let y = 0; y < 2; y++) for (let p = 0; p < L - 0.02;) { const c = Math.min(L - p, 0.55 + s() * 0.5), l = c - 0.03, a = 0.33, m = p + c / 2, w = E - 0.08 - s() * 0.06; j.por(cx(longo ? l : w, a - 0.02, longo ? w : l), cores[s() * 4 | 0], { pos: longo ? [x0 + m, 0.17 + y * a, (z0 + z1) / 2] : [(x0 + x1) / 2, 0.17 + y * a, z0 + m], tom: (s() - 0.5) * 0.05 }); p += c; }
    for (let p = 0; p < L - 0.02;) { const c = Math.min(L - p, 0.42), m = p + c / 2; j.por(cil(E * 0.62, E * 0.62, c - 0.03, 10), '#c4573a', { pos: longo ? [x0 + m, 0.62, (z0 + z1) / 2] : [(x0 + x1) / 2, 0.62, z0 + m], rot: longo ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], esc: longo ? [0.45, 1, 1] : [1, 1, 0.45], tom: (s() - 0.5) * 0.07 }); p += c; }
  }
  estacas(j, x0, z0, x1, z1) {
    const longo = x1 - x0 > z1 - z0, L = longo ? x1 - x0 : z1 - z0, s = this.s, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let p = 0.2; p < L; p += 1.5) { const h = 1.05 + s() * 0.12, pos = longo ? [x0 + p, h / 2, mz] : [mx, h / 2, z0 + p]; j.por(cil(0.09, 0.11, h, 7), '#8a5a3a', { pos, rot: [(s() - 0.5) * 0.08, 0, (s() - 0.5) * 0.08], tom: (s() - 0.5) * 0.06 }); }
    for (const y of [0.42, 0.8]) j.por(cx(longo ? L : 0.07, 0.11, longo ? 0.07 : L), '#a87048', { pos: [mx, y, mz], tom: y > 0.5 ? 0.03 : 0 });
    for (let p = 0.4; p < L; p += 0.85) { const r = 0.34 + s() * 0.16, o = (s() - 0.5) * 0.3, lado = (x0 < 0 && !longo) || (longo && z0 < -40) ? -1 : 1, f = 0.55; j.por(new T.IcosahedronGeometry(r, 1), ['#3f7a55', '#4f8c58', '#356a50'][s() * 3 | 0], { pos: longo ? [x0 + p, r * 0.7, mz + f * lado + o * 0.4] : [mx + f * lado + o * 0.4, r * 0.7, z0 + p], esc: [1, 0.9, 1] }); }
  }
  blocos(j, x0, z0, x1, z1) {
    const longo = x1 - x0 > z1 - z0, L = longo ? x1 - x0 : z1 - z0, s = this.s;
    for (let y = 0; y < 2; y++) for (let p = 0; p < L - 0.02;) { const c = Math.min(L - p, 0.75 + (y ? s() * 0.8 : 0.2)), m = p + c / 2, w = E - y * 0.2; if (!(y && s() < 0.22)) j.por(cx(longo ? c - 0.04 : w, 0.38, longo ? w : c - 0.04), ['#fff5ec', '#f3dcd8', '#eccdcd'][s() * 3 | 0], { pos: longo ? [x0 + m, 0.19 + y * 0.38, (z0 + z1) / 2] : [(x0 + x1) / 2, 0.19 + y * 0.38, z0 + m], rot: [0, (s() - 0.5) * 0.05, 0] }); p += c; }
  }
  porteira(z) {
    const folhas = [], caixa = { x0: -PASSAGEM, z0: z - 0.25, x1: PASSAGEM, z1: z + 0.25 }; this.caixas.push(caixa);
    for (const s of [-1, 1]) {
      const j = new Junta(), w = PASSAGEM - 0.08; for (const y of [0.3, 0.62, 0.94]) j.por(cx(w, 0.13, 0.07), '#3d7fa0', { pos: [-s * w / 2, y, 0], tom: y * 0.05 }); for (const x of [0.06, w - 0.06]) j.por(cx(0.12, 0.92, 0.09), '#326a88', { pos: [-s * x, 0.6, 0] });
      j.por(cx(w * 1.12, 0.1, 0.06), '#4d94b4', { pos: [-s * w / 2, 0.62, 0.02], rot: [0, 0, s * 0.33] }); const m = this.fixo(j.pronta()); m.position.set(s * PASSAGEM, 0, z); folhas.push(m);
      const k = new Junta(); k.por(cil(0.16, 0.19, 1.7, 8), '#8a5a3a', { pos: [s * (PASSAGEM + 0.12), 0.85, z] }).por(new T.ConeGeometry(0.26, 0.28, 8), '#c4573a', { pos: [s * (PASSAGEM + 0.12), 1.82, z] }); this.fixo(k.pronta());
    }
    return { folhas, caixa, aberta: 0, alvo: 0, z };
  }
  abrir(i, sim = true) { this.porteiras[i].alvo = sim ? 1 : 0; }
  fecharTudo() { this.porteiras.forEach((p) => { p.alvo = 0; }); }

  // ---- construções e objetos ----
  casa(x, z) {
    const j = new Junta(), L = 5.6, P = 3.6, H = 2.3; this.caixas.push({ x0: AREAS.terreiro.x0, z0: AREAS.terreiro.z0, x1: x + L / 2, z1: z + P / 2 }); // encosta nos muros: sem vão para se espremer
    j.por(cx(L, H, P), '#fbf1dc', { pos: [x, H / 2, z] }).por(cx(L + 0.06, 0.42, P + 0.06), '#3d7fa0', { pos: [x, 0.21, z] });
    const f = z + P / 2 + 0.02; j.por(cx(1.0, 1.7, 0.08), '#326a88', { pos: [x, 0.86, f] }).por(cx(1.22, 0.13, 0.12), '#c98a3a', { pos: [x, 1.76, f] }); for (const s of [-1, 1]) j.por(cx(0.45, 1.6, 0.06), '#4d94b4', { pos: [x + s * 0.24, 0.84, f + 0.04] });
    for (const s of [-1, 1]) { j.por(cx(0.95, 0.95, 0.06), '#26304f', { pos: [x + s * 1.85, 1.3, f] }); for (const q of [-1, 1]) j.por(cx(0.42, 0.95, 0.07), '#4d94b4', { pos: [x + s * 1.85 + q * 0.68, 1.3, f + 0.05], rot: [0, -q * 0.35, 0] }); j.por(cx(1.05, 0.2, 0.26), '#a5552f', { pos: [x + s * 1.85, 0.72, f + 0.12] }); for (let k = -2; k <= 2; k++) j.por(new T.IcosahedronGeometry(0.13, 0), k % 2 ? '#e2432c' : '#f093b4', { pos: [x + s * 1.85 + k * 0.2, 0.9, f + 0.14] }); }
    const telha = cil(0.13, 0.13, 1, 7); for (const s of [-1, 1]) { j.por(cx(L + 0.7, 0.1, 2.35), '#a94a32', { pos: [x, H + 0.62, z + s * 0.98], rot: [s * 0.62, 0, 0] }); for (let k = 0; k < 24; k++) j.por(telha, '#cf6242', { pos: [x - (L + 0.6) / 2 + 0.13 + k * 0.265, H + 0.68, z + s * 0.98], rot: [Math.PI / 2 + s * 0.62, 0, 0], esc: [1, 2.35, 0.7], tom: (this.s() - 0.5) * 0.08 }); }
    for (const s of [-1, 1]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, H, -P / 2, 0, H, P / 2, 0, H + 1.28, 0], 3)); g.setIndex(s > 0 ? [0, 2, 1] : [0, 1, 2]); g.computeVertexNormals(); j.por(g, '#fbf1dc', { pos: [x + s * L / 2, 0, z] }); }
    j.por(cil(0.15, 0.15, L + 0.75, 8), '#b7523a', { pos: [x, H + 1.32, z], rot: [0, 0, Math.PI / 2] }).por(cx(0.55, 1.1, 0.55), '#efe2cb', { pos: [x + 1.7, H + 1.2, z - 0.7] }).por(cx(0.7, 0.14, 0.7), '#c4573a', { pos: [x + 1.7, H + 1.8, z - 0.7] }); this.fixo(j.pronta());
  }
  sacaria(x, z) {
    const j = new Junta(), saco = new T.SphereGeometry(0.42, 12, 9), cor = ['#d9b98a', '#cda874', '#e6cda2'];
    [[0, 0, 0], [0.85, 0, 0.1], [1.7, 0, -0.05], [0.4, 0.55, 0], [1.25, 0.55, 0.05], [0.85, 1.08, 0]].forEach(([a, y, b], i) => { j.por(saco, cor[i % 3], { pos: [x + a, 0.3 + y, z + b], esc: [1.1, 0.75, 0.85], rot: [0, i, 0] }).por(cil(0.05, 0.12, 0.16, 7), cor[(i + 1) % 3], { pos: [x + a + 0.42, 0.36 + y, z + b], rot: [0, 0, -1.4] }); });
    this.caixas.push({ x0: x - 0.4, z0: z - 0.4, x1: x + 2.15, z1: z + 0.45 }); const r = cil(0.5, 0.5, 0.1, 16); // carroça
    j.por(cx(2.1, 0.14, 1.2), '#a87048', { pos: [x - 2.6, 0.72, z] }); for (const s of [-1, 1]) { j.por(cx(2.1, 0.34, 0.07), '#3d7fa0', { pos: [x - 2.6, 0.95, z + s * 0.58] }); j.por(r, '#8a4a2c', { pos: [x - 2.6, 0.5, z + s * 0.72], rot: [Math.PI / 2, 0, 0] }).por(cil(0.12, 0.12, 0.18, 8), '#e0a63a', { pos: [x - 2.6, 0.5, z + s * 0.76], rot: [Math.PI / 2, 0, 0] }); }
    for (let k = 0; k < 9; k++) j.por(new T.IcosahedronGeometry(0.24, 1), ['#4a2320', '#7a3426', '#b8452f'][k % 3], { pos: [x - 3.4 + (k % 5) * 0.4, 0.98 + (k > 4 ? 0.14 : 0), z - 0.22 + (k % 2) * 0.42] });
    this.caixas.push({ x0: x - 3.7, z0: z - 0.8, x1: x - 1.5, z1: z + 0.8 }); this.fixo(j.pronta());
  }
  soltos() {
    const f = new Junta(), rolo = cil(0.78, 0.78, 1.15, 18), aro = new T.TorusGeometry(0.79, 0.03, 5, 20);
    for (const [x, z, a] of [[-13.6, -25, 0.4], [-8, -29.5, 1.8], [14, -30, 1.1], [8, -34.5, 0.2], [-12, -43, 0.9], [11, -46.6, 2.2], [3.6, -37, 0.5]]) {
      f.por(rolo, '#dcae4c', { pos: [x, 0.76, z], rot: [Math.PI / 2, 0, a], tom: (this.s() - 0.5) * 0.05 }); for (const k of [-0.3, 0.3]) f.por(aro, '#b07f2e', { pos: [x - Math.sin(a) * k, 0.76, z + Math.cos(a) * k], rot: [0, -a, 0] }); this.rodas.push({ x, z, r: 0.86 });
    }
    for (let k = 0; k < 7; k++) { const y = 0.76; f.por(new T.TorusGeometry(0.1 + k * 0.1, 0.012, 4, 14), '#b07f2e', { pos: [-13.6 + Math.sin(0.4) * -0.58, y, -25 + Math.cos(0.4) * 0.585], rot: [0, -0.4, 0] }); }
    const s = new Junta(); for (const [x, z, r] of [[-8.2, -61, 1.2], [8.4, -63, 1.05], [-7.4, -86.5, 1.3], [8.6, -87, 1.15], [0, -89.4, 1.2]]) { s.por(new T.ConeGeometry(r, r * 1.05, 26, 5), '#fff8f0', { pos: [x, r * 0.52, z] }).por(cil(r * 1.08, r * 1.2, 0.12, 26), '#f0d4d0', { pos: [x, 0.05, z] }); this.rodas.push({ x, z, r: r * 0.95 }); }
    for (const [x, z] of [[-6.2, -60.2], [7, -86]]) s.por(cil(0.025, 0.03, 1.5, 6), '#8a5a3a', { pos: [x, 0.62, z], rot: [0.35, 0, 0.3] }).por(cx(0.34, 0.4, 0.04), '#5c5c78', { pos: [x - 0.24, 1.35, z + 0.27], rot: [0.35, 0, 0.3] });
    this.fixo(f.pronta()); this.fixo(s.pronta());
  }
  arvores() {
    const s = this.s, M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (const [copa, lugares] of [[['#e2699a', '#f093b4', '#d24f86'], []], [['#f2b933', '#f8d25a', '#dc9a22'], []], [['#3f7a55', '#4f8c58', '#2f6650'], []]].map((v, i) => [v[0], i])) {
      const j = new Junta(); j.por(cil(0.14, 0.24, 1.7, 8), '#7a4a35', { pos: [0, 0.85, 0], rot: [0.05, 0, 0.06] }).por(cil(0.07, 0.11, 1, 6), '#7a4a35', { pos: [0.34, 1.75, 0.1], rot: [0.1, 0, -0.75] }).por(cil(0.07, 0.11, 0.9, 6), '#7a4a35', { pos: [-0.32, 1.7, -0.1], rot: [-0.2, 0, 0.8] });
      for (let k = 0; k < 9; k++) { const a = k * 2.4, d = k ? 0.75 : 0, r = 0.62 + s() * 0.26; const g = new T.IcosahedronGeometry(r, k % 3 ? 1 : 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const n = 1 + 0.09 * Math.sin(P.getX(i) * 11 + k) * Math.cos(P.getZ(i) * 10 + P.getY(i) * 8); P.setXYZ(i, P.getX(i) * n, P.getY(i) * n, P.getZ(i) * n); } j.por(g, copa[k % 3], { pos: [Math.cos(a) * d, 2.35 + (k % 3) * 0.34 + (k ? 0 : 0.7), Math.sin(a) * d], esc: [1, 0.82, 1] }); }
      const geo = j.pronta(), pts = [];
      for (let k = 0; k < 400 && pts.length < 17; k++) { const x = (s() - 0.5) * 78, z = 18 - s() * 122, livre = Object.values(AREAS).every((a) => x < a.x0 - 2.6 || x > a.x1 + 2.6 || z < a.z0 - 2.8 || z > a.z1 + 4.5) && Math.abs(x) > 6 && pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > 3.4); if (livre) pts.push([x, z, 0.85 + s() * 0.55]); }
      const m = new T.InstancedMesh(geo, this.mat, pts.length); pts.forEach(([x, z, k], i) => m.setMatrixAt(i, M.compose(new T.Vector3(x, 0, z), q.setFromEuler(e.set(0, s() * 6, 0)), new T.Vector3(k, k, k)))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); this.cena.add(m); void lugares;
    }
  }
  moinhos() {
    for (const [x, z, k, a] of [[18.5, -5, 1.15, -0.35], [-19, -8.5, 1, 0.4], [27.5, -37, 1.2, -0.7], [-26, -66, 1.2, 0.6], [25.5, -78, 1.1, -0.5]]) {
      const g = new T.Group(), j = new Junta(); j.por(cil(0.75, 1.15, 3.4, 14), '#fbf1dc', { pos: [0, 1.7, 0] }).por(cil(1.17, 1.2, 0.5, 14), '#3d7fa0', { pos: [0, 0.25, 0] }).por(new T.ConeGeometry(1.0, 0.95, 14), '#c4573a', { pos: [0, 3.85, 0] }).por(cx(0.55, 1.05, 0.1), '#326a88', { pos: [0, 0.75, 1.08], rot: [-0.11, 0, 0] }).por(cil(0.09, 0.09, 0.7, 8), '#8a5a3a', { pos: [0, 3.1, 0.95], rot: [Math.PI / 2, 0, 0] });
      const torre = this.fixo(j.pronta()); this.cena.remove(torre); g.add(torre); const pas = this.fixo(velas(1.9, '#fff4d6', '#e2432c')); this.cena.remove(pas); pas.position.set(0, 3.1, 1.3); g.add(pas); this.giram.push([pas, 0.5 + this.s() * 0.4]);
      g.position.set(x, 0, z); g.rotation.y = a; g.scale.setScalar(k); this.cena.add(g);
    }
  }

  /** Empurra um corpo redondo para fora de tudo que é sólido. Devolve true se encostou. */
  resolver(p, r) { const a = this.empurrar(p, r); if (a) this.empurrar(p, r); return a; }
  empurrar(p, r) {
    let tocou = false;
    for (const c of this.caixas) {
      if (c.fora || p.x < c.x0 - r || p.x > c.x1 + r || p.z < c.z0 - r || p.z > c.z1 + r) continue;
      const nx = Math.min(c.x1, Math.max(c.x0, p.x)), nz = Math.min(c.z1, Math.max(c.z0, p.z)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue; tocou = true;
      if (d > 1e-6) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; } else { const e = [[p.x - c.x0, -1, 0], [c.x1 - p.x, 1, 0], [p.z - c.z0, 0, -1], [c.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += e[1] * (e[0] + r); p.z += e[2] * (e[0] + r); }
    }
    for (const c of this.rodas) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-6) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; tocou = true; } }
    return tocou;
  }
  passar(dt) {
    this.trigal.passar(dt); for (const [m, v] of this.giram) m.rotation.z -= v * dt;
    for (const p of this.porteiras) { p.aberta += (p.alvo - p.aberta) * Math.min(1, dt * 5); p.caixa.fora = p.alvo > 0; p.folhas[0].rotation.y = 1.75 * p.aberta; p.folhas[1].rotation.y = -1.75 * p.aberta; }
  }
}

/** Quatro pás de moinho em grade com pano; usadas nos moinhos e na chefe. */
export function velas(L, pano, ponta) {
  const j = new Junta(); j.por(cil(0.16, 0.16, 0.22, 10), '#8a5a3a', { rot: [Math.PI / 2, 0, 0] }).por(new T.SphereGeometry(0.13, 10, 8), '#e0a63a', { pos: [0, 0, 0.13] });
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, u = (x, y, z) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; j.por(cx(0.07, L, 0.07), '#7a4a35', { pos: u(0, L / 2, 0), rot: [0, 0, a] });
    for (let i = 0; i < 6; i++) { const y = 0.32 + i * (L - 0.34) / 6 + 0.1; j.por(cx(0.44, 0.03, 0.03), '#a87048', { pos: u(0.22, y, 0.01), rot: [0, 0, a] }); j.por(cx(0.38, (L - 0.4) / 6 - 0.02, 0.018), i === 5 ? ponta : pano, { pos: u(0.23, y + (L - 0.34) / 12, -0.01), rot: [0, 0, a] }); }
    j.por(cx(0.035, L - 0.35, 0.035), '#a87048', { pos: u(0.44, L / 2 + 0.17, 0.01), rot: [0, 0, a] });
  }
  return j.pronta();
}

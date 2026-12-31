// Caça de pouso vertical, desenho próprio: casco facetado com quina, tomadas de ar, porta da turbina de sustentação, bocal que gira e trem de pouso. Frente = -Z, 15 m.
import * as T from 'three';
import { asa } from '../../nucleo/geo.js';
import { Peca } from '../../nucleo/peca.js';

export const J = { CASCO: 0, VIDRO: 1, ESCURO: 2, METAL: 3, DERIVA: 4, PNEU: 5, LUZ_E: 6, LUZ_D: 7, BRANCO: 8 };
export const BOCAL = [0, 0.10, 5.25], PORTA = [0, 0.93, -0.95], VENTO = [0, 0.80, -2.05];
// z, topo, ombro x/y, quina x/y, baixo x/y, fundo
const EST = [[-7.85, -0.05, 0.01, -0.06, 0.02, -0.08, 0.01, -0.10, -0.11], [-7.2, 0.12, 0.13, 0.05, 0.22, -0.06, 0.13, -0.17, -0.20], [-6.2, 0.33, 0.31, 0.19, 0.46, -0.03, 0.30, -0.31, -0.36], [-5.0, 0.52, 0.50, 0.33, 0.72, 0.01, 0.50, -0.46, -0.53], [-3.8, 0.64, 0.70, 0.46, 1.00, 0.05, 0.74, -0.60, -0.67], [-2.75, 0.76, 0.92, 0.57, 1.20, 0.10, 0.98, -0.70, -0.76], [-1.6, 0.90, 1.12, 0.69, 1.62, 0.15, 1.34, -0.80, -0.86], [0, 0.98, 1.20, 0.75, 1.82, 0.18, 1.48, -0.83, -0.90], [1.8, 0.97, 1.18, 0.74, 1.84, 0.18, 1.42, -0.76, -0.83], [3.4, 0.86, 1.04, 0.64, 1.70, 0.16, 1.15, -0.58, -0.64], [4.6, 0.72, 0.84, 0.50, 1.30, 0.13, 0.84, -0.42, -0.48], [5.3, 0.63, 0.66, 0.42, 0.78, 0.10, 0.64, -0.36, -0.42]];

/** Triângulos soltos com normal suave só até o ângulo da quina. */
function vincar(tri, grau = 26) { const n = tri.length / 9, F = [], m = new Map(), lim = Math.cos(grau * Math.PI / 180), ch = (i) => `${tri[i].toFixed(3)},${tri[i + 1].toFixed(3)},${tri[i + 2].toFixed(3)}`; for (let t = 0; t < n; t++) { const o = t * 9, a = [tri[o + 3] - tri[o], tri[o + 4] - tri[o + 1], tri[o + 5] - tri[o + 2]], b = [tri[o + 6] - tri[o], tri[o + 7] - tri[o + 1], tri[o + 8] - tri[o + 2]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1e-9; F.push([c[0] / l, c[1] / l, c[2] / l, l]); for (let k = 0; k < 3; k++) { const q = ch(o + k * 3); (m.get(q) ?? m.set(q, []).get(q)).push(t); } }
  const N = []; for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const f = F[t], s = [0, 0, 0]; for (const u of m.get(ch(t * 9 + k * 3))) { const g = F[u]; if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] > lim) { s[0] += g[0] * g[3]; s[1] += g[1] * g[3]; s[2] += g[2] * g[3]; } } const l = Math.hypot(...s) || 1; N.push(s[0] / l, s[1] / l, s[2] / l); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 6), 2)); return g; }
const faces = (L, fecha = true) => { const t = [], q = (a, b, c, d) => { t.push(...a, ...b, ...c, ...b, ...d, ...c); }; for (let i = 0; i < L.length - 1; i++) { const n = L[i].length; for (let j = 0; j < (fecha ? n : n - 1); j++) q(L[i][j], L[i][(j + 1) % n], L[i + 1][j], L[i + 1][(j + 1) % n]); } return t; };
const anel = ([z, yt, xs, ys, xc, yc, xl, yl, yb]) => { const d = [[0, yt], [xs * 0.52, yt - (yt - ys) * 0.24], [xs, ys], [xc, yc], [xl, yl], [xl * 0.5, yb + (yl - yb) * 0.25], [0, yb]], r = d.map(([x, y]) => [x, y, z]); for (let i = 5; i > 0; i--) r.push([-d[i][0], d[i][1], z]); return r; };
const espelhada = (g) => { const h = g.clone(), p = h.attributes.position, n = h.attributes.normal; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } return h; };
/** Placa fina com contorno em planta (x, z), afinando na ponta. */
const aerofolio = (l) => asa(l.map(([x, z, corda, esp, y]) => ({ x, z, corda, esp, y })), { pontos: 22 });

export function geoJato() {
  const p = new Peca(), dois = (g, tipo) => { p.por(g, tipo); p.por(espelhada(g), tipo); }; p.por(vincar(faces(EST.map(anel))), J.CASCO);
  // suportes das caudas ao lado do bocal
  dois(vincar(faces([[1.7, 0.75, 1.75, 0.32, -0.30], [3.6, 0.72, 1.66, 0.34, -0.24], [5.6, 0.80, 1.52, 0.27, -0.12], [6.75, 0.92, 1.36, 0.16, -0.02]].map(([z, a, b, c, d]) => [[a, c, z], [b, c - 0.06, z], [b + 0.05, (c + d) / 2, z], [b, d, z], [a, d, z]]))), J.CASCO);
  // tomadas de ar: moldura, boca escura e rampa
  dois(vincar(faces([[-2.95, 0.80, 1.36, 0.42, -0.60], [-2.2, 0.80, 1.56, 0.50, -0.72], [-0.9, 0.80, 1.74, 0.50, -0.80], [0.6, 0.80, 1.80, 0.36, -0.72]].map(([z, a, b, c, d], i) => [[a, c, z + (i ? 0 : 0.30)], [b, c - 0.10, z + (i ? 0 : 0.05)], [b + 0.05, -0.05, z], [b - 0.10, d + 0.06, z + (i ? 0 : 0.34)], [a, d, z + (i ? 0 : 0.42)]]))), J.CASCO);
  dois(vincar([0.86, 0.34, -2.70, 1.33, 0.26, -2.90, 1.24, -0.48, -2.66, 0.86, 0.34, -2.70, 1.24, -0.48, -2.66, 0.86, -0.52, -2.58]), J.ESCURO);
  // asas, profundores e derivas inclinadas
  dois(aerofolio([[1.45, -1.95, 5.05, 0.045, 0.10], [2.2, -1.32, 4.25, 0.042, 0.10], [3.8, -0.02, 2.62, 0.038, 0.07], [5.28, 1.18, 1.16, 0.034, 0.03], [5.36, 1.40, 0.80, 0.030, 0.03]]), J.CASCO); dois(aerofolio([[1.35, 5.05, 2.35, 0.040, 0.08], [2.2, 5.62, 1.85, 0.036, 0.06], [3.30, 6.32, 1.05, 0.032, 0.03], [3.38, 6.50, 0.80, 0.03, 0.03]]), J.CASCO);
  { const g = asa([[0, 3.55, 2.75, 0.045], [0.7, 4.10, 2.25, 0.043], [2.1, 5.20, 1.28, 0.040], [2.2, 5.38, 1.0, 0.035]].map(([x, z, corda, esp]) => ({ x, z, corda, esp })), { eixo: 'y', pontos: 22 }); g.applyMatrix4(new T.Matrix4().makeRotationZ(-0.44).setPosition(1.28, 0.28, 0)); dois(g, J.DERIVA); }
  // cabine: vidro dourado, aro e sonda
  { const g = new T.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.47, 0.62, 1.72).translate(0, 0.40, -4.35); p.por(g, J.VIDRO); const q = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; q.push([Math.cos(a) * 0.475, 0.40 + Math.sin(a) * 0.605, -4.75]); } p.regua(q, 0.02, 0.07, J.ESCURO); }
  // corcova atrás da cabine
  p.por(vincar(faces([[-3.1, 0.42, 1.00, 0.62], [-2.4, 0.60, 1.07, 0.70], [-1.0, 0.62, 1.10, 0.72], [1.4, 0.46, 1.06, 0.80], [3.6, 0.10, 0.88, 0.80]].map(([z, w, y, b]) => [[-w, b, z], [-w * 0.55, y, z], [w * 0.55, y, z], [w, b, z]]), false), 40), J.CASCO);
  // turbina de sustentação embaixo da porta, porão das rodas, luzes de ponta de asa
  p.torno([[0.56, 0.30], [0.60, 0.33], [0.60, 0.02], [0, 0.0]], [0, 0.77, -2.05], J.ESCURO, { seg: 30 }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; p.tabua([Math.cos(a) * 0.32, 1.085, -2.05 + Math.sin(a) * 0.32], [0.46, 0.012, 0.09], J.METAL, [0.5, -a, 0]); } p.torno([[0.60, -1.72], [0.62, -1.70], [0.62, -1.60]], [0, 0.80, -2.05], J.ESCURO, { seg: 30 });
  p.torno([[0, -0.09], [0.045, -0.05], [0.045, 0.05], [0, 0.09]], [5.34, 0.03, 1.75], J.LUZ_D, { rot: [Math.PI / 2, 0, 0], seg: 10 }); p.torno([[0, -0.09], [0.045, -0.05], [0.045, 0.05], [0, 0.09]], [-5.34, 0.03, 1.75], J.LUZ_E, { rot: [Math.PI / 2, 0, 0], seg: 10 }); return p.fim();
}
/** Bocal com pétalas em dente, origem no eixo de giro. */
export function geoBocal() { const p = new Peca(); p.torno([[0.60, -0.10], [0.64, 0.25], [0.62, 0.75]], [0, 0, 0], J.METAL, { rot: [Math.PI / 2, 0, 0], seg: 30 }); const t = []; const N = 15; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, m = (a + b) / 2, P = (r, g, z) => [Math.cos(g) * r, Math.sin(g) * r, z]; t.push(...P(0.62, a, 0.74), ...P(0.62, b, 0.74), ...P(0.53, a, 1.35), ...P(0.62, b, 0.74), ...P(0.53, b, 1.35), ...P(0.53, a, 1.35), ...P(0.53, a, 1.35), ...P(0.53, b, 1.35), ...P(0.50, m, 1.58)); } p.por(vincar(t, 12), J.METAL); p.torno([[0.50, 1.2], [0.42, 0.7], [0, 0.62]], [0, 0, 0], J.ESCURO, { rot: [Math.PI / 2, 0, 0], seg: 24 }); return p.fim(); }
/** Porta dorsal: origem na dobradiça de trás. */
export function geoPorta() { const p = new Peca(); p.por(vincar(faces([[-1.86, 0.44, 0.03], [-1.2, 0.60, 0.13], [0, 0.61, 0.16]].map(([z, w, y]) => [[-w, -0.10, z], [-w * 0.55, y, z], [w * 0.55, y, z], [w, -0.10, z], [w * 0.5, y - 0.07, z], [-w * 0.5, y - 0.07, z]])), 40), J.CASCO); return p.fim(); }
/** Trem de pouso: três pernas; origem no casco. */
export function geoTrem() { const p = new Peca(); for (const [x, z, r] of [[0, -5.0, 0.27], [1.35, 1.4, 0.36], [-1.35, 1.4, 0.36]]) { p.torno([[0.07, 0], [0.07, -0.75], [0.045, -0.78], [0.045, -1.35]], [x, -0.55, z], J.BRANCO, { seg: 12 }); p.torno([[0, -0.11], [r * 0.6, -0.11], [r * 0.93, -0.09], [r, -0.04], [r, 0.04], [r * 0.93, 0.09], [r * 0.6, 0.11], [0, 0.11]], [x, -1.92, z], J.PNEU, { rot: [0, 0, Math.PI / 2], seg: 24 }); p.torno([[0, -0.115], [r * 0.5, -0.115], [r * 0.5, 0.115], [0, 0.115]], [x, -1.92, z], J.BRANCO, { rot: [0, 0, Math.PI / 2], seg: 16 }); p.tabua([x + (x ? Math.sign(x) * 0.34 : 0.26), -0.98, z], [0.03, 0.62, 0.95], J.CASCO, [0, 0, x ? Math.sign(x) * 0.25 : 0.2]); if (!x) p.tabua([-0.26, -0.98, z], [0.03, 0.62, 0.95], J.CASCO, [0, 0, -0.2]); } return p.fim(); }

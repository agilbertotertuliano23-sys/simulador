// A baía: altitude do chão em metros (um ponto a cada 4 pixels), pérolas, pedras, moitas e o caminho mais raso entre dois pontos.
import * as T from 'three';
import { fbm, sorteio } from '../../nucleo/ruido.js';
import { limitar, mistura, suave } from '../../nucleo/util.js';

export const MUNDO = 1024, N = 256, C = MUNDO / N, FOGO = { x: 512, y: 82 }, VOLTA = { x: 512, y: 108 };
/** Nível do mar no começo e no fim da subida da maré (metros). */
export const BAIXA = 0, ALTA = 1.18;
export const PEROLAS = [[352, 236], [676, 262], [214, 402], [486, 420], [838, 452], [330, 636], [640, 668], [506, 872]].map(([x, y]) => ({ x, y }));
/** Bancos de areia: linhas que ligam a praia às pérolas, com a largura e a altitude do topo. */
const BANCOS = [
  [[512, 130], [470, 190], [400, 214], [352, 236], 34, -0.30], [[352, 236], [300, 290], [236, 340], [214, 402], 28, -0.46], [[512, 130], [580, 190], [640, 220], [676, 262], 34, -0.32], [[676, 262], [760, 320], [830, 380], [838, 452], 28, -0.50], [[352, 236], [420, 310], [470, 360], [486, 420], 30, -0.44], [[676, 262], [610, 330], [540, 370], [486, 420], 26, -0.56],
  [[214, 402], [220, 500], [270, 590], [330, 636], 26, -0.54], [[486, 420], [440, 510], [372, 580], [330, 636], 24, -0.62], [[838, 452], [800, 560], [720, 630], [640, 668], 26, -0.58], [[486, 420], [560, 510], [600, 600], [640, 668], 24, -0.66], [[330, 636], [380, 730], [440, 810], [506, 872], 26, -0.60], [[640, 668], [630, 760], [570, 830], [506, 872], 26, -0.62],
];
/** Ilhotas: refúgio seco (x, y, raio, altitude). */
export const ILHOTAS = [[352, 236, 26, 0.55], [676, 262, 26, 0.55], [214, 402, 24, 0.62], [486, 420, 30, 0.80], [838, 452, 26, 0.70], [330, 636, 26, 0.85], [640, 668, 28, 0.90], [506, 872, 40, 1.65]];
const trecho = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], h = limitar(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - a[0] - dx * h, y - a[1] - dy * h); };

function calcular(x, y) {
  const n = fbm(x / 128 + 3.1, y / 128 + 7.7, 0, 4), m = fbm(x / 46 + 11.3, y / 46 + 2.9, 0, 3), canto = Math.hypot((x - 512) / 512, (y - 560) / 500), beira = mistura(Math.min(x, MUNDO - x, MUNDO - y), (1 - canto) * 500, 0.45) + n * 150 + m * 26;
  // fundo da baía, praia do sul e encosta em volta
  let h = -2.5 + n * 1.0 + m * 0.35; const praia = 176 + 34 * Math.sin(x / 118) + n * 90 + 0.00018 * (x - 512) ** 2; h = Math.max(h, mistura(2.3, -2.4, suave(praia - 128, praia + 78, y)) + m * 0.22); h = Math.max(h, mistura(2.6, -2.7, suave(14, 150, beira)) + m * 0.25);
  for (const b of BANCOS) { const w = b[4] * (1 + m * 0.5), z = b[5]; let d = 1e9; for (let i = 0; i < 3; i++) d = Math.min(d, trecho(x + n * 34, y + m * 26, b[i], b[i + 1])); h = Math.max(h, mistura(z + m * 0.16, -2.5, suave(w * 0.40, w * 2.7, d))); }
  for (const [ix, iy, r, z] of ILHOTAS) { const d = Math.hypot(x - ix, y - iy) + m * 16 + n * 10; h = Math.max(h, mistura(z, -2.4, suave(r * 0.42, r * 3.1, d))); }
  return h;
}

export function criarMapa() {
  const alt = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) alt[j * N + i] = calcular((i + 0.5) * C, (j + 0.5) * C);
  const meio = new Uint16Array(N * N); for (let i = 0; i < alt.length; i++) meio[i] = T.DataUtils.toHalfFloat(alt[i]);
  const tex = new T.DataTexture(meio, N, N, T.RedFormat, T.HalfFloatType); tex.internalFormat = 'R16F'; tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  const altura = (x, y) => { const u = limitar(x / C - 0.5, 0, N - 1.001), v = limitar(y / C - 0.5, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (alt[k] * (1 - a) + alt[k + 1] * a) * (1 - b) + (alt[k + N] * (1 - a) + alt[k + N + 1] * a) * b; };
  // enfeites: pedras na água rasa, moitas na beira, conchas e gravetos na areia
  const r = sorteio(77), pedras = [], moitas = [], miudos = [], longe = (l, x, y, d) => l.every((p) => Math.hypot(p.x - x, p.y - y) > d);
  for (let i = 0; i < 9000 && pedras.length < 74; i++) { const x = 30 + r() * 964, y = 30 + r() * 964, h = altura(x, y); if (h > -1.5 && h < 0.9 && longe(pedras, x, y, 26) && longe(PEROLAS, x, y, 20) && Math.hypot(x - FOGO.x, y - FOGO.y) > 46 && (h > -0.9 || r() < 0.25)) pedras.push({ x: Math.round(x), y: Math.round(y), t: Math.floor(r() * 4), v: r() < 0.5, r: 6 }); }
  for (let i = 0; i < 30000 && moitas.length < 900; i++) { const x = r() * MUNDO, y = r() * MUNDO, h = altura(x, y); if (h > 1.42 + fbm(x / 60, y / 60, 0, 2) * 0.7 && longe(moitas, x, y, 7) && Math.hypot(x - FOGO.x, y - FOGO.y) > 62) moitas.push({ x: Math.round(x), y: Math.round(y), t: Math.floor(r() * 4), v: r() < 0.5 }); }
  for (let i = 0; i < 4000 && miudos.length < 150; i++) { const x = r() * MUNDO, y = r() * MUNDO, h = altura(x, y); if (h > -0.45 && h < 1.3 && longe(miudos, x, y, 12)) miudos.push({ x: Math.round(x), y: Math.round(y), t: Math.floor(r() * 5), v: r() < 0.5 }); }
  const livre = (x, y, folga = 0) => { for (const p of pedras) if (Math.hypot(p.x - x, (p.y - y) * 1.25) < p.r + folga) return false; return true; };
  return { alt, tex, altura, pedras, moitas, miudos, livre };
}

/** Caminho mais raso (A*) em casas de 8 px; custo cresce com a profundidade. */
/** Altura e passagem de cada casa de 8 px, medidas uma vez: a busca lê daqui em vez de consultar o mapa de novo. */
function casas(mapa, L, P) {
  const alt = new Float32Array(L * L), passa = new Uint8Array(L * L);
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const x = (i + 0.5) * P, y = (j + 0.5) * P; alt[j * L + i] = mapa.altura(x, y); passa[j * L + i] = mapa.livre(x, y, 4) ? 1 : 0; }
  return { alt, passa };
}
export function caminho(mapa, nivel, de, ate, fundo = 1.25, evitar = []) {
  const L = 128, P = 8; mapa.casas ||= casas(mapa, L, P); const { alt, passa } = mapa.casas, casa = (p) => limitar(Math.floor(p.y / P), 0, L - 1) * L + limitar(Math.floor(p.x / P), 0, L - 1), a = casa(de), b = casa(ate), g = new Float32Array(L * L).fill(1e9), pai = new Int32Array(L * L).fill(-1), feito = new Uint8Array(L * L), monte = [];
  const hx = b % L, hy = (b / L) | 0, est = (c) => Math.hypot((c % L) - hx, ((c / L) | 0) - hy), por = (c, f) => { monte.push([f, c]); let i = monte.length - 1; while (i) { const q = (i - 1) >> 1; if (monte[q][0] <= monte[i][0]) break; [monte[q], monte[i]] = [monte[i], monte[q]]; i = q; } }, tirar = () => { const t = monte[0], u = monte.pop(); if (monte.length) { monte[0] = u; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= monte.length) break; if (k + 1 < monte.length && monte[k + 1][0] < monte[k][0]) k++; if (monte[k][0] >= monte[i][0]) break; [monte[k], monte[i]] = [monte[i], monte[k]]; i = k; } } return t[1]; };
  g[a] = 0; por(a, est(a)); while (monte.length) { const c = tirar(); if (feito[c]) continue; feito[c] = 1; if (c === b) break; const cx = c % L, cy = (c / L) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if ((!dx && !dy) || nx < 4 || ny < 4 || nx >= L - 4 || ny >= L - 4) continue; const q = ny * L + nx; if (feito[q]) continue; const x = (nx + 0.5) * P, y = (ny + 0.5) * P, d = nivel - alt[q]; if (d > fundo && q !== b) continue; if (!passa[q] && q !== b) continue; let w = 1 + Math.max(0, d) ** 2 * 3.2; for (const e of evitar) w += 9 * Math.exp(-((e.x - x) ** 2 + (e.y - y) ** 2) / 3600); if (nivel - d > 1.85) continue; if (d < -1) w += 2; const v = g[c] + Math.hypot(dx, dy) * w; if (v < g[q]) { g[q] = v; pai[q] = c; por(q, v + est(q)); } } }
  if (!feito[b]) return null; const l = []; for (let c = b; c >= 0; c = pai[c]) l.push({ x: ((c % L) + 0.5) * P, y: (((c / L) | 0) + 0.5) * P }); l.reverse(); l[l.length - 1] = { x: ate.x, y: ate.y }; return l;
}

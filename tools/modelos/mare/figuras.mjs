// Os desenhos do jogo, assados uma vez por assar.mjs: andarilho, pedras, capim, fogueira, ostra, caranguejo e miudezas da praia.
import { ruido, sorteio } from '../../../nucleo/ruido.js';
import { bola, cano, Folha, hex, ovo } from './assador.mjs';

const MANTO = ['#14131c', '#22212e', '#343344', '#4b4a5f'], FORRO = ['#0c0b12', '#17151f', '#23202c', '#2e2a38'], PELE = ['#8d6a5a', '#c79a80', '#e8c6a8', '#fbe6cd'], LENCO = ['#4a1420', '#7d1f2c', '#ab3238', '#d1544a'], COURO = ['#2a1c14', '#48301f', '#6a4a2f', '#8c6844'], LUME = ['#c9731e', '#f0a53a', '#ffd873', '#fff3c0'], BOTA = ['#0f0d12', '#1d1a20', '#2c2830', '#3b3640'];
/** Andarilho de capuz, 24 px de altura: oito direções; coluna 0 parado, 1 a 6 passada, 7 arremesso. */
function andarilho(F) {
  const linhas = []; for (let d = 0; d < 8; d++) { const ang = d * Math.PI / 4, c = Math.cos(ang), s = Math.sin(ang), linha = [];
    for (let q = 0; q < 8; q++) { const anda = q > 0 && q < 7, f = anda ? (q - 1) / 6 * 6.283 : 0, pa = anda ? Math.sin(f) : 0, pb = anda ? Math.sin(f + Math.PI) : 0, sobe = anda ? Math.abs(Math.cos(f)) * 0.9 : 0, jog = q === 7, vento = anda ? Math.cos(f) : 0.2, z0 = sobe;
      // eixo local: a = para a frente, b = para a direita
      const pe1 = [pa * 3.4, 1.9, 0.9 + Math.max(0, Math.cos(f)) * (anda ? 1.6 : 0)], pe2 = [pb * 3.4, -1.9, 0.9 + Math.max(0, -Math.cos(f)) * (anda ? 1.6 : 0)], mao = jog ? [5.8, 4.2, 17] : [2.6 + pb * 2.2, 5.0, 8.6 + z0], lamp = [3.6 + pa * 1.4, -5.6, 9.2 + z0];
      linha.push(F.volume(36, 38, 6, (x, y, z) => { const a = x * c + y * s, b = x * s - y * c; let m = 0, k = 1e9; const v = (d2, m2) => { if (d2 < k) { k = d2; m = m2; } };
        const t = Math.max(0, Math.min(1, (z - z0 - 3) / 13)), abre = 1 - t, r = 3.5 + abre * 2.7 + 0.35 * Math.sin(Math.atan2(b, a) * 5 + vento) * abre; v(Math.max(Math.hypot(a + abre * 0.7 * (anda ? 1.4 : 0.4), b * 0.92) - r, 3 + z0 - z, z - z0 - 17.2) * 0.82, 0);
        // capa que arrasta atrás
        const aa = a + 3.0 + abre * (anda ? 3.2 + vento * 0.9 : 1.5); v(Math.max(ovo(aa, b, z, 0, 0, 9.5 + z0, 2.1, 4.7 + abre * 1.6, 8.0), 2.2 + z0 - z) * 0.8, 0);
        v(ovo(a, b, z, 0.2, 0, 15.6 + z0, 3.7, 5.0, 2.4), 0); // ombros
        const cap = Math.max(ovo(a, b, z, -0.3, 0, 19.6 + z0, 4.3, 4.2, 4.5), -ovo(a, b, z, 3.6, 0, 19.0 + z0, 2.9, 2.9, 3.2)); v(cap, 0); v(cano(a, b, z, [-3.2, 0, 21.4 + z0], [-6.4, 0.4 * vento, 19.4 + z0], 1.9, 0.5), 0); v(bola(a, b, z, 1.0, 0, 19.2 + z0, 2.75), 2); // rosto claro dentro do capuz
        v(ovo(a, b, z, 0.9, 0, 16.1 + z0, 3.5, 3.9, 1.35), 3); v(cano(a, b, z, [-2.6, 2.4, 16 + z0], [-7.6, 3.4 + vento * 1.4, 13 + z0 + vento], 1.15, 0.8), 3); // lenço
        v(cano(a, b, z, [0.4, 4.4, 15 + z0], mao, 1.55, 1.15), 0); v(bola(a, b, z, ...mao, 1.25), 2); v(cano(a, b, z, [0.4, -4.4, 15 + z0], [lamp[0], lamp[1] + 0.4, lamp[2] + 2.4], 1.55, 1.15), 0);
        v(Math.max(Math.hypot(a - lamp[0], b - lamp[1]) - 1.55, Math.abs(z - lamp[2]) - 1.7), 5); v(Math.max(Math.hypot(a - lamp[0], b - lamp[1]) - 1.9, Math.abs(Math.abs(z - lamp[2]) - 2.0) - 0.45), 4); // lampião
        v(cano(a, b, z, [-1.6, 4.4, 8.4 + z0], [0.6, 4.8, 7.6 + z0], 2.0, 1.8), 4); v(cano(a, b, z, [pe1[0], pe1[1], 5], pe1, 1.5, 1.4), 6); v(cano(a, b, z, [pe1[0], pe1[1], pe1[2]], [pe1[0] + 1.4, pe1[1], pe1[2]], 1.2), 6); v(cano(a, b, z, [pe2[0], pe2[1], 5], pe2, 1.5, 1.4), 6); v(cano(a, b, z, pe2, [pe2[0] + 1.4, pe2[1], pe2[2]], 1.2), 6);
        return [k, m]; }, [MANTO, FORRO, PELE, LENCO, COURO, LUME, BOTA])); }
    linhas.push(linha); }
  return linhas;
}
const ROCHA = ['#2c2a2c', '#4a4646', '#6e6862', '#968d7f'], MUSGO = ['#1f2c1e', '#33482a', '#4f6a38', '#77904c'], CRACA = ['#6a675f', '#98948a', '#c4bfb1', '#e6e2d4'];
function pedra(F, i) {
  const r = sorteio(40 + i), L = Array.from({ length: 3 + i % 2 }, (_, k) => [(r() - 0.5) * 9 * (k ? 1 : 0), (r() - 0.5) * 5 * (k ? 1 : 0), 1 + r() * 2, 6.6 - k * 1.3 + r() * 1.2, 5.4 - k + r(), 5.6 - k * 1.1 + r() * 2.2]), C = Array.from({ length: 5 }, () => { const a = r() * 6.28, h = 0.3 + r() * 0.5; return [Math.cos(a) * 0.8, Math.sin(a) * 0.8, h, 5.0 + r() * 1.4]; });
  return F.volume(30, 26, 8, (x, y, z) => { let d = 1e9; for (const [a, b, c, e, f, g] of L) d = Math.min(d, ovo(x, y, z, a, b, c, e, f, g)); for (const [a, b, c, e] of C) d = Math.max(d, a * x + b * y + c * (z - 1.5) - e); d += ruido(x * 0.42 + i * 9, y * 0.42, z * 0.42) * 0.9; const cr = ruido(x * 0.9 + 7, y * 0.9, z * 0.9 + i * 3); return [d * 0.75, z < 2.6 && cr > 0.42 ? 2 : z > 4.2 && ruido(x * 0.3, y * 0.3 + i * 5, z * 0.3) > 0.12 ? 1 : 0]; }, [ROCHA, MUSGO, CRACA], { ruido: (x, y, z) => ruido(x * 0.8, y * 0.8, z * 0.8 + i) * 0.22 - (z < 1.6 ? 0.18 : 0) });
}
const VERDES = ['#0f1a12', '#16261a', '#20371f', '#335225', '#55762c', '#86a63c', '#b7c95a'].map(hex);
/** Touceira de capim: lâminas curvas, base escura e pontas claras; quatro quadros de vento. */
function moita(F, i) { const l = []; for (let q = 0; q < 4; q++) { const R = sorteio(90 + i), r = F.vaga(26, 22), v = Math.sin(q / 4 * 6.283) * 1.2; for (let n = 0; n < 46; n++) { const bx = 13 + (R() - 0.5) * 15, by = 2 + R() * 6, h = 7 + R() * 9, dx = (bx - 13) * 0.35 + (R() - 0.5) * 6 + v, seco = R() < 0.10, claro = R(); for (let k = 0; k <= h; k++) { const t = k / h, x = Math.round(bx + dx * t * t), y = Math.round(by + k - t * t * 1.5); F.por(r, x, y, seco && t > 0.4 ? hex('#a8894e') : VERDES[Math.min(6, Math.floor(t * (3.2 + claro * 3.4)))]); } } r.pe = 4; l.push(r); } return l; }
const LENHA = ['#1d130e', '#38241a', '#5b3d28', '#7d5a3c'];
function fogueira(F) { const r = sorteio(5), P = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283; return [Math.cos(a) * 9.2, Math.sin(a) * 9.2, 0.8, 2.3 + r() * 0.6]; }); return F.volume(34, 30, 12, (x, y, z) => { let k = 1e9, m = 0; for (const [a, b, c, e] of P) { const d = ovo(x, y, z, a, b, c, e, e * 0.9, e * 0.85); if (d < k) { k = d; m = 0; } } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3, d = cano(x, y, z, [Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0.8], [-Math.cos(a) * 0.8, -Math.sin(a) * 0.8, 5.4], 1.25, 1.0); if (d < k) { k = d; m = 1; } } const br = ovo(x, y, z, 0, 0, 0.2, 5.0, 5.0, 1.3); if (br < k) { k = br; m = 2; } return [k, m]; }, [ROCHA, LENHA, ['#5a1508', '#a3300c', '#e8681c', '#ffb84a']]); }
const FOGO = ['#7a1c0a', '#c93f12', '#f07c1e', '#ffb63c', '#ffe58a', '#fffbe0'].map(hex);
function chama(F, q) { const r = F.vaga(18, 26); for (let y = 0; y < 26; y++) for (let x = 0; x < 18; x++) { const t = y / 25, w = 6.4 * (1 - t) ** 0.75 * (0.55 + 0.45 * Math.min(1, t * 5 + 0.4)), on = ruido(x * 0.24, y * 0.17 - q * 0.75, 3.3) * 6.5 * (0.35 + t), d = 1 - Math.abs(x - 8.5 + on * 0.75) / Math.max(w, 0.4) - t * 0.42 + ruido(x * 0.4, y * 0.3 - q * 1.1, 9) * 0.35; if (d > 0.02) F.por(r, x, y, FOGO[Math.min(5, Math.floor(d * 7.2))]); } r.pe = 0; return r; }
const CONCHA = ['#5d5367', '#8d7f93', '#bfaebb', '#ead9dc'], NACAR = ['#9a86a8', '#d8c3d6', '#f7e8ee', '#ffffff'], AZUL = ['#4fb7bd', '#9fecea', '#e2fffb', '#ffffff'];
const ostra = (F, cheia) => F.volume(26, 24, 7, (x, y, z) => { const leque = Math.sin(Math.atan2(y - 5, x) * 14) * 0.28; let k = Math.max(ovo(x, y, z, 0, 0, 1.2, 8.2, 6.6, 2.4) + leque, -ovo(x, y, z, 0, 0, 3.4, 6.9, 5.4, 2.2)), m = z > 1.9 && Math.hypot(x / 7.2, y / 5.8) < 1 ? 1 : 0; const t = Math.max(ovo(x, y, z, 0, 6.2, 6.4, 8.0, 2.5, 5.8) + leque, -ovo(x, y, z, 0, 4.4, 6.6, 6.8, 2.2, 4.8)); if (t < k) { k = t; m = y < 5.9 ? 1 : 0; } if (cheia) { const p = bola(x, y, z, 0, -0.6, 4.2, 2.9); if (p < k) { k = p; m = 2; } } return [k * 0.85, m]; }, [CONCHA, NACAR, AZUL]);
const CARAPACA = ['#5c1d14', '#97341f', '#cc5a33', '#f08d58'];
const caranguejo = (F, q) => F.volume(20, 16, 5, (x, y, z) => { const p = q ? 0.9 : -0.9; let k = ovo(x, y, z, 0, 0, 2.6, 4.3, 3.1, 1.9), m = 0; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const a = (i - 1) * 2.0 + (i % 2 ? p : -p) * 0.7; k = Math.min(k, cano(x, y, z, [s * 3.2, a * 0.6, 2.4], [s * 6.0, a, 2.9], 0.55), cano(x, y, z, [s * 6.0, a, 2.9], [s * 7.4, a * 1.25, 0.3], 0.5, 0.35)); } k = Math.min(k, cano(x, y, z, [s * 3.2, -2.2, 2.6], [s * 5.0, -4.2, 3.0], 0.75), ovo(x, y, z, s * 4.6, -5.4, 3.1, 1.7, 1.9, 1.3)); const o = bola(x, y, z, s * 1.3, -2.7, 4.8, 0.75); if (o < k) { k = o; m = 1; } } return [k * 0.85, m]; }, [CARAPACA, ['#08080a', '#0c0c10', '#17171c', '#ffffff']]);
const miudezas = (F) => [
  F.volume(16, 14, 6, (x, y, z) => { const a = Math.atan2(y, x), r = Math.hypot(x, y); return [Math.max(r - 2.6 - 3.4 * Math.max(0, Math.cos(a * 2.5 + 0.4) ** 2 * (Math.cos(a * 5 + 0.8) > -2 ? 1 : 0)) ** 1.6, Math.abs(z) - 1.3 + r * 0.12) * 0.5, 0]; }, [['#7a2c1c', '#b84f2c', '#e0793f', '#f7a664']]), // estrela
  F.volume(12, 10, 4, (x, y, z) => [Math.max(ovo(x, y, z, 0, 0, 0.6, 3.9, 3.4, 2.0) + Math.sin(Math.atan2(y - 3, x) * 9) * 0.3, y - 3.1), 0], [['#8d6f63', '#c6a28d', '#ecd2bb', '#fff3e2']]), // concha
  F.volume(34, 14, 6, (x, y, z) => { const g = Math.min(cano(x, y, z, [-13, -1.2, 1.2], [0, 0.8, 1.7], 1.5, 1.9), cano(x, y, z, [0, 0.8, 1.7], [12.5, -0.6, 1.4], 1.9, 0.9), cano(x, y, z, [3, 0.6, 1.8], [7.5, 4.0, 3.4], 1.0, 0.5), cano(x, y, z, [-6, 0, 1.6], [-8.6, 3.4, 3.0], 0.9, 0.45)); return [g + ruido(x * 0.9, y * 2.2, z * 2.2) * 0.35, 0]; }, [['#4c4138', '#78695a', '#a89780', '#d3c5a8']]), // graveto
  F.volume(18, 12, 5, (x, y, z) => [Math.min(ovo(x, y, z, -3, 0, 0.8, 2.5, 2.1, 1.7), ovo(x, y, z, 1.6, 1.3, 0.7, 1.9, 1.7, 1.4), ovo(x, y, z, 4.6, -1.2, 0.5, 1.4, 1.3, 1.1)), 0], [ROCHA]), // seixos
  (() => { const r = F.vaga(20, 12), R = sorteio(12), c = ['#26301c', '#3c4a26', '#59683a'].map(hex); for (let n = 0; n < 9; n++) { let x = 10 + (R() - 0.5) * 6, y = 5 + (R() - 0.5) * 3, a = R() * 6.28; for (let k = 0; k < 9; k++) { F.por(r, Math.round(x), Math.round(y), c[Math.floor(R() * 3)]); x += Math.cos(a); y += Math.sin(a) * 0.55; a += (R() - 0.5) * 1.3; } } r.pe = 5; return r; })(), // sargaço
];
/** Barbatana que corta a água quando a serpente sobe. */
const barbatana = (F, q) => F.volume(22, 22, 3, (x, y, z) => { const h = 13 - q * 3.6, t = Math.max(0, Math.min(1, z / h)), frente = 5.2 * (1 - t) - t * 3.0, tras = -5.0 + t * 1.2 - Math.sin(t * 3.1) * 1.8; return [Math.max(Math.abs(y) - 1.1 * (1 - t * 0.8), x - frente, tras - x, z - h, -z) * 0.7, x > frente - 1.6 ? 1 : 0]; }, [['#0a1f28', '#123743', '#1f5660', '#3f8a8a'], ['#154450', '#256873', '#44969a', '#7cc4c0']]);

export function assarTudo() {
  const F = new Folha(512), g = { andarilho: andarilho(F), pedras: [0, 1, 2, 3].map((i) => pedra(F, i)), fogueira: fogueira(F), chama: [0, 1, 2, 3, 4, 5].map((q) => chama(F, q)), ostra: [ostra(F, true), ostra(F, false)], caranguejo: [caranguejo(F, 0), caranguejo(F, 1)], miudos: miudezas(F), barbatana: [0, 1, 2].map((q) => barbatana(F, q)), moitas: [0, 1, 2, 3].map((i) => moita(F, i)) };
  const s = F.volume(8, 8, 3, (x, y, z) => [ovo(x, y, z, 0, 0, 1, 2.3, 2.1, 1.9), 0], [ROCHA]); g.seixo = s; return [g, F];
}

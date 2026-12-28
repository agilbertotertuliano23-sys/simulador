// O roteiro dos alvos: dez ondas, do parado ao que foge. Cada linha: tipo, boia, altura em graus, atraso, opções.
import { TIPOS } from './alvos.js';
import { LONGE } from './mundo.js';

export const ONDAS = [
  [['broto', 0, 5, 0], ['broto', 4, 8, 0.5], ['broto', 1, 6, 1.0]],
  [['trilho', 4, 7, 0], ['broto', 2, 5, 0.4], ['trilho', 3, 6, 0.9]],
  [['corrente', 2, 5, 0, 1], ['corrente', 0, 9, 0.2, 2], ['corrente', 1, 5, 0.4, 3]],
  [['orbita', 0, 7, 0], ['orbita', 3, 8, 0.5], ['orbita', 5, 5, 1.0], ['longe', 14, 3.4, 2.0]],
  [['pulso', 1, 7, 0], ['pulso', 2, 8, 0.3], ['trilho', 6, 5, 0.8], ['ouro', 9, 12, 1.4]],
  [['escudo', 4, 7, 0], ['broto', 7, 6, 0.4], ['escudo', 3, 6, 0.9], ['longe', 15, 3.2, 1.6]],
  [['corrente', 7, 6, 0, 1], ['corrente', 5, 11, 0.2, 2], ['corrente', 6, 11, 0.4, 3], ['corrente', 8, 6, 0.6, 4]],
  [['orbita', 10, 6, 0], ['trilho', 0, 9, 0.3], ['orbita', 11, 7, 0.8], ['ouro', 12, 12, 1.6], ['longe', 16, 3.0, 2.2]],
  [['escudo', 5, 8, 0], ['pulso', 9, 5, 0.4], ['escudo', 6, 9, 0.8], ['longe', 17, 3.0, 1.2], ['longe', 14, 5.2, 1.8]],
  [['corrente', 7, 5, 0, 1], ['corrente', 2, 10, 0.15, 2], ['corrente', 4, 13, 0.3, 3], ['corrente', 3, 10, 0.45, 4], ['corrente', 8, 5, 0.6, 5], ['escudo', 9, 8, 2.4], ['longe', 18, 2.6, 3.4]],
];
const LIVRE = ['broto', 'trilho', 'orbita', 'pulso', 'trilho', 'escudo', 'longe', 'ouro'], FAIXA = [1, 0.8, 0.6, 0.45, 0.3];
/** Pontos de um acerto: a faixa, a distância e a sequência contam. */
export const pontuar = (tipo, r, dist, combo) => Math.round(TIPOS[tipo].valor * FAIXA[Math.min(4, Math.floor(r * 5))] * (1 + dist / 300) * Math.min(3, 1 + combo * 0.1) / 5) * 5;

/** Solta as ondas e avisa quando acabam. livre: sorteia alvos sem parar. */
export function criarRoteiro(alvos, mundo) {
  let fila = [], onda = -1, espera = 0, livre = false, sem = 11, n = 0; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const soltar = ([tipo, b, el, , num = 0], olho) => { const boia = mundo.boias[b], alt = olho.y + boia.d * Math.tan(el * Math.PI / 180); return alvos.criar(tipo, boia, olho, { alt, num, fase: b * 1.3 + (livre ? rnd() * 6 : 0), vel: 1 + Math.max(0, onda) * 0.03 }); };
  return { get onda() { return onda; }, get total() { return ONDAS.length; }, get resta() { return fila.length + alvos.n; },
    comecar(m, atraso) { livre = m; fila = []; onda = -1; espera = atraso; n = 0; sem = 11; },
    /** Devolve 'onda' quando uma começa e 'fim' quando a última termina. */
    atualizar(dt, olho) {
      if (livre) { espera -= dt; if (espera <= 0 && alvos.n < 4) { espera = 0.7 + rnd() * 0.8; const usadas = alvos.vivos.filter((o) => o.vivo).map((o) => o.boia.i), tipo = LIVRE[n++ % LIVRE.length], longe = tipo === 'longe', livres = mundo.boias.filter((b) => !usadas.includes(b.i) && (b.i >= LONGE) === longe); soltar([tipo, livres[Math.floor(rnd() * livres.length)].i, longe ? 2.8 + rnd() * 2 : 4 + rnd() * 9], olho); } return null; }
      for (const l of fila) l.t -= dt; while (fila.length && fila[0].t <= 0) soltar(fila.shift().l, olho); if (fila.length || alvos.n) return null; espera -= dt; if (espera > 0) return null;
      if (onda >= ONDAS.length - 1) return 'fim'; onda++; espera = 0.9; fila = ONDAS[onda].map((l) => ({ l, t: l[3] })).sort((a, b) => a.t - b.t); return 'onda'; },
    /** Menor número vivo da corrente (0 se não há). */
    proximo() { let m = 0; for (const o of alvos.vivos) if (o.vivo && !o.morto && o.num && (!m || o.num < m)) m = o.num; return m; } };
}

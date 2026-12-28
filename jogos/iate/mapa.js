// Carta da baía: ilhas desenhadas uma vez, barco e anéis por cima.
import { novaTela } from '../../nucleo/tela2d.js';
import { altura, MEIO, RAIO } from './baia.js';
let carta = null; const N = 130, L = RAIO * 2;
function desenharCarta() { const c = novaTela(N, N), x = c.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = altura(MEIO.x + (i / N - 0.5) * L, MEIO.z + (j / N - 0.5) * L); if (h > 0) { x.fillStyle = h > 9 ? '#8d8a72' : '#c2b58c'; x.fillRect(i, j, 1.4, 1.4); } } return c; }
export const mapa = (rota) => (x, d, w, h) => {
  carta ??= desenharCarta(); const R = w / 2, em = (a, b) => [((a - MEIO.x) / L + 0.5) * w, ((b - MEIO.z) / L + 0.5) * h]; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.fillStyle = 'rgba(6,14,34,.78)'; x.fill(); x.clip(); x.drawImage(carta, 0, 0, w, h);
  if (!d.livre) rota.forEach(([a, b], i) => { if (i < d.prox) return; const q = em(a, b), ja = i === d.prox; x.beginPath(); x.arc(...q, ja ? 6 : 3, 0, 7); x.fillStyle = ja ? '#ffc14d' : '#58b4ff'; x.fill(); });
  const [a, b] = em(d.x, d.z); x.translate(a, b); x.rotate(d.rumo * Math.PI / 180); x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(-6, 7); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.restore(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
};

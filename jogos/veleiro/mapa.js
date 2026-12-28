// Carta da enseada com a direção do vento.
import { novaTela } from '../../nucleo/tela2d.js';
import { altura, MEIO, RAIO } from './costa.js';
let carta = null; const N = 140, L = RAIO * 2;
function desenhar() { const c = novaTela(N, N), x = c.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = altura(MEIO.x + (i / N - 0.5) * L, MEIO.z + (j / N - 0.5) * L); x.fillStyle = h > 4 ? '#b9b39c' : h > 0 ? '#efe0b8' : h > -8 ? '#2a9fae' : '#14607f'; x.fillRect(i, j, 1.3, 1.3); } return c; }
export const mapa = (rota) => (x, d, w, h) => {
  carta ??= desenhar(); const R = w / 2, em = (a, b) => [((a - MEIO.x) / L + 0.5) * w, ((b - MEIO.z) / L + 0.5) * h]; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.clip(); x.drawImage(carta, 0, 0, w, h);
  if (d.regata) rota.forEach(([a, b], i) => { if (i < d.prox) return; const q = em(a, b), ja = i === d.prox; x.beginPath(); x.arc(...q, ja ? 6 : 3, 0, 7); x.fillStyle = ja ? '#ff6a1a' : '#ffffff'; x.fill(); });
  const [a, b] = em(d.x, d.z); x.save(); x.translate(a, b); x.rotate(d.rumo * Math.PI / 180); x.beginPath(); x.moveTo(0, -10); x.quadraticCurveTo(7, 0, 4.5, 8); x.lineTo(-4.5, 8); x.quadraticCurveTo(-7, 0, 0, -10); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#13294f'; x.lineWidth = 1.5; x.stroke(); x.restore(); x.restore();
  // seta do vento na borda: de onde ele vem para onde vai
  x.save(); x.translate(R, R); x.rotate(d.de); x.beginPath(); x.moveTo(0, -R + 27); x.lineTo(8, -R + 6); x.lineTo(0, -R + 11); x.lineTo(-8, -R + 6); x.closePath(); x.fillStyle = '#ffd166'; x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1; x.stroke(); x.restore(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 2; x.stroke();
};

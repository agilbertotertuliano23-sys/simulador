// Mapa do percurso inteiro: areia, trilha, casas, água e a posição de cada cavalo.
import { CASAS, LAGO } from './chao.js';
import { N, px, pz } from './trilha.js';
const ESC = 0.60, CX = -22, CZ = -30;
export function mapa(x, d, w, h) {
  const R = w / 2, k = R / 90 * ESC, X = (a) => R + (a - CX) * k, Z = (b) => R + (b - CZ) * k; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.fillStyle = 'rgba(38,46,20,.82)'; x.fill(); x.clip();
  x.fillStyle = 'rgba(70,110,120,.9)'; x.beginPath(); x.ellipse(X(LAGO.x), Z(LAGO.z), LAGO.rx * k, LAGO.rz * k, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(206,164,104,.75)'; x.beginPath(); x.moveTo(X(39), Z(52)); x.lineTo(X(73), Z(52)); x.lineTo(X(63), Z(-68)); x.lineTo(X(49), Z(-68)); x.fill();
  x.fillStyle = '#c4532c'; for (const [a, b, c, e] of CASAS) x.fillRect(X(a - c), Z(b - e), c * 2 * k, e * 2 * k); x.beginPath(); for (let i = 0; i < N; i += 4) x[i ? 'lineTo' : 'moveTo'](X(px[i]), Z(pz[i])); x.closePath(); x.strokeStyle = 'rgba(20,12,4,.55)'; x.lineWidth = 8; x.stroke(); x.strokeStyle = '#e8c890'; x.lineWidth = 4.5; x.stroke(); x.fillStyle = '#fff'; x.fillRect(X(47), Z(11), 18 * k, 2.4);
  for (const o of d.todos) if (!o.eu) { x.beginPath(); x.arc(X(o.x), Z(o.z), 5, 0, 7); x.fillStyle = o.cor; x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1.5; x.stroke(); }
  x.translate(X(d.x), Z(d.z)); x.rotate(d.rumo); x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 8); x.lineTo(0, 4); x.lineTo(-7, 8); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#1a1206'; x.lineWidth = 2; x.stroke(); x.restore(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,240,210,.55)'; x.lineWidth = 2; x.stroke();
}

// Minimapa do Dragão: o lago gira com o voo; piras apagadas em cinza, acesas em fogo.
import { meio, meia } from './vale.js';
export function mapa(x, d, w, h) {
  const R = w / 2, e = R / 640; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.fillStyle = 'rgba(12,16,14,.62)'; x.fill(); x.clip(); x.translate(R, h * 0.6); x.rotate(-d.psi); const em = (a, b) => [(a - d.x) * e, (b - d.z) * e];
  x.beginPath(); for (const s of [-1, 1]) for (let i = 0; i <= 44; i++) { const z = (-1790 + i * 81.4) * s, q = em(meio(z) - s * meia(z), z); if (i === 0 && s < 0) x.moveTo(...q); else x.lineTo(...q); } x.closePath(); x.fillStyle = 'rgba(70,205,175,.42)'; x.fill(); x.strokeStyle = 'rgba(190,245,230,.7)'; x.lineWidth = 1.5; x.stroke();
  for (const p of d.piras) { const [a, b] = em(p.x, p.z); x.beginPath(); x.arc(a, b, p.acesa ? 5 : 4, 0, 7); x.fillStyle = p.acesa ? '#ff8b4a' : 'rgba(20,20,20,.8)'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = p.acesa ? '#ffd9a0' : '#fff'; x.stroke(); } x.restore();
  x.beginPath(); x.moveTo(R, h * 0.6 - 10); x.lineTo(R + 8, h * 0.6 + 8); x.lineTo(R, h * 0.6 + 3); x.lineTo(R - 8, h * 0.6 + 8); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
}

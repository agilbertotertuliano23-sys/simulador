// Minimapa da MANTA: o caminho gira com a nave e mostra os próximos portais.
import { meio, relevo, PORTAIS } from './percurso.js';
export function mapa(x, d, w, h) {
  const R = w / 2, e = R / 620; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.fillStyle = 'rgba(4,12,16,.62)'; x.fill(); x.clip();
  x.translate(R, h * 0.62); x.rotate(-d.rumo); const em = (px, p) => [(px - d.x) * e, -(p - d.p) * e];
  x.beginPath(); for (const s of [-1, 1]) for (let i = -8; i <= 26; i++) { const p = d.p + i * 34 * s, [L] = relevo(p), q = em(meio(p) + s * Math.min(L, 330), p); if (i === -8 && s < 0) x.moveTo(...q); else x.lineTo(...q); } x.closePath(); x.fillStyle = 'rgba(120,215,215,.26)'; x.fill(); x.strokeStyle = 'rgba(200,245,240,.75)'; x.lineWidth = 1.6; x.stroke();
  PORTAIS.forEach((g, i) => { if (i < d.prox || g.p - d.p > 900) return; const [a, b] = em(g.x, g.p); x.beginPath(); x.arc(a, b, i === d.prox ? 6 : 3.6, 0, 7); x.fillStyle = i === d.prox ? '#3fe0c5' : 'rgba(255,255,255,.7)'; x.fill(); }); x.restore();
  x.beginPath(); x.moveTo(R, h * 0.62 - 10); x.lineTo(R + 8, h * 0.62 + 8); x.lineTo(R, h * 0.62 + 3); x.lineTo(R - 8, h * 0.62 + 8); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
}

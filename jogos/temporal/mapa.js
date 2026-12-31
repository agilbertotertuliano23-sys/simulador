// Carta náutica redonda: canal, boias, pedras, vagalhão chegando e o porto.
import { meio, meia, BOIAS, BERCO } from './costa.js';
export function mapa(x, d, w, h) {
  const R = w / 2, e = R / 230, cy = h * 0.62; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.fillStyle = 'rgba(24,26,30,.86)'; x.fill(); x.clip(); x.translate(R, cy); x.rotate(-d.psi); const em = (a, b) => [(a - d.x) * e, (b - d.z) * e];
  x.beginPath(); const z0 = d.z + 330, z1 = Math.max(-1985, d.z - 420); for (const s of [-1, 1]) for (let i = 0; i <= 36; i++) { const z = s < 0 ? z0 + (z1 - z0) * i / 36 : z1 + (z0 - z1) * i / 36, larg = z > -60 ? 400 : meia(z), q = em(meio(z) + s * larg, z); if (i === 0 && s < 0) x.moveTo(...q); else x.lineTo(...q); } x.closePath(); x.fillStyle = 'rgba(52,92,140,.95)'; x.fill(); x.strokeStyle = 'rgba(200,220,240,.65)'; x.lineWidth = 1.4; x.stroke();
  for (const l of d.lajes) { const [a, b] = em(l.x, l.z); x.beginPath(); x.arc(a, b, Math.max(2, l.r * e), 0, 7); x.fillStyle = '#16181c'; x.fill(); }
  BOIAS.forEach((b, i) => { for (const s of [-1, 1]) { const [p, q] = em(b.x + s * b.vao, b.z); x.beginPath(); x.arc(p, q, i === d.prox ? 5 : 3.2, 0, 7); x.fillStyle = s < 0 ? '#2fe08a' : '#ff4a3d'; x.globalAlpha = i < d.prox ? 0.35 : 1; x.fill(); x.globalAlpha = 1; } });
  for (const v of d.vagas) if (v.alvo > 1 && !v.passou) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); const cx = v.x * v.s - v.z * v.lado, cz = v.z * v.s + v.x * v.lado, a = em(cx - v.z * 70, cz + v.x * 70), b = em(cx + v.z * 70, cz - v.x * 70); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
  { const [a, b] = em(BERCO.x, BERCO.z); x.beginPath(); x.arc(a, b, 7, 0, 7); x.fillStyle = '#ffc34d'; x.fill(); } x.restore();
  x.beginPath(); x.moveTo(R, cy - 11); x.lineTo(R + 7, cy + 8); x.lineTo(R - 7, cy + 8); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
}

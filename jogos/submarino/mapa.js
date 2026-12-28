// Sonar de bordo: profundidade em volta, cápsulas que o eco já achou e a rota de volta.
import { altura, NAUFRAGIO } from './fundo.js';
const COR = (d) => { const k = Math.min(1, Math.max(0, d / 235)); return `rgb(${Math.round(40 - 34 * k)},${Math.round(150 - 122 * k)},${Math.round(165 - 110 * k)})`; };
export function mapa(x, d, w, h, jogo) {
  const R = w / 2, A = 190, e = R / A, n = 15, c = w / n; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.fillStyle = '#04141c'; x.fill(); x.clip(); x.globalAlpha = 0.85;
  const s = Math.sin(d.rumo), k = Math.cos(d.rumo); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) * c - R) / e, b = ((j + 0.5) * c - R) / e, px = d.x + a * k - b * s, pz = d.z + a * s + b * k; const y = altura(px, pz); x.fillStyle = COR(-y); x.fillRect(i * c - 0.5, j * c - 0.5, c + 1, c + 1); if (y > d.y - 1.5) { x.fillStyle = 'rgba(255,120,70,.45)'; x.fillRect(i * c, j * c, c, c); } } // laranja: mais alto que você
  x.globalAlpha = 1; x.translate(R, R); x.rotate(-d.rumo); const em = (o) => [(o.x - d.x) * e, (o.z - d.z) * e]; { const [a, b] = em(NAUFRAGIO); x.save(); x.translate(a, b); x.rotate(-NAUFRAGIO.giro); x.fillStyle = 'rgba(225,190,150,.8)'; x.fillRect(-2.6, -13, 5.2, 26); x.restore(); }
  for (const o of jogo.lugares.capsulas) { if (o.pega || !o.vista) continue; let [a, b] = em(o); const l = Math.hypot(a, b), m = R * 0.87; if (l > m) { a *= m / l; b *= m / l; } x.beginPath(); x.arc(a, b, o === d.perto ? 6 : 4, 0, 7); x.fillStyle = o === d.perto ? '#ffd24a' : 'rgba(255,255,255,.75)'; x.fill(); }
  if (d.onda < A * 1.3) { x.beginPath(); x.arc((d.ox - d.x) * e, (d.oz - d.z) * e, d.onda * e, 0, 7); x.strokeStyle = 'rgba(110,240,255,.85)'; x.lineWidth = 2; x.stroke(); } x.restore();
  x.beginPath(); x.moveTo(R, R - 10); x.lineTo(R + 6, R + 8); x.lineTo(R, R + 4); x.lineTo(R - 6, R + 8); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(R, R, R - 2, 0, 7); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
}

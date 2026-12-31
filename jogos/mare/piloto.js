// Piloto automático: escolhe a próxima pérola, anda pelos bancos, foge para o raso quando é caçado e atira pedras longe.
import { caminho, PEROLAS, VOLTA } from './mapa.js';

const ORDEM = [3, 0, 2, 5, 7, 6, 4, 1], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Piloto {
  constructor() { this.reiniciar(); }
  reiniciar() { this.rota = null; this.k = 0; this.chave = null; this.t = 0; this.trava = 0; this.fora = new Set(); this.ref = null; this.espera = 0; this.pressa = 0; }
  /** Lugar raso mais perto, onde nenhuma serpente alcança. */
  refugio(mapa, nivel, jog) { for (let r = 0; r <= 130; r += 9) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, p = { x: jog.x + Math.cos(a) * r, y: jog.y + Math.sin(a) * r }; if (nivel - mapa.altura(p.x, p.y) < 0.12 && mapa.altura(p.x, p.y) < 1.7 && mapa.livre(p.x, p.y, 3)) return { ...p, r }; } return null; }
  rotear(mapa, nivel, jog, alvo, perto) { for (const f of [0.90, 1.06, 1.18, 1.26, 1.34]) { const r = caminho(mapa, nivel + 0.04, jog, alvo, f, perto); if (r) return r; } return null; }
  decidir({ mapa, jog, S, serp, nivel, dt }) {
    const d = nivel - mapa.altura(jog.x, jog.y); let am = null, dm = 1e9; for (const s of serp.l) { const q = dist(s, jog); if (s.estado !== 'foge' && q < dm) { dm = q; am = s; } } const cacado = am && am.estado === 'caca' && dm < 150, perto = serp.l.filter((s) => dist(s, jog) < 220); this.espera = this.ref ? this.espera + dt : 0; this.pressa -= dt;
    const i = S.voltar || S.fechou ? undefined : ORDEM.find((k) => !S.pegas[k] && !this.fora.has(k) && S.alcance[k]); let destino = i === undefined ? VOLTA : PEROLAS[i];
    if (cacado && !this.ref && this.pressa <= 0) { const r = this.refugio(mapa, nivel, jog), falta = dist(destino, jog); if (r && r.r < falta) this.ref = r; } if (this.ref && (!am || (am.estado !== 'caca' && dm > 70) || dm > 150 || this.espera > 7)) { if (this.espera > 7) this.pressa = 6; this.ref = null; } if (this.ref) destino = this.ref;
    const pedra = S.tPedra <= 0 && am && ((cacado && dm < 125 && S.pedras > 0) || (dm < 84 && S.pedras > 2 && !am.isca)); if (pedra) { const m = Math.atan2(am.y - jog.y, am.x - jog.x) + 1.1; return { x: Math.cos(m), y: Math.sin(m), corre: false, devagar: false, pedra: true }; } // atira de lado, longe do caminho
    if (this.ref && dist(this.ref, jog) < 5) return { x: 0, y: 0 };
    const chave = `${Math.round(destino.x)} ${Math.round(destino.y)}`; this.t += dt; this.trava = Math.hypot(jog.vx, jog.vy) < 5 ? this.trava + dt : 0; if (chave !== this.chave || this.t > 2.5 || this.trava > 0.8) { const r = this.rotear(mapa, nivel, jog, destino, perto); if (!r && destino !== VOLTA && !this.ref) { this.fora.add(i); this.chave = null; return { x: 0, y: 0 }; } this.rota = r || [this.ref || { x: jog.x, y: jog.y }]; this.k = 0; this.chave = chave; this.t = 0; this.trava = 0; }
    while (this.k < this.rota.length - 1 && dist(this.rota[this.k], jog) < 9) this.k++; const p = this.rota[this.k], l = dist(p, jog), x = l > 2 ? (p.x - jog.x) / l : 0, y = l > 2 ? (p.y - jog.y) / l : 0;
    return { x, y, corre: l > 6 && (d < 0.05 || cacado || (dm > 200 && !this.ref)), devagar: !cacado && dm < 92 && dm > 26 && d > 0.3, pedra: false };
  }
}

// A semente voa de verdade: leva tempo para chegar e cai no caminho. A mira está zerada em 100 m.
import * as T from 'three';

export const VEL = 300, G = 12, ZERO = 100, LIMITE = 720;
const ANG = 0.5 * G * ZERO / (VEL * VEL), CIMA = new T.Vector3(0, 1, 0), s = new T.Vector3();
/** Metros abaixo da linha da mira a d metros (negativo: acima). */
export const queda = (d) => 0.5 * G * (d / VEL) ** 2 - ANG * d;
/** Onde mirar para acertar o centro do alvo: antecipa o movimento e a queda. */
export function compensar(o, olho, r = new T.Vector3()) { r.copy(o.c); for (let i = 0; i < 2; i++) { const d = r.distanceTo(olho); r.copy(o.c).addScaledVector(o.v, d / VEL); } r.y += queda(r.distanceTo(olho)); return r; }

/** Sementes no ar. rastro: { disparar(boca) → faixa, riscar(faixa, ponto, tempo) }. */
export function criarBalas(rastro) {
  const l = [], p1 = new T.Vector3();
  return { l, limpar() { l.length = 0; },
    lancar(olho, dir, boca) { s.copy(CIMA).addScaledVector(dir, -dir.y).normalize(); l.push({ p: olho.clone(), v: dir.clone().addScaledVector(s, ANG).normalize().multiplyScalar(VEL), t: 0, d: 0, faixa: rastro.disparar(boca) }); },
    /** bater(bala, de, ate, passo) devolve o ponto onde ela parou, ou nada. */
    atualizar(dt, bater) { if (!(dt > 0)) return; for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; p1.copy(b.p).addScaledVector(b.v, dt); p1.y -= 0.5 * G * dt * dt; const passo = p1.distanceTo(b.p), fim = bater(b, b.p, p1, passo); b.t += dt * (fim ? fim.distanceTo(b.p) / passo : 1); b.v.y -= G * dt; b.d += passo; b.p.copy(fim || p1); rastro.riscar(b.faixa, b.p, b.t); if (fim) l.splice(i, 1); } } };
}

// O cavaleiro: senta, apoia os pés nos estribos e segura as rédeas por cinemática inversa.
// Todas as contas são no espaço da montaria (metros, focinho em +Z); cada osso guarda a rotação em relação ao repouso.
import * as T from 'three';
import { limitar, mistura, seguir, suave } from '../../nucleo/util.js';

const { sin, cos, PI, sqrt, max, min } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), M = new T.Matrix4(), a1 = V(), a2 = V(), a3 = V();
/** Base ortonormal a partir da direção do membro e do lado para onde a dobra aponta. */
function base(dir, polo, sai) { a1.copy(dir).normalize(); a3.copy(polo).addScaledVector(a1, -polo.dot(a1)).normalize(); a2.copy(a3).cross(a1); M.makeBasis(a1, a2, a3); return sai.setFromRotationMatrix(M); }

export class Cavaleiro {
  /** cena: clone do modelo com esqueleto (de frente para +Z). */
  constructor(cena) {
    this.obj = cena; cena.updateMatrixWorld(true); this.o = {}; this.ordem = []; const inv = cena.matrixWorld.clone().invert(), m = new T.Matrix4(), s = V();
    cena.traverse((o) => { if (!o.isBone) return; const r = { o, n: o.name, P: V(), rP: V(), rQ: new T.Quaternion(), D: new T.Quaternion(), pai: null, nQ: new T.Quaternion() }; m.multiplyMatrices(inv, o.matrixWorld).decompose(r.rP, r.rQ, s); this.o[o.name] = r; this.ordem.push(r); });
    for (const r of this.ordem) { r.pai = this.o[r.o.parent.name] || null; if (!r.pai) { m.multiplyMatrices(inv, r.o.parent.matrixWorld).decompose(s, r.nQ, a1); this.raizM = m.clone().invert(); } } // só o quadril não tem pai com osso
    const d = (a, b) => this.o[a].rP.distanceTo(this.o[b].rP), L = this.L = {}; for (const l of 'ED') L[l] = { cx: d('coxa' + l, 'canela' + l), cn: d('canela' + l, 'pe' + l), br: d('braco' + l, 'antebraco' + l), an: d('antebraco' + l, 'mao' + l) };
    this.rep = {}; const rep = (n, ate, polo) => { this.rep[n] = base(this.o[ate].rP.clone().sub(this.o[n].rP), polo, new T.Quaternion()).invert().clone(); };
    for (const l of 'ED') { rep('coxa' + l, 'canela' + l, Z); rep('canela' + l, 'pe' + l, Z); rep('pe' + l, 'bico' + l, Y); rep('braco' + l, 'antebraco' + l, V(0, 0, -1)); rep('antebraco' + l, 'mao' + l, V(0, 0, -1)); rep('mao' + l, 'dedos' + l, V(0, -1, 0)); }
    this.bal = 0; this.incl = 0.2; this.ergue = 0; this.lado = 0; this.vBal = 0; this.yAnt = null;
  }
  fk(r) { if (r.pai) r.P.copy(r.rP).sub(r.pai.rP).applyQuaternion(r.pai.D).add(r.pai.P); }
  /** Direção + polo -> rotação do osso. */
  mirar(n, dir, polo) { base(dir, polo, q1); this.o[n].D.copy(q1).multiply(this.rep[n]); }
  /** Dois ossos até o alvo; polo é a direção em que o joelho ou o cotovelo aponta. */
  membro(a, b, c, alvo, polo, la, lb) {
    const A = this.o[a], B = this.o[b], C = this.o[c]; this.fk(A); const v = V().copy(alvo).sub(A.P), r = min(v.length(), (la + lb) * 0.999), u = v.normalize(), k = (la * la + r * r - lb * lb) / (2 * la * r), h = sqrt(max(0, 1 - k * k)), p = V().copy(polo).addScaledVector(u, -polo.dot(u)).normalize(), j = u.clone().multiplyScalar(k * la).addScaledVector(p, h * la);
    this.mirar(a, j, p); this.fk(B); const f = u.clone().multiplyScalar(r).sub(j); this.mirar(b, f, p); this.fk(C);
  }
  /**
   * e: { v, ciclo, turbo, vira, freio, salto, acena } · g: { quadril, pes:[E,D], maos:[E,D], arf } em metros, no espaço da montaria.
   */
  posar(dt, e, g) {
    const o = this.o, gal = suave(4.5, 7, e.v), tro = suave(1.8, 2.6, e.v) * (1 - gal), al = 2 * PI * e.ciclo;
    this.incl = seguir(this.incl, mistura(0.04, 0.54, gal) + e.turbo * 0.40 + (e.salto >= 0 ? 0.26 * (1 - 2 * e.salto) + 0.16 : 0) - e.freio * 0.42, 5, dt); this.ergue = seguir(this.ergue, 0.030 * gal + e.turbo * 0.085 + (e.salto >= 0 ? 0.13 : 0), 6, dt); this.lado = seguir(this.lado, e.vira, 5, dt);
    // o corpo não copia o sobe e desce do dorso: amortece com os joelhos
    if (this.yAnt === null) this.yAnt = g.quadril.y; this.yAnt = seguir(this.yAnt, g.quadril.y, 9, dt); const am = limitar(this.yAnt - g.quadril.y, -0.10, 0.14) * (0.35 + 0.45 * gal), poste = tro * (0.055 + 0.055 * sin(al * 2 - 0.6));
    const hq = V().copy(g.quadril).add(V(this.lado * 0.035, this.ergue + max(-0.012, am) + poste, -this.ergue * 0.75 - 0.02 * gal)), inc = this.incl + 0.045 * gal * sin(al - 0.4) - poste * 0.6, H = o.quadril;
    H.P.copy(hq); H.D.setFromAxisAngle(X, inc * 0.62 + g.arf * 0.35 - 0.10); q2.setFromAxisAngle(Z, -this.lado * 0.10); H.D.premultiply(q2);
    const cur = (n, x, y = 0, z = 0) => { const r = o[n]; this.fk(r); r.D.copy(r.pai.D).multiply(q1.setFromEuler(new T.Euler(x, y, z, 'YXZ'))); };
    cur('coluna1', 0.10 + inc * 0.16, this.lado * -0.03, this.lado * -0.05); cur('coluna2', 0.08 + inc * 0.16, this.lado * -0.05, this.lado * -0.04); cur('peito', 0.02 + inc * 0.10, this.lado * -0.06, 0);
    // o olhar fica no horizonte, um pouco para dentro da curva
    { const r = o.pescoco; this.fk(r); const olha = q2.setFromEuler(new T.Euler(0.10 + (e.olha?.[1] || 0), -this.lado * 0.30 + (e.olha?.[0] || 0), -this.lado * 0.05, 'YXZ')); r.D.copy(r.pai.D).slerp(olha, 0.55); const c = o.cabeca; this.fk(c); c.D.copy(r.D).slerp(olha, 0.92); }
    let i = 0; for (const l of 'ED') {
      const s = l === 'E' ? 1 : -1, L = this.L[l], pe = V().copy(g.pes[i]).add(V(0, 0.082, -0.055)); this.membro('coxa' + l, 'canela' + l, 'pe' + l, pe, V(s * 0.62, 0.10, 1), L.cx, L.cn); this.mirar('pe' + l, V(s * 0.24, -0.34, 0.92), Y); this.fk(o['bico' + l]); o['bico' + l].D.copy(o['pe' + l].D);
      const om = o['ombro' + l]; this.fk(om); om.D.copy(om.pai.D).multiply(q1.setFromEuler(new T.Euler(0, s * -0.28, s * -0.10)));
      const mao = V().copy(g.maos[i]); if (e.acena && l === 'D') { const w = e.acena; mao.lerp(V(-0.42, hq.y + 0.98, hq.z + 0.10 + 0.05 * sin(al * 2)), w); }
      this.membro('braco' + l, 'antebraco' + l, 'mao' + l, mao, V(s * (0.55 + e.turbo * 0.25), -0.75, -0.75), L.br, L.an); const f = V().copy(o['mao' + l].P).sub(o['antebraco' + l].P).normalize(); this.mirar('mao' + l, V(f.x * 0.5 - s * 0.16, f.y * 0.55 - 0.05, f.z + 0.35), V(-s, -0.22, 0)); const p = o['dedos' + l], t = o['pontas' + l]; this.fk(p); p.D.copy(p.pai.D).multiply(q1.setFromAxisAngle(Z, -s * 1.45)); this.fk(t); t.D.copy(p.D).multiply(q1.setFromAxisAngle(Z, -s * 1.30)); i++; }
    for (const r of this.ordem) { if (!r.pai) { r.o.position.copy(r.P).applyMatrix4(this.raizM); r.o.quaternion.copy(r.nQ).invert().multiply(r.D).multiply(r.rQ); } else { q1.copy(r.pai.D).multiply(r.pai.rQ).invert(); r.o.quaternion.copy(q1).multiply(r.D).multiply(r.rQ); } }
    return hq;
  }
  /** Ponto da mão fechada, por onde passa a rédea. */
  punho(l, sai) { const m = this.o['mao' + l]; return sai.set(l === 'E' ? 0.085 : -0.085, -0.018, 0).applyQuaternion(m.D).add(m.P); }
}

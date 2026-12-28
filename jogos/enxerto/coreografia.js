// Toca os clipes: calcula rifle, ampola e mãos no espaço do olho, funde um clipe no outro e aplica nas peças.
import * as T from 'three';
import { criarClipes, MIRA } from './clipes.js';
import { compor, dentro, giro, misturar, pose, trilho, trilhoPose } from './trilhos.js';

const S = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a || 1))); return t * t * (3 - 2 * t); }, FRENTE = [-0.8, 0.6, 0], ESC = ['cresce', 'murcha', 'semente', 'mao', 'abre', 'dna', 'caos', 'menta', 'nevoa', 'lamp', 'presilha', 'holo'];
const bl = new T.Matrix4().makeBasis(new T.Vector3(...FRENTE), new T.Vector3(0, 0, -1).cross(new T.Vector3(...FRENTE)), new T.Vector3(0, 0, -1)).invert(), bw = new T.Matrix4(), f = new T.Vector3(), w = new T.Vector3(), s = new T.Vector3();
/** Giro da ampola solta: eixo em f, lado da palma virado para lado. */
function giroAmpola(q, [a, b, c], [d, e, g]) { f.set(a, b, c).normalize(); w.set(d, e, g); w.addScaledVector(f, -w.dot(f)).normalize(); s.copy(f).cross(w); return q.setFromRotationMatrix(bw.makeBasis(w, s, f).multiply(bl)); }
const estado = () => ({ arma: pose(), amp: pose(), esq: pose(), dedos: new Float32Array(20), cot: new T.Vector3(), dir: pose(), dedosD: new Float32Array(20), cotD: new T.Vector3(), e: Object.fromEntries(ESC.map((k) => [k, 0])) });

export function criarCoreografia({ rifle, luvas, peg, vapor, holo, som }) {
  luvas.esq.obj.position.set(0, 0, 0); luvas.esq.obj.quaternion.identity(); luvas.esq.dedos(peg.pinca.dedos); luvas.esq.obj.updateMatrixWorld(true); const pa = luvas.esq.obj.parent; pa?.remove(luvas.esq.obj); luvas.esq.obj.updateMatrixWorld(true);
  const ponta = (i) => new T.Vector3(0, i === 4 ? 0.001 : -0.006, i === 4 ? 0 : -0.012).applyMatrix4(luvas.esq.osso[i].matrixWorld), pinca = ponta(4).add(ponta(7)).multiplyScalar(0.5); pinca.y -= 0.004; pa?.add(luvas.esq.obj);
  const C = criarClipes(peg, pinca), furo = pose(); giro(furo.q, [0, 0, -1], [0, 1, 0]); // mão que encosta a semente na câmara, por baixo do vidro
  for (const c of Object.values(C)) { c.fArma = trilhoPose(c.arma); c.fE = Object.fromEntries(Object.entries(c.esc).map(([k, v]) => [k, trilho(v)])); c.ampT = c.amp.map(([t, onde, p, fr, la]) => { if (onde !== 'olho') return { t, onde, z: p || 0 }; const o = { t, onde, p: new T.Vector3(...p), q: new T.Quaternion() }; giroAmpola(o.q, fr, la); return o; }); }
  const aux = pose(), a1 = pose(), a2 = pose(), l1 = pose(), l2 = pose(), nula = pose(), enc = pose(), semFuro = new T.Vector3(-0.030, 0.004, -0.205);
  const ampEm = (o, k, arma) => { if (k.onde === 'olho') { o.p.copy(k.p); o.q.copy(k.q); return o; } enc.p.set(0, 0, k.z); enc.q.identity(); return compor(o, arma, k.onde === 'encaixe' ? enc : nula); };
  const par = (l, t, ti) => { let i = 0; while (i < l.length - 2 && t > ti(l[i + 1])) i++; const j = Math.min(i + 1, l.length - 1); return [l[i], l[j], S(ti(l[i]), ti(l[j]), t)]; };
  function maoEm(o, [, onde, pg], E) { if (pg === 'furo') { aux.q.copy(furoQ); aux.p.copy(semFuro).applyQuaternion(E.arma.q).add(E.arma.p); o.q.copy(aux.q); o.p.copy(aux.p).sub(s.copy(pinca).applyQuaternion(o.q)); return o; } if (onde === 'olho') { o.p.copy(pg.p); o.q.copy(pg.q); return o; } return compor(o, onde === 'rifle' ? E.arma : E.amp, pg); }
  const furoQ = new T.Quaternion(), dedosDe = (k) => (k[2] === 'furo' ? peg.pinca.dedos : k[2].dedos); { const y = new T.Vector3(-0.10, 0.50, 0.80).normalize(), z = new T.Vector3(-0.85, -0.45, 0.20); z.addScaledVector(y, -z.dot(y)).normalize(); furoQ.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); }
  function avaliar(E, c, t) {
    c.fArma(t, E.arma); { const [a, b, k] = par(c.ampT, t, (q) => q.t); if (a.onde === 'rifle' && b.onde === 'rifle') { E.amp.p.copy(E.arma.p); E.amp.q.copy(E.arma.q); } else misturar(E.amp, ampEm(a1, a, E.arma), ampEm(a2, b, E.arma), k); }
    { const [a, b, k] = par(c.esq, t, (q) => q[0]); misturar(E.esq, maoEm(l1, a, E), maoEm(l2, b, E), k); const da = dedosDe(a), db = dedosDe(b), kd = b[1] === 'ampola' || b[1] === 'rifle' ? S(0.45, 1, k) : k; for (let i = 0; i < 20; i++) E.dedos[i] = da[i] + (db[i] - da[i]) * kd; E.cot.set(a[3][0] + (b[3][0] - a[3][0]) * k, a[3][1] + (b[3][1] - a[3][1]) * k, a[3][2] + (b[3][2] - a[3][2]) * k); }
    { const [a, b, k] = par(c.dir, t, (q) => q[0]), pa = peg[a[1]], pb = peg[b[1]]; misturar(E.dir, pa, pb, k); for (let i = 0; i < 20; i++) E.dedosD[i] = pa.dedos[i] + (pb.dedos[i] - pa.dedos[i]) * k; E.cotD.set(a[2][0] + (b[2][0] - a[2][0]) * k, a[2][1] + (b[2][1] - a[2][1]) * k, a[2][2] + (b[2][2] - a[2][2]) * k); }
    for (const n of ESC) E.e[n] = c.fE[n](t)[0]; return E;
  }
  const A = estado(), Z = estado(), G = estado(), mira = pose(), armaMola = pose(), cd = new T.Vector3(), dedosD = new Float32Array(20), ce = new T.Vector3(), loc = pose(); mira.p.set(...MIRA[0]); giro(mira.q, MIRA[1], MIRA[2]); let nome = 'quadril', t = 9, funde = 1, durF = 0.3, evento = 0, primeiro = true, tHolo = 9;
  const copiar = (d, o) => { for (const k of ['arma', 'amp', 'esq', 'dir']) { d[k].p.copy(o[k].p); d[k].q.copy(o[k].q); } d.dedos.set(o.dedos); d.cot.copy(o.cot); d.dedosD.set(o.dedosD); d.cotD.copy(o.cotD); Object.assign(d.e, o.e); };
  return { clipes: C, get nome() { return nome; }, get t() { return t; }, get solta() { return nome === 'quadril' || nome === 'saque' || nome === 'ferrolho'; }, E: A,
    tocar(n, { inicio = 0, fusao = 0.28 } = {}) { copiar(Z, A); nome = n; t = inicio; durF = fusao; funde = primeiro || !fusao ? 1 : 0; evento = 0; const s0 = C[n].sons; while (evento < s0.length && s0[evento][0] < inicio) evento++; },
    /** mola: { p, r } deslocamento e giro extra; alvo: 0 quadril … 1 luneta. */
    atualizar(dt, { mirar = 0, mola = null, brilho = 0, tiro = 0 } = {}) {
      const c = C[nome]; t += dt; while (evento < c.sons.length && t >= c.sons[evento][0]) { som?.(c.sons[evento][1]); evento++; } if (t >= c.dur && nome !== 'quadril') { const antes = nome; this.tocar('quadril', { inicio: antes === 'exame' || antes === 'recarga' ? 0.2 : antes === 'ferrolho' ? 4 : 0, fusao: antes === 'ferrolho' ? 0.05 : 0.2 }); }
      avaliar(A, C[nome], t); funde = Math.min(1, funde + dt / durF); primeiro = false; if (funde < 1) { const k = S(0, 1, funde); for (const n of ['arma', 'amp', 'esq', 'dir']) misturar(A[n], { p: Z[n].p.clone(), q: Z[n].q.clone() }, { p: A[n].p.clone(), q: A[n].q.clone() }, k); for (let i = 0; i < 20; i++) A.dedos[i] = Z.dedos[i] + (A.dedos[i] - Z.dedos[i]) * k; A.cot.lerpVectors(Z.cot, A.cot, k); for (let i = 0; i < 20; i++) A.dedosD[i] = Z.dedosD[i] + (A.dedosD[i] - Z.dedosD[i]) * k; A.cotD.lerpVectors(Z.cotD, A.cotD, k); for (const n of ESC) A.e[n] = Z.e[n] + (A.e[n] - Z.e[n]) * k; }
      copiar(G, A); // luneta e mola movem o conjunto inteiro; o que está preso ao rifle vai junto
      dentro(loc, A.arma, A.amp); const ampL = { p: loc.p.clone(), q: loc.q.clone() }; dentro(loc, A.arma, A.esq); const esqL = { p: loc.p.clone(), q: loc.q.clone() };
      if (mirar > 0) misturar(G.arma, { p: A.arma.p.clone(), q: A.arma.q.clone() }, mira, mirar); if (mola) { armaMola.p.copy(mola.p); armaMola.q.copy(mola.q); compor(G.arma, armaMola, { p: G.arma.p.clone(), q: G.arma.q.clone() }); }
      compor(G.amp, G.arma, ampL); compor(G.esq, G.arma, esqL);
      const e = A.e; rifle.obj.position.copy(G.arma.p); rifle.obj.quaternion.copy(G.arma.q); dentro(loc, G.arma, G.amp); rifle.ampola.position.copy(loc.p); rifle.ampola.quaternion.copy(loc.q); dentro(loc, G.arma, G.esq); luvas.esq.obj.position.copy(loc.p); luvas.esq.obj.quaternion.copy(loc.q); luvas.esq.dedos(A.dedos);
      luvas.dir.obj.position.copy(A.dir.p); luvas.dir.obj.quaternion.copy(A.dir.q); dedosD.set(A.dedosD); if (tiro > 0) for (let i = 4; i < 8; i++) dedosD[i] += (peg.gatilho[i] - peg.punho.dedos[i]) * tiro; luvas.dir.dedos(dedosD);
      rifle.obj.updateMatrix(); bw.copy(rifle.obj.matrix).invert(); luvas.esq.cotovelo(ce.copy(A.cot).applyMatrix4(bw)); luvas.dir.cotovelo(cd.copy(A.cotD).applyMatrix4(bw), 1.15);
      const k = e.abre; rifle.frente.position.z = -0.150 * k; rifle.varas.position.z = -0.062 * k; rifle.varas.rotation.z = k * 0.9; rifle.embolo.position.z = -0.213 + 0.018 * k - e.dna * 0.006 * Math.sin(t * 5); rifle.embolo.rotation.z = t * (0.3 + e.menta * 0.8); rifle.camara.position.z = -0.030 * k; rifle.presilhas.forEach((p, i) => { p.rotation.x = -(e.presilha * (0.95 + 0.12 * Math.sin(i * 2.1))); });
      const pu = rifle.planta.u; pu.uCresce.value = e.cresce; pu.uMurcha.value = e.murcha; rifle.planta.semente.visible = e.semente > 0.5; vapor.semente.visible = e.mao > 0.5; if (vapor.semente.visible) { vapor.semente.position.copy(pinca).applyQuaternion(G.esq.q).add(G.esq.p); vapor.semente.quaternion.copy(G.esq.q); }
      rifle.dna.u.uCresce.value = e.dna; rifle.dna.u.uCaos.value = e.caos; rifle.dna.nevoa = e.nevoa + brilho * 0.5; tHolo += dt; holo.forca = Math.max(e.holo, brilho * 0.8); vapor.tocar(c.vapor, t, dt); return { menta: e.menta + brilho * 1.4, lamp: e.lamp, holo: Math.max(e.holo, brilho) }; } };
}

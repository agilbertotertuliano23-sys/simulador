// Montaria: cavalo + arreio + cavaleiro + rédeas. A proa do conjunto é -Z, como em todos os jogos.
import * as T from 'three';
import { clone } from '../../vendor/three/utils/SkeletonUtils.js';
import { criarAndar } from './passadas.js';
import { criarArreio, materiaisArreio, EIXO } from './arreio.js';
import { Cavaleiro } from './cavaleiro.js';
import { limitar, seguir } from '../../nucleo/util.js';

export const ALTO = 2.28, GIRO = 1.09; const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

/** O que é comum a todos: modelos, texturas e arreio medido uma vez só. */
export function criarTropa({ cavalo, cavaleiro, roupa, env }) {
  cavalo.rotation.y = GIRO; cavalo.updateMatrixWorld(true); let me; cavalo.traverse((o) => { if (o.isMesh) me = o; }); const p = me.geometry.attributes.position, ix = me.geometry.index.array, m = me.bindMatrix.clone().premultiply(cavalo.matrixWorld).premultiply(new T.Matrix4().makeScale(ALTO, ALTO, ALTO)), w = new Float32Array(p.count * 3), v = V(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(w, i * 3); const pele = new Float32Array(ix.length * 3); for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) pele[i * 3 + k] = w[ix[i] * 3 + k];
  const arreio = criarArreio(pele), mat = materiaisArreio(env), pelo = me.material.map; pelo.anisotropy = 4; cavalo.rotation.y = 0; cavalo.updateMatrixWorld(true);
  return { cavalo, cavaleiro, roupa, arreio, mat, pelo, env };
}
const CHAPEU = () => { const g = new T.LatheGeometry([[0, 0.135], [0.06, 0.138], [0.088, 0.120], [0.100, 0.060], [0.106, 0.012], [0.125, 0.002], [0.19, 0.006], [0.205, 0.016], [0.208, 0.012], [0.19, -0.002], [0.12, -0.008], [0.100, 0.0]].map(([x, y]) => new T.Vector2(x, y)), 36), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.12) p.setY(i, y + 0.055 * (x / 0.2) ** 2 - 0.018 * (z / 0.2) ** 2); else if (y > 0.09) p.setY(i, y - 0.030 * Math.exp(-((x / 0.028) ** 2))); p.setZ(i, z * 1.14); } g.computeVertexNormals(); return g; };

/** pelagem: cor que tinge o pelo claro · traje: null = roupa original; [camisa, calça, chapéu] para os rivais. */
export function criarMontaria(tr, { pelagem = 0xffffff, traje = null, leve = false } = {}) {
  const obj = new T.Group(), dentro = new T.Group(), escala = new T.Group(); obj.add(dentro); dentro.add(escala); dentro.rotation.y = Math.PI; escala.scale.setScalar(ALTO); escala.position.x = -EIXO.x;
  const animal = clone(tr.cavalo); animal.rotation.set(0, GIRO, 0); animal.position.set(0, 0, 0); animal.updateMatrixWorld(true); let me; animal.traverse((o) => { if (o.isMesh) me = o; }); me.geometry = me.geometry.clone(); me.material = new T.MeshStandardMaterial({ map: tr.pelo, color: pelagem, roughness: 0.62, envMap: tr.env, envMapIntensity: 0.55 }); me.castShadow = me.receiveShadow = true; me.frustumCulled = false;
  const andar = criarAndar(animal, ALTO), inv = new T.Matrix4(), peca = (g, m, pai) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; inv.copy(pai.matrixWorld).invert().scale(new T.Vector3(1 / ALTO, 1 / ALTO, 1 / ALTO)); o.applyMatrix4(inv); pai.add(o); return o; };
  const corpo = peca(tr.arreio.couro, tr.mat.couro, animal); peca(tr.arreio.manta, tr.mat.manta, animal); const cabeca = animal.getObjectByName('tripoHead_5'), rosto = peca(tr.arreio.rosto, tr.mat.couro, cabeca), nuca = animal.getObjectByName('tripoHead_3'); escala.add(animal);
  // cavaleiro
  const gente = clone(tr.cavaleiro), nomeFica = leve ? 'cavaleiro_leve' : 'cavaleiro'; let pele = null; gente.traverse((o) => { if (o.isMesh) { if (o.name === nomeFica) pele = o; o.visible = o.name === nomeFica; } }); for (const n of leve ? ['cavaleiro'] : ['cavaleiro_leve']) gente.getObjectByName(n)?.removeFromParent();
  pele.material = tr.roupa(traje); pele.castShadow = pele.receiveShadow = true; pele.frustumCulled = false; const cav = new Cavaleiro(gente); dentro.add(gente);
  if (traje?.[2]) { const c = new T.Mesh(tr.chapeu ||= CHAPEU(), new T.MeshStandardMaterial({ color: traje[2], roughness: 0.8, side: T.DoubleSide })); c.castShadow = true; c.frustumCulled = false; const r = cav.o.cabeca; c.position.set(0, 0.120, 0.012); c.rotation.x = -0.10; const g = new T.Group(); g.quaternion.copy(r.rQ).invert(); g.add(c); r.o.add(g); }
  // rédeas: do freio às mãos, com barriga conforme a tensão
  const NS = 14, red = new T.BufferGeometry(), rp = new Float32Array(2 * NS * 2 * 3), ri = []; for (let l = 0; l < 2; l++) for (let i = 0; i < NS - 1; i++) { const a = (l * NS + i) * 2; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } red.setAttribute('position', new T.BufferAttribute(rp, 3)); red.setAttribute('normal', new T.BufferAttribute(new Float32Array(rp.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); red.setIndex(ri); const redea = new T.Mesh(red, new T.MeshStandardMaterial({ color: 0x2b1409, roughness: 0.6, side: T.DoubleSide })); redea.frustumCulled = false; redea.castShadow = true; dentro.add(redea);
  const rel = new T.Matrix4(), relC = new T.Matrix4(), nQ = nuca.quaternion.clone(), g = { quadril: V(), pes: [V(), V()], maos: [V(), V()], arf: 0 }, a = V(), b = V(), c = V(), st = { ciclo: 0 }, SELA = V(EIXO.x, tr.arreio.topo(-0.05) + 0.135, -0.085), MAO = [V(EIXO.x + 0.105, tr.arreio.topo(-0.05) + 0.40, 0.40), V(EIXO.x - 0.105, tr.arreio.topo(-0.05) + 0.40, 0.40)], PE = [tr.arreio.PE[1], tr.arreio.PE[0]], AR = [tr.arreio.ARGOLA[1], tr.arreio.ARGOLA[0]]; let mz = 0;
  /** e: { v, turbo, vira, freio, salto, mao, acena, olha } */
  function atualizar(dt, t, e) {
    const f = andar(dt, t, { v: e.v, mao: e.mao || 0, salto: e.salto ?? -1, energia: (e.turbo || 0) * 0.8 }); st.ciclo = e.v > 5.2 ? f.galope : e.v > 2.1 ? f.trote : f.passo;
    escala.updateMatrix(); animal.updateMatrix(); corpo.updateMatrix(); rel.multiplyMatrices(escala.matrix, animal.matrix).multiply(corpo.matrix); // sela -> montaria
    g.quadril.copy(SELA).applyMatrix4(rel); g.arf = Math.asin(limitar(-a.set(0, 0, 1).transformDirection(rel).y, -1, 1)); for (let i = 0; i < 2; i++) g.pes[i].copy(PE[i]).applyMatrix4(rel);
    // a mão acompanha o pescoço
    let o = cabeca; relC.identity(); const cadeia = []; while (o !== animal) { cadeia.push(o); o = o.parent; } relC.multiplyMatrices(escala.matrix, animal.matrix); for (let i = cadeia.length - 1; i >= 0; i--) { cadeia[i].updateMatrix(); relC.multiply(cadeia[i].matrix); } relC.multiply(rosto.matrix);
    const arg = AR.map((p, i) => (i ? c : a).copy(p).applyMatrix4(relC)); mz = seguir(mz, (arg[0].z + arg[1].z) / 2, 12, dt); const nod = limitar((mz - 1.12) * 0.55, -0.14, 0.16);
    for (let i = 0; i < 2; i++) { g.maos[i].copy(MAO[i]).applyMatrix4(rel); g.maos[i].z += nod + (e.turbo || 0) * 0.14 - (e.freio || 0) * 0.20; g.maos[i].y += (e.freio || 0) * 0.10 + (e.turbo || 0) * 0.03; g.maos[i].x += (e.vira || 0) * -0.05; }
    cav.posar(dt, { v: e.v, ciclo: st.ciclo, turbo: e.turbo || 0, vira: e.vira || 0, freio: e.freio || 0, salto: e.salto ?? -1, acena: e.acena || 0, olha: e.olha }, g);
    for (let l = 0; l < 2; l++) { const p = arg[l], q = cav.punho(l ? 'D' : 'E', b), dist = p.distanceTo(q), bar = limitar(1.02 - dist, 0.02, 0.5) * 0.55 * (1 - (e.freio || 0) * 0.7), s = l ? -1 : 1; for (let i = 0; i < NS; i++) { const k = i / (NS - 1), y = 4 * k * (1 - k) * bar, x = p.x + (q.x - p.x) * k + s * 4 * k * (1 - k) * 0.055, h = p.y + (q.y - p.y) * k - y, z = p.z + (q.z - p.z) * k, j = (l * NS + i) * 6; rp[j] = x; rp[j + 1] = h + 0.009; rp[j + 2] = z; rp[j + 3] = x; rp[j + 4] = h - 0.009; rp[j + 5] = z; } } red.attributes.position.needsUpdate = true;
  }
  return { obj, atualizar, cav, animal, malhas: { cavalo: me, gente: pele }, st, dentro };
}

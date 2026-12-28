// Divide cenários grandes em ladrilhos: o que está fora da vista deixa de ser desenhado. Nada muda na imagem.
import * as T from 'three';

/** Separa os triângulos por região; os vértices continuam compartilhados. */
export function fatiar(geo, lado, material) {
  const g = new T.Group(), p = geo.attributes.position, ix = geo.index.array, mapa = new Map();
  for (let t = 0; t < ix.length; t += 3) { const x = (p.getX(ix[t]) + p.getX(ix[t + 1]) + p.getX(ix[t + 2])) / 3, z = (p.getZ(ix[t]) + p.getZ(ix[t + 1]) + p.getZ(ix[t + 2])) / 3, k = `${Math.floor(x / lado)},${Math.floor(z / lado)}`; let l = mapa.get(k); if (!l) mapa.set(k, l = []); l.push(ix[t], ix[t + 1], ix[t + 2]); }
  const a = new T.Vector3(); for (const l of mapa.values()) { const q = new T.BufferGeometry(); for (const n in geo.attributes) q.setAttribute(n, geo.attributes[n]); q.setIndex(l); const cx = new T.Box3(); for (const i of l) cx.expandByPoint(a.fromBufferAttribute(p, i)); q.boundingBox = cx; q.boundingSphere = cx.getBoundingSphere(new T.Sphere()); q.boundingSphere.radius += 2; const m = new T.Mesh(q, material); m.matrixAutoUpdate = false; g.add(m); }
  return g;
}
/** Instâncias agrupadas por região. compor(item, matriz) monta cada uma; dados = { nome: [tamanho, item => valores] }. */
export function espalhar(geo, material, itens, lado, compor, dados = {}) {
  const g = new T.Group(), mapa = new Map(); for (const o of itens) { const k = `${Math.floor(o.x / lado)},${Math.floor(o.z / lado)}`; let l = mapa.get(k); if (!l) mapa.set(k, l = []); l.push(o); }
  const M = new T.Matrix4(); for (const l of mapa.values()) { const q = new T.BufferGeometry(); for (const n in geo.attributes) q.setAttribute(n, geo.attributes[n]); q.setIndex(geo.index); for (const n in dados) { const [k, f] = dados[n], v = new Float32Array(l.length * k); l.forEach((o, i) => v.set(f(o), i * k)); q.setAttribute(n, new T.InstancedBufferAttribute(v, k)); }
    const m = new T.InstancedMesh(q, material, l.length); l.forEach((o, i) => { compor(o, M); m.setMatrixAt(i, M); }); m.computeBoundingSphere(); m.matrixAutoUpdate = false; g.add(m); }
  return g;
}

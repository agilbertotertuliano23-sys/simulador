// A sede do haras: casas, cavalariças, pórtico, redondel, piquetes e pista de vaquejada (peças do WEB-Haras).
// Tudo que é fixo vira poucas malhas, divididas por região, para a placa desenhar só o que aparece.
import * as T from 'three';
import { casas, baias, entrada } from './maquete/construcoes.js';
import { pista, redondel, pastos } from './maquete/pista.js';
import { box, post, group, mesh, stone, wood, iron, ivory, oak, lamp, paint, bush, beam } from './maquete/oficina.js';
import { criarFesta } from './festa.js';

const M = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3();
/** Junta as peças por material e por região. Cores lisas passam para os vértices. */
export function assar(raiz, lado = 62) {
  raiz.updateMatrixWorld(true); const lotes = new Map(), cor = new Map(), saida = new T.Group();
  raiz.traverse((o) => { if (!o.isMesh) return; const m = o.material, lisa = !m.map && !m.onBeforeCompile.toString().includes('uniforms') && m.metalness !== 0.12 && !(m.emissiveIntensity > 1.01), mm = lisa ? `liso/${m.roughness}/${m.side}` : m.uuid; if (!cor.has(mm)) cor.set(mm, lisa ? new T.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, side: m.side }) : m); v.setFromMatrixPosition(o.matrixWorld); const k = `${mm}|${Math.floor(v.x / lado)},${Math.floor(v.z / lado)}`; let l = lotes.get(k); if (!l) lotes.set(k, l = { m: cor.get(mm), lisa, itens: [], nv: 0, ni: 0 }); l.itens.push(o); l.nv += o.geometry.attributes.position.count; l.ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; });
  let tri = 0; for (const l of lotes.values()) { const p = new Float32Array(l.nv * 3), n = new Float32Array(l.nv * 3), uv = new Float32Array(l.nv * 2), c = l.lisa ? new Float32Array(l.nv * 3) : null, ix = new Uint32Array(l.ni); let a = 0, b = 0; for (const o of l.itens) { const g = o.geometry, gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv, t = o.matrixWorld; N3.getNormalMatrix(t); for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(t).toArray(p, (a + i) * 3); v.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize().toArray(n, (a + i) * 3); if (gu) { uv[(a + i) * 2] = gu.getX(i); uv[(a + i) * 2 + 1] = gu.getY(i); } if (c) o.material.color.toArray(c, (a + i) * 3); } if (g.index) for (let i = 0; i < g.index.count; i++) ix[b++] = a + g.index.getX(i); else for (let i = 0; i < gp.count; i++) ix[b++] = a + i; a += gp.count; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (c) g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); const q = new T.Mesh(g, l.m); q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; saida.add(q); tri += ix.length / 3; }
  saida.userData.tri = tri; return saida;
}
function fonte(p) { const g = group(p); const disco = (y, r, h, c) => mesh(g, new T.CylinderGeometry(r, r, h, 40), c, 0, y, 0); disco(0.16, 2.98, 0.3, stone); disco(0.39, 2.81, 0.32, 0xdecca8); disco(0.56, 2.55, 0.05, paint(0x1d3a3c, { roughness: 0.2 })); for (let i = 0; i < 30; i++) { const a = i * Math.PI / 15; box(g, 0xf1dcb5, Math.sin(a) * 2.78, 0.587, Math.cos(a) * 2.78, 0.57, 0.19, 0.38).rotation.y = a; } for (const [y, r] of [[0.62, 0.57], [1.32, 0.68], [1.46, 0.88], [1.85, 0.21], [2.28, 0.47]]) disco(y, r, 0.15, 0xd4b68a); disco(1.54, 0.19, 1.5, stone); }
function jardins(p) { // canteiros, bancos e postes de luz
  for (let i = 0; i < 44; i++) { const a = i * Math.PI / 22; if (Math.abs(Math.sin(a * 2)) < 0.16) continue; const x = Math.cos(a) * 8.4, z = Math.sin(a) * 7.2; bush(p, i % 3 ? 0x3d5a22 : 0x55702a, x, 0.22, z, 0.55, 0.42); if (i % 2) bush(p, [0xc23a52, 0xe9b949, 0xf0e6dc][i % 3], x * 1.03, 0.52, z * 1.03, 0.17, 0.12); }
  for (const [x, z, a] of [[-5, 3.6, 0.9], [5, 3.6, -0.9], [-5, -3.6, 2.2], [5, -3.6, -2.2]]) { const g = group(p, x, 0, z, a + Math.PI); for (const s of [-1, 1]) box(g, iron, s * 0.7, 0.22, 0, 0.07, 0.44, 0.46); for (let i = 0; i < 3; i++) box(g, oak, 0, 0.46, -0.16 + i * 0.16, 1.7, 0.05, 0.13); for (let i = 0; i < 2; i++) box(g, oak, 0, 0.68 + i * 0.18, -0.26, 1.7, 0.13, 0.05); }
  for (const [x, z] of [[-3.8, 18], [3.8, 26], [-3.8, 34], [3.8, 42], [-3.8, 58], [3.8, 64], [15.5, -8], [15.5, 6], [-16, -8], [-16, 8]]) { post(p, iron, x, 1.5, z, 0.05, 3); box(p, iron, x, 3.02, z, 0.34, 0.05, 0.34); box(p, lamp, x, 3.2, z, 0.2, 0.3, 0.2); box(p, iron, x, 3.4, z, 0.4, 0.06, 0.4); }
  for (const [x, z] of [[-40, 28], [34, 40], [-60, -34]]) { box(p, wood, x, 0.55, z, 2.6, 1.1, 1.3); for (let i = 0; i < 5; i++) box(p, ivory, x - 1.1 + i * 0.55, 0.58, z + 0.67, 0.06, 1.0, 0.04); }
}
export function criarSede() {
  const raiz = new T.Group(); casas(raiz); baias(raiz); entrada(raiz); pista(raiz); redondel(raiz); pastos(raiz); fonte(raiz); jardins(raiz); criarFesta(raiz);
  raiz.updateMatrixWorld(true); const cercas = []; raiz.traverse((o) => { if (o.userData.cerca) { const a = new T.Vector3().applyMatrix4(o.matrixWorld), b = new T.Vector3(o.userData.cerca, 0, 0).applyMatrix4(o.matrixWorld); cercas.push([a.x, a.z, b.x, b.z]); } }); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = a + Math.PI / 12; cercas.push([17 + 10 * Math.cos(a), 28 + 10 * Math.sin(a), 17 + 10 * Math.cos(b), 28 + 10 * Math.sin(b)]); }
  cercas.push(...raiz.userData.cercas); return { grupo: assar(raiz), cercas, fardos: raiz.userData.fardos };
}
export { beam };

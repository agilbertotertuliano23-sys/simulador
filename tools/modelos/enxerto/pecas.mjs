// Bancada do Enxerto: formas com chanfro, varreduras e a gravação das peças com sombra de contato por vértice.
import * as T from 'three';
import fs from 'node:fs';
import { malhar } from '../../../nucleo/esculpir.js';
import { montar, lancar } from './raios.mjs';

export { malhar };
export const V = (...a) => new T.Vector3(...a);
/** Marca o material nos vértices: cor, aspereza, metal e luz própria (0 a 1). */
export function mat(g, [cor, rug, met, luz = 0]) {
  const c = new T.Color(cor), n = g.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { C.set([c.r, c.g, c.b], i * 3); M.set([rug, met, luz], i * 3); }
  g.setAttribute('cor', new T.BufferAttribute(C, 3)); g.setAttribute('mat', new T.BufferAttribute(M, 3)); return g;
}
/** Repinta os vértices em que fn(x, y, z, nx, ny, nz) devolve um material. */
export function repintar(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, C = g.attributes.cor, M = g.attributes.mat, c = new T.Color();
  for (let i = 0; i < p.count; i++) { const m = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); if (m) { c.set(m[0]); C.setXYZ(i, c.r, c.g, c.b); M.setXYZ(i, m[1], m[2], m[3] || 0); } } return g;
}
export function mover(g, pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1]) { return g.applyMatrix4(new T.Matrix4().compose(V(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...esc))); }
/** Põe o eixo Z da peça na direção d, no ponto p. */
export function apontar(g, p, d, giro = 0) { const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...d).normalize()); return g.applyMatrix4(new T.Matrix4().makeRotationZ(giro)).applyMatrix4(new T.Matrix4().compose(V(...p), q, V(1, 1, 1))); }

/** Bloco de cantos redondos. */
export function bloco(l, a, p, r = 0.002, k = 3) {
  const g = new T.BoxGeometry(1, 1, 1, 2 * k + 1, 2 * k + 1, 2 * k + 1), P = g.attributes.position, N = g.attributes.normal, m = [l / 2, a / 2, p / 2]; r = Math.min(r, ...m.map((v) => v * 0.999));
  for (let i = 0; i < P.count; i++) {
    const q = [P.getX(i), P.getY(i), P.getZ(i)], d = [0, 0, 0], b = [0, 0, 0];
    for (let e = 0; e < 3; e++) { const u = Math.round((q[e] + 0.5) * (2 * k + 1)), s = u <= k ? -1 : 1, t = u <= k ? 1 - u / k : (u - k - 1) / k; b[e] = s * (m[e] - r); d[e] = s * Math.tan(t * Math.PI / 4); }
    const n = [N.getX(i), N.getY(i), N.getZ(i)], face = n.findIndex((v) => Math.abs(v) > 0.5); d[face] = Math.sign(n[face]); const h = Math.hypot(...d);
    P.setXYZ(i, b[0] + d[0] / h * r, b[1] + d[1] / h * r, b[2] + d[2] / h * r); N.setXYZ(i, d[0] / h, d[1] / h, d[2] / h);
  } return g;
}
/** Peça de torno em volta do eixo Z: perfil [z, r], com cada quina quebrada por um chanfro redondo. */
export function torno(perfil, { seg = 48, b = 0.0009, fechado = false, lados = 0 } = {}) {
  const n = perfil.length, pts = []; // [z, r, nz, nr]
  const nor = (a, c) => { const dz = c[0] - a[0], dr = c[1] - a[1], h = Math.hypot(dz, dr) || 1; return [-dr / h, dz / h]; };
  const total = fechado ? n : n - 1;
  for (let i = 0; i < n; i++) {
    const a = perfil[(i - 1 + n) % n], p = perfil[i], c = perfil[(i + 1) % n], ini = !fechado && i === 0, fim = !fechado && i === n - 1;
    if (ini) { pts.push([p[0], p[1], ...nor(p, c)]); continue; } if (fim) { pts.push([p[0], p[1], ...nor(a, p)]); continue; }
    const n0 = nor(a, p), n1 = nor(p, c), l0 = Math.hypot(p[0] - a[0], p[1] - a[1]), l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), d = Math.min(p[2] ?? b, l0 * 0.45, l1 * 0.45), giro = n0[0] * n1[0] + n0[1] * n1[1];
    if (giro > 0.995) { pts.push([p[0], p[1], (n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2]); continue; }
    const A = [p[0] + (a[0] - p[0]) / l0 * d, p[1] + (a[1] - p[1]) / l0 * d], B = [p[0] + (c[0] - p[0]) / l1 * d, p[1] + (c[1] - p[1]) / l1 * d];
    for (const t of [0, 0.33, 0.67, 1]) { const u = 1 - t, z = u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], r = u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]; let nz = n0[0] * u + n1[0] * t, nr = n0[1] * u + n1[1] * t; const h = Math.hypot(nz, nr) || 1; pts.push([z, r, nz / h, nr / h]); }
  }
  if (fechado) pts.push(pts[0]);
  const P = [], N = [], I = [], S = lados || seg, W = S + 1; void total;
  if (lados) { // prisma facetado: cada face com a própria normal
    for (let j = 0; j < S; j++) for (const [z, r, nz, nr] of pts) for (const e of [0, 1]) { const a = (j + e) / S * Math.PI * 2, m = (j + 0.5) / S * Math.PI * 2, R = r / Math.cos(Math.PI / S); P.push(Math.cos(a) * R, Math.sin(a) * R, z); N.push(Math.cos(m) * nr, Math.sin(m) * nr, nz); }
    const L = pts.length; for (let j = 0; j < S; j++) for (let i = 0; i < L - 1; i++) { const o = (j * L + i) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  } else {
    pts.forEach(([z, r, nz, nr]) => { for (let j = 0; j <= S; j++) { const a = j / S * Math.PI * 2; P.push(Math.cos(a) * r, Math.sin(a) * r, z); N.push(Math.cos(a) * nr, Math.sin(a) * nr, nz); } });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * W + j; I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return alinhar(g);
}
/** Triângulos no mesmo sentido das normais. */
export function alinhar(g) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, a = V(), b = V(), c = V(), m = V();
  for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(p, I[i]); b.fromBufferAttribute(p, I[i + 1]).sub(a); c.fromBufferAttribute(p, I[i + 2]).sub(a); b.cross(c); m.set(0, 0, 0); for (let k = 0; k < 3; k++) { m.x += n.getX(I[i + k]); m.y += n.getY(I[i + k]); m.z += n.getZ(I[i + k]); } if (b.dot(m) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } return g;
}
/** Tubo por pontos, com raio constante ou r(t), e pontas arredondadas. */
export function tubo(pts, r, { seg = 14, passos = 0, reto = false } = {}) {
  const cur = pts.length === 2 || reto ? null : new T.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal'), R = typeof r === 'function' ? r : () => r;
  const n = passos || (cur ? Math.max(8, Math.round(cur.getLength() / 0.004)) : pts.length - 1), pos = [], P = [], N = [], I = [];
  for (let i = 0; i <= n; i++) pos.push(cur ? cur.getPointAt(i / n) : V(...pts[i]));
  const tg = (i) => pos[Math.min(n, i + 1)].clone().sub(pos[Math.max(0, i - 1)]).normalize(); let u = V(0.31, 0.95, 0.07).cross(tg(0)).normalize(); const aneis = [];
  const anel = (c, t, rr, ax) => { u.addScaledVector(t, -u.dot(t)).normalize(); const v = t.clone().cross(u); aneis.push(P.length / 3); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); P.push(c.x + d.x * rr, c.y + d.y * rr, c.z + d.z * rr); const m = d.multiplyScalar(Math.sqrt(Math.max(0, 1 - ax * ax))).addScaledVector(t, ax); N.push(m.x, m.y, m.z); } };
  const t0 = tg(0), t1 = tg(n), r0 = R(0), r1 = R(1); for (const k of [1, 0.85, 0.5]) anel(pos[0].clone().addScaledVector(t0, -k * r0 * 0.6), t0, r0 * Math.sqrt(1 - k * k) + 1e-6, -k);
  for (let i = 0; i <= n; i++) anel(pos[i], tg(i), R(i / n), 0); for (const k of [0.5, 0.85, 1]) anel(pos[n].clone().addScaledVector(t1, k * r1 * 0.6), t1, r1 * Math.sqrt(1 - k * k) + 1e-6, k);
  for (let i = 0; i < aneis.length - 1; i++) for (let j = 0; j < seg; j++) { const a = aneis[i] + j, b = aneis[i + 1] + j; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return alinhar(g);
}
/** Chapa recortada: contorno [x, y] com espessura em Z e bordas chanfradas. */
export function chapa(contorno, esp, b = 0.0008, furos = []) {
  const s = new T.Shape(contorno.map(([x, y]) => new T.Vector2(x, y))); for (const [x, y, r] of furos) { const h = new T.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new T.ExtrudeGeometry(s, { depth: esp - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, b - esp / 2); return g;
}
export const esfera = (r, seg = 24) => new T.SphereGeometry(r, seg, Math.round(seg * 0.7));

/** Junta peças já marcadas, soldando vértices iguais. */
export function soldar(lista) {
  const mapa = new Map(), P = [], N = [], C = [], M = [], I = [];
  for (const g of lista) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.cor, m = g.attributes.mat, ix = g.index, q = ix ? ix.count : p.count; const id = new Int32Array(p.count).fill(-1);
    const pega = (i) => { if (id[i] >= 0) return id[i]; const k = [p.getX(i) * 2e5, p.getY(i) * 2e5, p.getZ(i) * 2e5, n.getX(i) * 60, n.getY(i) * 60, n.getZ(i) * 60, c.getX(i) * 255, m.getX(i) * 99].map(Math.round).join(); let j = mapa.get(k); if (j === undefined) { j = P.length / 3; mapa.set(k, j); P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.getX(i), c.getY(i), c.getZ(i)); M.push(m.getX(i), m.getY(i), m.getZ(i)); } id[i] = j; return j; };
    for (let i = 0; i < q; i += 3) { const a = pega(ix ? ix.getX(i) : i), b = pega(ix ? ix.getX(i + 1) : i + 1), d = pega(ix ? ix.getX(i + 2) : i + 2); if (a !== b && b !== d && a !== d) I.push(a, b, d); } }
  return { P: Float32Array.from(P), N: Float32Array.from(N), C: Float32Array.from(C), M: Float32Array.from(M), I: Uint32Array.from(I) };
}

/** Sombra de contato (raios para fora) e borda (raios curtos para dentro) por vértice. grupos: peças que também fazem sombra. */
export async function assar(pecas, { alcance = 0.05, raios = 28, grupos = null } = {}) {
  const feitas = new Map();
  for (const [nome, m] of Object.entries(pecas)) { const viz = grupos?.[nome] || [nome], ch = [...viz].sort().join(); let arv = feitas.get(ch); if (!arv) { const t = []; for (const v of viz) { const { P, I } = pecas[v]; for (const i of I) t.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } arv = montar(Float32Array.from(t)); feitas.set(ch, arv); } await lancar(arv, m, { raios, alcance }); }
  return pecas;
}
/** Grava tudo num arquivo só: índice em JSON + blocos de números. extra: atributos a mais por peça ({ nome: {dado, k} }). */
export function gravar(arquivo, pecas, dados = {}) {
  const blocos = [], ind = {}; let o = 0; const por = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), i = o; blocos.push(b); o += b.length; const r = (4 - o % 4) % 4; if (r) { blocos.push(Buffer.alloc(r)); o += r; } return i; };
  const u8 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (const [nome, m] of Object.entries(pecas)) { const n = m.P.length / 3, nor = new Int8Array(n * 4), cor = new Uint8Array(n * 4), mt = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { nor[i * 4 + e] = Math.round(m.N[i * 3 + e] * 127); cor[i * 4 + e] = u8(Math.sqrt(m.C[i * 3 + e])); mt[i * 4 + e] = u8(m.M[i * 3 + e]); } cor[i * 4 + 3] = u8(m.ao?.[i] ?? 1); mt[i * 4 + 3] = u8(m.borda?.[i] ?? 0); }
    ind[nome] = { n, i: m.I.length, pos: por(m.P), nor: por(nor), cor: por(cor), mat: por(mt), idx: por(n < 65536 ? Uint16Array.from(m.I) : m.I), curto: n < 65536 }; for (const [k, v] of Object.entries(m.extra || {})) ind[nome][k] = por(v); }
  const cab = Buffer.from(JSON.stringify({ pecas: ind, ...dados })), pad = (4 - (cab.length + 4) % 4) % 4, t = Buffer.alloc(4); t.writeUInt32LE(cab.length + pad); fs.mkdirSync(new URL('.', arquivo), { recursive: true }); fs.writeFileSync(arquivo, Buffer.concat([t, cab, Buffer.alloc(pad, 32), ...blocos]));
  console.log(Object.entries(ind).map(([k, v]) => `${k}: ${v.n} vértices, ${v.i / 3} triângulos`).join('\n'), `\n${((o + cab.length) / 1048576).toFixed(2)} MB`);
}

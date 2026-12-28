// O que transforma a trilha em corrida: linha de chegada, bandeirinhas, fardos nas curvas, cercas brancas e placas de curva.
import * as T from 'three';
import { box, post, group, mesh, wood, ivory, paint, face } from './maquete/oficina.js';
import { altura } from './chao.js';
import { em, VOLTA } from './trilha.js';

const CORES = [0xc8321f, 0xf0b52c, 0x2c6e9c, 0xf4ead6, 0x3f8f4e];
function varal(p, a, b, alto, barriga, n) { // fio com bandeirinhas de festa
  const A = new T.Vector3(...a), B = new T.Vector3(...b), q = new T.Vector3(), d = B.clone().sub(A).setY(0).normalize(), P = []; for (let i = 0; i <= n; i++) { const k = i / n; q.lerpVectors(A, B, k); q.y += alto - 4 * k * (1 - k) * barriga; P.push(q.clone()); } for (let i = 0; i < n; i++) { const c = P[i].clone().lerp(P[i + 1], 0.5), g = group(p, c.x, c.y, c.z, Math.atan2(-(P[i + 1].z - P[i].z), P[i + 1].x - P[i].x)), l = P[i].distanceTo(P[i + 1]); box(g, wood, 0, 0, 0, l, 0.012, 0.012); const w = l * 0.36, h = 0.36; face(g, paint(CORES[i % 5], { side: T.DoubleSide, roughness: 0.9 }), [[-w, 0, 0], [w, 0, 0], [w, -h, 0.04], [0, -h * 0.68, 0.02], [-w, -h, 0.04]], [[0, 0], [1, 0], [1, 1], [0.5, 0.7], [0, 1]], [0, 2, 1, 0, 3, 2, 0, 4, 3]); } return d;
}
export function criarFesta(raiz) {
  raiz.userData.cercas = []; raiz.userData.fardos = [];
  // largada: faixa quadriculada no chão entre os mastros da pista
  for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) { const o = mesh(raiz, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), (i + j) % 2 ? 0x1c1a18 : 0xf6efe2, 43.5 + i, 0.075, 11.5 + j); o.castShadow = false; }
  varal(raiz, [42.2, 0, 12], [69.8, 0, 12], 6.6, 1.1, 40); varal(raiz, [41.4, 0, 22], [70.6, 0, 22], 6.4, 1.1, 40); for (const x of [42.2, 69.8]) post(raiz, wood, x, 3.35, 12, 0.09, 6.7); for (const x of [41.4, 70.6]) post(raiz, wood, x, 3.25, 22, 0.09, 6.5);
  // varais sobre a trilha em dois pontos do percurso
  for (const s of [204, 556]) { const a = em(s, -8), b = em(s, 8), ya = altura(a.x, a.z), yb = altura(b.x, b.z); post(raiz, wood, a.x, ya + 2.7, a.z, 0.10, 5.6); post(raiz, wood, b.x, yb + 2.7, b.z, 0.10, 5.6); varal(raiz, [a.x, ya, a.z], [b.x, yb, b.z], 5.3, 0.8, 24); }
  // cerca branca acompanhando a trilha, no lado de dentro do haras e nas curvas
  for (const [s0, s1, lado] of [[98, 178, 1], [234, 264, 1], [316, 392, 1], [404, 442, -1], [500, 550, 1], [634, VOLTA - 46, 1]]) { let ant = null; { const a = []; for (let s = s0; s <= s1; s += 5.2) { const o = em(s, lado * (em(s).meia + 2.7)); a.push([o.x, o.z]); } for (let i = 1; i < a.length; i++) raiz.userData.cercas.push([...a[i - 1], ...a[i]]); } for (let s = s0; s <= s1; s += 2.6) { const q = em(s), o = em(s, lado * (q.meia + 2.7)), y = altura(o.x, o.z), P = new T.Vector3(o.x, y, o.z); box(raiz, ivory, P.x, y + 0.66, P.z, 0.15, 1.42, 0.15).rotation.y = -q.rumo; if (ant) { const d = P.clone().sub(ant), l = d.length(); for (const h of [0.42, 0.82, 1.22]) { const t = box(raiz, ivory, (P.x + ant.x) / 2, (P.y + ant.y) / 2 + h, (P.z + ant.z) / 2, 0.065, 0.12, l + 0.02); t.rotation.set(-Math.asin(d.y / l) * -1, Math.atan2(d.x, d.z), 0, 'YXZ'); t.rotation.x = -Math.asin(d.y / l); } } ant = P; } }
  // fardos de feno do lado de fora das curvas
  const feno = [0xc9a04e, 0xb98d3f, 0xd6b063]; for (const [s, lado, n] of [[126, 1, 6], [160, 1, 5], [246, 1, 4], [330, 1, 6], [372, 1, 5], [414, -1, 5], [514, 1, 5], [584, -1, 4], [642, 1, 7]]) for (let i = 0; i < n; i++) { const q = em(s + i * 2.3), o = em(s + i * 2.3, lado * (q.meia + 1.5)), y = altura(o.x, o.z), a = -q.rumo + 0.12 * Math.sin(i * 7), alto = i % 3 === 1 ? 2 : 1; raiz.userData.fardos.push({ x: o.x, z: o.z, r: 0.62 }); for (let k = 0; k < alto; k++) { const g = group(raiz, o.x, y + 0.36 + k * 0.68, o.z, a + k * 0.2); box(g, feno[(i + k) % 3], 0, 0, 0, 1.05, 0.68, 1.85); for (const z of [-0.45, 0.45]) box(g, 0x7a5a24, 0, 0, z, 1.07, 0.70, 0.035); } }
  // setas de curva
  for (const [s, dir] of [[90, -1], [226, -1], [306, -1], [397, 1], [496, -1], [574, 1], [622, -1]]) { const q = em(s), o = em(s, -dir * (q.meia + 3.6)), y = altura(o.x, o.z), g = group(raiz, o.x, y, o.z, -q.rumo); for (const x of [-0.8, 0.8]) post(g, wood, x, 0.9, 0, 0.055, 1.8); box(g, 0x8a2418, 0, 1.5, 0.05, 2.2, 0.8, 0.07); for (const k of [-0.62, 0, 0.62]) for (const t of [-1, 1]) { const b = box(g, 0xf6ead0, k, 1.5 + t * 0.13, 0.095, 0.40, 0.10, 0.02); b.rotation.z = t * dir * -0.75; } }
}

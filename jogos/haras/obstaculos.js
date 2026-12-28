// O que se salta e o que se pega: troncos caídos, varas de salto, fardos e maçãs.
import * as T from 'three';
import { sorteio } from '../../nucleo/ruido.js';
import { altura } from './chao.js';
import { assar } from './sede.js';
import { em, VOLTA } from './trilha.js';
import { box, group, mesh, paint, post, timber, wood } from './maquete/oficina.js';

const LISTA = [[62, 'vara', 4.2], [212, 'tronco', 5.0], [292, 'tronco', 5.0], [434, 'vara', 4.6], [492, 'tronco', 5.0], [563, 'fardo', 4.4], [606, 'vara', 4.8]]; // metros da largada, tipo, meia largura
const MACAS = [[30, -3], [150, 2.4], [252, -2], [340, 2.2], [395, -2.2], [524, 1.8], [640, -2.6], [690, 2]];

export function criarObstaculos(fotos) {
  const raiz = new T.Group(), r = sorteio(12), casca = new T.MeshStandardMaterial({ map: fotos.casca, roughness: 0.95 }), feno = [0xc9a04e, 0xb98d3f, 0xd6b063], lista = [];
  for (const [s, tipo, meia] of LISTA) {
    const q = em(s), y = altura(q.x, q.z), g = group(raiz, q.x, y, q.z, -q.rumo), alto = { tronco: 0.52, vara: 0.80, fardo: 0.70 }[tipo], yl = (x) => { const o = em(s, x); return altura(o.x, o.z) - y; };
    if (tipo === 'tronco') { const L = meia * 2 + 0.6, geo = new T.CylinderGeometry(0.235, 0.30, L, 18, 14).rotateZ(Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 + 0.07 * Math.sin(x * 2.1 + p.getY(i) * 6) + 0.05 * Math.sin(x * 5.3); p.setXYZ(i, x, p.getY(i) * k + 0.24 + yl(x) + 0.05 * Math.sin(x * 0.8), p.getZ(i) * k + 0.12 * Math.sin(x * 0.7)); } const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1, uv.getY(i) * 5); geo.computeVertexNormals(); mesh(g, geo, casca); for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.8 + r(), b = mesh(g, new T.CylinderGeometry(0.035, 0.07, 0.5 + r() * 0.3, 8), casca, x, 0.30 + yl(x), -0.26 - r() * 0.1); b.rotation.set(-1.2 - r() * 0.5, 0, (r() - 0.5)); } }
    if (tipo === 'vara') { for (const l of [-1, 0, 1]) for (const t of [-1, 1]) { const x = l * (meia - 0.1); post(g, 0xcfc2a6, x, 0.62 + yl(x), t * 0.06, 0.055, 1.24); if (l) box(g, wood, x, 0.05 + yl(x), 0, 0.12, 0.10, 1.1); } for (let i = 0; i < 12; i++) { const L = (meia * 2 - 0.2) / 12, x = -meia + 0.1 + (i + 0.5) * L; for (const [h, c] of [[0.76, 0], [0.46, 1]]) { const o = mesh(g, new T.CylinderGeometry(0.052, 0.052, L, 12).rotateZ(Math.PI / 2), (i + c) % 2 ? 0xb8281c : 0xe6dcc6, x, h + yl(x), 0); o.receiveShadow = true; } } }
    if (tipo === 'fardo') for (let i = 0; i < 5; i++) { const x = -meia + 0.9 + i * (meia * 2 - 1.8) / 4, b = group(g, x, 0.34 + yl(x), (r() - 0.5) * 0.2, (r() - 0.5) * 0.10); box(b, feno[i % 3], 0, 0, 0, 1.72, 0.68, 0.95); for (const t of [-0.45, 0.45]) box(b, 0x7a5a24, t, 0, 0, 0.035, 0.70, 0.97); }
    lista.push({ s, d: 0, meia, alto, tipo, /** metros que faltam até ele, na volta atual */ falta: (v) => { let k = s - v; if (k < -VOLTA / 2) k += VOLTA; if (k > VOLTA / 2) k -= VOLTA; return k; } });
  }
  // maçãs em trios
  const pts = [[0, 0.95], [0.10, 0.90], [0.30, 1.0], [0.72, 0.86], [0.98, 0.42], [0.90, 0], [0.62, -0.50], [0.30, -0.80], [0.10, -0.76], [0, -0.70]].map(([x, y]) => new T.Vector2(x * 0.19, y * 0.18)), corpo = new T.LatheGeometry(new T.SplineCurve(pts).getPoints(26), 24), partes = new T.Group(); mesh(partes, corpo, paint(0xc01f16, { roughness: 0.28 })); mesh(partes, new T.CylinderGeometry(0.009, 0.013, 0.12, 8), timber, 0, 0.20, 0).rotation.z = 0.25; const f = mesh(partes, new T.SphereGeometry(0.07, 10, 6), 0x5f8a2a, 0.07, 0.235, 0); f.scale.set(1, 0.18, 0.5); f.rotation.z = 0.35;
  const modelo = assar(partes), macas = []; for (const [s, d] of MACAS) for (let i = 0; i < 3; i++) { const o = em(s + i * 3.2, d); macas.push({ s: s + i * 3.2, d, x: o.x, z: o.z, y: altura(o.x, o.z) + 1.35, pega: 0 }); }
  const ims = modelo.children.map((c) => { const im = new T.InstancedMesh(c.geometry, c.material, macas.length); im.frustumCulled = false; return im; }), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3(), v = new T.Vector3(), Y = new T.Vector3(0, 1, 0), g = new T.Group(); const fixo = assar(raiz); g.add(fixo, ...ims);
  return { grupo: g, lista, macas, atualizar(t, dt) { macas.forEach((m, i) => { if (m.pega > 0) m.pega = Math.max(0, m.pega - dt); const k = m.pega > 0 ? Math.max(0, 1 - m.pega * 1.2) * (m.pega < 0.8 ? 1 : 0) : 1; q.setFromAxisAngle(Y, t * 1.6 + i); M.compose(v.set(m.x, m.y + 0.08 * Math.sin(t * 2.4 + i), m.z), q, e.setScalar(k * 1.35 + 0.0001)); for (const im of ims) im.setMatrixAt(i, M); }); for (const im of ims) im.instanceMatrix.needsUpdate = true; } };
}

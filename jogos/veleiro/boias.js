// Portais da regata: pares de boias infláveis com flâmula. O próximo portal acende em laranja; os outros ficam claros.
import * as T from 'three';
import { juntar, pintar, cilindro, loft, secao } from '../../nucleo/geo.js';

export function criarBoias(rota, arco, env) {
  const grupo = new T.Group(), corpo = loft([[0, 0.55], [0.08, 0.80], [0.5, 0.92], [1.0, 0.80], [1.7, 0.52], [2.2, 0.26], [2.32, 0.06]].map(([y, r]) => secao(y, r, r, 0, 2, 26))).applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2)).translate(0, -0.45, 0), alca = cilindro(0.03, 0.03, 1.7, [0, 2.6, 0], undefined, 0xd8dadb, 8);
  const l = rota.map(([x, z], i) => {
    const a = rota[i - 1] || [x, z + 50], p = rota[i + 1] || [x, z - 50], d = Math.atan2(p[0] - a[0], -(p[1] - a[1])), ehArco = Math.hypot(x - arco.x, z - arco.z) < 1, larg = ehArco ? 9 : 11, ang = ehArco ? 0 : d; const m = new T.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.38, clearcoat: 0.5, envMap: env, envMapIntensity: 0.6 }), bd = new T.MeshStandardMaterial({ color: 0xff5a10, side: T.DoubleSide, roughness: 0.9 });
    const pares = [-1, 1].map((s) => { const g = new T.Group(), q = new T.Mesh(juntar([pintar(corpo.clone(), 0xffffff), alca]), m), f = new T.Mesh(new T.PlaneGeometry(0.95, 0.5, 6, 1).translate(0.48, 3.15, 0), bd); g.add(q, f); g.position.set(x + Math.cos(ang) * larg * s, 0, z + Math.sin(ang) * larg * s); grupo.add(g); return { g, f }; }); return { m, bd, pares, feito: false };
  });
  const laranja = new T.Color(0xff5510), claro = new T.Color(0xf4f1e6), verde = new T.Color(0x2fae6a);
  return { grupo, reiniciar() { l.forEach((o) => { o.feito = false; }); }, passar(i) { l[i].feito = true; },
    atualizar(t, mar, S) { l.forEach((o, i) => { const vis = S.regata && i < S.prox + 3 && (!o.feito || i === S.prox - 1); o.pares.forEach(({ g, f }, s) => { g.visible = vis; if (!vis) return; g.position.y = mar.nivel(g.position.x, g.position.z); g.rotation.set(Math.sin(t * 1.3 + i + s) * 0.07, 0, Math.cos(t * 1.1 + i * 2 + s) * 0.07); f.rotation.y = -0.4 + Math.sin(t * 3 + s) * 0.15; }); const c = o.feito ? verde : i === S.prox ? laranja : claro; o.m.color.copy(c); o.bd.color.copy(c); }); } };
}

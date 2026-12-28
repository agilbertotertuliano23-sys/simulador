// Ferramentas de geometria: juntar peças, superfícies por seções e pintura por vértice.
import * as T from 'three';

/** Une geometrias num só desenho. Todas ganham position, normal, uv e color. */
export function juntar(lista) {
  const gs = lista.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3).fill(1);
  let o = 0;
  for (const g of gs) {
    if (!g.attributes.normal) g.computeVertexNormals();
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
    if (g.attributes.color) C.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const r = new T.BufferGeometry();
  r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3));
  r.setAttribute('uv', new T.BufferAttribute(U, 2)); r.setAttribute('color', new T.BufferAttribute(C, 3));
  return r;
}

export function pintar(g, cor) {
  const c = new T.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  return g;
}

/** Posiciona uma geometria: mover(g, [x,y,z], [rx,ry,rz], escala). */
export function mover(g, pos = [0, 0, 0], rot = [0, 0, 0], esc = 1) {
  const e = Array.isArray(esc) ? esc : [esc, esc, esc];
  return g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...e)));
}

export const caixa = (l, a, p, pos, rot, cor = 0xffffff) => pintar(mover(new T.BoxGeometry(l, a, p), pos, rot), cor);
export const cilindro = (r0, r1, h, pos, rot, cor = 0xffffff, seg = 24, aberto = false) => pintar(mover(new T.CylinderGeometry(r0, r1, h, seg, 1, aberto), pos, rot), cor);

/** Superfície por seções: cada seção é uma lista de [x,y,z] com o mesmo número de pontos. */
export function loft(secoes, { fechado = true, tampas = true, cor } = {}) {
  const S = secoes.length, M = secoes[0].length, pos = [], uv = [], idx = [], W = fechado ? M + 1 : M;
  secoes.forEach((s, i) => { for (let j = 0; j < W; j++) { pos.push(...s[j % M]); uv.push(j / (W - 1), i / (S - 1)); } });
  for (let i = 0; i < S - 1; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  if (fechado) { // costura: a normal do início e do fim da volta precisa ser a mesma
    const n = g.attributes.normal;
    for (let i = 0; i < S; i++) { const a = i * W, b = a + W - 1, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  }
  const partes = [g];
  if (tampas && fechado) for (const [s, inv] of [[secoes[0], true], [secoes[S - 1], false]]) {
    const c = s.reduce((a, p) => [a[0] + p[0] / M, a[1] + p[1] / M, a[2] + p[2] / M], [0, 0, 0]), t = [];
    for (let j = 0; j < M; j++) { const a = s[j], b = s[(j + 1) % M]; t.push(...c, ...(inv ? a : b), ...(inv ? b : a)); }
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(t, 3)); h.computeVertexNormals(); partes.push(h);
  }
  const r = partes.length > 1 ? paraFora(juntar(partes)) : g;
  return cor === undefined ? r : pintar(r, cor);
}

/** Se o volume assinado sair negativo, a casca está do avesso: inverte triângulos e normais. */
function paraFora(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
  let v = 0;
  for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (v >= 0) return g;
  const troca = (a, k) => { for (let i = 0; i < a.length; i += k * 3) for (let j = 0; j < k; j++) { const t = a[i + k + j]; a[i + k + j] = a[i + 2 * k + j]; a[i + 2 * k + j] = t; } };
  troca(p, 3); troca(n, 3); troca(u, 2);
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}

/** Seção em superelipse no plano XY, na posição z. n = 2 é elipse; maior fica mais quadrada. */
export function secao(z, rx, ry, cy = 0, n = 2.2, pontos = 24, cx = 0) {
  return Array.from({ length: pontos }, (_, i) => {
    const a = i / pontos * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return [cx + rx * Math.sign(c) * Math.abs(c) ** (2 / n), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / n), z];
  });
}

/** Asa ou leme: perfis aerodinâmicos entre estações {x, z, corda, esp, y}. eixo 'x' = asa, 'y' = deriva. */
export function asa(estacoes, { eixo = 'x', cor, pontos = 18 } = {}) {
  const sec = estacoes.map(({ x, z, corda, esp, y = 0 }) => Array.from({ length: pontos }, (_, i) => {
    const a = i / pontos * Math.PI * 2, u = (1 - Math.cos(a)) / 2, t = 2.6 * esp * corda * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4) * Math.sign(Math.sin(a) || 1) * 2;
    return eixo === 'x' ? [x, y + t, z + u * corda] : [y + t, x, z + u * corda];
  }));
  return loft(sec, { cor });
}

// Arreio de vaquejada: manta, sela, barrigueira, estribos, laço, cabeçada e freio. Tudo assenta no corpo do cavalo
// por medição: raios de fora para dentro acham a pele e cada peça fica alguns milímetros acima dela.
// Medidas em metros, no corpo em repouso: focinho em +Z, dorso em +Y.
import * as T from 'three';
import { juntar, pintar, mover, cilindro } from '../../nucleo/geo.js';
import { textura } from '../../nucleo/tela2d.js';
import { limitar, suave } from '../../nucleo/util.js';

const { sin, cos, PI, exp, hypot, abs } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
export const EIXO = { x: -0.148, y: 1.22 }; // linha do meio do tronco (o modelo veio um pouco fora do centro)
const COURO = 0x34170a, COURO2 = 0x4c230f, ESCURO = 0x1c0d06, FERRO = 0x9a968c, SISAL = 0xb99762;

/** Primeira pele encontrada de o na direção d, só entre os triângulos dados. */
function raio(tri, o, d) {
  let melhor = Infinity; for (let i = 0; i < tri.length; i += 9) {
    const ax = tri[i], ay = tri[i + 1], az = tri[i + 2], e1x = tri[i + 3] - ax, e1y = tri[i + 4] - ay, e1z = tri[i + 5] - az, e2x = tri[i + 6] - ax, e2y = tri[i + 7] - ay, e2z = tri[i + 8] - az, px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (abs(det) < 1e-9) continue; const q = 1 / det, tx = o.x - ax, ty = o.y - ay, tz = o.z - az, u = (tx * px + ty * py + tz * pz) * q; if (u < 0 || u > 1) continue; const rx = ty * e1z - tz * e1y, ry = tz * e1x - tx * e1z, rz = tx * e1y - ty * e1x, v = (d.x * rx + d.y * ry + d.z * rz) * q; if (v < 0 || u + v > 1) continue; const t = (e2x * rx + e2y * ry + e2z * rz) * q; if (t > 0 && t < melhor) melhor = t; }
  return melhor;
}
/** Superfície por função f(u, v) -> Vector3, com cor por vértice. */
function pano(nu, nv, f, cor, uvs = null) {
  const p = [], c = [], u = [], q = [], k = new T.Color(cor), s = new T.Color(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = f(i / nu, j / nv); p.push(a.x, a.y, a.z); s.copy(k).multiplyScalar(a.luz ?? 1); c.push(s.r, s.g, s.b); u.push(...(uvs ? uvs(i / nu, j / nv) : [i / nu, j / nv])); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; q.push(a, d, b, b, d, d + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(q); g.computeVertexNormals(); return g;
}
/** Correia chata ao longo de pontos, com a face virada para as normais dadas. */
function correia(pts, nor, larg, esp, cor, fechada = false) {
  const n = pts.length, s = []; for (let i = 0; i < n; i++) { const a = pts[fechada ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[fechada ? (i + 1) % n : Math.min(n - 1, i + 1)], t = b.clone().sub(a).normalize(), l = t.clone().cross(nor[i]).normalize().multiplyScalar(larg / 2), h = l.clone().cross(t).normalize().multiplyScalar(esp / 2); s.push([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => pts[i].clone().addScaledVector(l, x).addScaledVector(h, y))); }
  const p = [], m = fechada ? n : n - 1; for (let i = 0; i < m; i++) { const a = s[i], b = s[(i + 1) % n]; for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; for (const v of [a[k], b[k], a[q], a[q], b[k], b[q]]) p.push(v.x, v.y, v.z); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return pintar(g, cor);
}
const tubo = (pts, r, cor, seg = 8, fechada = false) => pintar(new T.TubeGeometry(new T.CatmullRomCurve3(pts, fechada), pts.length * 3, r, seg, fechada), cor);

/** pele: Float32Array de triângulos do cavalo em repouso (metros). Devolve as geometrias, prontas para repetir em todos os cavalos. */
export function criarArreio(pele) {
  const parte = (f) => { const o = []; for (let i = 0; i < pele.length; i += 9) if (f(pele[i], pele[i + 1], pele[i + 2])) for (let k = 0; k < 9; k++) o.push(pele[i + k]); return new Float32Array(o); };
  // ---- corpo: raio da pele por fatia (z) e ângulo (0 = topo do dorso, positivo para +X)
  const tronco = parte((x, y, z) => z > -0.75 && z < 0.62 && y > 0.8 && y < 1.75), Z0 = -0.62, DZ = 0.04, NZ = 28, NA = 72, R = new Float32Array(NZ * NA), o = V(), d = V();
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { const a = j / NA * 2 * PI; d.set(-sin(a), -cos(a), 0); o.set(EIXO.x + sin(a) * 0.9, EIXO.y + cos(a) * 0.9, Z0 + i * DZ); const t = raio(tronco, o, d); R[i * NA + j] = t < 0.9 ? 0.9 - t : 0.33; }
  for (let v = 0; v < 2; v++) { const q = R.slice(); for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { let s = 0, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const k = limitar(i + y, 0, NZ - 1) * NA + (j + x + NA) % NA, p = x || y ? 0.6 : 1; s += q[k] * p; w += p; } R[i * NA + j] = s / w; } }
  const rai = (z, a) => { const y = limitar((z - Z0) / DZ, 0, NZ - 1.001), x = ((a / (2 * PI)) % 1 + 1) % 1 * NA, i = Math.floor(y), j = Math.floor(x), u = x - j, v = y - i, g = (m, n) => R[(i + m) * NA + (j + n) % NA]; return (g(0, 0) * (1 - u) + g(0, 1) * u) * (1 - v) + (g(1, 0) * (1 - u) + g(1, 1) * u) * v; };
  const em = (z, a, alto) => { const r = rai(z, a) + alto; return V(EIXO.x + sin(a) * r, EIXO.y + cos(a) * r, z); };
  const canto = (u, v, r = 5) => (abs(u * 2 - 1) ** r + abs(v * 2 - 1) ** r) ** (1 / r); // retângulo de cantos redondos

  const manta = pano(40, 26, (u, v) => { const k = canto(u, v), q = k > 1 ? 1 / k : 1, x = (u * 2 - 1) * q, y = (v * 2 - 1) * q; return em(-0.045 + y * 0.385, x * 1.20, 0.024 - 0.012 * suave(0.94, 1, k)); }, 0xffffff, (u, v) => [u, v]);
  const saia = pano(40, 22, (u, v) => { const k = canto(u, v, 4), q = k > 1 ? 1 / k : 1, x = (u * 2 - 1) * q, y = (v * 2 - 1) * q, b = suave(0.86, 1, k), p = em(-0.07 + y * (0.36 - 0.05 * abs(x)), x * 0.96, 0.036 - 0.012 * b); p.luz = 0.95 - 0.35 * suave(0.90, 0.95, k) * (1 - suave(0.95, 0.985, k)); return p; }, COURO);
  // assento: cepilho na frente, patilha atrás, cava no meio
  const assento = (z, a) => 0.034 + 0.125 * exp(-(((z - 0.225) / 0.045) ** 2)) * exp(-((a / 0.34) ** 2)) + 0.105 * exp(-(((z + 0.285) / 0.050) ** 2)) * exp(-((a / 0.52) ** 4)) + 0.014 * exp(-((a / 0.5) ** 2));
  const sela = pano(36, 40, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, z = -0.035 + y * 0.335, bo = Math.max(suave(0.88, 1, abs(x)), suave(0.93, 1, abs(y))), a = x * (0.80 - 0.10 * abs(y)), p = em(z, a, 0.026 + assento(z, a) * (1 - bo)); p.luz = 1.05 - 0.45 * suave(0.70, 0.95, abs(x)) - 0.25 * exp(-(((z + 0.03) / 0.16) ** 2)) * exp(-((a / 0.4) ** 2)); return p; }, COURO2);
  const topo = em(0.235, 0, 0.165), pito = [cilindro(0.020, 0.026, 0.085, [topo.x, topo.y + 0.03, topo.z + 0.012], [0.25, 0, 0], ESCURO, 14), mover(pintar(new T.SphereGeometry(0.040, 18, 10), COURO2), [topo.x, topo.y + 0.075, topo.z + 0.024], [0.25, 0, 0], [1, 0.42, 1])];
  const roda = (z, de, ate, larg, alto, cor, n = 34) => { const p = [], m = []; for (let i = 0; i <= n; i++) { const a = de + (ate - de) * i / n; p.push(em(z, a, alto)); m.push(V(sin(a), cos(a), 0)); } return correia(p, m, larg, 0.007, cor); };
  const cintas = [roda(0.17, 0.95, 2 * PI - 0.95, 0.085, 0.014, SISAL), roda(0.17, 0.95, 1.5, 0.045, 0.022, ESCURO, 8), roda(0.17, -0.95, -1.5, 0.045, 0.022, ESCURO, 8), roda(-0.30, 0.95, 2 * PI - 0.95, 0.045, 0.012, ESCURO)];
  const estribos = [], PE = []; for (const l of [-1, 1]) {
    const aba = pano(10, 16, (u, v) => { const x = u * 2 - 1, larg = 0.095 + 0.035 * sin(v * PI), a = 0.62 + v * 0.86, p = em(0.06 + x * larg - v * 0.02, l * a, 0.052 - 0.010 * suave(0.8, 1, abs(x))); p.luz = 0.95 - 0.3 * suave(0.78, 0.92, abs(x)); return p; }, COURO); if (l < 0) { const ix = aba.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } aba.computeVertexNormals(); } estribos.push(aba);
    const a = em(0.05, l * 1.40, 0.056), b = V(EIXO.x + l * 0.405, 1.035, 0.13), lat = V(l, 0, 0); estribos.push(correia([a, a.clone().lerp(b, 0.5).add(V(l * 0.012, 0, 0)), b], [lat, lat, lat], 0.045, 0.012, ESCURO));
    const c = V(b.x, 0.950, b.z), arco = []; for (let i = 0; i <= 14; i++) { const t = PI * i / 14; arco.push(V(c.x + l * 0.0, c.y + sin(t) * 0.085, c.z).add(V(cos(t) * 0.066, 0, 0))); } estribos.push(tubo(arco, 0.0085, FERRO), pintar(mover(new T.BoxGeometry(0.142, 0.014, 0.062), [c.x, c.y - 0.003, c.z]), FERRO)); PE.push(V(c.x, c.y + 0.006, c.z)); }
  const laco = [], lc = em(0.215, -0.72, 0.075); for (let i = 0; i < 5; i++) { const pts = []; for (let k = 0; k < 20; k++) { const t = k / 20 * 2 * PI, r = 0.150 + 0.010 * sin(i * 2.1) + 0.006 * sin(t * 3 + i); pts.push(V(lc.x - 0.035 - 0.030 * cos(t) + i * 0.011 - 0.02, lc.y - 0.10 + cos(t) * r * 1.12, lc.z + sin(t) * r)); } laco.push(tubo(pts, 0.0075, SISAL, 6, true)); }
  const couro = juntar([saia, sela, ...pito, ...cintas, ...estribos, ...laco]);

  // ---- cabeça: eixo da nuca ao focinho
  const crista = parte((x, y, z) => z > 0.80 && y > 1.5), nuca = V(-0.035, 2.15, 0.965), foc = V(0.150, 1.70, 1.115), ax = foc.clone().sub(nuca).normalize(), lado = V(0.86, 0, -0.5).addScaledVector(ax, -V(0.86, 0, -0.5).dot(ax)).normalize(), testa = lado.clone().cross(ax).normalize(), comp = foc.distanceTo(nuca);
  if (testa.z < 0) testa.negate(); const pc = (t) => nuca.clone().addScaledVector(ax, t * comp);
  const anel = (t, incl, alto, n = 40, de = 0, ate = 2 * PI) => { const c = pc(t), f = testa.clone().addScaledVector(ax, incl).normalize(), r = [], pts = [], nn = []; for (let i = 0; i < n; i++) { const a = de + (ate - de) * i / (ate - de > 6.2 ? n : n - 1), dir = f.clone().multiplyScalar(cos(a)).addScaledVector(lado, sin(a)); o.copy(c).addScaledVector(dir, 0.30); d.copy(dir).negate(); const h = raio(crista, o, d); r.push(h < 0.3 ? 0.30 - h : 0.10); nn.push(dir); } for (let v = 0; v < 3; v++) { const q = r.slice(); for (let i = 1; i < n - 1; i++) r[i] = (q[i - 1] + q[i] * 2 + q[i + 1]) / 4; } for (let i = 0; i < n; i++) pts.push(c.clone().addScaledVector(nn[i], r[i] + alto)); return [pts, nn]; };
  const lateral = (s, t, f, alto) => { const c = pc(t).addScaledVector(testa, f), dir = lado.clone().multiplyScalar(s); o.copy(c).addScaledVector(dir, 0.35); d.copy(dir).negate(); const h = raio(crista, o, d); return c.addScaledVector(dir, (h < 0.35 ? 0.35 - h : 0.08) + alto); };
  const rosto = [], ARGOLA = []; { const [p, n] = anel(0.66, -0.12, 0.006); rosto.push(correia(p, n, 0.026, 0.006, COURO, true)); const [q, m] = anel(0.20, -0.32, 0.008, 22, -1.35, 1.35); rosto.push(correia(q, m, 0.024, 0.006, COURO)); }
  for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 9; i++) { const t = 0.86 - i / 9 * 0.86; p.push(lateral(s, t, -0.045 - 0.055 * (i / 9) ** 1.4 + 0.02 * (1 - i / 9), 0.007)); } for (let v = 0; v < 2; v++) for (let i = 1; i < 9; i++) p[i].lerp(p[i - 1].clone().add(p[i + 1]).multiplyScalar(0.5), 0.5); p.push(pc(-0.10).addScaledVector(lado, s * 0.055).addScaledVector(testa, -0.075)); rosto.push(correia(p, p.map(() => lado.clone().multiplyScalar(s)), 0.022, 0.006, COURO)); const b = p[0]; ARGOLA.push(b.clone().addScaledVector(lado, s * 0.008)); const g = new T.TorusGeometry(0.030, 0.0048, 8, 22); g.lookAt(lado); rosto.push(pintar(mover(g, b.toArray()), FERRO)); }
  { const a = pc(-0.10).addScaledVector(testa, -0.075), arco = [-1, -0.5, 0, 0.5, 1].map((k) => a.clone().addScaledVector(lado, k * 0.055).addScaledVector(ax, -0.050 * (1 - k * k))); rosto.push(correia(arco, arco.map(() => ax.clone().negate()), 0.022, 0.006, COURO)); }
  return { couro, manta, rosto: juntar(rosto), PE, ARGOLA, topo: (z) => em(z, 0, 0).y, em };
}

export function materiaisArreio(env) {
  const listra = textura(256, 512, (x, w, h) => { x.fillStyle = '#8d1f1c'; x.fillRect(0, 0, w, h); const F = [[0.04, 0.05, '#e9d9b4'], [0.12, 0.02, '#1d2a3c'], [0.17, 0.07, '#d9a441'], [0.27, 0.02, '#e9d9b4'], [0.71, 0.02, '#e9d9b4'], [0.76, 0.07, '#d9a441'], [0.86, 0.02, '#1d2a3c'], [0.91, 0.05, '#e9d9b4']]; for (const [p, l, c] of F) { x.fillStyle = c; x.fillRect(0, p * h, w, l * h); } x.fillStyle = '#e9d9b4'; for (let i = 0; i < 8; i++) { x.save(); x.translate((i + 0.5) * w / 8, h * 0.5); x.rotate(PI / 4); x.fillRect(-9, -9, 18, 18); x.restore(); } for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(0,0,0,${0.10 + 0.08 * ((y / 3) % 2)})`; x.fillRect(0, y, w, 1); } });
  return { couro: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0, side: T.DoubleSide, envMap: env, envMapIntensity: 0.5 }), manta: new T.MeshStandardMaterial({ map: listra, roughness: 0.95, side: T.DoubleSide }) };
}

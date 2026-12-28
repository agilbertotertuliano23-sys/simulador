// Mão direita enluvada com ossos, mais antebraço, pulseiras e contas. A esquerda é a mesma, espelhada no jogo.
// Repouso: punho na origem, dedos para -Z, palma para -Y, polegar para -X. Em metros.
import '../../ambiente-node.mjs';
const B = await import('./pecas.mjs'), { une, tira, capsula, caixaR, elipsoide } = await import('../../../nucleo/esculpir.js'), { fbm, ruido } = await import('../../../nucleo/ruido.js'), T = await import('three');
const { mat, mover, bloco, torno, tubo, soldar, malhar, assar, gravar, alinhar } = B, CX = 0.112, OX = [CX, 0, 0];
const dedo = (o, giro, l, r, cai = 0.10) => { const J = [o]; let a = cai; for (const c of l) { const p = J[J.length - 1]; J.push([p[0] + Math.sin(giro) * Math.cos(a) * c, p[1] - Math.sin(a) * c, p[2] - Math.cos(giro) * Math.cos(a) * c]); a += 0.05; } return { J, r }; };
export const DEDOS = {
  polegar: { J: [[-0.020, -0.009, -0.020], [-0.0475, -0.0175, -0.0560], [-0.0655, -0.0215, -0.0865], [-0.0775, -0.0235, -0.1120]], r: [0.0170, 0.0132, 0.0118, 0.0088] },
  indicador: dedo([-0.0245, 0.0030, -0.0880], -0.10, [0.0440, 0.0265, 0.0205], [0.0112, 0.0101, 0.0092, 0.0078]), medio: dedo([-0.0030, 0.0050, -0.0920], 0, [0.0490, 0.0305, 0.0215], [0.0114, 0.0104, 0.0094, 0.0080]),
  anelar: dedo([0.0170, 0.0032, -0.0865], 0.09, [0.0450, 0.0285, 0.0215], [0.0109, 0.0099, 0.0090, 0.0077]), minimo: dedo([0.0340, -0.0010, -0.0760], 0.20, [0.0355, 0.0215, 0.0190], [0.0098, 0.0089, 0.0081, 0.0070]) };
const D = Object.values(DEDOS);
function campo(X, y, z) {
  const x = X - CX; let d = capsula(x, y * 1.28, z, [0, 0, 0.040], [0, 0, -0.004], 0.0262, 0.0265) / 1.12;
  for (const [i, f] of D.entries()) if (i) d = une(d, capsula(x, y, z, [f.J[0][0] * 0.62, -0.001, -0.012], [f.J[0][0], f.J[0][1] - 0.0015, f.J[0][2] + 0.004], 0.0168, 0.0140 - (i === 4 ? 0.0014 : 0)), 0.011);
  d = une(d, capsula(x, y, z, [-0.012, -0.009, -0.012], [-0.0350, -0.0155, -0.0440], 0.0168, 0.0162), 0.014); d = une(d, capsula(x, y, z, [0.0200, -0.0085, -0.010], [0.0290, -0.0075, -0.0560], 0.0155, 0.0125), 0.012);
  d = tira(d, elipsoide(x - 0.002, y + 0.0270, z + 0.052, 0.0190, 0.0110, 0.0270), 0.010);
  for (const [i, f] of D.entries()) { let e = 1; for (let k = 0; k < 3; k++) e = une(e, capsula(x, y, z, f.J[k], f.J[k + 1], f.r[k], f.r[k + 1]), 0.0035);
    for (let k = 1; k < 3; k++) e = une(e, elipsoide(x - f.J[k][0], y - f.J[k][1] - f.r[k] * 0.30, z - f.J[k][2], f.r[k] * 0.98, f.r[k] * 0.86, f.r[k] * 1.05), 0.004); // nós dos dedos
    if (i) { const [a, b] = [f.J[0], f.J[1]], m = [a[0] * 0.45 + b[0] * 0.55, a[1] * 0.45 + b[1] * 0.55 + f.r[0] * 0.80, a[2] * 0.45 + b[2] * 0.55]; e = une(e, elipsoide(x - m[0], y - m[1], z - m[2], f.r[0] * 0.72, 0.0034, 0.0125), 0.0024); }
    d = une(d, e, i ? 0.0055 : 0.010); }
  for (const [i, f] of D.entries()) if (i) d = une(d, elipsoide(x - f.J[0][0], y - f.J[0][1] - 0.0085, z - f.J[0][2] - 0.001, 0.0098, 0.0068, 0.0115), 0.0055); // nós da mão
  d = une(d, caixaR(x - 0.003, y - 0.0150, z + 0.046, 0.0235, 0.0030, 0.0195, 0.0028), 0.0040); // placa do dorso
  // costuras e dobras fundas
  d += 0.0007 * Math.max(0, 1 - Math.abs(y + 0.0035 + 0.10 * (z + 0.05) * (Math.abs(x) < 0.05 ? 0 : 0)) / 0.0011) * (z < -0.10 ? 1 : 0.5); d += 0.0004 * ruido(x * 210, y * 260, z * 190) * Math.max(0, -Math.sign(y)) + 0.0005 * Math.max(0, ruido(x * 90, y * 60, z * 330)) * (z > -0.02 ? 1 : 0.25);
  return d;
}
const bruto = malhar(campo, { min: [0, -0.052, -0.200], max: [0.185, 0.034, 0.034], cel: 0.00165 });
{ const I = bruto.index.array, p = bruto.attributes.position, f = []; for (let i = 0; i < I.length; i += 3) if (p.getX(I[i]) > 0.01) f.push(I[i], I[i + 1], I[i + 2]); bruto.setIndex(f); } bruto.translate(-CX, 0, 0);
const mao = soldar([mat(bruto, ['#ffffff', 0.7, 0])]);
// ossos: 0 antebraço, 1 mão, depois três por dedo na ordem de DEDOS
const n = mao.P.length / 3, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), S = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
for (let i = 0; i < n; i++) {
  const p = [mao.P[i * 3], mao.P[i * 3 + 1], mao.P[i * 3 + 2]]; let melhor = 1e9, q = null;
  D.forEach((f, k) => { let ac = 0; for (let s = 0; s < 3; s++) { const a = f.J[s], b = f.J[s + 1], v = b.map((c, e) => c - a[e]), L = Math.hypot(...v), t = ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / (L * L), c = s === 0 ? Math.min(1, t) : s === 2 ? Math.max(0, t) : Math.min(1, Math.max(0, t)), cc = Math.min(1, Math.max(0, t)), d = Math.hypot(...a.map((o, e) => p[e] - o - v[e] * cc)) - (f.r[s] + (f.r[s + 1] - f.r[s]) * cc); if (d < melhor) { melhor = d; q = { k, s: ac + c * L, L: f.J.slice(1).map((o, e) => Math.hypot(...o.map((u, w) => u - f.J[e][w]))) }; } ac += L; } });
  const w = new Map(), soma = (b, v) => { if (v > 0.004) w.set(b, (w.get(b) || 0) + v); }; const ante = S(-0.012, 0.020, p[2]); let ded = q.k === 0 ? S(-0.004, 0.030, q.s) * S(0.012, 0.004, melhor) : S(-0.009, 0.010, q.s) * S(0.010, 0.003, melhor); if (p[2] > -0.018 && q.k) ded = 0;
  const l1 = q.L[0], l2 = l1 + q.L[1], b2 = S(-0.0075, 0.0075, q.s - l1), b3 = S(-0.0065, 0.0065, q.s - l2), o = 2 + q.k * 3; soma(0, ante); const r = 1 - ante; soma(1, r * (1 - ded)); soma(o, r * ded * (1 - b2)); soma(o + 1, r * ded * b2 * (1 - b3)); soma(o + 2, r * ded * b2 * b3);
  const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, b) => a + b[1], 0); let resto = 255; l.forEach(([b, v], e) => { const u = e === l.length - 1 ? resto : Math.min(resto, Math.round(v / t * 255)); si[i * 4 + e] = b; sw[i * 4 + e] = u; resto -= u; });
} mao.extra = { skinIndex: si, skinWeight: sw };

// antebraço: manga com dobras, forro escuro, painel claro com friso aceso
const PRE = ['#4b4a50', 0.24, 1], BOR = ['#17161a', 0.62, 0], ACO = ['#b9bbc0', 0.16, 1], MEN = ['#7dff9a', 0.4, 0, 0.55], ESC = ['#241f1d', 0.68, 0], CLA = ['#a9a29b', 0.56, 0], CIN = ['#6f6a68', 0.6, 0];
const manga = (() => { const P = [], I = [], nz = 150, na = 84, Z = (i) => 0.012 + 0.36 * i / nz; for (let i = 0; i <= nz; i++) for (let j = 0; j < na; j++) { const z = Z(i), a = j / na * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = (z - 0.012) / 0.36; let r = 0.0315 + 0.024 * S(0, 0.75, t) + 0.004 * Math.exp(-(((z - 0.022) / 0.012) ** 2)); r += 0.0030 * ruido(c * 1.4 + 3, s * 1.4, z * 42 + 1.3 * Math.sin(a * 2)) * S(0.0, 0.12, t) + 0.0011 * fbm(c * 5, s * 5, z * 70, 3); const painel = S(0.35, 0.55, c) * S(0.10, 0.16, t); r += painel * 0.0032; P.push(c * r * 1.05, s * r * 0.94, z); } for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na; I.push(a, b, a + na, b, b + na, a + na); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return alinhar(g); })();
const braco = [mat(manga, ['#ffffff', 0.62, 0])]; // a pintura da manga é feita no jogo
const oval = (r, z, esp, alt, op) => { const g = torno([[z - alt / 2, r - esp / 2], [z - alt / 2, r + esp / 2], [z + alt / 2, r + esp / 2], [z + alt / 2, r - esp / 2]], { fechado: true, seg: 72, b: 0.0012, ...op }); return g.scale(1.04, 0.92, 1); };
braco.push(mat(oval(0.0345, 0.014, 0.0060, 0.0130), BOR), mat(oval(0.0352, 0.0265, 0.0034, 0.0060), ['#2d3a2d', 0.6, 0]), mat(mover(bloco(0.0190, 0.0050, 0.0150, 0.0016), [0.006, 0.0345, 0.014]), PRE), mat(mover(bloco(0.0120, 0.0040, 0.0090, 0.0012), [0.006, 0.0368, 0.014]), ACO));
const metal = []; for (const [z, r] of [[0.030, 0.0475], [0.058, 0.0500]]) metal.push(mat(mover(oval(r, 0, 0.0052, 0.0072), [0, 0, z], [0.07, 0.05, 0]), PRE)); for (const a of [0.55, 1.35, 2.6, 3.5, 4.5, 5.6]) { const c = Math.cos(a) * 1.04, s = Math.sin(a) * 0.92; metal.push(mat(tubo([[c * 0.0478, s * 0.0478, 0.029], [c * 0.0520, s * 0.0520, 0.044], [c * 0.0502, s * 0.0502, 0.059]], 0.0026, { seg: 12 }), PRE), mat(mover(new T.SphereGeometry(0.0040, 16, 12), [c * 0.0502, s * 0.0502, 0.059]), ACO)); }
const contas = []; for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(1, 40, 30), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(y, x), v = Math.sin(a * 1 + z * 2.3 + i * 1.1), r = 1 - 0.20 * Math.max(0, 1 - Math.abs(v) / 0.30) ** 1.5 * Math.sqrt(1 - z * z * 0.8); p.setXYZ(k, x * r, y * r, z * r); } g.computeVertexNormals(); const z = 0.094 + i * 0.0265, t = (z - 0.012) / 0.36, R = 0.0315 + 0.024 * S(0, 0.75, t); contas.push(mat(mover(g, [R * 1.05 + 0.0110, 0.004 + Math.sin(i * 2.1) * 0.003, z], [0.3, 0.55 * (i % 2 ? 1 : -1), i * 0.7], [0.0135, 0.0150, 0.0165]), ACO)); }
const Pc = { mao, braco: soldar(braco), metal: soldar(metal), contas: soldar(contas) }; await assar(Pc, { alcance: 0.03, raios: Number(process.env.RAIOS || 24) });
gravar(new URL('../../../jogos/enxerto/modelos/maos.bin', import.meta.url), Pc, { dedos: D.map((f) => f.J) });

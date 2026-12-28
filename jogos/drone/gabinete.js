// Gabinete por dentro: estrutura, placa de vídeo, fonte, ventoinhas, tubulação, reservatório e a porta de vidro.
import * as T from 'three';
import { juntar, caixa, cilindro, mover } from '../../nucleo/geo.js';
import { placa, luzCor, parafusos, fabricaVentoinhas, dobra, materiaisTubo } from './pecas.js';
import { criarPlaca } from './placa.js';
import { Fluido } from './fluido.js';

export const INICIO = [-15, 1.9, 8.2];
export function criarGabinete(app, env, uT) {
  const g = new T.Group(), sol = { caixas: [], capsulas: [], ventos: [] }, std = (o) => new T.MeshStandardMaterial({ envMap: env, vertexColors: true, ...o });
  const S = (cx, cy, cz, hx, hy, hz) => sol.caixas.push([cx, cy, cz, hx, hy, hz]);
  const escuro = [], claro = [], fosco = [], led = [], ledC = [], ESC = 0x17141d, MET = 0x3a3446;
  const malha = (l, m, sombra = true) => { const o = new T.Mesh(juntar(l), m); o.receiveShadow = sombra; o.castShadow = sombra; g.add(o); return o; };
  g.add(criarPlaca(uT, env, sol));

  // estrutura: fundo, piso, teto, lateral ripada com fios de luz e perfis de alumínio
  fosco.push(caixa(49, 49, 0.5, [0, 24.25, -10.75], [0, 0, 0], 0x0f0d14), caixa(49, 0.6, 22, [0, -0.3, 0.4], [0, 0, 0], 0x14111a), caixa(49, 0.5, 22, [0, 49.2, 0.4], [0, 0, 0], 0x100e15));
  for (let i = 0; i < 62; i++) escuro.push(caixa(0.7, 0.30, 20.4, [24.45, 1.2 + i * 0.77, 0.4], [0, 0, 0.35], 0x201c29), caixa(0.7, 0.30, 20.4, [-24.45, 1.2 + i * 0.77, 0.4], [0, 0, -0.35], 0x201c29));
  for (const l of [-1, 1]) for (const z of [-7.2, 1.2, 8.6]) led.push(caixa(0.12, 46, 0.12, [l * 24.02, 24, z]));
  for (const x of [-24.6, 24.6]) for (const z of [-10.4, 11.1]) claro.push(caixa(0.9, 49.8, 0.9, [x, 24.4, z], [0, 0, 0], MET)); for (const y of [-0.2, 49.2]) for (const z of [-10.4, 11.1]) claro.push(caixa(49.6, 0.9, 0.9, [0, y, z], [0, 0, 0], MET)); for (const x of [-24.6, 24.6]) for (const y of [-0.2, 49.2]) claro.push(caixa(0.9, 0.9, 22, [x, y, 0.4], [0, 0, 0], MET));
  for (let i = 0; i < 40; i++) { const x = -23 + i * 1.18; fosco.push(caixa(0.62, 0.12, 4.4, [x, 0.06, 8.6], [0, 0, 0], 0x1d1926)); if (i % 4 === 2) led.push(caixa(0.10, 0.10, 3.6, [x + 0.6, 0.08, 8.6])); } led.push(caixa(46, 0.09, 0.09, [0, 0.09, 6.1]), caixa(46, 0.09, 0.09, [0, 0.09, 11]));

  // placa de vídeo com três ventoinhas voltadas para o vidro
  const vent = fabricaVentoinhas(env), novaV = (raio, p, rot, forca, vel, n) => { const v = vent(raio); v.obj.position.set(...p); v.obj.rotation.set(...rot); g.add(v.obj); sol.ventos.push({ p: new T.Vector3(...p), n: new T.Vector3(...n), r: raio, forca, vel, pas: v.pas }); return v; };
  const gx0 = -19.4, gx1 = 9.2, gy = 15.4, gz = -3.4; S((gx0 + gx1) / 2, gy, gz, (gx1 - gx0) / 2, 6.1, 4.0);
  escuro.push(caixa(gx1 - gx0, 0.5, 8, [(gx0 + gx1) / 2, 21.2, gz], [0, 0, 0], 0x231d2e), caixa(gx1 - gx0, 0.5, 8, [(gx0 + gx1) / 2, 9.6, gz], [0, 0, 0], 0x231d2e), caixa(0.5, 12, 8, [gx0, gy, gz], [0, 0, 0], 0x231d2e), caixa(0.5, 12, 8, [gx1, gy, gz], [0, 0, 0], 0x231d2e), caixa(gx1 - gx0, 11.4, 0.4, [(gx0 + gx1) / 2, gy, -7], [0, 0, 0], 0x0d0b11));
  const aletas = new T.InstancedMesh(new T.BoxGeometry(0.07, 11, 5.4), new T.MeshStandardMaterial({ color: 0x8c7da6, metalness: 0.9, roughness: 0.38, envMap: env, envMapIntensity: 0.7 }), 120), M = new T.Matrix4(); for (let i = 0; i < 120; i++) aletas.setMatrixAt(i, M.makeTranslation(gx0 + 0.5 + i * 0.236, gy, gz - 0.4)); aletas.receiveShadow = true; g.add(aletas);
  [-14.4, -5.1, 4.2].forEach((x, i) => novaV(4.42, [x, gy, gz + 3.55], [0, 0, i], -9, i === 1 ? -1.5 : 1.5, [0, 0, 1])); for (const x of [-9.75, -0.45]) for (const l of [-1, 1]) for (const k of [-1, 1]) claro.push(caixa(0.5, 2.3, 0.5, [x + k * 0.72, gy + l * 4.55, gz + 3.8], [0, 0, k * l * -0.62], 0x5a5070));
  for (const y of [9.75, 21.05]) { claro.push(caixa(gx1 - gx0 + 0.4, 0.75, 0.7, [(gx0 + gx1) / 2, y, gz + 3.95], [0, 0, 0], 0x4a4160)); claro.push(...parafusos([-18.4, -9.75, -0.45, 8.2].map((x) => [x, y, gz + 4.3, 0.24]))); } led.push(caixa(gx1 - gx0 - 1, 0.10, 0.10, [(gx0 + gx1) / 2, 21.0, gz + 4.33]), caixa(gx1 - gx0 - 1, 0.10, 0.10, [(gx0 + gx1) / 2, 9.8, gz + 4.33]));
  for (const [x0, w] of [[-19, 8.6], [-9.9, 9.4], [0.1, 8.8]]) { fosco.push(caixa(w, 0.14, 7.0, [x0 + w / 2, 21.5, gz - 0.2], [0, 0, 0], 0x1b1624)); for (let i = 0; i < 17; i++) claro.push(caixa(0.16, 0.12, 3.6, [x0 + 1.5 + i * 0.32, 21.6, gz - 0.7], [0, 0.5, 0], 0x57496d)); led.push(caixa(0.10, 0.10, 5.2, [x0 + w - 1.4, 21.6, gz - 0.2], [0, 0.5, 0])); claro.push(...[[x0 + 0.5, gz + 2.7], [x0 + w - 0.5, gz + 2.7], [x0 + 0.5, gz - 3.1], [x0 + w - 0.5, gz - 3.1]].map(([x, z]) => cilindro(0.22, 0.22, 0.14, [x, 21.6, z], [0, 0, 0], 0x9a90ad, 14))); }
  const letra = (txt, l, a, p, rot = [0, 0, 0], cor = '#f4efff', fundo = '#4a4160', k = 1) => { const m = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ map: placa(l, a, [[txt, a * 0.74, l / 2, a * 0.53, cor, '700']], { px: 90, fundo, alinhar: 'center' }) })); m.material.color.setScalar(k); m.position.set(...p); m.rotation.set(...rot); g.add(m); };
  letra('V É R T I C E', 6.4, 0.7, [-5.1, 21.05, gz + 4.32], [0, 0, 0], '#ffffff', '#4a4160', 0.9);

  // fonte com ventoinha gradeada e painel
  S(-14, 3.3, -1.2, 9.3, 3.35, 6.2); escuro.push(caixa(18.6, 6.7, 12, [-14, 3.35, -1.2], [0, 0, 0], ESC), caixa(8.6, 6.3, 0.3, [-9.3, 3.35, 4.9], [0, 0, 0], 0x221c2d), ...parafusos([[-13.2, 6.1, 5.1, 0.22], [-5.4, 6.1, 5.1, 0.22], [-13.2, 0.6, 5.1, 0.22], [-5.4, 0.6, 5.1, 0.22]]));
  const pf = new T.Mesh(new T.PlaneGeometry(7.2, 5.2), new T.MeshBasicMaterial({ map: placa(7.2, 5.2, [['V É R T I C E', 0.62, 3.6, 0.85, '#f0ecfa'], ['1200 W', 1.5, 3.6, 2.4, '#ffffff', '700'], ['PLATINUM', 0.5, 3.6, 3.7, '#cfc6e4']], { px: 90, fundo: '#0a080f', alinhar: 'center' }) })); pf.position.set(-9.3, 3.35, 5.06); g.add(pf); for (let i = 0; i < 16; i++) ledC.push(caixa(0.24, 0.16, 0.05, [-11.9 + i * 0.345, 1.35, 5.09]));
  novaV(3.0, [-18.6, 3.4, 4.75], [0, 0, 0], 9, 1.1, [0, 0, 1]); { const h = []; for (let i = -9; i <= 9; i++) for (let j = -8; j <= 8; j++) { const x = (i + (j & 1) * 0.5) * 0.36, y = j * 0.31; if (Math.hypot(x, y) < 2.95) h.push([x, y]); } const m = new T.InstancedMesh(new T.RingGeometry(0.15, 0.20, 6), new T.MeshStandardMaterial({ color: 0x5b5370, metalness: 0.8, roughness: 0.35, envMap: env }), h.length); h.forEach(([x, y], i) => m.setMatrixAt(i, M.makeTranslation(-18.6 + x, 3.4 + y, 5.42))); g.add(m); }

  // ventoinhas: duas no fundo, uma na lateral, três no teto
  novaV(5.9, [17.4, 41.2, -9.0], [0, 0, 0], 11, -1.15, [0, 0, 1]); novaV(5.9, [17.4, 28.7, -9.0], [0, 0, 0], 11, 1.2, [0, 0, 1]); novaV(5.9, [-23.2, 37.4, 0.6], [0, Math.PI / 2, 0], -10, 1.3, [1, 0, 0]); for (const x of [-15, 0, 15]) novaV(5.9, [x, 48.1, 1], [Math.PI / 2, 0, 0], -7, x ? 1.25 : -1.25, [0, -1, 0]);
  S(17.4, 35, -9.6, 6.4, 12.8, 0.7); fosco.push(caixa(12.9, 26, 0.6, [17.4, 35, -10.2], [0, 0, 0], 0x0a090d));

  // cabos trançados do conector até a lateral
  const cabos = []; for (let i = 0; i < 12; i++) for (const k of [0, 1]) { const y = 31.2 + i * 0.75, c = new T.CatmullRomCurve3([[9.3 + k * 0.75, y, -8.6], [9.6 + k * 0.7, y, -7.4 + k * 0.3], [11.6, y - 0.1, -7.1 + k * 0.45], [13.2, y - 0.4, -8.2 + k * 0.3], [14.2, y - 0.6, -9.8]].map((v) => new T.Vector3(...v))); cabos.push(new T.TubeGeometry(c, 14, 0.27, 7)); } const mCab = new T.Mesh(juntar(cabos), new T.MeshStandardMaterial({ color: 0x51485f, roughness: 0.62, metalness: 0.15, envMap: env, envMapIntensity: 0.8 })); mCab.castShadow = mCab.receiveShadow = true; g.add(mCab); claro.push(caixa(0.7, 9.4, 1.7, [11.7, 35.2, -6.9], [0, 0, 0], 0x37304a)); S(11.9, 35.2, -8, 2.4, 4.9, 1.7);

  // tubulação: do processador ao retorno, e do processador à base
  const mt = materiaisTubo(uT, env); mt.fluido.uniforms.uCampo.value = app.ruido.campo; const R = 0.92, tubos = [], cascas = [], conexoes = [];
  const caminhos = [[[-4.2, 39, -7.6], [-4.2, 39, -2.7], [8.2, 39.6, -2.7], [11.8, 43.4, -3.4], [21.2, 43.4, -3.4], [21.6, 36.5, -3.4], [16.6, 31.6, -3.4], [16.6, 25.2, -3.4]], [[-8.2, 38.4, -7.6], [-8.2, 38.4, -3.4], [-15, 40, -3.4], [-20.6, 36, -3.4], [-20.9, 24, -1.6], [-21.9, 20, 1.4], [-21.9, 8.0, 1.4], [-20, 8.0, 1.9], [11.6, 8.0, 1.9], [13.2, 6.2, 1.9], [13.2, 3.5, 1.9]]];
  const volta = (c, L, r) => { const t = new T.TubeGeometry(c, Math.round(L * 1.6), r, 18), u = t.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * L); return t; };
  for (const p of caminhos) { const c = dobra(p, 2.1), L = c.getLength(); c.arcLengthDivisions = 400; tubos.push(volta(c, L, R * 0.86)); cascas.push(volta(c, L, R)); for (let i = 0; i < p.length - 1; i++) sol.capsulas.push([new T.Vector3(...p[i]), new T.Vector3(...p[i + 1]), R]); }
  const conx = (x, y, z, rot) => conexoes.push(cilindro(1.25, 1.25, 1.2, [x, y, z], rot, 0x2a2436, 28), cilindro(1.4, 1.4, 0.34, [x, y, z], rot, 0x1a1622, 8)); conx(-4.2, 39, -7.7, [Math.PI / 2, 0, 0]); conx(-8.2, 38.4, -7.7, [Math.PI / 2, 0, 0]); conx(16.6, 25.6, -3.4, [0, 0, 0]); conx(13.2, 4.2, 1.9, [0, 0, 0]);
  for (const [x, y, z, rot] of [[9.6, 41.1, -2.95, [0, 0, 0.76]], [19.6, 43.4, -3.4, [0, 0, Math.PI / 2]], [-21.9, 14.6, 1.4, [0, 0, 0]]]) { conexoes.push(cilindro(1.06, 1.06, 1.2, [x, y, z], rot, 0x15121b, 24)); led.push(mover(new T.TorusGeometry(1.07, 0.07, 6, 32).rotateX(Math.PI / 2), [x, y, z], rot)); }
  malha(conexoes, std({ metalness: 0.9, roughness: 0.25, envMapIntensity: 1.3 })); g.add(new T.Mesh(juntar(tubos), mt.fluido)); const vt = new T.Mesh(juntar(cascas), mt.vidro); vt.renderOrder = 8; g.add(vt);

  // reservatório aberto, bico de retorno e base com visor
  const fluido = new Fluido(app, env, uT, mt); g.add(fluido.obj); const [rx, rz, rw, rd] = [16.4, 2.6, 12.4, 13.6]; for (const [x, z, w, d] of [[rx - rw / 2, rz, 0.35, rd], [rx + rw / 2, rz, 0.35, rd], [rx, rz - rd / 2, rw, 0.35], [rx, rz + rd / 2, rw, 0.35]]) S(x, 13.4, z, w / 2 + 0.05, 7.3, d / 2 + 0.05);
  for (const [x, z, w, d] of [[rx, rz - rd / 2, rw + 0.7, 0.6], [rx, rz + rd / 2, rw + 0.7, 0.6], [rx - rw / 2, rz, 0.6, rd + 0.7], [rx + rw / 2, rz, 0.6, rd + 0.7]]) { claro.push(caixa(w, 0.45, d, [x, 20.75, z], [0, 0, 0], 0x6a5a80)); claro.push(caixa(w, 0.6, d, [x, 6.0, z], [0, 0, 0], 0x3a3148)); } for (const l of [-1, 1]) for (const k of [-1, 1]) claro.push(caixa(0.55, 14.6, 0.55, [rx + l * rw / 2, 13.4, rz + k * rd / 2], [0, 0, 0], 0x5a4c70));
  escuro.push(caixa(12.8, 5.6, 14, [rx, 2.9, rz], [0, 0, 0], 0x15121b)); S(rx, 2.9, rz, 6.4, 2.9, 7.0); letra('F L U I D O', 6.4, 1.0, [rx, 3.9, rz + 7.03], [0, 0, 0], '#ffffff', '#15121b', 1); letra('VAZÃO 98,2 L/H', 5.2, 0.6, [rx, 2.4, rz + 7.03], [0, 0, 0], '#6ff2ff', '#15121b', 1.3);
  escuro.push(caixa(7.4, 3.2, 1.9, [16.6, 23.4, -3.5], [0, 0, 0], 0x6d3a78), caixa(5.4, 0.5, 1.1, [16.6, 21.7, -2.9], [0, 0, 0], 0x4d2a58)); claro.push(...parafusos([[13.5, 23.4, -2.5, 0.34], [19.7, 23.4, -2.5, 0.34]])); S(16.6, 23.4, -3.5, 3.7, 1.7, 1.0); letra('RETORNO', 4.6, 1.15, [16.6, 23.5, -2.53], [0, 0, 0], '#14081a', '#8a4d98', 0.55);
  for (let i = 1; i < 9; i++) claro.push(caixa(i % 2 ? 0.5 : 0.9, 0.05, 0.03, [22 - (i % 2 ? 0.25 : 0.45), 7 + i * 1.45, rz + rd / 2 + 0.2], [0, 0, 0], 0xe8d8ff));

  // base de pouso
  const [bx, by, bz] = INICIO; escuro.push(cilindro(2.5, 2.7, 0.9, [bx, 0.45, bz], [0, 0, 0], 0x1c1826, 56)); claro.push(cilindro(2.3, 2.3, 0.08, [bx, 0.94, bz], [0, 0, 0], 0x4b435c, 56)); led.push(mover(new T.TorusGeometry(2.42, 0.05, 6, 72).rotateX(Math.PI / 2), [bx, 0.93, bz])); S(bx, 0.4, bz, 2.4, 0.5, 2.4);

  malha(escuro, std({ metalness: 0.7, roughness: 0.34, envMapIntensity: 0.95 })); malha(claro, std({ metalness: 0.95, roughness: 0.27, envMapIntensity: 1.2 })); malha(fosco, std({ metalness: 0.4, roughness: 0.6, envMapIntensity: 0.6 })).castShadow = false;
  g.add(new T.Mesh(juntar(led), new T.MeshBasicMaterial({ color: luzCor(0xa45cff, 1.9) })), new T.Mesh(juntar(ledC), new T.MeshBasicMaterial({ color: luzCor(0x5ef2ff, 1.8) })));

  // porta de vidro: corre para cima no fim do percurso
  const vidro = new T.Mesh(new T.PlaneGeometry(48.4, 48.6), new T.MeshPhysicalMaterial({ color: 0x0a0a12, roughness: 0.03, metalness: 0, envMap: env, envMapIntensity: 0.55, transparent: true, opacity: 0.10, side: T.DoubleSide, depthWrite: false })); vidro.position.set(0, 24.4, 11.2); vidro.renderOrder = 18; g.add(vidro);
  return { obj: g, sol, fluido, vidro, porta: 0, atualizar(dt, t, abrir) { this.porta += ((abrir ? 1 : 0) - this.porta) * (1 - Math.exp(-3 * dt)); vidro.position.y = 24.4 + this.porta * 50; vidro.visible = this.porta < 0.98; for (const v of sol.ventos) v.pas.rotation.z += v.vel * dt * 2.2; } };
}

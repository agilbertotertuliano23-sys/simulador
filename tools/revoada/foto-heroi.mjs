// node tools/revoada/foto-heroi.mjs [giro|poses|novos|sprite] — fotografa o herói de perto.
import { abrir, folha, gravar } from './ambiente.mjs';
const T = await import('three');
const modo = process.argv[2] || 'giro', W = 420, H = 460, { gl, canvas, tela, esperar } = abrir(W, H);
const { CorpoHeroi } = await import('../../jogos/revoada/heroi.js'); const { comum } = await import('../../jogos/revoada/materiais.js');
const r = new T.WebGLRenderer({ canvas, context: gl, antialias: false }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.debug.onShaderError = (g, p, v, f) => { console.log(g.getShaderInfoLog(v), g.getShaderInfoLog(f)); };
const cena = new T.Scene(); cena.background = new T.Color('#e9c79a');
const sol = new T.DirectionalLight('#fff0d8', 2.6); sol.position.set(4, 7, 5); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); cena.add(sol, new T.HemisphereLight('#ffe9cf', '#7a6aa0', 1.5));
const chao = new T.Mesh(new T.CircleGeometry(3, 40), new T.MeshLambertMaterial({ color: '#c98f63' })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
const t0 = performance.now(), h = new CorpoHeroi(cena, { sprite: modo === 'sprite' }); console.log('escultura', (performance.now() - t0).toFixed(0), 'ms; triângulos', h.malhas.reduce((s, m) => s + m.geometry.index?.count / 3 || s, 0));
const cam = new T.PerspectiveCamera(26, W / H, 0.1, 50); cam.layers.enable(1); cam.layers.enable(2); cam.layers.enable(3);
const est = (acao, k, n, fase, v, rumo = 0) => ({ x: 0, z: 0, rumo, acao, piscaDano: 0, quadro: (t) => ({ acao, k, n, fase, v, t }) });
const L = { giro: [0, 0.8, 1.57, 2.4, 3.14, 4.0, 4.71, 5.5].map((a) => ['parado', est('', 0, 0, 0, 0, a), 0]),
  poses: [['corre', est('', 0, 0, 0.6, 1), 1], ['corre', est('', 0, 0, 1.57, 1), 1], ['corre', est('', 0, 0, 3.2, 1), 1], ['inv', est('investida', 0.5, 0, 0, 1), 1], ['g1', est('golpe', 0.2, 0, 0, 0), 1], ['g1', est('golpe', 0.6, 0, 0, 0), 1], ['tesoura', est('golpe', 0.3, 3, 0, 0), 1], ['tesoura', est('golpe', 0.65, 3, 0, 0), 1]],
  novos: [['piao', est('golpe', 0.2, 2, 0, 0), 1], ['piao', est('golpe', 0.45, 2, 0, 0), 1], ['rebote', est('rebote', 0.5, 0, 0, 0), 1], ['devolve', est('devolve', 0.15, 0, 0, 0), 1], ['devolve', est('devolve', 0.45, 0, 0, 0), 1], ['rajada', est('rajada', 0.28, 0, 0, 0), 1], ['rajada', est('rajada', 0.42, 0, 0, 0), 1], ['rajada', est('rajada', 0.6, 0, 0, 0), 1]] };
L.sprite = [...L.giro.filter((_, i) => i % 2 === 0), ...L.poses.slice(1, 5)];
const fotos = [];
for (const [, e, lado] of L[modo]) { h.reiniciar(); for (let i = 0; i < 70; i++) { comum.uTempo.value = i / 60; h.passar(1 / 60, e, 1 + i / 60); } cam.position.set(lado ? 4.2 : 0, lado ? 2.2 : 1.5, lado ? 3.2 : 5); cam.lookAt(0, 0.74, 0); r.render(cena, cam); esperar(); fotos.push(tela()); }
console.log('erro GL', gl.getError(), gravar(folha(fotos, 4), `heroi-${modo}.jpg`)); process.exit(0);

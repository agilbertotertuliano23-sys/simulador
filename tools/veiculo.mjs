// node tools/veiculo.mjs <jogo> [pasta-de-referencia] — fotografa o veículo de perto, na luz do próprio jogo, em ângulos fixos.
// Com a pasta de referência (arquivos <letra><n>.png), monta a folha lado a lado: referência | jogo.
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { RAIZ, abrir, semSom } from './ambiente-node.mjs';

// vista: [referência, volta (0 = por trás, 90 = lado direito), altura, distância, abertura, rolagem, alvo [x,y,z]]
const VISTAS = {
  manta: { t: 1.0, l: [['m1', 128, 13, 12.6, 38, 0, [0, .5, .3]], ['m2', 112, 7, 12.6, 38, 0, [0, .5, 0]], ['m3', 0, 14, 14.5, 40, 0, [0, .8, 0]], ['m5', 122, -2, 12.4, 40, 0, [0, .6, 0]], ['m6', 62, 9, 12.5, 40, 0, [0, .3, 0]], ['m7', 0, 30, 14, 42, 0, [0, .6, 0]], ['', 180, 8, 14, 40, 0, [0, .6, 0]], ['', 0, 88, 17, 40, 0, [0, 0, 0]]] },
  drone: { t: 20.2, l: [['d1', 132, 19, 5.6, 40, 0, [0, .1, .1]], ['d2', -142, 32, 5.0, 40, 0, [0, .1, .1]], ['d3', 128, 28, 5.4, 40, 0, [0, .1, .1]], ['d5', -98, 7, 5.3, 40, 0, [0, .1, .1]], ['d6', 12, 58, 6.4, 40, 0, [0, .1, .2]], ['d8', 132, 26, 5.8, 40, 0, [0, .1, .1]], ['', 0, 14, 6.4, 40, 0, [0, .1, 0]], ['', 0, 88, 6.4, 40, 0, [0, 0, 0]]] },
  iate: { t: 4, l: [['i1', 96, 2, 27, 34, 0, [0, 1.4, 0]], ['i2', 146, 8, 17, 36, 0, [0, 1.6, 0]], ['i4', -36, 15, 19, 38, 0, [0, 1.4, 0]], ['i5', -3, 24, 13, 40, 0, [0, 1.6, 2]], ['i6', 82, 12, 19, 38, 0, [0, 1.6, 0]], ['i8', 152, 4, 15, 36, 0, [0, 1.5, 0]], ['i3', -92, 4, 24, 36, 0, [0, 1.4, 0]], ['', 150, 34, 24, 38, 0, [0, 1.4, 0]]] },
  veleiro: { t: 2, l: [['v1', 38, 20, 21, 34, 0, [0, 3.4, 0]], ['v3', 74, 32, 15, 36, 0, [0, 1.6, .5]], ['v5', 48, 15, 27, 36, 0, [0, 6, 0]], ['v6', 12, 9, 27, 36, 0, [0, 6, 0]], ['', 140, 14, 16, 40, 0, [0, 2.2, 0]], ['', 0, 40, 9, 46, 0, [0, 1.6, 3.5]], ['', 90, 4, 26, 44, 0, [0, 7, 0]], ['', -120, 30, 14, 42, 0, [0, 1.4, 0]]] },
  aviao: { t: 1.2, l: [['a2', 0, 38, 9.6, 40, 0, [0, 0, .4]], ['a5', 4, 11, 10, 40, -6, [0, 0, .2]], ['a7', 14, 12, 10, 40, -62, [0, 0, .2]], ['a4', 0, 42, 10, 40, -9, [0, 0, .3]], ['', 140, 14, 9, 40, 0, [0, 0, 0]], ['', 90, 3, 10, 40, 0, [0, 0, .3]], ['', 180, 3, 9.5, 40, 0, [0, 0, 0]], ['', 128, -16, 9, 40, 0, [0, 0, 0]]] },
};
const [jogo, ref] = process.argv.slice(2), { t, l } = VISTAS[jogo], w = 1280, h = 720;
const T = await import('three'), { App } = await import('../nucleo/app.js'), { Entrada } = await import('../nucleo/entrada.js');
const def = (await import(`../jogos/${jogo}/jogo.js`)).default, { gl, canvas, salvar, createCanvas } = abrir(w, h);
const { loadImage } = createRequire(path.join(fs.readFileSync(path.join(RAIZ, 'tools/.glnode'), 'utf8').trim(), 'package.json'))('@napi-rs/canvas');
const app = new App({ canvas, gl, ...def.camera }); app.qualidade = 'maxima'; app.tamanho(w, h);
const j = def.criar({ app, entrada: new Entrada(null), som: semSom }); j.comecar('demo'); app.atualizar = (a, b, c) => j.atualizar(a, b, c);
for (let i = 0; i < t * 60; i++) app.passo(1 / 60);
const v = app.cena.getObjectByName('veiculo'), cam = app.camera, r = Math.PI / 180; v.updateWorldMatrix(true, true);
let tri = 0, malhas = 0; v.traverse((o) => { if (o.isMesh) { malhas++; tri += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
for (const k of ['uBorrao', 'uRadial']) if (app.pos.u[k]) app.pos.u[k].value = 0;
const L = 640, A = 360, col = ref ? 4 : 4, casas = l.length * (ref ? 2 : 1), folha = createCanvas(L * col, A * Math.ceil(casas / col)), x = folha.getContext('2d'); let c = 0;
const por = (im) => { x.drawImage(im, (c % col) * L, Math.floor(c / col) * A, L, A); c++; };
for (const [nome, az, el, d, fov, rol, alvo] of l) {
  const p = new T.Vector3(Math.sin(az * r) * Math.cos(el * r), Math.sin(el * r), Math.cos(az * r) * Math.cos(el * r)).multiplyScalar(d).add(new T.Vector3(...alvo)), a = v.localToWorld(new T.Vector3(...alvo));
  cam.position.copy(v.localToWorld(p)); cam.up.set(Math.sin(rol * r), Math.cos(rol * r), 0).applyQuaternion(v.getWorldQuaternion(new T.Quaternion())); if (Math.abs(el) > 80) cam.up.set(0, 0, -1).applyQuaternion(v.getWorldQuaternion(new T.Quaternion()));
  cam.lookAt(a); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); app.desenhar();
  const f = ref && nome && path.join(ref, `${nome}.png`); if (ref) { if (f && fs.existsSync(f)) por(await loadImage(f)); else c++; }
  por(salvar(path.join(RAIZ, `tools/saida/veic-${jogo}-${l.findIndex((q) => q[1] === az && q[2] === el)}.jpg`)));
}
fs.writeFileSync(path.join(RAIZ, `tools/saida/veic-${jogo}.jpg`), folha.toBuffer('image/jpeg', 86)); const e = gl.getError();
console.log(`${jogo}: ${malhas} malhas, ${Math.round(tri)} triângulos${e ? `, erro GL ${e}` : ''}`); process.exit(0);

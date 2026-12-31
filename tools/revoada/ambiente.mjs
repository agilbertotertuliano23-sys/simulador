// Roda o jogo no Node com WebGL2 real, sem navegador. GLNODE = pasta com node_modules (gl, @napi-rs/canvas, jsdom).
import { registerHooks, createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
const guia = path.join(RAIZ, 'tools/.glnode');
const base = process.env.GLNODE || (fs.existsSync(guia) ? fs.readFileSync(guia, 'utf8').trim() : RAIZ);
export const req = createRequire(path.join(base, 'package.json'));
const tres = pathToFileURL(path.join(RAIZ, 'vendor/three/three.module.min.js')).href;
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: tres, format: 'module', shortCircuit: true } : n(s, c)) });
const createGL = req('gl'); export const { createCanvas } = req('@napi-rs/canvas');
globalThis.self = globalThis;

export function abrir(w, h) {
  const gl = (createGL.default || createGL)(w, h, { antialias: false, preserveDrawingBuffer: true }, { contextType: 'webgl2' });
  const canvas = { width: w, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
  const tela = () => {
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const c = createCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); return c;
  };
  const esperar = () => { const p = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); };
  return { gl, canvas, tela, esperar };
}
export function gravar(c, nome) { const a = path.join(RAIZ, 'tools/saida', 'revoada-' + nome); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, c.toBuffer('image/jpeg', 90)); return a; }
export function folha(quadros, colunas) {
  const w = quadros[0].width, h = quadros[0].height, l = Math.ceil(quadros.length / colunas), c = createCanvas(w * colunas, h * l), x = c.getContext('2d');
  quadros.forEach((q, i) => x.drawImage(q, (i % colunas) * w, Math.floor(i / colunas) * h)); return c;
}

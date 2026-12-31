// Roda os jogos no Node, com WebGL2 real (ANGLE) e sem navegador.
// Os pacotes ficam fora do projeto: GLNODE aponta para a pasta que tem node_modules/gl e @napi-rs/canvas.
import { registerHooks, createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

export const RAIZ = path.resolve(import.meta.dirname, '..');
const guia = path.join(RAIZ, 'tools/.glnode');
const base = process.env.GLNODE || (fs.existsSync(guia) ? fs.readFileSync(guia, 'utf8').trim() : path.join(RAIZ, 'tools'));
const req = createRequire(path.join(base, 'package.json'));
const tres = pathToFileURL(path.join(RAIZ, 'vendor/three/three.module.min.js')).href;
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: tres, format: 'module', shortCircuit: true } : n(s, c)) });

const createGL = req('gl'); const { createCanvas, loadImage } = req('@napi-rs/canvas');
globalThis.self = globalThis; globalThis.window ??= globalThis;
globalThis.__novaTela = (w, h) => createCanvas(w, h);

/** Arquivos (modelos e fotos) lidos do disco: os endereços relativos valem a partir de jogos/<id>/, como na página. */
export async function lerDoDisco(id) {
  const T = await import(tres), { resolveObjectURL } = await import('node:buffer'), aqui = path.join(RAIZ, 'jogos', id);
  const dados = async (url) => (String(url).startsWith('data:') ? Buffer.from(String(url).split(',')[1], 'base64') : String(url).startsWith('blob:') ? Buffer.from(await resolveObjectURL(url).arrayBuffer()) : fs.promises.readFile(path.resolve(aqui, decodeURIComponent(String(url).split('?')[0]))));
  const fila = (carregador, url, pronto, falha, ler) => { const g = carregador.manager, u = g.resolveURL((carregador.path || '') + url); g.itemStart(u); ler(u).then((r) => { pronto?.(r); g.itemEnd(u); }, (e) => { console.error('não abriu', u, e.message); falha?.(e); g.itemError(u); g.itemEnd(u); }); };
  T.ImageLoader.prototype.load = function (url, pronto, _, falha) { const vaga = createCanvas(1, 1); fila(this, url, pronto, falha, async (u) => { const im = await loadImage(await dados(u)), c = createCanvas(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return c; }); return vaga; };
  T.FileLoader.prototype.load = function (url, pronto, _, falha) { fila(this, url, pronto, falha, async (u) => { const b = await dados(u); return this.responseType === 'arraybuffer' ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : this.responseType === 'json' ? JSON.parse(b) : b.toString('utf8'); }); };
}

export function abrir(w, h) {
  const gl = (createGL.default || createGL)(w, h, { antialias: false, preserveDrawingBuffer: true }, { contextType: 'webgl2' });
  const canvas = { width: w, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
  const salvar = (arquivo, q = 88) => {
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const c = createCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    x.putImageData(im, 0, 0); fs.mkdirSync(path.dirname(arquivo), { recursive: true }); fs.writeFileSync(arquivo, c.toBuffer('image/jpeg', q)); return c;
  };
  const esperar = () => { const p = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); };
  return { gl, canvas, salvar, esperar, createCanvas };
}
/** Som mudo: aceita qualquer chamada. */
export const semSom = new Proxy({}, { get: () => () => {} });

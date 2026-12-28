// Telas 2D para rótulos e placas. No navegador usa <canvas>; na conferência, a fábrica vem de fora.
import * as T from 'three';

export function novaTela(w, h) {
  if (globalThis.__novaTela) return globalThis.__novaTela(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return c;
}
/** Desenha com fn(ctx, w, h) e devolve a textura pronta. */
export function textura(w, h, fn, { cor = true, repetir = false } = {}) {
  const c = novaTela(w, h), x = c.getContext('2d');
  fn(x, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4;
  if (repetir) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

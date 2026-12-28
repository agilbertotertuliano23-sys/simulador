// Fotos de material usadas no mapa.
import * as T from 'three';
const L = new T.TextureLoader();
export function foto(nome, cor = true, repete = true) { const t = L.load(`fotos/${nome}.webp`); if (cor) t.colorSpace = T.SRGBColorSpace; if (repete) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }

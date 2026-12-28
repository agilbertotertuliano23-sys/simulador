// Lê as peças gravadas pela bancada (tools/modelos/enxerto): um índice em JSON e os blocos de números.
import * as T from 'three';

export async function lerPecas(url) {
  const abre = typeof DecompressionStream === 'function'; // baixa comprimido (menos da metade); navegador antigo usa o arquivo inteiro
  let b = await new Promise((ok, ruim) => { const l = new T.FileLoader(); l.setResponseType('arraybuffer'); l.load(abre ? `${url}z` : url, ok, undefined, ruim); });
  if (abre && new DataView(b).getUint16(0) === 0x1f8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), ind = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, geos = {};
  for (const [nome, p] of Object.entries(ind.pecas)) {
    const g = new T.BufferGeometry(), at = (k, C, t, norm) => g.setAttribute(k, new T.BufferAttribute(new C(b, o + p[k === 'position' ? 'pos' : k === 'normal' ? 'nor' : k], p.n * t), t, norm));
    at('position', Float32Array, 3); at('normal', Int8Array, 4, true); at('cor', Uint8Array, 4, true); at('mat', Uint8Array, 4, true); if (p.skinIndex !== undefined) { at('skinIndex', Uint8Array, 4); at('skinWeight', Uint8Array, 4, true); }
    g.setIndex(new T.BufferAttribute(new (p.curto ? Uint16Array : Uint32Array)(b, o + p.idx, p.i), 1)); g.computeBoundingSphere(); geos[nome] = g;
  }
  return { geos, dados: ind };
}

/** Sombra leve: no mapa de sombra a malha entra com os vértices agrupados numa grade fina. Na tela continua a malha inteira. */
export function sombraLeve(malha, grade = 0.002) {
  const g = malha.geometry; if (!g.userData.leve) {
    const p = g.attributes.position.array, id = g.index.array, n = id.length, nv = p.length / 3, casa = new Map(), rep = new Uint32Array(nv), q = (v) => Math.round(v / grade) + 2048, ja = new Set(), l = [];
    for (let i = 0; i < nv; i++) { const k = (q(p[i * 3]) * 4096 + q(p[i * 3 + 1])) * 4096 + q(p[i * 3 + 2]); if (!casa.has(k)) casa.set(k, i); rep[i] = casa.get(k); }
    for (let i = 0; i < n; i += 3) { let a = rep[id[i]], b = rep[id[i + 1]], c = rep[id[i + 2]]; if (a === b || b === c || a === c) continue; while (a > b || a > c) [a, b, c] = [b, c, a]; const k = (a * 131072 + b) * 131072 + c; if (nv < 131072 && ja.has(k)) continue; ja.add(k); l.push(a, b, c); }
    const t = new id.constructor(n + l.length); t.set(id); t.set(l, n); g.setIndex(new T.BufferAttribute(t, 1)); g.setDrawRange(0, n); g.userData.leve = { n, m: l.length };
  }
  const { n, m } = g.userData.leve; malha.onBeforeShadow = () => g.setDrawRange(n, m); malha.onAfterShadow = () => g.setDrawRange(0, n); return malha;
}

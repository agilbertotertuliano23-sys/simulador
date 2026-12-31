// node tools/modelos/mare/assar.mjs — assa os desenhos do Maré e grava jogos/mare/folha.js, com a imagem dentro: como arquivo solto o servidor a troca por WebP com perda, e pixel art não aguenta. Usa a mesma pasta de tools/.glnode.
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, abrir } from '../../ambiente-node.mjs';
const { assarTudo } = await import('./figuras.mjs');

const [g, F] = assarTudo(), { createCanvas } = abrir(16, 16); let alt = 0; for (let i = 3; i < F.px.length; i += 4) if (F.px[i]) alt = Math.floor(i / 4 / F.l); alt = Math.ceil((alt + 2) / 8) * 8;
const c = createCanvas(F.l, alt), x = c.getContext('2d'), im = x.createImageData(F.l, alt); im.data.set(F.px.subarray(0, F.l * alt * 4)); x.putImageData(im, 0, 0);
const curto = (o) => (Array.isArray(o) ? o.map(curto) : 'pe' in o ? [o.x, o.y, o.w, o.h, o.pe] : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, curto(v)])));
fs.writeFileSync(path.join(RAIZ, 'jogos/mare/folha.js'), `// Gerado por tools/modelos/mare/assar.mjs: lugar de cada desenho na folha [x, y, largura, altura, pé].\nexport default ${JSON.stringify(curto(g))};\n/** A folha em PNG, sem perda. */\nexport const IMAGEM = 'data:image/png;base64,${c.toBuffer('image/png').toString('base64')}';\n`); console.log('folha', F.l, alt, Object.keys(g).join(' ')); process.exit(0);

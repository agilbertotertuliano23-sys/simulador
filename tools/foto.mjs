// node tools/foto.mjs <jogo> <t1,t2,...> [largura] [pasta] — roda a demonstração e fotografa nesses segundos, numa folha só.
import path from 'node:path';
import fs from 'node:fs';
import { RAIZ, abrir, lerDoDisco, semSom } from './ambiente-node.mjs';

const [jogo, tempos = '1,5,10', larg = '960', pasta = path.join(RAIZ, 'tools/saida')] = process.argv.slice(2);
const w = Number(larg), h = Math.round(w * 9 / 16), ts = tempos.split(',').map(Number); await lerDoDisco(jogo);
const { App } = await import('../nucleo/app.js'); const { Entrada } = await import('../nucleo/entrada.js');
const def = (await import(`../jogos/${jogo}/jogo.js`)).default;
const { gl, canvas, salvar, esperar, createCanvas } = abrir(w, h);
const app = new App({ canvas, gl, ...def.camera }); app.qualidade = 'maxima'; app.tamanho(w, h);
const t0 = performance.now(), entrada = new Entrada(null), j = await def.criar({ app, entrada, som: semSom });
console.log(`montagem ${(performance.now() - t0).toFixed(0)} ms`);
j.comecar(process.env.MODO || 'demo'); app.atualizar = (dt, t, real) => j.atualizar(dt, t, real);
const quadros = []; let t = 0; const custo = [];
for (const alvo of ts) {
  while (t < alvo) { app.passo(1 / 60); t += 1 / 60; }
  app.desenhar(); esperar(); const a = performance.now(); app.desenhar(); esperar(); custo.push(performance.now() - a);
  quadros.push(salvar(path.join(pasta, `${jogo}-${String(alvo).padStart(5, '0')}.jpg`)));
  const e = gl.getError(); if (e) console.log('erro GL', e, 'em', alvo);
  if (process.env.HUD) console.log(alvo, JSON.stringify(j.hud()));
}
const col = Math.min(3, quadros.length), lin = Math.ceil(quadros.length / col), fw = Math.min(640, w), fh = Math.round(fw * 9 / 16);
const folha = createCanvas(fw * col, fh * lin), x = folha.getContext('2d');
quadros.forEach((q, i) => x.drawImage(q, (i % col) * fw, Math.floor(i / col) * fh, fw, fh));
fs.writeFileSync(path.join(pasta, `${jogo}-folha.jpg`), folha.toBuffer('image/jpeg', 85));
const i = app.r.info; console.log(`custo por quadro (ms): ${custo.map((c) => c.toFixed(1)).join(' ')} | programas ${i.programs.length} geometrias ${i.memory.geometries}`);
process.exit(0);

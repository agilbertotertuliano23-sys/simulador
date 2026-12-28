// node tools/robo.mjs <jogo> [cenário] — joga sem desenhar e confere as regras. Sai com erro se algo falhar.
import { abrir, lerDoDisco, semSom } from './ambiente-node.mjs';
const [jogo, so] = process.argv.slice(2); await lerDoDisco(jogo);
const { App } = await import('../nucleo/app.js'); const { Entrada } = await import('../nucleo/entrada.js');
const def = (await import(`../jogos/${jogo}/jogo.js`)).default, roteiros = (await import(`./roteiros/${jogo}.mjs`)).default;
const { gl, canvas } = abrir(320, 180), app = new App({ canvas, gl, ...def.camera }); app.tamanho(320, 180);
const entrada = new Entrada(null), j = await def.criar({ app, entrada, som: semSom }); app.atualizar = (dt, t, r) => { j.atualizar(dt, t, r); entrada.fimDoQuadro(); };
let falhas = 0;
const ok = (c, txt) => { if (!c) falhas++; console.log(`${c ? 'ok   ' : 'FALHA'} ${txt}`); };
const finito = (o, n) => { for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && !Number.isFinite(v)) { ok(false, `${n}.${k} deixou de ser número`); return false; } return true; };
for (const [nome, fn] of Object.entries(roteiros)) {
  if (so && nome !== so) continue;
  entrada.teclas.clear(); entrada.novas.clear();
  const rodar = (seg, cada = () => {}, hz = 60) => { const n = Math.round(seg * hz); for (let i = 0; i < n; i++) { if (cada(i / hz, i) === false) return i / hz; app.passo(1 / hz); if (i % 30 === 0 && !finito(j.hud(), nome)) return i / hz; } return seg; };
  const tecla = (k, sim = true) => { if (sim) { if (!entrada.teclas.has(k)) entrada.novas.add(k); entrada.teclas.add(k); } else entrada.teclas.delete(k); };
  console.log(`— ${nome}`); const a = performance.now(); await fn({ j, app, entrada, rodar, tecla, ok }); console.log(`   (${((performance.now() - a) / 1000).toFixed(1)} s)`);
}
console.log(falhas ? `${falhas} falha(s)` : 'tudo certo'); process.exit(falhas ? 1 : 0);

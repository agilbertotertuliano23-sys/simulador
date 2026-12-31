// node tools/revoada/foto.mjs <cena> [largura] — fotografa o jogo sem navegador. Cenas: menu, terreiro, trigal, salina, golpes, capa.
import { abrir, folha, gravar } from './ambiente.mjs';
const T = await import('three'); const cenaNome = process.argv[2] || 'terreiro', W = Number(process.argv[3] || 960), H = Math.round(W * 9 / 16), { gl, canvas, tela, esperar } = abrir(W, H);
const { Jogo } = await import('../../jogos/revoada/jogo.js'), { vitrine } = await import('../../jogos/revoada/piloto.js'); const mudo = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const t0 = performance.now(), j = new Jogo({ canvas, gl, som: mudo }), v = j.vistas; v.r.debug.onShaderError = (g, p, a, b) => { console.log('SHADER', g.getShaderInfoLog(a), g.getShaderInfoLog(b)); }; v.escala = 1; v.tamanho(W, H, 1); console.log('montagem', (performance.now() - t0).toFixed(0), 'ms · tufos', j.mundo.trigal.total);
const fotos = [], rodar = (s, f = () => ({ x: 0, z: 0 })) => { for (let i = 0; i < s * 60; i++) j.atualizar(1 / 60, f(i)); }, bater = () => { j.desenhar(); esperar(); const a = performance.now(); for (let i = 0; i < 4; i++) j.desenhar(); esperar(); console.log(v.modo, ((performance.now() - a) / 4).toFixed(1), 'ms', v.chamadas, 'chamadas', v.tris, 'tri · GL', gl.getError()); fotos.push(tela()); }, ir = (x, z) => { Object.assign(j.heroi, { x, z, vx: 0, vz: 0 }); j.corpo.reiniciar(); j.sprite.reiniciar(); };
if (cenaNome === 'menu') { j.mudarVista('dividido'); for (const s of [2, 1.12, 2.2, 1]) { rodar(s, () => vitrine(j)); bater(); } }
else if (cenaNome === 'golpes') {
  const pose = (z, f, s) => { j.comecar('treino'); ir(0, z); j.heroi.rumo = Math.PI; j.heroi.infinito = false; f(); rodar(s[0], s[1]); bater(); };
  for (const m of ['3d', 'pixel']) { j.mudarVista(m); pose(-24, () => { j.nascer('e', 0.4, -30); j.nascer('l', -2.4, -31); }, [0.34, (i) => ({ x: 0, z: 0, rajada: i === 0 })]); pose(-70, () => { j.chefe = j.nascer('m', 0, -75.5); for (let k = -3; k <= 3; k++) j.voadores.semear(k * 0.7, -72.4, k * 0.12, 6, 8); }, [0.34, (i) => ({ x: 0, z: 0, rebater: i === 2 })]); pose(-26, () => { j.nascer('e', 0.8, -28); j.nascer('e', -1.2, -28.2); for (let i = 0; i < 200 && j.letreiro !== 'Tesourada'; i++) j.atualizar(1 / 60, { x: 0, z: 0, bater: true }); }, [0.23]); }
}
else if (cenaNome === 'capa') { // vai para img/revoada.jpg; quadro com o herói de perto nas duas vistas
  const { CAM3D, PIXEL } = await import('../../jogos/revoada/constantes.js'); CAM3D.distancia = 11.5; PIXEL.alturaVista = 7.6; v.tamanho(W, H, 1); j.mudarVista('dividido'); j.comecar('treino'); ir(0, -26); j.heroi.rumo = Math.PI * 0.86; j.inimigos.forEach((i) => i.remover()); j.inimigos = []; rodar(0.6); j.nascer('e', 1.5, -28.6); j.nascer('e', -1.7, -28.1); j.nascer('l', 0.1, -30);
  j.heroi.golpe = 3; for (let i = 0; i < 16; i++) { j.atualizar(1 / 60, { x: 0, z: 0, rajada: i === 0 }); } bater();
}
else {
  j.comecar(cenaNome === 'terreiro' ? 'jornada' : 'treino'); if (cenaNome === 'trigal') { ir(-3, -30); j.nascer('e', -6, -31); j.nascer('l', 1, -33); } if (cenaNome === 'salina') { ir(0, -70); j.chefe = j.nascer('m', 0, -76); } const l = cenaNome === 'terreiro' ? (i) => ({ x: 0.3, z: -1, bater: i > 40, investir: i === 20 }) : (i) => ({ x: Math.sin(i / 30) * 0.8, z: -0.3, bater: i > 50 && i % 40 < 20, investir: i === 30 });
  for (const m of ['3d', 'pixel']) { j.mudarVista(m); rodar(1.05, l); bater(); rodar(0.32, l); bater(); }
}
console.log(gravar(folha(fotos, fotos.length > 1 ? 2 : 1), `jogo-${cenaNome}.jpg`)); process.exit(0);

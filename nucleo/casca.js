// Casca comum dos jogos: carga, menu, pausa, resultado, HUD, toque, som e qualidade.
import { App } from './app.js';
import { Entrada } from './entrada.js';
import { Som } from './som.js';
import { criarToque } from './toque.js';
import { criarPonteiro } from './ponteiro.js';
import { icone } from './icones.js';

const el = (html) => { const m = document.createElement('template'); m.innerHTML = html.trim(); return m.content.firstElementChild; };
const guardar = { ler(k) { try { return localStorage.getItem('simuladores.' + k); } catch { return null; } }, por(k, v) { try { localStorage.setItem('simuladores.' + k, v); } catch { /* navegação privada */ } } };
const quadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Escreve no HUD só o que mudou. */
function criarH(raiz) {
  const nos = {}, antes = {}; raiz.querySelectorAll('[data-h]').forEach((e) => { nos[e.dataset.h] = e; });
  const h = (n, v) => { v = String(v ?? ''); if (nos[n] && antes[n] !== v) { antes[n] = v; nos[n].textContent = v; } };
  h.estilo = (n, p, v) => { const k = n + '|' + p; if (nos[n] && antes[k] !== v) { antes[k] = v; if (p.startsWith('--')) nos[n].style.setProperty(p, v); else nos[n].style[p] = v; } };
  h.raiz = (a, v) => { v = String(v); if (raiz.dataset[a] !== v) raiz.dataset[a] = v; };
  h.no = (n) => nos[n];
  return h;
}

export async function montar(def) {
  const corpo = document.body; corpo.dataset.jogo = def.id; document.title = `${def.titulo} · Simuladores`;
  const canvas = el('<canvas id="tela" aria-label="Tela do jogo"></canvas>'), hud = el(`<div id="hud" aria-hidden="true">${def.hudHTML}</div>`), dica = el('<div id="dica" aria-hidden="true"></div>'),
    painel = el('<section id="painel"></section>'), carga = el(`<div id="carga" role="status"><b>${def.titulo}</b><span>Montando o cenário</span></div>`), pausar = el(`<button id="pausar" type="button" aria-label="Pausar"><span>P</span>${icone('pausa')}</button>`);
  corpo.append(canvas, hud, dica, pausar, painel, carga); await quadro();

  let app, jogo; const entrada = new Entrada(window), som = new Som(), h = criarH(hud);
  try {
    app = new App({ canvas, ...def.camera }); app.tamanho(innerWidth, innerHeight, devicePixelRatio); app.mudarQualidade(guardar.ler('qualidade') || 'auto');
    jogo = await def.criar({ app, entrada, som }); app.r.setRenderTarget(app.pos.cena); await app.r.compileAsync(app.cena, app.camera); app.r.setRenderTarget(null);
  } catch (erro) { console.error(erro); carga.innerHTML = `<b>Não abriu</b><span>Este jogo precisa de WebGL 2 com aceleração de vídeo ligada no navegador.</span><small>${String(erro.message || erro)}</small>`; return null; }
  if (guardar.ler('mudo') === '1') som.alternarMudo();

  const volta = def.recomecar || 'KeyR'; // tecla que recomeça
  let estado = 'menu', modo = 'jogar', ctxMapa = null, nMapa = 0, tSolto = -1e9; const toque = criarToque(def, entrada, hud); corpo.append(toque.obj);
  const modos = def.modos || [['jogar', 'Jogar']], cMapa = hud.querySelector('canvas[data-h=mapa]'); if (cMapa && def.mapa) ctxMapa = cMapa.getContext('2d');
  h.mapa = (d) => { if (ctxMapa && nMapa++ % 4 === 0) def.mapa(ctxMapa, d, cMapa.width, cMapa.height, jogo); };

  const ir = (novo) => { estado = corpo.dataset.estado = novo; const joga = novo === 'jogo' || novo === 'demo'; painel.hidden = joga; entrada.limpar(); toque.limpar(); som.silencio(!joga); app.pausado = novo === 'pausa'; app.sujo = true; if (novo === 'jogo') ponteiro?.prender(); else ponteiro?.soltar(); if (!joga) painel.querySelector('button')?.focus({ preventScroll: true }); else document.activeElement?.blur?.(); };
  const comecar = (m) => { som.ligar(); modo = m; app.ritmo = 1; jogo.comecar(m); ir(m === 'demo' ? 'demo' : 'jogo'); if (m !== 'demo') { mostrarDica(); toque.ensinar(); } };
  const menu = () => { som.parar(); app.ritmo = 1; jogo.comecar('demo'); desenharMenu(); ir('menu'); };
  const mostrarDica = () => { dica.innerHTML = def.controles.slice(0, 4).map(([t, a]) => `<span><kbd>${t}</kbd>${a}</span>`).join(''); dica.classList.remove('some'); void dica.offsetWidth; dica.classList.add('some'); };

  const opcoes = () => `<div class="opcoes"><button type="button" data-a="som" aria-pressed="${!som.mudo}">Som ${som.mudo ? 'desligado' : 'ligado'}</button><button type="button" data-a="qualidade">Imagem ${app.qualidade === 'maxima' ? 'máxima' : 'automática'}</button>${!document.documentElement.requestFullscreen ? '' : '<button type="button" data-a="tela">Tela cheia</button>'}</div>`;
  const teclas = () => `<dl class="teclas">${def.controles.concat([['P ou Esc', 'pausar'], [volta === 'KeyR' ? 'R' : 'Backspace', 'recomeçar'], ['M', 'som']]).map(([t, a]) => `<div><dt><kbd>${t}</kbd></dt><dd>${a}</dd></div>`).join('')}</dl>${toque.guia()}`;
  const ajustes = () => (def.toque?.opcoes || []).map(([c, n]) => `<button type="button" class="so-toque" data-tecla="${c}">${n}</button>`).join(''); // no celular, o que só tinha tecla vira botão na pausa
  function desenharMenu() { const r = guardar.ler(def.id + '.recorde'); painel.className = 'menu'; painel.innerHTML = `<div class="miolo"><h1>${def.titulo}</h1><p>${def.resumo}</p><div class="acoes">${modos.map(([m, n], i) => `<button type="button" class="${i ? '' : 'forte'}" data-m="${m}">${n}</button>`).join('')}<button type="button" data-m="demo">Assistir ao piloto</button></div>${r ? `<p class="recorde">Seu recorde: <b>${Number(r).toLocaleString('pt-BR')}</b></p>` : ''}${teclas()}${opcoes()}<a class="voltar" href="../../">Todos os simuladores</a></div>`; }
  function desenharPausa() { painel.className = 'pausa'; painel.innerHTML = `<div class="miolo"><h2>Pausa</h2><div class="acoes"><button type="button" class="forte" data-a="voltar">Continuar</button><button type="button" data-a="denovo">Recomeçar</button><button type="button" data-a="menu">Sair para o menu</button>${ajustes()}</div>${teclas()}${opcoes()}</div>`; }
  function desenharFim() { const r = jogo.resultado(), chave = def.id + '.recorde', melhor = Number(guardar.ler(chave) || 0), novo = r.recorde > melhor; if (novo) guardar.por(chave, r.recorde); painel.className = 'fim'; painel.innerHTML = `<div class="miolo"><h2>${r.titulo}</h2>${novo ? '<p class="recorde">Novo recorde</p>' : `<p class="recorde">Recorde: <b>${melhor.toLocaleString('pt-BR')}</b></p>`}<dl class="placar">${r.linhas.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="acoes"><button type="button" class="forte" data-a="denovo">Jogar de novo</button><button type="button" data-a="menu">Menu</button></div></div>`; }
  const alternarPausa = () => { if (estado === 'jogo' || estado === 'demo') { desenharPausa(); painel.dataset.volta = estado; ir('pausa'); } else if (estado === 'pausa') ir(painel.dataset.volta); };
  const ponteiro = def.mouse ? criarPonteiro(canvas, entrada, { jogando: () => estado === 'jogo', aoSoltar: () => { tSolto = performance.now(); alternarPausa(); } }) : null; // soltar o ponteiro (Esc) também pausa
  const mudo = () => { guardar.por('mudo', som.alternarMudo() ? '1' : '0'); };

  painel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { comecar(b.dataset.m); return; } if (b.dataset.tecla) { som.ligar(); alternarPausa(); entrada.novas.add(b.dataset.tecla); return; }
    const a = b.dataset.a; if (a === 'voltar') { som.ligar(); alternarPausa(); } if (a === 'denovo') comecar(modo); if (a === 'menu') menu();
    if (a === 'tela') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
    if (a === 'som') { som.ligar(); mudo(); som.silencio(true); b.textContent = `Som ${som.mudo ? 'desligado' : 'ligado'}`; b.setAttribute('aria-pressed', String(!som.mudo)); }
    if (a === 'qualidade') { const q = app.qualidade === 'auto' ? 'maxima' : 'auto'; app.mudarQualidade(q); guardar.por('qualidade', q); b.textContent = `Imagem ${q === 'maxima' ? 'máxima' : 'automática'}`; }
  });
  pausar.addEventListener('click', alternarPausa);
  window.addEventListener('keydown', (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const joga = estado === 'jogo' || estado === 'demo'; if (e.code === 'KeyP' || e.code === 'Escape') { if (e.code !== 'Escape' || performance.now() - tSolto > 300) alternarPausa(); } else if (e.code === volta && (joga || estado === 'pausa' || estado === 'fim')) comecar(modo); else if (e.code === 'KeyM' && joga) mudo(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (estado === 'jogo' || estado === 'demo')) alternarPausa(); });
  window.addEventListener('resize', () => app.tamanho(innerWidth, innerHeight, devicePixelRatio));
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); app.pausado = true; carga.hidden = false; carga.innerHTML = '<b>O vídeo parou</b><span>O navegador liberou a placa de vídeo. Recarregue a página para continuar.</span>'; });

  app.aCadaQuadro = () => { // controle: Start pausa, A confirma nos menus
    entrada.lerPad({ ...def.pad, 9: 'Start' }); if (entrada.apertou('Start')) { entrada.novas.delete('Start'); if (estado === 'menu' || estado === 'fim') painel.querySelector('button.forte')?.click(); else alternarPausa(); }
    else if (!painel.hidden && entrada.botaoPad(0) > 0.5) { if (!app._a) painel.querySelector('button.forte')?.click(); app._a = true; } else app._a = false; };
  app.atualizar = (dt, t, real) => {
    jogo.atualizar(dt, t, real); entrada.fimDoQuadro(); if (estado === 'jogo' || estado === 'demo') { const d = jogo.hud(); def.pintar(h, d); toque.pintar(d); }
    if (jogo.fim) { if (estado === 'jogo') { desenharFim(); ir('fim'); } else if (estado === 'demo' || estado === 'menu') jogo.comecar('demo'); } };
  menu(); app.passo(1 / 60); app.desenhar(); carga.hidden = true; app.iniciar();
  return { app, jogo, entrada, som, toque, recomecar: () => comecar(modo), get estado() { return estado; } };
}

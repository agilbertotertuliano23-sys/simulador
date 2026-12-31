// A página em volta do jogo: menu, pausa, resultado, HUD, troca de vista e o relógio.
import { Jogo } from './jogo.js';
import { Entrada } from './entrada.js';
import { Som } from './som.js';
import { vitrine, Piloto } from './piloto.js';
import { HEROI, MOV } from './constantes.js';

const PENA = '<svg viewBox="0 0 24 28"><path d="M12 1c4 4 6 9 5 14l5 12-10-7-10 7L7 15C6 10 8 5 12 1z" fill="COR" stroke="#1b1833" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const ICONE = { som: 'M3 9v6h4l5 5V4L7 9zM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14', mudo: 'M3 9v6h4l5 5V4L7 9zM16 9l5 6M21 9l-5 6', pausa: 'M6 4h4v16H6zM14 4h4v16h-4z', tela: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' }, svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="${d === ICONE.pausa ? 'currentColor' : 'none'}" stroke-linejoin="round"/></svg>`;
const CHAVE = 'simuladores.revoada.tempo', MUDO = 'simuladores.mudo', VISTAS = ['3d', 'pixel', 'dividido'], relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const guarda = { ler(k = CHAVE) { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } }, por(v, k = CHAVE) { try { localStorage.setItem(k, String(v)); } catch { /* sem armazenamento: joga do mesmo jeito */ } } };

/** O nome do jogo mostra a ideia: metade lisa, metade em pixels. */
function letreiro(tela) {
  const x = tela.getContext('2d'); if (!x) return; const W = tela.width, H = tela.height, por = (c, k) => { c.save(); c.scale(k, k); c.font = '700 210px Bahnschrift, "DIN Alternate", "Roboto Condensed", "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = '#1b1833'; c.lineWidth = 30; c.strokeText('REVOADA', W / 2, H / 2 + 14); c.fillText('REVOADA', W / 2, H / 2 + 14); c.fillStyle = '#d8432f'; c.fillText('REVOADA', W / 2, H / 2 + 11); c.fillStyle = '#fff4d6'; c.fillText('REVOADA', W / 2, H / 2 + 1); c.restore(); };
  por(x, 1); const n = 10, m = tela.ownerDocument.createElement('canvas'); m.width = W / n; m.height = H / n; const y = m.getContext('2d'); por(y, 1 / n); const im = y.getImageData(0, 0, m.width, m.height), d = im.data, P = [[27, 24, 51], [216, 67, 47], [255, 244, 214]];
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) { d[i + 3] = 0; continue; } const c = P.reduce((a, b) => (Math.hypot(d[i] - a[0], d[i + 1] - a[1], d[i + 2] - a[2]) < Math.hypot(d[i] - b[0], d[i + 1] - b[1], d[i + 2] - b[2]) ? a : b)); d.set([...c, 255], i); }
  y.putImageData(im, 0, 0); x.clearRect(W / 2, 0, W / 2, H); x.imageSmoothingEnabled = false; x.drawImage(m, m.width / 2, 0, m.width / 2, m.height, W / 2, 0, W / 2, H);
}

export async function montar(doc, { gl } = {}) {
  const $ = (s) => doc.getElementById(s), janela = doc.defaultView, corpo = doc.body, tela = $('tela'); letreiro($('titulo'));
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const som = new Som(), contexto = gl || tela.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!contexto) throw new Error('sem WebGL 2');
  const jogo = new Jogo({ canvas: tela, gl: contexto, som }), entrada = new Entrada(doc, tela), casca = { jogo, entrada, som, estado: 'menu', erro: null };
  const toque = janela.matchMedia?.('(pointer: coarse)').matches; $('toque').hidden = !toque; $('h-penas').innerHTML = PENA.replace('COR', '#f6d270').repeat(MOV.investida.penas); $('b-pausa').innerHTML = svg(ICONE.pausa);
  const medir = () => jogo.vistas.tamanho(janela.innerWidth, janela.innerHeight, janela.devicePixelRatio || 1); janela.addEventListener('resize', medir); medir();
  const vista = (m) => { jogo.mudarVista(m); doc.querySelectorAll('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === m))); }; let escolhida = '3d';
  const escolher = (m) => { escolhida = m; vista(m); }, estado = (e) => { casca.estado = corpo.dataset.estado = e; $('hud').hidden = e === 'menu'; entrada.ativa = e === 'jogo'; entrada.soltar(); som.toca = e !== 'pausa'; };
  const cheia = $('b-tela'), raiz = doc.documentElement; if (raiz.requestFullscreen) { cheia.hidden = false; cheia.innerHTML = svg(ICONE.tela); cheia.addEventListener('click', () => { cheia.blur(); if (doc.fullscreenElement) doc.exitFullscreen(); else raiz.requestFullscreen().catch(() => {}); }); }
  const painel = (titulo, texto, botoes, placar) => {
    $('p-titulo').textContent = titulo; $('p-texto').textContent = texto; $('p-texto').hidden = !texto; $('p-teclas').hidden = !!placar; $('p-voltar').hidden = false; const p = $('p-placar'); p.hidden = !placar; p.replaceChildren(...(placar || []).map(([n, v]) => { const d = doc.createElement('div'), a = doc.createElement('dt'), b = doc.createElement('dd'); a.textContent = n; b.textContent = v; d.append(a, b); return d; }));
    $('p-botoes').replaceChildren(...botoes.map(([t, f], i) => { const b = doc.createElement('button'); b.textContent = t; if (!i) b.className = 'forte'; b.addEventListener('click', () => { som.ligar(); f(); }); return b; })); $('p-botoes').firstElementChild?.focus?.({ preventScroll: true });
  };
  const menu = () => { jogo.comecar('vitrine'); vista('dividido'); estado('menu'); const r = guarda.ler(); painel('', r ? `Seu melhor tempo: ${relogio(r)}` : 'O Tesourinha corta o vento. A fazenda acordou de mau humor.', [['Jogar', () => jogar('jornada')], ['Treino livre', () => jogar('treino')], ['Assistir ao piloto', () => jogar('jornada', true)]]); };
  const jogar = (m, sozinho = false) => { casca.modo = m; casca.sozinho = sozinho; jogo.comecar(m); casca.piloto = sozinho ? new Piloto(jogo) : null; vista(escolhida); estado('jogo'); }, voltar = () => estado('jogo');
  const confirmar = () => { if (casca.estado !== 'jogo') $('p-botoes').firstElementChild?.click(); };
  const pausar = () => { if (casca.parado) return undefined; if (casca.estado === 'pausa') return voltar(); if (casca.estado !== 'jogo') return undefined; estado('pausa'); return painel('Pausa', '', [['Continuar', voltar], ['Recomeçar', () => jogar(casca.modo, casca.sozinho)], ['Menu', menu]]); };
  const acabar = () => { const venceu = jogo.fim === 'vitoria', t = jogo.relogio, r = guarda.ler(), novo = venceu && !casca.sozinho && (!r || t < r); if (novo) guarda.por(Number(t.toFixed(1))); estado('fim'); painel(venceu ? 'A fazenda é sua' : 'O vento parou', novo ? 'Novo melhor tempo.' : venceu ? (r ? `Seu melhor tempo: ${relogio(r)}` : 'Agora é a sua vez.') : 'Saia das marcas vermelhas com a investida, ou use o rebote bem na hora do ataque.', [[casca.sozinho ? 'Jogar' : venceu ? 'Jogar de novo' : 'Tentar de novo', () => jogar('jornada')], ['Menu', menu]], [['Tempo', relogio(t)], ['Derrubados', String(jogo.abates)], ['Maior sequência', String(jogo.melhorCombo)]]); };
  const botaoSom = () => { $('b-som').innerHTML = svg(som.mudo ? ICONE.mudo : ICONE.som); $('b-som').setAttribute('aria-label', som.mudo ? 'Ligar o som' : 'Desligar o som'); }, alternarSom = () => { som.ligar(); guarda.por(som.alternar() ? 1 : 0, MUDO); botaoSom(); }; if (guarda.ler(MUDO)) som.alternar(); botaoSom();
  entrada.ao = { vista: () => { if (casca.estado !== 'menu') escolher(VISTAS[(VISTAS.indexOf(escolhida) + 1) % 3]); }, pausa: pausar, som: alternarSom, confirma: confirmar, inicio: () => (casca.estado === 'jogo' || casca.estado === 'pausa' ? pausar() : confirmar()) }; $('b-som').addEventListener('click', alternarSom); $('b-pausa').addEventListener('click', pausar); doc.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => { escolher(b.dataset.vista); b.blur(); })); doc.addEventListener('pointerdown', () => som.ligar(), { once: true }); doc.addEventListener('visibilitychange', () => { if (doc.hidden && casca.estado === 'jogo') pausar(); });

  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); casca.parado = true; estado('pausa'); painel('O vídeo parou', 'O navegador liberou a placa de vídeo.', [['Recarregar', () => janela.location.reload()]]); });

  const antes = {}, se = (k, v, f) => { if (antes[k] !== v) { antes[k] = v; f(v); } };
  const hud = () => {
    const h = jogo.heroi, carga = h.carga / HEROI.carga; se('vida', Math.round(h.vida), (v) => { $('h-vida').style.transform = `scaleX(${v / HEROI.vida})`; $('h-vida').className = v < 30 ? 'pouca' : ''; }); se('penas', h.penas, (v) => { [...$('h-penas').children].forEach((s, i) => s.querySelector('path').setAttribute('fill', i < v ? '#f6d270' : '#4a4570')); $('t-conta').textContent = v; });
    se('carga', Math.round(carga * 50), (v) => { $('h-carga').style.transform = `scaleX(${v / 50})`; for (const e of [$('h-carga').parentElement, doc.querySelector('.t-chamar')]) e.classList.toggle('cheia', v >= 50); }); se('obj', jogo.objetivo, (v) => { $('h-objetivo').textContent = v; }); se('combo', jogo.combo > 2 ? jogo.combo : 0, (v) => { $('h-combo').textContent = v ? `${v} golpes` : ''; });
    se('letreiro', jogo.letreiro, (v) => { $('h-letreiro').textContent = v; });
    for (const [n, r] of [['rebote', h.recRebote], ['rajada', h.recRajada]]) se(n, r <= 0, (v) => { for (const e of [$('h-' + n), doc.querySelector('.t-' + n)]) e.classList.toggle('pronto', v); });
    const c = jogo.chefe; se('chefe', c && c.vida > 0 ? Math.ceil(c.vida / c.cheia * 100) : 0, (v) => { $('h-chefe').hidden = !v; $('h-chefe').querySelector('i').style.transform = `scaleX(${v / 100})`; });
  };
  let ultimo = 0; const quadro = (agora) => {
    requestAnimationFrame(quadro); const real = Math.min(0.1, (agora - ultimo) / 1000 || 0.016); ultimo = agora;
    const lido = entrada.ler(); // sempre: é aqui que o controle pausa e confirma nos menus
    if (casca.estado !== 'pausa') { const cmd = casca.estado === 'menu' ? null : casca.piloto ? casca.piloto.comando() : lido, n = Math.max(1, Math.ceil(real / 0.0168)); for (let i = 0; i < n; i++) { jogo.atualizar(real / n, cmd || vitrine(jogo)); if (cmd) cmd.investir = cmd.chamar = cmd.rebater = cmd.rajada = false; } if (casca.estado === 'jogo' && jogo.fim && jogo.tFim > 2) acabar(); }
    som.passar(); hud(); if (casca.parado) return; jogo.desenhar(); if (!gl) jogo.vistas.regular(real * 1000);
  };
  menu(); requestAnimationFrame(quadro); return casca;
}

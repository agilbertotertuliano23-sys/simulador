// Controles de celular: alavanca à esquerda, botões em arco à direita, arrastar para mirar ou olhar. O que cada jogo tem está em jogos/<jogo>/toque.js.
import { dispor } from './disposicao.js';
import { icone } from './icones.js';

const cria = (tag, classe, html = '') => { const e = document.createElement(tag); e.className = classe; e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
const curva = (v) => { const m = Math.min(1, Math.hypot(v.x, v.y)); if (m < 0.09) return { x: 0, y: 0 }; const k = ((m - 0.09) / 0.91) ** 1.25 / Math.hypot(v.x, v.y); return { x: v.x * k, y: v.y * k }; }; // centro morto e começo suave: dá para corrigir de leve

export function criarToque(def, entrada, hud) {
  const t = def.toque || {}, e = entrada.toque, obj = cria('div', ''); obj.id = 'toque'; const soltos = [], pecas = [], raiz = document.documentElement; let d = null, tique = 0;
  const ouvir = (no, desce, move, sobe) => { let id = null; const fim = () => { if (id === null) return; id = null; sobe(); }; no.addEventListener('pointerdown', (ev) => { if (id !== null) return; ev.preventDefault?.(); id = ev.pointerId; try { no.setPointerCapture?.(id); } catch { /* o dedo já saiu */ } desce(ev); }); no.addEventListener('pointermove', (ev) => { if (ev.pointerId === id) move(ev); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) no.addEventListener(n, (ev) => { if (ev.pointerId === id) fim(); }); no.addEventListener('contextmenu', (ev) => ev.preventDefault()); soltos.push(fim); };
  const treme = () => { try { globalThis.navigator?.vibrate?.(8); } catch { /* sem vibração */ } };

  // alavancas: nascem onde o dedo encosta e voltam para o lugar
  function alavanca(q, lado, ex, ey) {
    const area = cria('div', `area ${lado}`), base = cria('i', 'base', `<u class="c">${q.cima || ''}</u><u class="b">${q.baixo || ''}</u><u class="l">${q.lado || ''}</u><i class="pino"></i>`), pino = base.lastElementChild; let x0 = 0, y0 = 0; area.append(base); obj.append(area);
    const mover = (ev) => { const r = d[lado].r, v = { x: (ev.clientX - x0) / r, y: (ev.clientY - y0) / r }, m = Math.max(1, Math.hypot(v.x, v.y)); v.x /= m; v.y /= m; const c = curva(v); e[ex] = c.x; e[ey] = -c.y; pino.style.transform = `translate(${(v.x * r * 0.72).toFixed(1)}px, ${(v.y * r * 0.72).toFixed(1)}px)`; };
    ouvir(area, (ev) => { x0 = ev.clientX; y0 = ev.clientY; base.style.left = `${x0}px`; base.style.top = `${y0}px`; base.classList.add('ativa'); mover(ev); }, mover, () => { e[ex] = e[ey] = 0; base.classList.remove('ativa'); pino.style.transform = ''; base.style.left = base.style.top = ''; });
    pecas.push({ no: area, q, por(s) { const c = s[lado]; base.style.setProperty('--x', `${c.x}px`); base.style.setProperty('--y', `${c.y}px`); base.style.setProperty('--r', `${c.r}px`); } });
  }
  // arrastar: mira livre (vira movimento de mouse) ou olhar em volta enquanto segura
  const mirar = (no, desce = () => {}, sobe = () => {}) => { let x = 0, y = 0; ouvir(no, (ev) => { x = ev.clientX; y = ev.clientY; e.mira++; desce(ev); }, (ev) => { entrada.mouse.x += (ev.clientX - x) * 1.75; entrada.mouse.y += (ev.clientY - y) * 1.75; x = ev.clientX; y = ev.clientY; }, () => { e.mira = Math.max(0, e.mira - 1); sobe(); }); };
  if (t.mira) { const no = cria('div', 'area direita'); obj.append(no); mirar(no); }
  else if (t.olhar) { const no = cria('div', 'area direita'); let x = 0; obj.append(no); ouvir(no, (ev) => { x = ev.clientX; }, (ev) => { e.x2 = Math.max(-1, Math.min(1, (ev.clientX - x) / 120)); }, () => { e.x2 = 0; }); }
  if (t.esquerda) alavanca(t.esquerda, 'esquerda', 'x', 'y'); if (t.direita) alavanca(t.direita, 'direita', 'x2', 'y2');

  function botao(q, grupo, i) {
    const no = cria('button', `${grupo}${q.vaga === 'A' ? ' principal' : ''}`, `${q.numero ? `<b>${q.numero}</b>` : icone(q.icone)}${grupo === 'apoio' ? '' : `<span>${q.nome}</span>`}`); no.setAttribute('aria-label', q.nome); obj.append(no);
    const desce = () => { treme(); no.classList.add('ativo'); entrada.pressionar(q.tecla, true); }, sobe = () => { no.classList.remove('ativo'); entrada.pressionar(q.tecla, false); }; if (q.mira) mirar(no, desce, sobe); else ouvir(no, desce, () => {}, sobe);
    pecas.push({ no, q, por(s) { const c = s[grupo][i]; no.style.cssText = `left:${(c.x - c.r).toFixed(1)}px;top:${(c.y - c.r).toFixed(1)}px;width:${(c.r * 2).toFixed(1)}px;height:${(c.r * 2).toFixed(1)}px`; } });
  }
  for (const g of ['botoes', 'apoio', 'faixa']) (t[g] || []).forEach((q, i) => botao(q, g, i));

  // medidas: o recorte da tela vem do próprio navegador, por uma peça invisível
  const sonda = cria('div', 'sonda'); obj.append(sonda); const tem = { mapa: !!hud.querySelector('.h-mapa'), linhas: Math.max(...['.h-topo-e', '.h-topo-d'].map((s) => hud.querySelectorAll(`${s} > span, ${s} > i, ${s} > em`).length)), barras: hud.querySelectorAll('.h-casco .barra, .h-baixo-e .barra, .h-baixo-e > b').length + (hud.querySelector('.h-baixo-e br') ? 1 : 0), largo: !!hud.querySelector('.h-baixo-e b, .h-baixo-e small [data-h]'), feito: !!hud.querySelector('.h-feito') };
  function medir() {
    const c = getComputedStyle(sonda), n = (k) => parseFloat(c[k]) || 0; d = dispor({ W: innerWidth, H: innerHeight, seg: { c: n('paddingTop'), d: n('paddingRight'), b: n('paddingBottom'), e: n('paddingLeft') }, t, tem });
    for (const p of pecas) p.por(d); const pinta = (k, v) => raiz.style.setProperty(k, `${v.toFixed(1)}px`); for (const [k, v] of Object.entries(d.letra)) pinta(`--l-${k}`, v); for (const [z, q] of Object.entries(d.zonas)) for (const [k, v] of Object.entries(q)) if (typeof v === 'number') pinta(`--${z}-${k}`, v);
    pinta('--pausa-x', d.pausa.x - d.pausa.r); pinta('--pausa-y', d.pausa.y - d.pausa.r); document.body.dataset.placar = d.zonas.vel.lado; document.body.dataset.deitado = d.deitado ? '1' : '0';
  }
  const ligar = () => { document.body.dataset.toque = '1'; medir(); }; if (globalThis.matchMedia?.('(pointer: coarse)').matches) ligar(); else window.addEventListener('touchstart', ligar, { once: true, passive: true });
  window.addEventListener('resize', () => { if (document.body.dataset.toque) medir(); });

  return {
    obj, limpar() { soltos.forEach((f) => f()); Object.assign(e, { x: 0, y: 0, x2: 0, y2: 0, mira: 0 }); e.b.clear(); }, get medidas() { return d; }, tem,
    /** Acende e esconde botões conforme o estado do jogo. */
    pintar(h) { if (!document.body.dataset.toque || tique++ % 3) return; for (const { no, q } of pecas) { if (q.so) no.hidden = !q.so(h); if (q.aceso) no.classList.toggle('aceso', !!q.aceso(h)); } },
    /** Nos primeiros segundos os rótulos da alavanca aparecem. */
    ensinar() { obj.classList.remove('ensina'); void obj.offsetWidth; obj.classList.add('ensina'); },
    /** A lista de gestos que entra no menu no lugar das teclas. */
    guia() { const linha = (i, n, f) => `<div><dt>${icone(i)}<b>${n}</b></dt><dd>${f}</dd></div>`, vistos = new Set(), l = []; if (t.esquerda) l.push(linha('alavanca', 'Polegar esquerdo', t.esquerda.faz)); if (t.direita) l.push(linha('alavanca', 'Polegar direito', t.direita.faz)); if (t.mira) l.push(linha('arrasta', 'Arrastar à direita', 'mirar')); else if (t.olhar) l.push(linha('arrasta', 'Arrastar à direita', 'olhar em volta')); for (const q of [...(t.botoes || []), ...(t.apoio || [])]) { if (!q.faz || vistos.has(q.nome)) continue; vistos.add(q.nome); l.push(linha(q.icone, q.nome, q.faz)); } if (t.faixaFaz) l.push(linha(t.faixa[0].icone || 'modo', t.faixaFaz[0], t.faixaFaz[1])); return `<dl class="gestos">${l.join('')}</dl>`; },
  };
}

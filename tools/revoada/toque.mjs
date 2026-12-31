// node tools/revoada/toque.mjs [foto] — lê o estilo.css, posiciona alavanca, botões e HUD em 14 telas de celular e tablet e procura sobreposição. Com "foto", desenha a prévia em pé e deitado.
import fs from 'node:fs'; import path from 'node:path'; import { RAIZ, abrir, createCanvas, gravar } from './ambiente.mjs';
const css = fs.readFileSync(path.join(RAIZ, 'jogos/revoada/estilo.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), regras = [];
{ let i = 0, media = ''; while (i < css.length) { const a = css.indexOf('{', i), f = css.indexOf('}', i); if (f >= 0 && (a < 0 || f < a)) { media = ''; i = f + 1; continue; } if (a < 0) break; const s = css.slice(i, a).trim(); if (s.startsWith('@media')) { media = s.slice(6); i = a + 1; continue; } const e = css.indexOf('}', a); regras.push({ media, s, d: css.slice(a + 1, e) }); i = e + 1; } }
const TELAS = [[320, 568], [360, 640], [360, 800], [390, 844, 47, 34], [412, 915], [430, 932, 59, 34], [568, 320], [640, 360], [800, 360], [844, 390, 0, 21, 47], [932, 430, 0, 21, 59], [915, 412], [768, 1024], [1180, 820]];
const regua = createCanvas(10, 10).getContext('2d'), largo = (t, px) => { regua.font = `600 ${px}px "Arial Narrow", Arial`; return regua.measureText(t).width; };
let falhas = 0; const ok = (c, t) => { if (!c) falhas++; console.log(`${c ? 'ok   ' : 'FALHA'} ${t}`); };

function posicoes([W, H, topo = 0, pe = 0, lado = 0]) {
  const vale = (m) => !m || m.split(',').some((q) => q.split('and').every((c) => { const [, k, v] = c.match(/\(([\w-]+):\s*([\w]+)/); return k === 'pointer' ? v === 'coarse' : k === 'max-width' ? W <= parseInt(v, 10) : k === 'min-height' ? H >= parseInt(v, 10) : H <= parseInt(v, 10); }));
  const pega = (...ss) => { const o = {}; for (const r of regras) if (ss.includes(r.s) && vale(r.media)) for (const d of r.d.split(';')) { const k = d.indexOf(':'); if (k > 0) o[d.slice(0, k).trim()] = d.slice(k + 1).trim(); } return o; };
  const num = (v, o = {}) => { const e = v.replace(/var\((--\w+)\)/g, (_, n) => o[n]).replace(/env\(safe-area-inset-(\w+)\)/g, (_, n) => ({ top: topo, bottom: pe, left: lado, right: lado })[n]).replace(/([\d.]+)vw/g, (_, n) => n * W / 100).replace(/px/g, '').replace(/calc/g, '').replace(/\b(min|max)\(/g, 'Math.$1('); return Function(`return ${e}`)(); };
  const r = {}, a = pega('#alavanca'); r.alavanca = { x: num(a.left, a), w: num(a.width, a) }; r.alavanca.h = r.alavanca.w; r.alavanca.y = H - num(a.bottom, a) - r.alavanca.h;
  for (const [n, t] of [['golpe', 'Golpe'], ['investida', 'Investida'], ['chamar', 'Revoada'], ['rebote', 'Rebote'], ['rajada', 'Rajada']]) { const b = pega('#toque button', `#toque .t-${n}`), w = num(b.width, b); r[n] = { x: W - num(b.right, b) - w, y: H - num(b.bottom, b) - w, w, h: w, t, px: parseInt(b['font-size'], 10), redondo: true }; }
  r.alavanca.redondo = true; const n = pega('#vistas'), nb = pega('#vistas button'), px = parseInt(nb['font-size'] || 16, 10), folga = 2 * parseInt(nb.padding.split(' ')[1], 10), min = parseInt(nb['min-width'], 10), nw = ['3D', 'Pixels', 'Os dois'].reduce((s, t) => s + Math.max(min, largo(t, px) + folga), 0) + 3 * min + 16; r.vistas = { x: W - num(n.right) - nw, y: num(n.top), w: nw, h: 42 };
  const v = pega('.vida'), hud = Math.max(14, topo); r.vida = { x: Math.max(16, lado), y: hud + num(v['margin-top'] || '0px'), w: Math.max(num(v.width), 124), h: 76 };
  const o = pega('#h-objetivo'), max = num(o['max-width']), frase = 'Derrube a Dona Moenda: o rebote devolve as sementes', opx = parseInt(o['font-size'] || 16, 10), lw = largo(frase, opx) + 28, ow = Math.min(max, lw); r.objetivo = { x: o.transform === 'none' ? W - num(o.right) - ow : (W - ow) / 2, y: num(o.top), w: ow, h: 12 + Math.ceil(lw / Math.max(40, max - 28) * 1.1) * opx * 1.4 };
  const c = pega('#h-chefe'), livre = c.transform === 'none'; r.chefe = livre ? { x: num(c.left), w: W - num(c.right) - num(c.left) } : { w: num(c.width), x: (W - num(c.width)) / 2 }; r.chefe.h = 40; r.chefe.y = H - num(c.bottom) - 40; return r;
}
const bate = (a, b) => { // dois círculos, dois retângulos ou um de cada
  if (a.redondo && b.redondo) return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) < (a.w + b.w) / 2 + 3; if (b.redondo) return bate(b, a);
  if (!a.redondo) return a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3; const cx = a.x + a.w / 2, cy = a.y + a.h / 2; return Math.hypot(cx - Math.max(b.x, Math.min(cx, b.x + b.w)), cy - Math.max(b.y, Math.min(cy, b.y + b.h))) < a.w / 2 + 3;
};
for (const t of TELAS) { const [W, H] = t, r = posicoes(t), n = Object.keys(r), ruins = []; n.forEach((a, i) => { const q = r[a]; if (q.x < 0 || q.y < 0 || q.x + q.w > W || q.y + q.h > H) ruins.push(`${a} sai da tela`); for (const b of n.slice(i + 1)) if (bate(q, r[b])) ruins.push(`${a} × ${b}`); }); ok(!ruins.length, `${W}×${H} ${ruins.join(', ')}`); }

if (process.argv[2] === 'foto') {
  const { Jogo } = await import('../../jogos/revoada/jogo.js'), mudo = new Proxy({}, { get: () => () => {} });
  for (const [t, nome, vista] of [[TELAS[3], 'pe', '3d'], [TELAS[9], 'deitado', 'dividido']]) {
    const [W, H] = t, { gl, canvas, tela, esperar } = abrir(W, H), j = new Jogo({ canvas, gl, som: mudo }); j.vistas.escala = 1; j.vistas.tamanho(W, H, 1); j.mudarVista(vista); j.comecar('treino'); Object.assign(j.heroi, { x: 0, z: -70 }); j.chefe = j.nascer('m', 0, -76); for (let i = 0; i < 66; i++) j.atualizar(1 / 60, { x: 0, z: 0, rajada: i === 48 }); j.desenhar(); esperar();
    const c = tela(), x = c.getContext('2d'), r = posicoes(t); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [n, q] of Object.entries(r)) { x.beginPath(); if (q.redondo) x.arc(q.x + q.w / 2, q.y + q.h / 2, q.w / 2 - 2, 0, 7); else x.rect(q.x, q.y, q.w, q.h); x.fillStyle = n === 'golpe' ? '#d8432f' : n === 'objetivo' ? '#fff4d6' : n === 'alavanca' ? '#1b183355' : '#1b1833'; x.fill(); if (q.redondo) { x.lineWidth = 4; x.strokeStyle = n === 'alavanca' ? '#f6d270' : '#fff4d6'; x.stroke(); } x.fillStyle = n === 'objetivo' ? '#1b1833' : '#fff4d6'; x.font = `700 ${q.px || 13}px Bahnschrift`; x.fillText(q.t || n, q.x + q.w / 2, q.y + q.h / 2, q.w - 8); }
    console.log(gravar(c, `toque-${nome}.jpg`));
  }
}
console.log(falhas ? `${falhas} falha(s)` : 'toque aprovado'); process.exit(falhas ? 1 : 0);

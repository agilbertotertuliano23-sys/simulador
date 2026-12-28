// Onde fica cada coisa na tela do celular. Conta pura, sem página: a mesma função serve ao jogo e ao teste que procura sobreposição.
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), GRAU = Math.PI / 180;
const ANGULO = { B0: 0, B1: 45, B2: 90, C0: 0, C1: 22.5, C2: 45, C3: 67.5, C4: 90 }; // vagas em arco em volta do botão principal (A)
export const APOIO = 22; // raio dos botões de apoio: 44 px é o mínimo confortável para o dedo

/**
 * W, H: tela. seg: margens do recorte (c, d, b, e). t: controles do jogo (def.toque). tem: { mapa, linhas, barras, feito } do HUD.
 * Devolve centros e raios dos controles e, em zonas, as medidas que o css/toque.css usa.
 */
export function dispor({ W, H, seg = { c: 0, d: 0, b: 0, e: 0 }, t, tem = {} }) {
  const deitado = W > H, u = lim((deitado ? H : W) / 390, 0.84, 1.16), m = deitado ? 10 : 12, E = seg.e + m, D = W - seg.d - m, T = seg.c + m, B = H - seg.b - m;
  const R = 58 * u, esq = { x: E + 6 * u + R, y: B - 6 * u - R, r: R }, rA = (t.direita ? 58 : 44) * u, O = { x: D - 4 * u - rA, y: B - 4 * u - rA, r: rA };
  const vaga = (v, grande) => {
    if (v === 'A') return { ...O }; if (v === 'L0') return { x: esq.x, y: esq.y - R - 44 * u, r: 28 * u };
    const perto = rA + 53 * u, longe = perto + 70 * u, a = ANGULO[v] * GRAU, q = v[0] === 'B' ? perto + (grande ? 5 * u : 0) : longe; return { x: O.x - Math.cos(a) * q, y: O.y - Math.sin(a) * q, r: (v[0] === 'C' ? 27 : grande ? 37 : 31) * u };
  };
  const botoes = (t.botoes || []).map((b) => vaga(b.vaga, b.grande)), dir = t.direita ? O : null;
  const todos = [...botoes, ...(dir ? [dir] : [])], topo = Math.min(esq.y - R, ...todos.map((b) => b.y - b.r)), arcoE = Math.min(W, ...todos.filter((b) => b.x > W / 2).map((b) => b.x - b.r)), letra = { titulo: 21 * u, texto: 14.5 * u, miudo: Math.max(11.5, 12 * u), numero: 40 * u, aviso: 19 * u, ganho: 25 * u };
  const linha2 = T + letra.titulo + (tem.linhas || 1) * letra.texto * 1.3 + (tem.feito && !deitado ? 16 : 0) + 8, mapa = tem.mapa ? (deitado || H < 640 ? 70 : 84) : 0;
  const apoio = (t.apoio || []).map((_, i) => (deitado ? { x: D - 44 - 10 - APOIO - i * 52, y: T + APOIO, r: APOIO } : { x: D - APOIO, y: linha2 + 96 * u + APOIO + i * 52, r: APOIO }));
  const n = (t.faixa || []).length, rF = Math.max(22, 25 * u), ao = deitado && !t.faixaSozinha, livreE = ao ? esq.x + R + 8 : E, livreD = ao ? arcoE - 8 : D, cabem = Math.max(1, Math.floor((livreD - livreE + 4) / 48)), filas = Math.ceil(n / cabem), porFila = Math.ceil(n / Math.max(1, filas)), passo = porFila > 1 ? Math.min(2 * rF + 10, (livreD - livreE - 2 * rF) / (porFila - 1)) : 0, rf = Math.max(22, Math.min(rF, passo ? passo / 2 - 2 : rF)), meio = (livreE + livreD) / 2;
  const faixa = (t.faixa || []).map((_, i) => { const f = Math.floor(i / porFila), nf = Math.min(porFila, n - f * porFila); return { x: meio + (i % porFila - (nf - 1) / 2) * passo, y: (deitado || t.faixaSozinha ? B - rf : topo - 12 - rf) - (filas - 1 - f) * (2 * rf + 6), r: rf }; }); // não coube numa fila, vira duas
  const barW = deitado ? 92 : 96, barL = tem.largo ? 150 * u : barW, barX = deitado && mapa ? E + mapa + 10 : E, barY = deitado || !mapa ? linha2 : linha2 + mapa + 8, barH = (tem.barras || 0) * (letra.miudo * 1.45 + 11), esquerdaFim = Math.max(mapa ? E + mapa : 0, tem.barras ? barX + barL : 0);
  const avisoY = deitado ? Math.max(T + 62 * u, 70) : Math.max(barY + barH, linha2 + 62) + 12, avisoW = deitado ? lim(W - 2 * (Math.max(esquerdaFim, W - D) + 12), 170, 460) : W - 2 * (m + 2 * APOIO + 10);
  const velX = deitado ? lim(W / 2, esq.x + R + 60, Math.max(esq.x + R + 60, arcoE - 60)) : 0;
  return {
    deitado, u, letra, esquerda: esq, direita: dir, botoes, apoio, faixa, pausa: { x: D - APOIO, y: T + APOIO, r: APOIO }, topo,
    zonas: {
      topoE: { x: E, y: T }, topoD: { d: W - D + 44 + 10 + (deitado ? apoio.length * 52 : 0), y: T, w: deitado ? Math.max(90, D - 54 - apoio.length * 52 - W / 2 - 46) : W * 0.42 }, guia: { y: deitado ? T : linha2, w: deitado ? Math.min(220, W * 0.3) : W - 2 * (E + (mapa || 70) + 28) },
      mapa: { x: E, y: linha2, w: mapa }, barras: { x: barX, y: barY, w: barW }, vel: n && deitado ? { d: W - D, y: Math.max(linha2, T + 50), lado: 'topo' } : !deitado ? { d: W - D, y: Math.max(linha2, T + 50), lado: 'topo' } : t.placar === 'arco' ? { d: W - arcoE + 14, b: H - B, lado: 'arco' } : { x: velX, b: H - B, lado: 'meio' },
      aviso: { y: avisoY, w: avisoW }, ganho: { y: avisoY + 66 * u }, folego: { b: deitado ? H - B + 60 * u : H - topo + 14 },
    },
  };
}

// Mouse que olha: prende o ponteiro na tela do jogo e entrega o movimento à Entrada. Sem captura, arrastar também olha.
export function criarPonteiro(canvas, entrada, { aoSoltar = () => {}, jogando = () => true } = {}) {
  let arrasta = false; const preso = () => document.pointerLockElement === canvas, tecla = (e) => `Mouse${e.button}`;
  const prender = () => { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* o navegador recusou: segue arrastando */ } }, soltar = () => { if (preso()) document.exitPointerLock?.(); };
  canvas.addEventListener('mousedown', (e) => { if (!jogando()) return; if (!preso()) { prender(); arrasta = true; } if (!entrada.teclas.has(tecla(e))) entrada.novas.add(tecla(e)); entrada.teclas.add(tecla(e)); });
  window.addEventListener('mouseup', (e) => { arrasta = false; entrada.teclas.delete(tecla(e)); }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mousemove', (e) => { if (!jogando() || !(preso() || arrasta)) return; entrada.mouse.x += Math.max(-300, Math.min(300, e.movementX || 0)); entrada.mouse.y += Math.max(-300, Math.min(300, e.movementY || 0)); });
  let tRoda = -1e9; canvas.addEventListener('wheel', (e) => { if (!jogando() || !e.deltaY || performance.now() - tRoda < 220) return; tRoda = performance.now(); entrada.novas.add(e.deltaY < 0 ? 'RodaCima' : 'RodaBaixo'); }, { passive: true }); // um passo por giro
  document.addEventListener('pointerlockchange', () => { if (!preso() && jogando()) aoSoltar(); }); return { prender, soltar, get preso() { return preso(); } };
}

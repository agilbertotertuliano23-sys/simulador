// Entrada unificada: teclado, controle (gamepad) e toque. Os jogos só leem eixos e botões.
const zona = (v, z = 0.14) => (Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z));

export class Entrada {
  constructor(alvo) {
    this.teclas = new Set(); this.novas = new Set(); this.toque = { x: 0, y: 0, x2: 0, y2: 0, mira: 0, b: new Set() }; this.mouse = { x: 0, y: 0 }; this.pad = null; this.antesPad = [];
    if (!alvo) return;
    alvo.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!this.teclas.has(e.code)) this.novas.add(e.code);
      this.teclas.add(e.code);
      if (/^(Arrow|Space)/.test(e.code) && !/^(BUTTON|INPUT|A)$/.test(e.target.tagName)) e.preventDefault();
    });
    alvo.addEventListener('keyup', (e) => this.teclas.delete(e.code));
    alvo.addEventListener('blur', () => this.teclas.clear());
  }
  tem(...c) { return c.some((k) => this.teclas.has(k) || this.toque.b.has(k)); }
  /** Verdadeiro só no quadro em que a tecla desceu. */
  apertou(...c) { return c.some((k) => this.novas.has(k)); }
  eixo(menos, mais) { return (this.tem(...mais) ? 1 : 0) - (this.tem(...menos) ? 1 : 0); }
  get x() { return this._m(this.eixo(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']), this.toque.x, 0); }
  /** Positivo = para cima/frente. */
  get y() { return this._m(this.eixo(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']), this.toque.y, 1, -1); }
  _m(tecla, toque, i, s = 1) { const p = this.pad ? zona(this.pad.axes[i] || 0) * s : 0; return Math.max(-1, Math.min(1, tecla + toque + p)); }
  /** Olhar em volta: alavanca direita do controle ou arrastar no toque. */
  get olhar() { return Math.max(-1, Math.min(1, this.eixoPad(2) + this.toque.x2)); }
  /** Verdadeiro quando se joga com os dedos: os avisos falam dos botões da tela, não das teclas. */
  get dedo() { return globalThis.document?.body?.dataset?.toque !== undefined; }
  eixoPad(i) { return this.pad ? zona(this.pad.axes[i] || 0) : 0; }
  /** Treme o controle (e o celular, no toque). */
  vibrar(forte, fraco, ms) { try { this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: forte, weakMagnitude: fraco })?.catch?.(() => {}); if (this.dedo) globalThis.navigator?.vibrate?.(ms); } catch { /* sem vibração */ } }
  botaoPad(i) { return this.pad?.buttons[i]?.value || 0; }
  lerPad(mapa = {}) {
    this.pad = globalThis.navigator?.getGamepads ? [...navigator.getGamepads()].find(Boolean) || null : null;
    if (!this.pad) return;
    this.pad.buttons.forEach((b, i) => { if (b.pressed && !this.antesPad[i] && mapa[i]) this.novas.add(mapa[i]); this.antesPad[i] = b.pressed; });
  }
  fimDoQuadro() { this.novas.clear(); this.mouse.x = this.mouse.y = 0; }
  limpar() { this.teclas.clear(); this.novas.clear(); this.mouse.x = this.mouse.y = 0; }
  pressionar(codigo, sim) { if (sim) { this.toque.b.add(codigo); this.novas.add(codigo); } else this.toque.b.delete(codigo); }
}

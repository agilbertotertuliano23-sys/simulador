// Teclado, mouse, controle e toque viram o mesmo comando: { x, z, investir, bater, chamar, rebater, rajada }.
const TECLAS = { KeyW: 'cima', ArrowUp: 'cima', KeyS: 'baixo', ArrowDown: 'baixo', KeyA: 'esq', ArrowLeft: 'esq', KeyD: 'dir', ArrowRight: 'dir', KeyJ: 'bater', KeyX: 'bater', Space: 'investir', KeyK: 'investir', ShiftLeft: 'investir', KeyE: 'chamar', KeyL: 'chamar', KeyF: 'rebater', KeyC: 'rebater', KeyR: 'rajada', KeyV: 'rajada' };
const AVULSAS = { KeyQ: 'vista', KeyP: 'pausa', Escape: 'pausa', KeyM: 'som' };

export class Entrada {
  constructor(doc, alvo) {
    this.preso = new Set(); this.pulso = {}; this.eixo = { x: 0, z: 0 }; this.ao = {}; this.ativa = false; this.doc = doc;
    doc.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const a = AVULSAS[e.code]; if (a && !e.repeat) { this.ao[a]?.(); if (this.ativa) e.preventDefault(); return; } const n = TECLAS[e.code]; if (!n || !this.ativa) return; e.preventDefault(); if (!e.repeat) this.pulso[n] = true; this.preso.add(n); });
    doc.addEventListener('keyup', (e) => { const n = TECLAS[e.code]; if (n) this.preso.delete(n); }); doc.defaultView?.addEventListener('blur', () => this.soltar());
    alvo.addEventListener('pointerdown', (e) => { if (!this.ativa || e.pointerType === 'touch') return; if (e.button === 0) this.pulso.bater = true; if (e.button === 2) this.pulso.investir = true; if (e.button === 1) { this.pulso.rebater = true; e.preventDefault(); } }); alvo.addEventListener('contextmenu', (e) => e.preventDefault());
    this.toque();
  }
  toque() {
    const doc = this.doc, zona = doc.getElementById('alavanca'), pino = zona?.firstElementChild; if (!zona) return; let id = null, cx = 0, cy = 0;
    const mover = (e) => { const R = 52, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R); this.eixo = { x: dx / d * k, z: dy / d * k }; pino.style.transform = `translate(${dx / d * k * R}px, ${dy / d * k * R}px)`; };
    zona.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; zona.setPointerCapture?.(id); const r = zona.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; mover(e); e.preventDefault(); });
    zona.addEventListener('pointermove', (e) => { if (e.pointerId === id) mover(e); }); const fim = (e) => { if (e.pointerId !== id) return; id = null; this.eixo = { x: 0, z: 0 }; pino.style.transform = ''; }; zona.addEventListener('pointerup', fim); zona.addEventListener('pointercancel', fim);
    doc.querySelectorAll('[data-toque]').forEach((b) => b.addEventListener('pointerdown', (e) => { this.pulso[b.dataset.toque] = true; e.preventDefault(); }));
  }
  soltar() { this.preso.clear(); this.pulso = {}; this.eixo = { x: 0, z: 0 }; }
  ler() {
    const valia = this.ativa, p = this.preso, c = { x: (p.has('dir') ? 1 : 0) - (p.has('esq') ? 1 : 0) + this.eixo.x, z: (p.has('baixo') ? 1 : 0) - (p.has('cima') ? 1 : 0) + this.eixo.z, bater: !!this.pulso.bater || p.has('bater'), investir: !!this.pulso.investir, chamar: !!this.pulso.chamar, rebater: !!this.pulso.rebater, rajada: !!this.pulso.rajada }; this.pulso = {};
    const g = globalThis.navigator?.getGamepads?.()?.[0];
    if (g) { const z = (v) => (Math.abs(v) > 0.18 ? v : 0), b = (i) => !!g.buttons[i]?.pressed; c.x += z(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); c.z += z(g.axes[1] || 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0); const n = { bater: b(2) || b(7), investir: b(0) || b(5), chamar: b(3), rebater: b(1), rajada: b(4) || b(6), vista: b(8), inicio: b(9), confirma: b(0) }, a = this.antes || {}; c.bater ||= n.bater; for (const k of ['investir', 'chamar', 'rebater', 'rajada']) if (n[k] && !a[k]) c[k] = true; for (const k of ['vista', 'inicio', 'confirma']) if (n[k] && !a[k] && (k !== 'confirma' || !this.ativa)) this.ao[k]?.(); this.antes = n; }
    if (!valia) c.bater = c.investir = c.chamar = c.rebater = c.rajada = false; // o botão que começou a partida não vira golpe
    return c;
  }
}

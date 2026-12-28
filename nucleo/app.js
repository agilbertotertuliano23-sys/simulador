// Aplicação 3D: renderizador, laço de quadros, resolução adaptável e pós-processamento.
import * as T from 'three';
import { Pos } from './pos.js';
import { texturasRuido } from './ruido.js';

const DEGRAUS = [0.5, 0.58, 0.67, 0.75, 0.85, 1];

export class App {
  constructor({ canvas, gl = null, fov = 60, perto = 0.1, longe = 4000, amostras = 4, emPe = true }) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, context: gl || undefined, antialias: false, stencil: false, powerPreference: 'high-performance' });
    this.r.toneMapping = T.NoToneMapping;
    this.cena = new T.Scene();
    this.camera = new T.PerspectiveCamera(fov, 16 / 9, perto, longe);
    this.pos = new Pos(this.r, amostras);
    this.ruido = texturasRuido(this.r);
    this.emPe = emPe; this.t = 0;
    this.ritmo = 1;          // câmera lenta: 0..1
    this.pausado = true;
    this.degrau = DEGRAUS.length - 1;
    this.qualidade = 'auto'; // auto | maxima
    this.antesDeDesenhar = [];
    this.atualizar = () => {}; this.aCadaQuadro = () => {}; this.sujo = true;
    this._media = 16; this._espera = 1200; this._teto = DEGRAUS.length - 1; this._folga = 0;
  }

  tamanho(w, h, dpr = 1) {
    this.larg = w; this.alt = h; this.dpr = Math.min(dpr, 1.5);
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round(w * this.dpr), Math.round(h * this.dpr), false);
    this.camera.aspect = w / h; if (this.emPe) this.camera.zoom = Math.min(1, (w / h / 1.15) ** 0.6); // celular em pé: abre a lente para não perder os lados
    this.camera.updateProjectionMatrix();
    this._redimensionar();
  }
  _redimensionar() {
    const e = this.qualidade === 'maxima' ? 1 : DEGRAUS[this.degrau];
    this.pos.tamanho(Math.round(this.larg * this.dpr * e), Math.round(this.alt * this.dpr * e)); this.pos.u.uNitidez.value = e < 0.95 ? 0.55 : 0; this.sujo = true;
  }

  /** Só mexe na resolução depois de ~1 s estável fora da meta, para não ficar oscilando. */
  _adaptar(ms) {
    if (this.qualidade !== 'auto') return;
    this._media += (Math.min(ms, 80) - this._media) * 0.06;
    this._espera -= ms;
    if (this._espera > 0) return;
    this._folga -= ms;
    if (this._media > 20 && this.degrau > 0) { this._teto = Math.max(0, this.degrau - 1); this._folga = 25000; this.degrau -= this._media > 38 && this.degrau > 1 ? 2 : 1; this._redimensionar(); this._espera = 900; this._media = 17; }
    else if (this._media < 17.4 && this.degrau < DEGRAUS.length - 1 && (this.degrau < this._teto || this._folga < 0)) { this.degrau++; this._teto = Math.max(this._teto, this.degrau); this._redimensionar(); this._espera = 5000; }
  }
  /** 'auto' ajusta a nitidez para manter a fluidez; 'maxima' fixa em 100%. */
  mudarQualidade(q) { this.qualidade = q; this._espera = 600; this._media = 17; this._redimensionar(); }

  passo(dt) {
    const d = dt * this.ritmo;
    this.t += d;
    this.atualizar(d, this.t, dt);
  }
  desenhar() {
    for (const f of this.antesDeDesenhar) f(this.t);
    this.pos.desenhar(this.cena, this.camera, this.t);
  }
  iniciar() {
    let antes = performance.now();
    const quadro = (agora) => {
      this._id = requestAnimationFrame(quadro);
      const ms = agora - antes; antes = agora;
      this.aCadaQuadro();
      if (!this.pausado) { this.passo(Math.min(ms / 1000, 0.05)); this._adaptar(ms); } else if (!this.sujo) return; // em pausa a imagem fica parada e a placa descansa
      this.sujo = false; this.desenhar();
    };
    this._id = requestAnimationFrame(quadro);
  }
}

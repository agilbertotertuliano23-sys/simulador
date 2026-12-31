// A fenda no mar: caminho, chão e largura do corredor. A mesma conta aqui e no sombreador, para a água encostar onde a física diz.
import { limitar, seguir, suave } from '../../nucleo/util.js';

export const NIVEL = 28, CHEGADA = 1252, LARG = 8.6;
/** Centro do caminho em função da distância andada s (= -z). */
export const centro = (s) => 20 * Math.sin(s / 131) + 9 * Math.sin(s / 57 + 1.3) - 11.25;
export const rumoCaminho = (s) => Math.atan(20 / 131 * Math.cos(s / 131) + 9 / 57 * Math.cos(s / 57 + 1.3));
/** Chão médio: desce da praia, corre pelo fundo e sobe na ilha. */
export const base = (s) => 29.6 * (1 - suave(4, 118, s)) + 30.2 * suave(1138, 1250, s);
export const chao = (x, s) => { const d = x - centro(s), k = suave(20, 70, s) * suave(1240, 1180, s); return base(s) + (0.32 * Math.sin(x * 0.21 + s * 0.083) + 0.24 * Math.sin(s * 0.19 - x * 0.11) + 0.012 * Math.max(0, Math.abs(d) - 7) ** 1.5) * k; };

export const GLSL_FENDA = /* glsl */`uniform vec4 uFenda; /* frente, cauda, abertura, tempo */ const float NIVEL=28., LARG=8.6;
float suav(float a,float b,float v){ float t=clamp((v-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float centroS(float s){ return 20.*sin(s/131.)+9.*sin(s/57.+1.3)-11.25; }
float baseS(float s){ return 29.6*(1.-suav(4.,118.,s))+30.2*suav(1138.,1250.,s); }
float abreS(float s){ return uFenda.z*(1.-exp(-max(uFenda.x-s,0.)/24.))*suav(uFenda.y-26.,uFenda.y+4.,s); }
float meiaS(float s,float y,float lado){ float a=abreS(s), h=max(y-baseS(s),0.); return a*(LARG+sin(s*.047+lado*1.7)*1.5+sin(s*.113-lado*2.1)*.8+h*.30-h*h*.0088); }
`;

export class Fenda {
  constructor() { this.u = { uFenda: { value: { x: 0, y: -60, z: 0, w: 0 } } }; this.reiniciar(); }
  reiniciar(s = 0) { this.frente = s + 6; this.cauda = s - 60; this.abre = 0; this.forca = 1; this.espera = 0; }
  meia(s, y, lado) { const a = this.em(s), h = Math.max(0, y - base(s)); return a * (LARG + Math.sin(s * 0.047 + lado * 1.7) * 1.5 + Math.sin(s * 0.113 - lado * 2.1) * 0.8 + h * 0.30 - h * h * 0.0088); }
  em(s) { return this.abre * (1 - Math.exp(-Math.max(this.frente - s, 0) / 24)) * suave(this.cauda - 26, this.cauda + 4, s); }
  /** Largura livre na altura do rosto, de um lado (-1/1). */
  livre(s, lado, y = 1.2) { return this.meia(s, base(s) + y, lado); }
  passo(dt, t, s, abrindo, gasto = 0) {
    if (abrindo && this.forca > 0.004) { this.abre = seguir(this.abre, 1, 1.5, dt); this.frente = Math.min(Math.max(this.frente, s + 4) + 46 * dt, s + 178); this.forca -= 0.105 * dt; this.espera = 0.55; } else { this.espera -= dt; if (this.espera < 0) { this.abre = Math.max(0, this.abre - dt * 0.052); if (!gasto) this.forca += 0.070 * dt; } }
    this.forca = limitar(this.forca - gasto * dt, 0, 1); this.cauda = Math.max(this.cauda, s - 34); const u = this.u.uFenda.value; u.x = this.frente; u.y = this.cauda; u.z = this.abre; u.w = t;
  }
}

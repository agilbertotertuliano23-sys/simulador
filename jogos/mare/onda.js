// A água de verdade: equação da onda numa janela de 512 x 512 pixels que anda com a câmera, calculada na placa de vídeo.
import * as T from 'three';
import { passe } from '../../nucleo/passe.js';

export const JANELA = 512, VEL = 43, PASSO = 1 / 120;
/** Mundo -> altura da água; a janela dá a volta (toroidal), então andar não copia nada. */
export const GLSL_ONDA = /* glsl */`uniform sampler2D uOnda; float onda(vec2 p){ return texture2D(uOnda,(floor(p)+.5)/512.).r; }`;

export class Onda {
  constructor(r, mapa) {
    this.r = r; const alvo = () => new T.WebGLRenderTarget(JANELA, JANELA, { type: T.HalfFloatType, format: T.RGFormat, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    this.a = alvo(); this.b = alvo(); this.centro = new T.Vector2(); this.fila = []; this.resto = 0;
    this.u = { uAnt: { value: null }, uAlt: { value: mapa.tex }, uC: { value: new T.Vector2() }, uC0: { value: new T.Vector2() }, uNivel: { value: 0 }, uN: { value: 0 }, uF: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, uG: { value: Array.from({ length: 16 }, () => new T.Vector2()) }, uZera: { value: 1 } };
    this.m = new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: passe.VERT, fragmentShader: /* glsl */`precision highp float; uniform sampler2D uAnt,uAlt; uniform vec2 uC,uC0; uniform float uNivel,uZera; uniform int uN; uniform vec4 uF[16]; uniform vec2 uG[16];
      float fundo(vec2 p){ return uNivel-texture2D(uAlt,p/1024.).r; }
      void main(){ if(uZera>.5){ gl_FragColor=vec4(0.); return; } vec2 t=floor(gl_FragCoord.xy), w=uC+mod(t-uC+256.,512.)-256., fora=abs(w-uC0); vec2 q=texture2D(uAnt,(t+.5)/512.).rg; if(uZera>.5||max(fora.x,fora.y)>253.) q=vec2(0.);
        float d=fundo(w+.5); if(d<=.015){ gl_FragColor=vec4(0.); return; } float s=0., sv=0.; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.); float dv=fundo(w+o+.5); vec2 lv=abs(w+o-uC0); vec2 h=texture2D(uAnt,(t+o+.5)/512.).rg; bool seco=dv<=.015, longe=max(lv.x,lv.y)>253.; s+=seco?q.r*.72:longe?0.:h.r; sv+=seco||longe?q.r-q.g:h.r-h.g; }
        float c2=.128*clamp(d/1.9,.10,1.); float n=2.*q.r-q.g+c2*(s-4.*q.r)+.0045*(sv-4.*(q.r-q.g)); float perda=mix(.9890,.9972,smoothstep(.02,.45,d)); vec2 e=abs(w-uC); perda*=1.-.05*smoothstep(226.,254.,max(e.x,e.y)); n=mix(q.r,n,1.)*perda+q.r*(1.-perda)*.35;
        for(int i=0;i<16;i++){ if(i>=uN) break; vec2 v=w-uF[i].xy; float R=uF[i].w, r2=dot(v,v)/(R*R); if(r2<9.) n+=uF[i].z*exp(-r2)*(dot(uG[i],uG[i])>0.?dot(uG[i],v)/R*1.6:1.-r2); }
        gl_FragColor=vec4(clamp(n,-6.,6.),q.r,0.,1.); }` });
  }
  get textura() { return this.a.texture; }
  limpar() { this.u.uZera.value = 1; this.fila.length = 0; }
  /** Bate na água: força, raio e, se tiver direção, empurra (corpo em movimento). */
  bater(x, y, forca, raio = 3, dx = 0, dy = 0) { if (this.fila.length < 64) this.fila.push([x, y, forca, raio, dx, dy]); }
  passo(dt, cx, cy, nivel) {
    this.resto = Math.min(this.resto + dt, 4 * PASSO); const u = this.u; u.uNivel.value = nivel; let n = Math.floor(this.resto / PASSO + 1e-6); this.resto -= n * PASSO;
    while (n-- > 0) { const q = this.fila.splice(0, 16); u.uN.value = q.length; q.forEach(([x, y, f, r, dx, dy], i) => { u.uF.value[i].set(Math.round(x), Math.round(y), f, r); u.uG.value[i].set(dx, dy); }); u.uC0.value.copy(this.centro); this.centro.set(Math.round(cx), Math.round(cy)); u.uC.value.copy(this.centro); u.uAnt.value = this.a.texture; passe(this.r, this.b, this.m); [this.a, this.b] = [this.b, this.a]; u.uZera.value = 0; }
  }
}

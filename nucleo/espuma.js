// Esteira bioluminescente: densidade e velocidade numa textura que rola com o barco (endereçamento circular, sem borrar).
import * as T from 'three';
import { passe } from './passe.js';

export class Espuma {
  constructor(renderer, { lado = 1024, metros = 280 } = {}) {
    this.r = renderer; this.metros = metros; this.passoTexel = metros / lado;
    const alvo = () => new T.WebGLRenderTarget(lado, lado, { type: T.HalfFloatType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false });
    this.a = alvo(); this.b = alvo();
    this.u = { tAntes: { value: null }, uM: { value: metros }, uC: { value: new T.Vector2(1e6, 1e6) }, uCa: { value: new T.Vector2(1e6, 1e6) }, uDt: { value: 1 / 60 }, uBarco: { value: new T.Vector4(0, 0, 0, 1) }, uVel: { value: 0 }, uCurva: { value: 0 }, uLimpar: { value: 1 } };
    this.mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: passe.VERT, fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tAntes; uniform vec2 uC,uCa; uniform vec4 uBarco; uniform float uM,uDt,uVel,uCurva,uLimpar;
      vec2 mundo(vec2 c){ vec2 w=vUv*uM; return w+uM*floor((c-w)/uM+.5); }
      float cap(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float h=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*h); }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 w=mundo(uC); if(uLimpar>.5||length(w-mundo(uCa))>1.){ gl_FragColor=vec4(0.); return; }
        vec4 q=texture2D(tAntes,vUv); q=texture2D(tAntes,vUv-q.zw*uDt/uM); float d=q.x*exp(-uDt/mix(7.5,3.2,smoothstep(.0,.35,.35-q.x))), g=q.y*exp(-uDt/1.6); vec2 v=q.zw*exp(-uDt*.30);
        vec2 r=w-uBarco.xy; vec2 f=uBarco.zw, l=vec2(-f.y,f.x); vec2 p=vec2(dot(r,l),dot(r,f)); float k=clamp(uVel/12.,0.,1.); // p.x: boreste, p.y: para a proa
        if(abs(p.x)<9.&&abs(p.y)<13.&&k>.01){ float s=sign(p.x), ax=abs(p.x);
          float lado=cap(vec2(ax,p.y),vec2(1.0,5.6),vec2(2.25,-1.)); lado=min(lado,cap(vec2(ax,p.y),vec2(2.25,-1.),vec2(2.2,-8.))); float n=hash(floor(w*3.)+floor(uC));
          float e=smoothstep(1.05,.15,lado)*k*(1.-s*uCurva*.45); float pop=smoothstep(1.,.2,length((p-vec2(0.,-8.6))/vec2(2.1,1.5)))*k;
          d=max(d,e*(.72+.4*n)); d=max(d,pop*(.45+.55*n)); g=max(g,max(e,pop)); vec2 fora=l*s*(1.9+1.4*k)*e+l*p.x*.22*pop; v=mix(v,fora-f*uVel*.05,clamp(max(e,pop)*1.4,0.,1.)); }
        gl_FragColor=vec4(d,g,v); }` });
  }
  passo(dt, centro, barco, dir, vel, curva) {
    const u = this.u, q = (v) => Math.round(v / this.passoTexel) * this.passoTexel;
    u.uCa.value.copy(u.uC.value); u.uC.value.set(q(centro.x), q(centro.z)); u.uDt.value = dt; u.uBarco.value.set(barco.x, barco.z, dir.x, dir.z); u.uVel.value = Math.abs(vel); u.uCurva.value = curva;
    u.tAntes.value = this.a.texture; passe(this.r, this.b, this.mat); [this.a, this.b] = [this.b, this.a]; u.uLimpar.value = 0;
  }
  get textura() { return this.a.texture; }
  limpar() { this.u.uLimpar.value = 1; }
}

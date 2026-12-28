// Cáusticas de verdade: a luz atravessa ondas periódicas, refrata e cai numa grade fina. Onde os raios se juntam, acende.
import * as T from 'three';
import { sorteio } from './ruido.js';

export class Caustica {
  /** metros = lado do ladrilho; foco = profundidade em que as linhas ficam mais finas. */
  constructor(renderer, { lado = 512, malha = 200, metros = 11, foco = 3.0, forca = 2.9 } = {}) {
    this.r = renderer; this.metros = metros; this.n = 0;
    this.alvo = new T.WebGLRenderTarget(lado, lado, { type: T.HalfFloatType, format: T.RedFormat, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 4 });
    const s = sorteio(12), O = []; // vetores de onda inteiros: o desenho emenda sem costura
    while (O.length < 16) { const an = (O.length * 0.618 + s() * 0.12) * 6.283, r = 2.4 + s() * 6.6, x = Math.round(Math.cos(an) * r), y = Math.round(Math.sin(an) * r), k = Math.hypot(x, y); if (k < 2) continue; O.push(new T.Vector4(x, y, forca * 0.078 / k ** 1.25 * (0.6 + s() * 0.8), s() * 6.283)); }
    const p = [], q = [], M = malha, a = -0.16, b = 1.16; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) p.push(a + (b - a) * i / M, a + (b - a) * j / M, 0);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const v = j * (M + 1) + i; q.push(v, v + 1, v + M + 1, v + 1, v + M + 2, v + M + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(q);
    this.u = { uT: { value: 0 }, uO: { value: O }, uM: { value: metros }, uF: { value: foco } };
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, side: T.DoubleSide, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor,
      vertexShader: 'uniform vec4 uO[16]; uniform float uT,uM,uF; varying vec2 vA; void main(){ vec2 p=position.xy, g=vec2(0.); for(int i=0;i<16;i++){ vec4 o=uO[i]; float k=6.2832*length(o.xy)/uM; g+=6.2832*o.xy/uM*o.z*cos(6.2832*dot(o.xy,p)+o.w-sqrt(9.81*k)*uT); } vA=p; gl_Position=vec4((p-g*.25*uF/uM)*2.-1.,0.,1.); }',
      fragmentShader: 'varying vec2 vA; void main(){ vec2 a=dFdx(vA)*512., b=dFdy(vA)*512.; gl_FragColor=vec4(min(abs(a.x*b.y-a.y*b.x),9.),0.,0.,1.); }'.replaceAll('512.', lado.toFixed(1)) }));
    m.frustumCulled = false; this.cena = new T.Scene(); this.cena.add(m); this.cam = new T.Camera(); this.preto = new T.Color(0);
  }
  get textura() { return this.alvo.texture; }
  /** Um quadro sim, outro não: o olho não percebe e a placa descansa. */
  atualizar(t, sempre = false) {
    if (this.n++ % 2 && !sempre) return; const r = this.r, cor = r.getClearColor(new T.Color()), al = r.getClearAlpha();
    this.u.uT.value = t; r.setClearColor(this.preto, 1); r.setRenderTarget(this.alvo); r.render(this.cena, this.cam); r.setRenderTarget(null); r.setClearColor(cor, al);
  }
}

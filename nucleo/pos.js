// Pós-processamento: HDR com MSAA → bloom em cadeia → borrão radial, raios de sol, ACES, cor, vinheta e grão.
import * as T from 'three';
import { passe } from './passe.js';

const NIVEIS = 5;
// HDR compacto (11+11+10 bits): metade da memória e da banda do half-float, com a mesma faixa de luz.
const HDR = { format: T.RGBFormat, type: T.UnsignedInt101111Type, internalFormat: 'R11F_G11F_B10F' };
const mat = (fragmentShader, uniforms, extra = {}) => new T.ShaderMaterial({ vertexShader: passe.VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

export class Pos {
  constructor(renderer, amostras) {
    this.r = renderer; this.amostras = amostras; this.w = this.h = 0;
    this.niveis = []; this.filtro = null; // filtro(r, cena, camera) → textura no lugar da cena (ou nada)
    this.prefiltro = mat(/* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float corte;
      vec3 p(vec2 o){ vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(40.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(corte*.6,corte*1.6,l)/(1.+l*.08); }
      void main(){ gl_FragColor=vec4((p(vec2(-1,-1))+p(vec2(1,-1))+p(vec2(-1,1))+p(vec2(1,1)))*.25,1.); }`,
      { t: { value: null }, px: { value: new T.Vector2() }, corte: { value: 1 } });
    this.reduz = mat(/* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px*vec2(-1,-1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px).rgb; gl_FragColor=vec4(c/8.,1.); }`,
      { t: { value: null }, px: { value: new T.Vector2() } });
    this.amplia = mat(/* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float f;
      void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+px*vec2(-2,0)).rgb+texture2D(t,vUv+px*vec2(2,0)).rgb+texture2D(t,vUv+px*vec2(0,2)).rgb+texture2D(t,vUv+px*vec2(0,-2)).rgb;
        c+=2.*(texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,1)).rgb+texture2D(t,vUv+px*vec2(-1,-1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb); gl_FragColor=vec4(c/12.*f,1.); }`,
      { t: { value: null }, px: { value: new T.Vector2() }, f: { value: 0.85 } }, { blending: T.AdditiveBlending, transparent: true });
    this.raios = mat(/* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 uSol;
      void main(){ vec2 p=vUv, s=(uSol-vUv)/36.; vec3 g=vec3(0.); float w=1.; p+=s*.5; for(int i=0;i<36;i++){ g+=texture2D(t,p).rgb*w; w*=.9644; p+=s; } gl_FragColor=vec4(g/36.,1.); }`, { t: { value: null }, uSol: { value: null } });
    const u = this.u = {
      tCena: { value: null }, tBloom: { value: null }, tRaio: { value: null }, uT: { value: 0 }, uAsp: { value: 1.78 },
      uCentro: { value: new T.Vector2(0.5, 0.5) }, uBorrao: { value: 0 }, uBloom: { value: 0.5 }, uExp: { value: 1 }, uSat: { value: 1 },
      uContraste: { value: 1 }, uVinheta: { value: 0.3 }, uGrao: { value: 0.018 }, uAberr: { value: 0.0012 },
      uSombra: { value: new T.Vector3(0, 0, 0) }, uLuz: { value: new T.Vector3(1, 1, 1) }, uSol: { value: new T.Vector2(0.5, 0.7) },
      uRaios: { value: 0 }, uNitidez: { value: 0 }, uFlash: { value: new T.Vector4(0, 0, 0, 0) },
    };
    this.final = mat(/* glsl */`varying vec2 vUv; uniform sampler2D tCena,tBloom,tRaio; uniform vec2 uCentro,uSol; uniform vec3 uSombra,uLuz; uniform vec4 uFlash;
      uniform float uT,uAsp,uBorrao,uBloom,uExp,uSat,uContraste,uVinheta,uGrao,uAberr,uRaios,uNitidez;
      float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      vec3 aces(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
      void main(){
        vec2 d=vUv-uCentro; float r=length(d*vec2(uAsp,1.)); float j2=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453); float j=hash(gl_FragCoord.xy+fract(uT)*61.);
        vec3 c;
        float k=uBorrao*smoothstep(.16,.95,r);
        if(k>.002){ c=vec3(0.); for(int i=0;i<9;i++){ c+=min(texture2D(tCena,uCentro+d*(1.-k*(float(i)+j)/9.)).rgb,vec3(30.)); } c/=9.; }
        else { vec2 a=d*uAberr*r*2.; c=vec3(texture2D(tCena,vUv+a).r,texture2D(tCena,vUv).g,texture2D(tCena,vUv-a).b); }
        if(uNitidez>0.&&k<=.002){ vec2 q=1./vec2(textureSize(tCena,0)); vec3 m=(texture2D(tCena,vUv+vec2(q.x,0.)).rgb+texture2D(tCena,vUv-vec2(q.x,0.)).rgb+texture2D(tCena,vUv+vec2(0.,q.y)).rgb+texture2D(tCena,vUv-vec2(0.,q.y)).rgb)*.25; c=max(c+(c-m)/(1.+max(c,m))*uNitidez,0.); }
        c+=texture2D(tBloom,vUv).rgb*uBloom;
        if(uRaios>.001) c+=texture2D(tRaio,vUv).rgb*uRaios;
        c=mix(c,uFlash.rgb,uFlash.a);
        c=aces(c*uExp*1.55);
        c=pow(c,vec3(1./2.2));
        c=mix(uSombra,uLuz,c);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat); c=(c-.5)*uContraste+.5;
        c*=1.-uVinheta*smoothstep(.45,1.25,length((vUv-.5)*vec2(uAsp*.62,1.)*2.));
        c+=(j2-.5)*uGrao;
        gl_FragColor=vec4(c,1.); }`, u);
  }

  tamanho(w, h) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.cena?.dispose(); this.alvoRaio?.dispose(); this.niveis.forEach((n) => n.dispose());
    this.cena = new T.WebGLRenderTarget(w, h, { ...HDR, samples: this.amostras });
    this.alvoRaio = new T.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { ...HDR, depthBuffer: false });
    this.niveis = Array.from({ length: NIVEIS }, (_, i) => new T.WebGLRenderTarget(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)), { ...HDR, depthBuffer: false }));
    this.u.uAsp.value = w / h;
  }

  desenhar(cena, camera, t) {
    const { r, niveis, u } = this;
    r.setRenderTarget(this.cena); r.render(cena, camera);
    r.setRenderTarget(null); const imagem = this.filtro?.(r, this.cena, camera) || this.cena.texture;
    this.prefiltro.uniforms.t.value = imagem;
    this.prefiltro.uniforms.px.value.set(0.75 / this.w, 0.75 / this.h);
    passe(r, niveis[0], this.prefiltro);
    for (let i = 1; i < NIVEIS; i++) {
      this.reduz.uniforms.t.value = niveis[i - 1].texture;
      this.reduz.uniforms.px.value.set(1 / niveis[i - 1].width, 1 / niveis[i - 1].height);
      passe(r, niveis[i], this.reduz);
    }
    const limpar = r.autoClear; r.autoClear = false;
    for (let i = NIVEIS - 1; i > 0; i--) {
      this.amplia.uniforms.t.value = niveis[i].texture;
      this.amplia.uniforms.px.value.set(0.5 / niveis[i].width, 0.5 / niveis[i].height);
      passe(r, niveis[i - 1], this.amplia);
    }
    r.autoClear = limpar;
    if (u.uRaios.value > 0.001) { this.raios.uniforms.t.value = niveis[2].texture; this.raios.uniforms.uSol = u.uSol; passe(r, this.alvoRaio, this.raios); }
    u.tCena.value = imagem; u.tBloom.value = niveis[0].texture; u.tRaio.value = this.alvoRaio.texture; u.uT.value = t % 10;
    passe(r, null, this.final);
  }
}

// A imagem: tudo é desenhado numa tela pequena, de pixels grandes, e ampliado no final com a luz da hora do dia.
import * as T from 'three';
import { passe } from '../../nucleo/passe.js';
import folha, { IMAGEM } from './folha.js';
import { GLSL_ONDA } from './onda.js';

export { folha, IMAGEM };
const COMUM = /* glsl */`precision highp float; uniform vec2 uOrigem,uTam; uniform float uT,uNivel; uniform sampler2D uAlt,uCampo;
float acaso(vec2 p){ p=mod(p,739.); return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.547); }
float alto(vec2 p){ return texture2D(uAlt,p/1024.).r; }
float bayer(vec2 p){ vec2 a=mod(p,4.); float x=a.x,y=a.y; float b=mod(x,2.)*2.+mod(x+y,2.); vec2 q=floor(a/2.); return (b*4.+mod(q.x,2.)*2.+mod(q.x+q.y,2.)+.5)/16.; }
`;
const CHAO = COMUM + GLSL_ONDA + /* glsl */`
vec3 agua(float t){ vec3 c=mix(vec3(.585,.520,.400),vec3(.520,.580,.455),smoothstep(0.,.16,t)); c=mix(c,vec3(.390,.590,.495),smoothstep(.10,.38,t)); c=mix(c,vec3(.250,.525,.470),smoothstep(.34,.78,t)); c=mix(c,vec3(.135,.430,.415),smoothstep(.72,1.25,t)); c=mix(c,vec3(.075,.325,.345),smoothstep(1.2,1.85,t)); return mix(c,vec3(.047,.225,.262),smoothstep(1.8,2.7,t)); }
void main(){ vec2 p=uOrigem+floor(gl_FragCoord.xy); vec4 a=texture2D(uCampo,(floor(p/2.)+.5)*2./512.*2.), b=texture2D(uCampo,(p+.5)/512.*.55), l=texture2D(uCampo,(p+.5)/512.*.21+.3); float z=alto(p+.5), r=acaso(floor(p/2.)), r1=acaso(p+3.), h=onda(p), dec=(alto(p+vec2(-4.5,5.5))-alto(p+vec2(5.5,-4.5)))*1.5;
  float lava=.035*sin(uT*.85+l.r*14.)+.018*sin(uT*1.9+b.r*21.), d=uNivel+lava+clamp(h,-.5,.8)*.07-z;
  // areia em manchas de dois pixels, com grãos e relevo
  float g=a.a*.75+r*.30+b.r*.45-dec*.55; vec3 seca=g>1.02?vec3(.895,.780,.630):g>.80?vec3(.845,.700,.535):g>.58?vec3(.795,.632,.468):vec3(.735,.565,.415); if(r1>.985) seca*=.82; if(r1<.010) seca=vec3(.930,.860,.750);
  float mata=smoothstep(1.28,1.52,z+(a.r-.5)*.5+(r-.5)*.12); vec3 terra=g>.95?vec3(.300,.360,.170):g>.72?vec3(.215,.290,.135):g>.55?vec3(.150,.220,.115):vec3(.105,.160,.100); seca=mix(seca,terra,step(.5,mata)); seca=mix(seca,mix(seca,terra,.45),step(.18,mata)*step(mata,.5));
  float um=smoothstep(-.30,-.02,d+(r-.5)*.07+(b.r-.5)*.10); vec3 c=mix(seca,seca*vec3(.735,.735,.735),floor(um*4.+bayer(p)*.9)/4.);
  if(d>0.){ // água em faixas de profundidade, com a borda roída
    float t=d+((r-.5)*.17+(acaso(floor(p/3.)+9.)-.5)*.09)*smoothstep(0.,.3,d)+(b.a-.5)*.42*smoothstep(.05,.5,d)+(b.r-.5)*.34+(l.r-.5)*.30*smoothstep(.4,1.4,d); t=max(t,d*.55); t=floor(t/.13+bayer(p)*.30)*.13; vec3 w=agua(t); w=mix(w,w*(.72+.50*seca/vec3(.80,.64,.47)),exp(-d*3.2)*.75);
    float mancha=smoothstep(.955,.985,texture2D(uCampo,(floor(p)+.5)/512.*.62+.17).b)*smoothstep(.15,.5,d)*smoothstep(2.2,1.,d); w=mix(w,w*vec3(.80,.84,.86),mancha);
    float rede=texture2D(uCampo,(p+vec2(uT*2.1,uT*1.2))/512.*2.3).g*.6+texture2D(uCampo,(p-vec2(uT*1.6,-uT*1.9))/512.*3.1).g*.4; w+=vec3(.045,.060,.045)*step(.70,rede)*smoothstep(.05,.25,d)*smoothstep(1.3,.4,d);
    float incl=onda(p+vec2(-1.,1.))-onda(p+vec2(1.,-1.)); w*=1.+clamp(floor((h*.22+incl*.55)*9.+.5)/9.,-.16,.20); c=w; }
  gl_FragColor=vec4(c,1.); }`;
/** Linhas brancas: só onde a onda tem crista, com um pixel de largura; mais a espuma da beira. */
const LINHAS = COMUM + GLSL_ONDA + /* glsl */`uniform float uLinha;
void main(){ vec2 p=uOrigem+floor(gl_FragCoord.xy); float z=alto(p+.5), h=onda(p); vec4 l=texture2D(uCampo,(p+.5)/512.*.21+.3), b=texture2D(uCampo,(p+.5)/512.*.55); float lava=.035*sin(uT*.85+l.r*14.)+.018*sin(uT*1.9+b.r*21.), d=uNivel+lava+clamp(h,-.5,.8)*.07-z; if(d<=0.) discard;
  float k=0.; for(int i=0;i<4;i++){ vec2 e=i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(1.,1.):vec2(1.,-1.); float s=i<2?1.:.62, a=onda(p-e), c=onda(p+e), a2=onda(p-e*2.), c2=onda(p+e*2.); if(h>=a&&h>c&&h>a2&&h>c2) k=max(k,(2.*h-a2-c2)*s); }
  k*=step(0.,h+.05); float f=k>.170*uLinha?1.:k>.085*uLinha?.80:k>.042*uLinha?.46:k>.024*uLinha?.20:0.; f*=mix(1.,.80,smoothstep(.8,2.2,d)); vec3 cor=mix(vec3(.780,.830,.840),vec3(.965,.980,.945),smoothstep(.2,.8,f));
  float viz=min(min(uNivel+lava-alto(p+vec2(1.5,.5)),uNivel+lava-alto(p+vec2(-.5,.5))),min(uNivel+lava-alto(p+vec2(.5,1.5)),uNivel+lava-alto(p+vec2(.5,-.5)))); float r=acaso(p+floor(uT*2.)), pulso=smoothstep(.46,.66,texture2D(uCampo,p/512.*.8+vec2(uT*.012,0.)).r+.10*sin(uT*.85+l.r*14.)); float bate=smoothstep(.015,.15,abs(h)+.5*abs(onda(p+vec2(-2.,2.))-onda(p+vec2(2.,-2.))));
  float borda=viz<=.004?max(pulso*.72,bate):0.; borda=max(borda,step(d,.018+.085*bate)*step(.34+.40*smoothstep(.02,.10,d),r)*step(.12,bate)*(.55+.45*bate)); float renda=step(abs(d-.075-.03*sin(uT*.85+l.r*14.+1.2)),.010)*pulso*step(.30,b.a+r*.2)*.42; f=max(f,max(borda*step(.16,r),renda));
  if(acaso(p+floor(uT*2.5)*7.)>.9994&&d>.5) f=.75; if(f<.02) discard; gl_FragColor=vec4(cor,f); }`;
const V_TELA = 'void main(){ gl_Position=vec4(position.xy,0.,1.); }';
const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = 0; return g; };
const inst = (g, nome, n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, a); return a; };

/** Desenhos da folha: `por(figura, x, y, {vira, sub, a})`; na ordem do pé, de cima para baixo. */
class Desenhos {
  constructor(u, n) { this.n = n; this.l = []; const g = this.g = quad(); this.aP = inst(g, 'aP', n, 4); this.aR = inst(g, 'aR', n, 4); this.aE = inst(g, 'aE', n, 2);
    this.malha = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, glslVersion: T.GLSL3, vertexShader: 'uniform vec2 uOrigem,uTam; in vec4 aP,aR; in vec2 aE; out vec2 vC; flat out vec4 vR,vE; void main(){ vec2 q=position.xy*aR.zw; vC=q; vR=aR; vE=vec4(aP.zw,aE); vec2 p=floor(aP.xy+.5)+q-vec2(floor(aR.z*.5),aE.x); gl_Position=vec4((p-uOrigem)/uTam*2.-1.,0.,1.); }',
      fragmentShader: `precision highp float; uniform sampler2D uFolha; uniform float uT; in vec2 vC; flat in vec4 vR,vE; out vec4 cor; void main(){ ivec2 c=ivec2(floor(vC)); if(vE.x>.5) c.x=int(vR.z)-1-c.x; vec4 t=texelFetch(uFolha,ivec2(vR.xy)+c,0); float y=float(c.y)-vE.z, s=floor(vE.y); if(s>0.){ float bx=float(c.x); if(y<s){ if(t.a<.5) discard; t.rgb=mix(t.rgb,vec3(.10,.36,.37),.62); t.a*=.62*smoothstep(-9.,1.,y-s+4.); } else if(y<s+1.&&t.a>.5&&fract(sin(bx*12.98+floor(uT*5.)*4.1)*437.5)>.35) t=vec4(.93,.97,.94,1.); } if(t.a<.02) discard; cor=vec4(t.rgb,t.a*vE.w); }` })); this.malha.frustumCulled = false; }
  por(f, x, y, { vira = false, sub = 0, a = 1, ordem = 0 } = {}) { if (this.l.length < this.n) this.l.push([f, x, y, vira, sub, a, y - ordem]); }
  fechar() { this.l.sort((a, b) => b[6] - a[6]); this.l.forEach(([f, x, y, v, s, a], i) => { this.aP.setXYZW(i, x, y, v ? 1 : 0, s); this.aR.setXYZW(i, f[0], f[1], f[2], f[3]); this.aE.setXY(i, f[4], a); }); for (const a of [this.aP, this.aR, this.aE]) a.needsUpdate = true; this.g.instanceCount = this.l.length; this.l.length = 0; }
}
/** Marcas simples calculadas na hora: 0 sombra, 1 pegada, 2 peixe, 3 sombra de gaivota, 4 gota, 5 brilho. */
class Marcas {
  constructor(u, n) { this.n = n; this.k = 0; const g = this.g = quad(); this.aP = inst(g, 'aP', n, 4); this.aT = inst(g, 'aT', n, 4);
    this.malha = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'uniform vec2 uOrigem,uTam; attribute vec4 aP,aT; varying vec2 vC; varying vec4 vI; void main(){ float R=max(aT.x,aT.y)+1.; vec2 c=(position.xy*2.-1.)*R; vC=c; vI=vec4(aP.zw,aT.xy); vec2 p=floor(aP.xy)+.5+c; gl_Position=vec4((p-uOrigem)/uTam*2.-1.,aT.z*0.,1.); vA=aT.zw; }'.replace('varying vec4 vI;', 'varying vec4 vI; varying vec2 vA;'),
      fragmentShader: `precision highp float; uniform float uT; varying vec2 vC,vA; varying vec4 vI; void main(){ vec2 c=floor(vC)+.5; float a=vI.x, t=vI.y, s=sin(a), k=cos(a); vec2 q=vec2(c.x*k+c.y*s,-c.x*s+c.y*k)/vI.zw; vec3 cor=vec3(.04,.07,.10); float f=0.;
        if(t<.5) f=step(length(c/vI.zw),1.); else if(t<1.5){ f=step(length(q*vec2(1.,1.)),1.); cor=vec3(.36,.25,.17); } else if(t<2.5){ q.y+=sin(q.x*2.6+uT*9.+vA.y*20.)*.30; float w=.62*(1.-q.x*q.x*.9); f=step(abs(q.y),q.x<-.55?abs(q.x+.45)*1.5:w)*step(abs(q.x),1.); cor=mix(vec3(.030,.150,.175),vec3(.45,.66,.60),step(abs(q.y+.05),.16)*step(q.x,.3)); } else if(t<3.5){ float b=.20+.12*sin(uT*4.+vA.y*9.); f=step(abs(q.x+abs(q.y)*b*1.6-.05),.17*(1.-abs(q.y)*.75))*step(abs(q.y),1.); f=max(f,step(length(q*vec2(1.7,5.5)),1.)); } else if(t<4.5){ f=step(max(abs(vC.x),abs(vC.y)),vI.z); cor=mix(vec3(.93,.97,.94),vec3(.98,.72,.30),vA.y); } else { f=max(0.,1.-length(c/vI.zw)); f=floor(f*4.+.5)/4.; cor=vec3(.60,1.,.92); }
        if(f<.02) discard; gl_FragColor=vec4(cor,f*vA.x); }` })); this.malha.frustumCulled = false; }
  por(tipo, x, y, w, h, ang = 0, alfa = 1, extra = 0) { if (this.k >= this.n) return; this.aP.setXYZW(this.k, x, y, ang, tipo); this.aT.setXYZW(this.k++, w, h, alfa, extra); }
  fechar() { this.aP.needsUpdate = this.aT.needsUpdate = true; this.g.instanceCount = this.k; this.k = 0; }
}
export const NL = 14;
export class Tela {
  constructor(app, mapa, onda, fol) {
    this.app = app; this.r = app.r; this.onda = onda; this.cam = { x: 512, y: 120 }; const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    fol.flipY = false; fol.generateMipmaps = false; fol.magFilter = fol.minFilter = T.NearestFilter; fol.colorSpace = T.NoColorSpace; fol.premultiplyAlpha = false; fol.needsUpdate = true;
    const u = this.u = { uOrigem: { value: new T.Vector2() }, uTam: { value: new T.Vector2(320, 180) }, uT: { value: 0 }, uNivel: { value: 0 }, uAlt: { value: mapa.tex }, uCampo: { value: app.ruido.campo }, uOnda: { value: null }, uFolha: { value: fol }, uLinha: { value: 1 } };
    this.cena = new T.Scene(); this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const cheia = (fs, transparent) => { const m = new T.Mesh(tri, new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent, vertexShader: V_TELA, fragmentShader: fs })); m.frustumCulled = false; return m; };
    this.marcas = new Marcas(u, 420); this.desenhos = new Desenhos(u, 900); this.gotas = new Marcas(u, 260); const lista = [cheia(CHAO, false), this.marcas.malha, null, cheia(LINHAS, true), this.desenhos.malha, this.gotas.malha]; lista.forEach((m, i) => { if (m) { m.renderOrder = i; this.cena.add(m); } });
    this.alvo = null; this.uF = { uImg: { value: null }, uOrigem: u.uOrigem, uTam: u.uTam, uCampo: u.uCampo, uFr: { value: new T.Vector2() }, uK: { value: 4 }, uAmb: { value: new T.Vector3(1, 1, 1) }, uL: { value: Array.from({ length: NL }, () => new T.Vector4()) }, uLC: { value: Array.from({ length: NL }, () => new T.Vector3()) }, uNL: { value: 0 }, uGolpe: { value: 0 }, uVin: { value: 0.22 }, uCanvas: { value: new T.Vector2() } };
    this.final = new T.ShaderMaterial({ uniforms: this.uF, depthTest: false, depthWrite: false, glslVersion: T.GLSL3, vertexShader: V_TELA, fragmentShader: /* glsl */`precision highp float; uniform sampler2D uImg; uniform vec2 uOrigem,uTam,uFr,uCanvas; uniform float uK,uGolpe,uVin; uniform vec3 uAmb; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}]; uniform int uNL; out vec4 cor;
      float bayer(vec2 p){ vec2 a=mod(p,4.); float x=a.x,y=a.y; float b=mod(x,2.)*2.+mod(x+y,2.); vec2 q=floor(a/2.); return (b*4.+mod(q.x,2.)*2.+mod(q.x+q.y,2.)+.5)/16.; }
      void main(){ vec2 q=floor(gl_FragCoord.xy/uK+uFr); vec3 c=texelFetch(uImg,ivec2(q),0).rgb; vec2 p=uOrigem+q; float by=bayer(p); vec3 L=vec3(0.); for(int i=0;i<${NL};i++){ if(i>=uNL) break; vec2 e=p-uL[i].xy; e.y*=1.18; float f=max(0.,1.-length(e)/uL[i].z); f=floor(f*7.+by*.9)/7.; L+=uLC[i]*f*f*uL[i].w; }
        c=c*(uAmb+L)+L*.035; vec2 s=gl_FragCoord.xy/uCanvas-.5; c*=1.-uVin*smoothstep(.30,.78,length(s*vec2(1.,.92))); c=mix(c,vec3(.55,.06,.05),uGolpe*.45*smoothstep(.1,.7,length(s))); cor=vec4(c,1.); }` });
    app.pos.desenhar = () => this.desenhar();
  }
  luz(x, y, raio, forca, cor) { const n = this.uF.uNL.value; if (n >= NL) return; this.uF.uL.value[n].set(x, y, raio, forca); this.uF.uLC.value[n].set(...cor); this.uF.uNL.value++; }
  /** Mede a tela e coloca a câmera: o quadro começa em pixel inteiro e a sobra desliza na ampliação. */
  preparar(cx, cy, t, nivel) {
    const { width: w, height: h } = this.r.getDrawingBufferSize(this._v ??= new T.Vector2()), k = Math.max(1, Math.round(Math.min(h / 180, w / 190))), W = Math.ceil(w / k) + 2, H = Math.ceil(h / k) + 2; if (!this.alvo || this.alvo.width !== W || this.alvo.height !== H) { this.alvo?.dispose(); this.alvo = new T.WebGLRenderTarget(W, H, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); this.u.uTam.value.set(W, H); }
    this.cam.x = cx; this.cam.y = cy; const ox = cx - W / 2, oy = cy - H / 2; this.u.uOrigem.value.set(Math.floor(ox), Math.floor(oy)); this.uF.uFr.value.set(ox - Math.floor(ox), oy - Math.floor(oy)); this.uF.uK.value = k; this.uF.uCanvas.value.set(w, h); this.u.uT.value = t; this.u.uNivel.value = nivel; this.uF.uNL.value = 0; this.w = W; this.h = H;
  }
  ve(x, y, f = 24) { return Math.abs(x - this.cam.x) < this.w / 2 + f && Math.abs(y - this.cam.y) < this.h / 2 + f; }
  fechar() { this.marcas.fechar(); this.desenhos.fechar(); this.gotas.fechar(); }
  desenhar() { if (!this.alvo) return; this.u.uOnda.value = this.onda.textura; const r = this.r, a = r.autoClear; r.autoClear = true; r.setRenderTarget(this.alvo); r.render(this.cena, this.camera); r.setRenderTarget(null); this.uF.uImg.value = this.alvo.texture; passe(r, null, this.final); r.autoClear = a; }
}

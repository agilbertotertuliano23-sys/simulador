// Céu nublado contra o sol: nuvens volumétricas calculadas uma vez, na abertura, e guardadas numa textura.
import * as T from 'three';
import { passe } from '../../nucleo/passe.js';
import { sorteio } from '../../nucleo/ruido.js';

export const SOL = new T.Vector3(-0.235, 0.300, -1).normalize();
const HDR = { format: T.RGBFormat, type: T.UnsignedInt101111Type, internalFormat: 'R11F_G11F_B10F', depthBuffer: false };

/** Direção → textura do céu. A altura é guardada em raiz: mais pontos perto do horizonte, onde o olho fica. */
export const GLSL_CEU = /* glsl */`
uniform sampler2D uCeu,uEnv; uniform vec3 uSolDir,uSolCor,uAmbCeu,uAmbChao; uniform float uTempo,uNevoa;
vec2 ceuUV(vec3 d){ return vec2(atan(d.x,-d.z)*.1591549+.5,sqrt(asin(clamp(d.y,0.,1.))*.6366198)); }
vec3 lerCeu(vec3 d,float n){ return textureLod(uCeu,ceuUV(d),n).rgb; }
vec3 lerCeuLiso(vec3 d){ vec2 R=vec2(textureSize(uCeu,0)), p=ceuUV(d)*R-.5, f=fract(p); p=floor(p); vec2 a=f*f, b=a*f, w0=(1.-3.*f+3.*a-b)/6., w1=(4.-6.*a+3.*b)/6., w3=b/6., w2=1.-w0-w1-w3, g0=w0+w1, g1=w2+w3, h0=(p+w1/g0-.5)/R, h1=(p+w3/g1+1.5)/R; return (textureLod(uCeu,vec2(h0.x,h0.y),0.).rgb*g0.x+textureLod(uCeu,vec2(h1.x,h0.y),0.).rgb*g1.x)*g0.y+(textureLod(uCeu,vec2(h0.x,h1.y),0.).rgb*g0.x+textureLod(uCeu,vec2(h1.x,h1.y),0.).rgb*g1.x)*g1.y; }
vec3 lerEnv(vec3 d,float n){ return textureLod(uEnv,vec2(atan(d.x,-d.z)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5),n).rgb; }
vec3 corBruma(vec3 d){ return textureLod(uCeu,vec2(atan(d.x,-d.z)*.1591549+.5,.17),5.).rgb; }
vec3 bruma(vec3 c,vec3 p){ vec3 v=p-cameraPosition; float D=length(v); return mix(c,corBruma(v/max(D,.01)),1.-exp(-pow(D*uNevoa,1.25))); }
`;

const NUVEM = /* glsl */`
varying vec2 vUv; uniform sampler2D tR; uniform vec4 uJan; uniform vec3 uSol; uniform vec2 uDes;
float n3(vec3 x){ vec3 p=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 uv=(p.xy+vec2(37.,239.)*p.z)+f.xy; vec2 r=textureLod(tR,(uv+.5)/256.,0.).yx; return mix(r.x,r.y,f.z)*2.-1.; }
const mat3 G=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float forma(vec3 p,int fino){ // p em km; base 1,5 km e topo 3,4 km
  float h=(p.y-1.5)/1.9; if(h<0.||h>1.) return 0.; vec3 q=p*vec3(1.30,1.45,1.30)+vec3(uDes.x,0.,uDes.y);
  float grande=n3(q*.27+vec3(4.,1.,7.))*.70; float a=.5,f=0.; for(int i=0;i<fino;i++){ float n=n3(q); f+=a*mix(n,1.-2.*abs(n),.42); q=G*q*2.17+vec3(1.3,.7,.4); a*=.50; }
  float cob=grande+f*1.20-.185; cob-=smoothstep(.18,1.,h)*.60; cob-=smoothstep(.16,.0,h)*.40; return clamp(cob*3.2,0.,1.); }
float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796; }
void main(){ vec2 u=uJan.xy+vUv*uJan.zw; float az=(u.x-.5)*6.2831853, el=u.y*u.y*1.5707963; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
  float m=max(dot(d,uSol),0.), h=max(d.y,0.); vec3 azul=mix(vec3(.355,.510,.640),vec3(.110,.270,.450),1.-exp(-h*2.0)); azul=mix(azul,vec3(.300,.345,.400),exp(-h*6.)); azul+=vec3(1.,.90,.74)*(pow(m,5.)*.05+pow(m,40.)*.22+pow(m,700.)*7.);
  float R=6371., b=R*d.y, t0=-b+sqrt(b*b+2.*R*1.5+2.25), t1=-b+sqrt(b*b+2.*R*3.4+11.56); t1=min(t1,t0+26.); const int N=60; float dt=(t1-t0)/float(N), T=1., dist=0., peso=0.; vec3 c=vec3(0.);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float fase=min(mix(hg(m,.62),hg(m,-.18),.45)*1.2,.24)+.045;
  for(int i=0;i<N;i++){ if(T<.012) break; float t=t0+(float(i)+j)*dt; vec3 p=d*t; p.y=length(p+vec3(0.,R,0.))-R; int fi=t<24.?6:4; float s=forma(p,fi); if(s<.004) continue;
    float o=0., l=.11; vec3 q=p; for(int k=0;k<5;k++){ q+=uSol*l; o+=forma(q,3)*l; l*=1.62; }
    float hh=clamp((p.y-1.5)/1.9,0.,1.); float luz=exp(-o*2.9)*.80+exp(-o*.60)*.34; float po=1.-exp(-s*5.5); vec3 sol=vec3(1.,.935,.84)*8.6*fase*luz*mix(.62,1.,po); vec3 amb=mix(vec3(.235,.258,.305),vec3(.56,.62,.70),smoothstep(.0,.60,hh))*.90;
    float a=1.-exp(-s*dt*6.0); vec3 cor=sol+amb; dist+=t*a*T; peso+=a*T; c+=cor*a*T; T*=1.-a; }
  float D=peso>0.?dist/peso:0.; vec3 longe=vec3(.285,.312,.352)+vec3(1.,.88,.70)*(pow(m,8.)*.10+pow(m,60.)*.22); c=mix(c,longe*(1.-T),1.-exp(-pow(D*.0170,1.5))); c+=azul*T;
  float bx=exp(-h*15.); c=mix(c,vec3(.190,.212,.245)+vec3(1.,.90,.76)*(pow(m,9.)*.075+pow(m,50.)*.09),bx*.86); gl_FragColor=vec4(max(c,0.)*.86,1.); }`;

/** Tudo que o céu dá ao jogo: cúpula, textura, reflexo borrado e a bruma do horizonte. */
export function criarCeu(app) {
  const r = app.r, N = 256, dado = new Uint8Array(N * N * 4), s = sorteio(77); for (let i = 0; i < N * N; i++) dado[i * 4] = s() * 256;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) dado[(y * N + x) * 4 + 1] = dado[(((y - 239) & 255) * N + ((x - 37) & 255)) * 4]; // canal G = R da camada de baixo
  const tR = new T.DataTexture(dado, N, N, T.RGBAFormat); tR.wrapS = tR.wrapT = T.RepeatWrapping; tR.magFilter = tR.minFilter = T.LinearFilter; tR.needsUpdate = true;
  const W = app.larg > 500 ? 4096 : 1024, H = W / 4; // tela pequena (testes): céu menor
  const bruto = new T.WebGLRenderTarget(W, H, { ...HDR, wrapS: T.RepeatWrapping, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), alvo = new T.WebGLRenderTarget(W, H, { ...HDR, wrapS: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
  const m = new T.ShaderMaterial({ vertexShader: passe.VERT, fragmentShader: NUVEM, depthTest: false, depthWrite: false, uniforms: { tR: { value: tR }, uJan: { value: new T.Vector4() }, uSol: { value: SOL }, uDes: { value: new T.Vector2(8.8, 31.2) } } });
  const px = W / 16, py = H / 4; bruto.scissorTest = true; // em ladrilhos: nenhum desenho longo o bastante para travar a placa
  for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { bruto.viewport.set(i * px, j * py, px, py); bruto.scissor.set(i * px, j * py, px, py); m.uniforms.uJan.value.set(i / 16, j / 4, 1 / 16, 1 / 4); passe(r, bruto, m); }
  const media = new T.ShaderMaterial({ vertexShader: passe.VERT, depthTest: false, depthWrite: false, uniforms: { tB: { value: bruto.texture } }, fragmentShader: 'varying vec2 vUv; uniform sampler2D tB; void main(){ vec2 p=1./vec2(textureSize(tB,0)); vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=texture2D(tB,vUv+vec2(x,y)*p).rgb; gl_FragColor=vec4(c/9.,1.); }' });
  passe(r, alvo, media); media.dispose(); bruto.dispose(); m.dispose(); tR.dispose(); // a média 3×3 apaga o pontilhado da amostragem

  const u = { uCeu: { value: alvo.texture }, uEnv: { value: null }, uSolDir: { value: SOL }, uSolCor: { value: new T.Color(1.55, 1.36, 1.10) }, uAmbCeu: { value: new T.Color(0.42, 0.50, 0.62) }, uAmbChao: { value: new T.Color(0.055, 0.085, 0.10) }, uTempo: { value: 0 }, uNevoa: { value: 0.00052 }, uCampo: { value: app.ruido.campo }, uRelevo: { value: app.ruido.relevo } };
  // reflexo: o céu em cima e o mar embaixo
  const env = new T.WebGLRenderTarget(512, 256, { ...HDR, wrapS: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
  passe(r, env, new T.ShaderMaterial({ vertexShader: passe.VERT, depthTest: false, depthWrite: false, uniforms: { ...u, uEnv: { value: null } }, fragmentShader: GLSL_CEU + /* glsl */`varying vec2 vUv;
    void main(){ float az=(vUv.x-.5)*6.2831853, el=(vUv.y-.5)*3.1415927; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); vec3 c=d.y>0.?lerCeu(d,2.5):mix(vec3(.030,.052,.062),corBruma(vec3(d.x,.02,d.z))*.30,exp(d.y*7.));
      if(d.y<0.) c+=uSolCor*pow(max(dot(normalize(vec3(d.x,-d.y,d.z)),uSolDir),0.),14.)*.55;
      gl_FragColor=vec4(c,1.); }` }));
  u.uEnv.value = env.texture;
  const esfera = new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...u }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: GLSL_CEU + 'varying vec3 d; void main(){ gl_FragColor=vec4(lerEnv(normalize(d),0.),1.); }' }));
  const cenaEnv = new T.Scene(); cenaEnv.add(esfera); const pm = new T.PMREMGenerator(r), pbr = pm.fromScene(cenaEnv, 0, 0.1, 100).texture; pm.dispose();
  const cupula = new T.Mesh(new T.SphereGeometry(10, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: GLSL_CEU + /* glsl */`varying vec3 vD; uniform sampler2D uCampo; void main(){ vec3 d=normalize(vD); vec3 c=lerCeuLiso(d); vec2 q=d.xz/(d.y+.18); float g=texture2D(uCampo,q*.9).a*.5+texture2D(uCampo,q*2.3).a*.3+texture2D(uCampo,q*7.1).a*.2-.5; float l=dot(c,vec3(.33)); c*=1.+g*.10*smoothstep(.02,.2,d.y)*smoothstep(.25,.6,l);
      c=mix(corBruma(d),c,smoothstep(-.004,.040,d.y)); gl_FragColor=vec4(c,1.); }` }));
  cupula.frustumCulled = false; cupula.renderOrder = 90;
  return { cupula, u, env: pbr };
}

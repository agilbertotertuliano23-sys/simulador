// O vidro entre o olho e o mundo: desfoque de quem está perto da luneta, imagem limpa dentro dela, retículo com queda, borrão do coice e onda de choque.
import * as T from 'three';
import { passe } from '../../nucleo/passe.js';
import { atlas, GLSL_NUM } from './numeros.js';
import { queda } from './balistica.js';

const HDR = { format: T.RGBFormat, type: T.UnsignedInt101111Type, internalFormat: 'R11F_G11F_B10F', depthBuffer: false }, V2 = () => new T.Vector2(), V4 = () => new T.Vector4();
const mat = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: passe.VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
/** Raio da lente em alturas de tela, com a luneta no olho. */
export const RAIO = 0.445;

const METADE = /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 p(vec2 o){ return min(texture2D(t,vUv+o*px).rgb,vec3(24.)); } void main(){ gl_FragColor=vec4((p(vec2(-1,-1))+p(vec2(1,-1))+p(vec2(-1,1))+p(vec2(1,1)))*.25,1.); }`;
// disco dourado: os brilhos pesam mais e viram bolinhas, como em lente aberta
const DISCO = /* glsl */`varying vec2 vUv; uniform sampler2D t; uniform vec2 uR; uniform float uG; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<20;i++){ float f=float(i)+.5, r=sqrt(f/20.), a=f*2.39996+uG; vec3 s=texture2D(t,vUv+vec2(cos(a),sin(a))*r*uR).rgb; float k=1.+min(dot(s,vec3(.33)),6.)*1.4; c+=s*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`;
const JUNTA = GLSL_NUM + /* glsl */`varying vec2 vUv; uniform sampler2D tC,tM,tQ; uniform vec4 uLun,uArr,uQueda; uniform vec3 uTiro; uniform vec2 uOlho; uniform float uAsp,uAsp1,uFora,uTudo,uPer,uT,uDist,uMarca,uZoom,uFirme;
  vec3 le(vec2 p){ return min(texture2D(tC,p).rgb,vec3(30.)); } float ig(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  float tr(float d,float w,float px){ return clamp((w-abs(d))/px+.5,0.,1.); }
  float caixa(vec2 p,vec2 t,float px){ vec2 d=abs(p)-t+.008; float l=length(max(d,0.))+min(max(d.x,d.y),0.)-.008; return clamp(.5-l/px,0.,1.); }
  void main(){ vec2 A=vec2(uAsp,1.), o=(vUv-.5)*A, q=(vUv-uLun.xy)*A; float px=1./float(textureSize(tC,0).y), ro=length(o), rr=length(q)/max(uLun.z,1e-4), dentro=uLun.w*(1.-smoothstep(.985,1.,rr)); vec2 p=vUv;
    p+=q/A*dentro*(.045*rr*rr-.012); // a lente curva a imagem na beira
    if(uArr.w>0.&&uArr.w<1.){ float w=exp(-pow((ro-uArr.w*1.15)*8.,2.))*(1.-uArr.w); p-=o/max(ro,1e-3)/A*w*.040; }
    vec2 d=p-.5, v=d*uArr.x*smoothstep(.015,.42,ro)+uArr.yz; vec3 c;
    if(dot(v*A,v*A)>4e-6){ float j=ig(gl_FragCoord.xy+fract(uT)*61.); c=vec3(0.); for(int i=0;i<11;i++) c+=le(p-v*((float(i)+j)/11.-.35)); c/=11.; }
    else { vec2 f=q/A*dentro*pow(rr,5.)*.010; c=dentro>.01?vec3(le(p+f).r,le(p).g,le(p-f).b):le(p); }
    float coc=max(max(uTudo,uPer*smoothstep(.10,.62,ro)),uLun.w*uFora*smoothstep(.99,1.12,rr)); if(uLun.w>0.) coc=max(coc*(1.-dentro*.75),uLun.w*uFora*smoothstep(.99,1.12,rr));
    if(coc>.004){ c=mix(c,texture2D(tM,p).rgb,smoothstep(0.,.40,coc)); c=mix(c,texture2D(tQ,p).rgb,smoothstep(.28,.85,coc)); }
    if(uLun.w>.001){ // corpo da luneta, sombra do olho e retículo
      float anel=smoothstep(.985,1.,rr)*(1.-smoothstep(1.045,1.17,rr)); float luz=pow(max(0.,dot(normalize(q),normalize(vec2(-.5,.85)))),6.); vec3 borda=vec3(.012,.014,.016)+vec3(.30,.34,.38)*luz*exp(-pow((rr-1.055)*38.,2.))+vec3(.03,.16,.11)*exp(-pow((rr-1.012)*70.,2.)); c=mix(c,borda,anel*uLun.w); c*=1.-uLun.w*.42*smoothstep(1.02,1.30,rr);
      float so=length(q-uOlho*uLun.z)/uLun.z; float vin=1.-smoothstep(.70,1.02,so); c*=mix(1.,mix(.0,1.,vin),dentro); c+=vec3(.020,.050,.055)*pow(rr,7.)*dentro*(.5+.5*q.y/uLun.z); c*=mix(vec3(1.),vec3(.97,1.02,1.0),dentro);
      vec3 E=vec3(.006,.008,.010), L=vec3(.42,1.75,.05); float a=0., ax=abs(o.x), ay=abs(o.y);
      a=max(a,tr(o.y,.0007,px)*step(.016,ax)); a=max(a,tr(o.x,.0007,px)*step(.016,ay)*step(o.y,.20)); a=max(a,tr(o.y,.0034,px)*smoothstep(.198,.200,ax)); a=max(a,tr(o.x,.0034,px)*smoothstep(.258,.260,-o.y)); // cruz fina e postes grossos
      { float k=ax/.0333, f=abs(fract(k+.5)-.5)*.0333; a=max(a,tr(f,.0007,px)*step(ay,.0060)*step(.5,k)*step(k,5.6)); }
      for(int i=0;i<4;i++){ float y=-uQueda[i], l=.030-.0045*float(i); a=max(a,tr(o.y-y,.0008,px)*step(ax,l)); a=max(a,numero((o-vec2(l+.006,y-.0100))/vec2(.052,.020),float(i)*100.+200.,-1.)*.95); }
      c=mix(c,E,a*.86*dentro);
      float b=smoothstep(.0034+px,.0034-px,ro); float mk=uMarca>-.5?1.:0., ym=-uMarca; vec2 m=vec2(ax,abs(o.y-ym)); float seta=step(.042,m.x)*step(m.x,.068)*smoothstep(px,-px,m.y-(m.x-.042)*.45)*mk, fundo=step(.036,m.x)*step(m.x,.074)*smoothstep(px,-px,m.y-(m.x-.036)*.45-.0035)*mk; c=mix(c,E,fundo*.8*dentro); vec2 e=o*uAsp1; float dig=numero((e-vec2(.226,-.054))/vec2(.112,.042),uDist,10.)*mk+numero((e-vec2(-.300,-.054))/vec2(.112,.042),uZoom,11.); float placa=max(caixa(e-vec2(.280,-.033),vec2(.066,.028),px)*mk,caixa(e-vec2(-.272,-.033),vec2(.042,.028),px)); c=mix(c,E*1.6,placa*.62*dentro);
      c=mix(c,L*(.8+.35*uFirme),clamp(b+dig,0.,1.)*dentro); c=mix(c,vec3(1.9,1.25,.10),seta*dentro); c+=L*exp(-ro*ro*9000.)*.22*dentro; }
    if(uTiro.x>0.){ vec2 k=vec2(o.x+o.y,o.x-o.y)*.7071; float x=min(abs(k.x),abs(k.y)), l=max(abs(k.x),abs(k.y)), s=.020+.018*(1.-uTiro.x)*(1.+uTiro.y); float h=tr(x,.0026+.0012*uTiro.y,px)*step(s,l)*step(l,s+.034+.014*uTiro.y); c=mix(c,mix(vec3(2.6),vec3(3.2,1.45,.04),uTiro.y),h*min(1.,uTiro.x*2.2)*uTiro.z); }
    gl_FragColor=vec4(max(c,0.),1.); }`;

export function criarLente(app) {
  const u = { tC: { value: null }, tM: { value: null }, tQ: { value: null }, uAtlas: { value: atlas() }, uLun: { value: V4() }, uArr: { value: V4() }, uQueda: { value: V4() }, uTiro: { value: new T.Vector3() }, uOlho: { value: V2() }, uAsp: { value: 1.78 }, uAsp1: { value: 1 }, uFora: { value: 1 }, uTudo: { value: 0 }, uPer: { value: 0 }, uT: { value: 0 }, uDist: { value: 0 }, uMarca: { value: -1 }, uZoom: { value: 4 }, uFirme: { value: 0 } };
  const metade = mat(METADE, { t: { value: null }, px: { value: V2() } }), disco = mat(DISCO, { t: { value: null }, uR: { value: V2() }, uG: { value: 0 } }), junta = mat(JUNTA, u); let w = 0, h = 0, M, Q, Q2, F;
  const medir = (c) => { if (c.width === w && c.height === h) return; w = c.width; h = c.height; [M, Q, Q2, F].forEach((a) => a?.dispose()); const n = (k) => new T.WebGLRenderTarget(Math.max(2, w >> k), Math.max(2, h >> k), HDR); M = n(1); Q = n(2); Q2 = n(2); F = n(0); u.uAsp.value = w / h; u.uAsp1.value = RAIO / Math.min(RAIO, 0.47 * w / h); };
  app.pos.filtro = (r, cena) => {
    const borra = Math.max(u.uTudo.value, u.uPer.value, u.uLun.value.w); if (borra < 0.004 && Math.abs(u.uArr.value.x) < 0.002 && Math.hypot(u.uArr.value.y, u.uArr.value.z) < 0.0015 && !(u.uArr.value.w > 0) && !(u.uTiro.value.x > 0 && u.uTiro.value.z > 0)) return null; medir(cena); // nada a fazer: o quadro segue direto
    if (borra >= 0.004) { metade.uniforms.t.value = cena.texture; metade.uniforms.px.value.set(0.5 / w, 0.5 / h); passe(r, M, metade); const R = 0.026; disco.uniforms.t.value = M.texture; disco.uniforms.uR.value.set(R / u.uAsp.value, R); disco.uniforms.uG.value = 0; passe(r, Q2, disco); disco.uniforms.t.value = Q2.texture; disco.uniforms.uR.value.multiplyScalar(0.42); disco.uniforms.uG.value = 1.1; passe(r, Q, disco); }
    u.tC.value = cena.texture; u.tM.value = M.texture; u.tQ.value = Q.texture; passe(r, F, junta); return F.texture; };
  return { u,
    /** Marcas de queda para a abertura atual; dist: alvo medido (0 = nenhum). */
    marcar(fov, dist) { const k = 1 / (2 * Math.tan(fov * Math.PI / 360)), y = (d) => queda(d) / d * k; u.uQueda.value.set(y(200), y(300), y(400), y(500)); u.uDist.value = Math.round(dist); u.uMarca.value = dist > 0 ? Math.max(0, y(Math.max(dist, 100))) : -1; } };
}

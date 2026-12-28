// Mar aberto escuro: a malha de ondas do núcleo com água própria, que reflete a textura do céu e cintila sob o sol.
import * as T from 'three';
import { Mar } from '../../nucleo/mar.js';
import { GLSL_CEU } from './ceu.js';

export function criarMar(ceu, altura = 0.62) {
  const mar = new Mar(ceu.u, { altura, primeiro: 1.4, aneis: 160, setores: 160, razao: 1.05 }), velho = mar.obj.material;
  mar.obj.material = new T.ShaderMaterial({ uniforms: mar.u, vertexShader: velho.vertexShader, fragmentShader: GLSL_CEU + /* glsl */`
    uniform sampler2D uCampo,uRelevo; uniform vec3 uFunda,uRasa; uniform float uAlt; varying vec3 vP,vN; varying float vCr;
    vec2 re(vec2 p,float e,vec2 v,float D){ return textureLod(uRelevo,p*e+v*uTempo,log2(max(D*e*.62,1e-3))).xy*2.-1.; }
    void main(){ vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec2 p=vP.xz; float graz=D/max(cameraPosition.y,2.)*.55;
      vec2 a=re(p,.0105,vec2(.0050,.0030),D*1.3), b=re(p,.034,vec2(-.0105,.0070),D*1.3), c1=re(p.yx,.097,vec2(.021,-.017),D*1.2), d1=re(p,.31,vec2(-.045,.036),D); float perto=1./(1.+D*.004);
      vec2 r=a*.30+b*.36+c1*.30*(.35+.65*perto)+d1*.20*perto*perto; r*=.62+.6*texture2D(uCampo,p*.0021+uTempo*.0007).b; vec3 n=normalize(vec3(vN.x+r.x*.42,vN.y,vN.z+r.y*.42));
      float suja=clamp(.10+.55*(1.-exp(-D*.0035)),0.,1.); float nv=max(dot(n,V),.015), fr=.020+.98*pow(1.-nv,5.); fr*=mix(.50,.11,suja);
      vec3 R=reflect(-V,n); R.y=abs(R.y)+.03+suja*.22; R=normalize(R); vec3 ref=lerCeu(R,1.5+suja*4.5);
      vec3 agua=mix(uFunda,uRasa,clamp(.18+vCr*.17+r.x*.22+max(0.,.5-n.y)*.8,0.,1.)); float at=pow(max(dot(V,-normalize(uSolDir+n*.6)),0.),3.); agua+=uRasa*at*1.4; agua*=.65+.6*max(dot(n,uSolDir),0.);
      vec3 c=mix(agua,ref,fr); vec3 H=normalize(uSolDir+V); float hh=max(dot(n,H),0.); // caminho de luz: base larga e faíscas nas cristas pequenas
      float sp=textureLod(uCampo,p*.21+uTempo*vec2(.05,-.03),log2(max(D*.10,1e-3))*.6).a*textureLod(uCampo,p.yx*.37-uTempo*vec2(.03,.04),log2(max(D*.16,1e-3))*.6).r; float fa=smoothstep(.26,.42,sp);
      c+=uSolCor*(pow(hh,90.)*.012+pow(hh,420.)*(.03+fa*.60)+pow(hh,1500.)*2.6*fa);
      float cr=smoothstep(1.25,1.95,vCr+b.x*1.1+c1.y*.5)*smoothstep(.40,.72,texture2D(uCampo,p*.045).a)*smoothstep(.42,.60,texture2D(uCampo,p*.6).a+.12); c=mix(c,vec3(.62,.68,.70)*(uSolCor*.35+uAmbCeu*.8),clamp(cr,0.,.55)*perto);
      gl_FragColor=vec4(bruma(c,vP),1.); }` });
  mar.u.uFunda.value.setRGB(0.0030, 0.0200, 0.0260); mar.u.uRasa.value.setRGB(0.018, 0.090, 0.098); velho.dispose(); return mar;
}

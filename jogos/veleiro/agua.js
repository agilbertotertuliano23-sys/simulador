// Água clara: o raio refrata, chega ao fundo medido no mapa e volta tingido pelo caminho. Cáusticas, sombra do barco, reflexo e espuma.
import * as T from 'three';
import { Mar } from '../../nucleo/mar.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';

const FRAG = GLSL_AMB + /* glsl */`
uniform float uCamada[7]; uniform sampler2D tFundo,tCaus,tEspelho,tSilh,tEsp; uniform vec3 uOrig,uCentroB; uniform float uMetros,uEspM,uAlt; uniform mat4 uMatEsp,uMatSilh; varying vec3 vP,vN; varying float vCr;
vec4 mapa(vec2 w){ return texture2D(tFundo,(w-uOrig.xy)/uOrig.z); }
float silh(vec2 w,float lod){ vec4 q=uMatSilh*vec4(w.x,0.,w.y,1.); vec2 u=q.xy; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 0.; return textureLod(tSilh,u,lod).r; }
void main(){
  vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec2 p=vP.xz; float t=uTempo;
  // relevo fino da superfície: quatro camadas que correm com o vento
  vec2 r1=texture2D(uRelevo,p*.017+vec2(t*.008,t*.006)).xy*2.-1., r2=texture2D(uRelevo,p*.052+vec2(-t*.016,t*.014)).xy*2.-1., r3=texture2D(uRelevo,p*.17+vec2(t*.034,t*.022)).xy*2.-1., r4=texture2D(uRelevo,p*.55+vec2(-t*.07,t*.05)).xy*2.-1.;
  float lod=1./(1.+D*.006); vec2 r=(r1*.34+r2*.34+r3*.30*lod+r4*.20*lod*lod)*mix(.62,1.,lod);
  vec3 n=normalize(vN+vec3(r.x,0.,r.y)*.42), nf=normalize(vN+vec3(r.x,0.,r.y)*.16);
  // caminho dentro da água
  vec4 m0=mapa(p); float h0=max(.05,-m0.x); vec3 R=refract(-V,nf,.752); float des=max(-R.y,.18); vec2 q=p+R.xz/des*h0; vec4 m1=mapa(q); float h1=max(.05,-m1.x); q=p+R.xz/des*h1; m1=mapa(q); float h=max(.03,-m1.x), cam=h/des;
  vec3 Ls=-refract(-uSolDir,vec3(0.,1.,0.),.752); float sobe=h/max(Ls.y,.3);
  // fundo: areia com marcas de onda e manchas de capim
  vec4 g1=texture2D(uCampo,q*.0065), g2=texture2D(uCampo,q*.034+.2), g3=texture2D(uRelevo,q*.16);
  float capim=smoothstep(.60,.68,g1.b*.62+g2.r*.44)*smoothstep(1.6,3.2,h)*(1.-m1.w*.6), pedra=smoothstep(9.,1.5,m1.y+(g2.g-.5)*12.)*(1.-smoothstep(.25,.6,m1.w));
  vec3 fundo=vec3(.70,.64,.52)*(.86+.22*g3.a+.06*sin(dot(q,vec2(1.6,2.3))+g2.r*14.)); fundo=mix(fundo,vec3(.085,.105,.050)*(.6+g3.a),capim*.93); fundo=mix(fundo,vec3(.34,.30,.22)*(.5+g3.a),pedra*.8);
  // luz que chega lá embaixo
  vec2 qc=q+Ls.xz*sobe*.0; float lc=log2(max(D,1.))-3.6; float c1=textureLod(tCaus,qc/uMetros,max(lc,h*.10)).r, c2=textureLod(tCaus,qc/uMetros*.61+vec2(.37,.11),max(lc-.7,h*.10)).r; float caus=c1*.62+c2*.38; caus=mix(1.,caus*caus*.42+caus*.50,smoothstep(.0,1.1,h)*exp(-h*.045));
  float som=silh(q+Ls.xz*sobe,1.2+h*.42)*uCamada[4], falesia=mix(1.,m1.z,uCamada[4]); float solF=(1.-som*.93)*falesia*mix(1.,caus,uCamada[3]);
  vec3 abs_=exp(-vec3(.42,.052,.040)*(cam+sobe*.85)); vec3 luz=uSolCor*Ls.y*2.25*solF+uAmbCeu*1.05;
  vec3 raso=vec3(.012,.37,.41), funda=vec3(.004,.070,.170), dif=mix(raso,funda,smoothstep(5.5,24.,h)); float turvo=1.-exp(-cam*.070);
  vec3 agua=fundo*luz*abs_+dif*turvo*(uSolCor*.62*(.35+.65*falesia)*(1.-som*.55)+uAmbCeu*.55);
  vec3 lisa=vec3(.018,.165,.215); vec3 c=mix(lisa,agua,uCamada[2]);
  // reflexo de Fresnel: a cena espelhada, ondulada pela normal
  float nv=max(dot(n,V),.02), fr=.020+.980*pow(1.-nv,5.); fr*=mix(1.,.62,smoothstep(200.,2200.,D)); vec4 e=uMatEsp*vec4(vP,1.); vec2 ue=e.xy/e.w+n.xz*vec2(.12,.24)*mix(1.,.45,smoothstep(20.,240.,D)); vec3 ref=texture2D(tEspelho,clamp(ue,.002,.998)).rgb;
  c=mix(c,ref,fr*uCamada[5]);
  float solS=(1.-silh(p,1.5)*uCamada[4])*mix(1.,m0.z,uCamada[4]); vec3 H=normalize(uSolDir+V); float hh=max(dot(n,H),0.); c+=uSolCor*(pow(hh,900.)*7.+pow(hh,140.)*.22)*solS*max(uCamada[5],.04);
  // espuma: beira da praia, pé das pedras e esteira do barco
  float beira=0.; if(m0.y<16.){ float on=m0.y+(g2.r-.5)*3.5; float sub=.5+.5*sin(t*.55+g1.r*9.+p.x*.03); float ren=texture2D(uCampo,p*.13+vec2(t*.01,0.)).b*.6+texture2D(uCampo,p*.42).a*.55; float f=smoothstep(3.2,.0,on-sub*2.2)*.85+smoothstep(.9,.0,abs(on-3.2-sub*3.4))*.5; beira=smoothstep(.62,.86,ren*.70+f*.42)*min(1.,f*1.6); }
  float lim=smoothstep(uEspM*.5,uEspM*.42,max(abs(p.x-uCentroB.x),abs(p.y-uCentroB.z))); vec4 es=texture2D(tEsp,p/uEspM)*lim; float te=(1.-smoothstep(.0,.13,abs(texture2D(uCampo,p*.12+r2*.02).r-.5)))*.40+(1.-smoothstep(.0,.15,abs(texture2D(uCampo,p*.29-r2*.02).r-.5)))*.34+texture2D(uCampo,p*.47).r*.42; float est=smoothstep(.98-es.x*.72,1.25-es.x*.55,te+es.x*.25)*min(1.,es.x*1.7);
  float esp=clamp(max(beira,est),0.,1.)*max(uCamada[2],.35); vec3 ce=vec3(.93,.97,.97)*(uSolCor*(.95*mix(.35,1.,solS))+uAmbCeu*.8); c=mix(c,ce,esp*.90); c+=dif*uSolCor*es.x*.22*uCamada[2]*lim;
  gl_FragColor=vec4(nevoa(c,vP),1.); }`;

export class AguaClara extends Mar {
  constructor(amb, uniforms, op = {}) { super(amb, { altura: 0.17, primeiro: 0.8, uniforms, ...op }); this.obj.material.fragmentShader = FRAG; this.obj.material.side = T.FrontSide; }
}

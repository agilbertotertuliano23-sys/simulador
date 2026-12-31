// A água vista de perto: as duas paredes da fenda, a crista que se dobra e a espuma no pé.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { GLSL_FENDA } from './fenda.js';

/** A massa de água: cor pela altura e o que se vê olhando para dentro dela (nuvens de luz, feixes e o chão ao fundo). */
export const GLSL_AGUA = GLSL_AMB + GLSL_FENDA + /* glsl */`uniform float uSub;
vec3 bossa(vec3 p,vec3 n,float h){ vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize((abs(d)+1e-11)*n-g); }
vec3 massaCor(float y){ vec3 c=mix(vec3(.002,.040,.080),vec3(.001,.170,.235),smoothstep(-.05,.42,y)); c=mix(c,vec3(.004,.400,.430),smoothstep(.30,.80,y)); return mix(c,vec3(.090,.730,.690),smoothstep(.72,1.12,y)); }
vec3 dentro(vec3 p,vec3 rd){ float g=baseS(-p.z)+.25, H=max(NIVEL-g,1.), tb=rd.y<-.03?(p.y-g)/-rd.y:60., T=1., t0=0.; vec3 ac=vec3(0.),c=vec3(0.);
  for(int i=0;i<3;i++){ float t=min(i==0?1.8:i==1?6.5:17.,tb); vec3 q=p+rd*t; float y=clamp((q.y-g)/H,0.,1.12); vec2 w=vec2(q.z,q.y)*.017+q.x*vec2(.013,.007); float nu=texture2D(uCampo,w+vec2(uTempo*.0030,-uTempo*.0020)).r*.62+texture2D(uCampo,w*2.9-uTempo*.004).a*.38, fx=texture2D(uCampo,vec2((q.z+q.y*.75)*.019+q.x*.016,.37+uTempo*.002)).b;
    c=massaCor(y+(nu-.5)*.62)*(.62+.80*nu)+vec3(.02,.36,.36)*smoothstep(.56,.80,fx)*y*y*.55; float a=1.-exp(-(t-t0)*.125); ac+=T*a*c; T*=1.-a; t0=t; }
  if(tb<40.){ vec3 q=p+rd*tb; float a=texture2D(uCampo,q.xz*.055).b, b=texture2D(uCampo,q.xz*.29).r; vec3 k=mix(vec3(.10,.13,.085),vec3(.24,.245,.16),b); ac+=T*mix(k,vec3(.018,.040,.034),smoothstep(.60,.70,a+b*.12))*vec3(.45,1.05,1.0)*exp(-tb*.03); } else ac+=T*c;
  return ac*(uSolCor*.66+uAmbCeu*.78); }
`;
const LADO = 150, ALTO = 40;
export function criarParedes(amb, fenda) {
  const obj = new T.Group(), u = { ...amb, ...fenda.u, uSub: { value: 0 }, uOlho: { value: 0 } };
  for (const lado of [-1, 1]) {
    const P = [], I = []; for (let i = 0; i <= LADO; i++) for (let j = 0; j <= ALTO; j++) P.push(i / LADO, j / ALTO, lado); for (let i = 0; i < LADO; i++) for (let j = 0; j < ALTO; j++) { const a = i * (ALTO + 1) + j, b = a + 1, c = a + ALTO + 1; I.push(a, b, c, b, c + 1, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide,
      vertexShader: /* glsl */GLSL_FENDA + `uniform float uOlho; uniform sampler2D uCampo; varying vec3 vP,vN; varying float vAlto,vCrista,vAbre;
        vec3 ponto(float s,float v,float lado){ float sc=suav(.2,8.,NIVEL-baseS(s)), g=min(baseS(s)-1.2,NIVEL-.4), H=NIVEL+.6*sc-g; float y=g+H*min(v/.86,1.), k=max(v-.86,0.)/.14; float m=meiaS(s,y,lado); float a=abreS(s); float w=texture2D(uCampo,vec2(s*.013+lado*.3,y*.011-uFenda.w*.013)).r-.5; float o=texture2D(uCampo,vec2(s*.045,y*.030-uFenda.w*.035)).a-.5; float pe=exp(-max(y-g-1.2,0.)*.55); m+=((w*3.4+o*1.1)*min(a*2.,1.)*(1.-pe*.6)-pe*1.5*a)*sc; 
          float cr=smoothstep(.70,.86,v)*a*sc; m-=cr*3.1*(1.+w*2.6+o*1.2); y+=k*(1.-k)*1.5*a*sc+cr*1.1*(.5+o*2.+w*2.); m+=k*9.; if(m<0.) m=0.; return vec3(centroS(s)+lado*m,y,-s); }
        void main(){ float t=position.x, lado=position.z; float s=uOlho-46.+t*t*250.+t*26.; float v=position.y; vec3 p=ponto(s,v,lado), a=ponto(s+.7,v,lado)-p, b=ponto(s,min(v+.012,1.),lado)-ponto(s,max(v-.012,0.),lado); vec3 n=normalize(cross(a,b)); n*=n.x*-lado<0.&&v<.8?-1.:1.; if(v>=.8&&dot(n,vec3(-lado,.6,0.))<0.) n=-n; vP=p; vN=n; vAlto=clamp((p.y-baseS(s))/max(NIVEL-baseS(s),1.),0.,1.2); vCrista=v; vAbre=abreS(s); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: GLSL_AGUA + /* glsl */`varying vec3 vP,vN; varying float vAlto,vCrista,vAbre;
        void main(){ if(vAbre<.015||(uSub>.5&&vAbre<.3)) discard; vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec3 n=normalize(vN); float perto=exp(-D*.022), alto=clamp(vAlto,0.,1.); vec2 q=vec2(vP.z,vP.y);
          // ondulação larga dobra a vista; a fina só acende os reflexos
          vec2 r1=texture2D(uRelevo,q*vec2(.036,.017)+vec2(0.,uTempo*.022)).xy*2.-1., r2=texture2D(uRelevo,q*vec2(.19,.052)+vec2(.3,uTempo*.085)).xy*2.-1., r3=texture2D(uRelevo,q*vec2(.62,.17)+vec2(.7,uTempo*.24)).xy*2.-1.; vec3 nl=normalize(n+vec3(0.,r1.y*.42+r2.y*.10,r1.x*.50+r2.x*.16)), nm=normalize(n+vec3(0.,r1.y*.45+r2.y*.24,r1.x*.55+r2.x*.30)), nf=normalize(n+vec3(0.,r1.y*.5+r2.y*.46+r3.y*.40*perto,r1.x*.6+r2.x*.52+r3.x*.46*perto));
          vec3 luzE=uSolCor*.95+uAmbCeu*.85, luz=uSolCor*.66+uAmbCeu*.78; vec3 c=dentro(vP,refract(-V,nl,.752)); float at=pow(max(dot(-V,uSolDir),0.),4.); c+=vec3(.06,.50,.46)*uSolCor*(pow(alto,5.)*.30+at*alto*.42);
          // reflexo: a outra parede embaixo, o céu em cima
          float nv=clamp(dot(nm,V),.05,1.), F=.022+.978*pow(1.-nv,5.); vec3 R=reflect(-V,nm), cr=normalize(vec3(R.x,abs(R.y)+.2,R.z)); vec4 nu=corNuvem(cr); vec3 ceu=mix(corCeu(cr),nu.rgb,nu.a*.85), par=massaCor(clamp(alto+R.y*.9,0.,1.))*luz; c=mix(c,mix(par,ceu,smoothstep(.45,.95,R.y+alto*.28)),clamp(F,0.,.62));
          // gotas compridas, fios d'água e brilho do sol
          float zona=smoothstep(.42,.68,texture2D(uCampo,q*vec2(.021,.012)+vec2(.1,uTempo*.012)).r); float g1=texture2D(uCampo,vec2(vP.z*.62+sin(vP.y*.35)*.03,vP.y*.075+uTempo*.24)).b, g2=texture2D(uCampo,vec2(vP.z*.23+.4,vP.y*.017+uTempo*.10)).g; float gota=smoothstep(.82,.92,g1)*(.12+zona)*(.30+.70*alto), fio=smoothstep(.70,.92,g2)*zona*(.25+.75*alto); c=mix(c,luzE*vec3(.62,.93,.92),clamp(fio*.24,0.,.4)); c+=luzE*vec3(.80,1.,.98)*gota*mix(.35,.95,perto); vec3 Hs=normalize(uSolDir+V); float h=max(dot(nf,Hs),0.); c+=uSolCor*vec3(.80,1.,1.)*(pow(h,320.)*1.1*(.10+zona)+pow(h,36.)*.05)*(.3+.7*alto);
          // névoa de espuma que sobe do pé e renda na crista que cai
          float hp=max(vP.y-baseS(-vP.z),0.); vec2 e=vec2(vP.z*.085,vP.y*.105-uTempo*.045); float d1=texture2D(uCampo,e).r; e+=(d1-.5)*.35; float e1=texture2D(uCampo,e*1.15).b, e2=texture2D(uCampo,e*vec2(3.7,2.9)-vec2(0.,uTempo*.09)).b, e3=texture2D(uCampo,vec2(vP.z*.95,vP.y*.62-uTempo*.42)).g; float pe=exp(-hp*.36)*1.12, cri=smoothstep(.70,.84,vCrista)*(1.-smoothstep(.90,.985,vCrista))*.74, rs=1.-smoothstep(1.,7.,NIVEL-baseS(-vP.z)); pe=max(pe,rs*.55*exp(-abs(vP.y-NIVEL+.2)*2.)); float esp=smoothstep(.40,1.02,max(pe,cri)*.85+(e1*.70+e2*.36-.60)*.95+(e3-.5)*.14)*smoothstep(.02,.20,max(pe,cri)); c=mix(c,mix(vec3(.10,.46,.51),vec3(.70,.90,.90),smoothstep(.25,1.05,esp+(e2-.5)*.6))*luzE*(.74+.30*alto),clamp(esp*1.05,0.,.95));
          // a borda de cima já é mar aberto
          float tp=max(smoothstep(.885,.945,vCrista),rs*smoothstep(.6,.84,vCrista)*.8)*(1.-.75*clamp(esp,0.,1.)); if(tp>0.){ vec3 nt=normalize(vec3(r1.x*.10+r2.x*.16,1.,r1.y*.10+r2.y*.16)); float ft=.02+.98*pow(1.-clamp(dot(nt,V),0.,1.),5.); vec3 Rt=reflect(-V,nt), ct=normalize(vec3(Rt.x,abs(Rt.y)+.02,Rt.z)); vec4 na=corNuvem(ct); c=mix(c,mix(massaCor(.52)*luz,mix(corCeu(ct),na.rgb,na.a*.8),ft),tp); }
          gl_FragColor=vec4(nevoa(c,vP),1.); }` })); m.frustumCulled = false; m.renderOrder = 2; obj.add(m);
  }
  return { obj, u };
}
/** Recorta a superfície onde a fenda abre, e dá à água a cor de baía rasa. */
export const GLSL_TOPO = GLSL_FENDA + /* glsl */`void marCorte(vec3 p){ float s=-p.z, d=p.x-centroS(s); if(s>8.&&s<1246.&&abs(d)<meiaS(s,NIVEL,d<0.?-1.:1.)+.5&&abreS(s)>.03) discard; }
vec3 marExtra(vec3 c,vec3 p,vec3 n,vec3 V,float D){ float s=-p.z, d=p.x-centroS(s); float m=meiaS(s,NIVEL,d<0.?-1.:1.); if(s>8.&&s<1246.&&abs(d)<m+6.*min(abreS(s)*3.,1.)) discard; float prof=NIVEL-baseS(s); float raso=(1.-smoothstep(0.,9.,prof))*smoothstep(70.,0.,abs(d)); c=mix(c,vec3(.05,.48,.45)*(uSolCor*.6+uAmbCeu*.6),raso*.42*(1.-pow(1.-clamp(dot(n,V),0.,1.),3.))); vec4 a=texture2D(uCampo,p.xz*.045+uTempo*.004), b=texture2D(uCampo,p.xz*.13-uTempo*.006); float rede=1.-smoothstep(.0,.055,abs(a.r*.6+b.r*.4-.5)); c=mix(c,vec3(.70,.88,.88)*(uSolCor*.8+uAmbCeu*.6),rede*.34/(1.+D*.012)); float ma=smoothstep(.40,.05,prof+(b.b-.5)*.55)*step(prof,.7)*step(abs(d),90.); return mix(c,vec3(.85,.93,.92)*(uSolCor*.8+uAmbCeu*.7),ma*.8); }`;

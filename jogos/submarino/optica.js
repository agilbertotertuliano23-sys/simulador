// A luz dentro d'água: o vermelho some primeiro, o azul vai mais fundo, e no escuro só existe o que o farol alcança.
import * as T from 'three';

export const GLSL_AGUA = /* glsl */`
uniform vec3 uSol,uLuzP,uLuzD,uSubP,uSubF; uniform vec4 uSonar; uniform float uT,uLuzF,uSonarF,uMetros; uniform sampler2D tCaus,uCampo,uRelevo;
vec3 desce(float y){ return exp(min(y,0.)*vec3(.050,.0225,.0150)); }
vec3 agua(vec3 d,float y){ float c=pow(max(d.y*.5+.5,0.),1.5); vec3 b=mix(vec3(.004,.060,.095),vec3(.055,.46,.56),c); return b*exp(min(y,0.)*vec3(.036,.0225,.0155))+vec3(.0008,.0034,.0076)*(.55+c); }
vec3 molhar(vec3 cor,vec3 P){ vec3 v=P-cameraPosition; float D=length(v); vec3 T_=exp(-D*vec3(.030,.0125,.0105)); return cor*T_+agua(v/max(D,.01),cameraPosition.y)*(1.-exp(-D*.0132)); }
float caustica(vec3 P){ vec2 q=(P.xz-uSol.xz/uSol.y*P.y*.75)/uMetros; float a=texture2D(tCaus,q).r, b=texture2D(tCaus,q*.61+.37).r; return mix(1.,a*.65+b*.55,exp(min(P.y,0.)*.034)); }
float sombraSub(vec3 P){ vec3 q=P-uSubP; float t=-dot(q,uSol); if(t<0.) return 1.; vec3 c=q+uSol*t, l=normalize(cross(uSubF,vec3(0.,1.,0.))); float r=length(vec3(dot(c,uSubF)/3.7,dot(c,l)/2.3,c.y/1.5)); return 1.-.72*(1.-smoothstep(.55,1.25+t*.05,r))*exp(-t*.02); }
vec3 farol(vec3 P,vec3 N){ vec3 L=uLuzP-P; float d=length(L); L/=d; float c=dot(-L,uLuzD), k=smoothstep(.76,.95,c)+.10*smoothstep(.2,.9,c); return vec3(1.,.94,.82)*exp(-d*vec3(.040,.014,.013))*uLuzF*k*(max(dot(N,L),0.)*.92+.08)*26./(6.+d*d*.036); }
vec3 iluminar(vec3 P,vec3 N,float ao){ vec3 s=desce(P.y); float nl=max(dot(N,uSol),0.); return s*(vec3(1.50,1.44,1.30)*nl*caustica(P)*sombraSub(P)+vec3(.13,.36,.44)*(N.y*.45+.55)*ao)+farol(P,N)*ao+vec3(.0012,.0026,.0042)*(N.y*.4+.6); }
vec3 eco(vec3 P){ float d=distance(P,uSonar.xyz)-uSonar.w; float f=exp(-abs(d)*.55)+step(d,0.)*exp(d*.030)*.16*(.4+step(.86,fract(P.y*.25))); return vec3(.10,.85,1.)*f*uSonarF; }`;

export function criarOptica(ruido, caus) {
  return { uSol: { value: new T.Vector3(-0.30, 0.86, 0.40).normalize() }, uLuzP: { value: new T.Vector3() }, uLuzD: { value: new T.Vector3(0, 0, -1) }, uLuzF: { value: 0 }, uSubP: { value: new T.Vector3() }, uSubF: { value: new T.Vector3(0, 0, -1) }, uSonar: { value: new T.Vector4(0, 0, 0, 9999) }, uSonarF: { value: 0 }, uT: { value: 0 }, uMetros: { value: caus.metros }, tCaus: { value: caus.textura }, uCampo: { value: ruido.campo }, uRelevo: { value: ruido.relevo } };
}
/** Material submerso. cor: GLSL que preenche `cor` (vec3), `n` (normal), `ao` e `emi`; mexe: GLSL que move `p` no vértice. */
export function material(o, { cor, mexe = '', antes = '', uniforms = {}, vert = '', ...resto }) {
  return new T.ShaderMaterial({ uniforms: { ...o, ...uniforms }, ...resto,
    vertexShader: /* glsl */`uniform float uT; varying vec3 vP,vN,vO,vNo,vCor; varying vec2 vUv; ${vert}
      void main(){ vec3 p=position, nn=normal; vUv=uv; vO=position; vNo=normal; vCor=vec3(1.); mat4 M=modelMatrix;
      #ifdef USE_INSTANCING
        M=modelMatrix*instanceMatrix;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vCor=instanceColor;
      #endif
      vec3 base=(M*vec4(0.,0.,0.,1.)).xyz; ${mexe}
      vec4 w=M*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(M)*nn); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_AGUA + `varying vec3 vP,vN,vO,vNo,vCor; varying vec2 vUv; ${antes}
      void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP), cor=vCor, emi=vec3(0.); float ao=1.; if(!gl_FrontFacing) n=-n; ${cor}
      vec3 c=cor*iluminar(vP,n,ao)+emi+eco(vP)*(.35+cor); gl_FragColor=vec4(molhar(c,vP),1.); }` });
}

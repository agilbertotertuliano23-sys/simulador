// A pele do mar bravo: cristas quebrando, rendas de espuma ao vento, esteira do barco, arrebentação nas pedras e o clarão das luzes. E a chuva.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { GLSL_LUZ } from './luzes.js';
import { X0, Z0, LARG, PROF } from './costa.js';

export const RASTRO = 14;
export const uniformesMar = (mapa) => ({ uFundo: { value: mapa }, uBarcoI: { value: new T.Matrix4() }, uRastro: { value: Array.from({ length: RASTRO }, () => new T.Vector4(0, 0, 1, 0)) }, uBarco: { value: new T.Vector4() }, uBravo: { value: 1 } });
export const GLSL_MAR = GLSL_LUZ.replace(GLSL_AMB, '') + /* glsl */`
uniform sampler2D uFundo; uniform mat4 uBarcoI; uniform vec4 uRastro[${RASTRO}],uBarco; uniform float uBravo;
vec3 marExtra(vec3 c,vec3 p,vec3 n,vec3 V,float D){
  float junto=0.; if(D<70.){ vec3 b=(uBarcoI*vec4(p,1.)).xyz; float t=(4.5-b.z)/9.6; if(t>-.25&&t<1.12){ float w=t>.40?1.72*max(0.,1.-pow(min((t-.40)/.60,1.),2.5)):1.72-.40*pow(min((.40-t)/.40,1.),2.); if(t>0.&&t<1.&&abs(b.x)<w-.07&&b.y<1.28+.8*max(0.,(t-.35)/.65)) discard; junto=smoothstep(1.5,.0,abs(b.x)-w)*smoothstep(-.25,.0,t)*smoothstep(1.12,.95,t)*uBarco.w; } }
  vec2 dv=normalize(vec2(.22,1.)), q=vec2(dot(p.xz,dv),dot(p.xz,vec2(-dv.y,dv.x))); float t=uTempo, lod=1./(1.+D*.006);
  vec4 a=texture2D(uCampo,p.xz*.043+vec2(t*.012,-t*.008)), b=texture2D(uCampo,p.xz*.15-vec2(t*.02,t*.015)), s=texture2D(uCampo,q*vec2(.0075,.046)+vec2(-t*.02,0.)), fino=texture2D(uCampo,p.xz*.52+vec2(t*.03,0.)); float renda=mix(.5,a.b*.55+b.b*.45,.25+.75*lod);
  float cr=smoothstep(.35,1.55,vCr+(s.r-.5)*1.1), esp=smoothstep(.42,.86,cr*.66+(renda-.47)*1.55+(s.g-.3)*.35+(b.a-.5)*.55+(fino.g-.4)*.30*lod)*smoothstep(.02,.35,cr)*uBravo; esp+=smoothstep(.34,.66,s.g*.80+(renda-.5)*.75)*.42*uBravo*(.30+.70*smoothstep(-.9,.7,vCr));
  // esteira e bigode de proa
  vec2 db=p.xz-uBarco.xy; if(dot(db,db)<12000.){ float e=0.; for(int i=0;i<${RASTRO - 1};i++){ vec4 A=uRastro[i],B=uRastro[i+1]; if(A.w<=0.||B.w<=0.) continue; vec2 ab=B.xy-A.xy, ap=p.xz-A.xy; float k=clamp(dot(ap,ab)/max(dot(ab,ab),.001),0.,1.), l=length(ap-ab*k), ida=mix(A.z,B.z,k), lg=1.3+ida*4.6; e=max(e,(1.-ida)*mix(A.w,B.w,k)*(smoothstep(lg,lg*.25,l)*.75+.55*exp(-pow((l-lg*.86)/(.35+ida*.7),2.)))); } esp=max(esp,smoothstep(.25,.85,e*1.25+(renda-.5)*.9+(fino.g-.4)*.3)*min(1.,e*1.8)); esp=max(esp,junto*smoothstep(.30,.7,fino.b*.5+b.b*.5+junto*.35)); }
  // arrebentação
  float f=texture2D(uFundo,(p.xz-vec2(${X0}.,${Z0}.))/vec2(${LARG}.,${PROF}.)).r; esp=max(esp,smoothstep(.45,.9,smoothstep(-3.4,-.4,f)*(.72+.28*sin(t*1.1+p.x*.05+p.z*.07))+(renda-.5)*.7)*(.35+.65*uBravo));
  float az=smoothstep(.2,1.7,vCr)*(.5+.5*uBravo); c+=vec3(.010,.125,.165)*az*az*(uAmbCeu.b*3.2+uSolCor.b*.8)*(.4+.6*max(dot(-V,normalize(vec3(uSolDir.x,0.,uSolDir.z))),0.));
  vec3 eb; vec3 N=normalize(n+vec3(b.r-.5,0.,b.a-.5)*.5*lod); vec3 l=lampadas(p,N,V,.22,eb); c+=eb*.055+l*vec3(.010,.022,.026);
  vec3 luzE=uSolCor*(.35+max(dot(N,uSolDir),0.)*1.3)+uAmbCeu*1.75+l*.85; esp=clamp(esp,0.,1.); return mix(c,vec3(.74,.84,.90)*luzE*(.60+.55*fino.g*lod+.2*(1.-lod)),esp*.92); }
`;

/** Chuva inclinada pelo vento: traços presos numa caixa em volta da câmera. */
export function criarChuva(u, n = 3200) {
  const g = new T.InstancedBufferGeometry(), sem = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) sem[i] = Math.random(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sem', new T.InstancedBufferAttribute(sem, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...u, uForca: { value: 1 }, uVelC: { value: new T.Vector3() } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: /* glsl */`attribute vec4 sem; uniform float uTempo,uForca; uniform vec3 uVelC; varying float vA; varying vec3 vP; varying float vX; const vec3 CX=vec3(46.,26.,46.);
      void main(){ vec3 vel=vec3(3.5,-17.-sem.w*5.,8.); vec3 b=sem.xyz*CX+vel*uTempo; vec3 c=cameraPosition; vec3 p=mod(b-c+CX*.5,CX)-CX*.5+c; vec3 r=vel-uVelC; vec3 d=normalize(r), V=normalize(p-c); vec3 l=normalize(cross(d,V)); float D=length(p-c); p+=d*(position.y-.5)*(.45+length(r)*.022)+l*position.x*(.0045+D*.00055);
        vA=sem.w<uForca?smoothstep(.8,3.,D)*smoothstep(25.,12.,D):0.; vP=p; vX=position.x; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL_LUZ + 'varying float vA,vX; varying vec3 vP; void main(){ if(vA<.01) discard; vec3 e; vec3 V=normalize(cameraPosition-vP); vec3 l=lampadas(vP,V,V,.6,e); gl_FragColor=vec4(uAmbCeu*1.5+uSolCor*.35+l*.30,vA*.34*(1.-vX*vX)); }' })); m.frustumCulled = false; m.renderOrder = 22; return m;
}

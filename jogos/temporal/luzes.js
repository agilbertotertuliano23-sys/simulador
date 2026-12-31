// Luzes da noite: três lampiões, o holofote do barco, o facho do farol e o relâmpago, num trecho comum a todos os materiais.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';

export const criarLuzes = () => ({
  uLamp: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 0)) }, uHolo: { value: new T.Vector4() }, uHoloD: { value: new T.Vector3(0, 0, -1) },
  uFarol: { value: new T.Vector4() }, uFarolA: { value: 0 }, uPisca: { value: 0 },
});
export const GLSL_LUZ = GLSL_AMB + /* glsl */`
uniform vec4 uLamp[3],uHolo,uFarol; uniform vec3 uHoloD; uniform float uFarolA,uPisca;
const vec3 COR_LAMP=vec3(1.,.50,.17), COR_FAROL=vec3(1.,.95,.80);
/** Brilho físico simples (GGX) de uma luz na direção L. */
float espelha(vec3 n,vec3 V,vec3 L,float rug){ vec3 H=normalize(L+V); float nh=max(dot(n,H),0.), lh=max(dot(L,H),.1), a=rug*rug, d=nh*nh*(a*a-1.)+1.00001; return a*a/(d*d)/(4.*max(lh*lh,.1)*(rug+.5)); }
/** Facho do farol no ponto p (0..1). */
float facho(vec3 p){ vec3 d=p-uFarol.xyz; float D=length(d.xz)+.01, a=atan(d.x,-d.z)-uFarolA; a=abs(mod(a+1.5708,3.14159)-1.5708); float l=.030+3./D; return exp(-a*a/(l*l))*exp(-pow((d.y+D*.030)/(6.+D*.075),2.))*uFarol.w*smoothstep(4.,22.,D)/(1.+D*D*.0000045); }
float holo(vec3 p){ vec3 d=p-uHolo.xyz; float D=length(d); float c=dot(d/D,uHoloD); return smoothstep(.930,.985,c)*uHolo.w/(1.+D*D*.0011); }
/** Luz difusa das lâmpadas; esp devolve o brilho. */
vec3 lampadas(vec3 p,vec3 n,vec3 V,float rug,out vec3 esp){ vec3 s=vec3(0.); esp=vec3(0.); for(int i=0;i<3;i++){ vec3 d=uLamp[i].xyz-p; float r=dot(d,d); vec3 L=d/sqrt(r+.02); float q=uLamp[i].w*max(dot(n,L)*.85+.15,0.)/(.35+r); s+=COR_LAMP*q; esp+=COR_LAMP*q*espelha(n,V,L,rug); }
  float h=holo(p); if(h>.001){ vec3 L=normalize(uHolo.xyz-p); float q=h*(max(dot(n,L),0.)*.8+.2); s+=COR_FAROL*q; esp+=COR_FAROL*q*espelha(n,V,L,rug); }
  float f=facho(p); if(f>.001){ vec3 L=normalize(uFarol.xyz-p); float q=f*(max(dot(n,L),0.)*.75+.25); s+=COR_FAROL*q; esp+=COR_FAROL*q*espelha(n,V,L,rug)*.6; } return s; }
`;

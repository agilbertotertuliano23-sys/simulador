// Luz comum da rodovia: postes periódicos, asfalto molhado, neve e os quatro estágios da imagem (malha, argila, material, final).
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';

/** Distância entre postes, em metros. Os shaders dependem dela. */
export const POSTE = 40;

export function criarLuz(amb) {
  return { ...amb, uEstA: { value: 3 }, uEstB: { value: 3 }, uFrente: { value: 2000 }, uFoco: { value: new T.Vector3() }, uMolhado: { value: 0 }, uNeveQ: { value: 0 }, uNoite: { value: 0 },
    uRua: { value: new T.Vector4(1, 0, 0, 0) } }; // cosseno e seno do rumo da pista, posição lateral e distância do carro
}

export const GLSL_CENA = GLSL_AMB + /* glsl */`
uniform float uEstA,uEstB,uFrente,uMolhado,uNeveQ,uNoite; uniform vec3 uFoco; uniform vec4 uRua;
#define LAMP vec3(1.,.62,.30)
float hash2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float estagio(vec3 p){ return length(p-uFoco)<uFrente?uEstB:uEstA; }
float beiraE(vec3 p){ float d=abs(length(p-uFoco)-uFrente), l=mix(.10,5.,smoothstep(2.,220.,uFrente)); return exp(-d/l)*step(.5,abs(uEstB-uEstA))*smoothstep(1200.,300.,uFrente); }
/** fim: imagem pronta; cor: só a tinta; fio: linhas da malha. */
vec3 compor(vec3 fim,vec3 cor,vec3 n,float fio,float ao,vec3 p){ float e=estagio(p); vec3 c;
  if(e<.5) c=mix(vec3(.001,.004,.007),vec3(.02,.34,.62),fio)*exp(-length(p-cameraPosition)*.004);
  else if(e<1.5) c=vec3(.40,.41,.40)*(.30+.70*clamp(n.y*.6+.4,0.,1.)+.16*max(dot(n,vec3(-.5,.3,.8)),0.))*ao;
  else if(e<2.5) c=cor*(.42+.60*clamp(n.y*.5+.5,0.,1.))*ao;
  else c=fim;
  return c+vec3(.30,.85,1.25)*beiraE(p); }
/** Ponto do mundo em coordenadas da pista: x lateral, y distância percorrida. */
vec2 naPista(vec3 p){ vec2 d=p.xz-uFoco.xz; return vec2(d.x*uRua.x+d.y*uRua.y+uRua.z,d.x*uRua.y-d.y*uRua.x+uRua.w); }
/** Luz dos postes num ponto baixo da pista. */
float postes(vec2 q){ float s=mod(q.y+${(POSTE / 2).toFixed(1)},${POSTE.toFixed(1)})-${(POSTE / 2).toFixed(1)}; float a=s*s*.55+(q.x-8.8)*(q.x-8.8), b=s*s*.55+(q.x+10.5)*(q.x+10.5); return 1./(1.+a*.020+a*a*.0006)+1./(1.+b*.020+b*b*.0006); }
/** Reflexo dos postes: onde o raio cruza a altura das lâmpadas. larg: espalhamento. */
float espelhoPostes(vec3 p,vec3 R,vec2 q,float larg){ if(R.y<.012) return 0.; float k=(9.2-p.y)/R.y; if(k>420.) return 0.; vec2 d=vec2(R.x*uRua.x+R.z*uRua.y,R.x*uRua.y-R.z*uRua.x)*k+q; float s=mod(d.y+${(POSTE / 2).toFixed(1)},${POSTE.toFixed(1)})-${(POSTE / 2).toFixed(1)}; float w=larg*(1.+k*.02); float v=exp(-s*s/(w*w*9.)); return (exp(-(d.x-8.8)*(d.x-8.8)/(w*w))+exp(-(d.x+10.5)*(d.x+10.5)/(w*w)))*v*smoothstep(420.,120.,k); }
vec3 mundoR(vec3 R,vec3 chao){ vec3 d=normalize(vec3(R.x,max(R.y,.012),R.z)); vec3 s=corCeu(d); vec4 nu=corNuvem(d); s=mix(s,nu.rgb,nu.a*.95); return mix(chao,s,smoothstep(-.10,.05,R.y)); }
/** Linhas de uma grade g (em células), com espessura de um pixel. */
float linhas(vec2 g,float diag){ vec2 w=max(fwidth(g),1e-5); vec2 f=abs(fract(g)-.5); float a=max(smoothstep(.5-w.x*1.3,.5-w.x*.2,f.x),smoothstep(.5-w.y*1.3,.5-w.y*.2,f.y)); float h=g.x-g.y, wd=max(fwidth(h),1e-5); a=max(a,diag*.7*smoothstep(.5-wd*1.2,.5-wd*.2,abs(fract(h)-.5))); return a*(1.-.75*smoothstep(.25,.8,max(w.x,w.y))); }
`;

/** Material das peças simples (rodas, postes, muretas, caminhões): cor por vértice; acima de 1 é luz própria. */
export function matPeca(luz, { brilho = 0.25, dupla = false, uniforms = {} } = {}) {
  return new T.ShaderMaterial({ side: dupla ? T.DoubleSide : T.FrontSide, uniforms: { ...luz, uBrilho: { value: brilho }, uAcende: { value: 1 }, ...uniforms },
    vertexShader: /* glsl */`attribute vec3 color; varying vec3 vP,vN,vC,vO;
      #ifdef USE_INSTANCING
        attribute vec4 corI;
      #endif
      void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=color; vO=position;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p; n=mat3(instanceMatrix)*n; if(color.r>.985&&color.g>.985&&color.b>.985&&color.r<1.01) vC=corI.rgb; if(color.r>1.4&&color.g<.3) vC*=1.+corI.a*2.5;
      #endif
        p=modelMatrix*p; vP=p.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: GLSL_CENA + /* glsl */`varying vec3 vP,vN,vC,vO; uniform float uBrilho,uAcende;
      void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); if(dot(n,V)<0.) n=-n; vec3 cor=min(vC,vec3(1.)); float emi=step(1.05,max(vC.r,max(vC.g,vC.b)));
        float neve=uNeveQ*smoothstep(.35,.75,n.y+(texture2D(uCampo,vP.xz*.21).b-.5)*.8); cor=mix(cor,vec3(.80,.81,.83),neve*(1.-emi));
        vec2 q=naPista(vP); float nv=max(dot(n,V),.02), fr=(.03+.97*pow(1.-nv,5.))*uBrilho; vec3 R=reflect(-V,n);
        vec3 luz=uSolCor*max(dot(n,uSolDir),0.)*3.0+mix(uAmbChao,uAmbCeu,n.y*.5+.5)*1.8+LAMP*postes(q)*uNoite*(.35+.65*max(n.y,0.))*.9*exp(-vP.y*.05);
        vec3 c=cor*luz+mundoR(R,uAmbChao*.4)*fr+uSolCor*pow(max(dot(normalize(uSolDir+V),n),0.),60.)*uBrilho*1.5; c=mix(c,vC*uAcende,emi);
        c=nevoa(c,vP); vec3 an=abs(n); vec2 g=(an.y>.6?vP.xz:an.x>an.z?vP.zy:vP.xy)*1.6; gl_FragColor=vec4(compor(c,mix(cor,vC,emi),n,linhas(g,1.),1.,vP),1.); }` });
}

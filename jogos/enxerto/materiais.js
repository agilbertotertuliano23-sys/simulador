// Materiais do que fica na mão: projeção própria (a luneta aproxima o mundo, não o rifle), metal, laca e luzes locais.
import * as T from 'three';
import { GLSL_CEU } from './ceu.js';

const PERTO = 0.015, LONGE = 4;
/** Uniforms que todas as peças da mão dividem. */
export function criarLuzes(ceu, ruido) {
  return { ...ceu.u, uCampo: { value: ruido.campo }, uRelevo: { value: ruido.relevo }, uProjA: { value: new T.Matrix4() }, uVistaMundo: { value: new T.Matrix3() },
    uMenta: { value: 0.25 }, uMentaPos: { value: new T.Vector3() }, uLamp: { value: 0 }, uLampPos: { value: new T.Vector3() }, uFino: { value: 0 }, uLun: { value: new T.Vector3() }, uHolo: { value: 0 }, uHoloPos: { value: new T.Vector3() } };
}
export function projetar(u, fov, aspecto) { const f = 1 / Math.tan(fov * Math.PI / 360); u.uProjA.value.set(f / aspecto, 0, 0, 0, 0, f, 0, 0, 0, 0, -(LONGE + PERTO) / (LONGE - PERTO), -2 * LONGE * PERTO / (LONGE - PERTO), 0, 0, -1, 0); }

/** Vértice: projeta com a lente da mão e guarda a peça no começo da faixa de profundidade, sempre à frente do mundo. */
export const PROJ = /* glsl */`uniform mat4 uProjA; vec4 projA(vec4 mv){ vec4 p=uProjA*mv; p.z=((p.z/max(p.w,1e-5)+1.)*.055-1.)*p.w; return p; }\n`;
/** Fragmento: reflexos. Os painéis quentes ficam presos ao olhar, como luz de estúdio. */
export const REFL = GLSL_CEU + /* glsl */`uniform mat3 uVistaMundo; uniform float uMenta,uLamp,uHolo,uFino; uniform vec3 uLun; uniform vec3 uMentaPos,uLampPos,uHoloPos;
vec3 paineis(vec3 R,float ru){ float a=atan(R.x,R.z), v=smoothstep(-.80,-.30,R.y)*(1.-smoothstep(.55,.95,R.y)), s=.05+ru*.55, k=1./(1.+ru*3.2);
  float p1=1.-smoothstep(.10,.10+s,abs(a+.92)), p2=1.-smoothstep(.17,.17+s,abs(a-.70)), p3=1.-smoothstep(.035,.035+s,abs(a-1.32)); return (vec3(1.50,1.12,.70)*(p1*1.05+p2*1.25)+vec3(1.0,1.02,1.10)*p3*1.1)*v*k; }
vec3 refl(vec3 Rv,float ru){ return lerEnv(uVistaMundo*Rv,ru*5.5)*.92+paineis(Rv,ru); }
vec3 estudio(vec3 n){ return vec3(.98,.93,.95)*(max(dot(n,vec3(-.30,.46,.84)),0.)*.62+max(dot(n,vec3(.78,-.10,.62)),0.)*.20); }
vec3 locais(vec3 p,vec3 n){ vec3 a=uMentaPos-p; float d=dot(a,a); vec3 c=vec3(.03,.95,.62)*uMenta*(.012/(d*3.2+.012))*max(dot(n,a)/sqrt(d+1e-6)*.7+.3,0.); a=uLampPos-p; d=dot(a,a); c+=vec3(.80,.90,1.)*uLamp*(.010/(d*3.+.010))*max(dot(n,a)/sqrt(d+1e-6)*.75+.25,0.); a=uHoloPos-p; d=dot(a,a); c+=vec3(.03,.22,1.)*uHolo*(.02/(d*2.2+.02))*max(dot(n,a)/sqrt(d+1e-6)*.6+.4,0.); return c; }
`;

/** Material das peças gravadas. pintura: GLSL opcional que mexe em cor, rug, met, luzP e nm (objeto em vO). */
export function matPeca(luz, env, { pintura = '', decl = '', uniforms = {}, laca = 1 } = {}) {
  const m = new T.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.92 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PROJ}attribute vec4 cor,mat; varying vec4 vCor,vMat; varying vec3 vO,vNo;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvCor=cor; vMat=mat; vO=position; vNo=normal;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position=projA(mvPosition);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${REFL}varying vec4 vCor,vMat; varying vec3 vO,vNo; uniform sampler2D uCampo,uRelevo; float pRug=.4,pMet=0.,pLuz=0.,pAO=1.,pLaca=0.; vec3 pNm=vec3(0.);\n${decl}`)
      .replace('#include <color_fragment>', /* glsl */`if(uLun.z>0.&&distance(gl_FragCoord.xy,uLun.xy)<uLun.z) discard; { vec3 cor=vCor.rgb*vCor.rgb; float rug=vMat.x, met=vMat.y, luzP=vMat.z, borda=vMat.w, ao=vCor.a; vec3 an=abs(vNo); vec2 q=an.x>max(an.y,an.z)?vO.yz:an.y>an.z?vO.xz:vO.xy; vec4 c1=texture2D(uCampo,q*7.),c2=texture2D(uCampo,q*31.),r2=texture2D(uRelevo,q*24.); pLaca=(1.-met)*smoothstep(.5,.3,rug);
        #define PECA
        ${pintura || /* glsl */`float lasca=smoothstep(.30,.62,borda+(c2.r-.5)*.55+(c1.a-.5)*.35); vec3 base=met>.5?vec3(.62,.60,.57):vec3(.93,.90,.94); float claro=met>.5?.55:.42; cor=mix(cor,base,lasca*claro*step(luzP,.1)); rug=mix(rug,met>.5?.18:.30,lasca*.6);
        float suja=smoothstep(.75,.25,ao)*(.5+c1.r*.8); cor*=1.-suja*.45; rug=clamp(rug+(c2.a-.5)*.16*(1.-pLaca*.7)+suja*.12+smoothstep(.55,.8,c1.b)*.07,.05,1.); if(met>.5) cor*=.88+.24*c1.a; pNm=vec3(r2.xy*2.-1.,0.)*(.012+.03*step(.5,rug));`}
        pRug=rug; pMet=met; pLuz=luzP; pAO=ao; diffuseColor.rgb=cor; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pRug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pMet;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+pNm);')
      .replace('#include <aomap_fragment>', /* glsl */`{ vec3 vd=normalize(vViewPosition), R=reflect(-vd,normal); float nv=clamp(dot(normal,vd),0.,1.), so=clamp(pow(nv+pAO,exp2(-14.*pRug-1.))-1.+pAO,0.,1.); reflectedLight.indirectDiffuse*=pAO; reflectedLight.indirectSpecular*=so; reflectedLight.directDiffuse*=mix(.45,1.,pAO); reflectedLight.directSpecular*=mix(.3,1.,pAO);
        vec3 f0=mix(vec3(.04),diffuseColor.rgb,pMet), F=f0+(max(vec3(1.-pRug),f0)-f0)*pow(1.-nv,5.); reflectedLight.indirectSpecular+=paineis(R,pRug)*F*so; float lc=pLaca*${laca.toFixed(2)}*(.045+.95*pow(1.-nv,5.)); reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,refl(R,.04)*so,lc); reflectedLight.indirectDiffuse*=1.-lc;
        vec3 loc=locais(-vViewPosition,normal)+estudio(normal)*(.45+.55*pAO); totalEmissiveRadiance+=loc*(diffuseColor.rgb*(1.-pMet)+F*.55*(1.-pRug))*(.35+.65*pAO); totalEmissiveRadiance+=diffuseColor.rgb*pLuz*(.62+uMenta*.45); }`);
  };
  m.customProgramCacheKey = () => 'peca' + pintura.length + decl.length + laca; return m;
}

const VIDRO_V = PROJ + 'varying vec3 vP,vN,vO; void main(){ vO=position; vec4 mv=modelViewMatrix*vec4(position,1.); vP=mv.xyz; vN=normalMatrix*normal; gl_Position=projA(mv); }';
/** Vidro: reflexo por Fresnel, borda grossa que refrata o céu e uma segunda reflexão na parede de dentro. faceta: GLSL que mexe na normal n e em corpo. */
export function matVidro(luz, { lado = T.FrontSide, tinta = [0.86, 0.93, 1.0], corpo = 0.05, borda = 0.55, faceta = '', uniforms = {}, decl = '', forca = 1, painel = 1, afina = 0 } = {}) {
  const m = new T.ShaderMaterial({ side: lado, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, uniforms: { ...luz, ...uniforms }, vertexShader: VIDRO_V,
    fragmentShader: `#define PAINEL ${painel.toFixed(2)}\n` + REFL + /* glsl */`varying vec3 vP,vN,vO; uniform sampler2D uCampo,uRelevo; ${decl} void main(){ if(uLun.z>0.&&distance(gl_FragCoord.xy,uLun.xy)<uLun.z) discard; vec3 V=normalize(-vP), n=normalize(vN)*(gl_FrontFacing?1.:-1.); float corpo=${corpo.toFixed(3)}, ru=.03; vec3 extra=vec3(0.); vec2 q=vec2(atan(vO.y,vO.x)*.05,vO.z); n=normalize(n+vec3(texture2D(uRelevo,q*5.).xy*2.-1.,0.)*.010); ${faceta}
      float nv=clamp(dot(n,V),0.,1.), f=.045+.955*pow(1.-nv,${lado === T.BackSide ? '3.2' : '4.2'}); vec3 Rv=reflect(-V,n); vec3 ev=lerEnv(uVistaMundo*Rv,ru*5.5+.8); vec3 c=(ev*1.15/(1.+ev*.55)+paineis(Rv,.10)*vec3(1.05,.92,.66)*PAINEL)*f; float sujo=texture2D(uCampo,q*9.).a*texture2D(uCampo,q*3.1).r; corpo+=smoothstep(.22,.55,sujo)*.030;
      float b=pow(1.-nv,2.4)*${borda.toFixed(2)}; vec3 rf=lerEnv(uVistaMundo*refract(-V,n,.70),1.5)*vec3(${tinta.join(',')}); float a=clamp(corpo+b,0.,.92); c+=rf*a*(.86-.42*b); vec3 loc=locais(vP,n)+locais(vP,-n)*.6; c+=loc*(.05+b*.45)+extra; a=clamp(a+f*.55,0.,.96); gl_FragColor=vec4(c,a)*(${forca.toFixed(2)}-uFino*${afina.toFixed(2)}); }` });
  return m;
}

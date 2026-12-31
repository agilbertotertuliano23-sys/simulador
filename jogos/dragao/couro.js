// Couro de dragão: textura de escamas gerada na GPU e a luz (brilho físico, céu refletido, luz da água por baixo e sombra própria).
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { passe } from '../../nucleo/passe.js';

/** 1024² repetível: rg = inclinação da escama, b = altura (0 = sulco), a = acaso por escama. */
export function escamas(renderer) {
  const alvo = new T.WebGLRenderTarget(1024, 1024, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8 });
  passe(renderer, alvo, new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: passe.VERT, fragmentShader: /* glsl */`varying vec2 vUv; const float N=20.;
    vec3 hh(vec2 p){ p=mod(p,N); vec3 q=vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9))); return fract(sin(q)*43758.5453); }
    float vn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      #define V(o) fract(sin(dot(mod(i+o,per),vec2(12.9898,78.233)))*43758.5453)
      return mix(mix(V(vec2(0,0)),V(vec2(1,0)),f.x),mix(V(vec2(0,1)),V(vec2(1,1)),f.x),f.y); }
    vec2 alt(vec2 uv){ vec2 p=uv*N; float par=mod(floor(p.y),2.); float a=9.,b=9.,id=0.; vec2 da=vec2(0.);
      for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 c=vec2(floor(p.x)+float(i),floor(p.y)+float(j)); float o=mod(c.y,2.)*.5; vec3 r=hh(c); vec2 s=vec2(c.x+.5+o+(r.x-.5)*.34,c.y+.5+(r.y-.5)*.30); vec2 d=(p-s)*vec2(1.,.86); float l=length(d)*(1.-.16*(r.z-.5)); if(l<a){ b=a; a=l; id=r.z; da=d; } else if(l<b) b=l; }
      float beira=smoothstep(.015,.20,b-a); float h=beira*(.60+.40*(1.-a*a*1.6))+da.y*.36*beira; h-=.10*(1.-smoothstep(.0,.05,abs(da.x)))*beira; h+=(vn(uv*160.,160.)-.5)*.10+(vn(uv*60.,60.)-.5)*.12; return vec2(h,id); }
    void main(){ float e=1./1024.; vec2 c=alt(vUv); float dx=alt(vUv+vec2(e,0.)).x-alt(vUv-vec2(e,0.)).x, dy=alt(vUv+vec2(0.,e)).x-alt(vUv-vec2(0.,e)).x; gl_FragColor=vec4(clamp(vec2(-dx,-dy)*2.6*.5+.5,0.,1.),clamp(c.x*.8+.1,0.,1.),c.y); }` }));
  return alvo.texture;
}

/** Trecho comum aos materiais do dragão. Espera uVulto (r = profundidade vista do sol, a = cobertura). */
export const GLSL_COURO = GLSL_AMB + /* glsl */`
uniform vec4 uLume[2]; uniform sampler2D uVulto,uEscama; uniform mat4 uMVulto; uniform float uBrasa,uSobreAgua;
vec3 lume(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<2;i++){ vec3 d=uLume[i].xyz-p; float r=dot(d,d); s+=vec3(1.,.40,.11)*uLume[i].w*max(dot(n,d)/sqrt(r+1.),0.)/(1.+r*.0032); } return s; }
/** Sombra que o dragão faz nele mesmo. */
float propria(vec3 p,vec3 n){ vec4 q=uMVulto*vec4(p+n*.10,1.); vec3 c=q.xyz*.5+.5; float s=0.; for(int i=0;i<5;i++){ vec2 o=(i==0?vec2(0.):i==1?vec2(1.,.4):i==2?vec2(-.4,1.):i==3?vec2(-1.,-.4):vec2(.4,-1.))*.0014; vec4 t=texture2D(uVulto,c.xy+o); s+=t.a>.95&&c.z-.0022>t.r?0.:1.; } return s*.2; }
/** Luz física: rug = aspereza, ao = quanto do céu o ponto vê. */
vec3 iluminar(vec3 cor,vec3 n,vec3 V,vec3 p,float rug,float f0,float ao,float sol){
  float nl=max(dot(n,uSolDir),0.), nv=max(dot(n,V),.03); vec3 H=normalize(uSolDir+V); float nh=max(dot(n,H),0.), lh=max(dot(uSolDir,H),.1), a=rug*rug, d=nh*nh*(a*a-1.)+1.00001; float D=a*a/(d*d), esp=D/(4.*max(lh*lh,.1)*(rug+.5))*f0*1.15;
  float F=f0+(1.-f0)*pow(1.-nv,5.)*(1.-rug*.75); vec3 R=reflect(-V,n); vec3 ceu=mix(mix(uAmbChao,vec3(.016,.085,.080)*(uSolCor*.7+uAmbCeu*.5),uSobreAgua),corCeu(normalize(vec3(R.x,max(R.y,.02)+rug*.12,R.z))),smoothstep(-.35-rug*.3,.25+rug*.3,R.y));
  vec3 baixo=mix(uAmbChao,vec3(.020,.075,.066)*(uSolCor*.9+uAmbCeu*.6),uSobreAgua); vec3 amb=mix(baixo,uAmbCeu,smoothstep(-1.,1.,n.y))*1.55*ao;
  return cor*(uSolCor*nl*sol*3.1+amb+lume(p,n)*3.)+uSolCor*esp*nl*sol*3.1+ceu*F*ao*.8; }
`;

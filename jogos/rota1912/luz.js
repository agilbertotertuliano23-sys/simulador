// Luz do 41° Norte: as horas do dia 14 de abril, os sinalizadores e o reflexo do céu nas superfícies.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { mistura, suave } from '../../nucleo/util.js';

export const criarSinais = () => ({ uSinal: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uNoite: { value: 0 }, uAcesas: { value: 0 } });
export const GLSL_SINAL = GLSL_AMB + /* glsl */`
uniform vec4 uSinal[4]; uniform float uNoite,uAcesas; const vec3 COR_SINAL=vec3(1.,.70,.42);
vec3 sinais(vec3 p,vec3 n,vec3 V,out vec3 esp){ vec3 s=vec3(0.); esp=vec3(0.); for(int i=0;i<4;i++){ if(uSinal[i].w<.01) continue; vec3 d=uSinal[i].xyz-p; float r=dot(d,d); vec3 L=d/sqrt(r+1.); float q=uSinal[i].w/(1.+r*.00016); s+=COR_SINAL*q*(max(dot(n,L),0.)*.9+.1); esp+=COR_SINAL*q*pow(max(dot(n,normalize(L+V)),0.),40.); } return s; }
vec3 ceuEm(vec3 d,float rug){ vec3 e=normalize(vec3(d.x,abs(d.y)+.02+rug*.1,d.z)); vec3 c=corCeu(e); vec4 q=corNuvem(e); return mix(c,q.rgb,q.a*(1.-rug*.5)); }
`;
// [sol, zênite, horizonte, névoa, luz do céu, luz de baixo, nuvem clara, nuvem escura, exposição, altura do sol]
const HORAS = [
  [[1.0, 0.93, 0.82], [0.055, 0.170, 0.440], [0.40, 0.55, 0.72], [0.46, 0.58, 0.72], [0.30, 0.42, 0.60], [0.08, 0.11, 0.16], [1.02, 0.98, 0.93], [0.38, 0.43, 0.52], 0.95, 0.52],
  [[1.15, 0.66, 0.34], [0.060, 0.130, 0.330], [0.86, 0.55, 0.36], [0.62, 0.45, 0.38], [0.28, 0.31, 0.44], [0.08, 0.08, 0.11], [1.25, 0.82, 0.55], [0.34, 0.30, 0.38], 0.98, 0.17],
  [[0.42, 0.13, 0.07], [0.016, 0.034, 0.105], [0.34, 0.16, 0.16], [0.14, 0.10, 0.15], [0.085, 0.095, 0.180], [0.022, 0.026, 0.045], [0.40, 0.21, 0.21], [0.060, 0.062, 0.115], 1.20, 0.03],
  [[0.050, 0.065, 0.105], [0.0035, 0.0065, 0.018], [0.013, 0.020, 0.042], [0.0085, 0.0135, 0.029], [0.016, 0.023, 0.046], [0.0035, 0.006, 0.012], [0.036, 0.046, 0.080], [0.008, 0.011, 0.023], 1.70, 0.34],
];
const NOMES = ['uSolCor', 'uZenite', 'uHorizonte', 'uNevoaCor', 'uAmbCeu', 'uAmbChao', 'uNuvemLuz', 'uNuvemSombra'];
/** f de 0 (tarde) a 3 (noite fechada). Devolve a exposição. */
export function aplicarHora(amb, u, f) { const i = Math.min(2, Math.floor(f)), t = suave(0, 1, f - i), A = HORAS[i], B = HORAS[i + 1]; NOMES.forEach((n, k) => amb[n].value.setRGB(mistura(A[k][0], B[k][0], t), mistura(A[k][1], B[k][1], t), mistura(A[k][2], B[k][2], t))); u.uNoite.value = suave(1.4, 2.8, f); u.uAcesas.value = suave(1.1, 2.0, f); const alt = f < 2 ? mistura(A[9], B[9], t) : mistura(0.03, 0.34, suave(2.2, 3, f)); amb.uSolDir.value.set(-0.40 + 0.75 * suave(2.1, 2.9, f), alt, -0.86).normalize(); return mistura(A[8], B[8], t); }
export const ESTRELAS = /* glsl */`uniform float uNoite; float hz(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
vec3 ceuExtra(vec3 d,vec3 c){ c=max(c-uSolCor*(smoothstep(.99955,.99985,dot(d,uSolDir))*7.)*uNoite,vec3(0.)); /* 14 de abril de 1912 foi noite sem lua */ float m=max(dot(d,uSolDir),0.); c+=uSolCor*pow(m,18.)*.30*(1.-uNoite); if(uNoite>.02&&d.y>-.01){ vec3 s=vec3(0.); for(int i=0;i<2;i++){ float k=i==0?120.:210.; vec3 p=d*k, id=floor(p), f=fract(p)-.5; float h=hz(id+float(i)*7.); if(h>.965){ vec3 o=(vec3(hz(id+3.),hz(id+5.),hz(id+9.))-.5)*.6; float r=length(f-o); s+=mix(vec3(.75,.85,1.),vec3(1.,.86,.66),hz(id+11.))*exp(-r*r*(i==0?70.:55.))*pow((h-.965)/.035,3.)*(i==0?3.2:1.3); } } float via=exp(-pow(dot(d,normalize(vec3(.55,.35,.75)))*3.4,2.)); s+=vec3(.020,.024,.036)*via*(.4+texture2D(uCampo,d.xz*.7+d.y*.3).r*1.3); vec4 n=corNuvem(d); c+=s*uNoite*(1.-n.a)*smoothstep(-.01,.12,d.y); } return c; }`;

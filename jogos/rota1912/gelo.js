// Os icebergs: cinco na rota do navio, um tabular onde dá para pousar e outros em volta. E a pele do mar parado, que espelha tudo.
import * as T from 'three';
import { pedra } from '../../nucleo/formas.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { fbm, sorteio } from '../../nucleo/ruido.js';
import { suave } from '../../nucleo/util.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { GLSL_SINAL } from './luz.js';

export const ROTA = [[-6, -1330, 40], [14, -1850, 46], [-16, -2370, 42], [10, -2890, 52], [-4, -3420, 66]];
export const MESA = { x: -430, z: -1180, r: 74, topo: 15 };
export function criarGelo(amb, u) {
  const obj = new T.Group(), mat = materialTerreno(amb, { neve: 0xa9b6c4, escala: 0.75, neveLim: 0.10, agua: 0.4, ambForca: 1.25 }); Object.assign(mat.uniforms, u); mat.fragmentShader = mat.fragmentShader.replace(/^[\s\S]*?varying vec3 vP,vN;/, () => GLSL_SINAL + 'varying vec3 vP,vN;').replace('vec3 c=cor*luz+emi', 'vec3 espS; luz+=sinais(vP,N,V,espS)*2.7; vec3 c=cor*luz+emi*min(1.,(uAmbCeu.g+uSolCor.g*.5)*1.1)+espS*(.05+brilho*.2)');
  const r = sorteio(77), r1 = () => r() * 2 - 1, lista = ROTA.map(([x, z, raio], i) => ({ x, z, r: raio, rota: true, i, visto: 0, avisado: false, bateu: false, k: i % 3, gira: i * 1.7, alt: 0.62 + (i % 2) * 0.16 })); for (let i = 0; i < 22; i++) { const lado = i % 2 ? 1 : -1, raio = 14 + r() ** 2 * 62; lista.push({ x: lado * (330 + r() * 1700), z: 700 - r() * 5200, r: raio, k: i % 3, gira: r() * 6.28, alt: 0.45 + r() * 0.5 }); }
  const formas = [0, 1, 2].map((k) => { const g = pedra(11 + k * 5, 3, { planos: 13 + k * 3, rugas: 0.17, detalhe: 7 }), p = g.attributes.position, w = g.attributes.peso; for (let i = 0; i < p.count; i++) w.setXYZW(i, 0, suave(-0.05, 0.35, p.getY(i)), 0, 1); return g; }), o = new T.Object3D();
  formas.forEach((g, k) => { const q = lista.filter((b) => b.k === k), m = new T.InstancedMesh(g, mat, q.length); g.setAttribute('luzI', new T.InstancedBufferAttribute(new Float32Array(q.length * 2).fill(1), 2)); q.forEach((b, i) => { o.position.set(b.x, b.r * 0.10, b.z); o.rotation.set(0, b.gira, 0); o.scale.set(b.r, b.r * b.alt, b.r * 0.86); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; obj.add(m); });
  // iceberg tabular
  { const n = 72, a = 26, P = [], N = [], W = [], L = [], I = [], R = (t) => MESA.r * (0.86 + 0.26 * fbm(Math.cos(t) * 1.6, 3, Math.sin(t) * 1.6, 4)), alt = [-14, -3, 0.4, 5, 10, 13.6, MESA.topo - 0.3, MESA.topo, MESA.topo + 0.15, MESA.topo + 0.4]; const raio = [1.04, 1.03, 0.97, 1.0, 0.985, 0.975, 0.955, 0.92, 0.6, 0.001]; for (let j = 0; j < alt.length; j++) for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, q = R(t) * raio[j] * (j < 7 ? 1 + 0.05 * fbm(Math.cos(t) * 7, alt[j] * 0.18, Math.sin(t) * 7, 3) : 1); P.push(Math.cos(t) * q, alt[j] + (j > 6 ? fbm(Math.cos(t) * q * 0.03, 1, Math.sin(t) * q * 0.03, 2) * 0.5 : 0), Math.sin(t) * q * a / 26); N.push(0, 1, 0); W.push(0, j > 6 ? 1 : j === 6 ? 0.7 : 0, 0, 1); L.push(1, 1); } for (let j = 0; j < alt.length - 1; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i; I.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('peso', new T.Float32BufferAttribute(W, 4)); g.setAttribute('luz', new T.Float32BufferAttribute(L, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.position.set(MESA.x, 0, MESA.z); obj.add(m); }
  return { obj, lista };
}
/** Piso para o caça: água em 0 ou o tampo do iceberg tabular. */
export const piso = (x, z) => (Math.hypot(x - MESA.x, z - MESA.z) < MESA.r * 0.84 ? MESA.topo + 0.1 : 0);

export const uniformesMar = (espelho, lista) => ({ tEspelho: { value: espelho.alvo.texture }, uMatEsp: { value: espelho.matriz }, uGelo: { value: [...lista.filter((b) => b.rota).map((b) => new T.Vector4(b.x, b.z, b.r, 1)), new T.Vector4(MESA.x, MESA.z, MESA.r, 1)] }, uNavio: { value: new T.Vector4() }, uJato: { value: new T.Vector4() }, uEsteira: { value: 1 } });
export const GLSL_MAR = GLSL_SINAL.replace(GLSL_AMB, '') + /* glsl */`uniform sampler2D tEspelho; uniform mat4 uMatEsp; uniform vec4 uGelo[6],uNavio,uJato; uniform float uEsteira;
vec3 marExtra(vec3 c,vec3 p,vec3 n,vec3 V,float D){
  float lod=1./(1.+D*.004), t=uTempo; vec4 b=texture2D(uCampo,p.xz*.09-vec2(t*.010,t*.007)), f=texture2D(uCampo,p.xz*.31+vec2(t*.02,0.)); vec3 fundo=uFunda*(uAmbCeu*2.4+uSolCor*(.25+max(n.y*uSolDir.y,0.)))*1.6;
  // gelo submerso clareando a água em volta
  for(int i=0;i<6;i++){ vec4 g=uGelo[i]; float d=length(p.xz-g.xy)/g.z; if(d<2.1) fundo+=vec3(.03,.27,.32)*(uAmbCeu*1.5+uSolCor*.5)*(1.-smoothstep(.75,1.75+b.r*.4,d))*.62; }
  // o jato de sustentação abre um círculo na água
  float jt=0.; vec2 dj=p.xz-uJato.xy; float rj=length(dj); if(uJato.z>.01){ float R=9.+uJato.w*.55; float o=sin(rj*1.15-t*17.)*exp(-pow((rj-R)/(R*.75),2.))*uJato.z; n=normalize(n+vec3(dj.x,0.,dj.y)/max(rj,.1)*o*.35); jt=uJato.z*smoothstep(.35,.75,exp(-pow((rj-R)/(R*.42),2.))*.8+(b.b-.5)*.8+(f.g-.4)*.4); }
  float nv=max(dot(n,V),.02), fr=.022+.978*pow(1.-nv,5.); vec4 q=uMatEsp*vec4(p,1.); vec2 uvE=q.xy/q.w; vec3 vista=vec3(n.x,0.,n.z); vec3 e=texture2D(tEspelho,clamp(uvE+vec2(n.x*uMatEsp[0][0]+n.z*uMatEsp[2][0],abs(n.z)*.4+abs(n.x)*.4)*.045*(.3+.7*lod),.002,.998)).rgb;
  c=mix(fundo,e,clamp(fr*1.04,0.,1.)); vec3 H=normalize(uSolDir+V); float h=max(dot(n,H),0.); c+=uSolCor*(pow(h,380.)*4.+pow(h,60.)*.16)*(1.-uNoite);
  // esteira do navio no referencial dele: espuma ao longo do casco, faixa atrás e o V das ondas
  vec2 dn=p.xz-uNavio.xy; float s=uNavio.z, k=uNavio.w; vec2 l=vec2(dn.x*k+dn.y*s,-dn.x*s+dn.y*k); float ax=abs(l.x), at=l.y-126., esp=0.; if(uEsteira>.01){ if(abs(l.y)<136.){ float w=14.2*(l.y<-54.?max(0.,1.-pow((-54.-l.y)/81.,2.15)):1.); esp=(1.-smoothstep(w-.4,w+2.6+(l.y+135.)*.034,ax))*smoothstep(-137.,-120.,l.y)*.74; } if(at>0.&&at<1500.) esp=max(esp,exp(-at/360.)*.62*(1.-smoothstep(5.+at*.012,17.+at*.035,ax))); float vz=l.y+128.; if(vz>0.&&vz<1100.) esp=max(esp,exp(-vz/210.)*.50*exp(-pow((ax-10.-vz*.24)/(3.4+vz*.03),2.))); esp*=uEsteira; }
  esp=smoothstep(.36,.86,esp+(b.b*.42+f.b*.38*lod+(texture2D(uCampo,p.xz*.021+.3).b*(.20+.38*(1.-lod)))-.5)*1.05)*step(.03,esp); vec3 eb; vec3 ls=sinais(p,n,V,eb); vec3 luzE=uSolCor*(.3+max(dot(n,uSolDir),0.)*1.5)+uAmbCeu*1.9+ls*1.5; c=mix(c,vec3(.78,.84,.88)*luzE,clamp(esp*.74+jt*.8,0.,.95)); return c+eb*.10+ls*vec3(.004,.010,.012); }
`;

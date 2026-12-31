// O vale do Dragão: lago comprido entre paredões, ilhas de pedra, arcos, cascatas, pinheiros e as dez piras.
import * as T from 'three';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { fbm, cristas, sorteio } from '../../nucleo/ruido.js';
import { suave, limitar } from '../../nucleo/util.js';
import { criarRelevo } from '../../nucleo/relevo.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { arco } from '../../nucleo/formas.js';
import { espalhar } from '../../nucleo/ladrilhos.js';
import { textura } from '../../nucleo/tela2d.js';
import { juntar } from '../../nucleo/geo.js';
import { Mar } from '../../nucleo/mar.js';

export const X0 = -1500, Z0 = -1900, LARG = 3000, PROF = 3800;
export const meio = (z) => 230 * Math.sin(z / 430) + 90 * Math.sin(z / 190 + 1);
export const meia = (z) => (172 + 58 * Math.sin(z / 260 + 0.6) + 28 * Math.sin(z / 97)) * suave(1790, 1560, Math.abs(z));
/** Cascatas: [z, lado, altura do paredão, largura]. */
export const QUEDAS = [[1010, -1, 150, 26], [470, 1, 185, 34], [-240, -1, 170, 30], [-820, 1, 205, 40], [-1330, -1, 160, 28]];
/** Ilhas de pedra: [x relativo ao meio, z, raio, altura]. */
const ILHAS = [[70, 880, 62, 74], [-85, 610, 44, 38], [40, 190, 74, 96], [-70, -60, 40, 30], [95, -470, 66, 88], [-60, -720, 52, 58], [30, -1120, 80, 112], [-90, -1400, 46, 44]].map(([x, z, r, h]) => ({ x: x + meio(z), z, r, h }));
export const ARCOS = [[760, 74, 78], [20, 84, 92], [-930, 78, 86]].map(([z, vao, alt], i) => ({ x: meio(z) + [40, -40, 20][i], z, vao, alt, raio: 15 }));

export function altura(x, z) {
  const c = meio(z), lado = x < c ? -1 : 1, w = meia(z), n1 = fbm(x * 0.011, 3, z * 0.011, 3), d = Math.abs(x - c) - w + n1 * 46;
  let h; if (d < 0) h = -(1 - Math.exp(d / 34)) * 30 + n1 * 5 * suave(0, -30, d); else {
    let p = suave(-0.02, 0.22, fbm(lado * 7.3, 1.7, z * 0.0042, 2)), alt = 105 + 70 * fbm(lado * 3.1, 5, z * 0.006, 2); for (const [qz, ql, qh] of QUEDAS) if (ql === lado) { const k = suave(210, 90, Math.abs(z - qz)); p = Math.max(p, k); alt = alt + (qh - alt) * k; }
    const r = cristas(x * 0.0026 + 5, 0, z * 0.0026, 5), monte = suave(40, 640, d) * (150 + 470 * r * r), pe = 5 * (1 - Math.exp(-d / 9)) + d * 0.10; h = pe + p * alt * suave(6, 46, d + 10 * cristas(x * 0.02, 1, z * 0.02, 2)) + monte * (1 - p * 0.25) + suave(4, 60, d) * (cristas(x * 0.016, 2, z * 0.016, 3) - 0.45) * 34;
  }
  for (const i of ILHAS) { const q = Math.hypot(x - i.x, z - i.z) / i.r; if (q < 1.7) { const f = q + (cristas(x * 0.03, 4, z * 0.03, 3) - 0.5) * 0.55; h = Math.max(h, -28 + (i.h + 28) * suave(1.25, 0.42, f)); } }
  return h;
}

const SOMBRA = /* glsl */`uniform sampler2D uVulto; uniform mat4 uMVulto; uniform vec4 uLume[2];
  float solD(vec3 p){ vec4 q=uMVulto*vec4(p,1.); vec2 u=q.xy*.5+.5; if(min(u.x,u.y)<0.||max(u.x,u.y)>1.) return 1.; float a=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.)*.006; a+=texture2D(uVulto,u+o).a; } return 1.-a*.25*.86; }
  vec3 lume(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<2;i++){ vec3 d=uLume[i].xyz-p; float r=dot(d,d); s+=vec3(1.,.40,.11)*uLume[i].w*(.35+.65*max(dot(n,d)/sqrt(r+1.),0.))/(1.+r*.0032); } return s; }`;

const LAGO = SOMBRA + /* glsl */`uniform sampler2D uFundo; uniform vec4 uQuedas[5]; uniform vec4 uMarola;
  vec2 fundo(vec2 p){ return texture2D(uFundo,(p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${LARG.toFixed(1)},${PROF.toFixed(1)})).rg; }
  vec3 marExtra(vec3 c,vec3 p,vec3 n,vec3 V,float D){
    vec2 f0=fundo(p.xz); float pr0=max(-f0.x,0.), nv=max(dot(n,V),.02); vec2 q=p.xz-V.xz/max(V.y,.30)*min(pr0,9.)*.7-n.xz*min(pr0,8.)*1.4; float pr=max(-fundo(q).x,.05); pr=mix(pr,pr0,.35);
    vec4 a=texture2D(uCampo,q*.0085), b=texture2D(uCampo,q*.034), g=texture2D(uCampo,q*.13); float alga=smoothstep(.40,.60,a.b*.45+b.r*.35+g.a*.2); float perto=exp(-D*.0035);
    vec3 leito=mix(vec3(.50,.50,.30),vec3(.050,.15,.030),alga)*(.55+.9*mix(.5,g.a,perto)); float ca=1.-abs(texture2D(uCampo,q*.045+n.xz*.35+uTempo*.012).r-texture2D(uCampo,q*.052-uTempo*.010).r)*5.; leito*=1.+max(ca,0.)*max(ca,0.)*1.1*exp(-pr*.12)*perto;
    float sol=f0.y*solD(p); vec3 luz=uSolCor*max(uSolDir.y,.0)*3.0*sol+uAmbCeu*1.5; float cam=pr*(1.+.55/max(V.y,.35)); vec3 ab=exp(-vec3(.235,.030,.060)*cam); vec3 esp=mix(vec3(.018,.30,.155),vec3(.004,.120,.200),smoothstep(7.,27.,pr+a.g*6.));
    vec3 agua=leito*luz*ab+esp*luz*(1.-exp(-cam*.085)); vec3 R=reflect(-V,n); R.y=abs(R.y)+.015; vec3 ref=corCeu(R); vec4 nu=corNuvem(normalize(R+vec3(0.,.06,0.))); ref=mix(ref,nu.rgb,nu.a*.8);
    float tapa=0., dd=45.; vec3 cm=uNevoaCor; for(int i=0;i<4;i++){ vec3 s=p+R*dd; float h=fundo(s.xz).x; float t=smoothstep(0.,dd*.10,h-s.y); if(t>tapa){ tapa=t; cm=mix(vec3(.050,.062,.040)*(uSolCor*1.4+uAmbCeu*1.5),uNevoaCor,1.-exp(-pow((dd+D)*uNevoaDens,1.35))); } dd*=2.1; } ref=mix(ref,cm,tapa*.92);
    float fr=.02+.98*pow(1.-nv,5.); fr*=.86; c=mix(agua,ref,fr); vec3 H=normalize(uSolDir+V); float hh=max(dot(n,H),0.); c+=uSolCor*(pow(hh,520.)*5.+pow(hh,90.)*.16)*sol;
    float esq=0.; for(int i=0;i<5;i++){ float r=length(p.xz-uQuedas[i].xy); esq=max(esq,smoothstep(uQuedas[i].z*2.3,uQuedas[i].z*.5,r+(b.r-.5)*30.)); }
    float beira=smoothstep(1.1,.15,pr0+(b.b-.5)*1.2)*step(.0,pr0); vec2 m=p.xz-uMarola.xy; float rm=length(m); esq=max(esq,uMarola.w*exp(-rm*rm*.010)*.9); float es=smoothstep(.42,.72,texture2D(uCampo,p.xz*.055+n.xz*.1-uTempo*.01).b*.6+g.r*.4+max(esq,beira*.55)*.62-.20)*max(esq,beira*.7); c=mix(c,vec3(.86,.93,.93)*luz*.52,clamp(es,0.,.92)); c+=lume(p,n)*(.05+fr*.6);
    return c; }`;

const tufo = () => textura(128, 128, (x) => { const s = sorteio(5); x.clearRect(0, 0, 128, 128); x.lineCap = 'round'; for (let i = 0; i < 170; i++) { const a = -1.571 + (s() - 0.5) * 2.9, r = 8 + s() * 44, cx = 64 + (s() - 0.5) * 84, l = 80 + Math.floor(s() * 175); x.strokeStyle = `rgb(${l},${l},${l})`; x.lineWidth = 1.2 + s() * 1.8; x.beginPath(); x.moveTo(cx, 112 - s() * 40); x.lineTo(cx + Math.cos(a) * r, 104 + Math.sin(a) * r); x.stroke(); } }, { cor: false });
function pinheiro() {
  const p = [], nr = [], u = [], q = [], s = sorteio(12), N = 48; for (let i = 0; i < N; i++) { const y = 0.10 + 0.86 * (i / N), r = 0.23 * (1 - y) + 0.018, a = i * 2.399, c = Math.cos(a), d = Math.sin(a), k = p.length / 3, l = r * 1.0 + 0.03; const cx = c * r * 0.55, cz = d * r * 0.55; for (const [e, f] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const out = f ? -0.25 : 1; p.push(cx - d * e * l + c * out * r * 0.9, y + (f ? 0.17 : -0.06 - r * 0.25), cz + c * e * l + d * out * r * 0.9); nr.push(c * 0.9 + (s() - 0.5) * 0.5, 0.25 + s() * 0.5, d * 0.9 + (s() - 0.5) * 0.5); u.push(e * 0.5 + 0.5, f ? 1 : 0.1); } q.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(q); return g;
}
/** Peça de pedra com os atributos do material de terreno. */
const pedraria = (lista) => { const g = juntar(lista), n = g.attributes.position.count; g.setAttribute('peso', new T.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('luz', new T.BufferAttribute(new Float32Array(n * 2).fill(0.95), 2)); return g; };

export function criarVale(amb, sol, app) {
  const obj = new T.Group(), dirSol = sol.clone(), u = { uVulto: { value: null }, uMVulto: { value: new T.Matrix4() }, uLume: { value: [new T.Vector4(0, -999, 0, 0), new T.Vector4(0, -999, 0, 0)] } };
  const mat = materialTerreno(amb, { rochaA: 0x23211d, rochaB: 0x8d8676, gramaA: 0x18221a, gramaB: 0x4f5832, colunas: 0.75, escala: 0.62, neveLim: 0.42, agua: 0.4, areia: 0.8, ambForca: 1.7 }); Object.assign(mat.uniforms, u);
  mat.fragmentShader = mat.fragmentShader.replace('void main(){', SOMBRA + 'void main(){').replace(/vLuz\.x/g, 'solT').replace('// luz\n', 'float solT=vLuz.x*solD(vP);\n').replace('vec3 c=cor*luz+emi', 'luz+=lume(vP,N)*3.; vec3 c=cor*luz+emi');
  const relevo = criarRelevo({ altura, material: mat, x0: X0, z0: Z0, larg: LARG, prof: PROF, cel: 8, bloco: 47, sol: dirSol, minimo: -3, peso: (x, y, z, ny) => [suave(330, 190, y) * suave(1, 4, y), suave(210, 330, y + fbm(x * 0.01, 0, z * 0.01, 2) * 70), 0, 0] }); obj.add(relevo.obj);
  // fundo do lago e sol, numa textura só
  const L = 512, d = new Uint16Array(L * L * 2), hf = T.DataUtils.toHalfFloat; for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const x = X0 + (i + 0.5) / L * LARG, z = Z0 + (j + 0.5) / L * PROF; d[(j * L + i) * 2] = hf(relevo.chao(x, z)); d[(j * L + i) * 2 + 1] = hf(relevo.sombra(x, z)); }
  const fundo = new T.DataTexture(d, L, L, T.RGFormat, T.HalfFloatType); fundo.minFilter = fundo.magFilter = T.LinearFilter; fundo.needsUpdate = true;

  // cascatas: fitas que acompanham o paredão
  const quedas = [], mQ = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...amb, ...u }, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: GLSL_AMB + SOMBRA + /* glsl */`varying vec2 vUv; varying vec3 vP; void main(){ float t=uTempo; vec2 q=vec2(vUv.x*1.6,vUv.y*.011); float a=texture2D(uCampo,q*vec2(.55,1.)+vec2(0.,t*.23)).r, b=texture2D(uCampo,q*vec2(1.6,2.1)+vec2(.3,t*.42)).b, f=texture2D(uCampo,q*vec2(4.,3.)+vec2(.7,t*.75)).a; float x=abs(vUv.x*2.-1.); float k=smoothstep(1.,.45,x+(b-.5)*.9)*smoothstep(.22,.58,a*.45+b*.35+f*.25+(1.-x)*.18); vec3 c=vec3(.80,.90,.94)*(uSolCor*1.25*solD(vP)+uAmbCeu*1.25)*(.62+f*.55); gl_FragColor=vec4(nevoa(c,vP),k*.94); }` });
  for (const [z, l, , w] of QUEDAS) {
    const pts = []; let d0 = 0; const xl = (k) => meio(z) + l * (meia(z) + k); while (altura(xl(d0), z) > -1.5 && d0 > -90) d0 -= 2; while (altura(xl(d0), z) < 0 && d0 < 120) d0 += 1; let topo = 0; for (let k = d0; k < d0 + 130; k += 2) { const h = altura(xl(k), z); if (h > topo - 6) { pts.push([xl(k), h]); topo = Math.max(topo, h); } if (k > d0 + 24 && h - altura(xl(k - 8), z) < 5) break; }
    const P = [], U = [], I = []; let s = 0; const n = pts.length; for (let i = 0; i < n; i++) { const [x, h] = pts[i]; if (i) s += Math.hypot(x - pts[i - 1][0], h - pts[i - 1][1]); for (let k = 0; k <= 8; k++) { const f = k / 8 * 2 - 1, zz = z + f * w * (0.62 + 0.38 * (1 - h / Math.max(topo, 1))), hh = Math.max(h, i ? altura(x, zz) : -1); P.push(x - l * (3.2 + 2.4 * (1 - f * f)), i ? hh + 1.6 : -0.6, zz); U.push(k / 8, s); } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k++) { const a = i * 9 + k; I.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new T.Mesh(g, mQ); m.renderOrder = 12; obj.add(m); quedas.push({ x: pts[0][0] - l * 7, z, w, alt: topo });
  }
  const mar = new Mar(amb, { altura: 0.16, aneis: 128, setores: 128, primeiro: 1.6, razao: 1.055, aspereza: 0.62, uniforms: { ...u, uFundo: { value: fundo }, uQuedas: { value: quedas.map((q) => new T.Vector4(q.x, q.z, q.w, 0)) }, uMarola: { value: new T.Vector4() } }, glsl: LAGO }); obj.add(mar.obj);

  const esferas = []; for (const a of ARCOS) { const { geo, esferas: e } = arco({ ...a, base: -14, semente: a.z * 0.01, canal: 0, extra: 0 }); const m = new T.Mesh(geo, mat); obj.add(m); esferas.push(...e); }

  // piras: cinco nas ilhas, cinco na margem alta
  const piras = []; for (const i of [0, 2, 4, 6, 7]) { const q = ILHAS[i]; piras.push({ x: q.x, z: q.z }); } for (const [z, l, k] of [[1290, 1, 52], [330, -1, 40], [-300, 1, 46], [-640, -1, 44], [-1560, 1, 30]]) piras.push({ x: meio(z) + l * (meia(z) + k), z }); piras.sort((a, b) => b.z - a.z);
  const cil = (a, b, h, y, s = 12) => new T.CylinderGeometry(a, b, h, s, 1).translate(0, y, 0), torre = pedraria([cil(2.6, 4.2, 15, 7), cil(3.6, 3.0, 1.4, 15), cil(4.0, 2.4, 2.4, 16.8, 16), cil(3.1, 4.8, 2, 0.6), ...[0, 1, 2, 3].map((i) => new T.BoxGeometry(0.9, 3.6, 0.9).translate(3.7, 17.4, 0).rotateY(i * Math.PI / 2 + 0.785))]);
  for (const p of piras) { let y = 1e9; for (const [a, b] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) y = Math.min(y, relevo.chao(p.x + a, p.z + b)); p.y = y - 0.5 + 18.4; const m = new T.Mesh(torre, mat); m.position.set(p.x, y - 0.5, p.z); obj.add(m); esferas.push({ x: p.x, y: y + 6, z: p.z, r: 5 }, { x: p.x, y: y + 14, z: p.z, r: 4.6 }); p.acesa = 0; p.calor = 0; }

  // pinheiros
  const s = sorteio(77), lista = []; for (let k = 0; k < 60000 && lista.length < 5200; k++) { const z = -1750 + s() * 3500, l = s() < 0.5 ? -1 : 1, x = meio(z) + l * (meia(z) - 30 + s() ** 1.6 * 520), h = relevo.chao(x, z); if (h < 4 || h > 250 || Math.hypot(relevo.chao(x + 6, z) - h, relevo.chao(x, z + 6) - h) > 6.2 || fbm(x * 0.013, 9, z * 0.013, 2) < -0.10) continue; if (piras.some((p) => Math.hypot(p.x - x, p.z - z) < 13)) continue; const e = 9 + s() * 11; lista.push({ x, y: h - 0.6, z, e, giro: s() * 6.28, l: relevo.sombra(x, z), v: s() }); }
  const mP = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...amb, ...u, tF: { value: tufo() } }, vertexShader: 'attribute vec2 dado; varying vec3 vP,vN; varying vec2 vUv,vD; varying float vA; void main(){ vUv=uv; vD=dado; vec4 p=instanceMatrix*vec4(position,1.); vA=length(position.xz)*3.+position.y*.3; vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_AMB + SOMBRA + /* glsl */`uniform sampler2D tF; varying vec3 vP,vN; varying vec2 vUv,vD; varying float vA; void main(){ float a=texture2D(tF,vUv).r; if(a<.24) discard; float dc=length(vP-cameraPosition); if(dc<30.&&fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)>smoothstep(11.,30.,dc)) discard; vec3 n=normalize(vN); vec3 c=mix(vec3(.014,.026,.014),vec3(.090,.108,.042),clamp(vD.y*.45+a*.75-.22,0.,1.)); float l=max(dot(n,uSolDir)*.7+.3,0.)*vD.x*solD(vP); vec3 V=normalize(vP-cameraPosition); c*=uSolCor*(l*2.3+pow(max(dot(V,uSolDir),0.),4.)*1.1*vD.x)+mix(uAmbChao,uAmbCeu,.5+.5*n.y)*1.4*(.35+vA)+lume(vP,n)*3.; gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  const Q = new T.Quaternion(), A = new T.Vector3(), E = new T.Vector3(); obj.add(espalhar(pinheiro(), mP, lista, 260, (o, M) => M.compose(A.set(o.x, o.y, o.z), Q.setFromEuler(new T.Euler(0, o.giro, 0)), E.set(o.e, o.e * (1 + o.v * 0.35), o.e)), { dado: [2, (o) => [o.l, o.v]] }));

  return { obj, u, mar, piras, quedas, esferas, relevo, chao: relevo.chao, pinheiros: lista.length };
}
export const dentro = (x, z) => limitar(Math.max(Math.abs(z) - 1700, Math.abs(x - meio(z)) - 800), 0, 300);

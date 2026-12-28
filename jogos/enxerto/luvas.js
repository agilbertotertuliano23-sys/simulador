// As duas mãos enluvadas: a direita vem gravada, a esquerda é o espelho. Ossos, dedos que fecham até encostar e braço que aponta para o cotovelo.
import * as T from 'three';
import { lerPecas } from './modelo.js';
import { matPeca } from './materiais.js';

const V = (x, y, z) => new T.Vector3(x, y, z), S = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const DEDO = ['polegar', 'indicador', 'medio', 'anelar', 'minimo'];
/** Pose dos dedos: 20 números, quatro por dedo (três dobras e a abertura lateral). */
export const POSES = {
  aberta: [0.05, 0.08, 0.05, 0.05, 0.10, 0.12, 0.08, 0.06, 0.08, 0.10, 0.08, 0, 0.10, 0.12, 0.08, -0.05, 0.14, 0.14, 0.10, -0.10], solta: [0.20, 0.25, 0.20, 0.10, 0.35, 0.45, 0.30, 0.02, 0.45, 0.55, 0.35, 0, 0.52, 0.60, 0.40, -0.02, 0.58, 0.62, 0.42, -0.05],
  pinca: [0.52, 0.50, 0.34, 0.62, 0.92, 0.98, 0.42, 0, 0.62, 1.00, 0.60, 0, 0.70, 1.05, 0.65, 0, 0.80, 1.05, 0.70, 0] };

const LUVA = /* glsl */`{ float grao=c2.r*.5+texture2D(uCampo,q*64.).a*.5; float f=vNo.y+.10+(c1.a-.5)*.10; float palma=smoothstep(.03,-.03,f), z=vO.z;
  vec3 couro=mix(vec3(.030,.021,.018),vec3(.075,.056,.049),c1.r*.75+grao*.35); vec3 verde=mix(vec3(.010,.050,.016),vec3(.026,.125,.040),c1.a*.7+grao*.45); cor=mix(couro,verde,palma); rug=mix(.58,.50,palma)+(grao-.5)*.26;
  float cost=smoothstep(.10,.045,abs(f)); cor*=1.-cost*.62; float ponto=smoothstep(.32,.20,abs(fract(z*340.)-.5))*smoothstep(.055,.03,abs(f-.13)); cor=mix(cor,vec3(.17,.14,.115),ponto*.8);
  float gasto=smoothstep(.46,.78,borda+(c1.a-.5)*.5); cor=mix(cor,cor*2.3+.012,gasto*.65); rug-=gasto*.10;
  float placa=smoothstep(.0145,.0165,vO.y)*step(abs(vO.x-.003),.030)*smoothstep(-.074,-.070,z)*smoothstep(-.022,-.026,z); cor=mix(cor,vec3(.018,.017,.018),placa); rug=mix(rug,.36,placa); float ripa=smoothstep(.30,.15,abs(fract(z*210.)-.5)); pNm=vec3(0.,0.,(ripa-.5)*.30*placa);
  float dig=palma*smoothstep(-.118,-.130,z); float estria=abs(fract((z+vO.x*.6)*260.)-.5); cor*=1.-dig*smoothstep(.18,.05,estria)*.55; float marca=palma*smoothstep(-.030,-.034,z)*smoothstep(-.056,-.052,z)*step(abs(vO.x-.004),.013)*smoothstep(.16,.06,abs(fract((z-vO.x)*230.)-.5)); cor=mix(cor,vec3(.20,.36,.20),marca*.55);
  vec2 rg=r2.xy*2.-1., rf=texture2D(uRelevo,q*70.).xy*2.-1.; pNm+=vec3(rg.x+rf.x*.8,rg.y+rf.y*.8,0.)*.13; cor*=.55+.45*smoothstep(.15,.85,ao); met=0.; luzP=0.; pLaca=0.; }`;
const MANGA = /* glsl */`{ float grao=c2.r; if(vCor.r>.97&&vMat.y<.5){ float R=length(vO.xy), c=vO.x/max(R,1e-4), t=(vO.z-.012)/.36; float p=smoothstep(.36,.46,c)*smoothstep(.10,.15,t); vec3 pano=mix(vec3(.030,.025,.023),vec3(.078,.066,.060),c1.r*.7+grao*.4); float trama=texture2D(uCampo,q*90.).r; pano*=.75+trama*.5; vec3 claro=mix(vec3(.30,.27,.24),vec3(.52,.48,.44),c1.a*.6+grao*.4); cor=mix(pano,claro,p); rug=mix(.80,.50,p)+(grao-.5)*.2; float bd=smoothstep(.09,.02,abs(c-.41))*smoothstep(.10,.15,t); cor*=1.-bd*.75;
    float l=smoothstep(.022,.010,abs(c+.30))*step(vO.y,.0)*smoothstep(.16,.17,t)*smoothstep(.44,.43,t); cor=mix(cor,vec3(.30,1.,.30),l); luzP=l*.55; rug=mix(rug,.4,l); float cs=smoothstep(.035,.02,abs(c+.62)); cor*=1.-cs*.5; cor*=.6+.4*smoothstep(.2,.9,ao); pNm=vec3(r2.xy*2.-1.,0.)*.16; pLaca=0.; }
  else { float lasca=smoothstep(.40,.70,borda+(c2.r-.5)*.5); cor=mix(cor,vec3(.80,.78,.76),lasca*step(.5,met)*.5); rug+=(c2.a-.5)*.16; cor*=1.-smoothstep(.7,.2,ao)*.45; pNm=vec3(r2.xy*2.-1.,0.)*.015; } }`;

export async function criarLuvas(luz, env) {
  const { geos, dados } = await lerPecas('modelos/maos.bin'), couro = matPeca(luz, env, { pintura: LUVA, laca: 0 }), pano = matPeca(luz, env, { pintura: MANGA });
  const J = dados.dados?.dedos || dados.dedos;
  function mao(lado) {
    const raiz = new T.Group(), osso = Array.from({ length: 17 }, () => new T.Bone()); raiz.add(osso[0], osso[1]); const eixo = [], dir = [];
    J.forEach((f, k) => { for (let s = 0; s < 3; s++) { const o = osso[2 + k * 3 + s], p = s ? V(...f[s]).sub(V(...f[s - 1])) : V(...f[0]); o.position.copy(p); (s ? osso[1 + k * 3 + s] : osso[1]).add(o); const d = V(...f[s + 1]).sub(V(...f[s])); dir.push(d); eixo.push(d.clone().normalize().cross(k ? V(0, -1, 0) : V(0.62, -0.70, 0.30)).normalize()); } });
    raiz.updateMatrixWorld(true); const pele = new T.SkinnedMesh(geos.mao, couro); pele.bind(new T.Skeleton(osso), new T.Matrix4()); pele.frustumCulled = false; pele.castShadow = pele.receiveShadow = true; raiz.add(pele);
    for (const n of ['braco', 'metal', 'contas']) { const m = new T.Mesh(geos[n], pano); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = n === 'braco'; osso[0].add(m); }
    if (lado < 0) raiz.scale.x = -1; const atual = new Float32Array(20), q = new T.Quaternion(), e = V(0, 0, 0), z = V(0, 0, 1), inv = new T.Matrix4();
    /** Dobra os dedos conforme os 20 números. */
    function dedos(p) { for (let k = 0; k < 5; k++) { const [a, b, c, s] = [p[k * 4], p[k * 4 + 1], p[k * 4 + 2], p[k * 4 + 3]]; osso[2 + k * 3].quaternion.setFromAxisAngle(eixo[k * 3], a).premultiply(q.setFromAxisAngle(k ? e.set(0, 1, 0) : e.set(-0.25, -0.35, -0.90).normalize(), s)); osso[3 + k * 3].quaternion.setFromAxisAngle(eixo[k * 3 + 1], b); osso[4 + k * 3].quaternion.setFromAxisAngle(eixo[k * 3 + 2], c); } atual.set(p); }
    /** Aponta o antebraço para o cotovelo (no espaço do pai da mão), sem dobrar o punho além do limite. */
    function cotovelo(alvo, limite = 0.95) { raiz.updateMatrix(); e.copy(alvo).applyMatrix4(inv.copy(raiz.matrix).invert()).normalize(); const a = Math.acos(Math.min(1, Math.max(-1, e.z))); q.setFromUnitVectors(z, e); if (a > limite) q.slerp(new T.Quaternion(), 1 - limite / a); osso[0].quaternion.copy(q); }
    /** Fecha cada dedo até encostar na forma (distância no espaço em que a mão está). Devolve a pose. */
    function fechar(sdf, { base = POSES.aberta, abre = [0, 0, 0, 0, 0], max = [1.45, 1.75, 1.15], maxP = [0.95, 0.85, 0.95], folga = 0.0006, quais = [0, 1, 2, 3, 4] } = {}) {
      const p = Float32Array.from(base), pai = raiz.parent; pai?.remove(raiz); const w = V(0, 0, 0); for (const k of [0, 1, 2, 3, 4]) p[k * 4 + 3] += abre[k];
      for (const k of quais) { let preso = -1; for (let j = 0; j < 3; j++) p[k * 4 + j] = k ? -0.10 : -0.25; for (let i = 0; i < 90 && preso < 2; i++) { let anda = false; for (let j = preso + 1; j < 3; j++) { const m = (k ? max : maxP)[j]; if (p[k * 4 + j] < m) { p[k * 4 + j] = Math.min(m, p[k * 4 + j] + (j === 0 ? 0.030 : j === 1 ? 0.036 : 0.024)); anda = true; } } if (!anda) break; dedos(p); raiz.updateMatrixWorld(true);
        for (let s = 2; s > preso; s--) { const o = osso[2 + k * 3 + s], d = dir[k * 3 + s]; let bate = false; for (const t of s === 0 ? [0.55, 0.85] : [0.25, 0.55, 0.85, 1]) { w.copy(d).multiplyScalar(t).applyMatrix4(o.matrixWorld); if (sdf(w.x, w.y, w.z) < RAIO[k][s] + (RAIO[k][s + 1] - RAIO[k][s]) * t + folga) { bate = true; break; } } if (bate) { preso = s; break; } } } }
      pai?.add(raiz); return p; }
    return { obj: raiz, osso, dedos, cotovelo, fechar, atual, lado };
  }
  return { dir: mao(1), esq: mao(-1), couro, pano };
}
const RAIO = [[0.0170, 0.0132, 0.0118, 0.0088], [0.0112, 0.0101, 0.0092, 0.0078], [0.0114, 0.0104, 0.0094, 0.0080], [0.0109, 0.0099, 0.0090, 0.0077], [0.0098, 0.0089, 0.0081, 0.0070]];
/** Posição e giro da mão a partir do ponto em que a palma encosta: costas = para onde olha o dorso; braco = direção do punho para o cotovelo. */
export function apoio(ponto, costas, braco, { fundo = 0.0200, longe = 0.055, ao = 0 } = {}) {
  const y = V(...costas).normalize(), z = V(...braco); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z); return { p: V(...ponto).addScaledVector(y, fundo).addScaledVector(z, longe).addScaledVector(x, ao), q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)) };
}
export const suave = S;

// A costa: canal entre pedras, farol, boias de entrada, vila acesa e o trapiche do porto.
import * as T from 'three';
import { fbm, cristas, ruido, sorteio } from '../../nucleo/ruido.js';
import { suave, mistura, limitar } from '../../nucleo/util.js';
import { criarRelevo } from '../../nucleo/relevo.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { pedra } from '../../nucleo/formas.js';
import { Peca, M } from './peca.js';
import { lampiao } from './barco-forma.js';
import { materialPeca } from './madeira.js';
import { GLSL_LUZ } from './luzes.js';

export const PORTO = -1860, X0 = -460, LARG = 920, Z0 = -2340, PROF = 2560;
/** Meio do canal e meia largura em z. */
export const meio = (z) => { const k = suave(-60, -320, z) * suave(-1760, -1500, z); return (62 * Math.sin(z / 215) + 26 * Math.sin(z / 118 + 1.1)) * k; };
export const meia = (z) => 74 - 26 * suave(-420, -760, z) + 14 * suave(-1050, -1250, z) + 62 * suave(-1560, -1730, z);
export function altura(x, z) {
  const d = Math.abs(x - meio(z)) - meia(z) + (fbm(x * 0.021, 3, z * 0.021, 3)) * 30, fim = -(z + 1985) + fbm(x * 0.02, 9, z * 0.02, 2) * 26, s = Math.max(d, fim); if (s < 0) return -3.2 - 9 * suave(0, -34, s) + ruido(x * 0.05, 0, z * 0.05);
  const terra = suave(150, -90, z), vila = suave(-1540, -1660, z), cr = cristas(x * 0.013, 1, z * 0.013, 4), bruto = (1 - Math.exp(-s / 26)) * (7 + 30 * cr * cr * 1.9) + s * 0.13, manso = Math.min(s * 0.30, 3.2) + Math.max(0, s - 42) * 0.28 + cr * suave(30, 100, s) * 26, ilha = suave(-0.18, 0.16, fbm(z * 0.0085, 5, x > meio(z) ? 40 : 2, 2) + 0.10 + vila);
  return mistura(-9, -3 + Math.min(s * 0.6, 3) + mistura(bruto, manso, vila) * mistura(0.35, 1, ilha), terra * suave(-0.2, 0.3, ilha + vila));
}
export const BOIAS = Array.from({ length: 8 }, (_, i) => { const z = -210 - i * 190; return { z, x: meio(z), vao: Math.min(24, meia(z) * 0.42) }; });
export const FAROL = { z: -905 }; FAROL.x = meio(FAROL.z) + meia(FAROL.z) + 26;
export const BERCO = { x: 34, z: PORTO, raio: 17 };

export function criarCosta(amb, u, sol) {
  const obj = new T.Group(), mat = materialTerreno(amb, { rochaA: 0x16181d, rochaB: 0x62656e, neve: 0x8f9bb0, gramaA: 0x0f1712, gramaB: 0x2a352a, escala: 1.7, neveLim: 0.80, agua: 0.2, ambForca: 2.9 }); Object.assign(mat.uniforms, u);
  mat.fragmentShader = mat.fragmentShader.replace(/^[\s\S]*?varying vec3 vP,vN;/, () => GLSL_LUZ + 'varying vec3 vP,vN;').replace('vec3 c=cor*luz+emi', 'vec3 espL; luz+=lampadas(vP,N,V,.35,espL); vec3 c=cor*luz+emi+espL*(.03+brilho*.12)');
  const relevo = criarRelevo({ altura, material: mat, x0: X0, z0: Z0, larg: LARG, prof: PROF, cel: 5, bloco: 46, sol, minimo: -4, peso: (x, y, z, ny) => [suave(2.5, 7, y) * suave(-1500, -1650, z) * 0.9, suave(7, 26, y + fbm(x * 0.03, 0, z * 0.03, 2) * 16) * 0.9, 0, 0] }); obj.add(relevo.obj);
  const L = 256, dados = new Uint16Array(L * L); for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) dados[j * L + i] = T.DataUtils.toHalfFloat(limitar(relevo.chao(X0 + (i + 0.5) / L * LARG, Z0 + (j + 0.5) / L * PROF), -20, 40)); const mapa = new T.DataTexture(dados, L, L, T.RedFormat, T.HalfFloatType); mapa.minFilter = mapa.magFilter = T.LinearFilter; mapa.needsUpdate = true;
  const rnd = sorteio(17), r1 = () => rnd() * 2 - 1, solidos = [];

  // lajes no canal: nunca no meio, sempre com espuma em volta
  const lajes = []; for (let z = -300; z > -1560; z -= 74 + rnd() * 40) { const lado = rnd() < 0.5 ? -1 : 1, r = 3.2 + rnd() * 4.2, x = meio(z) + lado * Math.min(meia(z) * (0.66 + rnd() * 0.22), meia(z) - r); lajes.push({ x, z, r, gira: rnd() * 6.28, k: Math.floor(rnd() * 3) }); solidos.push({ x, z, r: r * 0.92 }); }
  [0, 1, 2].forEach((k) => { const q = lajes.filter((l) => l.k === k), m = new T.InstancedMesh(comLuz(pedra(60 + k * 7, 1, { planos: 22, rugas: 0.2 })), mat, q.length), o = new T.Object3D(); m.geometry.setAttribute('luzI', new T.InstancedBufferAttribute(new Float32Array(q.length * 2).fill(1), 2)); q.forEach((l, i) => { o.position.set(l.x, 0.3, l.z); o.rotation.set(0, l.gira, 0); o.scale.set(l.r, l.r * 0.75, l.r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; obj.add(m); });

  // boias: verde a bombordo e encarnada a boreste de quem entra
  const boias = []; for (const lado of [-1, 1]) { const p = new Peca(), cor = lado < 0 ? M.VERDE : M.VERMELHO; p.torno([[0, -0.9], [0.9, -0.8], [1.05, -0.2], [1.05, 0.35], [0.85, 0.55], [0.55, 0.6]], [0, 0, 0], cor, { seg: 24 }); p.torno([[1.10, -0.05], [1.12, 0.05], [1.10, 0.15]], [0, 0, 0], M.FERRO, { seg: 24 }); if (lado < 0) p.torno([[0.42, 2.0], [0.42, 2.7], [0, 2.7]], [0, 0, 0], cor); else p.torno([[0.50, 2.0], [0.25, 2.45], [0, 2.8]], [0, 0, 0], cor); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; p.corda([Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8], [Math.cos(a) * 0.32, 2.1, Math.sin(a) * 0.32], 0.04, 0, M.FERRO, 2); } p.torno([[0.10, 2.8], [0.13, 2.85], [0.13, 3.05], [0, 3.12]], [0, 0, 0], lado < 0 ? M.LUZ_G : M.LUZ_V, { seg: 12 });
    const g = p.fim(); g.setAttribute('fase', new T.InstancedBufferAttribute(new Float32Array(BOIAS.map((_, i) => (i * 0.37 + (lado > 0 ? 0.5 : 0)) % 1)), 1)); const m = new T.InstancedMesh(g, materialPeca(u, { instancia: true }), BOIAS.length); m.frustumCulled = false; obj.add(m); boias.push({ m, lado }); }

  // farol
  const yF = Math.max(2, relevo.chao(FAROL.x, FAROL.z)), pf = new Peca(), faixas = [[3.4, 0], [3.1, 5.2], [2.85, 10.4], [2.62, 15.6], [2.45, 20.8]]; for (let i = 0; i < 4; i++) pf.torno([faixas[i], faixas[i + 1]], [0, 0, 0], i % 2 ? M.VERMELHO : M.BRANCO, { seg: 36 }); pf.torno([[4.6, -4], [4.6, 0.2], [3.4, 0.5]], [0, 0, 0], M.ESTACA, { seg: 36 }); pf.torno([[2.45, 20.8], [3.4, 21.2], [3.4, 21.5], [1.6, 21.5]], [0, 0, 0], M.FERRO, { seg: 36 }); pf.torno([[1.55, 21.5], [1.55, 24.0]], [0, 0, 0], M.TOPO, { seg: 24 }); pf.torno([[2.0, 24.0], [1.2, 25.0], [0.2, 25.6], [0.15, 26.6], [0, 26.7]], [0, 0, 0], M.FERRO, { seg: 24 }); pf.rosca(3.3, 0.05, [0, 22.5, 0], [Math.PI / 2, 0, 0], M.FERRO, 40); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; pf.tabua([Math.cos(a) * 3.3, 22, Math.sin(a) * 3.3], [0.06, 1, 0.06], M.FERRO); } for (let i = 0; i < 4; i++) pf.tabua([-2.9 + i * 0.12, 4 + i * 4.6, 0], [0.5, 1.3, 0.8], M.LUZ);
  const torre = new T.Mesh(pf.fim(), materialPeca(u)); torre.position.set(FAROL.x, yF, FAROL.z); obj.add(torre); solidos.push({ x: FAROL.x, z: FAROL.z, r: 5 }); u.uFarol.value.set(FAROL.x, yF + 22.8, FAROL.z, 2.6);
  const gf = new T.CylinderGeometry(1, 0.03, 1, 24, 24, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2), facho = new T.Mesh(gf, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 vP,vN; varying float vS; void main(){ vS=-position.z; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normalize(mat3(modelMatrix)*vec3(position.xy/max(length(position.xy),.001),0.)); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_LUZ + 'varying vec3 vP,vN; varying float vS; void main(){ vec3 V=normalize(cameraPosition-vP); float f=pow(abs(dot(normalize(vN),V)),2.2); float n=texture2D(uCampo,vP.xz*.006+vec2(uTempo*.02,vP.y*.01)).r; gl_FragColor=vec4(COR_FAROL*vec3(.80,.92,1.1),f*(1.-vS)*(1.-vS)*(.30+.45*n)*smoothstep(0.,.02,vS)*smoothstep(0.,25.,length(cameraPosition-vP))*.55); }' })); facho.frustumCulled = false; facho.renderOrder = 18; const facho2 = facho.clone(), giro = new T.Group(); for (const [f, a] of [[facho, 0], [facho2, Math.PI]]) { f.scale.set(34, 34, 620); f.rotation.y = a; giro.add(f); } giro.position.set(FAROL.x, yF + 22.8, FAROL.z); giro.rotation.x = 0; obj.add(giro);

  casas(obj, u, relevo, rnd); const cais = trapiche(u, relevo); obj.add(cais.obj); solidos.push(...cais.solidos);
  const o = new T.Object3D();
  return { obj, relevo, chao: relevo.chao, mapa, solidos, lajes, boias, giro, facho, facho2,
    atualizar(t, nivel) { const a = t * 0.52; u.uFarolA.value = a; giro.rotation.y = -a; for (const { m, lado } of boias) { BOIAS.forEach((b, i) => { const x = b.x + lado * b.vao, y = nivel(x, b.z), e = 1.6, sx = (nivel(x + e, b.z) - y) / e, sz = (nivel(x, b.z + e) - y) / e; o.position.set(x, y, b.z); o.rotation.set(Math.atan(sz) * 0.8, i, -Math.atan(sx) * 0.8, 'ZXY'); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } } };
}
/** Pedras não vêm com sombra assada: luz cheia. */
function comLuz(g) { if (!g.attributes.luz) g.setAttribute('luz', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(1), 2)); return g; }

function casas(obj, u, relevo, rnd) {
  const lista = []; for (const lado of [-1, 1]) for (let fila = 0; fila < 3; fila++) for (let z = -1640; z > -2060; z -= 11.5 + rnd() * 5) { const x = meio(z) + lado * (meia(z) + 3 + fila * 17 + rnd() * 4), y = relevo.chao(x, z); if (y < -4.5 || y > 26 || (Math.abs(z - PORTO) < 9 && lado > 0 && fila < 2)) continue; lista.push({ x, z, y: Math.max(y - 0.4, 1.5), w: 6.5 + rnd() * 3, h: 5.4 + rnd() * 3.6, p: 7 + rnd() * 3.5, ry: -lado * Math.PI / 2 + (rnd() - 0.5) * 0.25, cor: rnd(), s: rnd() * 90 }); }
  for (let x = -120; x < 120; x += 12 + rnd() * 5) { const z = -1995 - rnd() * 16, y = relevo.chao(x, z); if (y < -4 || y > 24) continue; lista.push({ x, z, y: Math.max(y - 0.4, 1.5), w: 7 + rnd() * 3, h: 5.4 + rnd() * 4, p: 8, ry: 0, cor: rnd(), s: rnd() * 90 }); }
  // casa unitária: paredes de 0 a 1, telhado de duas águas e estacas; face z = parte (0 parede, 1 telhado, 2 estaca)
  const P = [], N = [], D = [], quad = (a, b, c, d, t) => { const A = new T.Vector3(...a), e1 = new T.Vector3(...b).sub(A), e2 = new T.Vector3(...d).sub(A), n = e1.cross(e2).normalize(); for (const q of [a, b, c, a, c, d]) { P.push(...q); N.push(n.x, n.y, n.z); D.push(t); } }, tri = (a, b, c, t) => { const A = new T.Vector3(...a), n = new T.Vector3(...b).sub(A).cross(new T.Vector3(...c).sub(A)).normalize(); for (const q of [a, b, c]) { P.push(...q); N.push(n.x, n.y, n.z); D.push(t); } }, h = 0.5;
  quad([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], 0); quad([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], 0); quad([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], 0); quad([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], 0); tri([-h, 1, h], [h, 1, h], [0, 1.45, h], 0); tri([h, 1, -h], [-h, 1, -h], [0, 1.45, -h], 0); quad([0, 1.5, 0.56], [0.58, 0.96, 0.56], [0.58, 0.96, -0.56], [0, 1.5, -0.56], 1); quad([0, 1.5, -0.56], [-0.58, 0.96, -0.56], [-0.58, 0.96, 0.56], [0, 1.5, 0.56], 1); quad([0.18, 1.2, 0.1], [0.30, 1.2, 0.1], [0.30, 1.75, 0.1], [0.18, 1.75, 0.1], 2); quad([0.30, 1.2, 0.1], [0.30, 1.2, -0.05], [0.30, 1.75, -0.05], [0.30, 1.75, 0.1], 2); quad([0.18, 1.2, -0.05], [0.18, 1.2, 0.1], [0.18, 1.75, 0.1], [0.18, 1.75, -0.05], 2);
  for (const x of [-0.44, -0.15, 0.15, 0.44]) for (const z of [-0.44, 0, 0.44]) { const r = 0.022; quad([x - r, -1.2, z + r], [x + r, -1.2, z + r], [x + r, 0, z + r], [x - r, 0, z + r], 2); quad([x + r, -1.2, z + r], [x + r, -1.2, z - r], [x + r, 0, z - r], [x + r, 0, z + r], 2); quad([x - r, -1.2, z - r], [x - r, -1.2, z + r], [x - r, 0, z + r], [x - r, 0, z - r], 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('parte', new T.Float32BufferAttribute(D, 1)); g.setAttribute('casa', new T.InstancedBufferAttribute(new Float32Array(lista.flatMap((c) => [c.w, c.h, c.p, c.s])), 4));
  const m = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: 'attribute float parte; attribute vec4 casa; varying vec3 vP,vN,vL,vM; varying float vParte; varying vec4 vC; void main(){ vL=position*casa.xyz; vM=normal; vC=casa; vParte=parte; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); vP=p.xyz; vN=normalize(mat3(instanceMatrix)*(normal/(casa.xyz*casa.xyz))); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_LUZ + /* glsl */`varying vec3 vP,vN,vL,vM; varying float vParte; varying vec4 vC; float al(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
      void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vP); if(dot(n,V)<0.) n=-n; vec4 g=texture2D(uCampo,vP.xz*.07+vP.y*.09); vec3 cor,emi=vec3(0.); float rug=.6; float D=length(cameraPosition-vP);
        if(vParte<.5){ float c=al(vec2(vC.w,2.)); cor=c<.38?vec3(.15,.020,.014):c<.6?vec3(.11,.075,.028):c<.8?vec3(.030,.055,.078):vec3(.13,.125,.115); float tab=fract(vL.y*4.2); cor*=mix(1.,.72+.28*smoothstep(0.,.18,tab),exp(-D*.012)); cor*=.6+.7*g.r;
          float x=abs(vM.z)>.5?vL.x:vL.z, W=abs(vM.z)>.5?vC.x:vC.z, nj=max(1.,floor(W/2.1)); float cx=(x/W+.5)*nj, cy=vL.y/2.6; vec2 id=vec2(floor(cx),floor(cy)), q=vec2(fract(cx),fract(cy)); float dentro=step(.26,q.x)*step(q.x,.74)*step(.30,q.y)*step(q.y,.80), moldura=step(.20,q.x)*step(q.x,.80)*step(.25,q.y)*step(q.y,.85)-dentro; float tem=step(vL.y,vC.y*.98)*step(id.y,floor(vC.y/2.6-.35)); cor=mix(cor,vec3(.26,.25,.23),moldura*tem);
          float ac=step(.36,al(id+vC.w+floor(vM.x*3.+vM.z*7.))); float cz=step(.47,q.x)*step(q.x,.53)+step(.53,q.y)*step(q.y,.57); vec3 luzJ=mix(vec3(1.,.52,.17),vec3(1.,.72,.36),al(id.yx+vC.w)); emi+=dentro*tem*(1.-min(cz,1.)*.85)*(ac>.5?luzJ*(1.5+.8*al(id*3.1+vC.w))*(.7+.5*q.y):vec3(.004,.007,.013)); cor=mix(cor,vec3(.01),dentro*tem); }
        else if(vParte<1.5){ cor=mix(vec3(.034,.034,.040),vec3(.15,.17,.21),smoothstep(.35,.65,g.r+g.b*.3))*.8; rug=.45; } else cor=vec3(.030,.024,.020);
        vec3 esp; vec3 luz=lampadas(vP,n,V,rug,esp)+uSolCor*max(dot(n,uSolDir),0.)*2.4+mix(uAmbChao,uAmbCeu,.5+.5*n.y)*1.7; gl_FragColor=vec4(nevoa(cor*luz+esp*.03+emi,vP),1.); }` }), lista.length), o = new T.Object3D();
  lista.forEach((c, i) => { o.position.set(c.x, c.y, c.z); o.rotation.set(0, c.ry, 0); o.scale.set(c.w, c.h, c.p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; obj.add(m);
}
function trapiche(u, relevo) {
  const p = new Peca(), xa = 26 - 7, xb = 165, z = PORTO - 13, y = 1.75, solidos = []; let fimX = xb; for (let x = xa + 20; x < xb; x += 3) if (relevo.chao(x, z) > 1.4) { fimX = x + 2; break; }
  for (let x = xa; x < fimX; x += 0.36) p.tabua([x, y, z], [0.33, 0.09, 4.2], M.ESTACA, [0, 0, 0]); p.tabua([(xa + fimX) / 2, y - 0.2, z - 1.7], [fimX - xa, 0.3, 0.22], M.ESTACA); p.tabua([(xa + fimX) / 2, y - 0.2, z + 1.7], [fimX - xa, 0.3, 0.22], M.ESTACA);
  for (let x = xa + 0.3; x < fimX; x += 5.4) for (const s of [-1, 1]) p.torno([[0.21, -8], [0.20, 0.5 + (Math.round(x) % 2) * 0.35], [0, 0.55 + (Math.round(x) % 2) * 0.35]], [x, y, z + s * 1.95], M.ESTACA, { seg: 10 }); for (let x = xa + 6; x < fimX - 4; x += 13) { p.torno([[0.08, 0], [0.07, 2.7]], [x, y, z - 1.8], M.ESTACA, { seg: 8 }); lampiao(p, [x, y + 3.05, z - 1.8]); }
  for (const [x, a, b] of [[xa + 3, 0.7, 0.6], [xa + 4.1, 0.55, 0.5], [xa + 9, 0.8, 0.7], [xa + 17, 0.6, 0.9]]) p.tabua([x, y + a / 2, z - 0.9], [b, a, b], M.VERNIZ, [0, x, 0]); p.rosca(0.35, 0.05, [xa + 6.5, y + 0.10, z + 1.0], [Math.PI / 2, 0, 0], M.CORDA);
  for (let x = xa; x < fimX; x += 3.4) solidos.push({ x, z, r: 2.6 }); const m = new T.Mesh(p.fim(), materialPeca(u)); return { obj: m, solidos, luz: new T.Vector3(xa + 6, y + 2.85, z - 1.8) };
}

// A rodovia: eixo em curvas suaves, asfalto com faixas, muretas, postes que acompanham o carro, água em volta e os portais de cada trecho.
import * as T from 'three';
import { juntar, pintar, mover, caixa, cilindro } from '../../nucleo/geo.js';
import { textura } from '../../nucleo/tela2d.js';
import { GLSL_CENA, matPeca, POSTE } from './luz.js';
import { CLIMAS } from './climas.js';

export const TRECHO = 1500, TRECHOS = 8, TOTAL = TRECHO * TRECHOS, FAIXAS = [-5.4, -1.8, 1.8, 5.4];
const S0 = -240, DS = 4, N = Math.round((TOTAL + 1500 - S0) / DS) + 1;
const X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N), TH = new Float32Array(N), K = new Float32Array(N);
/** Curvatura: calma na largada, curvas longas depois. */
const curvaEm = (s) => Math.min(1, Math.max(0, (s - 250) / 500)) * (0.00072 * Math.sin(s / 310) + 0.00050 * Math.sin(s / 137 + 2) + 0.00026 * Math.sin(s / 71));
{ let x = 0, z = -S0, th = 0; for (let i = 0; i < N; i++) { const s = S0 + i * DS; X[i] = x; Z[i] = z; TH[i] = th; K[i] = curvaEm(s); Y[i] = 5 * Math.sin(s / 520) * Math.min(1, Math.max(0, s / 600)); th += K[i] * DS; x += Math.sin(th) * DS; z -= Math.cos(th) * DS; } }
/** Ponto da pista: preenche o = {x, y, z, th, k}. */
export function em(s, lado = 0, o = {}) {
  const f = Math.min(N - 1.001, Math.max(0, (s - S0) / DS)), i = Math.floor(f), t = f - i, m = (A) => A[i] + (A[i + 1] - A[i]) * t, th = m(TH);
  o.x = m(X) + Math.cos(th) * lado; o.y = m(Y); o.z = m(Z) + Math.sin(th) * lado; o.th = th; o.k = m(K); return o;
}

/** Extrusão de um perfil [[lado, altura], ...] ao longo da pista, em blocos. uv = (lado, distância). */
function extrudar(perfis, material, passo = 8, bloco = 30) {
  const g = new T.Group(), q = {}, nS = Math.floor((TOTAL + 1400 - S0) / passo);
  for (let b = 0; b < nS; b += bloco) {
    const L = Math.min(bloco, nS - b), P = [], NO = [], U = [], C = [], I = []; const c0 = em(S0 + (b + L / 2) * passo, 0, {});
    for (const { p, cor } of perfis) { const cc = new T.Color(cor); for (let k = 0; k < p.length - 1; k++) { const [a0, h0] = p[k], [a1, h1] = p[k + 1], m = Math.hypot(a1 - a0, h1 - h0), na = -(h1 - h0) / m, nh = (a1 - a0) / m, o = P.length / 3; for (let i = 0; i <= L; i++) { const s = S0 + (b + i) * passo; em(s, 0, q); const c = Math.cos(q.th), d = Math.sin(q.th); for (const [a, h] of [p[k], p[k + 1]]) { P.push(q.x + c * a - c0.x, q.y + h, q.z + d * a - c0.z); NO.push(c * na, nh, d * na); U.push(a, s); C.push(cc.r, cc.g, cc.b); } } for (let i = 0; i < L; i++) { const v = o + i * 2; I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(NO, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setIndex(I); const m = new T.Mesh(geo, material); m.position.set(c0.x, 0, c0.z); g.add(m);
  }
  return g;
}

const matAsfalto = (luz) => new T.ShaderMaterial({ uniforms: luz, side: T.DoubleSide,
  vertexShader: 'varying vec2 vQ; varying vec3 vP,vN; void main(){ vQ=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: GLSL_CENA + /* glsl */`varying vec2 vQ; varying vec3 vP,vN;
    float fx(float c,float l,float x,float w){ return smoothstep(l+w,l-w,abs(x-c)); }
    void main(){ vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec2 q=vQ; float w=max(fwidth(q.x),.004), ws=max(fwidth(q.y),.004); vec3 n=normalize(vN);
      vec4 a=texture2D(uCampo,vec2(q.x*.055,q.y*.0065)), b=texture2D(uCampo,q*.23), g=texture2D(uRelevo,q*.9); float perto=exp(-D*.05);
      // tinta: tracejada branca, bordas brancas à direita e amarela à esquerda
      float cx=q.x<-13.?-25.:0.; float x=q.x-cx; float tr=smoothstep(3.+ws,3.-ws,abs(mod(q.y,12.)-6.)); float tinta=(fx(-3.6,.075,x,w)+fx(0.,.075,x,w)+fx(3.6,.075,x,w))*tr+fx(7.35,.085,x,w)*step(-1.,x); float am=fx(-7.35,.085,x,w); float gasta=.62+.38*smoothstep(.35,.6,b.r+b.a*.2);
      float trilha=exp(-pow((abs(mod(x+1.8+7.2,3.6)-1.8)-.86)*3.0,2.)); float junta=fx(0.,.02,mod(q.y,18.)-9.,ws)+fx(-1.8,.012,x,w); float remendo=smoothstep(.60,.63,texture2D(uCampo,vec2(q.x*.018+.3,q.y*.0031)).b);
      vec3 cor=mix(vec3(.052,.051,.053),vec3(.092,.089,.088),a.r*.7+b.a*.4); cor*=1.-trilha*.22; cor*=1.-remendo*.28; cor*=.86+.30*g.a*perto; cor*=1.-min(junta,1.)*.35; cor=mix(cor,vec3(.56,.55,.52)*gasta,tinta*.92); cor=mix(cor,vec3(.60,.38,.05)*gasta,am*.92);
      // neve: some nas trilhas das rodas
      float nev=uNeveQ*clamp(1.-trilha*.72*smoothstep(.2,.7,a.b+.28)+smoothstep(7.4,9.,abs(x)),0.,1.); nev*=.72+.4*b.b; nev=clamp(nev,0.,1.); cor=mix(cor,mix(vec3(.74,.75,.78),vec3(.40,.38,.36),trilha*.8*smoothstep(8.,6.5,abs(x)))*(.86+.26*g.a),nev);
      // água: poças e película
      float poca=uMolhado*(1.-uNeveQ)*mix(.55,1.,smoothstep(.40,.62,a.g*.5+b.b*.5+trilha*.12)); vec2 on=(g.xy*2.-1.)*perto*(1.-poca*.8)*.45+(texture2D(uRelevo,q*.35+uTempo*.35).xy*2.-1.)*uMolhado*.05; n=normalize(n+vec3(on.x,0.,on.y)*.6);
      float nv=max(dot(n,V),.01), fr=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,n); float ls=max(dot(n,uSolDir),0.), ps=postes(q)*uNoite;
      vec3 dif=uSolCor*ls*3.0+uAmbCeu*1.75+LAMP*ps*1.05; cor*=1.-poca*.45; vec3 c=cor*dif;
      vec3 env=mundoR(R,vec3(0.)); c=mix(c,env,fr*mix(.18*(1.-nev),.85,poca)); float br=pow(max(dot(normalize(uSolDir+V),n),0.),mix(28.,300.,poca)); c+=uSolCor*br*mix(.35,3.,poca)*(1.-nev);
      c+=LAMP*espelhoPostes(vP,reflect(-V,normalize(vec3(on.x*.25,1.,on.y*.25))),q,1.5)*uNoite*poca*(.10+fr*1.1)*2.2;
      // faróis do próprio carro
      vec2 d=q-uRua.zw; float feixe=smoothstep(2.,9.,d.y)*exp(-max(d.y-9.,0.)*.030)*exp(-pow(abs(d.x)/(1.2+max(d.y,0.)*.16),2.)*1.4); c+=(cor*1.6+.01)*vec3(1.,.95,.86)*feixe*uNoite*2.4;
      c=nevoa(c,vP); float fio=linhas(vec2(q.x/3.6,q.y/6.),0.); gl_FragColor=vec4(compor(c,cor*1.4,n,fio,1.-trilha*.1,vP),1.); }` });

/** Água em volta do viaduto, sempre centrada na câmera. */
function criarAgua(luz) {
  const u = { ...luz, uMarCor: { value: new T.Color(0.03, 0.16, 0.22) }, uCentro: { value: new T.Vector2() } }, g = new T.CircleGeometry(6000, 48).rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: 'uniform vec2 uCentro; varying vec3 vP; void main(){ vP=vec3(position.x+uCentro.x,-14.,position.z+uCentro.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: GLSL_CENA + /* glsl */`varying vec3 vP; uniform vec3 uMarCor; void main(){ vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec2 r=(texture2D(uRelevo,vP.xz*.012+uTempo*.006).xy*2.-1.)*.6+(texture2D(uRelevo,vP.xz*.05-uTempo*.012).xy*2.-1.)*.5*exp(-D*.002); vec3 n=normalize(vec3(r.x*.22,1.,r.y*.22)); float fr=.03+.97*pow(1.-max(dot(n,V),0.),5.); vec3 c=mix(uMarCor*(uAmbCeu+uSolCor*.6),mundoR(reflect(-V,n),vec3(0.)),fr*.75); c+=uSolCor*pow(max(dot(normalize(uSolDir+V),n),0.),160.)*3.; c=mix(c,vec3(.70,.71,.73)*uAmbCeu*1.6,uNeveQ*smoothstep(.35,.6,texture2D(uCampo,vP.xz*.004).b)); c=nevoa(c,vP); gl_FragColor=vec4(compor(c,uMarCor*1.5+.02,vec3(0.,1.,0.),linhas(vP.xz*.05,0.)*.5,1.,vP),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 6; return { obj: m, u };
}

export function criarPista(luz) {
  const obj = new T.Group(), peca = matPeca(luz, { brilho: 0.16, dupla: true });
  obj.add(extrudar([{ p: [[-36, 0], [-14, 0]], cor: 0xffffff }, { p: [[-12.0, 0], [11, 0]], cor: 0xffffff }], matAsfalto(luz)));
  const mureta = (x, s = 1) => [[x - 0.32, 0], [x - 0.26, 0.10], [x - 0.13, 0.32], [x - 0.09, 0.88], [x + 0.09, 0.88], [x + 0.13, 0.32], [x + 0.26, 0.10], [x + 0.32, 0]].map(([a, h]) => [a, h * s]);
  const CONC = 0x8d8a84, tubo = (x, y) => [[x - 0.05, y], [x, y + 0.05], [x + 0.05, y], [x, y - 0.05], [x - 0.05, y]];
  obj.add(extrudar([{ p: mureta(-13), cor: CONC }, { p: mureta(11.2), cor: CONC }, { p: mureta(-36.4), cor: CONC }, { p: tubo(11.2, 1.18), cor: 0xa9abad }, { p: [[11.6, 0.02], [11.7, -2.2]], cor: 0x6c6a66 }, { p: [[-36.8, -2.2], [-36.7, 0.02]], cor: 0x6c6a66 }], peca));

  // postes: só os que cabem na vista
  const NP = 25, geoP = juntar([cilindro(0.075, 0.13, 9.4, [0, 4.7, 0], [0, 0, 0], 0x6d7074, 10), ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 1.45, b = (i + 1) / 7 * 1.45, P = (k) => [-(1 - Math.cos(k)) * 1.5 - k * 0.55, 9.3 + Math.sin(k) * 0.72], [x0, y0] = P(a), [x1, y1] = P(b), l = Math.hypot(x1 - x0, y1 - y0); return cilindro(0.05, 0.055, l * 1.08, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(-(x1 - x0), y1 - y0)], 0x6d7074, 8); }), caixa(0.62, 0.10, 0.26, [-2.42, 10.02, 0], [0, 0, 0.08], 0x55585c)]);
  const lamp = new T.PlaneGeometry(0.5, 0.2).rotateX(Math.PI / 2).translate(-2.42, 9.95, 0); lamp.setAttribute('color', new T.Float32BufferAttribute(new Array(4).fill([9, 5.8, 3]).flat(), 3)); const matL = matPeca(luz, { dupla: true });
  const postes = new T.InstancedMesh(geoP, peca, NP * 2), bulbos = new T.InstancedMesh(lamp, matL, NP * 2); for (const m of [postes, bulbos]) { m.geometry.setAttribute('corI', new T.InstancedBufferAttribute(new Float32Array(NP * 8).fill(1), 4)); m.frustumCulled = false; obj.add(m); }

  // portais dos trechos
  const portais = [], M = new T.Matrix4(), q = {};
  for (let i = 1; i <= TRECHOS; i++) {
    const s = i * TRECHO, g = new T.Group(), fim = i === TRECHOS; em(s, 0, q); g.position.set(q.x, q.y, q.z); g.rotation.y = -q.th; const luzP = fim ? [6, 3.2, 0.6] : [0.5, 3.6, 5.6], tinta = (geo) => { geo.setAttribute('color', new T.Float32BufferAttribute(new Array(geo.attributes.position.count).fill(luzP).flat(), 3)); return geo; };
    g.add(new T.Mesh(juntar([...[-11.9, 10.6].flatMap((x) => [caixa(0.5, 7.4, 0.7, [x, 3.7, 0], [0, 0, 0], 0x17191d)]), caixa(23, 1.5, 0.6, [-0.65, 7.2, 0], [0, 0, 0], 0x17191d), tinta(caixa(0.08, 6.4, 0.10, [-11.6, 3.3, 0.36])), tinta(caixa(0.08, 6.4, 0.10, [10.3, 3.3, 0.36])), tinta(caixa(21.9, 0.08, 0.10, [-0.65, 6.44, 0.32]))]), peca));
    const nome = fim ? 'CHEGADA' : CLIMAS[i % 4].nome.toUpperCase(), tx = textura(1024, 64, (x, w, h) => { x.fillStyle = '#0a0c10'; x.fillRect(0, 0, w, h); x.fillStyle = fim ? '#ffd27a' : '#d8f4ff'; x.font = '600 46px Bahnschrift, "Segoe UI", sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(fim ? 'CHEGADA' : `${i + 1} / ${TRECHOS}     ${nome}`, w / 2, h / 2 + 3); });
    const placa = new T.Mesh(new T.PlaneGeometry(20, 1.25), new T.MeshBasicMaterial({ map: tx, color: 0xffffff })); placa.position.set(-0.65, 7.2, 0.31); g.add(placa); obj.add(g); portais.push(g);
  }
  const agua = criarAgua(luz); obj.add(agua.obj);
  const eu = new T.Euler(), qt = new T.Quaternion(), pv = new T.Vector3(), um = new T.Vector3(1, 1, 1);
  return { obj, agua, portais, lampadas: Array.from({ length: NP * 2 }, () => new T.Vector3()),
    atualizar(s, camera, noite) {
      const k0 = Math.floor(s / POSTE) - 1; matL.uniforms.uAcende.value = noite ? 1 : 0.10;
      for (let i = 0; i < NP; i++) for (let l = 0; l < 2; l++) { const sp = (k0 + i) * POSTE; em(sp, l ? -13 : 11.2, q); qt.setFromEuler(eu.set(0, -q.th + (l ? Math.PI : 0), 0)); M.compose(pv.set(q.x, q.y + 0.4, q.z), qt, um); postes.setMatrixAt(i * 2 + l, M); bulbos.setMatrixAt(i * 2 + l, M); this.lampadas[i * 2 + l].set(l ? 2.42 : -2.42, 9.9, 0).applyMatrix4(M); }
      postes.instanceMatrix.needsUpdate = bulbos.instanceMatrix.needsUpdate = true; agua.u.uCentro.value.set(camera.position.x, camera.position.z); portais.forEach((p, i) => { const d = (i + 1) * TRECHO - s; p.visible = d > -60 && d < 1400; });
    } };
}

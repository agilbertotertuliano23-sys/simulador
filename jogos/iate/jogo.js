// Baía Azul: iate dourado numa baía bioluminescente, com rota de boias e cardumes de plâncton.
import * as T from 'three';
import { criarAmbiente, criarCeu, reflexo } from '../../nucleo/ambiente.js';
import { Mar } from '../../nucleo/mar.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, seguir, tabela, tempo } from '../../nucleo/util.js';
import { sorteio } from '../../nucleo/ruido.js';
import { mapa } from './mapa.js';
import { criarBarco } from './barco.js';
import { criarBaia, MEIO } from './baia.js';
import { Espuma } from '../../nucleo/espuma.js';
import { Casco, timoneiro } from './fisica.js';
import toque from './toque.js';

export const ROTA = [[30, -95], [14, -180], [-70, -205], [-108, -246], [-95, -385], [-90, -480], [30, -455], [40, -390], [95, -250], [185, -235], [330, -250], [345, -400], [250, -440], [180, -490], [110, -420], [120, -120]];
const INICIO = { x: 48, z: -8, rumo: 0.0 };
const CENAS = tabela([[0, -1.42, 0.13, 17], [3, -1.75, 0.16, 18], [5.5, -2.75, 0.26, 18], [8, -4.3, 0.14, 19], [11, -5.7, 0.42, 14], [13, -6.283, 0.40, 15], [15.5, -6.55, 0.36, 34], [18.5, -6.0, 0.40, 40], [21, -6.6, 0.38, 20], [23.5, -7.75, 0.15, 18], [26, -8.9, 0.20, 19], [29, -7.7, 0.16, 18]]);
const DURA = 31;

const CEU = /* glsl */`
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 ceuExtra(vec3 d,vec3 c){ if(d.y<-.02) return c; vec2 g=vec2(atan(d.z,d.x)*1.0,asin(clamp(d.y,-1.,1.))); float ap=1.-corNuvem(d).a*.85;
    for(int k=0;k<2;k++){ float e=k==0?70.:150.; vec2 q=g*e*vec2(max(.25,cos(g.y)),1.), i=floor(q), f=fract(q)-.5; float r=h2(i+float(k)*17.); vec2 o=vec2(h2(i+3.1),h2(i+7.7))-.5; float b=smoothstep(k==0?.93:.90,1.,r); float cint=.75+.25*sin(uTempo*(1.+r*3.)+r*40.); c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.70),h2(i+9.))*b*exp(-dot(f-o*.7,f-o*.7)*(k==0?130.:90.))*(k==0?3.2:1.2)*cint*ap*smoothstep(.0,.16,d.y); }
    vec3 eixo=normalize(vec3(.52,.42,.55)); float l=dot(d,eixo); vec3 t=normalize(cross(eixo,vec3(0.,1.,0.))), b2=cross(eixo,t); vec2 u=vec2(atan(dot(d,b2),dot(d,t))*.35,l);
    float n=texture2D(uCampo,u*vec2(1.1,.9)).b, m=texture2D(uCampo,u*vec2(2.7,2.1)+.3).r, ff=texture2D(uCampo,u*vec2(6.,5.)).a; float faixa=exp(-l*l*22.), nucleo=exp(-l*l*90.); float veu=smoothstep(.42,.80,n*.65+m*.45); float po=smoothstep(.50,.72,texture2D(uCampo,u*vec2(1.7,2.6)+.6).g*.8+ff*.3)*nucleo;
    vec3 vl=mix(vec3(.10,.09,.20),vec3(.62,.38,.52),veu)*faixa*(.18+veu*.95)+vec3(.85,.62,.60)*nucleo*pow(veu,3.)*.55; vl*=1.-po*.75; c+=vl*.62*ap*smoothstep(.02,.30,d.y); return c; }`;

const MAR = /* glsl */`uniform sampler2D tEsp,tCosta; uniform vec3 uOrig; uniform float uMetros; uniform vec2 uBarcoP;
  vec3 brilho(float f){ f=clamp(f,0.,1.); return mix(vec3(.0,.03,.30),vec3(.015,.24,.95),smoothstep(0.,.55,f))*f*1.05+vec3(.05,.42,.95)*pow(f,4.)*.42; }
  vec3 marExtra(vec3 c,vec3 p,vec3 n,vec3 V,float D){ vec2 dst=n.xz*.35; vec2 w=p.xz+dst; float t=uTempo;
    float lim=smoothstep(uMetros*.5,uMetros*.42,max(abs(p.x-cameraPosition.x),abs(p.z-cameraPosition.z))); vec4 e=texture2D(tEsp,w/uMetros)*lim; float d=e.x; float q=texture2D(tCosta,(p.xz-uOrig.xy)/uOrig.z).r*32.; vec3 lum=vec3(0.);
    if(d>.004||q<30.){ // só onde há esteira ou margem; nível de detalhe pela distância
      float lo=log2(max(D,1.)*1.1); float a=textureLod(uCampo,w*.055+vec2(t*.006,0.),lo-4.2).b, b=textureLod(uCampo,w*.15-vec2(0.,t*.012),lo-2.7).b, g=textureLod(uCampo,w*.42,lo-1.2).a; float tex=a*.45+b*.40+g*.22;
      if(d>.004){ float fio=1.-smoothstep(.0,.085,abs(textureLod(uCampo,w*.23+a*.35,lo-2.1).r-.5)), fio2=1.-smoothstep(.0,.10,abs(textureLod(uCampo,w*.61-b*.25,lo-.7).r-.5)); float renda=clamp(fio*.75+fio2*.55+g*.25,0.,1.); float f=smoothstep(1.02-d*.95,1.45-d*.55,tex*.62+renda*.52+.10*d); lum=brilho(f*min(1.,d*1.6))+vec3(.0,.045,.30)*d*.55+vec3(.03,.30,.85)*e.y*e.y*f*.7; }
      if(q<30.){ float on=q+(a-.5)*7.; float cr=0.; for(int i=0;i<3;i++){ float fa=fract(t*.085+float(i)*.333+a*.25); float lx=mix(13.,-.5,fa); cr+=smoothstep(1.9,.0,abs(on-lx))*sin(fa*3.1416)*mix(.55,1.1,fa); } float beira=smoothstep(4.2,.4,on); float s=clamp(cr*.62+beira*.85,0.,1.); float fs=smoothstep(1.-s,1.25-s*.6,tex+.12); lum+=(brilho(fs*s)*1.05+vec3(.0,.05,.30)*s*.8); } }
    vec2 cel=w*2.6, ci=floor(cel); float s0=fract(sin(dot(ci,vec2(12.9898,78.233)))*43758.5453); if(s0>.93&&D<55.){ vec2 o=vec2(fract(s0*91.7),fract(s0*317.3))*.6+.2; lum+=vec3(.05,.35,.95)*smoothstep(.10,.0,length(fract(cel)-o))*(.5+.5*sin(t*2.3+s0*900.))*smoothstep(55.,8.,D)*.8; }
    return c*(1.-min(.65,d*.5))+lum; }`;

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, amb = criarAmbiente(app.ruido), c3 = (u, r, g, b) => u.value.setRGB(r, g, b);
  amb.uSolDir.value.set(-0.45, 0.42, -0.78).normalize(); c3(amb.uSolCor, 0.20, 0.23, 0.34); c3(amb.uZenite, 0.008, 0.012, 0.035); c3(amb.uHorizonte, 0.040, 0.052, 0.110); c3(amb.uNevoaCor, 0.026, 0.036, 0.080); amb.uNevoaDens.value = 0.0011; amb.uNevoaAlt.value = 400;
  c3(amb.uAmbCeu, 0.05, 0.065, 0.13); c3(amb.uAmbChao, 0.012, 0.022, 0.05); amb.uNuvens.value = 0.42; c3(amb.uNuvemLuz, 0.050, 0.058, 0.105); c3(amb.uNuvemSombra, 0.024, 0.030, 0.062);
  const ceu = criarCeu(amb, { extra: CEU }); ceu.material.fragmentShader = ceu.material.fragmentShader.replace('*7.*(1.-n.a)', '*2.2*(1.-n.a)'); cena.add(ceu);
  const painel = (x, y, z, w, h, r, g, b) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); return m; };
  const env = reflexo(app.r, [criarCeu(amb, { extra: CEU }), painel(0, 9, 0, 9, 3, 1.3, 1.15, 0.95), painel(-9, 4, -3, 5, 2.4, 0.8, 0.85, 1.1), painel(9, 5, 4, 5, 2, 1.5, 1.15, 0.8), painel(0, 3, 10, 8, 2, 0.7, 0.75, 1.0), painel(0, -5, 0, 20, 20, 0.004, 0.05, 0.19)], 0.03);
  const baia = criarBaia(app, amb), espuma = new Espuma(app.r); cena.add(baia.cena);
  const uMar = { tEsp: { value: espuma.textura }, tCosta: { value: baia.costa }, uOrig: { value: baia.origem }, uMetros: { value: espuma.metros }, uBarcoP: { value: new T.Vector2() } };
  const mar = new Mar(amb, { altura: 0.20, funda: 0x01050f, rasa: 0x052036, primeiro: 0.8, uniforms: uMar, glsl: MAR, aspereza: 0.85, nuvens: false }); cena.add(mar.obj);
  const barco = criarBarco(env); barco.rotation.order = 'YXZ'; cena.add(barco);
  const lua = new T.DirectionalLight(0xaebfe8, 0.9), quente = new T.DirectionalLight(0xffd9a8, 1.5), hemi = new T.HemisphereLight(0x7f93c8, 0x0d4aa8, 0.75); cena.add(lua, quente, quente.target, lua.target, hemi);
  const conves = new T.PointLight(0xffc88a, 1.5, 7, 1.7); conves.position.set(0, 2.85, 3.3); barco.add(conves);
  const gotas = new Particulas(2600), plancton = new Particulas(700); cena.add(gotas.obj, plancton.obj);

  // boias: anel luminoso na água e feixe
  const uB = { ...amb }, matB = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...uB, uA: { value: 1 } }, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying vec2 vUv; varying vec3 vP; uniform float uA,uTempo; void main(){ float k=pow(1.-vUv.y,2.6); gl_FragColor=vec4(mix(vec3(.05,.55,1.),vec3(1.,.72,.30),uA)*k*(.9+.25*sin(vUv.y*30.-uTempo*5.)),1.); }' });
  const boias = ROTA.map(([x, z], i) => { const g = new T.Group(); g.position.set(x, 0, z); const m = matB.clone(); m.uniforms = { ...uB, uA: { value: 0 } }; const f = new T.Mesh(new T.CylinderGeometry(9, 9, 7, 48, 1, true).translate(0, 3.5, 0), m); f.renderOrder = 14; const luz = new T.Mesh(new T.SphereGeometry(0.32, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff })); const b = [0, 1, 2, 3].map((k) => { const o = luz.clone(); o.position.set(Math.cos(k * 1.5708 + 0.78) * 9, 0.5, Math.sin(k * 1.5708 + 0.78) * 9); return o; }); g.add(f, ...b); cena.add(g); return { x, z, g, m, b, i }; });
  // cardumes de plâncton: brilham mais quando o iate passa
  const s1 = sorteio(5), cardumes = []; while (cardumes.length < 22) { const x = MEIO.x + (s1() - 0.5) * 760, z = MEIO.z + (s1() - 0.5) * 660; if (baia.margem(x, z) > 13 && Math.hypot(x - INICIO.x, z - INICIO.z) > 40) cardumes.push({ x, z, vivo: true }); }

  const casco = new Casco(baia, mar), S = {}, v = new T.Vector3(), w = new T.Vector3(); let sem = 77; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, r1 = () => rnd() * 2 - 1;
  const avisar = (t, d = 2) => { S.aviso = t; S.tAviso = d; };
  function comecar(modo) {
    Object.assign(S, { modo, t: 0, prox: 0, pontos: 0, cardumes: 0, fim: false, tFim: 0, aviso: '', tAviso: 0, batidas: 0, max: 0, cam: 0, az: 0, el: 0.30, dist: 17, livre: modo === 'passeio', demo: modo === 'demo', golpe: 0 });
    casco.reiniciar(INICIO.x, INICIO.z, INICIO.rumo, modo === 'demo' ? 12 : 0); espuma.limpar(); cardumes.forEach((c) => { c.vivo = true; }); boias.forEach((b) => { b.feita = false; }); app.ritmo = 1; camera.position.set(INICIO.x, 6, INICIO.z + 18);
    if (modo === 'jogar') avisar('Passe por dentro dos 16 anéis de luz', 4); if (modo === 'passeio') avisar('Passeio livre: explore a baía', 4);
  }

  function atualizar(dt, t) {
    amb.uTempo.value = t; S.tAviso -= dt; S.golpe -= dt; if (!S.fim) S.t += dt; mar.t = t; const e = entrada;
    if (e.apertou('KeyC')) { S.cam = (S.cam + 1) % 4; }
    const pz = ROTA[S.prox % ROTA.length], c = S.demo || S.fim ? timoneiro(casco, baia, pz[0], pz[1], S.demo ? 0.72 : 0.5) : { acel: limitar(e.y + e.botaoPad(7) - e.botaoPad(6), -1, 1), leme: e.x, turbo: e.tem('ShiftLeft', 'ShiftRight', 'Space') || e.botaoPad(0) > 0.5 };
    const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) { casco.passo(dt / n, c); if (casco.batida > 1 && S.golpe <= 0) { S.golpe = 1; S.batidas++; S.pontos = Math.max(0, S.pontos - 100); som.estouro(160, 0.6, Math.min(0.6, casco.batida * 0.05)); avisar('Margem!', 1); } }
    const fr = casco.frente; S.max = Math.max(S.max, casco.u);
    if (casco.limite && S.tAviso < 0) avisar('Fim da baía', 1);
    // anéis e cardumes
    if (!S.livre) { const b = boias[S.prox % boias.length]; if (Math.hypot(casco.x - b.x, casco.z - b.z) < 9.5) { b.feita = true; S.prox++; if (!S.demo && !S.fim) { S.pontos += 500; som.portal(S.prox % 11); if (S.prox >= boias.length) { S.fim = true; S.pontos += Math.max(0, Math.round((150 - S.t) * 40)); avisar('Rota completa', 3); som.portal(10); } } } }
    for (const q of cardumes) { const d2 = (casco.x - q.x) ** 2 + (casco.z - q.z) ** 2; if (q.vivo && d2 < 70) { q.vivo = false; S.cardumes++; S.pontos += 150; if (!S.demo) avisar('Cardume de plâncton +150', 1.4); som.bip(980, 0.5, 0.12, 'sine', 1960); for (let i = 0; i < 160; i++) { const a = rnd() * 6.28, k = 2 + rnd() * 9; gotas.emitir(q.x + r1() * 4, 0.2, q.z + r1() * 4, Math.cos(a) * k + fr.x * 5, 3 + rnd() * 8, Math.sin(a) * k + fr.z * 5, 0.9 + rnd(), 0.22, 0.06, 0.15, 1.3, 2.6, 0.9, true, 0.6); } } else if (q.vivo && d2 < 22000 && rnd() < dt * 30) { const a = rnd() * 6.28, k = Math.sqrt(rnd()) * 6; plancton.emitir(q.x + Math.cos(a) * k, 0.15, q.z + Math.sin(a) * k, r1() * 0.4, 0.5 + rnd() * 0.8, r1() * 0.4, 1.8, 0.22, 0.10, 0.12, 0.95, 1.7, 0.8, false, 0.3); } }
    boias.forEach((b, i) => { const at = !S.livre && i === S.prox % boias.length, vis = !S.livre && !S.demo && !b.feita && i < S.prox + 3; b.g.visible = vis; b.m.uniforms.uA.value = at ? 1 : 0; b.g.position.y = mar.nivel(b.x, b.z); b.b.forEach((o) => o.material.color.setRGB(at ? 4 : 0.2, at ? 2.4 : 1.2, at ? 0.9 : 3)); });

    barco.position.set(casco.x, casco.y, casco.z); barco.rotation.set(casco.arf, -casco.rumo, -casco.ban); espuma.passo(Math.min(dt, 0.05) || 0.001, casco, casco, fr, casco.u, casco.leme * limitar(casco.u / 12, 0, 1)); uMar.tEsp.value = espuma.textura;
    const k = limitar(casco.u / 14, 0, 1); barco.userData.banho.value = k; lua.position.set(casco.x, 0, casco.z).addScaledVector(amb.uSolDir.value, 40); lua.target.position.copy(barco.position); quente.position.set(camera.position.x, camera.position.y + 14, camera.position.z); quente.target.position.copy(barco.position);
    // gotas acesas no costado e na popa
    S.em = (S.em || 0) + dt * 60; while (S.em > 1) { S.em--; for (let i = 0; i < Math.round(9 * k); i++) { const l = rnd() < 0.5 ? -1 : 1, pop = rnd() < 0.3, a = pop ? r1() * 1.8 : l * (2.25 + rnd() * 0.5), f = pop ? -7.8 : 1.5 - rnd() * 9; v.set(a, 0.1, -f).applyEuler(barco.rotation).add(barco.position); const lat = pop ? r1() * 2 : l * (1.2 + rnd() * 3.4) * k; gotas.emitir(v.x, Math.max(v.y, 0.1), v.z, fr.x * casco.u * 0.45 - fr.z * lat, 0.9 + rnd() * 2.9 * k, fr.z * casco.u * 0.45 + fr.x * lat, 0.4 + rnd() * 0.5, 0.075, 0.03, 0.10, 0.85, 2.1, 0.9, true, 0.8); } }
    gotas.atualizar(t, app); plancton.atualizar(t, app); mar.atualizar(t, camera); cam(dt, fr, k);
    som.motor('motor', 44 + Math.abs(casco.motor) * 26 + casco.u * 2.4, 0.10 + Math.abs(casco.motor) * 0.10, { harm: [1, 2, 3.01, 4.5], corte: 5 }); som.sopro('agua', 500 + casco.u * 40, 0.03 + k * 0.16); som.sopro('noite', 240, 0.02);
  }
  function cam(dt, fr, k) {
    let az, el, dist, alt = 1.5; if (S.demo) { [az, el, dist] = CENAS(S.t % DURA); } else { const m = S.cam; az = S.fim ? S.tFim * 0.25 : m === 1 ? 1.35 : m === 2 ? 2.7 : 0; el = m === 3 ? 0.62 : m ? 0.16 : 0.30; dist = m === 3 ? 40 : 17 + k * 3; const o = entrada; az += o.olhar * 2 + o.eixo(['KeyQ'], ['KeyE']) * 1.4; }
    if (S.fim) S.tFim += dt; const salto = S.demo && S.t < 0.1; S.az = salto ? az : seguir(S.az, az, S.demo ? 30 : 3, dt); S.el = seguir(S.el, el, 3, dt); S.dist = seguir(S.dist, dist, S.demo ? 30 : 2.4, dt); S.rumoCam = salto || S.t < 0.05 ? casco.rumo : seguir(S.rumoCam, casco.rumo, S.demo ? 1.6 : 2.6, dt);
    const a = S.rumoCam + S.az; v.set(casco.x - Math.sin(a) * Math.cos(S.el) * S.dist, casco.y + 1.2 + Math.sin(S.el) * S.dist, casco.z + Math.cos(a) * Math.cos(S.el) * S.dist); v.y = Math.max(v.y, 1.6, baia.altura(v.x, v.z) + 2.2); camera.position.copy(v); w.set(casco.x + fr.x * 1.5, casco.y + alt, casco.z + fr.z * 1.5); camera.up.set(0, 1, 0); camera.lookAt(w);
    camera.fov = seguir(camera.fov, 42 + (S.demo ? 0 : k * 10), 3, dt); camera.updateProjectionMatrix(); fx.u.uBorrao.value = S.demo || S.cam ? 0 : k * 0.018;
  }
  Object.assign(fx.u.uBloom, { value: 0.42 }); fx.u.uExp.value = 1.18; fx.u.uSat.value = 1.12; fx.u.uVinheta.value = 0.42; fx.u.uSombra.value.set(0.004, 0.008, 0.026); app.pos.prefiltro.uniforms.corte.value = 0.55; fx.u.uRaios.value = 0; fx.u.uGrao.value = 0.022;
  return { comecar, atualizar, S, casco, baia, mar,
    get fim() { return S.fim && S.tFim > 4; },
    hud: () => { const b = ROTA[S.prox % ROTA.length], a = Math.atan2(b[0] - casco.x, -(b[1] - casco.z)) - casco.rumo; return { nos: Math.abs(casco.u * 1.944).toFixed(0), rumo: Math.round(((casco.rumo * 57.3) % 360 + 360) % 360), motor: casco.motor, anel: S.livre ? '' : `${Math.min(S.prox, 16)}/16`, seta: a, dist: Math.round(Math.hypot(b[0] - casco.x, b[1] - casco.z)), pontos: S.pontos, card: S.cardumes, tempo: tempo(S.t), aviso: S.tAviso > 0 ? S.aviso : '', livre: S.livre, x: casco.x, z: casco.z, prox: S.prox }; },
    resultado: () => ({ titulo: 'Rota completa', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t)], ['Cardumes', `${S.cardumes} de 22`], ['Velocidade máxima', `${Math.round(S.max * 1.944)} nós`], ['Toques na margem', String(S.batidas)]] }) };
}

export default {
  id: 'iate', titulo: 'Baía Azul', camera: { fov: 42, perto: 0.3, longe: 6000 }, criar, modos: [['jogar', 'Fazer a rota'], ['passeio', 'Passeio livre']],
  resumo: 'Um iate dourado numa baía à noite, onde cada onda acende o plâncton.',
  controles: [['W S ou ↑ ↓', 'acelerar e dar ré'], ['A D ou ← →', 'leme'], ['Shift ou Espaço', 'potência máxima'], ['C', 'trocar de câmera'], ['Q E', 'olhar para os lados']],
  mapa: mapa(ROTA), pad: { 3: 'KeyC' },
  toque,
  hudHTML: `<div class="h-topo-e"><b data-h="anel"></b><span data-h="tempo"></span></div><div class="h-topo-d"><b data-h="pontos"></b><span data-h="card"></span></div><div class="h-aviso" data-h="aviso"></div>
    <div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas><div class="h-baixo-e"><small>MOTOR</small><i class="barra larga"><i data-h="motor"></i></i></div><div class="h-baixo-d"><span><small>RUMO</small> <em data-h="rumo"></em>°</span><b data-h="nos"></b><small>nós</small></div>`,
  pintar(h, d) { h('anel', d.livre ? 'Passeio' : `Anel ${d.anel}`); h('tempo', d.tempo); h('pontos', d.pontos.toLocaleString('pt-BR')); h('card', d.card ? `${d.card} ${d.card > 1 ? 'cardumes' : 'cardume'}` : ''); h('aviso', d.aviso); h('dist', `${d.dist} m`); h('rumo', d.rumo); h('nos', d.nos); h.estilo('alvo', 'display', d.livre ? 'none' : ''); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(3)}rad)`); h.estilo('motor', 'width', `${Math.round(Math.abs(d.motor) * 100)}%`); h.mapa?.(d); },
};

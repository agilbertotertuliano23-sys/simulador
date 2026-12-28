// Por Dentro: microdrone atravessando um computador ligado, com vinte anéis, vento de ventoinha e bateria contada.
import * as T from 'three';
import { reflexo, reflexoEnxuto } from '../../nucleo/ambiente.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, seguir, tabela, tempo } from '../../nucleo/util.js';
import { luzCor } from './pecas.js';
import { criarDrone } from './drone.js';
import { criarGabinete, INICIO } from './gabinete.js';
import { criarQuarto } from './quarto.js';
import { NIVEL } from './fluido.js';
import { Voo, piloto, criarDistancia, ANEIS, SANEL, noPonto, COMP } from './voo.js';
import toque from './toque.js';

// anel, azimute, elevação, distância da câmera na demonstração
const CENAS = tabela([[0, -1.1, 0.20, 8.5], [1.5, -1.3, 0.15, 8], [2.6, -0.8, 0.16, 8], [3.4, 0.4, 0.20, 8], [4.2, 1.3, 0.05, 7.5], [5.4, 1.7, 0.12, 7], [6.6, 0.3, 0.34, 9], [7.4, -0.7, 0.16, 9], [9, -1.1, 0.10, 8], [10, 0.2, 0.16, 8], [10.8, 1.2, 0.08, 8], [11.6, 0.8, 0.06, 9], [12.6, -0.9, -0.04, 10], [14, -1.2, 0.08, 9.5], [15.4, -0.9, 0.40, 10], [16.4, 0.9, 0.48, 9], [17.2, 2.5, 0.24, 11], [18, 3.14, 0.12, 22], [19, 3.14, 0.10, 60], [21, 3.0, 0.16, 105]]);

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, uT = { value: 0 }; cena.background = new T.Color(0.006, 0.004, 0.012);
  const pl = (x, y, z, w, h, r, g, b) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); return m; };
  const fundo = new T.Mesh(new T.SphereGeometry(40, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(0.050, 0.026, 0.080), side: T.BackSide }));
  const env = reflexo(app.r, [fundo, pl(0, 12, 0, 14, 5, 2.0, 1.25, 2.7), pl(12, 3, 3, 5, 10, 2.3, 0.45, 1.9), pl(-12, 4, 2, 4, 9, 0.85, 0.65, 2.3), pl(3, 6, 12, 10, 3, 1.5, 1.35, 1.8), pl(-5, -3, 12, 4, 1.2, 0.25, 1.3, 1.5), pl(0, -11, 3, 18, 6, 0.38, 0.09, 0.50), pl(-3, 3, -12, 12, 6, 0.10, 0.16, 0.26)], 0.035);
  const pc = criarGabinete(app, env, uT), quarto = criarQuarto(), dist = criarDistancia(pc.sol), drone = criarDrone(env), voo = new Voo(pc.sol, dist); cena.add(pc.obj, quarto, drone.obj); reflexoEnxuto();
  app.r.shadowMap.enabled = true; app.r.shadowMap.type = T.PCFShadowMap;
  const chave = new T.DirectionalLight(0xe6d8ff, 1.75); chave.castShadow = true; chave.shadow.mapSize.set(1024, 1024); Object.assign(chave.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); chave.shadow.bias = -0.0012; chave.shadow.normalBias = 0.05; cena.add(chave, chave.target, new T.HemisphereLight(0x9a7ce0, 0x3a1436, 0.95));
  const faisca = new Particulas(500, { tipo: 'risco' }), gota = new Particulas(600), poeira = new Particulas(260); cena.add(faisca.obj, gota.obj, poeira.obj);

  // anéis de passagem
  const ga = new T.PlaneGeometry(5.6, 5.6), aneis = ANEIS.map((p, i) => { const u = { uT, uA: { value: 0 }, uF: { value: 1 } }; const m = new T.Mesh(ga, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=position.xy/2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform float uT,uA,uF; void main(){ float r=length(v), a=atan(v.y,v.x); float k=smoothstep(.055,.02,abs(r-1.))*(.75+.25*sin(a*3.-uT*4.)); k+=smoothstep(.03,.012,abs(r-1.16))*step(.35,fract(a*1.9099+uT*.12))*.8; k+=exp(-abs(r-1.)*9.)*.16; k*=mix(.40,1.35,uA)*uF; if(k<.004) discard; gl_FragColor=vec4(mix(vec3(.62,.22,1.),vec3(.25,1.,.95),uA)*k*1.7,1.); }' }));
  const n = noPonto(SANEL[i] + 0.6).sub(noPonto(SANEL[i] - 0.6)).normalize(); m.position.set(...p); const g = i > 17 ? 2.6 : i === 16 ? 0.8 : 1; m.scale.setScalar(g); m.lookAt(m.position.clone().add(n)); m.renderOrder = 14; cena.add(m); return { m, u, n, p: new T.Vector3(...p), r: 2.75 * g, some: 0 }; });

  const S = {}, v = new T.Vector3(), w = new T.Vector3(), antes = new T.Vector3(), alvo = new T.Vector3(), cp = new T.Vector3(); let sem = 31; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, r1 = () => rnd() * 2 - 1;
  const avisar = (t, d = 2) => { S.aviso = t; S.tAviso = d; };
  function comecar(modo) {
    Object.assign(S, { modo, demo: modo === 'demo', livre: modo === 'passeio', t: 0, prox: 0, pontos: 0, bateria: 1, inteiro: 1, fim: false, tFim: 0, aviso: '', tAviso: 0, quedas: 0, toques: 0, perdidos: 0, avisouPorta: false, seq: 1, ultimo: 0, cam: 0, az: 0, el: 0.26, dist: 8, s: 0, max: 0, inv: 0, recupera: 0, cinza: 0 });
    dist.aberta = modo === 'passeio'; voo.manual = false; voo.reiniciar(v.set(...INICIO), modo === 'demo' ? 0.9 : 0.35); aneis.forEach((a) => { a.some = 0; }); app.ritmo = 1; S.rumoCam = voo.rumo; S.corte = true;
    if (modo === 'jogar') avisar(`Suba com ${entrada.dedo ? 'o polegar direito' : 'Espaço'} e passe pelos 20 anéis`, 5); if (modo === 'passeio') avisar('Voo livre: a porta de vidro está aberta', 4);
  }
  const voltar = () => { const s = S.livre ? 0 : S.prox ? SANEL[S.prox - 1] : 0; if (S.livre || !S.prox) v.set(...INICIO); else noPonto(s, v); noPonto(s + 3, w); voo.reiniciar(v, Math.atan2(w.x - v.x, -(w.z - v.z)) || 0); S.inteiro = 1; S.bateria = Math.max(S.bateria, 0.45); S.recupera = 0; S.inv = 1.5; S.corte = true; S.seq = 1; avisar('De volta ao último anel', 2); };

  function atualizar(dt, t) {
    uT.value = t; S.tAviso -= dt; S.inv -= dt; if (!S.fim) S.t += dt; const e = entrada; let c;
    if (S.demo || S.fim) { c = piloto(voo, S, S.demo ? (S.s > SANEL[17] ? 9 + Math.min(16, (S.s - SANEL[17]) * 0.5) : 9.6) : 14); if (S.fim && S.tFim > 1.5) c = { frente: 0, lado: 0, sobe: 0, gira: 0.12, v: 8, semVento: true }; }
    else { if (e.apertou('KeyT')) { voo.manual = !voo.manual; avisar(voo.manual ? 'Voo manual: ele não freia sozinho' : 'Voo estável', 2); } if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 3;
      c = { frente: limitar(e.y, -1, 1), lado: limitar(e.eixo(['KeyQ'], ['KeyE']) + e.olhar, -1, 1), sobe: limitar(e.eixo(['ShiftLeft', 'ShiftRight', 'KeyX', 'ControlLeft'], ['Space']) + e.toque.y2 - e.eixoPad(3), -1, 1), gira: limitar(e.x, -1, 1), turbo: e.tem('KeyF') || e.botaoPad(7) > 0.4 }; }
    voo.cai = S.recupera > 0; const nP = Math.max(1, Math.ceil(dt * 120)); let forte = 0;
    for (let i = 0; i < nP; i++) { antes.copy(voo.pos); voo.passo(dt / nP, c); forte = Math.max(forte, voo.batida); cruzar(); }
    S.max = Math.max(S.max, voo.vel.length()); if (S.demo && voo.folga < 0) S.batidasDemo = (S.batidasDemo || 0) + 1;
    if (forte > 3 && !S.demo && !S.fim) { if (forte > 5 && S.inv <= 0) { S.toques++; S.seq = 1; S.inv = 0.5; S.inteiro -= limitar((forte - 4) * 0.018, 0.03, 0.4); avisar('Contato!', 0.8); } som.estouro(700 + rnd() * 400, 0.18, Math.min(0.5, forte * 0.025)); for (let i = 0; i < Math.min(40, forte * 2); i++) faisca.emitir(voo.pos.x, voo.pos.y, voo.pos.z, r1() * 22, rnd() * 22, r1() * 22, 0.25 + rnd() * 0.4, 0.5, 0.15, 1.8, 0.9, 1.6, 0.9, true, 1.5); }
    if (!S.demo && !S.livre && !S.fim) { S.bateria -= dt * (0.0095 + voo.potencia * 0.0075 + (c.turbo ? 0.006 : 0)); if (S.bateria < 0.2 && S.bateria > 0 && Math.floor(t * 1.2) !== Math.floor((t - dt) * 1.2)) som.bip(1300, 0.08, 0.06, 'square'); }
    if (!S.recupera && !S.demo && !S.fim && (S.inteiro <= 0 || S.bateria <= 0)) { S.recupera = 1.3; S.quedas++; S.pontos = Math.max(0, S.pontos - 300); avisar(S.bateria <= 0 ? 'Bateria esgotada' : 'Drone danificado', 1.5); som.bip(300, 0.8, 0.14, 'sawtooth', 70); }
    if (S.recupera > 0) { S.recupera -= dt; if (S.recupera <= 0) voltar(); }

    // fluido reage ao sopro das hélices
    const fl = pc.fluido, alt = voo.pos.y - NIVEL; if (fl.sobre(voo.pos.x, voo.pos.z) && alt < 7 && alt > 0) { const f = (1 - alt / 7) ** 2; for (const [x, z] of [[-1, -0.8], [1, -0.8], [-1, 1], [1, 1]]) fl.toque(voo.pos.x + x + r1() * 0.2, voo.pos.z + z + r1() * 0.2, 0.85, -0.0075 * f * (0.8 + 0.5 * Math.sin(t * 13 + x * 3 + z))); if (rnd() < f * dt * 60 && alt < 4) gota.emitir(voo.pos.x + r1() * 1.8, NIVEL + 0.1, voo.pos.z + r1() * 1.8, r1() * 9, 7 + rnd() * 10, r1() * 9, 0.4, 0.13, 0.05, 1.4, 0.35, 1.1, 0.8, true, 0.5); }
    if (rnd() < dt * 40) gota.emitir(16.6 + r1() * 2.2, NIVEL + 0.1, -1.4 + rnd() * 0.4, r1() * 5, 5 + rnd() * 8, 2 + rnd() * 6, 0.45, 0.10, 0.04, 1.3, 0.35, 1.0, 0.7, true, 0.5);
    if (rnd() < dt * 18) poeira.emitir(camera.position.x + r1() * 12, camera.position.y + r1() * 8, camera.position.z + r1() * 12, r1() * 0.8, 0.4 + r1() * 0.5, r1() * 0.8, 5, 0.05, 0.05, 0.42, 0.28, 0.6, 0.55, false, 0.1);

    drone.obj.position.copy(voo.pos); drone.obj.quaternion.copy(voo.q); for (const [h, l] of drone.helices) h.rotation.y += l * dt * (14 + voo.potencia * 46); drone.luz.color.copy(luzCor(S.inteiro < 0.35 ? 0xff4030 : 0x9a4dff, 2.6 + Math.sin(t * 5) * 0.4)); drone.obj.visible = !(S.cam === 2 && !S.demo && !S.fim);
    if (S.demo) dist.aberta = S.s > SANEL[16]; else if (!S.livre) dist.aberta = S.prox >= 15; pc.atualizar(dt, t, dist.aberta); fl.passo(dt, t);
    aneis.forEach((a, i) => { const at = i === S.prox && !S.livre; if (i < S.prox) a.some += dt * 2.5; a.m.visible = !S.livre && !S.demo && a.some < 1 && i < S.prox + 3; a.u.uA.value = at || i < S.prox ? 1 : 0; a.u.uF.value = 1 - a.some; a.m.scale.setScalar((i > 17 ? 2.6 : i === 16 ? 0.8 : 1) * (1 + a.some * 0.7)); });
    chave.position.copy(voo.pos).add(v.set(11, 20, 26)); chave.target.position.copy(voo.pos); faisca.atualizar(t, app); gota.atualizar(t, app); poeira.atualizar(t, app); cam(dt);
    som.motor('helice', 150 + voo.potencia * 130, 0.05 + voo.potencia * 0.05, { tipo: 'sawtooth', harm: [1, 1.03, 2.02, 4.1], corte: 7 }); som.sopro('ar', 700 + voo.vento * 30, 0.02 + voo.vento * 0.008); som.sopro('pc', 210, 0.05); som.sopro('agua', 1500, fl.sobre(voo.pos.x, voo.pos.z) ? 0.05 : 0.012);
  }
  function cruzar() { // passou pelo plano do anel, por dentro?
    if (S.livre || S.fim || S.prox >= aneis.length) return;
    // vale o anel da vez ou, se ele ficou para trás, um dos três seguintes: errar custa pontos, não prende ninguém
    for (let q = S.prox; q < Math.min(aneis.length, S.prox + (S.demo ? 1 : 4)); q++) { const a = aneis[q], d0 = v.subVectors(antes, a.p).dot(a.n), d1 = w.subVectors(voo.pos, a.p).dot(a.n); if (d0 < 0 && d1 >= 0 && w.addScaledVector(a.n, -d1).length() <= a.r) { passar(q, w.length() < a.r * 0.35); return; } }
  }
  function passar(q, centro) {
    const pulou = q - S.prox; S.prox = q + 1; if (S.demo) { S.prox = Math.min(S.prox, aneis.length - 1); return; }
    if (pulou) { S.perdidos += pulou; S.ultimo = -99; }
    S.seq = S.t - S.ultimo < 6 ? Math.min(5, S.seq + 1) : 1; S.ultimo = S.t; S.pontos += (200 + (centro ? 100 : 0)) * S.seq; S.bateria = Math.min(1, S.bateria + 0.025); som.portal(S.prox % 11); if (pulou) avisar(pulou > 1 ? `${pulou} anéis perdidos` : 'Um anel perdido', 1.4); else if (centro) avisar('No centro!', 0.9); if (S.prox >= 15 && !S.avisouPorta && (S.avisouPorta = true)) avisar('A porta abriu: saia do gabinete', 3);
    if (S.prox >= aneis.length) { S.fim = true; S.s = SANEL[19]; S.pontos += Math.round(S.bateria * 3000 + S.inteiro * 1000 + Math.max(0, 90 - S.t) * 40); avisar('Você saiu!', 3); } }
  function cam(dt) {
    let az, el, D; if (S.demo) { let i = 0; while (i < SANEL.length - 1 && S.s > SANEL[i]) i++; const a = i ? SANEL[i - 1] : 0; [az, el, D] = CENAS(i - 1 + (S.s - a) / Math.max(1, SANEL[i] - a) + (S.s > SANEL[19] ? 1 : 0)); if (S.t < 0.1) S.corte = true; } else if (S.fim) { S.tFim += dt; az = 3.14 + S.tFim * 0.12; el = 0.12; D = 26 + S.tFim * 9; } else { az = S.cam === 1 ? 2.6 : 0; el = 0.27; D = 7.6 + voo.vel.length() * 0.06; }
    const k = S.corte ? 1e3 : 1; S.rumoCam += Math.atan2(Math.sin(voo.rumo - S.rumoCam), Math.cos(voo.rumo - S.rumoCam)) * (1 - Math.exp(-(S.demo ? 1.5 : 4.2) * dt * k)); S.az = seguir(S.az, az, 3 * k, dt); S.el = seguir(S.el, el, 3 * k, dt); S.dist = seguir(S.dist, D, 2.6 * k, dt);
    if (S.cam === 2 && !S.demo && !S.fim) { v.set(0, 0.32, -1.5).applyQuaternion(voo.q).add(voo.pos); camera.position.copy(v); camera.quaternion.copy(voo.q); camera.fov = seguir(camera.fov, 88, 6 * k, dt); }
    else { const a = S.rumoCam + S.az, ce = Math.cos(S.el); v.set(-Math.sin(a) * ce, Math.sin(S.el), Math.cos(a) * ce); alvo.copy(voo.pos); alvo.y += 0.5;
      let livre = 1.2; const passo = S.dist > 20 ? 1.2 : 0.5; while (livre < S.dist) { const q = livre + passo, f = dist.dCam(alvo.x + v.x * q, alvo.y + v.y * q, alvo.z + v.z * q); if (f < 0.75) break; livre = q; } S.longe = seguir(S.longe ?? livre, Math.min(livre, S.dist), livre < (S.longe ?? 99) ? 12 * k : 3 * k, dt); cp.copy(alvo).addScaledVector(v, Math.min(S.longe, S.dist)); if (S.longe < 5) cp.y += (5 - S.longe) * 0.10; camera.position.copy(cp); camera.up.set(0, 1, 0); w.copy(alvo); if (S.demo || S.fim) w.lerp(alvo.set(-20, 40, 0), S.dist > 45 ? Math.min(0.85, (S.dist - 45) / 50) : 0); camera.lookAt(w); camera.fov = seguir(camera.fov, S.demo ? 46 : 56, 6 * k, dt); }
    // de dentro do gabinete, olhando para a placa-mãe, o quarto fica todo atrás do painel
    camera.getWorldDirection(w); quarto.visible = !(w.z < -0.76 && camera.position.z < 11 && Math.abs(camera.position.x) < 24.5);
    camera.updateProjectionMatrix(); S.corte = false; fx.u.uBorrao.value = S.demo ? 0 : limitar((voo.vel.length() - 17) / 14, 0, 1) * 0.035; if (S.recupera > 0) fx.u.uFlash.value.set(0.01, 0, 0.02, limitar(1.3 - S.recupera, 0, 0.9)); else fx.u.uFlash.value.w = seguir(fx.u.uFlash.value.w, 0, 5, dt);
  }
  fx.u.uBloom.value = 0.36; fx.prefiltro.uniforms.corte.value = 0.95; fx.u.uExp.value = 1.0; fx.u.uSat.value = 1.08; fx.u.uVinheta.value = 0.38; fx.u.uSombra.value.set(0.010, 0.004, 0.018); fx.u.uRaios.value = 0;
  return { comecar, atualizar, S, voo, dist, pc,
    get fim() { return S.demo ? S.s > COMP - 2 : S.fim && S.tFim > 4; },
    hud: () => { const a = aneis[Math.min(S.prox, 19)].p, dx = a.x - voo.pos.x, dy = a.y - voo.pos.y, dz = a.z - voo.pos.z; return { anel: `${S.prox}/20`, tempo: tempo(S.t), pontos: S.pontos, seq: S.seq, bateria: limitar(S.bateria, 0, 1), inteiro: limitar(S.inteiro, 0, 1), vel: Math.round(voo.vel.length()), alt: voo.pos.y.toFixed(1), aviso: S.tAviso > 0 ? S.aviso : '', seta: Math.atan2(dx, -dz) - voo.rumo, dist: Math.round(Math.hypot(dx, dy, dz)), sobe: dy, livre: S.livre, modo: voo.manual ? 'Manual' : 'Estável' }; },
    resultado: () => ({ titulo: S.toques || S.quedas || S.perdidos ? 'Você saiu do gabinete' : 'Voo limpo', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t)], ['Anéis', `${20 - S.perdidos} de 20`], ['Bateria restante', `${Math.round(Math.max(0, S.bateria) * 100)}%`], ['Contatos', String(S.toques)], ['Quedas', String(S.quedas)]] }) };
}

export default {
  id: 'drone', titulo: 'Por Dentro', camera: { fov: 56, perto: 0.12, longe: 900 }, criar, modos: [['jogar', 'Fazer o percurso'], ['passeio', 'Voo livre']],
  resumo: 'Um drone de quatro centímetros solto dentro de um computador ligado.',
  controles: [['W S ou ↑ ↓', 'avançar e recuar'], ['A D ou ← →', 'virar'], ['Espaço / Shift', 'subir / descer'], ['Q E', 'deslizar de lado'], ['F', 'acelerar'], ['C', 'trocar de câmera'], ['T', 'voo estável ou manual']],
  pad: { 3: 'KeyC', 2: 'KeyT' }, toque,
  hudHTML: `<div class="h-topo-e"><b data-h="anel"></b><span data-h="tempo"></span><span data-h="modo"></span></div><div class="h-topo-d"><b data-h="pontos"></b><span data-h="seq"></span></div><div class="h-aviso" data-h="aviso"></div>
    <div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><div class="h-baixo-e duas"><small>BATERIA</small><i class="barra larga"><i data-h="bateria"></i></i><small>ESTRUTURA</small><i class="barra larga"><i data-h="inteiro"></i></i></div><div class="h-baixo-d"><span><small>ALTURA</small> <em data-h="alt"></em> cm</span><b data-h="vel"></b><small>cm/s</small></div>`,
  pintar(h, d) { h('anel', d.livre ? 'Voo livre' : `Anel ${d.anel}`); h('tempo', d.tempo); h('modo', d.modo); h('pontos', d.pontos.toLocaleString('pt-BR')); h('seq', d.seq > 1 ? `sequência ×${d.seq}` : ''); h('aviso', d.aviso); h('alt', d.alt.replace('.', ',')); h('vel', d.vel); h('dist', `${d.dist} cm${d.sobe > 2 ? ' · suba' : d.sobe < -2 ? ' · desça' : ''}`); h.estilo('alvo', 'display', d.livre ? 'none' : ''); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(3)}rad)`); h.estilo('bateria', 'width', `${Math.round(d.bateria * 100)}%`); h.estilo('inteiro', 'width', `${Math.round(d.inteiro * 100)}%`); h.raiz('fraca', d.bateria < 0.2 ? 1 : 0); },
};

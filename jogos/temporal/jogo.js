// Temporal: leve o barco de pesca pelo canal, de noite e na tempestade, até o trapiche.
import * as T from 'three';
import { criarAmbiente, criarCeu } from '../../nucleo/ambiente.js';
import { Mar } from '../../nucleo/mar.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, mistura, suave, seguir, tempo } from '../../nucleo/util.js';
import { ONDAS, GLSL_VAGA, Ondas } from './ondas.js';
import { criarLuzes } from './luzes.js';
import { criarBarco } from './barco.js';
import { criarCosta, BOIAS, BERCO, PORTO, meio } from './costa.js';
import { GLSL_MAR, uniformesMar, criarChuva, RASTRO } from './agua.js';
import { Barco, piloto } from './fisica.js';
import { mapa } from './mapa.js';
import toque from './toque.js';

const LUA = new T.Vector3(-0.42, 0.40, -0.82).normalize(), rnd = Math.random, r1 = () => rnd() * 2 - 1, NOS = 1.944;
// vagalhões: posição do barco em z, ângulo de chegada e altura
const VAGAS = [[-330, 0.10, 4.2], [-560, 0.62, 4.4], [-800, -0.60, 4.8], [-1020, 0.25, 5.6], [-1230, -0.85, 4.8], [-1430, 0.70, 5.4]];
// céu: [zênite, horizonte, névoa, luz do céu, luz de baixo, nuvem clara, nuvem escura, lua]
const NOITE = [[0.010, 0.026, 0.090], [0.040, 0.085, 0.200], [0.030, 0.066, 0.150], [0.040, 0.080, 0.185], [0.010, 0.020, 0.040], [0.100, 0.165, 0.330], [0.014, 0.030, 0.082], [0.20, 0.29, 0.46]];

async function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, amb = criarAmbiente(app.ruido); amb.uSolDir.value.copy(LUA); amb.uNevoaDens.value = 0.0016; amb.uNevoaAlt.value = 260; amb.uNuvens.value = 0.80; const nomes = ['uZenite', 'uHorizonte', 'uNevoaCor', 'uAmbCeu', 'uAmbChao', 'uNuvemLuz', 'uNuvemSombra', 'uSolCor'], u = { ...amb, ...criarLuzes() }, uRaio = { value: new T.Vector4(0, 0.2, -1, 0) };
  cena.add(criarCeu(amb, { uniforms: { uRaio }, extra: 'uniform vec4 uRaio; vec3 ceuExtra(vec3 d,vec3 c){ float m=max(dot(d,uSolDir),0.), r=max(dot(d,normalize(uRaio.xyz)),0.); return c+uSolCor*pow(m,10.)*.30+vec3(.62,.74,1.)*uRaio.w*(pow(r,8.)*1.1+.10); }' }));
  const costa = criarCosta(amb, u, LUA), uM = uniformesMar(costa.mapa), ondas = new Ondas(null), mar = new Mar(amb, { altura: 0.8, funda: 0x020a16, rasa: 0x06374c, ondas: ONDAS, onda: GLSL_VAGA, glsl: GLSL_MAR, uniforms: { ...u, ...uM, ...ondas.u }, aneis: 165, setores: 168, primeiro: 0.75, razao: 1.045, aspereza: 1.15 }); ondas.mar = mar;
  const barco = criarBarco(u), b = new Barco(ondas, costa), chuva = criarChuva(u); cena.add(costa.obj, mar.obj, barco.obj, chuva);
  const parados = [[-1, 58, PORTO - 21], [1, 84, PORTO - 5]].map(([g, x, z]) => { const m = new T.Mesh(barco.casco, barco.mat); m.position.set(x, 0, z); m.rotation.order = 'YXZ'; m.rotation.y = g * Math.PI / 2 + 0.06; cena.add(m); return m; });
  const nevoa = new Particulas(900, { tipo: 'fumaca', campo: app.ruido.campo }), gota = new Particulas(1400, { tipo: 'risco' }); cena.add(nevoa.obj, gota.obj);
  const raio = fita(); cena.add(raio.obj);
  const S = { t: 0, cam: 0 }, camP = new T.Vector3(), alvoC = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3(), rastro = []; let leme = 0, velC = new T.Vector3(), antesC = new T.Vector3();
  const avisar = (x, s = 2) => { S.aviso = x; S.tAviso = s; }, ganhar = (x, s = 1.7) => { S.ganho = x; S.tGanho = s; };

  function comecar(modo) {
    Object.assign(S, { modo, t: 0, demo: modo === 'demo', livre: modo === 'livre', fim: false, tFim: 0, venceu: false, motivo: '', prox: 0, passou: 0, vagas: 0, proas: 0, pontos: 0, aviso: '', tAviso: 0, ganho: '', tGanho: 0, cam: 0, treme: 0, bravo: 0.3, raio: 0, tRaio: 6, max: 0, soma: 0, atraca: 0, pronta: false, tDemo: 0, giraC: 0, tMar: 25 });
    ondas.limpar(); mar.altura = 0.9; b.reiniciar(0, modo === 'demo' ? -120 : 30, 0); if (S.demo) b.v = 7; rastro.length = 0; nevoa.limpar(); gota.limpar(); app.ritmo = 1; barco.obj.visible = true; if (modo === 'jogar') avisar('Leve o barco até o porto', 4); if (S.livre) avisar('Mar livre', 3);
  }
  const alvo = () => (S.prox < BOIAS.length ? BOIAS[S.prox] : BERCO);
  function acabar(venceu, motivo) { if (S.fim) return; S.fim = true; S.venceu = venceu; S.motivo = motivo; avisar(motivo, 5); if (venceu) { S.pontos += Math.round(Math.max(0, 330 - S.t) * 20 + b.casco * 1500 + (1 - b.agua) * 800); som.portal(9); } else som.estouro(70, 1.2, 0.6); }

  function atualizar(dt, t) {
    amb.uTempo.value = t; S.tAviso -= dt; S.tGanho -= dt; S.t += dt; const e = entrada; let c = { x: 0, y: 0, bomba: 0 };
    if (S.demo) { S.tDemo += dt; c = piloto(b, S.prox < BOIAS.length ? alvo() : null, meio, BERCO); } else if (S.fim) c = { x: 0, y: S.venceu ? limitar(-b.v * 0.6, -0.4, 0.4) : 0, bomba: S.venceu ? 1 : 0 };
    else { c = { x: limitar(e.x, -1, 1), y: limitar(e.y, -1, 1), bomba: e.tem('Space') || e.botaoPad(0) > 0.5 ? 1 : 0 }; if (e.apertou('KeyF')) { b.farol = !b.farol; som.bip(320, 0.05, 0.12, 'square'); } if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 3; }
    S.bomba = c.bomba; leme = seguir(leme, c.x, 5, dt);
    // o mar cresce no meio do caminho e amansa dentro do porto
    const alvoMar = S.livre ? 1.5 : mistura(0.9, 2.35, suave(-60, -520, b.z)) * mistura(0.17, 1, suave(-1700, -1470, b.z)); mar.altura = seguir(mar.altura, alvoMar, 0.35, dt); S.bravo = seguir(S.bravo, suave(0.3, 1.7, alvoMar), 0.4, dt); uM.uBravo.value = S.bravo; mar.t = t;
    if (!S.livre && S.vagas < VAGAS.length && b.z < VAGAS[S.vagas][0] && !S.fim) vagalhao(...VAGAS[S.vagas++].slice(1)); if (S.livre && (S.tMar -= dt) < 0) { S.tMar = 26 + rnd() * 14; vagalhao(r1() * 0.9 - b.psi, 3.4 + rnd() * 2); }
    const n = Math.max(1, Math.ceil(dt * 100)); let bat = 0, pan = 0; for (let i = 0; i < n; i++) { ondas.passo(dt / n); mar.t = t - dt + dt * (i + 1) / n; if (!b.virou) b.passo(dt / n, c); bat = Math.max(bat, b.batida); pan = Math.max(pan, b.pancada); }
    if (b.virou || b.agua >= 1) { if (S.demo) { b.virou = false; b.rol = 0; b.agua = 0.5; } else { acabar(false, b.virou ? 'O barco virou' : 'O porão encheu'); b.rol = seguir(b.rol, Math.sign(b.rol || 1) * (b.virou ? 2.9 : 0.5), 1.1, dt); b.y = seguir(b.y, ondas.nivel(b.x, b.z) - 0.9 - S.tFim * 0.28, 1.5, dt); } } else if (b.casco <= 0 && !S.demo) acabar(false, 'O casco cedeu');
    S.max = Math.max(S.max, b.v); S.soma += Math.abs(b.v) * dt; if (S.fim) S.tFim += dt; julgar(dt);
    if (bat) { respingo(bat); S.treme = Math.min(1, bat * 0.12); som.estouro(150, 0.5, Math.min(0.5, bat * 0.07)); } if (pan) { S.treme = 1; som.estouro(260, 0.35, 0.6); e.vibrar?.(1, 0.6, 260); if (!S.fim && !S.demo) avisar('Pedra', 1.2); }
    barco.obj.position.set(b.x, b.y, b.z); barco.obj.rotation.set(b.arf, -b.psi, -b.rol); barco.atualizar(dt, t, b, leme); uM.uBarcoI.value.copy(barco.obj.matrixWorld).invert(); uM.uBarco.value.set(b.x, b.z, 0, limitar(Math.abs(b.v) / 6, 0.15, 1));
    for (const m of parados) { m.position.y = ondas.nivel(m.position.x, m.position.z); m.rotation.z = Math.sin(t * 0.9 + m.position.x) * 0.05; m.rotation.x = Math.sin(t * 0.7 + m.position.x) * 0.025; }
    esteira(dt); espumar(dt); relampago(dt, t); costa.atualizar(t, ondas.nivel.bind(ondas)); cam(dt, t); mar.atualizar(t, camera); antesC.copy(camera.position); for (const p of [nevoa, gota]) p.atualizar(t, app);
    // terceira luz: lampião do trapiche ou o da boia mais próxima
    const L = u.uLamp.value[2]; if (b.z < PORTO + 260) L.set(BERCO.x + 9, 4.4, PORTO - 14.8, 9); else { v.set(0, 5.9, -0.55).applyMatrix4(barco.obj.matrixWorld); L.set(v.x, v.y, v.z, 0.7); }
    chuva.material.uniforms.uForca.value = 0.25 + S.bravo * 0.75; const giro = 34 + Math.abs(b.v) * 3.2 + Math.abs(c.y) * 14; som.motor('motor', giro, S.fim && !S.venceu ? 0 : 0.10 + Math.abs(c.y) * 0.09, { corte: 5 }); som.sopro('vento', 420 + S.bravo * 380 + Math.sin(t * 0.6) * 90, 0.05 + S.bravo * 0.13, 0.9); som.sopro('mar', 210 + b.v * 14, 0.10 + S.bravo * 0.14 + b.v * 0.008); som.sopro('bomba', 1500, c.bomba ? 0.05 : 0, 2);
  }
  function vagalhao(a, alt) { const p = b.v * 5; ondas.soltar(b.x + Math.sin(b.psi) * p, b.z - Math.cos(b.psi) * p, a, alt); if (S.demo) return; const rel = Math.atan2(Math.sin(-a - b.psi), Math.cos(-a - b.psi)); avisar(`Vagalhão ${Math.abs(rel) < 0.35 ? 'pela proa' : rel > 0 ? 'a boreste' : 'a bombordo'}: aponte a proa para ele`, 4.5); som.estouro(55, 2.2, 0.35); }
  function julgar(dt) {
    for (const g of ondas.vagas) if (g.alvo > 1 && !g.passou && b.x * g.x + b.z * g.z - g.s < -3) { g.passou = true; const cosA = -(Math.sin(b.psi) * g.x - Math.cos(b.psi) * g.z); if (S.fim) continue; if (cosA > 0.78) { S.proas++; S.pontos += 600; ganhar('+600 Proa na onda'); som.portal(4); } else if (!S.demo) ganhar(cosA > 0.4 ? 'Passou raspando' : 'Pegou de lado'); }
    if (S.fim || S.livre) return; const g = BOIAS[S.prox]; if (g && b.z < g.z) { const dentro = Math.abs(b.x - g.x) < g.vao; if (dentro) { S.passou++; S.pontos += 500; ganhar(`+500 Boia ${S.prox + 1} de ${BOIAS.length}`); som.bip(740, 0.5, 0.14, 'sine'); som.bip(1110, 0.7, 0.08, 'sine', null, 0.08); } else if (!S.demo) avisar('Fora das boias', 1.4); S.prox++; if (S.prox === BOIAS.length && !S.demo) avisar('Entre no porto e encoste devagar no trapiche', 5); }
    if (S.prox >= BOIAS.length) { const d = Math.hypot(b.x - BERCO.x, b.z - BERCO.z); if (d < BERCO.raio) { if (Math.abs(b.v) < 2.2) { S.atraca += dt; if (S.atraca > 1.2) acabar(true, 'Barco atracado'); } else { S.atraca = 0; if (S.tAviso <= 0 && !S.demo) avisar('Mais devagar', 0.6); } } else S.atraca = 0; }
  }
  function esteira(dt) { S.tR = (S.tR ?? 0) - dt; for (const r of rastro) r.z += dt / 7.5; const [x, z] = b.ponto(-4.2, 0); if (S.tR <= 0 || !rastro.length) { S.tR = 0.55; rastro.unshift({ x, y: z, z: 0, w: limitar(Math.abs(b.v) / 5, 0, 1) }); if (rastro.length > RASTRO) rastro.pop(); } else { rastro[0].x = x; rastro[0].y = z; rastro[0].z = 0; } uM.uRastro.value.forEach((q, i) => { const r = rastro[i]; if (r) q.set(r.x, r.y, Math.min(1, r.z), Math.max(0.001, r.w)); else q.set(0, 0, 1, 0); }); }
  /** Cor da espuma no ar perto do barco: céu mais o alaranjado dos lampiões. */
  const bruma = (x, y, z, vx, vy, vz, dur, t0, t1, a) => { const k = amb.uAmbCeu.value, s = amb.uSolCor.value; nevoa.emitir(x, y, z, vx, vy, vz, dur, t0, t1, k.r * 2.0 + s.r * 0.5 + 0.03, k.g * 2.0 + s.g * 0.5 + 0.02, k.b * 2.0 + s.b * 0.45, a, true, 0.7); };
  function respingo(f) { const m = Math.min(90, Math.round(f * 15)); for (let i = 0; i < m; i++) { const l = i % 2 ? 1 : -1, a = 4.4 - rnd() * 2.6, [x, z] = b.ponto(a, l * (0.3 + rnd() * 0.9)), y = ondas.nivel(x, z) + 0.2, s = Math.sin(b.psi), c = Math.cos(b.psi), k = l * (2 + rnd() * f * 1.1), q = b.v * 0.75 + r1() * 1.5; const vx = s * q + c * k, vz = -c * q + s * k, vy = 2.2 + rnd() * f * 1.25; if (i % 3) gota.emitir(x, y, z, vx, vy * 1.15, vz, 0.8 + rnd() * 0.7, 0.10, 0.18, 0.35, 0.46, 0.62, 0.6, true, 0.35); else bruma(x, y, z, vx * 0.8, vy, vz * 0.8, 1.1 + rnd() * 0.7, 0.6, 3.2, 0.42); } }
  function espumar(dt) {
    const f = Math.abs(b.v); if (b.ar > 0.8) return; let m = Math.floor(dt * (f * 7) + rnd()); for (let i = 0; i < m; i++) { const l = rnd() < 0.5 ? -1 : 1, [x, z] = b.ponto(3.6 - rnd() * 1.6, l * (0.7 + rnd() * 0.5)), s = Math.sin(b.psi), c = Math.cos(b.psi), k = l * (1 + rnd() * 1.6); bruma(x, ondas.nivel(x, z) + 0.1, z, s * f * 0.6 + c * k, 1 + rnd() * 1.4, -c * f * 0.6 + s * k, 0.8 + rnd() * 0.5, 0.35, 1.7, 0.22 * Math.min(1, f / 6)); }
    if (rnd() < dt * f * 2.2) { const [x, z] = b.ponto(-4.6, r1() * 0.9); bruma(x, ondas.nivel(x, z) + 0.15, z, r1() * 0.8, 0.8 + rnd(), r1() * 0.8, 1.2, 0.7, 2.8, 0.24); }
    // névoa arrancada das cristas e das pedras
    if (rnd() < dt * 26 * S.bravo) { const a = rnd() * 6.28, d = 10 + rnd() * 70, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d, y = ondas.nivel(x, z); if (y > mar.altura * 0.95) bruma(x, y + 0.2, z, 3 + rnd() * 3, 0.8 + rnd(), 6 + rnd() * 5, 1.3, 1.0, 5.0, 0.20); }
    for (const q of costa.lajes) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < 150 && rnd() < dt * 2.4 * S.bravo) { const a = rnd() * 6.28, x = q.x + Math.cos(a) * q.r, z = q.z - Math.abs(Math.sin(a)) * q.r; for (let i = 0; i < 5; i++) bruma(x + r1(), ondas.nivel(x, z) + 0.3, z + r1(), r1() * 2, 4 + rnd() * 5, 2 + r1() * 2, 1.5, 0.9, 4.2, 0.34); } }
  }
  function relampago(dt, t) {
    S.tRaio -= dt; if (S.tRaio < 0) { S.tRaio = 7 + rnd() * 10 / Math.max(0.3, S.bravo); const a = b.psi + r1() * 1.1, d = 700 + rnd() * 700; S.raio = 1; raio.riscar(b.x + Math.sin(a) * d, b.z - Math.cos(a) * d, 330 + rnd() * 120, camera.position); uRaio.value.set(Math.sin(a), 0.22, -Math.cos(a), 0); som.estouro(62, 2.6, 0.30 + 160 / d, d / 340); }
    S.raio = Math.max(0, S.raio - dt * 2.1); const k = S.raio * (S.raio > 0.55 ? 0.55 + 0.45 * Math.sign(Math.sin(t * 60)) : 1); raio.obj.visible = S.raio > 0.45; raio.u.uA.value = k; uRaio.value.w = k * k * 0.9; const F = 1 + k * k * 4.5; nomes.forEach((q, i) => { const o = NOITE[i], f = i === 7 ? 1 + k * 1.2 : F; amb[q].value.setRGB(o[0] * f, o[1] * f, o[2] * (i === 7 ? f : 1 + k * k * 3.2)); });
  }
  function cam(dt, t) {
    const o = barco.obj, livre = S.demo || S.fim, q = S.tDemo % 46; let modo = S.demo ? (q > 12 && q < 20 ? 1 : q > 28 && q < 36 ? 2 : 0) : S.fim ? 0 : S.cam; const olha = livre ? 0 : entrada.olhar + entrada.eixo(['KeyQ'], ['KeyE']); S.giraC = seguir(S.giraC, olha * 1.7, 4, dt); let fov = 52;
    if (modo === 1) { // no leme: a câmera vai com o barco
      v.set(-0.10, 2.52, 4.05).applyMatrix4(o.matrixWorld); camera.position.copy(v); camera.up.set(Math.sin(b.rol * 0.75) * Math.cos(b.psi), Math.cos(b.rol * 0.75), Math.sin(b.rol * 0.75) * Math.sin(b.psi)); const a = b.psi + S.giraC, p = b.arf * 0.62 - 0.17; w.set(v.x + Math.sin(a) * Math.cos(p) * 10, v.y + Math.sin(p) * 10, v.z - Math.cos(a) * Math.cos(p) * 10); camera.lookAt(w); fov = 68; S.pronta = false; }
    else {
      let az = S.giraC, dist = 14.6, alto = 5.6, frente = 5.5; if (modo === 2) { az += 1.25; dist = 15; alto = 2.6; frente = 0; } if (S.fim) { az += 0.6 + S.tFim * 0.16; dist = 17; alto = 5; frente = 0; } const a = b.psi + az; w.set(b.x - Math.sin(a) * dist, b.y * 0.65 + alto, b.z + Math.cos(a) * dist); if (!S.pronta) { camP.copy(w); S.pronta = true; } camP.lerp(w, 1 - Math.exp(-4.2 * dt)); camP.y = Math.max(camP.y, ondas.nivel(camP.x, camP.z) + 1.5, costa.chao(camP.x, camP.z) + 1.5);
      camera.position.copy(camP); camera.up.set(0, 1, 0); alvoC.set(b.x + Math.sin(b.psi) * frente, b.y * 0.8 + 2.0, b.z - Math.cos(b.psi) * frente); camera.lookAt(alvoC); camera.rotateZ(-b.rol * 0.10); }
    S.treme = seguir(S.treme, 0, 5, dt); if (S.treme > 0.02) camera.position.add(v.set(r1(), r1(), r1()).multiplyScalar(S.treme * 0.16)); camera.fov = seguir(camera.fov, fov, S.pronta ? 6 : 60, dt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); velC.copy(camera.position).sub(antesC).divideScalar(Math.max(dt, 0.004)); if (velC.length() > 40) velC.set(0, 0, 0); chuva.material.uniforms.uVelC.value.lerp(velC, 0.1);
  }
  fx.u.uExp.value = 1.55; fx.u.uBloom.value = 0.62; fx.u.uVinheta.value = 0.34; fx.u.uSat.value = 1.10; fx.u.uContraste.value = 1.06; relampago(0, 0);
  return { comecar, atualizar, S, b, ondas, costa, barco, vagalhao, alvo, piloto: () => piloto(b, S.prox < BOIAS.length ? alvo() : null, meio, BERCO), get rumo() { return b.psi; }, get fim() { return (S.fim && S.tFim > 5.5); },
    hud: () => { const p = alvo(), a = Math.atan2(p.x - b.x, -(p.z - b.z)) - b.psi; return { boias: S.passou, total: BOIAS.length, prox: S.prox, resta: S.livre ? 'Mar livre' : tempo(S.t).split('.')[0], relogio: S.t, pontos: S.pontos, aviso: S.tAviso > 0 ? S.aviso : '', ganho: S.tGanho > 0 ? S.ganho : '', vel: Math.abs(b.v * NOS).toFixed(0), re: b.v < -0.3, agua: b.agua, casco: b.casco, bomba: S.bomba, farol: b.farol, seta: a, dist: Math.round(Math.hypot(p.x - b.x, p.z - b.z)), guia: !S.livre, psi: b.psi, x: b.x, z: b.z, onda: (mar.altura * 2 * 1.35).toFixed(1), lajes: costa.lajes, vagas: ondas.vagas }; },
    resultado: () => ({ titulo: S.venceu ? 'Barco atracado' : S.motivo || 'Temporal', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t - S.tFim)], ['Boias', `${S.passou} de ${BOIAS.length}`], ['Proa na onda', `${S.proas} de ${S.vagas}`], ['Casco', `${Math.round(b.casco * 100)}%`], ['Maior inclinação', `${Math.round(b.maxRol * 57.3)}°`], ['Velocidade máxima', `${Math.round(S.max * NOS)} nós`]] }) };
}
/** Raio: linha quebrada com ramos, virada para a câmera. */
function fita() {
  const N = 90, g = new T.BufferGeometry(), P = new T.BufferAttribute(new Float32Array(N * 18), 3); g.setAttribute('position', P); const u = { uA: { value: 0 } }, obj = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor=vec4(vec3(5.,6.,8.)*uA,1.); }' })); obj.frustumCulled = false; obj.visible = false; obj.renderOrder = 1;
  return { obj, u, riscar(x, z, alto, olho) { let n = 0; const d = Math.hypot(x - olho.x, z - olho.z) || 1, lx = -(z - olho.z) / d, lz = (x - olho.x) / d, seg = (a, b, w) => { if (n >= N) return; const q = [[a, -w], [a, w], [b, w * 0.9], [a, -w], [b, w * 0.9], [b, -w * 0.9]]; q.forEach(([p, s], i) => P.setXYZ(n * 6 + i, p[0] + lx * s, p[1], p[2] + lz * s)); n++; }, ramo = (p, w, passo, cai) => { while (p[1] > (cai ? -5 : 60) && n < N) { const k = r1() * passo, q = [p[0] + lx * k, p[1] - passo * (0.5 + rnd() * 0.8), p[2] + lz * k]; seg(p, q, w); if (cai && rnd() < 0.20 && w > 0.9) ramo(q.slice(), w * 0.45, passo * 0.9, false); if (!cai && rnd() < 0.18) return; p = q; } }; ramo([x, alto, z], 1.6 * d / 900, 15, true); for (let i = n * 6; i < N * 6; i++) P.setXYZ(i, 0, -99, 0); P.needsUpdate = true; } };
}

export default {
  id: 'temporal', titulo: 'Temporal', camera: { fov: 52, perto: 0.12, longe: 6000 }, criar, modos: [['jogar', 'Jogar'], ['livre', 'Mar livre'], ['demo', 'Ver o piloto automático']],
  resumo: 'Noite de tempestade. Leve o barco de pesca entre as boias, enfrente os vagalhões de proa e atraque no porto.',
  controles: [['A D ou ← →', 'leme'], ['W S ou ↑ ↓', 'motor e ré'], ['Espaço', 'bomba de porão'], ['F', 'holofote'], ['C', 'trocar de câmera'], ['Q E', 'olhar para os lados']],
  mapa, pad: { 3: 'KeyC', 2: 'KeyF' }, toque,
  hudHTML: `<div class="h-topo-e"><b><u data-h="boias"></u>/<u data-h="total"></u></b><span data-h="resta"></span></div><div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><div class="h-topo-d"><b data-h="pontos"></b></div>
    <div class="h-aviso" data-h="aviso"></div><div class="h-ganho" data-h="ganho"></div><canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas><div class="h-casco duas"><small>PORÃO</small><i class="barra"><i data-h="agua"></i></i><small>CASCO</small><i class="barra"><i data-h="casco"></i></i></div>
    <div class="h-baixo-d"><span><small>ONDA</small> <em data-h="onda"></em> m</span><b data-h="vel"></b><small>nós</small></div>`,
  pintar(h, d) { h('boias', d.boias); h('total', d.total); h('resta', d.resta); h('pontos', d.pontos.toLocaleString('pt-BR')); h('aviso', d.aviso); h('ganho', d.ganho); h('vel', `${d.re ? '-' : ''}${d.vel}`); h('onda', d.onda.replace('.', ',')); h('dist', `${d.dist} m`); h.estilo('alvo', 'display', d.guia ? '' : 'none'); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(3)}rad)`); h.estilo('agua', 'width', `${Math.round(d.agua * 100)}%`); h.estilo('casco', 'width', `${Math.round(d.casco * 100)}%`); h.mapa?.(d); },
};

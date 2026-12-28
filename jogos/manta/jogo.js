// MANTA: corrida por 20 portais trocando de matéria. Metal acelera, água mergulha, gelo protege, fogo atravessa lava.
import * as T from 'three';
import { mapa } from './mapa.js';
import { criarAmbiente, criarCeu, reflexo } from '../../nucleo/ambiente.js';
import { Particulas, Rastro } from '../../nucleo/particulas.js';
import { limitar, seguir, suave, tabela, tempo } from '../../nucleo/util.js';
import { criarNave } from './nave.js';
import { criarMundo } from './mundo.js';
import { criarPortais } from './portais.js';
import { PORTAIS, FIM, clima, zona } from './percurso.js';
import { Voo, piloto } from './voo.js';
import toque from './toque.js';

const NOME = ['Metal', 'Água', 'Gelo', 'Fogo'], PODER = ['Impulso', 'Arranque', 'Escudo', 'Explosão'];
const COR = [[0.62, 0.34, 1], [0.12, 0.95, 0.85], [0.6, 0.88, 1], [1, 0.42, 0.08]].map((c) => new T.Color(...c));
// câmera da demonstração: p, azimute, elevação, distância
const CENAS = tabela([[0, -1.45, 0.05, 13], [420, -1.35, 0.02, 13], [560, -1.1, 0.02, 14], [980, -1.25, -0.02, 14], [1090, -0.1, 0.2, 15], [1980, 0, 0.22, 15], [2130, 1.5, 0.05, 14], [2420, 1.2, 0.05, 14], [2560, 0, 0.25, 14.5], [3480, 0, 0.24, 14.5], [3640, 0.3, 0.22, 17], [3900, 0.1, 0.22, 16], [4050, 0, 0.24, 15], [5300, 0, 0.22, 15], [5470, -1, 0.08, 16], [5900, -1.35, 0.06, 17], [6150, -0.5, 0.1, 20], [6400, -0.1, 0.14, 32], [7400, 0, 0.16, 36]]);

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, amb = criarAmbiente(app.ruido); amb.uSolDir.value.set(0.40, 0.50, -0.76).normalize(); amb.uNevoaAlt.value = 700;
  const aplicarClima = (p, sub, dt) => {
    const c = clima(p), k = sub ? 1 : 0; S.sub = seguir(S.sub ?? 0, k, 9, dt); const s = S.sub, m = (a, b) => a + (b - a) * s;
    amb.uZenite.value.setRGB(m(c[0], .02), m(c[1], .30), m(c[2], .32)); amb.uHorizonte.value.setRGB(m(c[3], .03), m(c[4], .42), m(c[5], .42)); amb.uNevoaCor.value.setRGB(m(c[6], .008), m(c[7], .27), m(c[8], .28)); amb.uNevoaDens.value = m(c[9], .013);
    amb.uSolCor.value.setRGB(m(c[10], .3), m(c[11], .9), m(c[12], .8)); amb.uAmbCeu.value.setRGB(m(c[13], .06), m(c[14], .55), m(c[15], .52)); amb.uAmbChao.value.setRGB(m(c[16], .02), m(c[17], .22), m(c[18], .24));
    amb.uNuvens.value = c[19]; amb.uNuvemLuz.value.setRGB(c[20], c[21], c[22]); amb.uNuvemSombra.value.setRGB(c[23], c[24], c[25]); fx.u.uSat.value = c[26]; fx.u.uExp.value = c[27] * 0.80 * (1 + s * 0.1); };
  const S = {}; aplicarClima(0, false, 1);
  cena.add(criarCeu(amb));
  const piso = (cor) => new T.Mesh(new T.CircleGeometry(60, 24).rotateX(-Math.PI / 2).translate(0, -3, 0), new T.MeshBasicMaterial({ color: cor }));
  const envDia = reflexo(app.r, [criarCeu(amb), piso(0x0b2c30)]); aplicarClima(4800, false, 100); const envFogo = reflexo(app.r, [criarCeu(amb), piso(0xd2400a)]); aplicarClima(0, false, 100);
  const mundo = criarMundo(app, amb), nave = criarNave(envDia, app.ruido), portais = criarPortais(amb); cena.add(mundo.cena, nave.obj, portais.grupo);
  const sol = new T.DirectionalLight(0xffffff, 3), hemi = new T.HemisphereLight(0xa8c4e0, 0x46585a, 1.3), lavaLuz = new T.PointLight(0xff5a14, 0, 60, 1.6); cena.add(sol, sol.target, hemi, lavaLuz);
  const fagulhas = new Particulas(1600, { tipo: 'risco' }), brilho = new Particulas(1500), vapor = new Particulas(1100, { tipo: 'fumaca', campo: app.ruido.campo }); cena.add(fagulhas.obj, brilho.obj, vapor.obj);
  const pontas = [-1, 1].map(() => new Rastro(40, 0.10, 0xffffff, { alfa: 0.35 })), jatos = [-1, 1].map(() => new Rastro(26, 0.42, 0x9a5cff, { alfa: 1 })); [...pontas, ...jatos].forEach((r) => cena.add(r.obj));
  const lascas = new T.InstancedMesh(new T.TetrahedronGeometry(0.42), new T.MeshPhysicalMaterial({ color: 0xcfeaff, roughness: 0.08, envMap: envDia, envMapIntensity: 1.4, transparent: true, opacity: 0.85 }), 130), LA = Array.from({ length: 130 }, () => ({ v: new T.Vector3(), p: new T.Vector3(0, -999, 0), r: 0, s: 0 })); lascas.frustumCulled = false; cena.add(lascas);

  const voo = new Voo(mundo), v = new T.Vector3(), w = new T.Vector3(), d = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), E3 = new T.Euler();
  let sem = 9; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647, r1 = () => rnd() * 2 - 1;

  function comecar(modo) {
    Object.assign(S, { modo, t: 0, pontos: 0, combo: 0, prox: 0, passados: 0, elem: 0, para: 0, troca: 1, energia: 1, casco: 1, fim: false, aviso: '', tAviso: 0, ganho: '', tGanho: 0, tremor: 0, invul: 0, ultimo: 0, tFim: 0, perdas: 0, az: modo === 'demo' ? -1.45 : 0, el: 0.2, dist: 14, turboReal: 0, auto: modo === 'demo' });
    app.ritmo = 1; voo.reiniciar(0); portais.reiniciar(); mundo.restaurar(); camera.position.copy(voo.pos).add(v.set(12, 3, 2)); [...pontas, ...jatos].forEach((r) => r.limpar()); aplicarClima(0, false, 100);
    if (modo !== 'demo') avisar('Atravesse os portais. Troque de matéria com 1, 2, 3 e 4.', 5);
  }
  const avisar = (t, dur = 2) => { S.aviso = t; S.tAviso = dur; };
  function estilhacar(x, y, z, vx, vy, vz, n, raio, tam = 1) { let k = 0; for (const o of LA) { if (k >= n) break; if (o.s > 0) continue; k++; o.p.set(x + r1() * raio, y + r1() * raio * 0.3, z + r1() * raio * 0.8); o.v.set(vx * 0.86 + r1() * 16, vy + rnd() * 14, vz * 0.86 + r1() * 16); o.r = rnd() * 6; o.s = (0.5 + rnd()) * tam; o.vida = 1.3 + rnd() * 0.6; } }
  function transformar(e) {
    if (e === S.para) return; S.elem = S.troca < 0.5 ? S.elem : S.para; S.para = e; S.troca = 0; nave.u.uDe.value = S.elem; nave.u.uPara.value = e; const { x, y, z } = voo.vel;
    if (S.elem === 2) { estilhacar(voo.pos.x, voo.pos.y + 0.5, voo.pos.z, x, y, z, 80, 4.2); som.estouro(2200, 0.5, 0.35); }
    const c = COR[e]; for (let i = 0; i < 90; i++) { v.set(r1() * 5, r1() * 0.8, r1() * 4).applyQuaternion(voo.q).add(voo.pos); brilho.emitir(v.x, v.y, v.z, x * 0.9 + r1() * 12, y + r1() * 9, z * 0.9 + r1() * 12, 0.5 + rnd() * 0.6, 0.5, 0.05, c.r * 3, c.g * 3, c.b * 3, 0.8, e === 1, 0.6); }
    som.bip([330, 440, 620, 220][e], 0.5, 0.2, 'triangle', [660, 880, 1240, 440][e]); som.estouro([900, 500, 1800, 260][e], 0.6, 0.25);
  }
  const mult = () => Math.min(10, S.combo);
  function portal(g, dentro, certo) {
    g.estado = dentro ? 1 : 2; if (!dentro) { g.u.uFalta.value = 1; S.combo = 0; S.perdas++; avisar('Portal perdido', 1.4); som.bip(180, 0.35, 0.2, 'sawtooth', 90); return; }
    S.passados++; S.ultimo = g.i; if (certo) S.combo++; else S.combo = Math.max(1, S.combo >> 1); const ganho = 100 * Math.max(1, mult()); S.pontos += ganho; S.ganho = '+' + ganho; S.tGanho = 1.1; S.energia = Math.min(1, S.energia + 0.3); S.casco = Math.min(1, S.casco + 0.06);
    if (!certo) avisar(`Aqui o combo pede ${NOME[g.elem].toLowerCase()} (${g.elem + 1})`, 2.2); portais.pulsar(); som.portal(S.combo); fx.u.uFlash.value.set(0.2, 1.1, 0.95, 0.10);
  }
  function morrer() { avisar('Casco rompido. Voltando ao último portal.', 2.4); som.estouro(140, 1, 0.6); const p = Math.max(0, (S.passados ? PORTAIS[S.ultimo].p : 0) - 60); S.t += 5; S.combo = 0; S.casco = 1; S.energia = 1; S.invul = 2; voo.reiniciar(p); S.para = zona(p); S.elem = S.para; S.troca = 1; nave.u.uDe.value = nave.u.uPara.value = S.para; [...pontas, ...jatos].forEach((r) => r.limpar()); camera.position.copy(voo.pos).add(v.set(0, 5, 16)); fx.u.uFlash.value.set(1, 1, 1, 0.8); }

  function atualizar(dt, t) {
    amb.uTempo.value = t; S.tAviso -= dt; S.tGanho -= dt; S.invul -= dt; const p = -voo.pos.z, z = zona(p + (S.auto ? 0 : 0)), nadando = voo.fundo;
    let c;
    if (S.auto || S.fim || p > FIM) { c = piloto(voo, voo.V); c.turbo = p < 420 && p > 120 || p > 4050 && S.energia > 0.3 || p > 1150 && p < 1900 && S.energia > 0.4; if (S.auto || S.fim) transformar(z); }
    else {
      const e = entrada, inv = S.inverter ? -1 : 1; c = { x: e.x, y: e.y * inv, turbo: e.tem('Space', 'ShiftLeft', 'ShiftRight') || e.botaoPad(7) > 0.4, freio: e.tem('KeyX', 'ControlLeft') || e.botaoPad(6) > 0.4 };
      ['Digit1', 'Digit2', 'Digit3', 'Digit4'].forEach((k, i) => { if (e.apertou(k, 'Numpad' + (i + 1))) transformar(i); }); if (e.apertou('Tab', 'KeyF')) transformar((S.para + 1) % 4); if (e.apertou('KeyI')) { S.inverter = !S.inverter; avisar(S.inverter ? 'Manche invertido' : 'Manche normal'); }
      for (const [k, l] of [['KeyQ', -1], ['KeyE', 1]]) if (e.apertou(k) && voo.giro <= 0) { voo.giro = 1; voo.giroLado = l; S.invul = Math.max(S.invul, 0.5); som.sopro('giro', 900, 0); }
    }
    S.troca = Math.min(1, S.troca + dt * 1.25); const elem = S.troca > 0.5 ? S.para : S.elem, certo = S.para === z;
    const turbo = c.turbo && S.energia > 0.02; S.energia = limitar(S.energia + dt * (turbo ? -0.24 : certo ? 0.10 : 0.04), 0, 1); c.turbo = turbo; S.turboReal = seguir(S.turboReal, turbo ? 1 : 0, 5, dt); const escudo = elem === 2 && S.energia > 0.05;
    const n = Math.max(1, Math.ceil(dt * 100));
    for (let i = 0; i < n; i++) {
      const pa = -voo.pos.z; voo.passo(dt / n, c, elem, certo); const pb = -voo.pos.z;
      const g = portais.lista[S.prox]; if (g && pb >= g.p) { portal(g, Math.hypot(voo.pos.x - g.x, voo.pos.y - g.y) < g.r * 1.12, S.para === g.elem); S.prox++; }
      if (voo.cruzou) respingo(voo.cruzou);
      const b = voo.batida; if (b) { if (b.gelo) { mundo.quebrar(b.gelo); const o = b.gelo; estilhacar(o.x, o.y, o.z, voo.vel.x * 0.4, 6, voo.vel.z * 0.4, 50, o.r * 0.8, 1.9); som.estouro(1500, 0.6, 0.45); S.tremor = 0.6; if (escudo) { S.pontos += 250; S.ganho = '+250 gelo'; S.tGanho = 1; } else ferir(0.22); } else if (S.invul <= 0) ferir(0.55 * dt / n * b.forca * (escudo ? 0.25 : 1) + (S.encostado ? 0 : 0.05)); S.encostado = 0.25; }
      S.encostado = Math.max(0, (S.encostado || 0) - dt / n);
    }
    // lava queima quem não é fogo
    if (p > 4380 && p < 5380 && voo.pos.y < 9 && elem !== 3 && S.invul <= 0) { ferir(dt * 0.35); if (S.tAviso < 0) avisar('Lava: mude para fogo (4)', 0.5); }
    if (!S.auto && !S.fim && S.para !== z && S.zonaAvisada !== z && p < FIM) { S.zonaAvisada = z; avisar(`Zona de ${NOME[z].toLowerCase()}: ${entrada.dedo ? `toque em ${NOME[z]}` : `tecla ${z + 1}`}`, 2.6); }
    if (S.para === z) S.zonaAvisada = z;
    if (p < FIM && !S.fim) S.t += dt; else if (!S.fim) { S.fim = true; S.pontos += Math.max(0, Math.round((75 - S.t) * 60)) + Math.round(S.casco * 1500); som.portal(10); avisar('Percurso completo', 3); }
    if (S.fim) S.tFim += dt; if (p > 7250) voo.V = seguir(voo.V, 30, 1, dt);
    if (S.casco <= 0) morrer();

    // nave e luzes
    nave.u.uTroca.value = S.troca; nave.obj.position.copy(voo.pos); nave.obj.quaternion.copy(voo.q); nave.atualizar(t, S.elem, S.troca, S.para); nave.fogoCor.lerp(COR[S.para], Math.min(1, dt * 5)); nave.forca.value = seguir(nave.forca.value, S.para === 0 ? 0.55 + S.turboReal * 0.75 : S.turboReal * 0.8 + 0.3, 6, dt);
    const quente = suave(3750, 4100, p) * (1 - suave(5350, 5700, p)); nave.obj.traverse((o) => { if (o.material?.envMap) o.material.envMap = quente > 0.5 ? envFogo : envDia; });
    aplicarClima(p, camera.position.y < mundo.mar.nivel(camera.position.x, camera.position.z) - 0.2, dt);
    sol.position.copy(voo.pos).addScaledVector(amb.uSolDir.value, 40); sol.target.position.copy(voo.pos); sol.color.copy(amb.uSolCor.value); S.luz = seguir(S.luz ?? 1, mundo.faixa.sol(voo.pos.x, voo.pos.y + 3, voo.pos.z, amb.uSolDir.value), 5, dt); sol.intensity = 0.3 + 3.2 * S.luz; hemi.intensity = 1.5; hemi.groundColor.setRGB(0.20 + quente, 0.26 - quente * 0.04, 0.27 - quente * 0.24); lavaLuz.position.copy(voo.pos); lavaLuz.position.y -= 7; lavaLuz.intensity = quente * 900;
    efeitos(dt, t, p, elem, quente); lascasPasso(dt); fagulhas.atualizar(t, app); brilho.atualizar(t, app); vapor.atualizar(t, app);
    portais.atualizar(dt, t, voo.pos, camera, S.prox); mundo.atualizar(t, camera); cam(dt, p, t);
    som.motor('m', 58 + voo.V * 0.34 + S.turboReal * 40, 0.13 + S.turboReal * 0.08, { harm: S.para === 3 ? [1, 1.02, 2.7] : [1, 2.01, 3.02], corte: nadando ? 2.5 : 7, tipo: S.para === 1 ? 'triangle' : 'sawtooth' }); som.sopro('v', nadando ? 260 : 500 + voo.V * 6, nadando ? 0.10 : 0.04 + voo.V * 0.00055 + voo.rasante * 0.05);
  }
  function ferir(q) { if (S.auto || S.fim) return; S.casco -= q; S.tremor = Math.max(S.tremor, 0.4); if (S.combo && q > 0.04) S.combo = 0; if (!S.soouBatida || S.t - S.soouBatida > 0.35) { S.soouBatida = S.t; som.estouro(220, 0.4, 0.4); } }
  function respingo(s) { const x = voo.vel; for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, k = 6 + rnd() * 20; brilho.emitir(voo.pos.x + r1() * 4, 0.3, voo.pos.z + r1() * 5, x.x * 0.55 + Math.cos(a) * k, 6 + rnd() * 22, x.z * 0.55 + Math.sin(a) * k, 0.7 + rnd() * 0.8, 0.5, 0.2, 0.75, 0.95, 0.95, 0.55, true, 0.7); } for (let i = 0; i < 26; i++) vapor.emitir(voo.pos.x + r1() * 6, 1, voo.pos.z + r1() * 8, x.x * 0.5 + r1() * 9, 4 + rnd() * 10, x.z * 0.5 + r1() * 9, 1 + rnd(), 3, 11, 0.85, 0.95, 0.97, 0.6, false, 1.4); som.estouro(600, 0.9, 0.5); fx.u.uFlash.value.set(0.5, 0.9, 0.9, s > 0 ? 0.35 : 0.2); }
  function lascasPasso(dt) { let algum = false; LA.forEach((o, i) => { if (o.s > 0) { algum = true; o.vida -= dt; o.v.y -= 22 * dt; o.p.addScaledVector(o.v, dt); o.r += dt * 9; if (o.vida <= 0) o.s = 0; } lascas.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(E3.set(o.r, o.r * 1.3, i)), w.setScalar(o.s * Math.min(1, Math.max(0, o.vida ?? 0) * 2)))); }); lascas.visible = algum; lascas.instanceMatrix.needsUpdate = true; }
  let acum = 0;
  function efeitos(dt, t, p, elem, quente) {
    acum += dt * 60; const q = Math.floor(acum); acum -= q; const vx = voo.vel.x, vy = voo.vel.y, vz = voo.vel.z, asa = (l, z = 2) => v.set(l, 0.3 + Math.max(0, Math.abs(l) - 2) * 0.35, z).applyQuaternion(voo.q).add(voo.pos), niv = mundo.mar.nivel(voo.pos.x, voo.pos.z);
    for (let k = 0; k < q; k++) {
      if (S.para === 3) for (let i = 0; i < 7; i++) { const l = r1() * 5; asa(l, 1.5 + rnd() * 1.5); if (i < 4) vapor.emitir(v.x, v.y, v.z, vx * 0.915 + r1() * 3, vy * 0.9 + rnd() * 4, vz * 0.915, 0.2 + rnd() * 0.3, 0.8, 2.4 + rnd() * 1.6, 6.5, 1.5 + rnd() * 1.3, 0.14, 1, false, 0.1); else fagulhas.emitir(v.x, v.y, v.z, vx * 0.55 + r1() * 16, vy + r1() * 12, vz * 0.45, 0.5 + rnd() * 0.5, 0.9, 0.3, 5, 1.6, 0.25, 0.9, true, 0.8); }
      if (S.para === 1 && !voo.fundo) for (let i = 0; i < 3; i++) { asa(r1() * 5); brilho.emitir(v.x, v.y, v.z, vx * 0.7 + r1() * 4, vy * 0.6 + r1() * 3, vz * 0.7, 0.5 + rnd() * 0.4, 0.28, 0.08, 0.5, 0.95, 0.9, 0.5, true, 0.5); }
      if (S.para === 2) for (let i = 0; i < 3; i++) { asa(r1() * 5); if (i) brilho.emitir(v.x, v.y, v.z, vx * 0.6 + r1() * 4, vy * 0.6 + r1() * 3, vz * 0.6, 0.6 + rnd() * 0.6, 0.16, 0.05, 1.6, 1.9, 2.2, 0.6, false, 0.7); else vapor.emitir(v.x, v.y, v.z, vx * 0.55, vy * 0.5, vz * 0.55, 0.6, 0.6, 2.6, 0.75, 0.86, 0.95, 0.20, false, 1); }
      if (voo.fundo) for (let i = 0; i < 4; i++) { v.copy(voo.pos).addScaledVector(voo.vel, 0.05 + rnd() * 0.42); fagulhas.emitir(v.x + r1() * 26, v.y + r1() * 13, v.z + r1() * 20, r1() * 3 + 9, r1(), r1() * 3, 1.1, 0.7, 0.7, i % 2 ? 1.1 : 0.5, i % 2 ? 0.75 : 0.95, 0.95, 0.55, false, 0.1); asa(r1() * 4.5); brilho.emitir(v.x, v.y, v.z, vx * 0.5 + r1() * 2, 3, vz * 0.5, 0.9, 0.14, 0.3, 0.5, 1, 1, 0.5, false, 0.9); }
      if (!voo.fundo && voo.pos.y - niv < 9 && p < 4350 | p > 5450) { const f = 1 - (voo.pos.y - niv) / 9; if (rnd() < f * 1.4) for (const l of [-1, 1]) { vapor.emitir(voo.pos.x + l * (2 + rnd() * 3), niv + 0.4, voo.pos.z + 5, l * (6 + rnd() * 8) + vx * 0.12, 3 + rnd() * 6 * f, vz * 0.12, 0.8 + rnd() * 0.6, 1.2, 6, 0.80, 0.90, 0.92, 0.32 * f, false, 1.3); } }
      if (rnd() < 0.8) { v.copy(camera.position).addScaledVector(d.copy(voo.vel).normalize(), 20 + rnd() * 90); const nev = suave(2150, 2400, p) * (1 - suave(3500, 3700, p)); if (nev > rnd()) fagulhas.emitir(v.x + r1() * 40, v.y + r1() * 24, v.z, 9, -3, 4, 1.1, 0.5, 0.5, 1.2, 1.25, 1.3, 0.8, false, 0.1); if (quente > rnd()) fagulhas.emitir(v.x + r1() * 50, v.y - 10 + r1() * 24, v.z, r1() * 6, 7 + rnd() * 10, r1() * 6, 1.5, 0.7, 0.3, 4.2, 1.1, 0.15, 0.9, false, 0.2); }
    }
    if (rnd() < dt * 26) { const f = mundo.cachoeiras[Math.floor(rnd() * mundo.cachoeiras.length)]; if (Math.abs(f.p - p - 200) < 480) vapor.emitir(f.pe.x + r1() * 8, 3 + rnd() * 8, f.pe.z + r1() * f.larg * 0.5, r1() * 5, 5 + rnd() * 6, r1() * 5, 3.5, 9, 34, 0.72, 0.80, 0.82, 0.30, false, 0.6); }
    if (rnd() < dt * 5 && p > 200) { const V = mundo.VULCAO, e = rnd(); vapor.emitir(V.x + r1() * 50, V.y + 20, V.z + r1() * 50, 9 + r1() * 7, 44 + rnd() * 26, 5 + r1() * 7, 13, 60, 330, e < 0.22 ? 2.2 : 0.10, e < 0.22 ? 0.5 : 0.075, e < 0.22 ? 0.12 : 0.085, 0.8, false, 0.09); }
    if (rnd() < dt * 22 && p > 1500 && p < 5800) { const V = mundo.VULCAO, a = rnd() * 6.28; brilho.emitir(V.x + r1() * 30, V.y, V.z + r1() * 30, Math.cos(a) * 40, 90 + rnd() * 80, Math.sin(a) * 40, 4, 9, 4, 5, 1.2, 0.15, 1, true, 0.1); }
    if (quente > 0.3 && rnd() < dt * 1.6) { v.copy(voo.pos).addScaledVector(d.copy(voo.vel).normalize(), 320 + rnd() * 200); const mx = v.x + r1() * 140, my = 190, mz = v.z; for (let i = 0; i < 26; i++) vapor.emitir(mx - i * 2.3, my + i * 5, mz, 34, -76, 0, 2.2, 4, 7 + i * 0.5, i < 6 ? 6 : 0.25, i < 6 ? 1.6 : 0.10, i < 6 ? 0.2 : 0.07, i < 6 ? 1 : 0.5, false, 0.02); }
    if (S.t - (S.ultFum ?? 0) > 9e9) S.ultFum = 0;
    pontas.forEach((r, i) => { r.u.uA.value = 0.10 + 0.4 * limitar(Math.abs(voo.phi) * 0.8 + S.turboReal * 0.5, 0, 1); r.u.uCor.value.copy(S.para === 0 ? r.u.uCor.value.setRGB(1, 1, 1) : COR[S.para]); r.atualizar(v.set(i ? 4.95 : -4.95, 2.4, 3.8).applyQuaternion(voo.q).add(voo.pos), camera, dt); });
    jatos.forEach((r, i) => { r.u.uCor.value.copy(nave.fogoCor).multiplyScalar(2.2); r.u.uA.value = S.para === 0 ? 0.55 + S.turboReal * 0.4 : S.turboReal * 0.10; r.atualizar(v.set(i ? 1.08 : -1.08, 0.13, 6).applyQuaternion(voo.q).add(voo.pos), camera, dt); });
  }
  function cam(dt, p, t) {
    const demo = S.modo === 'demo', a = demo ? CENAS(p) : [0, 0.235, 14.2 + S.turboReal * 1.8]; S.az = demo ? a[0] : seguir(S.az, S.fim ? S.tFim * 0.5 : 0, 2, dt); S.el = seguir(S.el, a[1], 3, dt); S.dist = seguir(S.dist, a[2], 3, dt);
    const psi = voo.psi * 0.85 + S.az * 1; v.set(-Math.sin(psi) * Math.cos(S.el), Math.sin(S.el), Math.cos(psi) * Math.cos(S.el)).multiplyScalar(S.dist); w.copy(voo.pos).add(v); w.y -= Math.sin(voo.teta) * S.dist * 0.55 * Math.cos(S.az);
    camera.position.x = seguir(camera.position.x, w.x, 11, dt) + (demo ? 0 : 0); camera.position.y = seguir(camera.position.y, w.y, 7, dt); camera.position.z = w.z;
    if (Math.abs(S.az) > 0.3) camera.position.x = seguir(camera.position.x, w.x, 30, dt);
    const niv = mundo.mar.nivel(camera.position.x, camera.position.z), y = camera.position.y; if (!voo.fundo && y < niv + 1.3) camera.position.y = niv + 1.3; if (voo.fundo && y > niv - 1) camera.position.y = Math.min(y, Math.max(niv - 1, voo.pos.y + 1));
    const f = mundo.faixa.consulta(camera.position.x, camera.position.y, camera.position.z, {}); if (f.dist < 2) { const e = Math.min(2 - f.dist, 12); camera.position.x += f.nx * e; camera.position.y += f.ny * e; }
    S.tremor = Math.max(0, S.tremor - dt * 1.4); const tr = S.tremor ** 2 * 1.6 + S.turboReal * 0.03; camera.position.x += Math.sin(t * 61) * tr * 0.5; camera.position.y += Math.sin(t * 73 + 1) * tr * 0.5;
    const lado = Math.min(1, Math.abs(Math.sin(S.az)) * 1.4), fr = (1 - lado) * 24 + 1.5; d.copy(voo.vel).normalize(); v.copy(voo.pos).addScaledVector(d, fr); v.y += 1.1 + (1 - lado) * 1.7;
    camera.up.set(Math.sin(voo.phi * 0.30 * (1 - lado)), 1, 0).normalize(); camera.lookAt(v); camera.fov = seguir(camera.fov, 56 + S.turboReal * 15 - lado * 14, 4, dt); camera.updateProjectionMatrix();
    v.copy(voo.pos).addScaledVector(d, 400).project(camera); const frente = v.z < 1; fx.u.uCentro.value.set(frente ? limitar(v.x * 0.5 + 0.5, 0.25, 0.75) : 0.5, frente ? limitar(v.y * 0.5 + 0.5, 0.25, 0.75) : 0.5);
    fx.u.uBorrao.value = (0.012 + limitar((voo.V - 130) / 170, 0, 1) * 0.075) * (1 - lado * 0.85) * (voo.fundo ? 0.6 : 1); v.copy(amb.uSolDir.value).multiplyScalar(3000).add(camera.position).project(camera); fx.u.uSol.value.set(v.z < 1 ? v.x * 0.5 + 0.5 : 0.5, v.z < 1 ? v.y * 0.5 + 0.5 : 1.4); fx.u.uRaios.value = seguir(fx.u.uRaios.value, S.sub > 0.5 ? 0.8 : 0.22, 4, dt);
    fx.u.uFlash.value.w = seguir(fx.u.uFlash.value.w, 0, 5, dt);
  }

  fx.u.uBloom.value = 0.34; fx.u.uVinheta.value = 0.30; fx.u.uContraste.value = 1.06; app.pos.prefiltro.uniforms.corte.value = 1.5;
  return { comecar, atualizar, S, voo, mundo, portais,
    get fim() { return S.fim && S.tFim > 4.5; },
    hud: () => ({ elem: S.para, nome: NOME[S.para], poder: PODER[S.para], energia: S.energia, casco: S.casco, combo: mult(), tempo: tempo(S.t), portal: `${S.passados}/20`, pontos: S.pontos, vel: Math.round(voo.V * 3.6), mach: (voo.V / 340).toFixed(2), alt: Math.round(voo.pos.y), aviso: S.tAviso > 0 ? S.aviso : '', ganho: S.tGanho > 0 ? S.ganho : '', rumo: voo.psi, turbo: S.turboReal, p: -voo.pos.z, x: voo.pos.x, prox: S.prox, submerso: voo.fundo }),
    resultado: () => ({ titulo: S.passados === 20 ? 'Percurso perfeito' : 'Percurso completo', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t)], ['Portais', `${S.passados} de 20`], ['Casco', `${Math.round(S.casco * 100)}%`]] }) };
}

export default {
  id: 'manta', titulo: 'MANTA', camera: { fov: 58, perto: 0.5, longe: 15000 }, criar,
  resumo: 'Uma nave-arraia que muda de matéria: metal, água, gelo e fogo, por 7 km e 20 portais.',
  controles: [['A D ou ← →', 'virar'], ['W S ou ↑ ↓', 'subir e descer'], ['1 2 3 4', 'metal, água, gelo, fogo'], ['Espaço ou Shift', 'poder da matéria'], ['Q E', 'giro completo'], ['X', 'reduzir'], ['I', 'inverter o manche']],
  mapa, pad: { 0: 'Digit1', 2: 'Digit2', 3: 'Digit3', 1: 'Digit4', 4: 'KeyQ', 5: 'KeyE' },
  toque,
  hudHTML: `<div class="h-topo-e m-elem"><b data-h="nome"></b><i class="barra"><i data-h="energia"></i></i><span data-h="poder"></span><em data-h="combo"></em></div>
    <div class="h-bussola"><i data-h="rumo"></i></div><div class="h-topo-d"><b data-h="tempo"></b><span class="verde">PORTAL <u data-h="portal"></u></span><span data-h="pontos"></span></div>
    <div class="h-ganho" data-h="ganho"></div><div class="h-aviso" data-h="aviso"></div>
    <canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas><div class="h-casco"><small>CASCO</small><i class="barra"><i data-h="casco"></i></i></div>
    <div class="h-baixo-d"><span><u class="extra"><small>MACH</small> <em data-h="mach"></em> &nbsp; </u><small>ALT</small> <em data-h="alt"></em> m</span><i class="riscos" data-h="riscos"></i><b data-h="vel"></b><small>km/h</small></div>`,
  pintar(h, d) {
    h('nome', d.nome); h('poder', d.poder); h('combo', d.combo > 1 ? `×${d.combo}` : ''); h('tempo', d.tempo); h('portal', d.portal); h('pontos', d.pontos.toLocaleString('pt-BR')); h('ganho', d.ganho); h('aviso', d.aviso); h('mach', d.mach.replace('.', ',')); h('alt', d.alt); h('vel', d.vel);
    h.estilo('energia', 'width', `${Math.round(d.energia * 100)}%`); h.estilo('casco', 'width', `${Math.round(d.casco * 100)}%`); h.estilo('riscos', '--n', String(Math.round(Math.min(1, d.vel / 1080) * 6))); h.estilo('rumo', 'transform', `translateX(${(-d.rumo * 60).toFixed(1)}px)`); h.raiz('elem', d.elem); h.mapa?.(d);
  },
};

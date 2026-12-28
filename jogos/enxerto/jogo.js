// Enxerto: um rifle que atira plantas, no convés de um navio, contra alvos redondos de holograma projetados do mar.
import * as T from 'three';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, seguir, tempo } from '../../nucleo/util.js';
import { criarAlvos } from './alvos.js';
import { compensar, criarBalas, LIMITE, queda } from './balistica.js';
import { criarCeu, SOL } from './ceu.js';
import { criarCoreografia } from './coreografia.js';
import { criarHolo } from './holo.js';
import { criarLente, RAIO } from './lente.js';
import { criarLuvas } from './luvas.js';
import { criarLuzes, projetar } from './materiais.js';
import { criarMar } from './mar.js';
import { criarMira } from './mira.js';
import { sombraLeve } from './modelo.js';
import { criarMundo, OLHO, PISO } from './mundo.js';
import { criarRoteiro, pontuar } from './ondas.js';
import { criarPegadas } from './pegadas.js';
import { pilotar } from './piloto.js';
import { FOLHAS } from './planta.js';
import { criarRifle, LUNETA } from './rifle.js';
import { criarSons } from './sons.js';
import { criarTiro } from './tiro.js';
import { criarVapor } from './vapor.js';
import toque from './toque.js';

const FOV = 55, GRAU = Math.PI / 180, SENS = 0.0021, EXAME = 30.2, CADENCIA = 1.08, ZOOMS = [4, 8], NOMES = { broto: 'Broto', trilho: 'Corrediço', orbita: 'Órbita', pulso: 'Pulso', escudo: 'Casca', corrente: 'Corrente', ouro: 'Dourado', longe: 'Distante' };
const suave = (x, y, v) => { const k = limitar((v - x) / (y - x), 0, 1); return k * k * (3 - 2 * k); }, abertura = (vezes) => 2 * Math.atan(Math.tan(FOV * GRAU / 2) / vezes) / GRAU;

async function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx, r } = app; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; camera.rotation.order = 'YXZ';
  const ceu = criarCeu(app), mar = criarMar(ceu), luz = criarLuzes(ceu, app.ruido), [mundo, rifle, luvas] = await Promise.all([criarMundo(app, ceu, mar), criarRifle(luz, ceu.env), criarLuvas(luz, ceu.env)]);
  const peg = criarPegadas(luvas), vapor = criarVapor(luz, rifle.planta), holo = criarHolo(luz), sons = criarSons(som), alvos = criarAlvos({}), mira = criarMira(), tiro = criarTiro(ceu.u, luz, rifle.planta), balas = criarBalas(tiro), lente = criarLente(app), bruma = new Particulas(160, { tipo: 'fumaca', campo: app.ruido.campo }), gotas = new Particulas(420, { tipo: 'brilho' });
  camera.add(rifle.obj, vapor.semente); rifle.obj.add(luvas.dir.obj, luvas.esq.obj, vapor.obj, holo.obj, tiro.clarao, tiro.capsula); rifle.obj.traverse((o) => { if (o.castShadow && o.geometry?.index?.count > 12000) sombraLeve(o); }); const coreo = criarCoreografia({ rifle, luvas, peg, vapor, holo, som: (n) => { if (n === 'capsula') tiro.saltar(); if (S.modo !== 'menu') sons.tocar(n); } });
  const sol = new T.DirectionalLight(0xffe9cc, 2.3); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -0.55, right: 0.55, top: 0.55, bottom: -0.55, near: 0.1, far: 4 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.0012;
  cena.add(ceu.cupula, mar.obj, mundo.obj, camera, sol, sol.target, alvos.obj, tiro.obj, bruma.obj, gotas.obj, mira.obj);
  const roteiro = criarRoteiro(alvos, mundo), S = { modo: 'menu', pg: new T.Vector3(), lista: [] }, ant = { x: 0, y: 0 }, voo = new T.Vector3(), giro = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, pos = new T.Vector3(), andar = new T.Vector3(), dir = new T.Vector3(), boca = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), mola = { p: new T.Vector3(), q: new T.Quaternion() }, e3 = new T.Euler(), mem = {}, M4 = new T.Matrix4(); let sem = 17; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const avisar = (t, d = 2.2) => { S.aviso = t; S.tAviso = d; }, folhasVivas = rifle.planta.u.uFolhas.value;

  function comecar(modo) {
    const demo = modo === 'demo'; Object.assign(S, { modo, t: 0, pontos: 0, combo: 0, melhor: 0, tiros: 0, acertos: 0, centros: 0, folhas: FOLHAS, fim: false, tFim: 0, aviso: '', tAviso: 0, ganho: '', tGanho: 0, mirar: 0, trava: false, espera: 0, coice: 0, coiceV: 0, acerto: 0, tiro: 0, brilho: 0, passo: 0, tremor: 0, folego: 1, solto: 0, vazio: 0, ferr: 0, onda: 0, centro: 0, lado: 1, vezes: 4, zoom: 0, lento: 0, medida: 0, tMed: 0, maisLongo: 0, bate: 0, preso: false, querAntes: false, lista: [], jogando: modo === 'jogar', exame: false });
    pos.set(0, PISO + OLHO, 0); andar.set(0, 0, 0); giro.x = demo ? 12 * GRAU : 4 * GRAU; giro.y = 0; vel.x = vel.y = 0; mem.o = null; alvos.limpar(); mundo.limpar(); tiro.limpar(); balas.limpar(); bruma.limpar(); gotas.limpar(); folhasVivas.fill(1); app.ritmo = 1; camera.fov = FOV;
    if (demo || modo === 'exame') { coreo.tocar('exame', { fusao: 0 }); S.exame = true; roteiro.comecar(!demo, EXAME + 0.4); } else { coreo.tocar('saque', { fusao: 0 }); roteiro.comecar(modo === 'livre', 1.4); }
    if (modo === 'jogar') avisar('Acerte os anéis antes que o tempo deles acabe', 3.4); if (modo === 'livre') avisar('Treino livre, sem relógio', 3); ant.x = giro.x; ant.y = giro.y;
  }
  function recarregar() { if (coreo.nome === 'recarga' || S.folhas >= FOLHAS) return; coreo.tocar('recarga', { fusao: 0.16 }); S.plantou = false; S.encheu = false; S.trava = false; S.exame = false; }
  function examinar() { if (coreo.nome === 'exame') return; coreo.tocar('exame', { fusao: 0.3 }); S.plantou = false; S.encheu = false; S.exame = true; S.trava = false; }
  function atirar() {
    if (S.espera > 0) return; if (coreo.nome === 'exame') { coreo.tocar('quadril', { inicio: 4, fusao: 0.35 }); S.exame = false; S.espera = 0.35; return; } if (coreo.nome === 'recarga') return; if (S.folhas <= 0) { sons.tocar('vazio'); recarregar(); return; }
    S.espera = CADENCIA; S.folhas--; S.tiros++; S.tiro = 1; S.coiceV += 22; S.lado = rnd() < 0.5 ? -1 : 1; S.brilho = 1; S.tremor = 1; S.onda = 0.001; sons.tocar('tiro'); entrada.vibrar(1, 0.6, 190);
    a.set(0, 0, -0.64).applyMatrix4(rifle.obj.matrix); const k = Math.tan(camera.fov * GRAU / 2) / Math.tan(FOV * GRAU / 2); a.x *= k; a.y *= k; boca.copy(a).multiplyScalar(1.6).applyMatrix4(camera.matrixWorld); // a boca do cano, levada da lente da mão para a lente do mundo
    balas.lancar(camera.position, dir, boca); for (let i = 0; i < 8; i++) { const f = 1 + rnd() * 5; bruma.emitir(boca.x, boca.y, boca.z, dir.x * f + (rnd() - 0.3) * 0.9, dir.y * f + rnd() * 0.5, dir.z * f + (rnd() - 0.5) * 0.9, 0.7 + rnd() * 0.8, 0.10 * k, (0.7 + rnd() * 0.6) * k, 0.60, 0.72, 0.70, 0.20, false, 4); }
    if (S.folhas === 0) S.vazio = 0.6; else S.ferr = 0.09;
  }
  function errou() { if (S.combo > 2) avisar('Sequência perdida', 1.2); S.combo = 0; }
  /** Um passo da semente: acerta alvo, cai no mar ou some longe. */
  function bater(bala, de, ate, passo) {
    voo.copy(ate).sub(de).divideScalar(passo); const h = alvos.cruzar(de, voo, 0.03); if (h && h.d <= passo) { acertar(h); return h.p; }
    if (ate.y < 0.3) { const q = de.clone().lerp(ate, limitar((de.y - 0.3) / (de.y - ate.y), 0, 1)); respingo(q); errou(); return q; } if (bala.d > LIMITE) { errou(); return ate.clone(); } return null;
  }
  function respingo(p) { sons.tocar('agua'); for (let i = 0; i < 9; i++) bruma.emitir(p.x + (rnd() - 0.5) * 1.2, 0.5, p.z + (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 2, 4 + rnd() * 6, (rnd() - 0.5) * 2, 0.9 + rnd() * 0.5, 0.6, 2.8, 0.55, 0.62, 0.66, 0.55, true, 1.4); tiro.florir(p, a.set(0, 1, 0).clone(), 0.9, 0.02, 0.8); }
  function acertar(h) {
    const o = h.o, prox = roteiro.proximo(); S.acertos++; S.acerto = 1; S.centro = h.r < 0.2 ? 1 : 0; S.pg.copy(h.p); sons.tocar('marca'); sons.tocar('impacto', o.dist); entrada.vibrar(0.2, 0.8, 70); if (o.num && o.num !== prox) { S.combo = 0; S.acertos--; avisar(`Comece pelo ${prox}`, 1.6); sons.tocar('casca'); return; }
    if (!alvos.acertar(o, h)) { S.pontos += 40; ganhar(40, 'Casca partida'); sons.tocar('casca'); for (let i = 0; i < 26; i++) { const g = rnd() * 6.283, q = 0.4 + rnd() * 0.6; a.copy(o.c).addScaledVector(o.dx, Math.cos(g) * q * o.R).addScaledVector(o.dy, Math.sin(g) * q * o.R); gotas.emitir(a.x, a.y, a.z, o.dx.x * Math.cos(g) * 5 + o.n.x * 4, Math.sin(g) * 5 + 2, o.n.z * 4, 0.6 + rnd() * 0.5, 0.45, 0.05, 2.2, 0.35, 0.18, 1, true, 1); } return; }
    const v = pontuar(o.tipo, h.r, o.dist, S.combo), centro = h.r < 0.2; S.pontos += v; S.combo++; S.melhor = Math.max(S.melhor, S.combo); if (centro) { S.centros++; sons.tocar('centro'); } sons.tocar('acerto', S.combo); ganhar(v, centro ? 'No centro' : ''); const d = Math.round(o.dist); S.maisLongo = Math.max(S.maisLongo, d); S.lista.unshift({ txt: `${NOMES[o.tipo]} ${d} m${centro ? ', no centro' : ''}`, t: 4.5 }); S.lista.length = Math.min(3, S.lista.length); if (S.mirar > 0.6 && (o.tipo === 'longe' || (centro && d > 110))) S.lento = 0.42; // tiro longo: o tempo segura um instante
    tiro.florir(h.p, o.n, o.R * 0.95, 0, centro ? 1.25 : 1); o.boia.alvo = Math.min(1, o.boia.alvo + 0.5); for (let i = 0; i < 34; i++) { const g = rnd() * 6.283, q = Math.sqrt(rnd()); a.copy(o.c).addScaledVector(o.dx, Math.cos(g) * q * o.R).addScaledVector(o.dy, Math.sin(g) * q * o.R); const f = 3 + rnd() * 7, verde = rnd() < 0.4; gotas.emitir(a.x, a.y, a.z, o.dx.x * Math.cos(g) * f + o.n.x * 2, Math.sin(g) * f, o.dx.z * Math.cos(g) * f + o.n.z * 2, 0.7 + rnd() * 0.9, 0.34, 0.04, verde ? 0.5 : 0.1, verde ? 1.8 : 0.8, verde ? 0.3 : 2.2, 1, rnd() < 0.5, 1.6); }
  }
  function ganhar(v, t) { S.ganho = `${t ? `${t} ` : ''}+${v}`; S.tGanho = 1.1; }

  function atualizar(dt, t, real = dt) {
    const e = entrada, demo = S.modo === 'demo', livre = !S.jogando && !demo; S.tAviso -= dt; S.tGanho -= dt; S.espera -= dt; S.lento = Math.max(0, S.lento - real); app.ritmo = S.lento > 0 ? 0.28 : app.ritmo > 0.985 ? 1 : seguir(app.ritmo, 1, 7, real); S.onda = S.onda > 0 && S.onda < 1 ? S.onda + dt / 0.34 : 0; for (const l of S.lista) l.t -= dt; while (S.lista.length && S.lista[S.lista.length - 1].t <= 0) S.lista.pop(); S.acerto = Math.max(0, S.acerto - dt * 2.6); S.tiro = Math.max(0, S.tiro - dt * 4.2); S.brilho = Math.max(0, S.brilho - dt * 2.4); S.tremor = seguir(S.tremor, 0, 9, dt); if (!S.fim) S.t += dt;
    // olhar
    const zoom = camera.fov / FOV; let gy = 0, gx = 0, atira = false, quer = false;
    if (demo) { if (S.t > EXAME) { const c = pilotar(mem, dt, { alvos, proximo: roteiro.proximo(), cam: camera.position, giro }); gy = c.dx; gx = c.dy; atira = c.atira; quer = c.mirar; S.zoom = c.longe ? 1 : 0; if (!mem.o) { gx = (5 * GRAU - giro.x) * (1 - Math.exp(-2 * dt)); gy = -giro.y * (1 - Math.exp(-1.2 * dt)); } } else if (S.t > 27) { gx = (5 * GRAU - giro.x) * (1 - Math.exp(-1.4 * dt)); } if (S.t > EXAME + 34 && !S.fim) S.fim = true; }
    else {
      const ex = e.eixo(['ArrowLeft'], ['ArrowRight']) + e.eixoPad(2), ey = e.eixo(['ArrowDown'], ['ArrowUp']) - e.eixoPad(3); vel.x = seguir(vel.x, ex * Math.abs(ex), 9, dt); vel.y = seguir(vel.y, ey * Math.abs(ey), 9, dt); let freio = 1; const dedo = e.toque.mira > 0; if (ex || ey || dedo) { const o = perto(); if (o) { freio = dedo ? 0.6 : 0.42; const [px, py] = o.erro; gy += px * dt * 2.6; gx += py * dt * 2.6; } } // teclado, controle e toque ganham ajuda perto do alvo
      gy += -vel.x * 1.9 * dt * zoom * freio - e.mouse.x * SENS * zoom * (dedo ? freio : 1); gx += vel.y * 1.5 * dt * zoom * freio - e.mouse.y * SENS * zoom * (dedo ? freio : 1);
      atira = e.apertou('Mouse0', 'Space') || (e.botaoPad(7) > 0.4 && !S.gat); S.gat = e.botaoPad(7) > 0.4; if (e.apertou('KeyQ')) S.trava = !S.trava; quer = S.trava || e.tem('Mouse2', 'KeyE') || e.botaoPad(6) > 0.4; if (e.apertou('KeyR')) recarregar(); if (e.apertou('KeyF')) examinar(); if (e.apertou('KeyZ') || (e.novas.has('RodaCima') && !S.zoom) || (e.novas.has('RodaBaixo') && S.zoom)) { S.zoom = 1 - S.zoom; if (S.mirar > 0.3) sons.tocar('zoom'); } e.novas.delete('RodaCima'); e.novas.delete('RodaBaixo');
    }
    giro.y += gy; giro.x = limitar(giro.x + gx, -62 * GRAU, 74 * GRAU); if (S.fim) { atira = false; quer = false; }
    // andar pelo convés
    if (!demo) { const lx = e.eixo(['KeyA'], ['KeyD']) + e.toque.x + e.eixoPad(0), lz = e.eixo(['KeyS'], ['KeyW']) + e.toque.y - e.eixoPad(1), n = Math.max(1, Math.hypot(lx, lz)), c = Math.cos(giro.y), s = Math.sin(giro.y), V = quer ? 1.3 : 3.1; a.set((lx * c - lz * s) / n * V, 0, (-lx * s - lz * c) / n * V); andar.lerp(a, 1 - Math.exp(-9 * dt)); pos.addScaledVector(andar, dt); pos.x = limitar(pos.x, -8.2, 8.2); pos.z = limitar(pos.z, -1.05, 6.6); } const anda = andar.length(); S.passo += anda * dt * 2.1;
    // luneta e fôlego
    const pode = coreo.solta && !S.fim; if (quer !== S.querAntes) { S.querAntes = quer; if (pode) sons.tocar(quer ? 'entra' : 'sai'); } S.mirar = seguir(S.mirar, quer && pode ? 1 : 0, quer && pode ? 11 : 13, dt); const prende = S.mirar > 0.6 && (e.tem('ShiftLeft', 'ShiftRight') || e.botaoPad(10) > 0.5) && S.folego > 0; S.folego = limitar(S.folego + (prende ? -dt / 3.5 : dt / 5), 0, 1); if (S.preso && !prende) sons.tocar('folego'); S.preso = prende; if (prende && (S.bate -= dt) <= 0) { S.bate = 0.84; sons.tocar('coracao'); } S.vezes = seguir(S.vezes, ZOOMS[S.zoom], 13, dt); const bal = (prende ? 0.06 : 1) * (0.05 + S.mirar * 0.13) * (1 + anda * 0.5) * GRAU;
    // coice: mola que sobe e volta
    S.coiceV += (-S.coice * 210 - S.coiceV * 21) * dt; S.coice += S.coiceV * dt; if (S.ferr > 0 && (S.ferr -= dt) <= 0) coreo.tocar('ferrolho', { fusao: 0.08 }); const ty = Math.sin(S.passo * 3.1) * 0.012 * Math.min(1, anda), M = suave(0, 1, S.mirar), fer = coreo.nome === 'ferrolho' ? suave(0.18, 0.42, coreo.t) * (1 - suave(0.62, 0.94, coreo.t)) : 0;
    const f = (FOV + (abertura(S.vezes * (balas.l.length ? 1.05 : 1)) - FOV) * S.mirar) * (1 + S.coice * 0.07 * (1 - M)), fr = f * GRAU, sobe = S.coice * (0.030 * (1 - M) + 0.17 * fr * M) - fer * (0.010 * (1 - M) + 0.045 * fr * M);
    camera.position.set(pos.x, pos.y + ty, pos.z); camera.rotation.set(giro.x + Math.sin(t * 1.13) * bal + sobe, giro.y + Math.sin(t * 0.79 + 1) * bal * 1.2 + S.coice * S.lado * (0.006 * (1 - M) + 0.035 * fr * M), Math.sin(t * 0.42) * 0.0035 + (rnd() - 0.5) * S.tremor * 0.009 + S.coice * S.lado * 0.022 + fer * 0.030); camera.fov = f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); dir.set(0, 0, -1).applyQuaternion(camera.quaternion);
    // telêmetro: o alvo mais perto da linha de mira; a cor de foco já conta com a queda
    { let m = null, dm = Math.max(3, f * 0.30) * GRAU; for (const o of alvos.vivos) { if (!o.vivo || o.morto || o.t < 0.25) continue; const g = Math.acos(limitar(b.copy(o.c).sub(camera.position).normalize().dot(dir), -1, 1)); if (g < dm) { dm = g; m = o; } } S.tMed -= dt; if (m) { S.medida = m.c.distanceTo(camera.position); S.tMed = 0.8; } else if (S.tMed <= 0) S.medida = 0; }
    voo.copy(dir); if (S.medida > 0) { voo.multiplyScalar(S.medida); voo.y -= queda(S.medida); voo.normalize(); }
    S.mirado = alvos.cruzar(camera.position, voo, 0.02); if (atira && !S.fim) atirar(); if (S.vazio > 0 && (S.vazio -= dt) <= 0) recarregar(); balas.atualizar(dt, bater);
    // muda nova: folhas voltam quando brotam e a munição quando encaixa
    if (coreo.nome === 'recarga' || coreo.nome === 'exame') { const [tp, te] = coreo.nome === 'recarga' ? [1.0, 2.52] : [15, 27.8]; if (!S.plantou && coreo.t > tp) { S.plantou = true; folhasVivas.fill(1); } if (!S.encheu && coreo.t > te) { S.encheu = true; S.folhas = FOLHAS; } } for (let i = 0; i < FOLHAS; i++) { const alvo = i < S.folhas || (S.plantou && !S.encheu) ? 1 : 0; if (folhasVivas[i] > alvo) folhasVivas[i] = Math.max(alvo, folhasVivas[i] - dt / 0.55); }
    // rifle: atraso do olhar, respiração, passo e coice
    mem.gx = seguir(mem.gx || 0, limitar(gx / Math.max(dt, 1e-3), -3, 3), 10, dt); mem.gy = seguir(mem.gy || 0, limitar(gy / Math.max(dt, 1e-3), -3, 3), 10, dt); const solto = coreo.solta ? 1 - S.mirar * 0.85 : 0.35; mola.p.set(mem.gy * 0.010 * solto + Math.sin(S.passo * 1.55) * 0.006 * Math.min(1, anda) * solto, -mem.gx * 0.008 * solto + Math.sin(t * 1.25) * 0.0016 * solto + Math.abs(Math.sin(S.passo * 1.55)) * -0.005 * Math.min(1, anda) * solto - S.coice * 0.004, S.coice * 0.066 * (1 - S.mirar * 0.6)); mola.q.setFromEuler(e3.set(-mem.gx * 0.035 * solto + S.coice * 0.105 * (1 - S.mirar * 0.72) - fer * 0.03 * S.mirar, mem.gy * -0.045 * solto, mem.gy * 0.05 * solto - S.coice * 0.05 * S.lado * solto + fer * 0.10 * S.mirar, 'YXZ'));
    const v = coreo.atualizar(dt, { mirar: M, mola, brilho: S.brilho * (1 - M), tiro: S.tiro }); luz.uMenta.value = v.menta; luz.uLamp.value = v.lamp; luz.uHolo.value = v.holo * 0.8 + S.brilho * 1.2; luz.uFino.value = suave(0.12, 0.52, S.mirar); rifle.luneta.visible = S.mirar < 0.56; rifle.planta.u.uT.value = rifle.dna.u.uT.value = holo.u.uT.value = t; rifle.planta.luzes.material.uniforms.uAlt.value = fx.h;
    camera.updateMatrixWorld(true); luz.uVistaMundo.value.setFromMatrix4(camera.matrixWorld); projetar(luz, FOV, camera.aspect); luz.uMentaPos.value.set(0, 0, -0.215).applyMatrix4(rifle.obj.matrix); luz.uLampPos.value.set(0, 0, -0.075).applyMatrix4(rifle.ampola.matrixWorld).applyMatrix4(M4.copy(camera.matrixWorldInverse)); luz.uHoloPos.value.set(0, 0, S.brilho > 0.2 ? -0.62 : 0.05).applyMatrix4(rifle.obj.matrix);
    a.set(0, 0, -0.5).applyMatrix4(camera.matrixWorld); sol.target.position.copy(a); sol.position.copy(a).addScaledVector(SOL, 2);
    // alvos
    const jogo = S.jogando || demo || livre; if (jogo && !S.fim) { const q = roteiro.atualizar(dt, camera.position); if (q === 'onda') { sons.tocar('onda'); if (S.jogando && roteiro.onda === 2) avisar('Na ordem dos números', 2.4); if (S.jogando && roteiro.onda === 5) avisar('Os vermelhos têm casca: dois tiros', 2.6); if (S.jogando && roteiro.onda === 3) avisar('Alvo distante: na luneta, ponha a marca acesa no centro dele', 4); if (S.jogando && roteiro.onda === roteiro.total - 1) avisar('Última onda', 2); } if (q === 'fim') { S.fim = true; const b0 = S.folhas; S.pontos += b0 * 20; avisar('Mar florido', 3); } }
    alvos.u.uProx.value = roteiro.proximo(); alvos.atualizar(dt, t, camera.position, S.fim ? null : S.mirado, () => { S.combo = 0; if (S.modo !== 'demo') sons.tocar('vence'); }); mundo.atualizar(dt, t);
    if (S.fim) S.tFim += dt; const mostra = (demo ? S.t > EXAME - 1 : true) && !S.fim && coreo.nome !== 'exame' && coreo.nome !== 'recarga' ? 1 : 0; S.vMira = seguir(S.vMira || 0, mostra, mostra ? 8 : 18, dt); const vm = S.vMira * (1 - suave(0.30, 0.66, S.mirar)); mira.obj.visible = vm > 0.02; mira.atualizar(dt, t, camera, dir, S.mirado, { abre: Math.min(1, S.coice * 1.2 + anda * 0.12 + (coreo.solta ? 0 : 0.5)), folhas: S.folhas, tiro: S.tiro, acerto: S.acerto, centro: S.centro, rec: 0, luneta: S.mirar, v: vm }); vidro(dt, t, prende);
    tiro.atualizar(dt, t); bruma.atualizar(t, app); gotas.atualizar(t, app); mar.atualizar(t, camera); ceu.u.uTempo.value = t; sons.ambiente(S.mirar, prende ? 1 : 0);
    fx.u.uVinheta.value = 0.20 + S.mirar * 0.10 + S.tiro * 0.18; fx.u.uAberr.value = 0.0008 + S.tremor * 0.0065; a.copy(SOL).multiplyScalar(5000).add(camera.position).project(camera); const frente = dir.dot(SOL) > 0.05; fx.u.uSol.value.set(frente ? a.x * 0.5 + 0.5 : 0.5, frente ? a.y * 0.5 + 0.5 : 1.6); fx.u.uRaios.value = frente ? 0.10 * limitar(1.6 - Math.hypot(a.x, a.y), 0, 1) : 0;
  }
  /** Tudo o que passa pela lente neste quadro: círculo da luneta, foco, borrão do movimento e onda do disparo. */
  function vidro(dt, t, prende) {
    const u = lente.u, abre = suave(0.42, 0.94, S.mirar), R = Math.min(RAIO, 0.47 * camera.aspect) * abre * (1 + S.coice * 0.10); a.set(0, LUNETA.y, LUNETA.z1).applyMatrix4(rifle.obj.matrix); const pr = luz.uProjA.value.elements, z = Math.max(0.03, -a.z), cx = 0.5 + limitar(a.x * pr[0] / z * 0.5, -0.12, 0.12), cy = 0.5 + limitar(a.y * pr[5] / z * 0.5, -0.12, 0.12);
    u.uLun.value.set(cx, cy, R, abre > 0.002 ? 1 : 0); luz.uLun.value.set(cx * fx.w, cy * fx.h, abre > 0.002 ? R * fx.h : 0); u.uOlho.value.set(limitar((mem.gy || 0) * 0.07, -0.3, 0.3) + Math.sin(t * 0.79 + 1) * 0.015 + S.coice * S.lado * 0.14, limitar((mem.gx || 0) * -0.07, -0.3, 0.3) + Math.sin(t * 1.13) * 0.015 - S.coice * 0.42);
    const fr = camera.fov * GRAU, vx = (camera.rotation.y - ant.y) / Math.max(dt, 1e-3) / (fr * camera.aspect) / 75, vy = (camera.rotation.x - ant.x) / Math.max(dt, 1e-3) / fr / 75, peso = Math.max(S.mirar, Math.min(1, S.coice * 2.5)), l = Math.hypot(vx, vy) * peso, q = l > 0.045 ? 0.045 / l * peso : l > 0.003 ? peso : 0; ant.x = camera.rotation.x; ant.y = camera.rotation.y;
    u.uArr.value.set(S.tiro * S.tiro * (0.20 - 0.07 * S.mirar), -vx * q, vy * q, S.onda); u.uTudo.value = 2.8 * S.mirar * (1 - S.mirar); u.uPer.value = S.tiro * 0.95 * (1 - S.mirar) + Math.max(0, S.coice) * 0.35 * (1 - S.mirar); if (S.lento > 0 || app.ritmo < 0.9) u.uPer.value = Math.max(u.uPer.value, (1 - app.ritmo) * 0.5);
    u.uT.value = t; u.uTiro.value.set(S.acerto, S.centro, S.mirar > 0.5 ? 1 : 0); u.uZoom.value = ZOOMS[S.zoom]; u.uFirme.value = prende ? 1 : 0; if (abre > 0) lente.marcar(camera.fov, S.medida);
  }
  /** Alvo a poucos graus da mira, para a ajuda de quem não usa mouse. */
  function perto() { let m = null, dm = 0.075 * camera.fov / FOV + 0.02; for (const o of alvos.vivos) { if (!o.vivo || o.morto) continue; compensar(o, camera.position, b).sub(camera.position); const y = Math.atan2(-b.x, -b.z) - giro.y, x = Math.atan2(b.y, Math.hypot(b.x, b.z)) - giro.x, py = Math.atan2(Math.sin(y), Math.cos(y)), d = Math.hypot(py, x); if (d < dm) { dm = d; m = { o, erro: [py, x] }; } } return m; }
  Object.entries({ uBloom: 0.32, uExp: 0.80, uSat: 1.10, uContraste: 1.07, uGrao: 0.012 }).forEach(([k, v]) => { fx.u[k].value = v; }); app.pos.prefiltro.uniforms.corte.value = 1.5;
  return { comecar, atualizar, S, balas, lente, alvos, mundo, roteiro, coreo, giro, camera, dir, sens: SENS, get rumo() { return pos.x; }, get fim() { return S.fim && S.tFim > (S.modo === 'demo' ? 1.5 : 3.2); },
    hud() {
      let seta = null, dist = 0; if (!S.fim) { let dm = 9; for (const o of alvos.vivos) { if (!o.vivo || o.morto || (o.num && o.num !== roteiro.proximo())) continue; b.copy(o.c).sub(camera.position); const y = Math.atan2(-b.x, -b.z) - giro.y, py = Math.atan2(Math.sin(y), Math.cos(y)), px = Math.atan2(b.y, Math.hypot(b.x, b.z)) - giro.x, d = Math.hypot(py, px); if (d < dm) { dm = d; dist = Math.round(o.dist); seta = { fora: Math.abs(py) > camera.fov * camera.aspect * 0.42 * GRAU || Math.abs(px) > camera.fov * 0.46 * GRAU, ang: Math.atan2(-py, px) / GRAU }; } } }
      b.copy(S.pg).project(camera); const visto = S.tGanho > 0 && b.z < 1, gx = visto ? Math.round(limitar(b.x * 0.5 + 0.5, 0.12, 0.88) * 1000) / 10 : 50, gy = visto ? Math.round((limitar(0.5 - b.y * 0.5, 0.18, 0.8) - 0.07 - (1.1 - S.tGanho) * 0.05) * 1000) / 10 : 32;
      return { luneta: S.trava, gx, gy, lista: S.lista.map((l) => l.txt), centro: S.centro > 0, onda: S.jogando ? `Onda ${limitar(roteiro.onda + 1, 1, roteiro.total)}/${roteiro.total}` : S.modo === 'demo' ? 'Piloto automático' : 'Treino livre', tempo: tempo(S.t), pontos: S.pontos, combo: S.combo > 1 ? `${S.combo} seguidos` : '', aviso: S.tAviso > 0 ? S.aviso : '', ganho: S.tGanho > 0 ? S.ganho : '', folhas: S.folhas, plantando: coreo.nome === 'recarga', fora: !!seta?.fora, ang: seta ? Math.round(seta.ang) : 0, dist, folego: S.mirar > 0.5 ? S.folego : -1, exame: coreo.nome === 'exame' }; },
    resultado: () => ({ titulo: S.pontos > 9000 ? 'Mar florido' : 'Fim das ondas', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Precisão', `${S.tiros ? Math.round(S.acertos / S.tiros * 100) : 0}%`], ['Tiros no centro', String(S.centros)], ['Tiro mais longo', `${S.maisLongo} m`], ['Maior sequência', String(S.melhor)], ['Boias floridas', `${mundo.boias.filter((q) => q.alvo > 0).length}/${mundo.boias.length}`], ['Tempo', tempo(S.t)]] }) };
}

export default {
  id: 'enxerto', titulo: 'Enxerto', camera: { fov: FOV, perto: 0.3, longe: 9000, emPe: false }, criar, mouse: true, recomecar: 'Backspace', modos: [['jogar', 'Jogar'], ['livre', 'Treino livre'], ['exame', 'Examinar o rifle']],
  resumo: 'Um rifle que atira plantas. Os alvos são anéis de luz projetados do mar, e cada acerto floresce.',
  controles: [['Mouse ou setas', 'mirar'], ['Clique ou Espaço', 'atirar'], ['Botão direito ou E', 'luneta'], ['Roda do mouse ou Z', 'luneta em 4x ou 8x'], ['Shift', 'prender o fôlego'], ['R', 'plantar outra muda'], ['W A S D', 'andar no convés'], ['F', 'examinar o rifle']],
  pad: { 2: 'KeyR', 3: 'KeyF', 12: 'KeyZ' }, toque,
  hudHTML: `<div class="h-topo-e"><b data-h="onda"></b><span data-h="tempo"></span></div><div class="h-topo-d"><b data-h="pontos"></b><span class="verde" data-h="combo"></span><small class="h-feito" data-h="f0"></small><small class="h-feito" data-h="f1"></small><small class="h-feito" data-h="f2"></small></div><div class="h-aviso" data-h="aviso"></div><div class="h-ganho" data-h="ganho"></div>
    <div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><div class="h-folego" data-h="cfolego"><i class="barra"><i data-h="folego"></i></i></div><div class="h-baixo-d h-folhas"><b data-h="folhas"></b><small data-h="rotulo"></small></div>`,
  pintar(h, d) { h('onda', d.exame && d.onda !== 'Piloto automático' ? 'Exame' : d.onda); h('tempo', d.tempo); h('pontos', d.pontos ? d.pontos.toLocaleString('pt-BR') : ''); h('combo', d.combo); h('aviso', d.aviso); h('ganho', d.ganho); h.estilo('ganho', 'left', `${d.gx}%`); h.estilo('ganho', 'top', `${d.gy}%`); h.estilo('ganho', 'color', d.centro ? '#ffc84a' : ''); for (let i = 0; i < 3; i++) h(`f${i}`, d.lista[i] || ''); h('folhas', d.exame ? '' : d.folhas); h('rotulo', d.exame ? '' : d.plantando ? 'plantando' : d.folhas === 1 ? 'folha' : 'folhas'); h.estilo('alvo', 'display', d.fora ? 'grid' : 'none'); h.estilo('seta', 'transform', `rotate(${d.ang}deg)`); h('dist', d.fora ? `${d.dist} m` : ''); h.estilo('cfolego', 'display', d.folego >= 0 ? 'block' : 'none'); h.estilo('folego', 'width', `${Math.round(Math.max(0, d.folego) * 100)}%`); },
};

// Abissal: do recife ensolarado à fossa onde só o farol enxerga. Achar oito cápsulas com o sonar e voltar à superfície.
import * as T from 'three';
import { criarAmbiente, criarCeu, reflexo } from '../../nucleo/ambiente.js';
import { Caustica } from '../../nucleo/caustica.js';
import { Mar } from '../../nucleo/mar.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, seguir, tabela, tempo } from '../../nucleo/util.js';
import { criarOptica } from './optica.js';
import { criarFundo, altura, FONTES } from './fundo.js';
import { criarVida } from './vida.js';
import { criarLugares } from './lugares.js';
import { criarSubmarino } from './submarino.js';
import { MOTOR } from './submarino-forma.js';
import { criarParticulado } from './particulado.js';
import { Casco, piloto } from './casco.js';
import { mapa } from './mapa.js';
import toque from './toque.js';

const CENAS = tabela([[0, 0.55, 0.16, 15, 48], [8, 0.95, 0.10, 13, 46], [15, 2.2, 0.06, 13, 44], [22, 3.7, 0.16, 15, 46], [29, 4.9, 0.30, 18, 50], [36, 6.83, 0.16, 15, 48]]);
const INICIO = { x: 6, y: -7, z: 346, rumo: 0.25 }, ALC = 420;

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx, r } = app, amb = criarAmbiente(app.ruido), c3 = (u, a, b, c) => u.value.setRGB(a, b, c); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const caus = new Caustica(r, { lado: 512, malha: 160, metros: 13 }), o = criarOptica(app.ruido, caus); amb.uSolDir.value.copy(o.uSol.value); c3(amb.uSolCor, 1.0, 0.92, 0.78); c3(amb.uZenite, 0.05, 0.17, 0.46); c3(amb.uHorizonte, 0.42, 0.60, 0.78); c3(amb.uAmbCeu, 0.34, 0.45, 0.60); amb.uNuvens.value = 0.42;
  const ceu = criarCeu(amb), mar = new Mar(amb, { altura: 0.42, funda: 0x023246, rasa: 0x1d9fa8 }); cena.add(ceu, mar.obj); cena.background = new T.Color(0, 0, 0);
  const env = reflexo(r, [new T.Mesh(new T.SphereGeometry(30, 32, 20), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.02,.13,.17),vec3(.16,.62,.72),pow(max(y*.5+.5,0.),2.)); c+=vec3(1.6,2.,2.)*smoothstep(.66,.90,y); gl_FragColor=vec4(c,1.); }' }))], 0.03);
  const fundo = criarFundo(o), vida = criarVida(o), lug = criarLugares(o), sub = criarSubmarino(env, o), po = criarParticulado(o, app); sub.obj.rotation.order = 'YXZ'; cena.add(fundo.grupo, vida.grupo, lug.grupo, sub.obj, po.grupo);
  const sol = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x223344, 1); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 4, far: 50 }); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.03; cena.add(sol, sol.target, hemi);
  const bolhas = new Particulas(700, { tipo: 'brilho' }), fumo = new Particulas(900, { tipo: 'fumaca', campo: app.ruido.campo }); cena.add(bolhas.obj, fumo.obj);
  const b = new Casco(lug, fundo.esferas), S = {}, v = new T.Vector3(), w = new T.Vector3(), dir = new T.Vector3(), caps = lug.capsulas; let sem = 41; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const avisar = (t, d = 2.4) => { S.aviso = t; S.tAviso = d; };

  function comecar(modo) {
    const demo = modo === 'demo'; Object.assign(S, { modo, t: 0, fim: false, tFim: 0, perdeu: '', aviso: '', tAviso: 0, pontos: 0, bateria: 100, casco: 100, farol: 1, cam: 0, az: 0, el: 0.2, golpe: 0, pegas: 0, fundoMax: 0, batidas: 0, missao: modo === 'jogar', volta: false, sonar: 9999, tSonar: 0, braco: 0, rumoCam: INICIO.rumo, pings: 0, ecos: [], tremor: 0 });
    b.reiniciar(INICIO.x, INICIO.y, INICIO.z, INICIO.rumo); caps.forEach((c) => { c.pega = false; c.vista = demo ? 1 : 0; c.obj.visible = true; }); bolhas.limpar(); fumo.limpar(); app.ritmo = 1;
    if (modo === 'jogar') avisar(`${entrada.dedo ? 'Toque em Sonar' : 'Aperte E'}: ele mostra onde estão as cápsulas`, 5); if (modo === 'passeio') avisar('Mergulho livre. A bateria não acaba', 4);
  }
  function ping() { if (S.tSonar > 0) return; S.tSonar = 3.2; S.sonar = 0; S.pings++; o.uSonar.value.set(b.x, b.y, b.z, 0); if (S.missao) S.bateria -= 0.7; som.bip(1320, 1.1, 0.16, 'sine', 1240); som.bip(1320, 1.4, 0.05, 'sine', 1240, 0.35); for (const c of caps) if (!c.pega) { const d = Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z); if (d < ALC) S.ecos.push({ c, t: d / 130 }); } }
  const maisPerto = () => { let m = null, q = 1e9; for (const c of caps) { if (c.pega || !c.vista) continue; const d = Math.hypot(c.x - b.x, c.z - b.z); if (d < q) { q = d; m = c; } } return m; };
  function atualizar(dt, t) {
    S.tAviso -= dt; S.golpe -= dt; S.tSonar -= dt; S.tremor = seguir(S.tremor, 0, 4, dt); if (!S.fim) S.t += dt; const e = entrada, demo = S.modo === 'demo'; amb.uTempo.value = o.uT.value = t; mar.t = t;
    if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 3; if (e.apertou('KeyF') && !S.fim) { S.farol = S.farol ? 0 : 1; som.bip(320, 0.05, 0.10, 'square'); } if (e.apertou('KeyE') && !S.fim && !demo) ping(); if (demo && S.t > 3 && S.t % 16 < dt) ping();
    const alvo = maisPerto(); let c; if (demo) c = piloto(b, S.volta || !alvo ? { x: b.x + Math.sin(b.rumo) * 30, y: -0.4, z: b.z - Math.cos(b.rumo) * 30 } : alvo); else if (S.fim) c = { frente: 0, vira: 0, sobe: S.perdeu ? -0.2 : 0.2, turbo: false }; else c = { frente: e.y, vira: e.x, sobe: (e.tem('Space') || e.botaoPad(7) > 0.4 ? 1 : 0) - (e.tem('ShiftLeft', 'ShiftRight') || e.botaoPad(6) > 0.4 ? 1 : 0), turbo: e.tem('KeyX') || e.botaoPad(0) > 0.5 }; if (demo && S.volta) c = { frente: 0.5, vira: 0.1, sobe: 1, turbo: false };
    const n = Math.max(1, Math.ceil(dt * 60)); for (let i = 0; i < n; i++) { b.passo(dt / n, c); if (b.batida > 1.1 && S.golpe <= 0) { S.golpe = 0.9; S.tremor = limitar(b.batida / 5, 0.2, 1); som.estouro(90, 0.7, limitar(b.batida * 0.12, 0.15, 0.6)); if (!S.fim) { S.batidas++; if (S.missao) { S.casco -= limitar(b.batida * 4.2, 4, 30); avisar(`Casco ${Math.max(0, Math.round(S.casco))}%`, 1.3); } } } }
    if (!S.fim) { S.fundoMax = Math.max(S.fundoMax, -b.y); if (S.missao) { S.bateria -= dt * (0.045 + b.pot * 0.105 + S.farol * 0.022); if (S.bateria <= 0 || S.casco <= 0) { S.fim = true; S.perdeu = S.casco <= 0 ? 'Casco rompido' : 'Bateria esgotada'; S.bateria = Math.max(0, S.bateria); S.casco = Math.max(0, S.casco); S.farol = 0; avisar(S.perdeu, 5); som.bip(300, 1.2, 0.2, 'sawtooth', 60); } else if (S.bateria < 20 && S.tAviso < 0 && S.t % 9 < dt) avisar('Bateria fraca', 1.6); } }
    // sonar: a onda corre pelo fundo e cada cápsula responde
    if (S.sonar < ALC * 1.2) { S.sonar += dt * 130; o.uSonar.value.w = S.sonar; } o.uSonarF.value = limitar(1 - S.sonar / ALC, 0, 1) * 0.9; for (let i = S.ecos.length - 1; i >= 0; i--) { const q = S.ecos[i]; q.t -= dt; if (q.t < 0) { if (!q.c.vista && !q.c.pega) avisar('Eco! Cápsula marcada no mapa', 1.8); q.c.vista = 1; if (!demo) som.bip(1900, 0.5, 0.08, 'sine', 1800); S.ecos.splice(i, 1); } }
    let brac = 0; for (const q of caps) { if (q.pega) continue; const d = Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z); if (d < 13) brac = 1; if (d < 5.4 && !S.fim) { q.pega = true; q.obj.visible = false; S.pegas++; for (let i = 0; i < 40; i++) bolhas.emitir(q.x, q.y, q.z, (rnd() - 0.5) * 3, 1 + rnd() * 3, (rnd() - 0.5) * 3, 1.5 + rnd() * 1.5, 0.10, 0.22, 0.5, 0.8, 0.9, 0.5, false, 0.8); if (!demo) { S.pontos += 1000 + Math.round(-q.y * 4); S.bateria = Math.min(100, S.bateria + 9); som.portal(S.pegas); avisar(S.pegas === caps.length ? 'Todas a bordo. Suba à superfície' : `Cápsula ${S.pegas} de ${caps.length} · bateria +9%`, 3); } if (S.pegas === caps.length) S.volta = true; } } S.braco = seguir(S.braco, brac, 2, dt);
    if (S.volta && b.y > -1.1 && !S.fim) { S.fim = true; if (S.missao) { S.pontos += Math.round(S.bateria * 25 + S.casco * 20) + Math.max(0, Math.round((620 - S.t) * 12)); avisar('Missão cumprida', 4); som.portal(10); } }
    if (S.missao && !S.fim && S.tAviso < 0) { if (b.limite) avisar('Fim da área de busca', 1.2); else if (!alvo && !S.volta && S.t > 12 && S.tSonar < 0 && S.t % 8 < dt) avisar('Nenhuma cápsula marcada. Use o sonar (E)', 2.5); }

    sub.obj.position.set(b.x, b.y + (b.y > -2 ? mar.nivel(b.x, b.z) * (1 + b.y / 2) * 0.7 : 0), b.z); sub.obj.rotation.set(b.arf, -b.rumo, -b.ban); sub.obj.updateMatrixWorld(); const y = b.y, sx = Math.exp(Math.min(y, 0) * 0.024), raso = Math.exp(Math.min(y, 0) * 0.034);
    sub.farol.value = seguir(sub.farol.value, S.farol, 8, dt); o.uLuzF.value = sub.farol.value * (1.5 + 2.2 * (1 - sx)); dir.set(0, -0.13, -1).normalize().transformDirection(sub.obj.matrixWorld); o.uLuzD.value.copy(dir); o.uLuzP.value.set(0, 1.4, -1.7).applyMatrix4(sub.obj.matrixWorld); o.uSubP.value.copy(sub.obj.position); o.uSubF.value.set(Math.sin(b.rumo), 0, -Math.cos(b.rumo)); sub.arrumar(dt, b.pot + 0.04, S.braco, 0.10 + sx * 0.95, raso);
    sol.target.position.copy(sub.obj.position); sol.position.copy(sub.obj.position).addScaledVector(o.uSol.value, 22); sol.color.setRGB(Math.exp(y * 0.024) * 1.08, Math.exp(y * 0.0225) * 0.90, Math.exp(y * 0.0155) * 0.78); sol.intensity = 3.0; hemi.color.setRGB(0.50 * Math.exp(y * 0.032), 0.66 * Math.exp(y * 0.0205), 0.76 * Math.exp(y * 0.0140)); hemi.groundColor.setRGB(0.12 * raso, 0.32 * sx, 0.34 * sx); hemi.intensity = 1.5; hemi.color.r += 0.052; hemi.color.g += 0.050; hemi.color.b += 0.050;
    for (const l of [-1, 1]) { S.em = (S.em || 0) + dt * b.pot * 26; while (S.em > 1) { S.em--; v.set(l * MOTOR.x + (rnd() - 0.5) * 0.6, MOTOR.y + (rnd() - 0.5) * 0.6, MOTOR.z + 0.2).applyMatrix4(sub.obj.matrixWorld); const q = 0.35 + 0.65 * sx; bolhas.emitir(v.x, v.y, v.z, -Math.sin(b.rumo) * 1.6 + (rnd() - 0.5) * 0.7, 0.4 + rnd() * 0.8, Math.cos(b.rumo) * 1.6 + (rnd() - 0.5) * 0.7, 1.0 + rnd(), 0.05, 0.12 + rnd() * 0.12, 0.30 * q, 0.55 * q, 0.60 * q, 0.5, false, 0.7); } }
    S.ef = (S.ef || 0) + dt * 34; while (S.ef > 1) { S.ef--; const f = FONTES[Math.floor(rnd() * 5)]; if (Math.hypot(f.x - b.x, f.z - b.z) > 190) continue; fumo.emitir(f.x + (rnd() - 0.5) * 1.2, altura(f.x, f.z) + f.h * 0.93, f.z + (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 0.8, 3.4 + rnd() * 2, (rnd() - 0.5) * 0.8, 6 + rnd() * 3, 1.1, 8.5, 0.030, 0.027, 0.027, 0.60, false, 0.18); }
    if (b.y > -9 && Math.abs(b.w) > 1.5 && b.y > -1.5) for (let i = 0; i < 3; i++) bolhas.emitir(b.x + (rnd() - 0.5) * 5, -0.1, b.z + (rnd() - 0.5) * 6, (rnd() - 0.5) * 2, 1, (rnd() - 0.5) * 2, 0.8, 0.2, 0.8, 0.7, 0.9, 0.95, 0.4, true, 1);
    cam(dt, t); vida.atualizar(t, camera); po.atualizar(camera); bolhas.atualizar(t, app); fumo.atualizar(t, app); mar.atualizar(t, camera);
    som.motor('helice', 34 + b.pot * 40, 0.03 + b.pot * 0.10, { harm: [1, 2, 3.01], corte: 5 }); som.sopro('mar', 170 + b.vel * 26, 0.07 + b.vel * 0.009, 0.5); som.motor('fundo', 38, limitar((-b.y - 60) / 900, 0, 0.14), { harm: [1, 1.012], corte: 3 }); // o silêncio da fossa também tem som
    if (b.y < -90 && S.t % 23 < dt) som.bip(95, 2.8, 0.10, 'sine', 62);
  }
  function cam(dt) {
    const demo = S.modo === 'demo' || S.fim, m = S.cam; if (S.fim) S.tFim += dt; let az, el, D, f; if (demo) [az, el, D, f] = CENAS(S.t % 36 + (S.fim ? S.tFim : 0)); else { az = [0.10, 0, 0.75][m]; el = [0.24, 0, 0.42][m]; D = [14.5, 0, 24][m]; f = m === 1 ? 74 : 55; az += entrada.olhar * 2 + (entrada.tem('KeyQ') ? -1.4 : 0); } const salto = S.t < 0.05;
    S.az = salto || demo ? az : seguir(S.az, az, 4, dt); S.el = salto ? el : seguir(S.el, el - (demo ? 0 : b.arf * 0.35), 3, dt); S.rumoCam += Math.atan2(Math.sin(b.rumo - S.rumoCam), Math.cos(b.rumo - S.rumoCam)) * (salto ? 1 : 1 - Math.exp(-(m === 1 && !demo ? 14 : 2.4) * dt)); const dentro = m === 1 && !demo; for (const q of sub.interior) q.visible = true; sub.bolha.visible = !dentro;
    if (dentro) { camera.position.set(0.02, 0.62, -1.62).applyMatrix4(sub.obj.matrixWorld); w.set(0.02, 0.45, -12).applyMatrix4(sub.obj.matrixWorld); }
    else { const a = S.rumoCam + S.az, h = Math.cos(S.el) * D, p = sub.obj.position; v.set(p.x - Math.sin(a) * h, p.y + 0.6 + Math.sin(S.el) * D, p.z + Math.cos(a) * h); v.y = Math.max(v.y, altura(v.x, v.z) + 1.3); if (p.y < -3) v.y = Math.min(v.y, -0.9); for (const k of [0.35, 0.65]) { const hx = p.x + (v.x - p.x) * k, hz = p.z + (v.z - p.z) * k, falta = altura(hx, hz) + 0.9 - (p.y + (v.y - p.y) * k); if (falta > 0) v.y += falta / k; } const nv = lug.navio(v.x, v.y, v.z); if (nv < 1.5) v.lerp(p, limitar((1.5 - nv) * 0.22, 0, 0.6)); camera.position.copy(v); const fr = demo ? 1 : 9; w.copy(p); w.y += demo ? 0.6 : 2.9; w.x += Math.sin(b.rumo) * fr; w.z -= Math.cos(b.rumo) * fr; }
    if (S.tremor > 0.02) camera.position.y += (rnd() - 0.5) * S.tremor * 0.4; camera.up.set(0, 1, 0); camera.lookAt(w); camera.fov = salto || demo ? f : seguir(camera.fov, f, 5, dt); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const y = camera.position.y, sob = y < mar.nivel(camera.position.x, camera.position.z); ceu.visible = !sob; mar.obj.visible = y > -75; const k = (a) => Math.exp(Math.min(y, 0) * a); if (sob) { c3(amb.uNevoaCor, 0.022 * k(0.036), 0.215 * k(0.0225), 0.285 * k(0.0155)); amb.uNevoaDens.value = 0.0135; } else { c3(amb.uNevoaCor, 0.45, 0.60, 0.74); amb.uNevoaDens.value = 0.0006; } cena.background.setRGB(0.022 * k(0.036), 0.215 * k(0.0225) + 0.0030, 0.285 * k(0.0155) + 0.0068);
    const esc = limitar((-y - 20) / 130, 0, 1); fx.u.uExp.value = seguir(fx.u.uExp.value, sob ? 1.02 + esc * 0.62 : 0.85, 2, dt); fx.u.uBloom.value = 0.20 + esc * 0.16;
  }
  let nq = 0; app.antesDeDesenhar.push((t) => { if (camera.position.y > -80 && (nq++ % 2 === 0 || nq < 3)) caus.atualizar(t, true); });
  fx.u.uExp.value = 1.02; fx.u.uSat.value = 1.10; fx.u.uContraste.value = 1.08; fx.u.uVinheta.value = 0.30; fx.u.uSombra.value.set(0, 0.006, 0.014); app.pos.prefiltro.uniforms.corte.value = 1.15; fx.u.uGrao.value = 0.014;
  return { comecar, atualizar, S, b, lugares: lug, get rumo() { return b.rumo; }, get fim() { return S.fim && S.tFim > 4.5; },
    hud() { const q = S.volta ? null : maisPerto(), a = q ? Math.atan2(q.x - b.x, -(q.z - b.z)) - b.rumo : 0; return { farol: S.farol, prof: -b.y, altitude: b.chao, vel: b.vel * 1.944, bateria: S.bateria, casco: S.casco, missao: S.missao, titulo: S.missao ? `Cápsulas ${S.pegas}/${caps.length}` : S.modo === 'demo' ? 'Piloto automático' : 'Mergulho livre', tempo: tempo(S.t), pontos: S.pontos, aviso: S.tAviso > 0 ? S.aviso : '', seta: a, perto: q, dist: q ? Math.round(Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z)) : 0, dv: q ? Math.round(q.y - b.y) : 0, sobe: S.volta, x: b.x, y: b.y, z: b.z, rumo: b.rumo, onda: S.sonar, ox: o.uSonar.value.x, oz: o.uSonar.value.z }; },
    resultado: () => ({ titulo: S.perdeu || 'Missão cumprida', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Cápsulas', `${S.pegas}/${caps.length}`], ['Tempo', tempo(S.t)], ['Maior profundidade', `${Math.round(S.fundoMax)} m`], ['Bateria', `${Math.round(S.bateria)}%`], ['Casco', `${Math.round(S.casco)}%`]] }) };
}

export default {
  id: 'submarino', titulo: 'Abissal', camera: { fov: 55, perto: 0.12, longe: 2600 }, criar, embalo: 'KeyW', modos: [['jogar', 'Buscar as oito cápsulas'], ['passeio', 'Mergulho livre']],
  resumo: 'Um submarino do recife à fossa. Lá embaixo a luz do sol acaba e só o seu farol enxerga.',
  controles: [['W S ou ↑ ↓', 'avançar e recuar'], ['A D ou ← →', 'virar'], ['Espaço e Shift', 'subir e descer'], ['E', 'sonar'], ['F', 'faróis'], ['X', 'força máxima'], ['C', 'trocar de câmera'], ['Q', 'olhar para o lado']],
  mapa, pad: { 3: 'KeyC', 2: 'KeyE', 1: 'KeyF' }, toque,
  hudHTML: `<div class="h-topo-e"><b data-h="titulo"></b><span data-h="tempo"></span></div><div class="h-topo-d"><b data-h="pontos"></b></div><div class="h-aviso" data-h="aviso"></div>
    <div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas><div class="h-casco duas" data-h="barras"><small>BATERIA <span data-h="pct"></span></small><i class="barra larga"><i data-h="bateria"></i></i><small>CASCO <span data-h="pcasco"></span></small><i class="barra larga"><i data-h="casco"></i></i></div>
    <div class="h-baixo-d"><span><small>VEL</small> <em data-h="vel"></em> nós</span><span><small>FUNDO A</small> <em data-h="alt"></em> m</span><b data-h="prof"></b><small>m</small></div>`,
  pintar(h, d) { h('titulo', d.titulo); h('tempo', d.missao ? d.tempo : ''); h('pontos', d.pontos ? d.pontos.toLocaleString('pt-BR') : ''); h('aviso', d.aviso); h('dist', d.sobe ? 'superfície' : `${d.dist} m${Math.abs(d.dv) > 4 ? (d.dv > 0 ? ' · acima' : ' · abaixo') : ''}`); h.estilo('alvo', 'display', d.missao && (d.perto || d.sobe) ? '' : 'none'); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(3)}rad)`); h('vel', d.vel.toFixed(1)); h('alt', Math.max(0, d.altitude).toFixed(0)); h('prof', Math.round(d.prof)); h('pct', `${Math.round(d.bateria)}%`); h('pcasco', `${Math.round(d.casco)}%`); h.estilo('bateria', 'width', `${Math.round(d.bateria)}%`); h.estilo('casco', 'width', `${Math.round(d.casco)}%`); h.estilo('barras', 'display', d.missao ? '' : 'none'); h.raiz('fraca', d.bateria < 20 ? 1 : 0); h.mapa?.(d); },
};

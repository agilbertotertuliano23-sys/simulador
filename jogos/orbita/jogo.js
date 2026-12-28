// Cinturão: uma nave entre asteroides, com inércia, canhões, um cargueiro partido para atravessar e a estação no fim.
import * as T from 'three';
import { reflexo } from '../../nucleo/ambiente.js';
import { Particulas, Rastro } from '../../nucleo/particulas.js';
import { limitar, seguir, tabela, tempo } from '../../nucleo/util.js';
import { criarCeu, SOL, PLANETA } from './ceu.js';
import { Cinturao } from './cinturao.js';
import { criarNave } from './nave.js';
import { MOTOR } from './nave-forma.js';
import { criarEstruturas, baterCargueiro } from './estruturas.js';
import { PORTAIS, DIR, RAIO_PORTAL, DESTROCO } from './percurso.js';
import { Voo, piloto } from './voo.js';
import { mapa } from './mapa.js';
import toque from './toque.js';

// demonstração: volta (0 = por trás), altura, distância, alvo à frente, fov
const CENAS = tabela([[0, 0.35, 0.18, 19, 6, 52], [7, 0.05, 0.16, 17, 14, 58], [13, -0.9, 0.10, 17, 2, 46], [19, -2.3, 0.14, 19, 0, 42], [25, -3.4, 0.22, 24, 0, 46], [31, -4.6, 0.32, 22, 2, 48], [38, -5.9, 0.18, 19, 6, 52]]);
const TIROS = 28, ALCANCE = 640, VT = 640;

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx, r } = app; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const ceu = criarCeu(app), cint = new Cinturao(app), est = criarEstruturas(app); cena.add(ceu.grupo, cint.grupo, est.grupo);
  // o que a pintura da nave reflete: céu escuro, clarão do sol e o azul do planeta
  const env = reflexo(r, [new T.Mesh(new T.SphereGeometry(30, 32, 20), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: SOL }, b: { value: PLANETA } }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; uniform vec3 a,b; void main(){ vec3 n=normalize(d); float s=max(dot(n,a),0.), p=dot(n,b); vec3 c=vec3(.030,.036,.055)+vec3(.05,.03,.06)*(n.y*.5+.5); c+=vec3(1.,.85,.62)*(pow(s,8.)*.5+pow(s,220.)*30.); c+=vec3(.14,.30,.62)*smoothstep(.84,.95,p)*1.5+vec3(.05,.09,.16)*max(p,0.); gl_FragColor=vec4(c,1.); }' }))], 0.02);
  const nave = criarNave(env, app.ruido); cena.add(nave.obj); const sol = new T.DirectionalLight(0xfff0dc, 3.7), azul = new T.DirectionalLight(0x5f95ea, 0.75), hemi = new T.HemisphereLight(0x54648a, 0x15171d, 0.55); azul.position.copy(PLANETA); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -8.5, right: 8.5, top: 8.5, bottom: -8.5, near: 5, far: 60 }); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.04; cena.add(sol, sol.target, azul, hemi);
  const jatos = [-1, 0, 1].map((l) => new Rastro(34, l ? 0.40 : 0.22, 0x3f7dff, { alfa: 0.55 })), faisca = new Particulas(900, { tipo: 'risco' }), fumo = new Particulas(420, { tipo: 'fumaca', campo: app.ruido.campo }), clarao = new Particulas(120, { tipo: 'brilho' }); jatos.forEach((j) => cena.add(j.obj)); cena.add(faisca.obj, fumo.obj, clarao.obj);
  const raios = new T.InstancedMesh(new T.CylinderGeometry(0.09, 0.09, 9, 6).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.2, 4.2, 7.5) }), TIROS); raios.frustumCulled = false; cena.add(raios); const tiros = Array.from({ length: TIROS }, () => ({ p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), t: 9 }));
  const v = new Voo(), S = {}, a = new T.Vector3(), b = new T.Vector3(), c3 = new T.Vector3(), antes = new T.Vector3(), qCam = new T.Quaternion(), m4 = new T.Matrix4(), um = new T.Vector3(1, 1, 1), nada = new T.Vector3(0, 0, 0), jato = new T.Vector4(); let sem = 17; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const avisar = (t, d = 2.2) => { S.aviso = t; S.tAviso = d; };

  function comecar(modo) {
    const demo = modo === 'demo'; Object.assign(S, { modo, t: 0, prox: 0, pontos: 0, fim: false, tFim: 0, aviso: '', tAviso: 0, escudo: 100, semDano: 9, batidas: 0, max: 0, rochas: 0, cam: 0, golpe: 0, recarga: 0, lado: 1, tremor: 0, corrida: modo === 'jogar', perdeu: false, turbo: 0, cena: 0, combo: 0, tCombo: 0, volta: demo ? S.volta || 0 : 0 });
    v.reiniciar(a.set(0, 0, 160), 0, 0, demo ? 82 : 60); v._i = 0; antes.copy(v.pos); cint.reiniciar(); tiros.forEach((o) => { o.t = 9; }); jatos.forEach((j) => j.limpar()); faisca.limpar(); fumo.limpar(); clarao.limpar(); app.ritmo = 1; qCam.copy(v.q);
    if (modo === 'jogar') avisar('Atravesse os aros laranja', 4); if (modo === 'passeio') avisar('Voo livre. O escudo não acaba', 4);
  }
  function explodir(o) { cint.quebrar(o, v.vel.x * 0.12, v.vel.y * 0.12, v.vel.z * 0.12, rnd); clarao.emitir(o.x, o.y, o.z, 0, 0, 0, 0.30, o.r * 1.2, o.r * 4.5, 3.4, 2.1, 1.0, 1, false, 1); for (let i = 0; i < 26; i++) { const k = 12 + rnd() * 42, y = rnd() * 2 - 1, g = rnd() * 6.283, h = Math.sqrt(1 - y * y); faisca.emitir(o.x, o.y, o.z, Math.cos(g) * h * k, y * k, Math.sin(g) * h * k, 0.4 + rnd() * 0.8, 0.9, 0.2, 5, 2.4, 0.7, 1, false, 0.8); } for (let i = 0; i < 9; i++) fumo.emitir(o.x + (rnd() - 0.5) * o.r, o.y + (rnd() - 0.5) * o.r, o.z + (rnd() - 0.5) * o.r, (rnd() - 0.5) * 9, (rnd() - 0.5) * 9, (rnd() - 0.5) * 9, 1.6 + rnd() * 2, o.r * 0.8, o.r * 2.6, 0.20, 0.165, 0.13, 0.42, false, 0.6); const d = Math.hypot(o.x - v.pos.x, o.y - v.pos.y, o.z - v.pos.z); som.estouro(limitar(260 - o.r * 6, 60, 260), 0.9, limitar(60 / (d + 40), 0.08, 0.6)); }
  function atirar() { S.lado = -S.lado; const o = tiros.find((q) => q.t > 1) || tiros[0]; o.p.set(S.lado * 4.72, -0.62, -1.6).applyQuaternion(v.q).add(v.pos); a.copy(v.dir).multiplyScalar(420).add(v.pos); /* converge à frente */ o.v.copy(a).sub(o.p).normalize(); o.q.setFromUnitVectors(c3.set(0, 0, 1), o.v); o.v.multiplyScalar(VT).add(v.vel); o.t = 0; som.bip(1500, 0.11, 0.08, 'sawtooth', 280); clarao.emitir(o.p.x, o.p.y, o.p.z, v.vel.x, v.vel.y, v.vel.z, 0.06, 1.2, 0.5, 1, 3, 5, 1, false, 0.01); }
  function voarTiros(dt) {
    tiros.forEach((o, i) => { if (o.t <= 1) { const passo = o.v.length() * dt; a.copy(o.v).normalize(); let alvo = null, dMin = passo + 5; for (const dz of [0, -160, 160]) for (const q of cint.perto(o.p.z + dz)) { if (!q.vivo) continue; b.set(q.x, q.y, q.z).sub(o.p); const f = b.dot(a); if (f < -q.r || f - q.r > dMin) continue; const l2 = b.lengthSq() - f * f, R = q.r * 0.96 + 0.6; if (l2 > R * R) continue; const h = f - Math.sqrt(R * R - l2); if (h < dMin && h > -5) { dMin = h; alvo = q; } }
        if (alvo) { o.t = 9; c3.copy(o.p).addScaledVector(a, dMin); for (let k = 0; k < 8; k++) faisca.emitir(c3.x, c3.y, c3.z, -a.x * 20 + (rnd() - 0.5) * 50, -a.y * 20 + (rnd() - 0.5) * 50, -a.z * 20 + (rnd() - 0.5) * 50, 0.35, 0.6, 0.1, 1.5, 3.5, 5, 1, false, 1); if (alvo.r < 26) { alvo.vida--; if (alvo.vida <= 0) { explodir(alvo); if (!S.fim) { S.rochas++; S.combo = S.tCombo > 0 ? S.combo + 1 : 1; S.tCombo = 2.2; const g = Math.round(20 + alvo.r * 6) * Math.min(S.combo, 5); S.pontos += g; if (alvo.d >= 2) { S.escudo = Math.min(100, S.escudo + 12); if (S.modo !== 'demo') avisar('Gelo: +12 de escudo', 1.2); } else if (S.combo > 1 && S.modo !== 'demo') avisar(`+${g}  ×${Math.min(S.combo, 5)}`, 0.9); } } } }
        else { o.p.addScaledVector(o.v, dt); o.t += dt * VT / ALCANCE; } }
      raios.setMatrixAt(i, m4.compose(o.p, o.q, o.t <= 1 ? um : nada)); }); raios.instanceMatrix.needsUpdate = true;
  }
  function bater(nx, ny, nz, fundo, forca) {
    v.pos.addScaledVector(a.set(nx, ny, nz), fundo); const vn = v.vel.dot(a); if (vn < 0) v.vel.addScaledVector(a, -vn * 1.45); v.V *= 0.72; const alvo = b.copy(v.dir).addScaledVector(a, Math.max(0, -v.dir.dot(a)) * 0.55).normalize(); v.psi += Math.atan2(Math.sin(Math.atan2(alvo.x, -alvo.z) - v.psi), Math.cos(Math.atan2(alvo.x, -alvo.z) - v.psi)) * 0.7; v.teta = limitar(Math.asin(limitar(alvo.y, -1, 1)), -1.2, 1.2);
    if (S.golpe > 0) return; S.golpe = 0.7; S.semDano = 0; S.tremor = 1; const dano = limitar(8 + forca * 0.20, 8, 34); if (!S.fim) S.batidas++; if (S.corrida) S.escudo -= dano; som.estouro(110, 0.7, 0.6); for (let i = 0; i < 22; i++) faisca.emitir(v.pos.x - nx * 2, v.pos.y - ny * 2, v.pos.z - nz * 2, v.vel.x * 0.6 + (rnd() - 0.5) * 60, v.vel.y * 0.6 + (rnd() - 0.5) * 60, v.vel.z * 0.6 + (rnd() - 0.5) * 60, 0.6, 0.5, 0.1, 6, 3.2, 1.2, 1, false, 0.6);
    if (S.escudo <= 0 && !S.fim) { S.escudo = 0; S.fim = S.perdeu = true; avisar('Nave perdida', 4); clarao.emitir(v.pos.x, v.pos.y, v.pos.z, 0, 0, 0, 0.8, 6, 60, 4, 2.4, 1.1, 1, false, 1); for (let i = 0; i < 60; i++) faisca.emitir(v.pos.x, v.pos.y, v.pos.z, (rnd() - 0.5) * 90, (rnd() - 0.5) * 90, (rnd() - 0.5) * 90, 1.4, 1.2, 0.2, 6, 2.6, 0.6, 1, false, 0.5); som.estouro(60, 1.6, 0.8); }
    else if (S.modo !== 'demo') avisar(S.corrida ? `Casco atingido. Escudo ${Math.round(S.escudo)}%` : 'Batida', 1.2);
  }
  function colidir() {
    for (const dz of [0]) for (const o of cint.perto(v.pos.z + dz)) { if (!o.vivo) continue; a.set(v.pos.x - o.x, v.pos.y - o.y, v.pos.z - o.z); const d = a.length(), R = o.r * 0.90 + 2.6; if (d < R) { const f = v.vel.length(); a.divideScalar(d || 1); const [x, y, z] = [a.x, a.y, a.z]; if (o.r < 5) explodir(o); bater(x, y, z, R - d, o.r < 5 ? f * 0.4 : f); } }
    const h = baterCargueiro(v.pos.x, v.pos.y, v.pos.z, 3.2); if (h) bater(h.x, h.y, 0, h.dentro, v.vel.length() * 0.6);
    const p = PORTAIS[S.prox]; if (p && S.modo !== 'demo') { b.copy(v.pos).sub(p); const d = b.dot(DIR[S.prox]); if (Math.abs(d) < 1.6) { b.addScaledVector(DIR[S.prox], -d); const l = b.length(); if (Math.abs(l - RAIO_PORTAL) < 2.6) { b.divideScalar(-l || 1); bater(b.x, b.y, b.z, 1.2, 40); } } }
  }
  function atualizar(dt, t) {
    S.tAviso -= dt; S.golpe -= dt; S.recarga -= dt; S.tCombo -= dt; S.semDano += dt; S.tremor = seguir(S.tremor, 0, 4, dt); if (!S.fim) S.t += dt; const e = entrada, solo = S.modo === 'demo' || (S.fim && !S.perdeu); if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 3;
    let c = solo ? piloto(v, S.prox, cint) : { x: e.x, y: e.y, turbo: e.tem('ShiftLeft', 'ShiftRight') || e.botaoPad(7) > 0.4, freia: e.tem('ControlLeft', 'KeyX') || e.botaoPad(6) > 0.4, giro: e.eixo(['KeyQ'], ['KeyE']) + e.eixoPad(2), tiro: e.tem('Space') || e.botaoPad(0) > 0.5 }; if (S.perdeu) c = { x: 0.5, y: -0.1, turbo: false, freia: true, giro: 2 };
    antes.copy(v.pos); const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) { v.passo(dt / n, c); colidir(); } if (c.tiro && S.recarga <= 0 && !S.perdeu) { S.recarga = 0.125; atirar(); } voarTiros(dt); if (S.semDano > 4 && !S.fim) S.escudo = Math.min(100, S.escudo + dt * 5); S.max = Math.max(S.max, v.vel.length()); S.turbo = seguir(S.turbo, c.turbo ? 1 : 0, 4, dt);
    if (S.prox < PORTAIS.length && !S.perdeu) { // atravessou o plano do aro?
      const p = PORTAIS[S.prox], d = DIR[S.prox], d0 = a.copy(antes).sub(p).dot(d), d1 = b.copy(v.pos).sub(p).dot(d); if (d0 <= 0 && d1 > 0) { const k = d0 / (d0 - d1 || 1); c3.copy(antes).lerp(v.pos, k).sub(p); const l = c3.length(); if (l < RAIO_PORTAL + (S.modo === 'demo' ? 40 : 0.5)) { S.prox++; const g = 500 + Math.round((1 - l / RAIO_PORTAL) * 300); if (S.modo !== 'demo') { S.pontos += g; som.portal(S.prox); } if (S.prox >= PORTAIS.length) { S.fim = true; if (S.corrida) { S.pontos += Math.max(0, Math.round((170 - S.t) * 60)) + Math.round(S.escudo * 15); avisar('Estação alcançada', 4); som.portal(10); } } else if (S.modo !== 'demo') { const x = PORTAIS[S.prox]; avisar(S.prox === 5 ? 'Entre no cargueiro partido' : S.prox === 7 ? 'Do outro lado. Continue' : l < 5 ? `No centro! +${g}` : `Portal ${S.prox} de ${PORTAIS.length}`, 1.5); } } else if (l < 260 && S.modo !== 'demo') avisar('Passou por fora. Dê a volta', 2.2); }
    }
    if (!solo && !S.fim && S.tAviso < 0 && S.modo !== 'demo') { const d = PORTAIS[S.prox] ? v.pos.distanceTo(PORTAIS[S.prox]) : 0; if (S.corrida && d > 1500) avisar('Muito longe do percurso. Siga a seta', 1.5); }

    nave.obj.position.copy(v.pos); nave.obj.quaternion.copy(v.q); nave.obj.visible = !S.perdeu || S.tFim < 0.15; nave.atualizar(t, S.perdeu ? 0 : v.forca); sol.target.position.copy(v.pos); sol.position.copy(v.pos).addScaledVector(SOL, 30);
    jatos.forEach((j, i) => { j.atualizar(a.set((i - 1) * MOTOR.x, i === 1 ? 0.16 : MOTOR.y, 6.2 + v.forca * 3).applyQuaternion(v.q).add(v.pos), camera, dt, !S.perdeu && v.forca > 0.3); j.u.uA.value = 0.15 + S.turbo * 0.6; });
    a.set(0, 0, 7).applyQuaternion(v.q).add(v.pos); jato.set(a.x, a.y, a.z, S.perdeu ? 0 : 0.3 + v.forca); for (const m of [cint.mat, ...est.mats]) m.uniforms.uJato.value.copy(jato); est.atualizar(t, S.prox); cam(dt); cint.atualizar(dt, t, camera); ceu.atualizar(t, camera); for (const p of [faisca, fumo, clarao]) p.atualizar(t, app);
    som.motor('nave', 44 + v.forca * 46, 0.05 + v.forca * 0.08, { harm: [1, 1.5, 2.02], corte: 7 }); som.sopro('jato', 260 + v.forca * 520, 0.03 + v.forca * 0.11, 0.5);
  }
  function cam(dt) {
    if (S.fim) S.tFim += dt; const salto = S.t < 0.05, solo = S.modo === 'demo'; let fov = 60 + S.turbo * 15;
    if (solo || S.fim) { const [az, el, D, fr, f] = S.fim && !solo ? [0.9 + S.tFim * 0.22, 0.2, 24, 0, 48] : CENAS(S.t % 38), g = v.psi + az; a.set(v.pos.x - Math.sin(g) * Math.cos(el) * D, v.pos.y + Math.sin(el) * D, v.pos.z + Math.cos(g) * Math.cos(el) * D); if (S.perdeu) { a.copy(camera.position); b.copy(v.pos); } else { camera.position.copy(a); b.copy(v.pos).addScaledVector(v.dir, fr); } camera.up.set(0, 1, 0); camera.lookAt(b); fov = f; }
    else { qCam.slerp(v.q, salto ? 1 : 1 - Math.exp(-(S.cam === 1 ? 16 : 5.2) * dt)); const [y, z] = S.cam === 1 ? [1.02, -2.2] : S.cam === 2 ? [6.5, 27] : [3.5, 15.5 + S.turbo * 2.5]; if (S.cam === 1) { a.set(0, y, z).applyQuaternion(v.q).add(v.pos); camera.quaternion.copy(v.q); fov = 72 + S.turbo * 10; } else { a.set(0, y, z).applyQuaternion(qCam).add(v.pos); a.addScaledVector(v.vel, -0.018); camera.quaternion.copy(qCam); } camera.position.copy(a); }
    if (S.tremor > 0.02) { const k = S.tremor * 0.5; camera.position.x += (rnd() - 0.5) * k; camera.position.y += (rnd() - 0.5) * k; } camera.fov = salto || solo ? fov : seguir(camera.fov, fov, 3.5, dt); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    fx.u.uBorrao.value = solo ? 0 : S.turbo * 0.05; a.copy(SOL).multiplyScalar(9000).add(camera.position).project(camera); const frente = b.set(0, 0, -1).applyQuaternion(camera.quaternion).dot(SOL) > 0.05; fx.u.uSol.value.set(frente ? a.x * 0.5 + 0.5 : 0.5, frente ? a.y * 0.5 + 0.5 : 1.6); fx.u.uRaios.value = frente && Math.abs(a.x) < 1.05 && Math.abs(a.y) < 1.05 ? 0.30 : 0;
  }
  fx.u.uBloom.value = 0.34; fx.u.uExp.value = 0.95; fx.u.uSat.value = 1.10; fx.u.uContraste.value = 1.08; fx.u.uVinheta.value = 0.26; fx.u.uSombra.value.set(0.004, 0.005, 0.012); app.pos.prefiltro.uniforms.corte.value = 1.5; fx.u.uGrao.value = 0.016;
  return { comecar, atualizar, S, voo: v, cinturao: cint, get rumo() { return v.psi; }, get fim() { return S.fim && S.tFim > (S.modo === 'demo' ? 3 : 4.5); },
    hud() { const p = PORTAIS[Math.min(S.prox, PORTAIS.length - 1)]; a.copy(p).sub(camera.position).applyQuaternion(qInv.copy(camera.quaternion).invert()); const ang = Math.atan2(a.x, a.y), k = Math.tan(camera.getEffectiveFOV() * Math.PI / 360), sx = a.z < 0 ? a.x / -a.z / k / camera.aspect : 2, sy = a.z < 0 ? a.y / -a.z / k : 2, tela = Math.abs(sx) < 0.86 && Math.abs(sy) < 0.8; b.copy(v.dir).multiplyScalar(420).add(v.pos).project(camera);
      return { vel: Math.round(v.vel.length() * 10), escudo: S.escudo, portal: S.corrida ? `Portal ${Math.min(S.prox, PORTAIS.length)}/${PORTAIS.length}` : S.modo === 'demo' ? 'Piloto automático' : 'Voo livre', tempo: tempo(S.t), pontos: S.pontos, aviso: S.tAviso > 0 ? S.aviso : '', dist: Math.round(v.pos.distanceTo(p)), seta: ang, tela, mx: b.x * 50, my: -b.y * 50, mira: S.modo !== 'demo' && !S.fim && b.z < 1 && S.cam !== 2, prox: S.prox, rumo: v.psi, pos: v.pos, corrida: S.corrida }; },
    resultado: () => ({ titulo: S.perdeu ? 'Nave perdida' : 'Estação alcançada', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t)], ['Portais', `${S.prox}/${PORTAIS.length}`], ['Rochas destruídas', String(S.rochas)], ['Velocidade máxima', `${Math.round(S.max * 10)} m/s`], ['Batidas', String(S.batidas)]] }) };
}
const qInv = new T.Quaternion();

export default {
  id: 'orbita', titulo: 'Cinturão', camera: { fov: 60, perto: 0.5, longe: 22000 }, criar, modos: [['jogar', 'Correr até a estação'], ['passeio', 'Voo livre']],
  resumo: 'Uma nave no meio dos asteroides. No espaço nada freia sozinho: vire antes da rocha.',
  controles: [['A D ou ← →', 'virar'], ['W S ou ↑ ↓', 'subir e descer o nariz'], ['Shift', 'turbo'], ['Espaço', 'canhões'], ['Ctrl ou X', 'frear'], ['Q E', 'girar a nave'], ['C', 'trocar de câmera']],
  mapa, pad: { 3: 'KeyC' }, toque,
  hudHTML: `<div class="h-topo-e"><b data-h="portal"></b><span data-h="tempo"></span></div><div class="h-topo-d"><b data-h="pontos"></b></div><div class="h-aviso" data-h="aviso"></div><div class="h-mira" data-h="mira"></div>
    <div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas><div class="h-casco"><small>ESCUDO <span data-h="pct"></span></small><i class="barra larga"><i data-h="escudo"></i></i></div>
    <div class="h-baixo-d"><b data-h="vel"></b><small>m/s</small></div>`,
  pintar(h, d) { h('portal', d.portal); h('tempo', d.corrida ? d.tempo : ''); h('pontos', d.pontos ? d.pontos.toLocaleString('pt-BR') : ''); h('aviso', d.aviso); h('dist', `${d.dist} m`); h('vel', d.vel); h('pct', `${Math.round(d.escudo)}%`); h.estilo('escudo', 'width', `${Math.round(d.escudo)}%`); h.raiz('fraca', d.escudo < 30 ? 1 : 0); h.estilo('alvo', 'display', d.corrida ? '' : 'none'); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(2)}rad)`); h.estilo('seta', 'visibility', d.tela ? 'hidden' : 'visible'); h.estilo('mira', 'display', d.mira ? '' : 'none'); h.estilo('mira', 'transform', `translate(${d.mx.toFixed(1)}vw, ${d.my.toFixed(1)}vh)`); h.mapa?.(d); },
};

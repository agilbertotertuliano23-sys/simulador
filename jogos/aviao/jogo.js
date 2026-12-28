// A Fenda: atravessar um vão mais estreito que as asas, voando de faca.
import * as T from 'three';
import { criarAmbiente, criarCeu, reflexo } from '../../nucleo/ambiente.js';
import { Particulas, Rastro } from '../../nucleo/particulas.js';
import { limitar, seguir, suave, tempo } from '../../nucleo/util.js';
import { criarAviao, PONTOS } from './avioneta.js';
import { criarCanion, FENDA, meio } from './canion.js';
import { Voo } from './voo.js';
import toque from './toque.js';

const PARTIDAS = [{ p: 0, y: 66 }, { p: 1150, y: 70 }, { p: 2150, y: 78 }];
const NIVEL_FENDA = 92;

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, amb = criarAmbiente(app.ruido);
  amb.uSolDir.value.set(0.42, 0.34, -0.84).normalize();
  amb.uSolCor.value.setRGB(1.0, 0.66, 0.32); amb.uZenite.value.setRGB(0.34, 0.33, 0.44); amb.uHorizonte.value.setRGB(0.95, 0.68, 0.38);
  amb.uNevoaCor.value.setRGB(0.80, 0.58, 0.46); amb.uNevoaDens.value = 0.00042; amb.uNevoaAlt.value = 900;
  amb.uAmbCeu.value.setRGB(0.30, 0.29, 0.44); amb.uAmbChao.value.setRGB(0.22, 0.16, 0.17); amb.uNuvens.value = 0.36;
  amb.uNuvemLuz.value.setRGB(1.05, 0.78, 0.50); amb.uNuvemSombra.value.setRGB(0.55, 0.40, 0.38);
  fx.u.uSat.value = 1.22; fx.u.uSombra.value.set(0.022, 0.014, 0.045); fx.u.uLuz.value.set(1, 0.985, 0.94); fx.u.uBloom.value = 0.42; fx.u.uVinheta.value = 0.36;
  const ceu = criarCeu(amb); cena.add(ceu);
  const env = reflexo(app.r, [criarCeu(amb), new T.Mesh(new T.CircleGeometry(60, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), new T.MeshBasicMaterial({ color: 0x4a4660 }))]);
  const mundo = criarCanion(app, amb); cena.add(mundo.cena);
  const aviao = criarAviao(env); cena.add(aviao);
  const sol = new T.DirectionalLight(0xffc98c, 4), hemi = new T.HemisphereLight(0x8f9ad0, 0x5a4a50, 0.9); cena.add(sol, sol.target, hemi);
  const neve = new Particulas(500), fogo = new Particulas(700, { tipo: 'fumaca', campo: app.ruido.campo }); cena.add(neve.obj, fogo.obj);
  const pontas = [-1, 1].map(() => new Rastro(46, 0.07, 0xfff2e0, { alfa: 0.4 })); pontas.forEach((r) => cena.add(r.obj));
  const cacos = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(new T.TetrahedronGeometry(0.35 + (i % 4) * 0.2), new T.MeshStandardMaterial({ color: i % 5 ? 0xb80a14 : 0x222326, envMap: env, roughness: 0.5 })); m.visible = false; m.userData.v = new T.Vector3(); cena.add(m); return m; });

  const voo = new Voo(), S = {}, v = new T.Vector3(), d = new T.Vector3(), alvoCam = new T.Vector3(), dirCam = new T.Vector3(0, 0, -1), folga = {};
  let sorte = 1; const rnd = () => (sorte = (sorte * 16807) % 2147483647) / 2147483647;

  function partir(i, demo) {
    const b = PARTIDAS[i]; voo.reiniciar(meio(b.p), b.y, -b.p); if (!demo && voo.realista) voo.vel.set(0, 0, -78);
    S.morto = 0; S.fluidez = 1; dirCam.set(0, 0, -1); camera.position.set(voo.pos.x, voo.pos.y + 3, voo.pos.z + 13);
    aviao.visible = true; cacos.forEach((c) => { c.visible = false; }); pontas.forEach((r) => r.limpar());
  }
  let querReal = false; // o piloto automático só sabe voar assistido; a escolha vale para quem joga
  function comecar(modo) {
    voo.realista = modo !== 'demo' && querReal;
    Object.assign(S, { modo, t: 0, pontos: 0, raspao: 0, sequencia: 0, margem: 99, quedas: 0, ponto: 0, passou: false, tPassou: 0, fim: false, gMax: 1, aviso: '', tAviso: 0 });
    app.ritmo = 1; partir(0, modo === 'demo');
  }
  function avisar(txt, dur = 2) { S.aviso = txt; S.tAviso = dur; }

  /** Piloto automático: mira o meio do vão à frente e entra de faca na fenda. */
  function piloto() {
    const p = -voo.pos.z, V = voo.V, olha = p > 2500 ? 45 : 85, y = suave(1500, 2600, p) * (NIVEL_FENDA - 66) + 66;
    const [e, dd] = p + olha < 2866 ? mundo.vao(p + olha, voo.pos.y) : [voo.pos.x - 5, voo.pos.x + 5], xa = p > 2866 ? voo.pos.x + 20 : (e + dd) / 2 + Math.sin(S.t * 0.9) * Math.min(6, (dd - e) * 0.08);
    const psi = Math.atan2(xa - voo.pos.x, olha), faca = p > FENDA.entra - 42 - V * 0.25 && p < FENDA.sai + 26;
    return { x: limitar((psi - voo.psi) * (faca ? 5 : 3.2), -0.8, 0.8), y: limitar((y - voo.pos.y) * 0.03, -0.6, 0.6), faca, turbo: false, freio: false };
  }
  function humano() {
    const inv = S.inverter ? -1 : 1;
    if (entrada.apertou('KeyT')) { querReal = voo.realista = !voo.realista; if (voo.realista) voo.vel.set(Math.sin(voo.psi) * voo.V, 0, -Math.cos(voo.psi) * voo.V); avisar(voo.realista ? 'Voo realista: o avião não nivela sozinho' : 'Voo assistido'); }
    if (entrada.apertou('KeyI')) { S.inverter = !S.inverter; avisar(S.inverter ? 'Manche invertido' : 'Manche normal'); }
    return { x: entrada.x, y: entrada.y * inv, leme: entrada.eixo(['KeyQ'], ['KeyE']), faca: entrada.tem('Space') || entrada.botaoPad(0) > 0.5, turbo: entrada.tem('ShiftLeft', 'ShiftRight') || entrada.botaoPad(7) > 0.4, freio: entrada.tem('ControlLeft', 'KeyX') || entrada.botaoPad(6) > 0.4 };
  }

  function bater() {
    S.morto = 1e-3; S.quedas++; S.sequencia = 0; S.raspao = 0; aviao.visible = false; som.estouro(120, 1.2, 0.7);
    for (let i = 0; i < 46; i++) fogo.emitir(voo.pos.x, voo.pos.y, voo.pos.z, (rnd() - 0.5) * 34, (rnd() - 0.2) * 26, (rnd() - 0.7) * 34, 1 + rnd() * 1.6, 1.5, 7 + rnd() * 6, i < 24 ? 5 : 0.12, i < 24 ? 1.7 : 0.11, i < 24 ? 0.25 : 0.12, 0.85, false, 2.2);
    cacos.forEach((c) => { c.visible = true; c.position.copy(voo.pos); c.userData.v.set((rnd() - 0.5) * 40, rnd() * 22, -voo.V * 0.35 + (rnd() - 0.5) * 30); });
    avisar(-voo.pos.z > 2650 ? 'A asa pegou na fenda. Gire 90° antes de entrar.' : 'Bateu na rocha', 2.4);
  }
  function colidir() {
    let menor = 99;
    for (const [x, y, z] of PONTOS) { v.set(x, y, z).applyQuaternion(voo.q).add(voo.pos); mundo.folga(v.x, v.y, v.z, folga); if (folga.dentro) return -1; if (folga.dist < menor) menor = folga.dist; }
    return menor;
  }

  function atualizar(dt, t) {
    S.t += S.fim ? 0 : dt; S.tAviso -= dt; amb.uTempo.value = t;
    const p = -voo.pos.z;
    if (S.morto) {
      S.morto += dt; cacos.forEach((c) => { c.userData.v.y -= 9.8 * dt; c.position.addScaledVector(c.userData.v, dt); c.rotation.x += dt * 7; c.rotation.y += dt * 5; });
      if (S.morto > 1.9) partir(S.ponto, false);
    } else {
      const c = S.modo === 'demo' || S.passou && S.tPassou > 16 ? piloto() : humano(), n = Math.max(1, Math.ceil(dt * 120));
      S.cmd = c; for (let i = 0; i < n; i++) voo.passo(dt / n, c);
      if (p > 2868) voo.pos.y = Math.max(voo.pos.y, 30);
      if (voo.pos.y > 330) voo.pos.y = 330;
      const m = p < 2900 ? colidir() : 99;
      if (m < 0 && S.modo !== 'intocavel') { S.batidaEm = Math.round(p); if (S.modo === 'demo') S.batidasDemo = (S.batidasDemo || 0) + 1; else bater(); }
      else if (!S.passou && p > 40) {
        if (m < 7) { S.raspao += dt; S.pontos += dt * (7 - m) * 90 * (1 + S.sequencia); if (S.raspao > 0.6) { S.sequencia = Math.min(9, S.sequencia + 1); S.raspao = 0; som.bip(500 + S.sequencia * 70, 0.1, 0.1, 'triangle'); } }
        else if (m > 16) S.sequencia = 0;
      }
      if (p > FENDA.entra && p < FENDA.sai) S.margem = Math.min(S.margem, m);
      S.gMax = Math.max(S.gMax, voo.g); S.m = m;
      PARTIDAS.forEach((b, i) => { if (p > b.p && i > S.ponto) { S.ponto = i; avisar('Ponto de retorno ' + i); som.bip(700, 0.15, 0.12); } });
      if (!S.passou && p > 2875) { S.passou = true; S.tempoFenda = S.t; S.pontos += 5000 + Math.max(0, 1500 - S.quedas * 500); som.portal(8); som.portal(4); avisar('Você passou', 3); fx.u.uFlash.value.set(1.6, 1.25, 0.85, 0.5); }
      if (S.passou) { S.tPassou += dt; if (S.tPassou > 12 && S.modo !== 'demo') S.fim = true; if (S.tPassou > 9 && S.modo === 'demo') S.fim = true; }
      else if (S.tAviso < 0 && p > 2180 && p < FENDA.entra && !voo.faca && S.modo !== 'demo') avisar(`Segure ${entrada.dedo ? 'Faca' : 'ESPAÇO'} para passar com a asa em pé`, 0.3);
    }
    // câmera lenta ao cruzar a fenda
    app.ritmo = seguir(app.ritmo, p > FENDA.entra - 30 && p < FENDA.sai + 10 && !S.morto ? 0.42 : 1, 6, dt / Math.max(app.ritmo, 0.2));
    const fundo = suave(1300, 2600, p) * (1 - suave(2850, 2890, p)), fora = suave(2850, 2900, p);
    aviao.position.copy(voo.pos); aviao.quaternion.copy(voo.q);
    const h = aviao.userData, giro = limitar(Math.atan2(Math.sin(voo.phi - (S.phiAntes ?? voo.phi)), Math.cos(voo.phi - (S.phiAntes ?? voo.phi))) / Math.max(dt, 1e-3) / 3, -1, 1), cm = S.cmd || { y: 0, leme: 0 }; S.phiAntes = voo.phi;
    h.leme.set(seguir(h.leme.x, giro * 0.42, 14, dt), seguir(h.leme.y, (cm.y || 0) * 0.40, 14, dt), seguir(h.leme.z, (cm.leme || 0) * 0.40, 14, dt)); h.helice.rotation.z -= dt * 60; h.disco.material.uniforms.uR.value = t * 9;
    const luz = p < 2870 ? mundo.faixa.sol(voo.pos.x, voo.pos.y + 2, voo.pos.z, amb.uSolDir.value) : 1; S.luz = seguir(S.luz ?? 1, luz, 4, dt);
    sol.position.copy(voo.pos).addScaledVector(amb.uSolDir.value, 50); sol.target.position.copy(voo.pos); sol.intensity = 0.5 + S.luz * (5.5 - fora * 3.2);
    hemi.intensity = 2.6 - fundo * 1.3 + fora * 0.6; aviao.traverse((o) => { if (o.material?.envMapIntensity !== undefined) { o.userData.e ??= o.material.envMapIntensity; o.material.envMapIntensity = o.userData.e * (0.75 - fundo * 0.45 + fora * 0.35); } });
    fx.u.uExp.value = seguir(fx.u.uExp.value, 1.0 + fundo * 0.22 - fora * 0.08, 2, dt);
    amb.uNevoaCor.value.setRGB(0.62 - fundo * 0.52 + fora * 0.28, 0.41 - fundo * 0.31 + fora * 0.15, 0.31 - fundo * 0.02 + fora * 0.10);
    amb.uAmbCeu.value.setRGB(0.30 - fundo * 0.14, 0.29 - fundo * 0.06, 0.40 + fundo * 0.16); amb.uHorizonte.value.setRGB(0.97 + fundo * 1.5, 0.64 + fundo * 1.0, 0.39 + fundo * 0.55); amb.uNevoaDens.value = 0.00046 - fora * 0.00034;
    mundo.atualizar(voo.pos, camera);
    // câmera
    d.copy(voo.vel).normalize(); dirCam.lerp(d, 1 - Math.exp(-5.5 * dt)).normalize();
    const dist = 9.4 + voo.acel * 1.5; alvoCam.copy(voo.pos).addScaledVector(dirCam, -dist); alvoCam.y += 2.7;
    if (S.morto) alvoCam.copy(camera.position);
    camera.position.lerp(alvoCam, 1 - Math.exp(-16 * dt));
    if (p < 2870) { mundo.faixa.consulta(camera.position.x, camera.position.y, camera.position.z, folga); if (folga.dist < 1.2) { const e = 1.2 - folga.dist; camera.position.x += folga.nx * e; camera.position.y += folga.ny * e; } }
    v.copy(voo.pos).addScaledVector(dirCam, 26); v.y += 1.4; camera.up.set(Math.sin(-voo.phi * 0.10 * (1 - voo.faca)), 1, 0).normalize(); camera.up.x *= -1; camera.lookAt(v);
    camera.fov = seguir(camera.fov, 50 + voo.acel * 9, 3, dt); camera.updateProjectionMatrix();
    v.copy(voo.pos).addScaledVector(dirCam, 200).project(camera); fx.u.uCentro.value.set(limitar(v.x * 0.5 + 0.5, 0.2, 0.8), limitar(v.y * 0.5 + 0.5, 0.2, 0.8));
    fx.u.uBorrao.value = S.morto ? 0 : (0.022 + voo.acel * 0.055) * (0.35 + 0.65 * app.ritmo) * (1 - fora * 0.7);
    v.copy(amb.uSolDir.value).multiplyScalar(5000).add(camera.position).project(camera); fx.u.uSol.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); fx.u.uRaios.value = 0.12 + fundo * 0.34;
    fx.u.uFlash.value.w = seguir(fx.u.uFlash.value.w, 0, 2.2, dt);
    // neve ao vento, vapor nas pontas
    if (rnd() < dt * 70 && p < 2850) { v.copy(camera.position).addScaledVector(dirCam, 14 + rnd() * 60); neve.emitir(v.x + (rnd() - 0.5) * 50, v.y + (rnd() - 0.4) * 26, v.z, 3 + rnd() * 4, -1.5, 2, 1.6, 0.07, 0.07, 1, 0.9, 0.82, 0.8, false, 0.2); }
    neve.atualizar(t, app); fogo.atualizar(t, app);
    pontas.forEach((r, i) => { v.set(i ? 4 : -4, 0.05, 0.2).applyQuaternion(voo.q).add(voo.pos); r.u.uA.value = limitar((voo.g - 1.5) * 0.4 + voo.faca * 0.35, 0, 0.5); r.atualizar(v, camera, dt, !S.morto); });
    som.motor('helice', 62 + voo.acel * 52 + voo.V * 0.25, S.morto ? 0 : 0.16, { harm: [1, 1.5, 2.02, 3], corte: 9 }); som.sopro('vento', 420 + voo.V * 7, 0.05 + voo.V * 0.0009 + Math.max(0, 6 - (S.m ?? 9)) * 0.02);
  }

  return { comecar, atualizar, S, voo, mundo,
    get fim() { return S.fim; },
    hud: () => ({ vel: Math.round(voo.V * 3.6), alt: Math.max(0, Math.round(voo.pos.y)), g: voo.g.toFixed(1), rol: voo.phi, fenda: Math.max(0, Math.round(FENDA.entra + voo.pos.z)), pontos: Math.round(S.pontos), seq: S.sequencia, aviso: S.tAviso > 0 ? S.aviso : '', tempo: tempo(S.t), estol: voo.realista && voo.estol, modo: voo.realista ? 'REALISTA' : 'ASSISTIDO' }),
    resultado: () => ({ titulo: S.quedas ? 'Fenda atravessada' : 'Passagem perfeita', recorde: Math.round(S.pontos), linhas: [['Pontos', Math.round(S.pontos).toLocaleString('pt-BR')], ['Tempo até a fenda', tempo(S.tempoFenda || S.t)], ['Menor folga na fenda', S.margem < 90 ? S.margem.toFixed(2).replace('.', ',') + ' m' : '—'], ['Força máxima', S.gMax.toFixed(1).replace('.', ',') + ' g'], ['Quedas', String(S.quedas)]] }) };
}

export default {
  id: 'aviao', titulo: 'A Fenda', camera: { fov: 56, perto: 0.4, longe: 16000 }, criar,
  resumo: 'Desça um cânion nevado a 270 km/h e atravesse um vão mais estreito que as asas.',
  controles: [['A D ou ← →', 'inclinar e virar'], ['W S ou ↑ ↓', 'subir e descer'], ['Espaço', 'voar de faca (90°)'], ['Shift', 'potência máxima'], ['X', 'reduzir'], ['T', 'assistido ou realista'], ['I', 'inverter o manche'], ['Q E', 'leme (realista)']],
  toque,
  hudHTML: `<div class="h-topo-e"><b data-h="modo"></b><span data-h="tempo"></span></div><div class="h-topo-d"><b data-h="pontos"></b><span data-h="seq"></span></div>
    <div class="h-aviso" data-h="aviso"></div><div class="h-horizonte"><i data-h="rol"></i></div>
    <div class="h-baixo-e"><small>FENDA</small><b data-h="fenda"></b><small>m</small></div><div class="h-baixo-d"><span><small>ALT</small> <em data-h="alt"></em> m &nbsp; <em data-h="g"></em> g</span><b data-h="vel"></b><small>km/h</small></div>`,
  pintar(h, d) { h('modo', d.modo); h('tempo', d.tempo); h('pontos', d.pontos.toLocaleString('pt-BR')); h('seq', d.seq ? `rasante ×${d.seq + 1}` : ''); h('aviso', d.estol ? 'ESTOL' : d.aviso); h('fenda', d.fenda.toLocaleString('pt-BR')); h('alt', d.alt); h('g', d.g.replace('.', ',')); h('vel', d.vel); h.estilo('rol', 'transform', `rotate(${(-d.rol).toFixed(3)}rad)`); },
};

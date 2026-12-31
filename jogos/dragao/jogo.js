// Dragão: acenda com fogo as dez piras do vale antes que o sol se ponha. Rente à água o fôlego volta mais rápido.
import * as T from 'three';
import { criarAmbiente, criarCeu } from '../../nucleo/ambiente.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, mistura, seguir, suave, tempo } from '../../nucleo/util.js';
import { sorteio } from '../../nucleo/ruido.js';
import { criarVale, ARCOS, dentro } from './vale.js';
import { criarDragao } from './dragao.js';
import { Voo, piloto } from './voo.js';
import { mapa } from './mapa.js';
import toque from './toque.js';

const LIMITE = 270, SOL = new T.Vector3(-0.52, 0.50, -0.70).normalize();
// três horas do dia: [sol, zênite, horizonte, névoa, céu ambiente, chão ambiente, nuvem clara, nuvem escura, exposição]
const HORAS = [
  [[1.0, 0.90, 0.74], [0.045, 0.19, 0.50], [0.56, 0.72, 0.80], [0.66, 0.77, 0.80], [0.36, 0.50, 0.62], [0.17, 0.18, 0.13], [1.05, 1.02, 0.97], [0.52, 0.60, 0.68], 0.92],
  [[1.05, 0.56, 0.26], [0.10, 0.17, 0.38], [1.0, 0.56, 0.30], [0.80, 0.50, 0.34], [0.32, 0.31, 0.40], [0.15, 0.11, 0.09], [1.3, 0.70, 0.42], [0.44, 0.32, 0.38], 0.98],
  [[0.10, 0.08, 0.13], [0.012, 0.022, 0.070], [0.14, 0.13, 0.22], [0.085, 0.095, 0.16], [0.055, 0.070, 0.13], [0.020, 0.022, 0.035], [0.16, 0.13, 0.20], [0.040, 0.045, 0.085], 1.15],
];
async function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, amb = criarAmbiente(app.ruido); amb.uSolDir.value.copy(SOL); amb.uNevoaAlt.value = 330; amb.uNevoaDens.value = 0.00086; amb.uNuvens.value = 0.52; amb.uClarao = { value: 0.85 };
  cena.add(criarCeu(amb, { extra: 'vec3 ceuExtra(vec3 d,vec3 c){ float m=max(dot(d,uSolDir),0.); return c+uSolCor*(pow(m,900.)*1.4+pow(m,14.)*.22+pow(m,5.)*uClarao*.34); }' }));
  const vale = criarVale(amb, SOL, app), dragao = criarDragao(amb, vale.u, app.r), voo = new Voo(vale); cena.add(vale.obj, dragao.obj);
  const chama = new Particulas(1400, { tipo: 'fogo', campo: app.ruido.campo }), fumo = new Particulas(500, { tipo: 'fumaca', campo: app.ruido.campo }), bruma = new Particulas(420, { tipo: 'fumaca', campo: app.ruido.campo }), gota = new Particulas(500); for (const p of [bruma, fumo, gota, chama]) cena.add(p.obj);
  const S = {}, rnd = sorteio(4), r1 = () => rnd() * 2 - 1, v = new T.Vector3(), w = new T.Vector3(), dir = new T.Vector3(), boca = new T.Vector3(), camP = new T.Vector3(), alvoC = new T.Vector3(), c0 = new T.Color(), c1 = new T.Color();
  const avisar = (t, d = 2) => { S.aviso = t; S.tAviso = d; }, ganhar = (t, d = 1.4) => { S.ganho = t; S.tGanho = d; };

  function hora(f) {
    const k = f < 0.62 ? 0 : 1, a = HORAS[k], b = HORAS[k + 1], t = k ? suave(0.62, 1.0, f) : suave(0.18, 0.62, f); [amb.uSolCor, amb.uZenite, amb.uHorizonte, amb.uNevoaCor, amb.uAmbCeu, amb.uAmbChao, amb.uNuvemLuz, amb.uNuvemSombra].forEach((u, i) => u.value.copy(c0.setRGB(...a[i])).lerp(c1.setRGB(...b[i]), t)); fx.u.uExp.value = mistura(a[8], b[8], t); amb.uClarao.value = 0.85 * (1 - suave(0.6, 1, f));
  }
  function comecar(modo) {
    Object.assign(S, { modo, t: 0, demo: modo === 'demo', livre: modo === 'livre', f: 0, acesas: 0, vida: 1, folego: 1, pontos: 0, rasante: 0, somaR: 0, fim: false, tFim: 0, venceu: false, aviso: '', tAviso: 0, ganho: '', tGanho: 0, cam: 0, treme: 0, arcos: ARCOS.map(() => 0), maior: 0, dist: 0, zAnt: 0, pronta: false, tDemo: 0 });
    voo.reiniciar(modo === 'demo' ? 1460 : 1480); for (const p of vale.piras) { p.acesa = 0; p.calor = 0; } if (S.demo) { voo.v = 46; voo.pos.y = 40; } hora(0); for (const p of [chama, fumo, bruma, gota]) p.limpar(); app.ritmo = 1; if (modo === 'jogar') avisar('Acenda as dez piras antes do pôr do sol', 4);
  }
  const proxima = () => { let m = null, d = 1e9; for (const p of vale.piras) if (!p.acesa) { const q = Math.hypot(p.x - voo.pos.x, p.z - voo.pos.z) * (S.demo ? 1 : 1); if (q < d) { d = q; m = p; } } return m; };

  function atualizar(dt, t, real) {
    amb.uTempo.value = t; S.tAviso -= dt; S.tGanho -= dt; const e = entrada; if (!S.fim) S.t += dt; const alvo = proxima(); let c;
    if (S.demo) { S.tDemo += dt; c = piloto(voo, alvo, 1); if (S.tDemo > 21 && S.tDemo < 23.4) c = { ...c, mergulho: voo.pos.y > voo.chao + 60 ? 1 : 0 }; } else if (S.fim) { c = piloto(voo, null, 0); c.fogo = 0; }
    else { const y = limitar(e.y, -1, 1) * (S.inverter ? -1 : 1); c = { x: e.x, y, asas: e.tem('Space') || e.botaoPad(0) > 0.5 ? 1 : 0, mergulho: e.tem('ShiftLeft', 'ShiftRight') || e.botaoPad(1) > 0.5 ? 1 : 0, fogo: e.tem('KeyF') || e.botaoPad(7) > 0.4 || e.botaoPad(2) > 0.5 ? 1 : 0 }; if (e.apertou('KeyI')) { S.inverter = !S.inverter; avisar(S.inverter ? 'Voo invertido' : 'Voo normal'); } if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 3;
      const fora = dentro(voo.pos.x, voo.pos.z); if (fora > 0) { const psi = Math.atan2(-voo.pos.x, voo.pos.z), q = Math.atan2(Math.sin(psi - voo.psi), Math.cos(psi - voo.psi)); c.x = limitar(c.x + limitar(q * 1.5, -1, 1) * Math.min(1.6, fora / 70), -1, 1); if (S.tAviso <= 0) avisar('Volte para o vale', 1); } }
    let tranco = 0; const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) tranco = Math.max(tranco, voo.passo(dt / n, c)); S.dist += voo.v * dt; S.maior = Math.max(S.maior, voo.v);
    if (tranco > 5) { S.vida = Math.max(0, S.vida - Math.min(0.5, tranco * 0.012)); S.treme = 1; som.estouro(120, 0.5, 0.5); e.vibrar?.(0.8, 0.6, 220); if (!S.demo && !S.fim) avisar(S.vida <= 0 ? 'O dragão caiu' : 'Batida', 1.2); if (S.vida <= 0 && !S.demo && !S.fim) acabar(false); }
    S.vida = Math.min(1, S.vida + dt * 0.012);

    // fogo: gasta fôlego; rente à água ele volta quatro vezes mais rápido
    const alt = voo.pos.y - Math.max(0, voo.chao), sobreAgua = voo.chao < -1 && alt < 9; if (c.fogo && S.folego > (S.sopra ? 0.01 : 0.15)) { S.sopra = true; S.folego = Math.max(0, S.folego - dt * 0.20); } else { S.sopra = false; S.folego = Math.min(1, S.folego + dt * (sobreAgua ? 0.40 : 0.10)); } voo.fogo = S.sopra ? 1 : 0;
    if (sobreAgua && !S.fim) { S.rasante += dt; S.somaR += voo.v * dt; if (S.rasante > 2) { S.pontos += Math.round(voo.v * dt * 1.5); if (!S.demo) ganhar(`Rasante ${Math.round(S.rasante * voo.v)} m`, 0.3); } } else S.rasante = 0;
    dir.set(Math.sin(voo.psi) * Math.cos(voo.teta - 0.10), Math.sin(voo.teta - 0.10), -Math.cos(voo.psi) * Math.cos(voo.teta - 0.10)); dragao.obj.position.copy(voo.pos); dragao.obj.rotation.set(voo.teta, -voo.psi, -voo.rolo); const bateu = dragao.atualizar(dt, t, voo); dragao.obj.updateMatrixWorld(true); boca.set(dragao.u.uPesc.value.x, 0.85 + dragao.u.uPesc.value.y, -11).applyMatrix4(dragao.obj.matrixWorld); if (bateu) { som.estouro(70, 0.35, 0.16 * voo.bate); }
    if (S.sopra) soprar(dt); acender(dt);
    // arcos
    ARCOS.forEach((a, i) => { if (!S.arcos[i] && (S.zAnt - a.z) * (voo.pos.z - a.z) <= 0 && Math.abs(voo.pos.x - a.x) < a.vao && voo.pos.y < a.alt && S.t > 0.3) { S.arcos[i] = 1; if (!S.fim) { S.pontos += 600; ganhar('+600 Pelo arco'); som.bip(660, 0.3, 0.14, 'triangle', 990); } } }); S.zAnt = voo.pos.z;
    if (!S.fim && !S.livre && !S.demo) { S.f = S.t / LIMITE; if (S.t >= LIMITE) acabar(false); } else if (S.livre) S.f = 0.5 - 0.5 * Math.cos(S.t / 95); else if (S.demo) S.f = suave(8, 62, S.t) * 0.72; hora(S.f); if (S.fim) S.tFim += dt;
    efeitos(dt, t); cam(dt, t); vale.mar.u.uMarola.value.set(voo.pos.x - dir.x * 4, voo.pos.z - dir.z * 4, 0, sobreAgua ? suave(9, 3, alt) * Math.max(voo.agua, 0.35) : 0); vale.mar.atualizar(t, camera); for (const p of [chama, fumo, bruma, gota]) p.atualizar(t, app);
    // as duas luzes mais importantes: o sopro e a pira acesa mais próxima da câmera
    const L = vale.u.uLume.value; if (S.sopra) L[0].set(boca.x + dir.x * 16, boca.y + dir.y * 16, boca.z + dir.z * 16, 2.2 + Math.sin(t * 31) * 0.4); else L[0].w = seguir(L[0].w, 0, 8, dt); let m = null, dm = 1e9; for (const p of vale.piras) if (p.acesa) { const d = camera.position.distanceTo(v.set(p.x, p.y, p.z)); if (d < dm) { dm = d; m = p; } } if (m) L[1].set(m.x, m.y + 3, m.z, (1.5 + Math.sin(t * 17) * 0.2) * m.acesa); else L[1].w = 0;
    som.sopro('vento', 260 + voo.v * 9, 0.03 + suave(20, 95, voo.v) * 0.16); som.sopro('fogo', 520, S.sopra ? 0.26 : 0, 0.5); let q = 1e9; for (const a of vale.quedas) q = Math.min(q, Math.hypot(a.x - voo.pos.x, a.z - voo.pos.z)); som.sopro('cascata', 900, 0.16 / (1 + (q / 130) ** 2), 0.4);
  }
  function soprar(dt) { const m = Math.floor(dt * 300 + rnd()); for (let i = 0; i < m; i++) { const k = 46 + rnd() * 26, a = 0.075; chama.emitir(boca.x + dir.x * rnd() * 2, boca.y + dir.y * rnd() * 2, boca.z + dir.z * rnd() * 2, dir.x * (voo.v + k) + r1() * k * a, dir.y * (voo.v + k) + r1() * k * a, dir.z * (voo.v + k) + r1() * k * a, 0.65 + rnd() * 0.65, 0.7, 9.5, 2.9, 2.1 + rnd() * 0.5, 1.9, 0.15, false, 0.9); } if (rnd() < dt * 26) fumo.emitir(boca.x + dir.x * 34, boca.y + dir.y * 34 + 2, boca.z + dir.z * 34, dir.x * voo.v * 0.5, 3, dir.z * voo.v * 0.5, 1.8, 3, 9, 0.05, 0.045, 0.04, 0.35, false, 0.7); }
  function acender(dt) {
    for (const p of vale.piras) {
      v.set(p.x - boca.x, p.y - boca.y, p.z - boca.z); const d = v.length(), no = S.sopra && d < 86 && (d < 16 || v.dot(dir) / d > 0.90); if (!p.acesa) { p.calor = Math.max(0, p.calor + (no ? dt : -dt * 0.4)); if (p.calor > 0.22) { p.acesa = 0.01; if (!S.fim) { S.acesas++; S.pontos += 1000; ganhar(`${S.acesas} de 10`, 2); som.portal(S.acesas); som.estouro(90, 0.9, 0.5); if (S.acesas === 10 && !S.demo && !S.livre) acabar(true); } for (let i = 0; i < 70; i++) chama.emitir(p.x + r1() * 2, p.y, p.z + r1() * 2, r1() * 9, 6 + rnd() * 20, r1() * 9, 0.8 + rnd() * 0.9, 2.4, 5.5, 2.4, 2.1, 1.9, 0.30, false, 1.4); } }
      else { p.acesa = Math.min(1, p.acesa + dt * 1.5); const dc = camera.position.distanceTo(w.set(p.x, p.y, p.z)); if (dc < 1100 && rnd() < dt * (dc < 350 ? 34 : 13)) chama.emitir(p.x + r1() * 1.8, p.y - 0.4, p.z + r1() * 1.8, r1() * 1.2, 6 + rnd() * 5, r1() * 1.2, 0.8 + rnd() * 0.5, 4.2 + dc * 0.005, 2.2, 2.6, 2.2, 2.0, 0.42, false, 0.5); if (dc < 900 && rnd() < dt * 2.5) fumo.emitir(p.x, p.y + 6, p.z, 1.5, 6, 0.6, 5, 2.5, 12, 0.10, 0.09, 0.085, 0.30, false, 0.25); }
    }
  }
  function acabar(venceu) { S.fim = true; S.venceu = venceu; if (venceu) { S.pontos += Math.round((LIMITE - S.t) * 25); avisar('O vale está aceso', 4); som.portal(10); } else if (S.vida > 0) avisar('O sol se pôs', 4); }
  function efeitos(dt, t) {
    for (const q of vale.quedas) { const d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z); if (d < 750 && rnd() < dt * 9) { const k = amb.uSolCor.value, b = amb.uAmbCeu.value; bruma.emitir(q.x + r1() * 6, 2 + rnd() * 6, q.z + r1() * q.w * 0.6, r1() * 2.5, 2 + rnd() * 3, r1() * 2.5, 5, 9, 34, k.r * 0.45 + b.r * 0.6, k.g * 0.48 + b.g * 0.6, k.b * 0.5 + b.b * 0.6, 0.34, false, 0.3); } }
    if (voo.agua || (voo.chao < 0 && voo.pos.y < 5)) { const m = Math.round(dt * (voo.agua ? 260 : 60)); for (let i = 0; i < m; i++) { const l = r1() * (voo.agua ? 5 : 14); gota.emitir(voo.pos.x + Math.cos(voo.psi) * l, 0.2, voo.pos.z + Math.sin(voo.psi) * l, dir.x * voo.v * 0.35 + r1() * 3, 3 + rnd() * 8, dir.z * voo.v * 0.35 + r1() * 3, 0.9 + rnd() * 0.5, 0.35, 0.9, 0.55, 0.62, 0.62, 0.45, true, 0.4); } }
  }
  function cam(dt, t) {
    const q = S.tDemo % 34; let dist = 29, alto = 8.5, az = 0, olha = 16, fov = 56 + suave(35, 95, voo.v) * 16; if (S.cam === 1) { dist = 27; alto = 25; olha = 10; } if (S.cam === 2) { dist = 17; alto = 3.6; olha = 30; }
    if (S.demo) { if (q > 5 && q < 11) { alto = 26; dist = 25; olha = 9; } else if (q > 11 && q < 16.5) { az = 1.9; dist = 27; alto = 3; olha = 0; } else if (q > 24 && q < 29) { az = -2.6; dist = 27; alto = 5; olha = -2; } } if (S.fim) { az = 0.5 + S.tFim * 0.22; dist = 31; alto = 9; olha = 0; }
    S.az = S.t < 0.05 && !S.fim ? az : seguir(S.az ?? 0, az, 1.6, dt); S.kd = seguir(S.kd ?? dist, dist, 2, dt); S.ka = seguir(S.ka ?? alto, alto, 2, dt); S.ko = seguir(S.ko ?? olha, olha, 2, dt); S.treme = seguir(S.treme, 0, 5, dt); const a = voo.psi + S.az, tt = voo.teta * 0.75; const h = Math.cos(tt) * S.kd; w.set(voo.pos.x - Math.sin(a) * h, voo.pos.y + S.ka - Math.sin(tt) * S.kd * Math.cos(S.az), voo.pos.z + Math.cos(a) * h);
    if (!S.pronta) { camP.copy(w); S.pronta = true; } camP.lerp(w, 1 - Math.exp(-(S.az ? 9 : 5.5) * dt)); const d = camP.distanceTo(voo.pos); if (d > S.kd * 1.7) camP.sub(voo.pos).setLength(S.kd * 1.7).add(voo.pos); const ch = Math.max(0, vale.chao(camP.x, camP.z)) + 2.2; if (camP.y < ch) camP.y = ch; camera.position.copy(camP); let corta = 1; for (let i = 3; i <= 12; i++) { const k = i / 12, x = mistura(voo.pos.x, camP.x, k), y = mistura(voo.pos.y, camP.y, k), z = mistura(voo.pos.z, camP.z, k); if (vale.chao(x, z) + 1.6 > y) { corta = Math.max(0.34, k - 0.09); break; } } S.corta = corta < (S.corta ?? 1) ? corta : seguir(S.corta ?? 1, corta, 1.6, dt); if (S.corta < 0.995) { camera.position.sub(voo.pos).multiplyScalar(S.corta).add(voo.pos); camera.position.y += (1 - S.corta) * 5; camera.position.y = Math.max(camera.position.y, vale.chao(camera.position.x, camera.position.z) + 1.6); } if (S.treme > 0.02) camera.position.add(v.set(r1(), r1(), r1()).multiplyScalar(S.treme * 0.6));
    alvoC.set(voo.pos.x + Math.sin(voo.psi) * S.ko, voo.pos.y + 1.6 + Math.sin(voo.teta) * S.ko, voo.pos.z - Math.cos(voo.psi) * S.ko); camera.up.set(0, 1, 0); camera.lookAt(alvoC); camera.rotateZ(-voo.rolo * 0.22 * Math.cos(S.az)); camera.fov = seguir(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    fx.u.uBorrao.value = suave(48, 98, voo.v) * 0.030; v.copy(SOL).multiplyScalar(4000).add(camera.position).project(camera); fx.u.uSol.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); fx.u.uRaios.value = v.z < 1 && Math.abs(v.x) < 1.4 && Math.abs(v.y) < 1.4 ? 0.20 * (1 - suave(0.7, 1, S.f)) : 0;
  }
  fx.u.uBloom.value = 0.42; fx.u.uVinheta.value = 0.22; fx.u.uSat.value = 1.14; fx.u.uContraste.value = 1.05; app.antesDeDesenhar.push(() => dragao.sombra(app.r, SOL)); hora(0);
  return { comecar, atualizar, S, voo, vale, dragao, hora, proxima, get rumo() { return voo.psi; }, get fim() { return (S.fim && S.tFim > 5) || (S.demo && S.t > 150); },
    hud: () => { const p = proxima(), a = p ? Math.atan2(p.x - voo.pos.x, -(p.z - voo.pos.z)) - voo.psi : 0; return { acesas: S.acesas, resta: S.livre ? 'Voo livre' : tempo(Math.max(0, LIMITE - S.t)).split('.')[0], pontos: S.pontos, rumo: voo.psi, psi: voo.psi, alt: Math.max(0, Math.round(voo.pos.y - Math.max(0, voo.chao))), vel: Math.round(voo.v * 3.6), vida: S.vida, folego: S.folego, fogo: voo.fogo, aviso: S.tAviso > 0 ? S.aviso : '', ganho: S.tGanho > 0 ? S.ganho : '', seta: a, dist: p ? Math.round(Math.hypot(p.x - voo.pos.x, p.z - voo.pos.z)) : 0, resto: 10 - S.acesas, x: voo.pos.x, z: voo.pos.z, piras: vale.piras }; },
    resultado: () => ({ titulo: S.venceu ? 'O vale está aceso' : S.vida <= 0 ? 'O dragão caiu' : 'Anoiteceu', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t)], ['Piras acesas', `${S.acesas} de 10`], ['Arcos', `${S.arcos.reduce((a, b) => a + b, 0)} de ${ARCOS.length}`], ['Rente à água', `${Math.round(S.somaR)} m`], ['Velocidade máxima', `${Math.round(S.maior * 3.6)} km/h`]] }) };
}

export default {
  id: 'dragao', titulo: 'Dragão', camera: { fov: 58, perto: 0.5, longe: 9000 }, criar, modos: [['jogar', 'Jogar'], ['livre', 'Voo livre'], ['demo', 'Ver o piloto automático']],
  resumo: 'Voe num dragão pelo vale do lago e acenda as dez piras antes do pôr do sol. Rente à água, o fogo volta mais rápido.',
  controles: [['A D ou ← →', 'virar'], ['W S ou ↑ ↓', 'subir e descer'], ['Espaço', 'bater as asas'], ['F', 'cuspir fogo'], ['Shift', 'mergulhar'], ['C', 'trocar de câmera'], ['I', 'inverter o voo']],
  mapa, pad: { 3: 'KeyC' }, toque,
  hudHTML: `<div class="h-topo-e"><b><u data-h="acesas"></u>/10</b><span data-h="resta"></span></div><div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><div class="h-topo-d"><b data-h="pontos"></b></div>
    <div class="h-aviso" data-h="aviso"></div><div class="h-ganho" data-h="ganho"></div><canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas><div class="h-casco duas"><small>FOGO</small><i class="barra"><i data-h="folego"></i></i><small>VIDA</small><i class="barra"><i data-h="vida"></i></i></div>
    <div class="h-baixo-d"><span><small>ALT</small> <em data-h="alt"></em> m</span><b data-h="vel"></b><small>km/h</small></div>`,
  pintar(h, d) { h('acesas', d.acesas); h('resta', d.resta); h('pontos', d.pontos.toLocaleString('pt-BR')); h('aviso', d.aviso); h('ganho', d.ganho); h('alt', d.alt); h('vel', d.vel); h('dist', `${d.dist} m`); h.estilo('alvo', 'display', d.resto ? '' : 'none'); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(3)}rad)`); h.estilo('folego', 'width', `${Math.round(d.folego * 100)}%`); h.estilo('vida', 'width', `${Math.round(d.vida * 100)}%`); h.mapa?.(d); },
};

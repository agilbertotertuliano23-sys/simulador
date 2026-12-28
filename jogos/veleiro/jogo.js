// Enseada: um veleiro em água transparente. Regata com vento de verdade, passeio livre e as sete camadas que tornam a imagem real.
import * as T from 'three';
import { criarAmbiente, criarCeu, reflexo } from '../../nucleo/ambiente.js';
import { Caustica } from '../../nucleo/caustica.js';
import { Espelho, Silhueta } from '../../nucleo/espelho.js';
import { Espuma } from '../../nucleo/espuma.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, seguir, tabela, tempo } from '../../nucleo/util.js';
import { mapaFundo, ORIGEM, ARCO } from './costa.js';
import { criarPenhasco } from './penhasco.js';
import { criarMata } from './mata.js';
import { AguaClara } from './agua.js';
import { criarVeleiro } from './veleiro.js';
import { Veleiro, timoneiro, dif, ideal } from './vela.js';
import { criarBoias } from './boias.js';
import { mapa } from './mapa.js';
import toque from './toque.js';

export const ROTA = [[62, 40], [80, -70], [85, -165], [10, -60], [ARCO.x + 5, 46], [ARCO.x, ARCO.z], [-175, -165], [-215, -20], [-225, 112], [-110, 175], [52, 150], [60, 62]];
const INICIO = { x: 60, z: 118, rumo: 0 }, VITRINE = { x: 20, z: -20, rumo: 1.05 };
export const CAMADAS = [['Ruído procedural', 'A pedra lisa ganha fendas e lascas'], ['Materiais físicos', 'Pedra parece pedra, madeira parece madeira'], ['Refração', 'Dá para ver o fundo através da água'], ['Cáusticas', 'O sol desenha linhas de luz na areia'], ['Sombras suaves', 'O barco passa a flutuar de verdade'], ['Reflexo de Fresnel', 'O mar espelha as falésias'], ['Iluminação global', 'A água devolve luz ao casco e à vela']];
// volta (0 = por trás), altura, distância, alvo em y
const CENAS = tabela([[0, 0.62, 0.30, 25, 4.6], [6, 0.80, 0.24, 24, 5.2], [11, 0.95, 0.52, 19, 2.0], [16, 1.35, 0.16, 26, 5.6], [21, 2.3, 0.13, 24, 5.4], [27, 3.5, 0.30, 27, 4.8], [33, 5.0, 0.55, 30, 3.2], [38, 6.9, 0.30, 25, 4.6]]);

function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx, r } = app, amb = criarAmbiente(app.ruido), c3 = (u, a, b, c) => u.value.setRGB(a, b, c);
  amb.uSolDir.value.set(-0.52, 0.66, 0.54).normalize(); c3(amb.uSolCor, 1.0, 0.90, 0.74); c3(amb.uZenite, 0.030, 0.125, 0.420); c3(amb.uHorizonte, 0.33, 0.52, 0.74); c3(amb.uNevoaCor, 0.37, 0.53, 0.70); amb.uNevoaDens.value = 0.00045; amb.uNevoaAlt.value = 320; c3(amb.uAmbCeu, 0.30, 0.42, 0.58); c3(amb.uAmbChao, 0.17, 0.17, 0.14); amb.uNuvens.value = 0.47; c3(amb.uNuvemLuz, 1.25, 1.22, 1.18); c3(amb.uNuvemSombra, 0.40, 0.46, 0.55);
  const ceu = criarCeu(amb); cena.add(ceu); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const chao = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0.03, 0.30, 0.33) })); chao.position.y = -4; const ce = criarCeu(amb), env = reflexo(r, [ce, chao], 0.02);
  const camadas = new Array(7).fill(1), caus = new Caustica(r), espelho = new Espelho({ escala: 0.42 }), espuma = new Espuma(r, { metros: 170, lado: 512 });
  const comum = { uCamada: { value: camadas }, tCaus: { value: caus.textura }, uMetros: { value: caus.metros }, uCampo: amb.uCampo, uTempo: amb.uTempo };
  const rocha = criarPenhasco(amb, comum, amb.uSolDir.value), mata = criarMata(amb, comum, rocha.bordas, amb.uSolDir.value); cena.add(rocha.malha, mata.grupo);
  const barco = criarVeleiro(env, comum); barco.rotation.order = 'YXZ'; cena.add(barco); const silh = new Silhueta(barco, { raio: 13 }); silh.marcar();
  const uAgua = { ...comum, tFundo: { value: mapaFundo(amb.uSolDir.value) }, uOrig: { value: ORIGEM }, tEspelho: { value: espelho.alvo.texture }, uMatEsp: { value: espelho.matriz }, tSilh: { value: silh.alvo.texture }, uMatSilh: { value: silh.matriz }, tEsp: { value: espuma.textura }, uEspM: { value: espuma.metros }, uCentroB: { value: new T.Vector3() } };
  const mar = new AguaClara(amb, uAgua); cena.add(mar.obj); const boias = criarBoias(ROTA, ARCO, env, comum); cena.add(boias.grupo);
  const sol = new T.DirectionalLight(0xfff0da, 3.3), hemi = new T.HemisphereLight(0x9fc0e6, 0x3f9a98, 1.15); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 5, far: 80 }); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.035; cena.add(sol, sol.target, hemi);
  const gotas = new Particulas(1400, { tipo: 'fumaca', campo: amb.uCampo.value }); cena.add(gotas.obj);
  const b = new Veleiro(mar, rocha.esferas), S = {}, v = new T.Vector3(), w = new T.Vector3(); let sem = 91; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const avisar = (t, d = 2.4) => { S.aviso = t; S.tAviso = d; };

  function comecar(modo) {
    const vit = modo === 'demo' || modo === 'camadas', p = vit ? VITRINE : INICIO; Object.assign(S, { modo, t: 0, prox: vit ? 3 : 0, pontos: 0, fim: false, tFim: 0, aviso: '', tAviso: 0, toques: 0, max: 0, cam: 0, az: 0, el: 0.3, dist: 24, alvoY: 4.6, golpe: 0, bordos: 0, soma: 0, n: 0, alvo: new Array(7).fill(1), passo: -1, regata: modo === 'jogar', sozinho: vit, ladoAntes: 0, muda: 0 });
    camadas.fill(1); b.reiniciar(p.x, p.z, p.rumo, vit ? 6 : 2.5); espuma.limpar(); boias.reiniciar(); app.ritmo = 1; S.rumoCam = p.rumo;
    if (modo === 'jogar') avisar('Passe entre as boias laranja', 4); if (modo === 'passeio') avisar(entrada.dedo ? 'Passeio livre' : 'Passeio livre. Teclas 1 a 7 ligam e desligam cada camada', 5);
  }
  /** Sequência do reel: tudo ligado, tudo desligado, e cada camada volta com seu nome. */
  function roteiroCamadas() { const t = S.t, k = t < 4 ? -1 : t < 8 ? 0 : Math.min(8, 1 + Math.floor((t - 8) / 4.4)); if (k === S.passo) return; S.passo = k; if (k === -1) { S.alvo.fill(1); avisar('Com as sete camadas', 3.6); } else if (k === 0) { S.alvo.fill(0); avisar('Sem nenhuma', 3.6); } else if (k <= 7) { S.alvo[k - 1] = 1; som.portal(k); S.legenda = `${k}/7 ${CAMADAS[k - 1][0]}`; avisar(CAMADAS[k - 1][1], 4.2); } else { S.legenda = ''; avisar('Mesmo barco, mesma enseada', 4); } }

  function atualizar(dt, t) {
    amb.uTempo.value = t; mar.t = t; S.tAviso -= dt; S.golpe -= dt; if (!S.fim) S.t += dt; const e = entrada;
    if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 4; if (S.modo === 'camadas') roteiroCamadas();
    for (let i = 0; i < 7; i++) { if (e.apertou('Digit' + (i + 1)) && S.modo !== 'demo') { S.alvo[i] = S.alvo[i] ? 0 : 1; avisar(`${CAMADAS[i][0]}: ${S.alvo[i] ? 'ligado' : 'desligado'}`, 1.8); } camadas[i] += limitar(S.alvo[i] - camadas[i], -dt * 1.5, dt * 1.5); }
    const pz = ROTA[S.prox % ROTA.length], c = S.sozinho || S.fim ? timoneiro(b, pz[0], pz[1]) : { leme: e.x, caca: e.y + e.botaoPad(7) - e.botaoPad(6), auto: e.apertou('Space'), motor: e.tem('ShiftLeft', 'ShiftRight') || e.botaoPad(0) > 0.5 ? 1 : 0 };
    const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) { b.passo(dt / n, c); if (b.batida > 0.6 && S.golpe <= 0) { S.golpe = 1.2; S.toques++; if (S.regata) S.pontos = Math.max(0, S.pontos - 100); som.estouro(140, 0.5, 0.35); avisar('Encostou no raso', 1.4); } }
    const fr = b.frente, vento = Math.abs(b.rel), k = limitar(b.u / 7, 0, 1); S.max = Math.max(S.max, b.u); S.soma += b.ef * dt; S.n += dt;
    const lado = b.rel > 0 ? 1 : -1; if (lado !== S.ladoAntes && vento > 0.3) { if (S.ladoAntes) { S.bordos++; som.estouro(700, 0.25, 0.25); } S.ladoAntes = lado; }
    if (!S.sozinho && !S.fim && S.tAviso < 0) { if (vento < 0.5 && b.u < 2.6 && !c.motor) avisar('De frente para o vento. Vire para um dos lados', 1.2); else if (b.limite) avisar('Fim da baía', 1); else if (!b.auto && b.ef < 0.45) avisar(b.escota > ideal(vento) ? 'Vela batendo: puxe a escota (W)' : 'Vela presa demais: solte (S)', 1.2); }
    { const d = Math.hypot(b.x - pz[0], b.z - pz[1]); if (!S.fim && d < 12.5) { boias.passar(S.prox % ROTA.length); S.prox++; if (S.regata) { S.pontos += 500; som.portal(S.prox); if (S.prox >= ROTA.length) { S.fim = true; S.pontos += Math.max(0, Math.round((330 - S.t) * 25)) + Math.round(S.soma / S.n * 1000); avisar('Regata completa', 3); som.portal(10); } else avisar(`Portal ${S.prox} de ${ROTA.length}`, 1.4); } } }

    barco.position.set(b.x, b.y, b.z); barco.rotation.set(b.arf, -b.rumo, -b.ban); barco.userData.arrumar(b.ang, b.lado, b.bate, b.leme, t, b.rel); boias.atualizar(t, mar, S);
    espuma.passo(Math.min(dt, 0.05) || 0.001, b, b, fr, b.u * 1.35, b.leme * k); uAgua.tEsp.value = espuma.textura; uAgua.uCentroB.value.set(camera.position.x, 0, camera.position.z);
    sol.target.position.set(b.x, 5, b.z); sol.position.copy(sol.target.position).addScaledVector(amb.uSolDir.value, 40);
    S.em = (S.em || 0) + dt * 60 * k * k; while (S.em > 1) { S.em--; const l = rnd() < 0.5 ? -1 : 1; v.set(l * (0.25 + rnd() * 0.5), 0.15, -5.6 + rnd() * 1.6).applyEuler(barco.rotation).add(barco.position); const a = l * (0.8 + rnd() * 1.6); gotas.emitir(v.x, v.y, v.z, fr.x * b.u * 0.55 - fr.z * a, 0.7 + rnd() * 1.7 * k, fr.z * b.u * 0.55 + fr.x * a, 0.5 + rnd() * 0.4, 0.10, 0.42, 0.95, 0.98, 1.0, 0.32, true, 0.7); }
    gotas.atualizar(t, app); mar.atualizar(t, camera); cam(dt, fr);
    som.sopro('vento', 420 + b.forcaVento * 28 + k * 200, 0.05 + b.forcaVento * 0.006); som.sopro('agua', 620 + b.u * 70, 0.02 + k * 0.13); som.sopro('pano', 160 + Math.sin(t * 40) * 60, b.bate * 0.22, 1.5); som.motor('motor', 58, c.motor ? 0.07 : 0, { harm: [1, 2, 3.02], corte: 5 });
  }
  function cam(dt, fr) {
    let az, el, dist, y; const k = limitar(b.u / 7, 0, 1); if (S.sozinho) { [az, el, dist, y] = S.modo === 'camadas' ? [0.75 + Math.sin(S.t * 0.10) * 0.35, 0.34, 25, 4.4] : CENAS(S.t % 38); } else { const m = S.cam; az = S.fim ? 0.5 + S.tFim * 0.2 : [0.24, 1.35, 0, 0.5][m]; el = [0.30, 0.13, 0.02, 0.98][m]; dist = [23, 24, 6.4, 44][m]; y = [4.6, 5, 2.9, 0][m]; az += entrada.olhar * 2 + entrada.eixo(['KeyQ'], ['KeyE']) * 1.5; }
    if (S.fim) S.tFim += dt; const salto = S.t < 0.05; S.az = salto || S.sozinho ? az : seguir(S.az, az, 3, dt); S.el = salto ? el : seguir(S.el, el, 3, dt); S.dist = salto ? dist : seguir(S.dist, dist, 2.4, dt); S.alvoY = salto ? y : seguir(S.alvoY, y, 3, dt); S.rumoCam += dif(b.rumo, S.rumoCam) * (1 - Math.exp(-(S.cam === 2 && !S.sozinho ? 8 : 1.7) * dt)); if (salto) S.rumoCam = b.rumo;
    const a = S.rumoCam + S.az, rasante = S.cam === 2 && !S.sozinho; v.set(b.x - Math.sin(a) * Math.cos(S.el) * S.dist, b.y + S.alvoY * 0.55 + Math.sin(S.el) * S.dist, b.z + Math.cos(a) * Math.cos(S.el) * S.dist); if (rasante) v.y = b.y + 3.1; v.y = Math.max(v.y, 1.1); camera.position.copy(v);
    w.set(b.x + fr.x * 1.2, b.y + S.alvoY, b.z + fr.z * 1.2); if (rasante) w.set(b.x + fr.x * 20, b.y + 3.6, b.z + fr.z * 20); camera.up.set(0, 1, 0); camera.lookAt(w); camera.fov = seguir(camera.fov, rasante ? 62 : 44 + (S.sozinho ? 0 : k * 5), 3, dt); camera.updateProjectionMatrix();
  }
  let nq = 0; // cáustica num quadro, espelho no outro
  app.antesDeDesenhar.push((t) => { camera.updateMatrixWorld(); const par = nq++ % 2; if (par || nq < 3) caus.atualizar(t, true); silh.atualizar(app, amb.uSolDir.value, barco.position.clone().setY(5)); if (camadas[5] > 0.01 && (!par || nq < 3)) espelho.atualizar(app, [mar.obj, gotas.obj]); });
  fx.u.uBloom.value = 0.16; fx.u.uExp.value = 0.80; fx.u.uSat.value = 1.10; fx.u.uContraste.value = 1.06; fx.u.uVinheta.value = 0.22; fx.u.uSombra.value.set(0, 0.004, 0.012); app.pos.prefiltro.uniforms.corte.value = 1.3; fx.u.uGrao.value = 0.014;
  return { comecar, atualizar, S, b, camadas, get rumo() { return b.rumo; }, get fim() { return S.fim && S.tFim > 4; },
    hud: () => { const p = ROTA[S.prox % ROTA.length], a = Math.atan2(p[0] - b.x, -(p[1] - b.z)) - b.rumo; return { modo: S.modo, camadas: S.alvo, nos: b.nos, rumo: Math.round(((b.rumo * 57.3) % 360 + 360) % 360), de: b.de, vento: b.forcaVento * 1.944, rel: b.rel, escota: b.escota / 1.45, ideal: ideal(Math.abs(b.rel)) / 1.45, auto: b.auto, ef: b.ef, portal: S.regata ? `Portal ${Math.min(S.prox, ROTA.length)}/${ROTA.length}` : S.modo === 'camadas' ? S.legenda || 'Camadas' : 'Passeio', seta: a, dist: Math.round(Math.hypot(p[0] - b.x, p[1] - b.z)), pontos: S.pontos, tempo: tempo(S.t), aviso: S.tAviso > 0 ? S.aviso : '', regata: S.regata, x: b.x, z: b.z, prox: S.prox }; },
    resultado: () => ({ titulo: 'Regata completa', recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.t)], ['Ajuste das velas', `${Math.round(S.soma / Math.max(S.n, 0.01) * 100)}%`], ['Velocidade máxima', `${(S.max * 1.944).toFixed(1)} nós`], ['Bordos', String(S.bordos)], ['Toques no raso', String(S.toques)]] }) };
}

export default {
  id: 'veleiro', titulo: 'Enseada', camera: { fov: 44, perto: 0.3, longe: 6000 }, criar, modos: [['jogar', 'Correr a regata'], ['passeio', 'Passeio livre'], ['camadas', 'Ver as 7 camadas']],
  resumo: 'Um veleiro em água transparente, entre falésias de calcário. O vento é quem manda.',
  controles: [['A D ou ← →', 'leme'], ['W S ou ↑ ↓', 'puxar e soltar a vela'], ['Espaço', 'vela no automático'], ['Shift', 'motor auxiliar'], ['C', 'trocar de câmera'], ['Q E', 'olhar para os lados'], ['1 a 7', 'ligar e desligar camadas da imagem']],
  mapa: mapa(ROTA), pad: { 3: 'KeyC', 2: 'Space' }, toque,
  hudHTML: `<div class="h-topo-e"><b data-h="portal"></b><span data-h="tempo"></span></div><div class="h-topo-d"><b data-h="pontos"></b></div><div class="h-aviso" data-h="aviso"></div>
    <div class="h-seta" data-h="alvo"><i data-h="seta"></i><small data-h="dist"></small></div><canvas class="h-mapa" data-h="mapa" width="180" height="180"></canvas>
    <div class="h-baixo-e"><small>VENTO <span data-h="vento"></span> nós</small><br><small>ESCOTA <span data-h="modo"></span></small><i class="barra larga escota"><i data-h="escota"></i><u data-h="ideal"></u></i></div><div class="h-baixo-d"><span><small>RUMO</small> <em data-h="rumo"></em>°</span><b data-h="nos"></b><small>nós</small></div>`,
  pintar(h, d) { h('portal', d.portal); h('tempo', d.regata ? d.tempo : ''); h('pontos', d.regata ? d.pontos.toLocaleString('pt-BR') : ''); h('aviso', d.aviso); h('dist', `${d.dist} m`); h('rumo', d.rumo); h('nos', d.nos.toFixed(1)); h('vento', d.vento.toFixed(0)); h('modo', d.auto ? 'automática' : `${Math.round(d.ef * 100)}%`); h.estilo('alvo', 'display', d.regata ? '' : 'none'); h.estilo('seta', 'transform', `rotate(${d.seta.toFixed(3)}rad)`); h.estilo('escota', 'width', `${Math.round(d.escota * 100)}%`); h.estilo('ideal', 'left', `${Math.round(d.ideal * 100)}%`); h.mapa?.(d); },
};

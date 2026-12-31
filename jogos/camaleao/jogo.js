// Camaleão: corrida na rodovia em oito trechos. A cada portal o mundo volta para a malha, muda de clima e o carro muda de forma.
import * as T from 'three';
import { criarAmbiente, criarCeu } from '../../nucleo/ambiente.js';
import { Particulas } from '../../nucleo/particulas.js';
import { limitar, seguir, suave, tempo } from '../../nucleo/util.js';
import { sorteio } from '../../nucleo/ruido.js';
import { criarLuz } from './luz.js';
import { CLIMAS, aplicarClima } from './climas.js';
import { criarPista, em, TRECHO, TRECHOS, TOTAL, FAIXAS } from './pista.js';
import { criarCarro } from './carro.js';
import { Trafego } from './trafego.js';
import { Carro, TIPOS } from './fisica.js';
import toque from './toque.js';

/** Forma que o carro assume sozinho em cada trecho (dá para trocar a qualquer hora). */
const FORMA = [0, 2, 1, 3, 1, 2, 0, 3];
// roteiro da troca: [início, duração, estágio que sai, estágio que entra]
const ATOS = [[0, 0.45, 3, 0], [0.70, 0.55, 0, 1], [1.45, 0.50, 1, 2], [2.10, 0.95, 2, 3]], FIM_ATO = 3.05;
const CEU = /* glsl */`uniform float uEstA,uEstB,uFrente,uNoite,uNeveQ; vec3 ceuExtra(vec3 d,vec3 c){ float az=atan(d.x,d.z); float h=.012+.030*texture2D(uCampo,vec2(az*.35,.13)).b+.012*texture2D(uCampo,vec2(az*1.7,.4)).r; float m=smoothstep(h+.0015,h-.0015,d.y); c=mix(c,mix(uNevoaCor,uAmbCeu*.35,.42),m*.85*(1.-uNeveQ));
  if(uNoite>.5){ vec2 q=vec2(az*260.,d.y*420.); vec2 i=floor(q); float r=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453); float f=smoothstep(.40,.10,length(fract(q)-.5)); c+=mix(vec3(1.,.62,.28),vec3(.8,.9,1.),step(.8,fract(r*7.)))*f*step(.86,r)*smoothstep(h,h-.012,d.y)*step(-.004,d.y)*1.4; }
  float e=uFrente<1200.?uEstA:uEstB; if(e<2.5) c=vec3(.0008,.0016,.003); return c; }`;

async function criar({ app, entrada, som }) {
  const { cena, camera, pos: fx } = app, amb = criarAmbiente(app.ruido), luz = criarLuz(amb); amb.uNevoaAlt.value = 900;
  const ceu = criarCeu(amb, { extra: CEU, uniforms: { uEstA: luz.uEstA, uEstB: luz.uEstB, uFrente: luz.uFrente, uNoite: luz.uNoite, uNeveQ: luz.uNeveQ } }); cena.add(ceu);
  const pista = criarPista(luz), carro = criarCarro(luz); cena.add(pista.obj, carro.obj); let semente = sorteio(9); const rnd = () => semente(), r1 = () => rnd() * 2 - 1;
  const trafego = new Trafego(luz, rnd), eu = new Carro(0); eu.comp = 2.3; Object.defineProperty(eu, 'larg', { get: () => eu.t.larg }); cena.add(trafego.obj);
  const faisca = new Particulas(500, { tipo: 'risco' }), chuva = new Particulas(1500, { tipo: 'risco' }), neve = new Particulas(900), nevoa = new Particulas(420, { tipo: 'fumaca', campo: app.ruido.campo }), chama = new Particulas(200); for (const p of [faisca, chuva, neve, nevoa, chama]) cena.add(p.obj);
  const S = {}, o = {}, v = new T.Vector3(), w = new T.Vector3(), frente = new T.Vector3(), lado = new T.Vector3();
  const avisar = (t, d = 2) => { S.aviso = t; S.tAviso = d; }, ganhar = (t, d = 1.1) => { S.ganho = t; S.tGanho = d; };

  function comecar(modo) {
    semente = sorteio(modo === 'demo' ? 31 : 9); Object.assign(S, { modo, t: 0, tempo: 0, demo: modo === 'demo', livre: modo === 'passeio', trecho: 0, clima: 0, tipo: 0, pontos: 0, passes: 0, seq: 0, tSeq: 0, batidas: 0, max: 0, energia: 0.6, raiox: 0, ato: 99, formaNova: 0, largada: modo === 'demo' ? 0 : 3.2, fim: false, tFim: 0, aviso: '', tAviso: 0, ganho: '', tGanho: 0, cam: 0, pos: 6, golpe: 0, treme: 0, tTroca: 0, menor: 9, az: 0, el: 0.2, dist: 5.6, tDemo: 0 });
    eu.reiniciar(modo === 'demo' ? 700 : 0, FAIXAS[2], modo === 'demo' ? 62 : 0, 0); trafego.reiniciar(eu); if (S.demo) trafego.rivais.forEach((c, i) => c.reiniciar(eu.s + 20 + i * 26, FAIXAS[i % 4], 58)); carro.vestir(0); aplicarClima(0, amb, luz, pista.agua.u, fx); luz.uEstA.value = luz.uEstB.value = 3; luz.uFrente.value = 2000; for (const p of [faisca, chuva, neve, nevoa, chama]) p.limpar(); app.ritmo = 1; S.primeira = true;
  }
  /** Um portal: desmonta a imagem até a malha, troca o clima e a carroceria, e monta de novo. */
  function transformar(clima, forma) { S.ato = 0; S.climaNovo = clima; S.formaNova = forma; S.trocou = false; som.bip(180, 0.7, 0.16, 'sawtooth', 900); som.estouro(300, 0.6, 0.25); }
  function atos(dt) {
    if (S.ato > FIM_ATO) return; S.ato += dt; let a = ATOS[0]; for (const q of ATOS) if (S.ato >= q[0]) a = q; const k = limitar((S.ato - a[0]) / a[1], 0, 1); luz.uEstA.value = a[2]; luz.uEstB.value = a[3]; luz.uFrente.value = k >= 1 ? 2000 : 0.8 * 1500 ** k;
    if (!S.trocou && S.ato > 0.46) { S.trocou = true; S.clima = S.climaNovo; aplicarClima(S.clima, amb, luz, pista.agua.u, fx); if (!S.demo) avisar(CLIMAS[S.clima].nome, 2.2); }
    if (S.formaNova !== null && S.ato > 0.85) { mudarForma(S.formaNova); S.formaNova = null; }
    if (S.ato > FIM_ATO) { luz.uEstA.value = luz.uEstB.value = 3; luz.uFrente.value = 2000; }
  }
  function mudarForma(i) { if (i === S.tipo) return; const f = eu.v / eu.t.max; S.tipo = eu.tipo = i; eu.v = Math.min(eu.v, eu.t.max * Math.max(f, 0.9)); carro.mudar(i); S.tTroca = 1.6; som.bip(320, 0.5, 0.14, 'triangle', 1280); ganhar(eu.t.nome, 1.4); }

  function colidir(dt) {
    S.golpe -= dt; if (eu.batida > 3 && S.golpe <= 0) { bater(eu.batida * 0.10, Math.sign(eu.x)); }
    for (const q of [...trafego.lista, ...trafego.rivais]) {
      const d = q.s - eu.s, dx = q.x - eu.x, comp = q.comp + eu.comp, larg = q.larg + eu.larg;
      if (Math.abs(d) < comp && Math.abs(dx) < larg) { // encostou: decide pelo lado mais raso
        const fundo = comp - Math.abs(d), raso = larg - Math.abs(dx), forte = eu.t.forte && q.modelo !== 'carreta';
        if (raso < fundo * 0.6) { const l = Math.sign(dx) || 1; eu.x -= l * raso * 0.6; eu.vx = -l * 2.4; if (q.empurra !== undefined) q.empurra = l * (forte ? 9 : 4); else q.x += l * raso * 0.4; if (S.golpe <= 0) bater(0.25, l); }
        else { const dv = eu.v - q.v; if (d > 0 && dv > 0) { if (S.golpe <= 0) bater(Math.min(1, dv / 26) * (forte ? 0.45 : 1), 0); eu.v = forte ? eu.v - dv * 0.25 : Math.max(2, q.v - 2); q.v += dv * (forte ? 0.7 : 0.4); eu.s = Math.min(eu.s, q.s - comp); } else if (d < 0) q.v = Math.min(q.v, eu.v * 0.96); }
      }
      // ultrapassagem: vale mais quanto mais perto e mais rápido
      if (!q.passou && d < 0 && d > -9 && eu.v > q.v) { q.passou = true; const vao = Math.abs(dx) - larg; if (!S.fim) { S.passes++; if (vao < 1.5 && S.golpe <= 0) { S.seq = Math.min(9, S.seq + 1); S.tSeq = 5; const p = Math.round((300 + (1.5 - vao) * 900) * (0.5 + eu.v / 80) / 25) * 25 * eu.t.ganho; S.pontos += p * S.seq; S.menor = Math.min(S.menor, Math.max(0.01, vao)); S.energia = Math.min(1, S.energia + 0.14); ganhar(`+${p}  ${Math.max(1, Math.round(vao * 100))} cm`); som.bip(520 + S.seq * 70, 0.12, 0.10, 'triangle'); } else S.pontos += 50; } } else if (d > 6) q.passou = false;
    }
  }
  function bater(f, l) { S.golpe = 0.9; S.batidas++; S.seq = 0; S.treme = Math.min(1, 0.35 + f); som.estouro(140 + f * 80, 0.5, 0.25 + f * 0.4); entrada.vibrar?.(0.4 + f * 0.6, 0.6, 180); if (!S.demo) avisar(f > 0.6 ? 'Batida' : 'Encostou', 0.9); const p = carro.obj.position; for (let i = 0; i < 46; i++) faisca.emitir(p.x + lado.x * l * 0.95 + r1() * 0.5, p.y + 0.3 + rnd() * 0.5, p.z + lado.z * l * 0.95 + r1() * 1.6, frente.x * eu.v * 0.8 + r1() * 7 - lado.x * l * 5, 1 + rnd() * 6, frente.z * eu.v * 0.8 + r1() * 7 - lado.z * l * 5, 0.35 + rnd() * 0.5, 0.10, 0.03, 4, 2.0, 0.6, 1, true, 0.6); }

  function atualizar(dt, t, real) {
    amb.uTempo.value = t; S.tAviso -= real ?? dt; S.tGanho -= real ?? dt; S.tTroca -= dt; const e = entrada, cl = CLIMAS[S.clima];
    if (S.largada > 0) { const antes = Math.ceil(S.largada - 0.2); S.largada -= dt; const n = Math.ceil(S.largada - 0.2); if (n > 0) avisar(String(n), 0.4); if (n !== antes) som.bip(n > 0 ? 440 : 880, n > 0 ? 0.15 : 0.5, 0.2, 'triangle'); if (n <= 0 && antes > 0) avisar('Vai', 0.9); } const solto = S.largada <= 0.2; S.t += dt; if (solto && !S.fim) S.tempo += dt;
    let c; if (S.demo || S.fim) { c = trafego.guiar(eu, 1.3); if (S.fim) c.acel = Math.min(c.acel, eu.v > 34 ? -0.4 : 0.2); } else c = { leme: e.x, acel: limitar(e.y + (e.tem('Space') ? 1 : 0) - (e.tem('KeyF') ? 1.6 : 0) + e.botaoPad(7) - e.botaoPad(6) * 1.4, -1, 1) }; if (!solto) c.acel = 0;
    if (!S.demo && !S.fim) { if (e.apertou('KeyC')) S.cam = (S.cam + 1) % 3; for (let i = 0; i < 4; i++) if (e.apertou(`Digit${i + 1}`) && i !== S.tipo && !carro.mudando) { S.formaNova = null; mudarForma(i); } }
    // raio-X: tempo lento enquanto houver energia
    const q = S.demo ? S.tDemo > 13.2 && S.tDemo < 19.4 : e.tem('KeyX') || e.botaoPad(5) > 0.5; S.quer = q && (S.demo || S.energia > (S.quer ? 0.01 : 0.12)) && !S.fim; if (S.quer && !S.demo) S.energia = Math.max(0, S.energia - (real ?? dt) * 0.17); S.raiox = seguir(S.raiox, S.quer ? 1 : 0, 7, real ?? dt); app.ritmo = 1 - S.raiox * (S.demo ? 0.35 : 0.62); S.tSeq -= dt; if (S.tSeq < 0) S.seq = 0;
    em(eu.s, eu.x, o); const n = Math.max(1, Math.ceil(dt * 120)); if (solto) for (let i = 0; i < n; i++) eu.passo(dt / n, c, o.k, S.clima, cl.piso); trafego.passo(dt, S.clima, cl.piso, solto); colidir(dt); S.max = Math.max(S.max, eu.v);
    // portais e demonstração
    if (S.demo) { S.tDemo += dt; if (S.tDemo > 24) S.tDemo = 0; S.tCiclo = (S.tCiclo ?? 4) + dt; if (S.primeira) { S.primeira = false; S.tCiclo = 4; } if (S.tCiclo > 7.6 && S.raiox < 0.1) { S.tCiclo = 0; S.trecho++; transformar((S.clima + 1) % 4, FORMA[(S.trecho) % 8]); } if (eu.s > TOTAL - 300) S.voltaDemo = true; }
    else if (!S.fim) { const k = Math.floor(eu.s / TRECHO); if (k > S.trecho) { S.trecho = k; if (k < TRECHOS) { transformar(k % 4, FORMA[k]); S.pontos += 500; } else if (!S.livre || true) { S.fim = true; S.lugar = S.pos; S.pontos += Math.max(0, 7 - S.pos) * 1500 + Math.max(0, Math.round((240 - S.tempo) * 25)); avisar(S.pos === 1 ? 'Vitória' : `${S.pos}º lugar`, 3.5); som.portal(10); } } }
    S.pos = 1 + trafego.rivais.filter((r) => r.s > eu.s).length; if (S.fim) S.tFim += dt; atos(dt);

    // pose do carro no mundo
    em(eu.s, eu.x, o); const rumo = o.th + eu.guina; frente.set(Math.sin(o.th), 0, -Math.cos(o.th)); lado.set(Math.cos(o.th), 0, Math.sin(o.th)); carro.obj.position.set(o.x, o.y, o.z); carro.obj.rotation.set(0, -rumo, 0); carro.atualizar(dt, eu, S.raiox); luz.uFoco.value.set(o.x, o.y + 0.5, o.z); luz.uRua.value.set(Math.cos(o.th), Math.sin(o.th), eu.x, eu.s); efeitos(dt, cl); cam(dt, t); pista.atualizar(eu.s, camera, cl.noite); trafego.desenhar(app, pista, cl.noite && luz.uEstB.value > 2.5, cl.molhado > 0.5);
    for (const p of [faisca, chuva, neve, nevoa, chama]) p.atualizar(t, app); const f3 = luz.uEstB.value > 2.5; chuva.obj.visible = neve.obj.visible = nevoa.obj.visible = f3;
    fx.u.uFlash.value.set(0.4, 1.0, 1.5, seguir(fx.u.uFlash.value.w, 0, 6, dt)); const tM = eu.t; som.motor('motor', 26 + eu.rpm / 60 * (S.tipo === 2 ? 0.8 : 1.15), S.fim && S.tFim > 3 ? 0.05 : 0.10 + Math.max(0, c.acel) * 0.10, { harm: S.tipo === 1 ? [1, 2, 3, 4.02] : S.tipo === 2 ? [0.5, 1, 1.5, 2] : S.tipo === 3 ? [0.5, 1, 1.51, 2.02] : [1, 1.5, 2, 3], corte: 5 + eu.rpm / tM.corte * 7 }); som.sopro('vento', 380 + eu.v * 12, 0.02 + eu.v * 0.0016); som.sopro('pneu', cl.molhado ? 2600 : 1100, (cl.molhado ? 0.05 : 0.02) * Math.min(1, eu.v / 30) + eu.desliza * 0.12, 1.4);
  }

  function efeitos(dt, cl) {
    const p = carro.obj.position, k = eu.v / 80; v.copy(camera.position);
    if (cl.noite) { const m = Math.round(dt * 1500); for (let i = 0; i < m; i++) { const d = 3 + rnd() * 34, l = r1() * (4 + d * 0.5); chuva.emitir(v.x + frente.x * d + lado.x * l, v.y + 3 + rnd() * 8, v.z + frente.z * d + lado.z * l, 0.6, -21, 0.4, 0.5, 0.20, 0.20, 0.10, 0.11, 0.14, 0.55, false, 0.01); } }
    if (cl.neve) { const m = Math.round(dt * 640); for (let i = 0; i < m; i++) { const d = 4 + rnd() * 46, l = r1() * (5 + d * 0.5); neve.emitir(v.x + frente.x * d + lado.x * l, v.y - 1 + rnd() * 10, v.z + frente.z * d + lado.z * l, 1.2 + r1(), -1.8, r1(), 1.4, 0.075, 0.075, 1.5, 1.5, 1.55, 1, false, 0.2); } }
    if ((cl.molhado > 0.5 || cl.neve) && eu.v > 12) { S.em = (S.em || 0) + dt * 46 * Math.min(1, k * 1.6); while (S.em > 1) { S.em--; const l = rnd() < 0.5 ? -1 : 1, b = cl.neve ? 0.62 : 0.055; nevoa.emitir(p.x - frente.x * 1.9 + lado.x * l * 0.8, p.y + 0.15, p.z - frente.z * 1.9 + lado.z * l * 0.8, frente.x * eu.v * 0.55 + r1() * 1.2, 0.8 + rnd() * 1.6, frente.z * eu.v * 0.55 + r1() * 1.2, 0.7 + rnd() * 0.4, 0.35, 2.6, b, b * 1.02, b * 1.06, cl.neve ? 0.62 : 0.34, false, 1.6); } }
    if (eu.troca > 0 && S.tipo !== 2) { v.set(0, 0, 0); for (const m of carro.esc) if (rnd() < 0.8) { m.getWorldPosition(w); chama.emitir(w.x, w.y, w.z, frente.x * eu.v - frente.x * 3, 0.3, frente.z * eu.v - frente.z * 3, 0.10, 0.22, 0.30, 5, 1.7, 0.35, 0.9, false, 0.1); } }
    if (carro.mudando) for (let i = 0; i < 4; i++) faisca.emitir(p.x + lado.x * r1() * 1.1 + frente.x * r1() * 2.3, p.y + 0.2 + rnd() * 1.1, p.z + lado.z * r1() * 1.1 + frente.z * r1() * 2.3, frente.x * eu.v * 0.9 + r1() * 3, 1 + rnd() * 3, frente.z * eu.v * 0.9 + r1() * 3, 0.45, 0.07, 0.02, 0.4, 2.2, 3.4, 1, false, 0.5);
  }

  // câmeras: atrás, baixa e alta; no raio-X dá a volta para mostrar o lado do carro
  function cam(dt, t) {
    let az = 0, el = 0.205, dist = 5.5, fov = 48 + suave(20, 85, eu.v) * 13, alto = 0.98; if (S.cam === 1) { el = 0.075; dist = 4.7; } if (S.cam === 2) { el = 0.42; dist = 8.5; } if (S.tipo === 2) { dist += 0.9; alto += 0.25; }
    if (S.demo) { const q = S.tDemo; if (q > 13 && q < 19.6) { az = -1.12 - (q - 13) * 0.05; el = 0.17; dist = 5.7; fov = 44; } else if (q > 19.6) { az = 0.5; el = 0.13; dist = 5.2; } } else az = -S.raiox * 0.98; if (S.fim) { az = 0.6 + S.tFim * 0.32; el = 0.16; dist = 5.8; }
    const s0 = S.t < 0.05 && !S.fim, kc = S.demo ? 5 : 4; S.az = s0 ? az : seguir(S.az, az, kc, dt / Math.max(0.4, app.ritmo)); S.el = seguir(S.el, el, kc, dt); S.dist = seguir(S.dist, dist + suave(0, 9, eu.ax) * 0.5, 3.5, dt); S.xCam = s0 || S.xCam === undefined ? eu.x : seguir(S.xCam, eu.x, 9, dt); S.treme = seguir(S.treme, 0, 4, dt);
    const m = S.treme * 0.10 + eu.v * 0.00010, a = o.th + eu.guina * 0.35 + S.az; em(eu.s, S.xCam, w); const cx = w.x, cy = w.y, cz = w.z; camera.position.set(cx - Math.sin(a) * Math.cos(S.el) * S.dist + Math.sin(t * 61) * m, cy + alto - 0.1 + Math.sin(S.el) * S.dist + Math.sin(t * 47) * m, cz + Math.cos(a) * Math.cos(S.el) * S.dist); const vira = Math.abs(Math.sin(S.az)); camera.up.set(0, 1, 0); v.set(cx + frente.x * 2.2 * (1 - vira), cy + alto - vira * 0.42, cz + frente.z * 2.2 * (1 - vira)); camera.lookAt(v); camera.rotateZ(-eu.al * 0.0022);
    camera.fov = seguir(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); v.set(o.x, o.y + 0.9, o.z).addScaledVector(frente, 90).project(camera); fx.u.uCentro.value.set(limitar(v.x * 0.5 + 0.5, 0.2, 0.8), limitar(v.y * 0.5 + 0.5, 0.2, 0.8)); fx.u.uBorrao.value = luz.uEstB.value > 2.5 ? suave(18, 90, eu.v) * 0.052 * (1 - vira) * (1 - S.raiox) : 0;
    v.copy(amb.uSolDir.value).multiplyScalar(5000).add(camera.position).project(camera); fx.u.uSol.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); fx.u.uRaios.value = S.clima === 0 && luz.uEstB.value > 2.5 && v.z < 1 ? 0.10 : 0;
  }
  fx.u.uBloom.value = 0.40; fx.u.uVinheta.value = 0.24; fx.u.uSombra.value.set(0.010, 0.010, 0.020); fx.u.uGrao.value = 0.016; aplicarClima(0, amb, luz, pista.agua.u, fx);
  return { comecar, atualizar, S, eu, trafego, luz, carro, transformar, guiar: (c) => trafego.guiar(c), get rumo() { return eu.x; },
    get fim() { return (S.fim && S.tFim > 5) || (S.demo && S.voltaDemo && ((S.voltaDemo = false), true)); },
    hud: () => ({ vel: Math.round(eu.v * 3.6), rpm: eu.rpm / eu.t.corte, marcha: eu.marcha, pos: S.pos, trecho: Math.min(TRECHOS, S.trecho + 1), falta: Math.max(0, Math.round((TOTAL - eu.s) / 100) / 10), pontos: S.pontos, seq: S.seq, tempo: tempo(S.tempo), largada: Math.max(0, +S.largada.toFixed(2)), aviso: S.tAviso > 0 ? S.aviso : '', ganho: S.tGanho > 0 ? S.ganho : '', energia: S.energia, raiox: S.raiox, tipo: S.tipo, nome: eu.t.nome, clima: CLIMAS[S.clima].nome }),
    resultado: () => ({ titulo: S.lugar === 1 ? 'Vitória' : `${S.lugar}º lugar`, recorde: S.pontos, linhas: [['Pontos', S.pontos.toLocaleString('pt-BR')], ['Tempo', tempo(S.tempo)], ['Ultrapassagens', String(S.passes)], ['Passada mais justa', S.menor < 5 ? `${Math.round(S.menor * 100)} cm` : 'nenhuma'], ['Velocidade máxima', `${Math.round(S.max * 3.6)} km/h`], ['Batidas', String(S.batidas)]] }) };
}

export default {
  id: 'camaleao', titulo: 'Camaleão', camera: { fov: 50, perto: 0.25, longe: 9000 }, criar, embalo: 'KeyW',
  resumo: 'Corrida na rodovia em que o carro muda de forma. A cada portal o mundo vira malha, troca de clima e se monta de novo.',
  controles: [['W S ou ↑ ↓', 'acelerar e frear'], ['A D ou ← →', 'virar'], ['1 2 3 4', 'trocar de carroceria'], ['X', 'raio-X em câmera lenta'], ['C', 'trocar de câmera']],
  pad: { 3: 'KeyC', 12: 'Digit1', 15: 'Digit2', 13: 'Digit3', 14: 'Digit4' }, toque,
  hudHTML: `<div class="h-topo-e"><b data-h="pos"></b><span data-h="trecho"></span></div><div class="h-topo-d"><b data-h="pontos"></b><span data-h="seq"></span><span data-h="tempo"></span></div>
    <div class="h-aviso" data-h="aviso"></div><div class="h-ganho" data-h="ganho"></div><div class="h-baixo-e"><small data-h="nome"></small><i class="barra larga"><i data-h="energia"></i></i></div><div class="h-baixo-d"><i class="giro"><i data-h="rpm"></i></i><span><small>MARCHA</small> <em data-h="marcha"></em></span><b data-h="vel"></b><small>km/h</small></div>`,
  pintar(h, d) { h('pos', `${d.pos}º`); h('trecho', `Trecho ${d.trecho}/${TRECHOS}`); h('pontos', d.pontos.toLocaleString('pt-BR')); h('seq', d.seq > 1 ? `×${d.seq}` : ''); h('tempo', d.tempo); h('aviso', d.aviso); h('ganho', d.ganho); h('nome', d.nome); h('marcha', d.marcha); h('vel', d.vel); h.estilo('energia', 'width', `${Math.round(d.energia * 100)}%`); h.estilo('rpm', 'width', `${Math.round(d.rpm * 100)}%`); h.raiz('corta', d.rpm > 0.93 ? 1 : 0); },
};

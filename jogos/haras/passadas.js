// Andaduras do cavalo: passo, trote, galope e salto. Parte de WEB-Haras/src/passadas.js, com passada longa para correr
// (o apoio encurta e o casco alcança mais longe) e mistura entre andaduras sem o casco patinar.
import * as T from 'three';
import { repouso } from './repouso.js';
import { limitar, suave, mistura, seguir } from '../../nucleo/util.js';

const { sin, cos, atan2, hypot, acos, PI, max, min, abs, sqrt } = Math, TAU = 2 * PI, volta = (x) => x - Math.floor(x), arco = (a, b) => atan2(b.z - a.z, a.y - b.y);
/** Apoio (fração do ciclo com o casco no chão) e alcance de cada andadura. */
const PASSO = { passo: () => [0.618, 0.160], trote: (e) => [0.428 - 0.09 * e, 0.124 + 0.045 * e], galope: (e) => [0.315 - 0.105 * e, 0.184 + 0.062 * e], salto: () => [0.3, 0] };
export const passada = (ritmo, ext) => { const [a, b] = PASSO[ritmo](ext); return 2 * b / a; };

function junta(modelo, nome) { // cada junta gira nos eixos do animal, mesmo com o eixo local oblíquo
  const o = modelo.getObjectByName(nome), pai = o.parent.getWorldQuaternion(new T.Quaternion()).invert(), eixo = new T.Vector3(1, 0, 0).applyQuaternion(pai), base = o.quaternion.clone(), p = o.getWorldPosition(new T.Vector3());
  return { p, girar: (a) => o.quaternion.setFromAxisAngle(eixo, a).multiply(base) };
}
function perna(modelo, tras, lado) {
  const nome = `tripo${+tras}${lado ? '_Right' : '_Left'}_Limb_`, [a, b, c, d, e] = [0, 1, 2, 3, 4].map((n) => junta(modelo, nome + n)), dist = (j, k) => hypot(j.p.y - k.p.y, j.p.z - k.p.z);
  const A = dist(a, b), B = dist(b, c), C = dist(c, e), inicial = arco(a.p, b.p), alto = arco(b.p, c.p), baixo = arco(c.p, e.p); let baseY, baseZ, destZ, flex, u, soleira, alturaCasco, angulo;
  return {
    preparar(ciclo, ritmo, forca, inclinacao, energia, mao, ext) {
      const corrida = ritmo === 'galope', salto = ritmo === 'salto', passo = ritmo === 'passo', pe = mao ? 1 - lado : lado, [apoio, alcance] = PASSO[ritmo](ext);
      const atraso = corrida ? (tras ? 0.064 * energia : 0.34 - 0.064 * energia) + pe * 0.135 : salto ? (tras ? 0.12 : 0) : passo ? (tras ? 0 : 0.25) + lado * 0.5 : (+tras + lado) * 0.5;
      const f = volta(ciclo - atraso), voo = max(0, (f - apoio) / (1 - apoio)), retorno = 2 * voo * voo * (3 - 2 * voo) - 1 - 2 * (1 - apoio) / apoio * voo * (1 - voo) * (1 - 2 * voo), fase = voo + 0.16 * voo * (1 - voo) * (tras ? -1 : 1);
      flex = forca * (salto ? sin(PI * min(1, f / 0.59)) ** 2 : sin(PI * fase) ** 2);
      const deslocamento = forca * alcance * (voo ? retorno : 1 - 2 * f / apoio), centro = tras ? -0.245 : 0.254, dobra = flex * (passo ? 0.43 : corrida ? 1.06 + 0.21 * energia + 0.10 * ext : 0.89);
      destZ = e.p.z + deslocamento + forca * (centro - e.p.z) + (tras ? 0.091 : -0.104) * dobra; u = deslocamento * 1.66 + dobra * (tras ? 0.34 : 0.49);
      baseY = a.p.y - A * cos(inicial + u); baseZ = a.p.z + A * sin(inicial + u); angulo = inclinacao; soleira = e.p.y + sin(angulo) * destZ; alturaCasco = dobra * (tras ? 0.126 : 0.151);
      return soleira + sqrt(max(0, (B + C) ** 2 - (destZ - baseZ) ** 2)) - baseY + alturaCasco;
    },
    resolver(altura) {
      const dy = baseY + altura - soleira - alturaCasco, dz = destZ - baseZ, r = min(B + C, max(abs(B - C) + 0.00001, hypot(dy, dz))), phi = atan2(dz, dy), s = tras ? -1 : 1;
      const v = phi + s * acos(limitar((B * B + r * r - C * C) / (2 * B * r), -1, 1)) - alto, w = phi - s * acos(limitar((C * C + r * r - B * B) / (2 * C * r), -1, 1)) - baixo;
      a.girar(-u); b.girar(u - v); c.girar(v - w); d.girar(0); e.girar(w - angulo + flex * 0.36);
    },
    parar() { for (const j of [a, b, c, d, e]) j.girar(0); },
  };
}

/** modelo na pose neutra, focinho em +Z. Devolve andar(dt, t, estado), com distâncias em metros (h = escala). */
export function criarAndar(modelo, h) {
  modelo.updateMatrixWorld(true);
  const respirar = repouso(modelo), pernas = [false, true].flatMap((tras) => [0, 1].map((l) => perna(modelo, tras, l))), neutra = modelo.quaternion.clone(), eixo = new T.Vector3(1, 0, 0);
  function mover(t, ritmo, ciclo, forca, energia, mao, ext) {
    modelo.quaternion.copy(neutra); modelo.position.z = 0; if (forca <= 0) { respirar(t); for (const p of pernas) p.parar(); modelo.position.y = 0; return; }
    const salto = ritmo === 'salto', corrida = ritmo === 'galope', passo = ritmo === 'passo', f = volta(ciclo), fase = TAU * ciclo, impulso = salto ? sin(PI * min(1, f / 0.68)) ** 2 : 0;
    const inclinacao = forca * (corrida ? (0.063 + 0.018 * ext) * sin(fase - 1.58) : salto ? -0.20 * sin(TAU * f / 0.68) * impulso ** 0.6 : 0.009 * sin(2 * fase));
    modelo.quaternion.setFromAxisAngle(eixo, inclinacao).multiply(neutra); modelo.position.z = -0.53 * sin(inclinacao);
    let apoio = -forca * (corrida ? 0.014 + 0.012 * ext + 0.009 * cos(2 * fase - 2.2) : salto ? 0.024 * (1 - impulso) : 0.012 + 0.008 * sin(2 * fase));
    for (const p of pernas) { const lim = p.preparar(ciclo, ritmo, forca, inclinacao, energia, mao, ext), k = max(0, 0.018 - abs(apoio - lim)); apoio = min(apoio, lim) - k * k / 0.072; }
    const ar = (x, a) => sin(PI * limitar((x - a) / (1 - a), 0, 1)) ** 2, ex = 0.064 * energia, susp = corrida ? (0.021 + 0.044 * energia + 0.020 * ext) * ar(volta(f - ex), 0.79 - 2 * ex - 0.10 * ext) : passo || salto ? 0 : 0.008 * ar(volta(2 * f), 0.856);
    modelo.position.y = apoio + forca * susp; for (const p of pernas) p.resolver(apoio); respirar(t, forca, fase, corrida, passo, impulso, energia, salto);
  }
  const juntas = []; modelo.traverse((o) => { if (o.isBone) juntas.push([o, new T.Quaternion()]); }); const p0 = new T.Vector3(), q0 = new T.Quaternion(), fase = { passo: 0, trote: 0, galope: 0 }; let saltando = 0;
  const guardar = () => { for (const [o, q] of juntas) q.copy(o.quaternion); p0.copy(modelo.position); q0.copy(modelo.quaternion); }, misturar = (k) => { for (const [o, q] of juntas) o.quaternion.slerp(q, 1 - k); modelo.position.lerp(p0, 1 - k); modelo.quaternion.slerp(q0, 1 - k); };
  /** estado: v (m/s), mao (perna que lidera), salto (0..1 durante o voo; < 0 no chão), energia (0..1) */
  return (dt, t, { v, mao = 0, salto = -1, energia = 0 }) => {
    const eT = suave(2.4, 5, v), eG = suave(5.5, 16, v), dist = v * dt / h; fase.passo += dist / passada('passo', 0); fase.trote += dist / passada('trote', eT); fase.galope += dist / passada('galope', eG);
    const passo = () => mover(t, 'passo', fase.passo, suave(0, 1.0, v), 0, mao, 0), trote = () => mover(t, 'trote', fase.trote, 1, 0, mao, eT), galope = () => mover(t, 'galope', fase.galope, 1, energia, mao, eG);
    const k1 = suave(1.7, 2.5, v), k2 = suave(4.6, 5.9, v); if (k1 <= 0) passo(); else if (k1 < 1) { passo(); guardar(); trote(); misturar(k1); } else if (k2 <= 0) trote(); else if (k2 < 1) { trote(); guardar(); galope(); misturar(k2); } else galope();
    saltando = seguir(saltando, salto >= 0 ? 1 : 0, salto >= 0 ? 16 : 11, dt); if (saltando > 0.02) { guardar(); mover(t, 'salto', limitar(salto < 0 ? 0.62 : mistura(0.10, 0.62, salto), 0, 1), 1, 0, mao, 0); misturar(saltando); if (salto >= 0) fase.galope = Math.round(fase.galope) + 0.30; }
    return fase;
  };
}

// As peças do Tesourinha, esculpidas por campo de distância. Cada peça nasce na origem da sua junta, olhando para +z.
import * as T from 'three';
import { une, tira, elipsoide, capsula, caixaR, malhar } from '../../nucleo/esculpir.js';

export const MED = { coxa: 0.31, canela: 0.3, braco: 0.2, antebraco: 0.2, tronco: 0.41, pe: 0.075, quadrilX: 0.092, ombroX: 0.185, ombroY: 0.335 };
export const PARTE = { cabeca: 0, rosto: 1, gola: 2, tronco: 3, braco: 4, manopla: 5, coxa: 6, canela: 7, pe: 8, lamina: 9 };

const toro = (x, y, z, R, r, achata = 1) => Math.hypot(Math.hypot(x, z) - R, y * achata) - r;

const FORMAS = {
  // capuz com bico curto na frente e crista penteada para trás
  cabeca: [(x, y, z) => {
    let d = elipsoide(x, y - 0.235, z + 0.012, 0.232, 0.245, 0.248);
    d = une(d, capsula(x, y, z, [0, 0.385, 0.13], [0, 0.318, 0.385], 0.085, 0.012, 1.7), 0.09);
    d = une(d, capsula(x, y, z, [0, 0.42, -0.06], [0, 0.4, -0.37], 0.095, 0.012), 0.1);
    d = une(d, capsula(x, y, z, [0.1, 0.36, -0.12], [0.15, 0.3, -0.33], 0.07, 0.01), 0.06);
    return tira(d, elipsoide(x, y - 0.185, z - 0.25, 0.168, 0.132, 0.17), 0.03);
  }, 0.0165, [0.32, -0.06, -0.45], [0.32, 0.56, 0.45]],
  rosto: [(x, y, z) => elipsoide(x, y - 0.2, z - 0.02, 0.196, 0.19, 0.178), 0.03, [0.25, -0.03, -0.2], [0.25, 0.44, 0.25]],
  gola: [(x, y, z) => { const s = y - 0.03 - z * 0.12; let d = toro(x, s, z - 0.005, 0.135, 0.064, 1.05); d = une(d, toro(x, s - 0.062 + z * 0.1, z - 0.012, 0.148, 0.046), 0.03); return une(d, elipsoide(x, y - 0.0, z + 0.17, 0.07, 0.06, 0.05), 0.03); }, 0.0155, [0.26, -0.1, -0.28], [0.26, 0.2, 0.26]],
  tronco: [(x, y, z) => {
    let d = elipsoide(x, y - 0.24, z, 0.172, 0.17, 0.122); d = une(d, elipsoide(x, y - 0.03, z, 0.142, 0.12, 0.112), 0.09); d = une(d, capsula(x, y, z, [0, 0.345, -0.01], [0.17, 0.33, -0.01], 0.075, 0.07), 0.06);
    const cinto = toro(x, y - 0.07, z, 0.122, 0.022, 0.62); d = une(d, cinto, 0.012); return une(d, caixaR(x, y - 0.07, z - 0.148, 0.034, 0.028, 0.012, 0.01), 0.006);
  }, 0.0155, [0.3, -0.14, -0.2], [0.3, 0.46, 0.22]],
  braco: [(x, y, z) => une(capsula(x, y, z, [0, 0, 0], [0, -0.2, 0], 0.068, 0.052), elipsoide(x, y + 0.17, z, 0.066, 0.045, 0.066), 0.03), 0.017, [0.1, -0.29, -0.1], [0.1, 0.1, 0.1]],
  manopla: [(x, y, z) => {
    let d = capsula(x, y, z, [0, 0, 0], [0, -0.17, 0], 0.047, 0.062); d = une(d, toro(x, y + 0.045, z, 0.045, 0.021), 0.012); d = une(d, toro(x, y + 0.15, z, 0.052, 0.019), 0.01);
    d = une(d, elipsoide(x, y + 0.235, z - 0.006, 0.058, 0.066, 0.062), 0.03); return une(d, capsula(x, y, z, [0, -0.215, 0.05], [0, -0.26, 0.052], 0.022, 0.02), 0.02);
  }, 0.0135, [0.1, -0.34, -0.1], [0.1, 0.08, 0.11]],
  coxa: [(x, y, z) => une(capsula(x, y, z, [0, 0, 0], [0, -0.3, 0], 0.088, 0.072), elipsoide(x, y + 0.24, z, 0.093, 0.07, 0.093), 0.05), 0.018, [0.12, -0.4, -0.13], [0.12, 0.12, 0.13]],
  canela: [(x, y, z) => { let d = capsula(x, y, z, [0, 0, 0], [0, -0.29, 0.0], 0.062, 0.045); d = une(d, elipsoide(x, y + 0.1, z + 0.022, 0.056, 0.09, 0.05), 0.03); return une(d, toro(x, y + 0.2, z, 0.05, 0.021), 0.015); }, 0.016, [0.1, -0.37, -0.11], [0.1, 0.09, 0.11]],
  pe: [(x, y, z) => { let d = elipsoide(x, y + 0.022, z - 0.045, 0.058, 0.05, 0.12); d = une(d, capsula(x, y, z, [0, -0.03, 0.12], [0, 0.0, 0.2], 0.036, 0.013), 0.04); d = une(d, elipsoide(x, y - 0.01, z, 0.053, 0.055, 0.056), 0.03); return tira(d, y + 0.072 < 0 ? y + 0.072 : -(y + 0.072), 0.008); }, 0.014, [0.09, -0.1, -0.12], [0.09, 0.08, 0.25]],
};
FORMAS.pe[0] = (x, y, z) => { let d = elipsoide(x, y + 0.022, z - 0.045, 0.058, 0.055, 0.12); d = une(d, capsula(x, y, z, [0, -0.03, 0.12], [0, 0.0, 0.2], 0.036, 0.013), 0.04); d = une(d, elipsoide(x, y - 0.01, z, 0.053, 0.055, 0.056), 0.03); return Math.max(d, -(y + 0.072)); };

/** Lâmina de vento: pena curva presa ao antebraço, apontando para trás do cotovelo. */
function lamina() {
  const s = new T.Shape(); s.moveTo(0, -0.17); s.quadraticCurveTo(0.135, -0.1, 0.15, 0.08); s.quadraticCurveTo(0.16, 0.24, 0.05, 0.4); s.quadraticCurveTo(0.075, 0.2, 0.045, 0.08); s.quadraticCurveTo(0.03, -0.05, 0, -0.17);
  const g = new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 }); g.translate(0.05, 0, -0.006); return g;
}

let prontas = null;
export function pecas() {
  if (prontas) return prontas; prontas = {};
  for (const [nome, [f, cel, min, max]] of Object.entries(FORMAS)) prontas[nome] = malhar(f, { min: [-min[0], min[1], min[2]], max, cel });
  prontas.lamina = lamina(); return prontas;
}

/** Cores por posição: bordas nítidas em qualquer distância. */
export const PINTURA = /* glsl */`
uniform int uParte;
const vec3 TINTA = vec3(.028,.045,.155), MARFIM = vec3(.86,.77,.6), VERMELHO = vec3(.72,.075,.04), PELE = vec3(.4,.185,.085), LATAO = vec3(.78,.44,.1), CINZA = vec3(.12,.125,.23), COURO = vec3(.2,.075,.04), VENTO = vec3(.45,.82,.8);
float lim(float a, float x){ return step(a, x); }
vec3 pintar(vec3 p, vec3 base){
  float ax = abs(p.x);
  if (uParte == 0) { // capuz: tinta em cima, faixa marfim nas bochechas, bico de latão
    vec3 c = mix(MARFIM, TINTA, lim(.15 + .55 * max(0., -p.z) + .1 * ax, p.y));
    c = mix(c, VERMELHO, lim(.0, .012 - abs(p.y - (.15 + .55 * max(0., -p.z) + .1 * ax))));
    return mix(c, LATAO, lim(.3, p.z) * lim(.26, p.y));
  }
  if (uParte == 1) return mix(PELE, PELE * .55, lim(.255, p.y));
  if (uParte == 2) return VERMELHO * (.86 + .14 * lim(0., sin((p.y + p.z * .12) * 95.)));
  if (uParte == 3) { // casaco aberto sobre túnica marfim, cinto vermelho com fivela
    float peito = lim(ax, .045 + .16 * max(0., p.y - .12)) * lim(.02, p.z);
    vec3 c = mix(TINTA, MARFIM, peito);
    float debrum = lim(abs(ax - (.045 + .16 * max(0., p.y - .12))), .008) * lim(.02, p.z); c = mix(c, LATAO, debrum);
    c = mix(c, VERMELHO, lim(abs(p.y - .07), .036));
    return mix(c, LATAO, lim(ax, .036) * lim(abs(p.y - .07), .03) * lim(.13, p.z));
  }
  if (uParte == 4) return mix(TINTA, MARFIM, lim(abs(p.y + .165), .016));
  if (uParte == 5) { vec3 c = mix(VERMELHO, LATAO, max(lim(abs(p.y + .045), .017), lim(abs(p.y + .15), .016))); return mix(c, COURO, lim(p.y, -.178)); }
  if (uParte == 6) return CINZA * (1. + .25 * lim(.055, ax));
  if (uParte == 7) return mix(CINZA, MARFIM * (.88 + .12 * lim(0., sin(p.y * 130. + p.x * 25.))), lim(p.y, -.075));
  if (uParte == 8) return mix(VERMELHO * .8, COURO * .7, lim(p.y, -.052));
  return mix(vec3(.8,.84,.88), VENTO, lim(.115, p.x));
}`;

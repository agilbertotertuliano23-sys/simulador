// Percurso: portais em sequência pelo cinturão, o cargueiro partido no meio e a estação no fim.
import * as T from 'three';
export const PORTAIS = [[0, 0, -400], [120, 40, -920], [-60, 110, -1460], [-260, 20, -1980], [-170, -120, -2500], [80, -60, -2985], [80, -60, -3255], [330, 60, -3780], [420, 200, -4320], [200, 160, -4860], [-80, 40, -5320], [-240, -100, -5860], [-60, -160, -6400], [110, -50, -6900], [150, 0, -7440]].map((p) => new T.Vector3(...p));
export const DESTROCO = { x: 80, y: -60, z0: -3000, z1: -3240 }, ESTACAO = { x: 150, y: 0, z: -7440 }, RAIO_PORTAL = 17;
export const TRILHA = new T.CatmullRomCurve3([new T.Vector3(0, 0, 160), new T.Vector3(0, 0, -60), ...PORTAIS, new T.Vector3(150, 0, -7600)], false, 'centripetal');
/** Pontos da trilha a cada ~20 m, para medir distância e guiar o piloto. */
export const PONTOS = TRILHA.getSpacedPoints(420);
export const DIR = PORTAIS.map((p, i) => { const a = i ? PORTAIS[i - 1] : new T.Vector3(0, 0, 0), b = PORTAIS[i + 1] || new T.Vector3(150, 0, -7700); return b.clone().sub(a).normalize(); });

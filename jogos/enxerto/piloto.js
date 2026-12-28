// Quem joga na demonstração: escolhe o alvo mais perto da mira, acompanha e atira quando está firme.
import * as T from 'three';
import { compensar } from './balistica.js';

const a = new T.Vector3(), m = new T.Vector3();
export const erroAte = (cam, giro, p) => { a.copy(p).sub(cam); const y = Math.atan2(-a.x, -a.z), q = Math.atan2(a.y, Math.hypot(a.x, a.z)); return [Math.atan2(Math.sin(y - giro.y), Math.cos(y - giro.y)), q - giro.x]; };
export function escolher(alvos, proximo, cam, giro) { let m = null, dm = 9; for (const o of alvos.vivos) { if (!o.vivo || o.morto || o.t < 0.3 || o.some || (o.num && o.num !== proximo)) continue; const [x, y] = erroAte(cam, giro, o.c), d = Math.hypot(x, y) - (o.tipo === 'ouro' ? 0.25 : 0) - o.t / o.dura * 0.15; if (d < dm) { dm = d; m = o; } } return m; }
/** Devolve { dy, dx, atira, mirar } para este quadro. */
export function pilotar(M, dt, { alvos, proximo, cam, giro }) {
  if (!M.o?.vivo || M.o.morto || M.o.some || (M.o.num && M.o.num !== proximo)) { M.o = escolher(alvos, proximo, cam, giro); M.firme = 0; M.t = 0; } if (!M.o) return { dx: 0, dy: 0, atira: false, mirar: false }; M.t += dt;
  const [x, y] = erroAte(cam, giro, compensar(M.o, cam, m)), k = 1 - Math.exp(-(M.t < 0.35 ? 5 : 10) * dt); M.firme = Math.hypot(x, y) < 0.22 * M.o.R / M.o.dist ? M.firme + dt : 0; return { dx: x * k, dy: y * k, atira: M.firme > (M.o.dist > 200 ? 0.45 : 0.16), mirar: M.o.dist > 84, longe: M.o.dist > 200 };
}

// As serpentes: vivem na água funda, ouvem as ondas e vão até onde a água se mexeu. A maré alta deixa que passem sobre os bancos.
import * as T from 'three';
import { sorteio } from '../../nucleo/ruido.js';
import { limitar, seguir, suave } from '../../nucleo/util.js';
import { VEL } from './onda.js';

const NOS = 30, ELO = 4.3, CASAS = [[350, 500], [640, 500], [490, 640], [742, 560], [505, 250], [210, 760]], MIN = 0.80;
const LARG = Array.from({ length: NOS }, (_, i) => { const u = i / (NOS - 1); return u < 0.07 ? 3.2 + u * 34 : u < 0.14 ? 5.6 - (u - 0.07) * 16 : 4.5 + 2.2 * Math.max(0, Math.sin((u - 0.14) / 0.86 * 3.1416)) ** 0.8 - Math.max(0, u - 0.62) * 11; });

export class Serpentes {
  constructor(u, mapa) {
    this.mapa = mapa; const n = CASAS.length, P = new Float32Array(n * NOS * 6), Q = new Float32Array(n * NOS * 8), I = []; for (let s = 0; s < n; s++) for (let i = 0; i < NOS - 1; i++) { const a = (s * NOS + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new T.BufferGeometry(); this.aP = new T.BufferAttribute(P, 3); this.aQ = new T.BufferAttribute(Q, 4); g.setAttribute('position', this.aP); g.setAttribute('q', this.aQ); g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(), 1); this.g = g;
    this.malha = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, side: T.DoubleSide, depthTest: false, depthWrite: false, vertexShader: 'uniform vec2 uOrigem,uTam; attribute vec4 q; varying vec4 vQ; void main(){ vQ=q; gl_Position=vec4((position.xy-uOrigem)/uTam*2.-1.,0.,1.); }',
      fragmentShader: `precision highp float; uniform float uT; varying vec4 vQ; void main(){ float u=vQ.x, v=vQ.y, a=abs(v), i=u*${NOS - 1}.; float corpo=.80; if(u>.10&&u<.17) corpo=1.; if(a>corpo&&fract(i*2.)>.45) discard;
        vec3 fundo=vec3(.030,.120,.150), lombo=vec3(.055,.215,.245), claro=vec3(.170,.430,.420); vec3 c=mix(lombo,fundo,smoothstep(.10,.85,a)); float faixa=step(fract(i*.72),.30)*step(a,.78); c=mix(c,claro*.72,faixa*.55); c=mix(c,claro,step(a,.17)*step(.09,u)*step(.35,fract(i*1.5))); c=mix(c,fundo*.7,step(.66,a)); if(u<.075){ c=mix(lombo*1.15,fundo,smoothstep(.3,.95,a)); float o=step(abs(a-.50),.17)*step(abs(u-.040),.011); c=mix(c,mix(vec3(.55,.80,.70),vec3(1.,.62,.16),vQ.w),o); }
        float prof=vQ.z; c=mix(c,vec3(.060,.270,.300),prof*.62); gl_FragColor=vec4(c,mix(.94,.34,prof)*smoothstep(1.,.90,u)); }` })); this.malha.frustumCulled = false; this.malha.renderOrder = 2; this.reiniciar(0);
  }
  reiniciar(n = CASAS.length) { const r = this.r = sorteio(31); this.ativas = n; this.l = CASAS.slice(0, n).map(([x, y], k) => ({ k, casa: { x, y }, x, y, a: r() * 6.28, v: 20, f: r() * 6, estado: 'ronda', t: 0, tona: 0, fundo: 1, alvo: { x, y }, pts: Array.from({ length: NOS }, (_, i) => ({ x: x - i * ELO, y })) })); this.g.setDrawRange(0, n * (NOS - 1) * 6); }
  /** Chegou som? `e` = {x, y, t, amp}: a onda viaja e enfraquece com a distância. */
  ouvir(eventos, t) { let n = 0; for (const e of eventos) for (const s of this.l) { const b = 1 << s.k; if (e.ouviu & b) continue; const d = Math.hypot(e.x - s.x, e.y - s.y); if (t - e.t < d / VEL) continue; e.ouviu |= b; const a = e.amp * Math.exp(-d / 96); if (a < 0.34 || s.estado === 'foge') continue; if (s.estado === 'ronda' && !e.pedra) n++; const forte = s.estado === 'caca' || (s.estado === 'curiosa' && !e.pedra && s.t < 5) || a > 1.25; s.estado = e.pedra ? 'curiosa' : forte ? 'caca' : 'curiosa'; s.t = 0; s.alvo = { x: e.x, y: e.y }; s.isca = !!e.pedra; } return n; }
  atualizar(dt, t, nivel, jog, onda) {
    const M = this.mapa, prof = (x, y) => nivel - M.altura(x, y); let morde = null; this.perigo = 0;
    for (const s of this.l) {
      s.t += dt; s.f += dt * (2.2 + s.v * 0.075); const dj = Math.hypot(jog.x - s.x, jog.y - s.y), raso = prof(jog.x, jog.y) < 0.22;
      if (s.estado === 'caca') { if (dj < 46 && !raso && jog.anda) { s.alvo = { x: jog.x, y: jog.y }; s.t = Math.min(s.t, 1); } if (s.t > 5) { s.estado = 'curiosa'; s.t = 0; } } else if (s.estado === 'curiosa') { if (s.t > (s.isca ? 6 : 5)) { s.estado = 'ronda'; s.t = 9; s.isca = false; } } else if (s.estado === 'foge') { if (s.t > 10) { s.estado = 'ronda'; s.t = 9; } } else if (dj < 24 && !raso && jog.anda) { s.estado = 'caca'; s.t = 0; s.alvo = { x: jog.x, y: jog.y }; }
      if (s.estado === 'ronda' && (s.t > 8 || Math.hypot(s.alvo.x - s.x, s.alvo.y - s.y) < 16)) { s.t = 0; for (let i = 0; i < 12; i++) { const a = this.r() * 6.283, d = 30 + this.r() * 120, x = s.casa.x + Math.cos(a) * d, y = s.casa.y + Math.sin(a) * d; if (prof(x, y) > 1.3) { s.alvo = { x, y }; break; } } }
      const chega = Math.hypot(s.alvo.x - s.x, s.alvo.y - s.y), quer = s.estado === 'caca' ? 58 : s.estado === 'foge' ? 70 : s.estado === 'curiosa' ? (chega < 18 ? 16 : 40) : 19; s.v = seguir(s.v, quer, 2.2, dt);
      // leme: prefere o rumo do alvo, mas só por onde há água para o corpo
      const p0 = prof(s.x, s.y), qa = Math.atan2(s.alvo.y - s.y, s.alvo.x - s.x) + (chega < 18 ? 1.5 : 0); let melhor = s.a, nota = -1e9; for (let i = -8; i <= 8; i++) { const a = s.a + i * 0.19, p1 = prof(s.x + Math.cos(a) * 9, s.y + Math.sin(a) * 9), p2 = prof(s.x + Math.cos(a) * 22, s.y + Math.sin(a) * 22), q = Math.cos(a - qa) * 2.2 - Math.abs(i) * 0.05 - (p1 < MIN ? 6 + (MIN - p1) * 9 : 0) - (p2 < MIN ? 2.4 : 0) + (p0 < MIN + 0.2 ? Math.min(p2, 1.8) * 2.4 : 0); if (q > nota) { nota = q; melhor = a; } } const giro = Math.atan2(Math.sin(melhor - s.a), Math.cos(melhor - s.a)); s.a += limitar(giro, -1, 1) * (2.4 + s.v * 0.05) * dt; const a = s.a + Math.sin(s.f) * 0.34; let nx = s.x + Math.cos(a) * s.v * dt, ny = s.y + Math.sin(a) * s.v * dt; const p1 = prof(nx, ny); if (p1 < MIN * 0.92 && p1 < p0) { nx = s.x; ny = s.y; s.a += dt * 3 * (s.k % 2 ? 1 : -1); } s.x = nx; s.y = ny;
      s.tona = seguir(s.tona, s.estado === 'caca' ? 1 : s.estado === 'curiosa' ? 0.45 : 0, 1.8, dt); s.fundo = limitar((prof(s.x, s.y) - 0.7) / 1.8, 0, 1) * (1 - s.tona * 0.85); s.pts[0].x = s.x; s.pts[0].y = s.y; for (let i = 1; i < NOS; i++) { const p = s.pts[i], q = s.pts[i - 1], dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1; p.x = q.x + dx / l * ELO; p.y = q.y + dy / l * ELO; }
      if (onda && s.tona > 0.25) { const f = s.tona * s.v * dt * 0.030; onda.bater(s.x + Math.cos(a) * 3, s.y + Math.sin(a) * 3, f, 4, Math.cos(a), Math.sin(a)); }
      if (dj < 190) this.perigo = Math.max(this.perigo, s.estado === 'caca' ? 1 - dj / 260 : s.estado === 'curiosa' ? 0.45 - dj / 520 : 0); if (dj < 10 && s.estado !== 'foge' && prof(jog.x, jog.y) > 0.30) morde = s;
    } return morde;
  }
  espantar(s, jog) { s.estado = 'foge'; s.t = 0; const a = Math.atan2(s.y - jog.y, s.x - jog.x); s.alvo = { x: s.casa.x, y: s.casa.y }; s.a = a; }
  /** Malha dos corpos e as barbatanas que aparecem quando sobem. */
  pintar(tela, folha) {
    let k = 0; for (const s of this.l) { for (let i = 0; i < NOS; i++, k++) { const p = s.pts[i], q = s.pts[Math.max(0, i - 1)], r = s.pts[Math.min(NOS - 1, i + 1)], dx = q.x - r.x, dy = q.y - r.y, l = Math.hypot(dx, dy) || 1, w = Math.max(0.6, LARG[i]), px = p.x + (i ? 0 : dx / l * 3), py = p.y + (i ? 0 : dy / l * 3); this.aP.setXYZ(k * 2, px - dy / l * w, py + dx / l * w, 0); this.aP.setXYZ(k * 2 + 1, px + dy / l * w, py - dx / l * w, 0); const u = i / (NOS - 1); this.aQ.setXYZW(k * 2, u, -1, s.fundo, s.estado === 'caca' ? 1 : 0); this.aQ.setXYZW(k * 2 + 1, u, 1, s.fundo, s.estado === 'caca' ? 1 : 0); }
      if (s.tona > 0.35) for (const [i, f] of [[5, 0], [10, 1], [15, 2]]) { const p = s.pts[i], q = s.pts[i - 1]; if (tela.ve(p.x, p.y)) tela.desenhos.por(folha.barbatana[f], p.x, p.y, { vira: q.x < p.x, sub: Math.round((1 - suave(0.35, 0.95, s.tona)) * 12), a: 1 }); } }
    this.aP.needsUpdate = this.aQ.needsUpdate = true;
  }
}

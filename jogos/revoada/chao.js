// O piso da fazenda, pintado por posição: tijolo com café secando, terra do trigal, salina rachada e campina em volta.
import * as T from 'three';
import { tinta } from './materiais.js';
import { AREAS } from './constantes.js';

const c = (h) => { const k = new T.Color(h); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
const A = (n) => `vec4(${[AREAS[n].x0, AREAS[n].z0, AREAS[n].x1, AREAS[n].z1].map((v) => v.toFixed(1)).join(',')})`;

/** Clareiras do trigal: x, z, raio. O caminho central serpenteia em torno de x = 0. */
export const CLAREIRAS = [[0, -20, 5], [-11, -27, 5], [11, -32, 5.4], [-9, -41, 5], [8, -45, 4.6], [0, -35, 5.4]];
export const caminho = (z) => 1.6 * Math.sin((z + 14) * 0.22) * Math.min(1, Math.max(0, Math.min(-14 - z, z + 52) / 6));

const PISO = /* glsl */`
float sorteio(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(sorteio(i), sorteio(i+vec2(1,0)), f.x), mix(sorteio(i+vec2(0,1)), sorteio(i+vec2(1,1)), f.x), f.y); }
float dentro(vec2 p, vec4 a){ vec2 d = min(p - a.xy, a.zw - p); return min(d.x, d.y); }
vec3 campina(vec2 p){ float n = ruido(p * .35) * .6 + ruido(p * 1.3) * .4; vec3 k = mix(${c('#4d8a5b')}, ${c('#7fa95a')}, smoothstep(.38, .62, n));
  float tufo = step(.86, sorteio(floor(p * 5.))) * step(.4, fract(p.y * 5.)); return mix(k, ${c('#3a6f52')}, tufo * .6); }
vec3 terreiro(vec2 p){
  vec2 q = p / vec2(.8, .4), larg = min(fwidth(q) * 1.02, vec2(.3)); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q), i = floor(q); float s = sorteio(i);
  vec3 k = mix(${c('#b9603f')}, ${c('#d5835a')}, s); k = mix(k, ${c('#9c4c38')}, step(.88, s)); k = mix(${c('#8a4a3a')}, k, min(step(max(.035, larg.x), f.x), step(max(.07, larg.y), f.y))); k *= .92 + .16 * ruido(p * .6);
  vec2 m = abs(vec2(abs(p.x) - 8.1, p.y - 2.1)) - vec2(3.2, 5.2); float borda = max(m.x, m.y) + .25 * ruido(p * 2.2); // café espalhado, riscado pelo rodo
  if (borda < 0.) { float risco = sin(p.x * 11. + .5 * sin(p.y * 1.3)); vec3 cafe = mix(${c('#4a2320')}, ${c('#7a3426')}, smoothstep(-.4, .5, risco)); cafe = mix(cafe, ${c('#b8452f')}, step(.9, sorteio(floor(p * 9.)))); k = mix(cafe, k, smoothstep(-.12, -.02, borda) * .55); }
  return k; }
vec3 trilha(vec2 p){ vec3 k = mix(${c('#c9995c')}, ${c('#dcb679')}, smoothstep(.35, .65, ruido(p * .9))); return mix(k, ${c('#a97743')}, step(.982, sorteio(floor(p * 6.))) * .7); }
vec3 trigal(vec2 p, float aberto){ vec3 k = mix(${c('#9a7434')}, ${c('#b98d3e')}, smoothstep(.4, .6, ruido(p * 1.1))); return mix(k, trilha(p), aberto); }
vec3 salina(vec2 p){
  vec2 i = floor(p / 2.1), f = fract(p / 2.1); float d1 = 9., d2 = 9.; vec2 id = i;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), s = vec2(sorteio(i + o + 50.), sorteio(i + o + 67.3)); float d = length(o + .15 + .7 * s - f); if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d; }
  float r = d2 - d1; vec3 k = mix(${c('#efd9d3')}, ${c('#e3c3c4')}, sorteio(id + 9.)); k = mix(k, ${c('#cfa6b0')}, smoothstep(.08, .12, r) * (1. - smoothstep(.12, .19, r)) * .6); k = mix(k, ${c('#fff8f0')}, 1. - smoothstep(.03, .1, r));
  vec2 m = abs(vec2(abs(p.x) - 13.9, mod(p.y + 96., 8.) - 4.)) - vec2(4.3, 3.1); float b = max(m.x, m.y); // tanques de evaporação dos lados
  if (b < 0.) { float tq = sorteio(vec2(floor((p.y + 96.) / 8.) + 3., sign(p.x) + 5.)); vec3 agua = mix(${c('#5fc4bd')}, ${c('#d9869a')}, step(.5, tq)); agua *= .9 + .16 * ruido(p * .9 + uTempo * .12); float br = ruido(vec2(p.x * 1.3 + uTempo * .35, p.y * 5. + .6 * sin(p.x * 1.7 + uTempo * .8))); agua = mix(agua, ${c('#f3fbf0')}, step(.86, br) * .75); k = mix(agua, ${c('#ffffff')}, smoothstep(-.3, -.22, b)); }
  return k; }
vec3 pintar(vec3 v, vec3 base){
  vec2 p = v.xz; float tremor = (ruido(p * 1.6) - .5) * .5; float a = dentro(p, ${A('terreiro')}); if (a > -.5) return terreiro(p);
  a = dentro(p, ${A('trigal')}) + .6 + tremor;
  if (a > 0.) {
    float cx = 1.6 * sin((p.y + 14.) * .22) * clamp(min(-14. - p.y, p.y + 52.) / 6., 0., 1.), livre = 1.75 - abs(p.x - cx);
    ${CLAREIRAS.map(([x, z, r]) => `livre = max(livre, ${r.toFixed(1)} - length(p - vec2(${x.toFixed(1)}, ${z.toFixed(1)})));`).join(' ')}
    return trigal(p, smoothstep(-.35, .25, livre + tremor));
  }
  if (dentro(p, ${A('salina')}) > -.6 + tremor) return salina(p);
  return mix(campina(p), trilha(p), step(abs(p.x), 3.2 + tremor) * step(p.y, 9.) * step(-60., p.y));
}`;

export function criarChao() {
  const g = new T.PlaneGeometry(150, 190); g.rotateX(-Math.PI / 2); g.translate(0, 0, -44);
  const m = new T.Mesh(g, tinta({ pintar: PISO, borda: 0, recorte: 0.5, chave: 'chao' })); m.receiveShadow = true; m.renderOrder = 1; return m; // por último: só pinta o que aparece
}

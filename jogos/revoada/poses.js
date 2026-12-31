// Poses do Tesourinha, em função do que ele está fazendo. Ângulos em radianos; coxa/ombro negativos = para a frente.
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const curva = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const sai = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export const NEUTRA = { incl: 0, torce: 0, tomba: 0, alto: 0, cabX: 0, cabY: 0, gira: 0,
  ombEx: 0, ombEy: 0, ombEz: 0.2, cotE: -0.4, ombDx: 0, ombDy: 0, ombDz: -0.2, cotD: -0.4, coxE: 0, joeE: 0.1, coxD: 0, joeD: 0.1, abre: 0.06 };

function parado(t) {
  const r = sin(t * 2.4);
  return { incl: 0.1 + r * 0.015, torce: -0.28, cabY: 0.24, cabX: -0.03 + r * 0.02, ombEx: -0.62 + r * 0.03, ombEz: 0.3, cotE: -1.15, ombDx: 0.18 - r * 0.03, ombDz: -0.42, cotD: -0.95, coxE: -0.42, joeE: 0.62, coxD: 0.12, joeD: 0.42, abre: 0.13 };
}
/** f = fase da passada (2π = dois passos); v = 0..1 da velocidade cheia. */
function correndo(f, v) {
  const p = (a) => ({ cox: -(0.22 + 0.95 * sin(a)) * v, joe: 0.22 + 1.5 * Math.max(0, cos(a)) * v }), E = p(f), D = p(f + PI), b = sin(f);
  return { incl: 0.16 + 0.34 * v, torce: 0.2 * b * v, tomba: 0.05 * cos(f), alto: 0.07 * Math.abs(cos(f)) * v, cabX: -0.24 * v, cabY: -0.16 * b * v,
    ombEx: 0.55 * v + 0.62 * b * v, ombEz: 0.34, cotE: -0.95 - 0.3 * b, ombDx: 0.55 * v - 0.62 * b * v, ombDz: -0.34, cotD: -0.95 + 0.3 * b, coxE: E.cox, joeE: E.joe, coxD: D.cox, joeD: D.joe, abre: 0.05 };
}
function investida(k) {
  const g = sin(PI * Math.min(1, k)); // corpo quase deitado, braços viram asas
  return { incl: 1.02, tomba: 0, alto: 0.12 * g, cabX: -0.72, ombEx: 1.05, ombEz: 0.62, cotE: -0.12, ombDx: 1.05, ombDz: -0.62, cotD: -0.12, coxE: -1.0, joeE: 1.5, coxD: 0.75, joeD: 0.35, abre: 0.04 };
}
function golpe(n, k) {
  const base = { incl: 0.34, cabX: -0.18, coxE: -0.85, joeE: 0.85, coxD: 0.55, joeD: 0.3, abre: 0.1, alto: 0 };
  if (n === 2) { // pião: braços abertos em asa, um pé só, volta inteira
    const g = sai((k - 0.12) / 0.7), a = curva(k / 0.16) * (1 - curva((k - 0.82) / 0.18));
    return { ...base, gira: 2 * PI * g, alto: 0.2 * sin(PI * Math.min(1, k / 0.85)), incl: 0.14, tomba: 0.12 * sin(2 * PI * g), ombEx: -0.15, ombEz: 0.3 + 1.2 * a, cotE: -0.12, ombDx: -0.15, ombDz: -0.3 - 1.2 * a, cotD: -0.12, coxE: -0.95 * a, joeE: 1.6 * a, coxD: 0.05, joeD: 0.18 };
  }
  if (n === 3) { // tesourada: abre os dois braços, salta e cruza
    const a = curva(k / 0.3), c = sai((k - 0.3) / 0.28), y = 1.75 * a - 2.45 * c;
    return { ...base, alto: 0.34 * sin(PI * Math.min(1, k / 0.75)), incl: -0.22 * a + 0.72 * c, ombEx: -1.45, ombEy: y, ombDx: -1.45, ombDy: -y, cotE: -0.35, cotD: -0.35, ombEz: 0, ombDz: 0, coxE: -1.1 + 0.4 * c, joeE: 1.35 - 0.6 * c, coxD: 0.35, joeD: 1.0 - 0.5 * c };
  }
  const s = n === 0 ? -1 : 1, a = curva(k / 0.25), c = sai((k - 0.25) / 0.35), y = s * (1.25 * a - 2.5 * c);
  const forte = { x: -1.42, y: y * 0.75, z: 0, c: -0.22 }, livre = { x: 0.7, z: 0.6, c: -1.1 };
  const p = { ...base, torce: y * 0.52, cabY: -y * 0.4 };
  if (s < 0) Object.assign(p, { ombDx: forte.x, ombDy: forte.y, ombDz: 0, cotD: forte.c, ombEx: livre.x, ombEz: livre.z, cotE: livre.c, coxE: 0.5, joeE: 0.35, coxD: -0.85, joeD: 0.85 });
  else Object.assign(p, { ombEx: forte.x, ombEy: forte.y, ombEz: 0, cotE: forte.c, ombDx: livre.x, ombDz: -livre.z, cotD: livre.c });
  return p;
}
/** Guarda do rebote: lâminas cruzadas na frente do rosto, joelhos dobrados. */
function rebote(k) { const a = sai(k / 0.16), t = sin(k * PI * 9) * 0.025; return { incl: 0.24 * a, cabX: -0.12 * a, ombEx: -1.38 * a + t, ombEy: -0.62 * a, ombEz: 0, cotE: -1.0 * a, ombDx: -1.38 * a - t, ombDy: 0.62 * a, ombDz: 0, cotD: -1.0 * a, coxE: -0.8 * a, joeE: 1.15 * a, coxD: 0.35 * a, joeD: 0.95 * a, abre: 0.2 }; }
/** O golpe volta: os braços se abrem de uma vez e o corpo sai do chão. */
function devolve(k) { const a = sai(k / 0.3), v = curva((k - 0.6) / 0.4); return { alto: 0.26 * sin(PI * Math.min(1, k / 0.7)), incl: -0.26 * a * (1 - v), cabX: -0.2 * a, ombEx: -1.35 + 0.5 * v, ombEy: (-0.62 + 2.3 * a) * (1 - 0.5 * v), ombEz: 0.2 * a, cotE: -0.9 + 0.75 * a, ombDx: -1.35 + 0.5 * v, ombDy: (0.62 - 2.3 * a) * (1 - 0.5 * v), ombDz: -0.2 * a, cotD: -0.9 + 0.75 * a, coxE: -0.55, joeE: 0.9, coxD: 0.4, joeD: 0.7, abre: 0.18 }; }
/** Rajada: puxa as lâminas para trás, agachado, e sobe cortando o ar de baixo para cima. */
function rajada(k) { const a = curva(k / 0.3), s = sai((k - 0.3) / 0.24), v = curva((k - 0.74) / 0.26), x = (1.0 * a - 3.3 * s) * (1 - 0.6 * v); return { alto: 0.24 * sin(PI * Math.min(1, Math.max(0, (k - 0.26) / 0.6))), incl: (0.62 * a - 0.8 * s) * (1 - v), cabX: -0.3 * a + 0.12 * s, ombEx: x, ombEy: -0.2 * s, ombEz: 0.42 - 0.3 * s, cotE: -0.35 + 0.2 * s, ombDx: x, ombDy: 0.2 * s, ombDz: -0.42 + 0.3 * s, cotD: -0.35 + 0.2 * s, coxE: -0.95 * a + 0.55 * s, joeE: 1.2 * a - 0.8 * s, coxD: 0.5 * a, joeD: 0.75 * a - 0.35 * s, abre: 0.12 }; }
const ferido = (k) => ({ incl: -0.4 * (1 - k), cabX: 0.35 * (1 - k), ombEx: -0.8, ombEz: 0.8, ombDx: -0.8, ombDz: -0.8, cotE: -0.6, cotD: -0.6, coxE: -0.5, joeE: 0.7, coxD: 0.3, joeD: 0.6, tomba: 0.16 });
const caido = (k) => { const c = curva(k * 1.6); return { incl: 1.25 * c, alto: 0, cabX: 0.4 * c, ombEx: -1.2 * c, ombDx: -1.2 * c, coxE: -1.3 * c, joeE: 2.3 * c, coxD: -1.2 * c, joeD: 2.3 * c }; };
function chamado(k) { const a = curva(k / 0.25); return { incl: -0.25 * a, cabX: -0.3 * a, ombEx: -2.7 * a, ombEz: 0.55, ombDx: -2.7 * a, ombDz: -0.55, cotE: -0.2, cotD: -0.2, coxE: -0.15, joeE: 0.25, coxD: 0.1, joeD: 0.2, alto: 0.12 * sin(PI * Math.min(1, k)), abre: 0.12 }; }
function festa(t) { const b = Math.abs(sin(t * 5)); return { incl: -0.1, cabX: -0.22, ombEx: -2.7, ombEz: 0.35 + 0.15 * b, ombDx: 0.3, ombDz: -0.9, cotE: -0.25, cotD: -1.7, coxE: -0.35 * b, joeE: 0.7 * b, coxD: 0, joeD: 0.12, alto: 0.2 * b, abre: 0.12 }; }

/** e = { acao, k (0..1 da ação), n (golpe do combo), fase, v, t } */
export function pose(e) {
  const p = e.acao === 'investida' ? investida(e.k) : e.acao === 'golpe' ? golpe(e.n, e.k) : e.acao === 'rebote' ? rebote(e.k) : e.acao === 'devolve' ? devolve(e.k) : e.acao === 'rajada' ? rajada(e.k) : e.acao === 'ferido' ? ferido(e.k) : e.acao === 'caido' ? caido(e.k) : e.acao === 'chamado' ? chamado(e.k) : e.acao === 'festa' ? festa(e.t) : e.v > 0.08 ? correndo(e.fase, Math.min(1, e.v)) : parado(e.t);
  return { ...NEUTRA, ...p };
}

// O fundo do mar: recife raso, talude, planície com o naufrágio e a fossa com as fontes quentes.
import * as T from 'three';
import { cristas, fbm, ruido, sorteio } from '../../nucleo/ruido.js';
import { curva } from '../../nucleo/esculpir.js';
import { limitar, suave } from '../../nucleo/util.js';
import { fatiar, espalhar } from '../../nucleo/ladrilhos.js';
import { pedra } from '../../nucleo/formas.js';
import { material } from './optica.js';

export const LIM = { x: 430, z0: -640, z1: 400 };
export const FONTES = [[-60, -452, 15], [-38, -470, 10], [-86, -478, 12], [120, -458, 14], [146, -478, 9]].map(([x, z, h]) => ({ x, z, h }));
export const NAUFRAGIO = { x: 78, z: -160, giro: 0.75 };
const PERFIL = curva([[-760, -120], [-640, -128], [-575, -158], [-520, -205], [-460, -226], [-405, -206], [-360, -150], [-310, -121], [-200, -114], [-60, -106], [5, -93], [48, -66], [88, -40], [150, -30], [235, -23], [320, -19], [420, -16]].map(([z, y]) => [z, y]), 400);
/** Onde há recife (0 a 1): cabeços arredondados separados por canais de areia. */
export const recife = (x, z) => suave(0.0, 0.17, fbm(x * 0.015 + 4, z * 0.015, 1, 2));
export function altura(x, z) {
  const zz = z + ruido(x * 0.006, 3.1) * 46 + ruido(x * 0.021, 8.2) * 13; let y = PERFIL(zz);
  const raso = suave(70, 130, zz), parede = Math.exp(-(((zz - 45) / 42) ** 2)) + Math.exp(-(((zz + 372) / 40) ** 2)) + Math.exp(-(((zz + 545) / 44) ** 2)), plano = suave(-320, -290, zz) * (1 - suave(-20, 20, zz)), fossa = 1 - suave(-430, -390, zz);
  y += fbm(x * 0.011, z * 0.011, 2, 3) * (6 + raso * 5) + parede * ((cristas(x * 0.021, y * 0.012, z * 0.021, 4) - 0.62) * 34 + fbm(x * 0.07, z * 0.07, 5, 3) * 7);
  if (raso > 0) { const c = recife(x, z); y += raso * (c * 6.5 + c * fbm(x * 0.045, z * 0.045, 2, 2) * 5 + fbm(x * 0.05, z * 0.05, 3, 3) * 1.8); } // cabeços de coral e canais de areia
  if (plano > 0) { const d = Math.hypot(x - NAUFRAGIO.x, z - NAUFRAGIO.z), livre = suave(38, 80, d); y += plano * livre * Math.max(0, cristas(x * 0.012, z * 0.012, 9, 4) - 0.66) * 46; }
  if (fossa > 0) y += fossa * (cristas(x * 0.024, z * 0.024, 7, 4) - 0.6) * 9; if (raso > 0) y = Math.min(y, -8.5); return y;
}
const V = new T.Vector3();
export function normal(x, z, e = 1.6) { return V.set(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize(); }

export function criarFundo(o) {
  const g = new T.Group(), N = 372, M1 = 176, M = 350, X0 = -LIM.x - 90, Z0 = LIM.z0 - 90, ZR = 62, dx = (LIM.x + 90) * 2 / N, W = N + 1, zj = (j) => (j <= M1 ? Z0 + (ZR - Z0) * j / M1 : ZR + (LIM.z1 + 90 - ZR) * (j - M1) / (M - M1)), H = new Float32Array(W * (M + 1)), pos = new Float32Array(H.length * 3), nor = new Float32Array(H.length * 3), idx = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) H[j * W + i] = altura(X0 + i * dx, zj(j)); // malha mais fina no recife, onde a gente passa perto
  const at = (i, j) => H[limitar(j, 0, M) * W + limitar(i, 0, N)]; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const k = (j * W + i) * 3; pos[k] = X0 + i * dx; pos[k + 1] = at(i, j); pos[k + 2] = zj(j); V.set((at(i - 1, j) - at(i + 1, j)) / (2 * dx), 1, (at(i, j - 1) - at(i, j + 1)) / (zj(Math.min(M, j + 1)) - zj(Math.max(0, j - 1)))).normalize(); nor[k] = V.x; nor[k + 1] = V.y; nor[k + 2] = V.z; }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); { const uv = new Float32Array(H.length * 2); for (let k = 0; k < H.length; k++) { const x = pos[k * 3], z = pos[k * 3 + 2]; uv[k * 2] = H[k] > -52 ? recife(x, z) : 0; } geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); } geo.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1));
  const uF = { uFonte: { value: FONTES.map((f) => new T.Vector3(f.x, altura(f.x, f.z) + 1.5, f.z)) } };
  const ROCHA = /* glsl */`vec3 a=abs(vN); vec3 dX=dFdx(vP), dY=dFdy(vP); vec2 q,x,y; if(a.y>.62){ q=vP.xz; x=dX.xz; y=dY.xz; } else if(a.x>a.z){ q=vP.zy; x=dX.zy; y=dY.zy; } else { q=vP.xy; x=dX.xy; y=dY.xy; }
    vec4 c1=textureGrad(uCampo,q*.013,x*.013,y*.013), c2=textureGrad(uCampo,q*.085,x*.085,y*.085), r1=textureGrad(uRelevo,q*.045,x*.045,y*.045), r2=textureGrad(uRelevo,q*.23,x*.23,y*.23);
    float raso=smoothstep(-46.,-24.,vP.y), fossa=smoothstep(-165.,-205.,vP.y);`;
  const mat = material(o, { uniforms: uF, antes: 'uniform vec3 uFonte[5];', cor: ROCHA + /* glsl */`float pe=max(smoothstep(.80,.62,n.y+(c1.r-.5)*.35),smoothstep(.35,.72,vUv.x+(c2.r-.5)*.9)*raso); vec2 g=(r1.xy*2.-1.)*(.35+pe*.9)+(r2.xy*2.-1.)*(.18+pe*.55); float on=sin(vP.x*1.1+c1.r*13.+vP.z*2.6+c2.r*2.)*(1.-pe)*smoothstep(.45,.62,c1.a+.12); vec3 t1=normalize(cross(n,vec3(.21,.3,.93))), t2=cross(n,t1); n=normalize(n+t1*(g.x+on*.10)+t2*(g.y+on*.22));
      vec3 areia=mix(vec3(.62,.56,.42),vec3(.30,.31,.30),1.-raso)*(.80+.35*c2.a), pedra_=mix(vec3(.10,.105,.10),vec3(.27,.25,.22),r1.a*.7+c2.r*.5); vec3 vivo=mix(vec3(.24,.12,.16),vec3(.16,.22,.09),smoothstep(.40,.62,c1.g)); vivo=mix(vivo,vec3(.42,.21,.10),smoothstep(.60,.75,c2.b)*.7);
      pedra_=mix(pedra_,vivo*(.6+.7*r2.a),raso*.85); cor=mix(areia,pedra_,pe); cor=mix(cor,vec3(.055,.050,.048)*(.6+r1.a),fossa*.85); ao=.55+.6*r1.a;
      for(int i=0;i<5;i++){ vec3 f=vP-uFonte[i]; float d=length(f), v=smoothstep(.055,.0,abs(c2.r-.5))*smoothstep(24.,5.,d); emi+=vec3(1.7,.34,.05)*v*1.5+cor*vec3(1.6,.42,.09)*5./(1.+d*d*.06); cor=mix(cor,vec3(.50,.36,.12),smoothstep(20.,6.,d)*smoothstep(.50,.66,c2.g)*.55); }` });
  g.add(fatiar(geo, 130, mat));
  // blocos soltos: seguem a cor do lugar
  const s = sorteio(31), l = [], esferas = []; for (let t = 0; t < 20000 && l.length < 900; t++) { const x = (s() * 2 - 1) * LIM.x, z = LIM.z0 + s() * (LIM.z1 - LIM.z0), n = normal(x, z, 3), r = 0.7 + s() ** 4 * 8; const re = z > 62 ? recife(x, z) : 0; if (n.y > 0.86 && s() < 0.82 - re * 0.7) continue; if (Math.hypot(x - NAUFRAGIO.x, z - NAUFRAGIO.z) < 52 || FONTES.some((f) => Math.hypot(x - f.x, z - f.z) < 14 + r)) continue; const y = altura(x, z) + r * 0.12; l.push({ x, y, z, r, a: s() * 6.28, b: s(), c: s() }); if (r > 2.4) esferas.push({ x, y, z, r: r * 0.92 }); }
  const mp = material(o, { cor: ROCHA + /* glsl */`vec2 g=(r1.xy*2.-1.)*.9+(r2.xy*2.-1.)*.6; vec3 t1=normalize(cross(n,vec3(.21,.3,.93))), t2=cross(n,t1); n=normalize(n+t1*g.x+t2*g.y); cor=mix(vec3(.10,.105,.10),vec3(.28,.26,.23),r1.a*.7+c2.r*.5); vec3 vivo=mix(vec3(.34,.13,.20),vec3(.20,.25,.09),smoothstep(.42,.60,c1.g)); cor=mix(cor,vivo*(.6+.8*r2.a),raso*smoothstep(-.2,.5,n.y)); cor=mix(cor,vec3(.05,.047,.046)*(.6+r1.a),fossa*.8); ao=.5+.6*r1.a;` });
  const q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), k = new T.Vector3(); [1, 2, 3].forEach((f) => { const ge = pedra(f, 0, { detalhe: 4 }); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(ge.attributes.position.count * 2), 2)); g.add(espalhar(ge, mp, l.filter((_, i) => i % 3 === f - 1), 130, (a, m) => m.compose(p.set(a.x, a.y, a.z), q.setFromEuler(e.set(a.b * 0.8, a.a, a.c * 0.8)), k.set(a.r * (0.8 + a.b * 0.5), a.r * (0.7 + a.c * 0.4), a.r)))); });
  return { grupo: g, esferas };
}

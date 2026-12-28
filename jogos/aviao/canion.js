// Cânion nevado que afunila numa fenda mais estreita que as asas, e o mar de nuvens depois dela.
import * as T from 'three';
import { Faixa } from '../../nucleo/faixa.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { fbm, cristas, ruido, sorteio } from '../../nucleo/ruido.js';
import { pedra, pico } from '../../nucleo/formas.js';
import { tabela, suave } from '../../nucleo/util.js';

export const FENDA = { entra: 2764, sai: 2862 };
const PAREDE = 34, CHAO = 22, TOPO = 8, C = TOPO * 2 + PAREDE * 2 + CHAO;
// p, meia-largura, altura das paredes, chão, inclinação, aspereza
const T_ = tabela([[-260, 95, 150, 0, 0.42, 1], [300, 78, 170, 0, 0.36, 1], [900, 60, 190, 4, 0.32, 1], [1500, 50, 215, 6, 0.28, 1], [2100, 42, 245, 10, 0.24, 0.95], [2480, 33, 275, 16, 0.18, 0.8], [2660, 19, 295, 24, 0.10, 0.5], [2764, 3.1, 305, 34, 0.022, 0.05], [2800, 2.75, 305, 34, 0.018, 0.035], [2850, 2.75, 300, 30, 0.018, 0.035], [2866, 3.4, 260, 0, 0.03, 0.05], [2884, 26, 40, -430, 0.2, 0.4], [2904, 60, 8, -470, 0.3, 0.4]]);
export const meio = (p) => 20 * Math.sin(p / 390) * (1 - suave(1900, 2500, p));

function perfil(p, X, Y, W) {
  const [w, H, ch, incl, asp] = T_(p), x0 = meio(p);
  const lado = (s, k0, dir) => {
    const ponta = Math.max(0, ruido(p * 0.0085 + s * 40, s * 7.7)) ** 1.3 * w * 0.62 * asp;
    for (let i = 0; i < PAREDE; i++) {
      const f = i / (PAREDE - 1), y = ch + f * H, k = k0 + dir * i, pe = suave(0, 0.12, f);
      const d = (cristas(p * 0.011, y * 0.013, s * 9) * 24 - 11 + fbm(p * 0.042, y * 0.035, s * 21, 4) * 17 + Math.abs(fbm(p * 0.13, y * 0.1, s * 5, 3)) * 7) * asp * (0.45 + 0.55 * pe);
      const degrau = (Math.floor(f * 5 + ruido(p * 0.01, s * 3) * 0.8) / 5 - f) * 26 * asp;
      const u = w + f * H * incl - d - ponta * (1 - f * 0.55) - degrau * 0.6;
      X[k] = x0 + s * Math.max(u, w * 0.38); Y[k] = y + fbm(p * 0.06, f * 9, s, 2) * 7 * asp; W[k * 4 + 1] = 1;
    }
    const ix = X[k0 + dir * (PAREDE - 1)], iy = Y[k0 + dir * (PAREDE - 1)];
    for (let j = 1; j <= TOPO; j++) { const k = k0 + dir * (PAREDE - 1 + j), e = (j / TOPO) ** 1.6 * 460, q = Math.min(1, H / 150); X[k] = ix + s * e; Y[k] = iy + (cristas(ix * 0.004 + e * 0.006, p * 0.0052, s * 3) * 120 - 40 + e * 0.12) * suave(0, 120, e) * q; W[k * 4 + 1] = 1; }
  };
  lado(-1, TOPO + PAREDE - 1, -1); lado(1, TOPO + PAREDE + CHAO, 1);
  const a = X[TOPO + PAREDE - 1], b = X[TOPO + PAREDE + CHAO], ya = Y[TOPO + PAREDE - 1], yb = Y[TOPO + PAREDE + CHAO];
  for (let i = 0; i < CHAO; i++) {
    const f = (i + 1) / (CHAO + 1), k = TOPO + PAREDE + i, v = Math.abs(f * 2 - 1), x = a + (b - a) * f;
    X[k] = x; Y[k] = (ya + (yb - ya) * f) * v ** 3 + ch * (1 - v ** 3) + (fbm(x * 0.021, p * 0.017, 3, 4) * 17 + cristas(x * 0.03, p * 0.02, 8, 3) * 5) * Math.min(1, asp + 0.03) * (1 - v ** 4); W[k * 4 + 1] = 1.6;
  }
}

export function criarCanion(app, amb) {
  const cena = new T.Group(), faixa = new Faixa({ p0: -260, p1: 2904, passo: 4, colunas: C, perfil, solDir: amb.uSolDir.value });
  const mat = materialTerreno(amb, { rochaA: 0x2b2019, rochaB: 0x94745a, neve: 0xcfc8d6, neveLim: 0.42, escala: 1.5, ambForca: 2.3 });
  const terra = faixa.malha(mat); cena.add(terra);

  // Blocos de rocha meio enterrados: dão recorte às paredes e também contam na colisão.
  const sorte = sorteio(7), porForma = [[], [], []], pedras = [];
  for (let n = 0; n < 620; n++) {
    const r = Math.floor(sorte() * (faixa.L - 40)), p = faixa.p0 + r * 4, parede = sorte() < 0.93;
    const k = parede ? (sorte() < 0.5 ? TOPO + Math.floor(sorte() * PAREDE) : TOPO + PAREDE + CHAO + Math.floor(sorte() * PAREDE)) : TOPO + PAREDE + 2 + Math.floor(sorte() * (CHAO - 4));
    if (p > 2640) continue;
    const i = r * C + k, t = (2 + sorte() ** 2 * 11) * (p > 2350 ? 0.55 : 1) * (parede ? 1 : 0.7), N = faixa.N;
    const v = new T.Vector3(faixa.X[i] - N[i * 3] * t * 0.35, faixa.Y[i] - N[i * 3 + 1] * t * 0.35, -p - N[i * 3 + 2] * t * 0.35);
    porForma[n % 3].push({ v, t, q: new T.Quaternion().setFromEuler(new T.Euler(sorte() * 0.6, sorte() * 6.3, sorte() * 0.6)), e: [0.8 + sorte() * 0.5, 0.9 + sorte() * 0.9, 0.8 + sorte() * 0.5], l: [faixa.S[i * 2], faixa.S[i * 2 + 1]] });
    pedras.push({ x: v.x, y: v.y, z: v.z, r: t * 0.86 });
  }
  pedras.sort((a, b) => b.z - a.z);
  porForma.forEach((lista, s) => {
    const m = new T.InstancedMesh(pedra(s * 13.7), mat, lista.length), M = new T.Matrix4(), L = new Float32Array(lista.length * 2);
    lista.forEach((o, i) => { m.setMatrixAt(i, M.compose(o.v, o.q, new T.Vector3(o.e[0] * o.t, o.e[1] * o.t, o.e[2] * o.t))); L.set(o.l, i * 2); });
    m.geometry.setAttribute('luzI', new T.InstancedBufferAttribute(L, 2)); m.frustumCulled = false; cena.add(m);
  });

  // Mar de nuvens e picos distantes, só visíveis depois da fenda.
  const alem = new T.Group(); cena.add(alem);
  const R = 90, A = 128, pos = [], idx = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const r = 6 * (1.092 ** i - 1), a = j / A * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + 1, c = a + A + 1; idx.push(a, b, c, b, c + 1, c); }
  const gn = new T.BufferGeometry(); gn.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gn.setIndex(idx);
  const uN = { ...amb, uCentro: { value: new T.Vector2() }, uBase: { value: -40 } };
  const nuvens = new T.Mesh(gn, new T.ShaderMaterial({ uniforms: uN, side: T.DoubleSide,
    vertexShader: GLSL_AMB + /* glsl */`uniform vec2 uCentro; uniform float uBase; varying vec3 vP; varying float vH;
      float alt(vec2 p){ vec2 d=vec2(uTempo*.35,uTempo*.2); float a=texture2D(uCampo,(p+d)*.00042).b, b=texture2D(uCampo,(p-d*2.)*.0015).b, c=texture2D(uCampo,(p+d*3.)*.0052).r; return pow(a,1.6)*66.+b*27.+c*9.; }
      void main(){ vec3 p=vec3(position.x+uCentro.x,0.,position.z+uCentro.y); float far=exp(-length(position.xz)*.00010); vH=alt(p.xz); p.y=uBase+(vH-52.)*far; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vP; varying float vH;
      float al(vec2 p){ vec2 d=vec2(uTempo*.35,uTempo*.2); return pow(texture2D(uCampo,(p+d)*.00042).b,1.6)*66.+texture2D(uCampo,(p-d*2.)*.0015).b*27.+texture2D(uCampo,(p+d*3.)*.0052).r*9.+texture2D(uCampo,(p+d*4.)*.017).b*5.; }
      void main(){ float e=5.; vec2 p=vP.xz; float h=al(p); vec3 n=normalize(vec3(h-al(p+vec2(e,0.)),e*1.15,h-al(p+vec2(0.,e))));
        float som=clamp((h-al(p+normalize(uSolDir.xz)*46.))*.030+.62,0.,1.); float d=max(dot(n,uSolDir),0.); float fundo=smoothstep(28.,78.,h);
        vec3 V=normalize(vP-cameraPosition); float m=max(dot(V,uSolDir),0.);
        vec3 c=mix(vec3(.42,.26,.30),vec3(1.0,.70,.45),fundo*.5+som*.5)*(.42+d*1.0*som)+uSolCor*(pow(m,5.)*.22*som+.04);
        gl_FragColor=vec4(nevoa(c*1.15,vP),1.); }` }));
  nuvens.frustumCulled = false; alem.add(nuvens);
  const matP = materialTerreno(amb, { rochaA: 0x1b1c26, rochaB: 0x5a5060, neve: 0xf4eee8, neveLim: 0.55, escala: 0.22 });
  [[-2300, 6200, 1500, 820, 0], [-900, 9800, 1300, 760, 1], [1500, 8600, 1700, 900, 2], [3900, 7600, 1900, 860, 0], [-4600, 8800, 2300, 1050, 2], [5600, 10500, 2100, 940, 1], [300, 12500, 1500, 880, 0]].forEach(([x, p, r, h, s]) => { const m = new T.Mesh(pico(s * 5.1 + 2), matP); m.position.set(x, -210, -p); m.scale.set(r, h, r); m.rotation.y = s * 1.7 + x * 0.001; alem.add(m); });

  return { cena, faixa, pedras, terra, alem,
    atualizar(pos, camera) {
      const p = -camera.position.z; alem.visible = p > 2250; uN.uCentro.value.set(pos.x, pos.z);
      terra.visible = true;
    },
    /** Menor folga de um ponto até rocha ou bloco. */
    folga(x, y, z, s) {
      faixa.consulta(x, y, z, s);
      let a = 0, b = pedras.length; while (a < b) { const m = (a + b) >> 1; if (pedras[m].z > z + 16) a = m + 1; else b = m; }
      for (; a < pedras.length && pedras[a].z > z - 16; a++) { const q = pedras[a], d = Math.hypot(q.x - x, q.y - y, q.z - z) - q.r; if (d < s.dist) { s.dist = d; s.dentro = d < 0; } }
      return s;
    },
    /** Vão livre no nível y: [esquerda, direita], a partir do meio. */
    vao(p, y) {
      let e = meio(p), d = e; const s = {};
      const passo = p > 2620 ? 0.4 : 3;
      while (e > meio(p) - 120 && !faixa.consulta(e, y, -p, s).dentro) e -= passo;
      while (d < meio(p) + 120 && !faixa.consulta(d, y, -p, s).dentro) d += passo;
      return [e, d];
    } };
}

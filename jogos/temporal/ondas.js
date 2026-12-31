// Ondulação da tempestade: quatro ondas longas pela proa e os vagalhões, iguais na GPU e na conta do barco.
import * as T from 'three';

/** direção x, z (para onde a onda vai), comprimento em metros, amplitude relativa. */
export const ONDAS = [[0.22, 1, 58, 1], [-0.55, 0.85, 33, 0.52], [0.85, 0.55, 19, 0.26], [-0.9, 0.42, 10.5, 0.12]];
const FRENTE = 12, COSTAS = 25, LADO = 85;

/** No vértice: soma os vagalhões. uVaga = (direção x, z, posição da crista, altura); uVagaL = centro de lado. */
export const GLSL_VAGA = /* glsl */`uniform vec4 uVaga[2]; uniform vec2 uVagaL;
void marOnda(vec2 b,inout vec3 p,inout vec3 n,inout float cr){ for(int i=0;i<2;i++){ vec4 o=uVaga[i]; if(o.w<.02) continue; float q=dot(b,o.xy)-o.z, l=(dot(b,vec2(-o.y,o.x))-(i==0?uVagaL.x:uVagaL.y))/${LADO}.; float w=q>0.?${FRENTE}.:${COSTAS}.; float h=o.w*exp(-l*l)*exp(-q*q/(w*w)); p.y+=h; p.xz+=o.xy*h*.30; n.xz+=o.xy*2.*q/(w*w)*h; cr+=h*.42*smoothstep(-9.,1.,q); } }`;

export class Ondas {
  constructor(mar) {
    this.mar = mar; this.vagas = [0, 1].map(() => ({ x: 0, z: 1, s: 0, lado: 0, alt: 0, alvo: 0, vel: 13, viva: false, passou: true }));
    this.u = { uVaga: { value: [new T.Vector4(), new T.Vector4()] }, uVagaL: { value: new T.Vector2() } }; this.i = 0;
  }
  /** Solta um vagalhão a `longe` metros, vindo do ângulo a (0 = pela proa de quem segue para -Z), mirando (px, pz). */
  soltar(px, pz, a, alt, longe = 150) { const v = this.vagas[this.i = 1 - this.i]; v.x = Math.sin(a); v.z = Math.cos(a); v.s = px * v.x + pz * v.z - longe; v.lado = -px * v.z + pz * v.x; v.alt = 0; v.alvo = alt; v.viva = true; v.passou = false; v.fim = v.s + longe + 170; return v; }
  limpar() { for (const v of this.vagas) { v.viva = false; v.alt = v.alvo = 0; v.passou = true; } this.passo(0); }
  passo(dt) { this.vagas.forEach((v, i) => { v.s += v.vel * dt; if (v.viva && v.s > v.fim) v.alvo = 0; v.alt += (v.alvo - v.alt) * (1 - Math.exp(-0.7 * dt)); if (!v.alvo && v.alt < 0.03) { v.alt = 0; v.viva = false; } this.u.uVaga.value[i].set(v.x, v.z, v.s, v.alt); }); this.u.uVagaL.value.set(this.vagas[0].lado, this.vagas[1].lado); }
  /** Altura da água em (x, z), descontando o balanço horizontal das ondas. */
  nivel(x, z) {
    const { ondas, altura, t } = this.mar; let bx = x, bz = z, y = 0;
    for (let k = 0; k < 3; k++) { let dx = 0, dz = 0; y = 0;
      for (const o of ondas) { const f = (o.x * bx + o.z * bz) * o.k - o.w * t, a = o.a * altura, c = Math.cos(f) * a * 0.75; y += Math.sin(f) * a; dx += o.x * c; dz += o.z * c; }
      for (const v of this.vagas) { if (v.alt < 0.02) continue; const q = bx * v.x + bz * v.z - v.s, l = (-bx * v.z + bz * v.x - v.lado) / LADO, w = q > 0 ? FRENTE : COSTAS, h = v.alt * Math.exp(-l * l - q * q / (w * w)); y += h; dx += v.x * h * 0.30; dz += v.z * h * 0.30; }
      bx = x - dx; bz = z - dz; }
    return y;
  }
}

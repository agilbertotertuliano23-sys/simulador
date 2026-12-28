// Mata mediterrânea no alto das falésias: moitas densas e ciprestes, feitos de tufos de folha recortados.
import { limitar } from '../../nucleo/util.js';
import * as T from 'three';
import { sorteio, fbm } from '../../nucleo/ruido.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { textura } from '../../nucleo/tela2d.js';
import { espalhar } from '../../nucleo/ladrilhos.js';
import { altura, margem, sol, ARCO } from './costa.js';

/** Copa: cartões virados para fora sobre uma forma; a normal é a do volume, então a luz modela a planta inteira. */
function copa(n, forma, tam, semente) {
  const s = sorteio(semente), p = [], nr = [], u = [], q = [], a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < n; i++) { const [x, y, z, nx, ny, nz] = forma(i / n, s); a.set(nx, ny, nz).normalize(); t.set(s() - 0.5, s() - 0.5, s() - 0.5).cross(a).normalize(); b.crossVectors(a, t); const m = a.clone(); a.addScaledVector(t, (s() - 0.5) * 1.1).normalize(); t.crossVectors(b, a).normalize(); const r = tam * (0.7 + s() * 0.6), k = p.length / 3, v = Math.floor(s() * 4);
    for (const [e, f] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.set(x, y, z).addScaledVector(t, e * r).addScaledVector(b, f * r); p.push(c.x, c.y, c.z); nr.push(m.x * 0.8 + (c.x - x) * 0.25, m.y * 0.8 + (c.y - y) * 0.25 + 0.15, m.z * 0.8 + (c.z - z) * 0.25); u.push((e * 0.5 + 0.5 + v % 2) / 2, (f * 0.5 + 0.5 + (v >> 1)) / 2); } q.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(q); return g;
}
const folhas = () => textura(256, 256, (x) => { const s = sorteio(8); x.clearRect(0, 0, 256, 256); for (let q = 0; q < 4; q++) for (let i = 0; i < 150; i++) { const a = s() * 6.283, r = Math.sqrt(s()) * 52, cx = 64 + (q % 2) * 128 + Math.cos(a) * r, cy = 64 + (q >> 1) * 128 + Math.sin(a) * r, l = 90 + Math.floor(s() * 165); x.fillStyle = `rgb(${l},${l},${l})`; x.beginPath(); x.ellipse(cx, cy, 3.4 + s() * 4.6, 1.8 + s() * 2.2, s() * 6.28, 0, 7); x.fill(); } }, { cor: false });

export function criarMata(amb, u, bordas, solDir) {
  const grupo = new T.Group(), s = sorteio(33), T_ = [], C = [], tF = folhas();
  const moita = copa(34, (f, r) => { const y = 1 - f * 1.25, a = f * 34 * 2.4, h = Math.sqrt(Math.max(0, 1 - y * y)), k = 0.80 + r() * 0.24; return [Math.cos(a) * h * k, y * 0.72 * k, Math.sin(a) * h * k, Math.cos(a) * h, y + 0.2, Math.sin(a) * h]; }, 0.46, 3);
  const cipreste = copa(46, (f, r) => { const a = f * 46 * 2.4, y = f, h = 0.115 * Math.sin(Math.min(1, (1 - y) * 1.5 + 0.02) * 1.57) * Math.min(1, 0.5 + y * 6), k = 0.85 + r() * 0.3; return [Math.cos(a) * h * k, y, Math.sin(a) * h * k, Math.cos(a), 0.35, Math.sin(a)]; }, 0.075, 5);
  const mais = (l, x, y, z, e, h, giro) => l.push({ x, y, z, e, h, giro, l: sol(x, y + 2.5, z, solDir), v: s() });
  for (const b of bordas) { const praia = b.b > 0.4; for (let i = 0; i < 2; i++) { if (s() > (praia ? 0.75 : 0.62)) continue; const o = s() * 7 - 0.5, e = (1.5 + s() ** 2 * 2.6) * limitar(-margem(b.x - b.nx * 9, b.z - b.nz * 9) / 9, 0.38, 1); mais(T_, b.x - b.nx * o + (s() - 0.5) * 3, b.y + o * 0.22 - 0.2, b.z - b.nz * o + (s() - 0.5) * 3, e, e * (0.8 + s() * 0.5), s() * 6.28); } if (s() < 0.055 && b.h > 12) mais(C, b.x - b.nx * 4, b.y + 0.6, b.z - b.nz * 4, 7 + s() * 6, 0, s() * 6.28); }
  for (let k = 0; k < 30000 && T_.length < 2300; k++) { const x = -420 + s() * 960, z = -330 + s() * 620, m = margem(x, z); if (m > -9 || m < -120) continue; const h = altura(x, z); if (h < 12 || fbm(x * 0.03, 2, z * 0.03, 2) < -0.22) continue; const e = 2.2 + s() * 3.2; mais(T_, x, h - 0.4, z, e, e * (0.8 + s() * 0.4), s() * 6.28); if (s() < 0.09) mais(C, x + 3, h, z, 8 + s() * 7, 0, s()); }
  for (let i = 0; i < 10; i++) { const a = 0.9 + i / 9 * 1.35; mais(T_, ARCO.x + Math.cos(a) * ARCO.vao, ARCO.base + Math.sin(a) ** 0.8 * (ARCO.alt - ARCO.base) + 6.3, ARCO.z + (s() - 0.5) * 7, 1.6 + s() * 1.5, 1.6 + s(), s() * 6); }
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...amb, ...u, tF: { value: tF } }, vertexShader: 'attribute vec2 dado; varying vec3 vP,vN; varying vec2 vUv,vD; varying float vA; uniform float uTempo; void main(){ vUv=uv; vD=dado; vec3 q=position; vA=length(position.xz)+max(position.y,0.)*.5; vec4 p=instanceMatrix*vec4(q,1.); p.xz+=sin(uTempo*1.3+p.x*.2+p.zx*.17)*.07*max(position.y,0.); vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_AMB + /* glsl */`uniform sampler2D tF; uniform float uCamada[7]; varying vec3 vP,vN; varying vec2 vUv,vD; varying float vA; void main(){ float a=texture2D(tF,vUv).r; if(a<.22) discard; vec3 n=normalize(vN);
      vec3 real=mix(vec3(.016,.032,.009),vec3(.072,.105,.026),vD.y*.6+a*.55-.12), c=mix(vec3(.16,.46,.16),real,uCamada[1]); float l=max(dot(n,uSolDir)*.75+.25,0.), so=mix(1.,vD.x,uCamada[4]), ab=mix(1.,smoothstep(.1,1.05,vA)*.65+.35,uCamada[1]);
      vec3 V=normalize(vP-cameraPosition); c*=uSolCor*(l*2.1+pow(max(dot(V,uSolDir),0.),4.)*.9)*so+mix(uAmbChao,uAmbCeu,.5+.5*n.y)*1.15*ab; gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  const Q = new T.Quaternion(), A = new T.Vector3(), E = new T.Vector3(), pl = (geo, l, h) => grupo.add(espalhar(geo, mat, l, 130, (o, M) => M.compose(A.set(o.x, o.y, o.z), Q.setFromEuler(new T.Euler(0, o.giro, 0)), E.set(o.e, h(o), o.e)), { dado: [2, (o) => [o.l, o.v]] }));
  pl(moita, T_, (o) => o.h); pl(cipreste, C, (o) => o.e); return { grupo, moitas: T_.length, ciprestes: C.length };
}

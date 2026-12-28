// Baía: ilhas com falésias e tochas, palmeiras, rochas, montanhas ao longe e a distância até a margem para a água.
import * as T from 'three';
import { fbm, cristas, sorteio } from '../../nucleo/ruido.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { pedra } from '../../nucleo/formas.js';
import { juntar } from '../../nucleo/geo.js';
import { textura } from '../../nucleo/tela2d.js';

export const MEIO = { x: 20, z: -270 }, RAIO = 560, LADO = 1300;
// x, z, raio x, raio z, altura, giro
const ILHAS = [[-95, -70, 105, 62, 25, 0.3], [70, -165, 27, 17, 3.2, 0.2], [185, -345, 118, 58, 31, -0.35], [-215, -330, 78, 96, 25, 0.1], [0, -545, 88, 46, 19, 0.15], [290, -110, 62, 74, 21, 0.4], [-20, -345, 24, 20, 3.0, 0.8], [-330, -90, 60, 60, 16, 0], [330, -560, 80, 60, 24, 0.5]];

export function altura(x, z) {
  let h = -9; const n = fbm(x * 0.021, 0, z * 0.021, 4) * 0.52 + fbm(x * 0.09, 3, z * 0.09, 2) * 0.10;
  for (const [cx, cz, rx, rz, a, g] of ILHAS) {
    const dx = x - cx, dz = z - cz; if (Math.abs(dx) > rx + rz + 40 || Math.abs(dz) > rx + rz + 40) continue;
    const c = Math.cos(g), s = Math.sin(g), d = 1 - Math.hypot((dx * c + dz * s) / rx, (dz * c - dx * s) / rz) + n, m = Math.min(rx, rz);
    const v = d <= 0 ? Math.max(-9, d * m * 0.42) : a < 5 ? a * (1 - Math.exp(-d * 5)) : Math.min(1.5, d * m * 0.22) + a * (1 / (1 + Math.exp(-(d - 0.23 - n * 0.2) * 22))) * (0.72 + cristas(x * 0.016, 0, z * 0.016, 4) * 0.55);
    if (v > h) h = v;
  }
  return h;
}

export function criarBaia(app, amb) {
  const cena = new T.Group(), sorte = sorteio(21), N = 325, cel = LADO / N, x0 = MEIO.x - LADO / 2, z0 = MEIO.z - LADO / 2;
  const H = new Float32Array((N + 1) ** 2); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = altura(x0 + i * cel, z0 + j * cel);
  const em = (i, j) => H[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))];

  // tochas: pontos ao pé das falésias viradas para a água
  const tochas = []; for (let k = 0; k < 6000 && tochas.length < 46; k++) { const i = 2 + Math.floor(sorte() * (N - 4)), j = 2 + Math.floor(sorte() * (N - 4)), h = em(i, j); if (h < 1.4 || h > 4.5) continue; const gx = em(i + 1, j) - em(i - 1, j), gz = em(i, j + 1) - em(i, j - 1); if (Math.hypot(gx, gz) < 4.5) continue; const x = x0 + i * cel, z = z0 + j * cel; if (tochas.some((t) => Math.hypot(t.x - x, t.z - z) < 17)) continue; tochas.push({ x, y: h, z, r: 11 + sorte() * 8 }); }
  const calor = (x, y, z) => { let c = 0; for (const t of tochas) { const dx = x - t.x, dz = z - t.z; if (Math.abs(dx) > 34 || Math.abs(dz) > 34) continue; const d2 = dx * dx + dz * dz + (y - t.y - 3) ** 2 * 0.55; c += 1 / (1 + d2 / (t.r * t.r * 0.16)) ** 1.5; } return Math.min(1.6, c); };

  // terreno: só o que aparece acima do fundo
  const pos = [], nor = [], peso = [], luz = [], idx = [], mapa = new Int32Array((N + 1) ** 2).fill(-1);
  const vert = (i, j) => { const q = j * (N + 1) + i; if (mapa[q] >= 0) return mapa[q]; const x = x0 + i * cel, z = z0 + j * cel, y = H[q], nx = em(i - 1, j) - em(i + 1, j), nz = em(i, j - 1) - em(i, j + 1), m = Math.hypot(nx, cel * 2, nz), k = pos.length / 3;
    const dl = y > 1 ? 1.6 * Math.min(1, Math.hypot(nx, nz) / 8) : 0; pos.push(x + fbm(x * 0.2, y * 0.2, z * 0.2, 2) * 3 * dl, y, z + fbm(z * 0.2, y * 0.2, x * 0.2, 2) * 3 * dl); nor.push(nx / m, cel * 2 / m, nz / m); peso.push(1, 0, 0, calor(x, y, z)); luz.push(0.9, 0.55 + 0.45 * cel * 2 / m); mapa[q] = k; return k; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (Math.max(em(i, j), em(i + 1, j), em(i, j + 1), em(i + 1, j + 1)) < -3) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
  const gt = new T.BufferGeometry(); gt.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gt.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); gt.setAttribute('peso', new T.Float32BufferAttribute(peso, 4)); gt.setAttribute('luz', new T.Float32BufferAttribute(luz, 2)); gt.setIndex(idx);
  const mat = materialTerreno(amb, { rochaA: 0x1c130e, rochaB: 0x8a6048, gramaA: 0x0d1a0c, gramaB: 0x2c4420, escala: 3.2, areia: 1, tochas: 3.4, agua: -0.6, ambForca: 1.6 }); cena.add(new T.Mesh(gt, mat));

  // rochas na margem
  const rs = []; for (let k = 0; k < 9000 && rs.length < 190; k++) { const x = x0 + sorte() * LADO, z = z0 + sorte() * LADO, h = altura(x, z); if (h < -0.9 || h > 1.3) continue; rs.push({ x, y: h - 0.2, z, r: 0.8 + sorte() ** 2 * 3.8 }); }
  const M = new T.Matrix4(), Q = new T.Quaternion(), mr = new T.InstancedMesh(pedra(3, 0, { planos: 18, forca: 0.3 }), mat, rs.length), LI = new Float32Array(rs.length * 2).fill(0.8); rs.forEach((o, i) => mr.setMatrixAt(i, M.compose(new T.Vector3(o.x, o.y, o.z), Q.setFromEuler(new T.Euler(i, i * 2.3, i * 0.7)), new T.Vector3(o.r * 1.2, o.r * 0.8, o.r)))); mr.geometry.setAttribute('luzI', new T.InstancedBufferAttribute(LI, 2)); mr.frustumCulled = false; cena.add(mr);

  // palmeiras: tronco curvo e folhas com recorte
  const folha = textura(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const f = i / 45, px = 6 + f * (w - 16), c = Math.sin(Math.min(1, f * 1.25 + 0.12) * Math.PI) ** 0.6 * h * 0.47; x.lineWidth = 3.6 - f * 1.6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px, h / 2); x.quadraticCurveTo(px + 9, h / 2 + s * c * 0.6, px + 17, h / 2 + s * c); x.stroke(); } } x.lineWidth = 3; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w - 4, h / 2); x.stroke(); }, { cor: false });
  const copa = (n, tam, alto) => { const p = [], u = [], q = []; for (let f = 0; f < n; f++) { const a = f / n * 6.283 + (f % 3) * 0.2, el = 0.95 - (f % 3) * 0.42, c = Math.cos(a), s = Math.sin(a), b = p.length / 3; for (let i = 0; i <= 6; i++) { const t = i / 6, r = tam * t * Math.cos(el * 0.35), y = alto + tam * (Math.sin(el) * t - (0.62 + (f % 3) * 0.16) * t * t), l = tam * 0.17; for (const k of [-1, 0, 1]) { p.push(c * r - s * l * k, y - Math.abs(k) * l * 0.55, s * r + c * l * k); u.push(t, 0.5 + k * 0.5); } } for (let i = 0; i < 6; i++) for (const k of [0, 1]) { const v = b + i * 3 + k; q.push(v, v + 3, v + 1, v + 1, v + 3, v + 4); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeVertexNormals(); return g; };
  const curva = new T.CatmullRomCurve3([[0, -0.5, 0], [0.25, 2.5, 0], [0.8, 5.2, 0.1], [1.5, 7.6, 0.1]].map((v) => new T.Vector3(...v))), tr = new T.TubeGeometry(curva, 10, 0.17, 7); { const p = tr.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1.45 - Math.min(1, Math.max(0, p.getY(i) / 7.6)) * 0.75, c = curva.getPointAt(Math.min(1, Math.max(0, (p.getY(i) + 0.5) / 8.1))); p.setX(i, c.x + (p.getX(i) - c.x) * f); p.setZ(i, c.z + (p.getZ(i) - c.z) * f); tr.attributes.uv.setXY(i, -1, p.getY(i)); } }
  const palmeira = juntar([tr, copa(13, 3.9, 7.5).translate(1.5, 0, 0.1)]), moita = copa(11, 3.2, 0.1);
  const matP = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...amb, tF: { value: folha } }, vertexShader: 'attribute vec4 dado; uniform float uTempo; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vD; varying float vY; void main(){ vUv=uv; vD=dado; vec3 q=position; float b=smoothstep(3.,9.,q.y+dado.w*6.); q.xz+=vec2(sin(uTempo*1.1+dado.z*9.),cos(uTempo*.9+dado.z*7.))*.10*b*(1.+uv.x); vY=position.y; vec4 p=instanceMatrix*vec4(q,1.); vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_AMB + /* glsl */`uniform sampler2D tF; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vD; varying float vY; void main(){ bool tronco=vUv.x<-.5; float a=tronco?1.:texture2D(tF,vUv).r; if(a<.42) discard; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
      vec3 cor=tronco?vec3(.20,.13,.09)*(.75+.25*sin(vUv.y*22.)):mix(vec3(.035,.10,.025),vec3(.10,.24,.05),vD.z); float l=max(dot(n,uSolDir),0.)*.7+.3; vec3 c=cor*(uSolCor*l*1.4+uAmbCeu*1.5); float sob=tronco?exp(-vY*.16):.75; c+=cor*mix(vec3(1.,.42,.14),vec3(.55,.95,.35),tronco?0.:.75)*vD.x*sob*(.6+.6*max(-n.y,0.)+.3)*3.; gl_FragColor=vec4(nevoa(c,vP),1.); }` });
  const plantar = (geo, qtd, min, max, esc, tenta) => { const l = []; for (let k = 0; k < tenta && l.length < qtd; k++) { const x = x0 + sorte() * LADO, z = z0 + sorte() * LADO, h = altura(x, z); if (h < min || h > max) continue; const s = esc[0] + sorte() * esc[1]; l.push({ x, y: h - 0.2, z, s, d: [Math.min(1.5, calor(x, h + 2, z) * 1.3 + (sorte() < 0.16 ? 0.5 : 0)), 0, sorte(), geo === moita ? 1 : 0] }); }
    const m = new T.InstancedMesh(geo, matP, l.length), D = new Float32Array(l.length * 4); l.forEach((o, i) => { m.setMatrixAt(i, M.compose(new T.Vector3(o.x, o.y, o.z), Q.setFromEuler(new T.Euler((sorte() - 0.5) * 0.25, sorte() * 6.28, (sorte() - 0.5) * 0.25)), new T.Vector3(o.s, o.s * (0.85 + sorte() * 0.45), o.s))); D.set(o.d, i * 4); }); geo.setAttribute('dado', new T.InstancedBufferAttribute(D, 4)); m.frustumCulled = false; cena.add(m); };
  plantar(palmeira, 330, 1.6, 40, [0.85, 0.75], 40000); plantar(moita, 420, 1.3, 40, [0.5, 0.8], 40000);

  // chamas das tochas
  const gf = new T.BufferGeometry(); gf.setAttribute('position', new T.Float32BufferAttribute(tochas.flatMap((t) => [t.x, t.y + 1.2, t.z]), 3));
  const chamas = new T.Points(gf, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: amb, vertexShader: 'uniform float uTempo; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(900./-p.z,40.)*(.85+.15*sin(uTempo*9.+position.x)); }', fragmentShader: 'void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vec3(1.,.45,.12)*2.*exp(-r*r*7.),1.); }' })); chamas.frustumCulled = false; cena.add(chamas);

  // cordilheira no horizonte, em três planos
  [[1500, 150, 0.050], [2300, 260, 0.034], [3300, 400, 0.022]].forEach(([r, h, k], c) => { const p = [], q = [], n = 360; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, y = h * (0.22 + cristas(Math.cos(a) * 3.2 + c * 9, 0, Math.sin(a) * 3.2, 5) * 0.75); p.push(Math.cos(a) * r, -6, Math.sin(a) * r, Math.cos(a) * r, y, Math.sin(a) * r); if (i < n) { const v = i * 2; q.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(q);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(k * 0.42 + 0.006, k * 0.62 + 0.010, k * 1.25 + 0.022), side: T.DoubleSide })); m.position.set(MEIO.x, 0, MEIO.z); m.renderOrder = -50 + (3 - c); m.frustumCulled = false; cena.add(m); });

  // distância até a margem (transformada em duas passadas), para as ondas que quebram brilhando
  const D = 512, dc = LADO / D, d = new Float32Array(D * D); for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) d[j * D + i] = altura(x0 + (i + 0.5) * dc, z0 + (j + 0.5) * dc) > 0 ? 0 : 1e4;
  const rel = (i, a, w) => { if (d[a] + w < d[i]) d[i] = d[a] + w; };
  for (let j = 1; j < D - 1; j++) for (let i = 1; i < D - 1; i++) { const k = j * D + i; rel(k, k - 1, 1); rel(k, k - D, 1); rel(k, k - D - 1, 1.414); rel(k, k - D + 1, 1.414); }
  for (let j = D - 2; j > 0; j--) for (let i = D - 2; i > 0; i--) { const k = j * D + i; rel(k, k + 1, 1); rel(k, k + D, 1); rel(k, k + D + 1, 1.414); rel(k, k + D - 1, 1.414); }
  const dt = new Uint8Array(D * D); for (let k = 0; k < D * D; k++) dt[k] = Math.min(255, d[k] * dc * 8);
  const costa = new T.DataTexture(dt, D, D, T.RedFormat); costa.minFilter = costa.magFilter = T.LinearFilter; costa.needsUpdate = true;
  /** Metros até a margem mais próxima. */
  const margem = (x, z) => { const i = Math.floor((x - x0) / dc), j = Math.floor((z - z0) / dc); return i < 1 || j < 1 || i >= D - 1 || j >= D - 1 ? 99 : d[j * D + i] * dc; };
  return { cena, costa, origem: new T.Vector3(x0, z0, LADO), margem, altura, tochas };
}

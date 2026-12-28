// Relevo e pintura do chão. No meio, o haras é plano; a trilha ondula de leve e os morros crescem para fora.
import * as T from 'three';
import { fatiar } from '../../nucleo/ladrilhos.js';
import { ruido, fbm } from '../../nucleo/ruido.js';
import { limitar, mistura, suave } from '../../nucleo/util.js';
import { perto } from './trilha.js';

const { hypot, max, min, floor, abs, sin, cos, PI } = Math;
export const LAGO = { x: -36, z: 57, rx: 13.5, rz: 10.5, nivel: -0.34 }, AREA = { x0: -190, z0: -224, nx: 172, nz: 188, p: 2 };
const RIACHO = [[-46, 58], [-66, 54], [-84, 50], [-102, 47], [-126, 55], [-160, 47], [-205, 60], [-300, 40]];
const retas = (P, x, z) => { let q = 1e9; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], u = c - a, v = d - b, t = limitar(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); q = min(q, hypot(x - a - u * t, z - b - v * t)); } return q; };
export const riacho = (x, z) => (x > -40 || x < -300 ? 99 : retas(RIACHO, x, z + 2.2 * sin(x * 0.11)));
export const noLago = (x, z) => hypot((x - LAGO.x) / LAGO.rx, (z - LAGO.z) / LAGO.rz) + 0.09 * ruido(x * 0.16, 7, z * 0.16);
const VIAS = [[[0, 118], [0, 11]], [[10, 2], [19, 1]], [[19, -21], [19, 13]], [[-10, 0], [-19, 0]], [[-19.5, -19], [-19.5, 12]], [[-19.5, -18.5], [-41.5, -18.5]], [[-41.5, -30], [-41.5, 18]], [[0, -10], [0, -17]], [[19, 13], [32, 21], [40, 10]]];
const casas = [[0, -25, 13, 8.5], [-26, -12, 7, 6.5], [-26, 5, 7, 6.5], [-49, -24, 7.4, 6.8], [-49, -6, 7.8, 7.4], [-49, 11, 7.4, 6.8], [24, -4, 5.2, 17], [75.5, 15, 4.6, 14.4], [38.7, 17, 3, 3.4]]; // x, z, meia largura, meia profundidade
export const CASAS = casas;

/** Altura exata; a versão rápida lê a malha pronta. */
function alturaPura(x, z) {
  const fx = max(-68 - x, x - 88, 0), fz = max(-92 - z, z - 96, 0), fora = hypot(fx, fz), r = riacho(x, z), nivela = suave(5, 42, r), k = suave(0, 46, fora) * nivela, t = perto(x, z).dist;
  let y = k * (fbm(x / 88, 3.1, z / 88, 3) * 6.4 + 0.6);
  if (t > 8) { const m = suave(8, 74, t) * k; y += m * (suave(4, 210, fora) * (13 + 24 * suave(-0.35, 0.6, fbm(x / 190, 9, z / 190, 3))) + 1.5 * fbm(x / 21, 5, z / 21, 3) + 0.0) + suave(260, 900, fora) * (46 + 90 * suave(-0.3, 0.55, fbm(x / 420, 2, z / 420, 4))); }
  const l = noLago(x, z); if (l < 1.25) y = min(y, mistura(-1.5, 0, suave(0.62, 1.12, l))); if (r < 4.6) y -= 0.78 * (1 - suave(0.9, 4.2, r + 0.5 * ruido(x * 0.3, 1, z * 0.3))); return y;
}
const { x0, z0, nx, nz, p } = AREA, A = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) A[j * nx + i] = alturaPura(x0 + i * p, z0 + j * p);
/** Altura do chão, igual à dos triângulos desenhados. */
export function altura(x, z) { const a = (x - x0) / p, b = (z - z0) / p; if (a < 0 || b < 0 || a >= nx - 1 || b >= nz - 1) return alturaPura(x, z); const i = floor(a), j = floor(b), u = a - i, v = b - j, k = j * nx + i, h0 = A[k], h1 = A[k + 1], h2 = A[k + nx], h3 = A[k + nx + 1]; return u + v < 1 ? h0 + (h1 - h0) * u + (h2 - h0) * v : h3 + (h2 - h3) * (1 - u) + (h1 - h3) * (1 - v); }
export function normal(x, z, o) { const e = 0.9; return o.set(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize(); }

// ---- máscaras: distâncias com sinal (0,5 = borda) para trilha, areia e calçamento, e altura do capim
const M = 512, MX = x0, MZ = z0, ML = (nx - 1) * p, MP = (nz - 1) * p, dado = new Uint8Array(M * M * 4), sd = (d, e = 5) => limitar(0.5 - d / (2 * e), 0, 1) * 255; // d < 0 por dentro
export const areia = (x, z) => { const m = 7 + 10 * (z + 68) / 120, a = max(abs(x - 56) - m, -68 - z, z - 52); return min(a, hypot(x - 17, z - 28) - 10); };
export const vias = (x, z) => { let q = 99; for (const v of VIAS) q = min(q, retas(v, x, z) - (v[0][0] === 0 ? 3 : 2.1)); return min(q, max(hypot(x / 1.15, z) - 11.2, 8 - hypot(x / 1.15, z))); };
export const naCasa = (x, z, f = 0) => { let q = 99; for (const [a, b, c, d] of casas) q = min(q, max(abs(x - a) - c, abs(z - b) - d)); return q - f; };
/** Quanto o capim cresce ali: 0 = nada, 1 = alto. */
export function capim(x, z) {
  const t = perto(x, z), q = min(t.dist - t.meia + 0.5, areia(x, z) - 0.2, vias(x, z) - 0.1, naCasa(x, z) + 0.4, (noLago(x, z) - 1.02) * 12, riacho(x, z) - 2.6); if (q <= 0) return 0;
  const jardim = 1 - suave(0, 8, max(abs(x + 8) - 50, abs(z - 2) - 46)), piquete = x > -30 && x < -7 && z > 16 && z < 41 ? 1 : 0; return suave(0, 2.2, q) * mistura(0.40 + 0.6 * suave(-0.45, 0.5, fbm(x / 17, 4, z / 17, 3)), 0.24, max(jardim, piquete));
}
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = MX + (i + 0.5) / M * ML, z = MZ + (j + 0.5) / M * MP, t = perto(x, z), k = (j * M + i) * 4; dado[k] = sd(t.dist - t.meia); dado[k + 1] = sd(areia(x, z)); dado[k + 2] = capim(x, z) * 255; dado[k + 3] = sd(vias(x, z), 2.5); }
const tex = (d, w, h, f, t, filtro = T.LinearFilter) => { const q = new T.DataTexture(d, w, h, f, t); q.magFilter = q.minFilter = filtro; q.needsUpdate = true; return q; };
export const mascara = tex(dado, M, M, T.RGBAFormat, T.UnsignedByteType), relevoTex = tex(new Uint16Array(A.length).map((_, i) => T.DataUtils.toHalfFloat(A[i])), nx, nz, T.RedFormat, T.HalfFloatType), QUADRO = new T.Vector4(MX, MZ, 1 / ML, 1 / MP);

export function criarChao({ fotos, ruidos }) {
  const g = new T.Group(), u = { tTerra: { value: fotos.terra }, tAreia: { value: fotos.areia }, tPedra: { value: fotos.pedra }, uMasc: { value: mascara }, uQ: { value: QUADRO }, uCampo: { value: ruidos.campo }, uRelevo: { value: ruidos.relevo } };
  const m = new T.MeshLambertMaterial({ map: fotos.grama }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = `varying vec3 vP; uniform sampler2D tTerra,tAreia,tPedra,uMasc,uCampo,uRelevo; uniform vec4 uQ; vec3 gRel; float gSolo;\n` + s.fragmentShader.replace('#include <map_fragment>', /* glsl */`
    vec2 q=vP.xz; vec4 mk=texture2D(uMasc,(q-uQ.xy)*uQ.zw); vec2 fr=(q-uQ.xy)*uQ.zw; if(fr.x<0.||fr.y<0.||fr.x>1.||fr.y>1.) mk=vec4(0.,0.,.7,0.);
    vec4 n1=texture2D(uCampo,q*.021), n2=texture2D(uCampo,q*.17+.4), n3=texture2D(uCampo,q*.0047+.2); vec4 rl=texture2D(uRelevo,q*.19);
    vec2 gx=dFdx(q),gy=dFdy(q); vec3 cor=vec3(0.); float bt=(mk.r-.5)*10.+(n2.r-.5)*2.6+(n2.a-.5)*1.1, ter=smoothstep(-.55,.75,bt), bv=smoothstep(-.12,.16,(mk.a-.5)*5.+(n2.r-.5)*.5), ba=smoothstep(-.10,.18,(mk.g-.5)*10.+(n2.r-.5)*.8), cob=ter*(1.-.42*smoothstep(.52,.70,n2.b)*(1.-smoothstep(.2,2.6,bt)));
    if(cob<.995&&bv<.995&&ba<.995){ vec3 gr=textureGrad(map,q*.21,gx*.21,gy*.21).rgb*.6+textureGrad(map,q*.057+.37,gx*.057,gy*.057).rgb*.4; float l=dot(gr,vec3(.35,.55,.1)); vec3 verde=mix(vec3(.058,.088,.016),vec3(.135,.150,.036),clamp(l*7.5+n1.r*.7-.55,0.,1.)); verde=mix(verde,vec3(.215,.178,.070),smoothstep(.50,.86,n1.b*.6+n3.g*.55)*.62); cor=verde*(.72+.62*n2.r); } // capim com manchas secas
    if(cob>.005&&bv<.995&&ba<.995){ vec3 te=textureGrad(tTerra,q*.24,gx*.24,gy*.24).rgb*.62+textureGrad(tTerra,q*.071+.3,gx*.071,gy*.071).rgb*.38; te=te*mix(vec3(.50,.40,.30),vec3(.80,.72,.60),n1.r)*(.72+.42*n2.g); te=mix(te,te*vec3(.60,.55,.50),smoothstep(.42,.70,rl.a)*.8); cor=mix(cor,te,cob); }
    if(bv>.005){ vec3 pe=textureGrad(tPedra,q*.33,gx*.33,gy*.33).rgb*vec3(1.05,.90,.72)*(.62+.45*n1.r); cor=mix(cor,pe,bv); }
    if(ba>.005){ vec3 ar=textureGrad(tAreia,q*.125,gx*.125,gy*.125).rgb*vec3(.74,.70,.64)*(.72+.42*n1.r); ar*=1.-.30*smoothstep(.45,.75,rl.a); cor=mix(cor,ar,ba); }
    float mol=1.-smoothstep(-.42,-.02,vP.y); cor=mix(cor,cor*vec3(.36,.31,.25)+vec3(.012,.010,.006),mol*step(fr.x,1.)*(1.-ba)); gSolo=max(max(ter,ba),mol); gRel=vec3(rl.xy*2.-1.,1.)*vec3(.17*gSolo+.12,.17*gSolo+.12,1.); diffuseColor.rgb=cor;`)
    .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+mat3(viewMatrix)*vec3(gRel.x,0.,gRel.y)*(1.-smoothstep(30.,90.,length(vViewPosition))));'); };
  // malha fina onde se corre
  const n = nx * nz, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; pos.set([x0 + i * p, A[k], z0 + j * p], k * 3); uv.set([i * p, j * p], k * 2); if (i < nx - 1 && j < nz - 1) ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); const perto_ = fatiar(geo, 58, m); perto_.children.forEach((o) => { o.receiveShadow = true; }); g.add(perto_);
  // morros até o horizonte: anéis cada vez mais largos, afundados por baixo da malha fina
  const NA = 128, NR = 30, cx = x0 + (nx - 1) * p / 2, cz = z0 + (nz - 1) * p / 2, v2 = [], u2 = [], i2 = []; for (let j = 0; j <= NR; j++) { const r = 150 * (1 + (j / NR) ** 1.9 * 13); for (let i = 0; i <= NA; i++) { const a = i / NA * 2 * PI, x = cx + sin(a) * r, z = cz + cos(a) * r, d = min(x - x0, x0 + (nx - 1) * p - x, z - z0, z0 + (nz - 1) * p - z); v2.push(x, alturaPura(x, z) - (d > 0 ? min(d * 0.5, 9) : 0), z); u2.push(x, z); if (i < NA && j < NR) { const k = j * (NA + 1) + i; i2.push(k, k + NA + 1, k + 1, k + 1, k + NA + 1, k + NA + 2); } } }
  const lon = new T.BufferGeometry(); lon.setAttribute('position', new T.Float32BufferAttribute(v2, 3)); lon.setAttribute('uv', new T.Float32BufferAttribute(u2, 2)); lon.setIndex(i2); lon.computeVertexNormals(); const longe = fatiar(lon, 700, m); g.add(longe); return { grupo: g, material: m };
}

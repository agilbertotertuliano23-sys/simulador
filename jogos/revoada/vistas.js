// As duas vistas da mesma simulação: 3D em perspectiva e pixels (poucas linhas, contorno e paleta fechada).
import * as T from 'three';
import { CAM3D, PIXEL, CAMADA } from './constantes.js';
import { comum } from './materiais.js';

export const PALETA = 'e2838c c96b7c d96c40 ecb86c d99a52 17142b 231f47 2b3a78 4a66a8 7fa3cf 6b1a24 a32a2a d8432f f2765a 7a4a1e b5742a e0a63a f6d270 fff4d6 e8d3a8 c2a47c 8f7358 4a2a22 7a4a35 8e4230 b55d3f d4805a e8a67d 1f3a3a 2f5a4a 4c7f52 83a85a bccb74 c98f2e 9a7434 3a3a52 5c5c78 8a8ba4 b9bccb e2e4ea 1f5f70 2f98a0 6fd0c4 c0f0e0 f7dfd8 e9bfc0 c78ea0 8a5a78 d9578f f093b4 4b2e4f 6e4560 ffffff'.split(' ').map((h) => '#' + h);

/** Tabela 32³: cada cor aponta para a mais parecida da paleta (distância em OKLab). */
function tabela() {
  const lab = (r, g, b) => { const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), P = PALETA.map((h) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255]; return [c, lab(...c.map((v) => lin(v / 255)))]; }), N = 32, d = new Uint8Array(N ** 3 * 4);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const L = lab(lin(r / 31), lin(g / 31), lin(b / 31)); let q = 9, v = null; for (const [c, k] of P) { const e = (L[0] - k[0]) ** 2 + 1.7 * ((L[1] - k[1]) ** 2 + (L[2] - k[2]) ** 2); if (e < q) { q = e; v = c; } } d.set([...v, 255], ((b * N + g) * N + r) * 4); }
  const t = new T.Data3DTexture(d, N, N, N); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t;
}
const TELA = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';

export class Vistas {
  constructor(canvas, { gl, cena }) {
    const r = this.r = new T.WebGLRenderer({ canvas, context: gl, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setScissorTest(true); r.autoClear = true;
    this.cena = cena; this.modo = '3d'; this.tremor = 0; this.escala = 1.5; this.w = this.h = 1; this.lento = 0;
    this.sol = new T.DirectionalLight('#ffe9c8', 2.35); this.sol.castShadow = true; this.sol.shadow.mapSize.set(1536, 1536); Object.assign(this.sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 }); this.sol.shadow.bias = -0.0006; this.sol.shadow.normalBias = 0.035;
    cena.add(this.sol, this.sol.target, new T.HemisphereLight('#ffe4c8', '#7d6fb0', 1.45)); cena.background = new T.Color('#6f9f63');
    this.c3 = new T.PerspectiveCamera(CAM3D.fov, 1, 1, 90); this.c3.layers.enable(CAMADA.contorno); this.c3.layers.enable(CAMADA.heroi3d); this.cp = new T.OrthographicCamera(-1, 1, 1, -1, 1, 70); this.cp.layers.enable(CAMADA.heroiPixel);
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); this.rt2 = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    this.quadro = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quadro.frustumCulled = false; this.palco = new T.Scene(); this.palco.add(this.quadro); this.fixa = new T.Camera();
    this.pintura = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tCor: { value: this.rt.texture }, tProf: { value: this.rt.depthTexture }, tPal: { value: tabela() } }, vertexShader: TELA,
      fragmentShader: `uniform sampler2D tCor, tProf; uniform highp sampler3D tPal;
      float prof(ivec2 p){ return texelFetch(tProf, clamp(p, ivec2(0), textureSize(tProf, 0) - 1), 0).r * 69.; }
      void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(tCor, p, 0); float d = prof(p), m = .34; vec3 k = c.rgb;
        ivec2 L[4] = ivec2[4](ivec2(1,0), ivec2(-1,0), ivec2(0,1), ivec2(0,-1));
        for (int i = 0; i < 4; i++) { ivec2 q = clamp(p + L[i], ivec2(0), textureSize(tCor, 0) - 1); float v = d - prof(q); vec4 n = texelFetch(tCor, q, 0); if (v > m && n.a > .8) { m = v; k = n.rgb * .16 + vec3(.004, .003, .012); } }
        k = pow(clamp(k, 0., 1.), vec3(1. / 2.2)); int b = (p.x & 1) * 2 + (p.y & 1) * 3; b = b == 5 ? 1 : b; k += (float(b) / 3. - .5) * .022;
        gl_FragColor = vec4(texelFetch(tPal, ivec3(clamp(k, 0., 1.) * 31. + .5), 0).rgb, 1.); }` });
    this.copia = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tCor: { value: this.rt2.texture }, uO: { value: new T.Vector3() } }, vertexShader: TELA, fragmentShader: 'uniform sampler2D tCor; uniform vec3 uO; void main(){ gl_FragColor = vec4(texelFetch(tCor, ivec2((gl_FragCoord.xy - uO.xy) / uO.z), 0).rgb, 1.); }' });
    this.alvo = new T.Vector3(); this.alinhado = { x: 0, z: 0 };
  }
  tamanho(w, h, dpr = 1) { this.w = w; this.h = h; this.dpr = dpr; const e = Math.min(dpr, this.escala); this.r.setPixelRatio(e); this.r.setSize(w, h, false); this.W = Math.floor(w * e); this.H = Math.floor(h * e); this.medirPixel(); }
  /** Pedaços da tela de cada vista, em pixels reais (origem embaixo, à esquerda). */
  zonas() {
    const { W, H } = this; if (this.modo !== 'dividido') return { [this.modo]: [0, 0, W, H] };
    if (W >= H) { const m = W >> 1; return { '3d': [0, 0, m, H], pixel: [m, 0, W - m, H] }; } const m = H >> 1; return { '3d': [0, m, W, H - m], pixel: [0, 0, W, m] };
  }
  medirPixel() {
    const z = this.zonas().pixel; if (!z) { this.passo = PIXEL.alturaVista / PIXEL.linhas; return; } const [, , w, h] = z, menor = Math.min(h, w * 1.05); this.fator = Math.max(1, Math.round(menor / PIXEL.linhas)); const lw = Math.ceil(w / this.fator), lh = Math.ceil(h / this.fator);
    this.passo = PIXEL.alturaVista / (menor / this.fator); if (this.rt.width !== lw || this.rt.height !== lh) { this.rt.setSize(lw, lh); this.rt2.setSize(lw, lh); }
    Object.assign(this.cp, { left: -lw / 2 * this.passo, right: lw / 2 * this.passo, top: lh / 2 * this.passo, bottom: -lh / 2 * this.passo }); this.cp.updateProjectionMatrix();
  }
  /** Prende a posição do herói à grade de pixels: o sprite não treme e o mundo rola em passos inteiros. */
  alinhar(x, z) { const s = Math.sin(PIXEL.inclinacao), c = Math.cos(PIXEL.inclinacao), p = this.passo, b = 0.6 * c - z * s; this.alinhado.x = Math.round(x / p) * p; this.alinhado.z = (0.6 * c - Math.round(b / p) * p) / s; return this.alinhado; }
  mudar(modo) { this.modo = modo; this.medirPixel(); }
  passar(dt, x, z) {
    this.tremor = Math.max(0, this.tremor - dt * 2.2); this.alvo.set(x, 0.6, z); const gx = Math.round(x * 2) / 2, gz = Math.round(z * 2) / 2; this.sol.position.set(gx - 11, 18, gz + 9); this.sol.target.position.set(gx, 0, gz); this.sol.target.updateMatrixWorld();
  }
  /** preparar(vista) põe os inimigos na pose daquela vista antes de desenhar. */
  desenhar(tempo, preparar) {
    const z = this.zonas(), r = this.r, e = r.getPixelRatio(), t = this.tremor ** 2 * 0.32, tx = Math.sin(tempo * 71) * t, ty = Math.cos(tempo * 83) * t; this.chamadas = 0; this.tris = 0;
    const conta = () => { this.chamadas += r.info.render.calls; this.tris += r.info.render.triangles; };
    if (z['3d']) {
      const [x, y, w, h] = z['3d'], a = w / h, d = CAM3D.distancia * Math.max(1, 1.02 / a), s = Math.sin(CAM3D.inclinacao), c = Math.cos(CAM3D.inclinacao); preparar('3d'); comum.uTempo.value = tempo; this.c3.aspect = a; this.c3.far = d + 45; this.c3.updateProjectionMatrix();
      this.c3.position.set(this.alvo.x + tx, this.alvo.y + d * s + ty, this.alvo.z + d * c); this.c3.lookAt(this.alvo.x + tx, this.alvo.y + ty, this.alvo.z); r.setRenderTarget(null); r.setViewport(x / e, y / e, w / e, h / e); r.setScissor(x / e, y / e, w / e, h / e); r.render(this.cena, this.c3); conta();
    }
    if (z.pixel) {
      const [x, y, w, h] = z.pixel, s = Math.sin(PIXEL.inclinacao), c = Math.cos(PIXEL.inclinacao), p = this.passo, qx = Math.round(tx / p) * p, qy = Math.round(ty / p) * p; preparar('pixel'); comum.uTempo.value = Math.floor(tempo * 9) / 9;
      this.cp.position.set(this.alinhado.x + qx, 0.6 + 30 * s + qy * c, this.alinhado.z + 30 * c - qy * s); this.cp.rotation.set(-PIXEL.inclinacao, 0, 0); r.setRenderTarget(this.rt); r.render(this.cena, this.cp); conta();
      this.quadro.material = this.pintura; r.setRenderTarget(this.rt2); r.render(this.palco, this.fixa); this.quadro.material = this.copia; this.copia.uniforms.uO.value.set(x, y, this.fator); r.setRenderTarget(null); r.setViewport(x / e, y / e, w / e, h / e); r.setScissor(x / e, y / e, w / e, h / e); r.render(this.palco, this.fixa);
    }
  }
  /** Se a máquina não acompanha, baixa só a densidade da tela, um degrau por vez. */
  regular(ms) { this.lento += ((ms > 24 ? 1 : 0) - this.lento) * 0.02; if (this.lento > 0.6 && this.escala > 0.85) { this.escala = Math.max(0.85, Math.min(this.escala, this.dpr) - 0.2); this.lento = 0; this.tamanho(this.w, this.h, this.dpr); } }
}

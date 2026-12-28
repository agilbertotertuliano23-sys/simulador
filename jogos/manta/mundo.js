// Cenário da MANTA: terreno, cachoeiras, arcos, gelo, lava, vulcão, ilhas e árvores.
import * as T from 'three';
import { Faixa } from '../../nucleo/faixa.js';
import { Mar } from '../../nucleo/mar.js';
import { materialTerreno } from '../../nucleo/terreno.js';
import { GLSL_AMB } from '../../nucleo/ambiente.js';
import { sorteio } from '../../nucleo/ruido.js';
import { suave } from '../../nucleo/util.js';
import { pedra, pico, arco } from '../../nucleo/formas.js';
import { mover, juntar, pintar } from '../../nucleo/geo.js';
import { PAREDE, CHAO, TOPO, C, perfil, meio, relevo } from './percurso.js';

const VERT = 'varying vec3 vP; varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';

export function criarMundo(app, amb) {
  const cena = new T.Group(), sorte = sorteio(11), pedras = [], quebra = [];
  const faixa = new Faixa({ p0: -350, p1: 7350, passo: 7, colunas: C, perfil, solDir: amb.uSolDir.value, celula: 7, trecho: 32 });
  const mat = materialTerreno(amb, { rochaA: 0x15140f, rochaB: 0x5b5548, gramaA: 0x1a2a10, gramaB: 0x55702b, neve: 0xc3ccd8, neveLim: 0.50, colunas: 0.9, agua: 0, ambForca: 1.55 });
  const terra = faixa.malha(mat); cena.add(terra);

  const mar = new Mar(amb, { altura: 0.75, funda: 0x03363a, rasa: 0x159086, aspereza: 0.8 }); cena.add(mar.obj);

  /** Lâmina que escorre pela parede: água ou lava, colada no relevo real. */
  function queda(p, s, largura, matQ) {
    const r0 = Math.round((p - faixa.p0) / 7), nl = Math.max(2, Math.round(largura / 7)), pos = [], uv = [], idx = [], base = s < 0 ? TOPO + PAREDE - 1 : TOPO + PAREDE + CHAO, dir = s < 0 ? -1 : 1;
    let pe = null;
    for (let a = 0; a <= nl; a++) {
      let fora = 1e9; const x0 = meio(faixa.p0 + (r0 + a) * 7), linha = [];
      for (let i = PAREDE - 1; i >= 0; i--) { const q = (r0 + a) * C + base + dir * i, d = Math.abs(faixa.X[q] - x0); fora = Math.min(fora, d - 1.2); linha.push([x0 + s * fora, faixa.Y[q], -(faixa.p0 + (r0 + a) * 7)]); }
      linha.forEach((v, i) => { pos.push(...v); uv.push(a / nl, i / (PAREDE - 1)); });
      if (a === nl >> 1) { const v = linha.find((e) => e[1] < 3) || linha[PAREDE - 1]; pe = new T.Vector3(v[0], Math.max(1, v[1]), v[2]); }
    }
    for (let a = 0; a < nl; a++) for (let i = 0; i < PAREDE - 1; i++) { const k = a * PAREDE + i; idx.push(k, k + 1, k + PAREDE, k + 1, k + PAREDE + 1, k + PAREDE); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new T.Mesh(g, matQ); m.renderOrder = 6; cena.add(m);
    return { pe, larg: largura, p };
  }
  const matAgua = new T.ShaderMaterial({ uniforms: amb, vertexShader: VERT, transparent: true, depthWrite: false, side: T.DoubleSide, fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vP; varying vec2 vUv;
    void main(){ float t=uTempo; float a=texture2D(uCampo,vec2(vP.z*.035,vP.y*.006+t*.16)).g, b=texture2D(uCampo,vec2(vP.z*.09+.3,vP.y*.012+t*.26)).a; float f=a*.75+b*.55; float bd=smoothstep(0.,.22,vUv.x+(b-.5)*.2)*smoothstep(1.,.78,vUv.x+(b-.5)*.2);
      float al=smoothstep(.42,.86,f)*bd; vec3 c=mix(vec3(.45,.58,.62),vec3(.96),f)*(uAmbCeu*1.15+uSolCor*.38); gl_FragColor=vec4(nevoa(c,vP),clamp(al*1.15,0.,.96)); }` });
  const matLava = new T.ShaderMaterial({ uniforms: amb, vertexShader: VERT, transparent: true, side: T.DoubleSide, fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vP; varying vec2 vUv;
    void main(){ float t=uTempo; float a=texture2D(uCampo,vec2(vP.z*.03,vP.y*.007+t*.028)).g, b=texture2D(uCampo,vec2(vP.z*.08,vP.y*.016+t*.05)).a; float f=a*.7+b*.5; float bd=smoothstep(0.,.25,vUv.x+(b-.5)*.35)*smoothstep(1.,.75,vUv.x+(b-.5)*.35); if(bd<.3) discard;
      vec3 c=mix(vec3(.55,.03,.004),vec3(1.,.42,.06),smoothstep(.38,.72,f)); c=mix(c,vec3(1.,.82,.36),smoothstep(.70,.95,f)); gl_FragColor=vec4(nevoa(c*(1.2+4.2*smoothstep(.35,.9,f)),vP),smoothstep(.3,.5,bd)); }` });
  const cachoeiras = [[1010, 1, 34], [1090, -1, 26], [1230, 1, 52], [1330, -1, 40], [1480, 1, 24], [1590, -1, 58], [1660, 1, 40], [1800, -1, 30], [1880, 1, 46]].map(([p, s, l]) => queda(p, s, l, matAgua));
  const lavas = [[3700, 1, 30], [3790, -1, 22], [3880, 1, 44], [3960, 1, 24], [4060, -1, 36], [4180, 1, 28], [4360, -1, 30], [4520, 1, 36], [4660, -1, 24], [4800, 1, 40], [4960, -1, 34], [5110, 1, 26], [5250, -1, 38]].map(([p, s, l]) => queda(p, s, l, matLava));

  // Rio de lava no fundo do cânion
  { const pos = [], idx = []; let n = 0;
    for (let p = 4330; p <= 5420; p += 14, n++) { const [w] = relevo(p), x = meio(p), y = 4.4 - Math.max(0, (4400 - p) / 70) * 4 - Math.max(0, (p - 5350) / 70) * 4; for (let i = 0; i <= 8; i++) pos.push(x + (i / 4 - 1) * (w + 60), y, -p); }
    for (let r = 0; r < n - 1; r++) for (let i = 0; i < 8; i++) { const a = r * 9 + i; idx.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: amb, vertexShader: VERT, side: T.DoubleSide, fragmentShader: GLSL_AMB + /* glsl */`varying vec3 vP;
      void main(){ vec2 p=vP.xz; float t=uTempo; vec2 w=texture2D(uCampo,p*.004+t*.002).ra*.9; float a=texture2D(uCampo,p*.0085+w*.06+vec2(0.,t*.010)).b, b=texture2D(uCampo,p*.034+vec2(0.,t*.022)).b; float placa=smoothstep(.40,.60,a*.62+b*.45); float v=1.-placa;
        vec3 q=mix(vec3(.55,.035,.004),vec3(1.,.46,.07),smoothstep(.25,1.,v)); vec3 c=mix(vec3(.022,.012,.010)*(.5+b),q*(1.5+4.6*v*v),smoothstep(.04,.5,v)); gl_FragColor=vec4(nevoa(c,vP),1.); }` })); m.frustumCulled = false; cena.add(m); }

  // Arcos: verde na saída do fiorde, pontes de neve na fenda, arco de lava na baía
  const por = (o) => { const a = arco(o), m = new T.Mesh(a.geo, mat); cena.add(m); pedras.push(...a.esferas); return a; };
  por({ x: meio(1570), z: -1570, vao: 74, alt: 78, raio: 19, prof: 1.5, semente: 3 });
  [[2790, 74, 26], [2905, 70, 38], [3010, 78, 22], [3130, 68, 46], [3250, 76, 28]].forEach(([p, alt, pr], i) => por({ x: meio(p), z: -p, vao: 40, alt, raio: 15, prof: pr / 15, base: 34, semente: 20 + i * 7, canal: 3, extra: 0.9 }));
  por({ x: meio(3990) - 18, z: -3990, vao: 62, alt: 82, raio: 20, prof: 1.3, semente: 9, canal: 2 });
  { // cortinas de lava caindo do arco
    const g = juntar([-1, 1].map((s) => mover(new T.PlaneGeometry(9, 74, 1, 1), [meio(3990) - 18 + s * 34, 30, -3990 + 24], [0, Math.PI / 2 * 0, 0]))); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: amb, vertexShader: VERT, transparent: true, side: T.DoubleSide, fragmentShader: matLava.fragmentShader.replaceAll('vP.z', 'vP.x') })); m.renderOrder = 6; cena.add(m); }

  // Icebergs e blocos de gelo: quebram com o escudo de gelo
  const gelos = [];
  for (let i = 0; i < 34; i++) { const p = 3440 + sorte() * 420, [w] = relevo(p), dx = (sorte() * 2 - 1) * w * 0.8, r = 5 + sorte() * 15; if (Math.abs(dx - 20) < r * 1.5 + 14) continue; gelos.push({ x: meio(p) + dx, y: r * 0.12, z: -p, r, e: [1.2, 0.8 + sorte() * 0.7, 1.1] }); }
  for (let i = 0; i < 20; i++) { const p = 2790 + i * 26, l = i % 2 ? 1 : -1; gelos.push({ x: meio(p) + l * (19 + sorte() * 8), y: 8 + sorte() * 30, z: -p, r: 3.2 + sorte() * 2.4, e: [0.9, 1.7, 0.9], solto: true }); }
  const mg = new T.InstancedMesh(pedra(4.2, 3, { planos: 20, rugas: 0.12 }), mat, gelos.length), M = new T.Matrix4(), Q = new T.Quaternion(), L = new Float32Array(gelos.length * 2);
  const porGelo = (o, i, k = 1) => mg.setMatrixAt(i, M.compose(new T.Vector3(o.x, o.y, o.z), Q.setFromEuler(new T.Euler(i * 0.7, i * 2.1, i * 0.4 * (o.solto ? 1 : 0.2))), new T.Vector3(o.e[0] * o.r * k, o.e[1] * o.r * k, o.e[2] * o.r * k)));
  gelos.forEach((o, i) => { porGelo(o, i); L[i * 2] = faixa.sol(o.x, o.y + o.r, o.z, amb.uSolDir.value); L[i * 2 + 1] = 0.85; o.i = i; quebra.push(o); });
  mg.geometry.setAttribute('luzI', new T.InstancedBufferAttribute(L, 2)); mg.frustumCulled = false; cena.add(mg);

  // Colunas de basalto e rochas no mar do fiorde
  const rochas = []; for (let i = 0; i < 70; i++) { const p = i < 44 ? 860 + sorte() * 1150 : 3660 + sorte() * 700, [w] = relevo(p), l = sorte() < 0.5 ? -1 : 1, r = 5 + sorte() * 13; rochas.push({ x: meio(p) + l * w * (0.62 + sorte() * 0.3), y: 1, z: -p, r, h: 1.2 + sorte() * 1.9, lava: i >= 44 }); }
  for (const lv of [false, true]) { const l = rochas.filter((o) => o.lava === lv), m = new T.InstancedMesh(pedra(lv ? 8 : 2, lv ? 2 : 0, { planos: 30, rugas: 0.2, forca: lv ? 1 : 0.62 }), mat, l.length), K = new Float32Array(l.length * 2).fill(0.8); l.forEach((o, i) => { m.setMatrixAt(i, M.compose(new T.Vector3(o.x, o.y, o.z), Q.setFromEuler(new T.Euler(0, i * 1.3, 0)), new T.Vector3(o.r, o.r * o.h, o.r))); pedras.push({ x: o.x, y: o.y, z: o.z, r: o.r * 0.95 }, { x: o.x, y: o.y + o.r * o.h * 0.6, z: o.z, r: o.r * 0.7 }); }); m.geometry.setAttribute('luzI', new T.InstancedBufferAttribute(K, 2)); m.frustumCulled = false; cena.add(m); }

  // Pinheiros nas encostas verdes e na crista escura
  const arv = []; for (let n = 0; n < 15000 && arv.length < 1700; n++) {
    const r = Math.floor(sorte() * faixa.L), k = sorte() < 0.5 ? Math.floor(sorte() * (TOPO + 9)) : C - 1 - Math.floor(sorte() * (TOPO + 9)), i = r * C + k, p = faixa.p0 + r * 7;
    const alt = faixa.Y[i], ny = faixa.N[i * 3 + 1]; if (alt < 14 || ny < 0.45 || faixa.peso[i * 4 + 1] > 0.6 || faixa.peso[i * 4 + 3] > 0.3 || Math.abs(faixa.X[i] - meio(p)) > 720) continue;
    arv.push({ x: faixa.X[i], y: alt - 1, z: -p, s: 7 + sorte() * 9, l: faixa.S[i * 2], q: faixa.peso[i * 4 + 2] }); }
  const ga = juntar([[0.42, 1.0, 0.30], [0.32, 0.8, 0.72], [0.2, 0.55, 1.08]].map(([r, h, y]) => new T.ConeGeometry(r, h, 6, 1, true).translate(0, y + 0.2, 0)));
  const arvores = new T.InstancedMesh(ga, new T.ShaderMaterial({ uniforms: amb, vertexShader: 'attribute vec2 dado; varying vec3 vP,vN; varying vec2 vD; varying float vY; void main(){ vec4 p=instanceMatrix*vec4(position,1.); vN=normal; vY=position.y; vD=dado; vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_AMB + 'varying vec3 vP,vN; varying vec2 vD; varying float vY; void main(){ vec3 b=mix(vec3(.020,.045,.016),vec3(.018,.012,.010),vD.y); float d=max(dot(normalize(vN),uSolDir),0.)*vD.x; vec3 c=b*(uSolCor*d*3.2+uAmbCeu*(.5+vY*.9)); gl_FragColor=vec4(nevoa(c,vP),1.); }' }), arv.length);
  const D = new Float32Array(arv.length * 2); arv.forEach((o, i) => { arvores.setMatrixAt(i, M.compose(new T.Vector3(o.x, o.y, o.z), Q.setFromEuler(new T.Euler(0, i, 0)), new T.Vector3(o.s, o.s * 1.25, o.s))); D[i * 2] = o.l; D[i * 2 + 1] = o.q; });
  ga.setAttribute('dado', new T.InstancedBufferAttribute(D, 2)); arvores.frustumCulled = false; cena.add(arvores);

  // Ilhas distantes e vulcão
  const matIlha = materialTerreno(amb, { rochaA: 0x191a14, rochaB: 0x5f5b4c, gramaA: 0x263d17, gramaB: 0x789a3a, neveLim: 0.62, escala: 0.42, agua: 0, ambForca: 2.0 });
  const ilhas = [[-1150, 1500, 520, 150], [900, 1900, 640, 190], [-2100, 2600, 1100, 420], [1900, 3000, 1200, 480], [-900, 6900, 420, 130], [760, 7300, 520, 170], [-350, 8300, 620, 230], [-1700, 7800, 900, 330], [1500, 8600, 1000, 390], [420, 9600, 1300, 520], [-1300, 10200, 1500, 560], [2600, 7000, 1300, 460]].map(([dx, p, r, h], i) => { const m = new T.Mesh(pico(i * 3.3 + 1, 0), matIlha); m.position.set(meio(Math.min(p, 7600)) + dx, -h * 0.10, -p); m.scale.set(r, h, r); m.rotation.y = i * 1.9; cena.add(m); return m; });
  const matVul = materialTerreno(amb, { rochaA: 0x0f0b0a, rochaB: 0x3d302a, escala: 0.55, agua: 0, ambForca: 2.0 });
  const gv = pico(6.6, 2, 70), pv = gv.attributes.position; for (let i = 0; i < pv.count; i++) { const r = Math.hypot(pv.getX(i), pv.getZ(i)); if (r < 0.14) pv.setY(i, Math.min(pv.getY(i), 0.62 + r * 1.6)); } gv.computeVertexNormals();
  const VULCAO = new T.Vector3(meio(5450) - 720, 0, -5450), vul = new T.Mesh(gv, matVul); vul.position.copy(VULCAO).setY(-20); vul.scale.set(540, 840, 540); cena.add(vul);
  VULCAO.y = 590;
  const montes = [...ilhas.map((m) => ({ x: m.position.x, z: m.position.z, r: m.scale.x, h: m.scale.y })), { x: VULCAO.x, z: VULCAO.z, r: 540, h: 800 }];

  return { cena, faixa, mar, pedras, quebra, cachoeiras, lavas, VULCAO,
    folga(x, y, z, s) {
      faixa.consulta(x, y, z, s); s.gelo = null;
      for (const q of pedras) { if (Math.abs(q.z - z) > 40) continue; const dx = x - q.x, dy = y - q.y, dz = z - q.z, m = Math.hypot(dx, dy, dz), d = m - q.r; if (d < s.dist) { s.dist = d; s.dentro = d < 0; s.nx = dx / (m || 1); s.ny = dy / (m || 1); } }
      for (const q of quebra) { if (q.fora || Math.abs(q.z - z) > 40) continue; const dx = x - q.x, dy = (y - q.y) / q.e[1], dz = z - q.z, m = Math.hypot(dx, dy, dz), d = m - q.r * 0.95; if (d < s.dist) { s.dist = d; s.dentro = d < 0; s.nx = dx / (m || 1); s.ny = dy / (m || 1); s.gelo = q; } }
      for (const q of montes) { const dx = x - q.x, dz = z - q.z, m = Math.hypot(dx, dz); if (m > q.r) continue; const d = (m - q.r * (0.9 - 0.9 * Math.min(1, Math.max(0, y) / q.h) ** 0.7)) * 0.8; if (d < s.dist) { s.dist = d; s.dentro = d < 0; s.nx = dx / (m || 1); s.ny = 0.2; s.gelo = null; } }
      return s;
    },
    quebrar(o) { o.fora = true; porGelo(o, o.i, 0.0001); mg.instanceMatrix.needsUpdate = true; },
    restaurar() { quebra.forEach((o) => { o.fora = false; porGelo(o, o.i); }); mg.instanceMatrix.needsUpdate = true; },
    atualizar(t, camera) { const p = -camera.position.z; mar.altura = 0.75 - 0.6 * suave(3500, 4300, p) * (1 - suave(5400, 5600, p)); mar.atualizar(t, camera); } };
}

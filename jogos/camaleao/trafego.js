// Trânsito e rivais: quem anda na pista, como escolhe a faixa, e o desenho de tudo isso em lote.
import * as T from 'three';
import { juntar, pintar, caixa, cilindro, mover } from '../../nucleo/geo.js';
import { limitar, seguir } from '../../nucleo/util.js';
import { CORPOS, geoCorpo } from './carro-forma.js';
import { matCasca, matPeca, matSombra, ajustarForma, geoRoda } from './pecas.js';
import { em, FAIXAS } from './pista.js';
import { Carro } from './fisica.js';

const PINTURAS = [0xd9dadb, 0x9da1a6, 0x26282c, 0x7c1518, 0x1c3557, 0xc7b89a, 0x4a5560, 0x8a8f94, 0x1f3d33, 0xb9601f].map((c) => new T.Color(c));
const MODELOS = { seda: { larg: 0.90, comp: 2.40, lote: 16 }, furgao: { larg: 0.98, comp: 2.60, lote: 8 }, turbo: { larg: 0.95, comp: 2.3, lote: 5 }, lamina: { larg: 1.02, comp: 2.3, lote: 4 }, bruta: { larg: 1.0, comp: 2.4, lote: 7 }, classico: { larg: 0.86, comp: 2.3, lote: 4 }, carreta: { larg: 1.27, comp: 7.2, lote: 6 } };

function geoCarreta() {
  const rodas = []; for (const [z, n] of [[-5.6, 1], [-2.9, 1], [-1.8, 1], [4.4, 1], [5.6, 1]]) for (const s of [-1, 1]) for (let k = 0; k < n; k++) rodas.push(cilindro(0.5, 0.5, 0.42, [s * 1.02, 0.5, z], [0, 0, Math.PI / 2], 0x0c0c0d, 18));
  const luz = (g, c) => { g.setAttribute('color', new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(c).flat(), 3)); return g; };
  return juntar([caixa(2.5, 2.75, 10.2, [0, 2.45, 2.0], [0, 0, 0], 0xffffff), caixa(2.54, 0.06, 10.24, [0, 1.10, 2.0], [0, 0, 0], 0x3b3d40), ...[-1, 1].map((s) => caixa(0.05, 2.7, 0.06, [s * 1.23, 2.45, 7.12], [0, 0, 0], 0x5a5d60)), caixa(0.04, 2.6, 0.03, [0, 2.45, 7.12], [0, 0, 0], 0x44464a), ...[-0.7, 0.7].map((x) => caixa(0.03, 2.3, 0.05, [x, 2.45, 7.13], [0, 0, 0], 0x808387)),
    caixa(0.9, 0.22, 11.5, [0, 0.92, 0.6], [0, 0, 0], 0x1c1d20), caixa(2.4, 2.35, 1.9, [0, 1.95, -5.2], [0, 0, 0], 0x23415e), caixa(2.2, 0.85, 0.06, [0, 2.45, -6.18], [0, 0, 0], 0x0b0d10), caixa(2.42, 0.5, 0.25, [0, 0.72, -6.2], [0, 0, 0], 0x17181a), caixa(2.3, 0.10, 0.10, [0, 0.62, 7.1], [0, 0, 0], 0xb9bbbd), ...rodas, ...[-1, 1].map((s) => luz(caixa(0.34, 0.13, 0.04, [s * 0.98, 0.98, 7.14]), [1.9, 0.10, 0.07])), ...[-1, 1].map((s) => luz(caixa(0.26, 0.16, 0.04, [s * 0.92, 0.86, -6.34]), [2.2, 2.0, 1.7]))]);
}
const quatroRodas = (nome) => { const c = CORPOS[nome], g = geoRoda(18, 6), l = []; for (const z of c.eixos) for (const s of [-1, 1]) l.push(mover(g.clone(), [s * c.bitola, c.roda, z], [0, s < 0 ? Math.PI : 0, 0], c.roda)); l.push(caixa(1.2, 0.3, 3.6, [0, c.roda + 0.05, 0], [0, 0, 0], 0x060607)); return juntar(l); };

export class Trafego {
  constructor(luz, ruidoAleatorio) {
    this.obj = new T.Group(); this.rnd = ruidoAleatorio; this.lista = []; this.rivais = []; this.lotes = {}; this.contrarios = [];
    for (const [nome, m] of Object.entries(MODELOS)) {
      const cor = new T.InstancedBufferAttribute(new Float32Array(m.lote * 4), 4), por = (g, mat) => { g.setAttribute('corI', cor); const o = new T.InstancedMesh(g, mat, m.lote); o.frustumCulled = false; o.count = 0; this.obj.add(o); return o; }; let malhas;
      if (nome === 'carreta') malhas = [por(geoCarreta(), matPeca(luz, { brilho: 0.22 }))]; else { const mat = matCasca(luz, { nt: 54, nv: 20 }); ajustarForma(mat.uniforms, nome); malhas = [por(geoCorpo(nome), mat), por(quatroRodas(nome), matPeca(luz, { brilho: 0.4, dupla: true }))]; }
      this.lotes[nome] = { malhas, cor, n: 0, max: m.lote };
    }
    this.sombras = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), matSombra(luz), 48); this.sombras.frustumCulled = false; this.sombras.renderOrder = 2; this.obj.add(this.sombras);
    // riscos vermelhos no asfalto molhado, um por lanterna
    this.riscos = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: luz, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); p.y+=.03; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying vec2 vUv; uniform float uMolhado,uNoite,uEstB; void main(){ float x=vUv.x*2.-1.; float a=exp(-x*x*7.)*smoothstep(0.,.10,1.-clamp(vUv.y,0.,1.))*pow(clamp(vUv.y,0.,1.),1.5); gl_FragColor=vec4(vec3(1.,.05,.03)*a*uMolhado*uNoite*1.1*step(2.5,uEstB),1.); }' }), 96); this.riscos.frustumCulled = false; this.riscos.renderOrder = 8; this.obj.add(this.riscos);
    // halos: postes, lanternas e faróis vistos de longe
    const nB = this.nB = 260, g = new T.BufferGeometry(); this.pB = new T.BufferAttribute(new Float32Array(nB * 3), 3).setUsage(T.DynamicDrawUsage); this.cB = new T.BufferAttribute(new Float32Array(nB * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.pB); g.setAttribute('cor', this.cB);
    this.uB = { uEsc: { value: 600 } }; this.halos = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.uB, vertexShader: 'attribute vec4 cor; uniform float uEsc; varying vec3 vC; void main(){ vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float t=cor.a*uEsc/max(-p.z,1.); gl_PointSize=clamp(t,2.5,150.); vC=cor.rgb*min(1.,t/2.5)*exp(p.z*.0012); }', fragmentShader: 'varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); float a=max(exp(-r*5.)-.0067,0.)+.5*max(exp(-r*40.),0.); gl_FragColor=vec4(vC*a,1.); }' })); this.halos.frustumCulled = false; this.halos.renderOrder = 22; this.obj.add(this.halos);
    this.M = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.p = new T.Vector3(); this.um = new T.Vector3(1, 1, 1); this.o = {}; this.v = new T.Vector3();
  }
  reiniciar(eu) {
    this.lista.length = this.contrarios.length = this.rivais.length = 0; this.eu = eu; const r = this.rnd;
    for (let i = 0; i < 30; i++) this.lista.push(this._novo(eu.s + 90 + i * 22 + r() * 9)); for (let i = 0; i < 9; i++) this.contrarios.push({ ...this._novo(0), s: eu.s + 40 + i * 75, x: -19.5 - Math.floor(r() * 3) * 4.4, v: -(26 + r() * 8) });
    [['lamina', 0xf2b705], ['turbo', 0x0d9c6e], ['classico', 0xf0efe9], ['lamina', 0x7a1fd1], ['turbo', 0xe0368c]].forEach(([modelo, cor], i) => { const c = new Carro({ turbo: 0, lamina: 1, bruta: 2, classico: 3 }[modelo]); c.reiniciar(eu.s + 8 + i * 8.5, FAIXAS[(i * 2 + 1) % 4], 0); Object.assign(c, { rival: true, modelo, cor: new T.Color(cor), larg: MODELOS[modelo].larg, comp: MODELOS[modelo].comp, forca: 0.80 + i * 0.026, passou: false, lado: 0 }); this.rivais.push(c); });
  }
  _novo(s) {
    const r = this.rnd, k = r(), modelo = k < 0.44 ? 'seda' : k < 0.60 ? 'furgao' : k < 0.74 ? 'bruta' : k < 0.86 ? 'carreta' : k < 0.93 ? 'classico' : 'turbo'; let f = Math.floor(r() * 4); if (modelo === 'carreta' && f < 2) f += 2;
    return { modelo, s, faixa: f, x: FAIXAS[f], v: 24 + (3 - f) * 3.2 + r() * 3, base: 24 + (3 - f) * 3.2 + r() * 3, cor: PINTURAS[Math.floor(r() * PINTURAS.length)], larg: MODELOS[modelo].larg, comp: MODELOS[modelo].comp, freia: 0, passou: false, empurra: 0 };
  }
  /** Piloto automático: escolhe o corredor mais livre e dosa a velocidade. Serve aos rivais, à demonstração e ao robô de teste. */
  guiar(c, folga = 1) {
    const larg = c.larg ?? c.t.larg; let melhor = c.x, nota = -1e9, livreM = 0, vM = 0; const vis = Math.max(60, c.v * 3.2);
    for (const lx of [-8.9, -5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4, 8.9]) {
      let livre = vis, vf = c.v, cruza = 0; for (const o of this.todos(c)) { const d = o.s - c.s, lado = larg + o.larg + 0.38; if (d < -7 - c.comp || d > vis) continue; const ao = d < o.comp + 3.2; if (Math.abs(o.x - lx) < lado && d > 0 && d - o.comp - 2.3 < livre) { livre = d - o.comp - 2.3; vf = o.v; } if (ao && d > -o.comp - 3.4 && (o.x - c.x) * (o.x - lx) < 0) cruza = 1; if (ao && d > -o.comp - 3.4 && Math.abs(o.x - lx) < lado) cruza = 1; }
      const temp = livre / Math.max(1, c.v - vf), n = Math.min(livre, vis) * 0.9 + Math.min(temp, 6) * 9 - Math.abs(lx - c.x) * 5.5 - cruza * 140 - (Math.abs(lx) > 8 ? 34 : 0); if (n > nota) { nota = n; melhor = lx; livreM = livre; vM = vf; }
    }
    // o que está à frente agora, no caminho até lá
    let frente = vis, vF = c.v; for (const o of this.todos(c)) { const d = o.s - c.s - o.comp - 2.3; if (d > -3 && d < frente && Math.abs(o.x - c.x) < larg + o.larg + 0.25) { frente = Math.max(0, d); vF = o.v; } }
    const dv = c.v - vF, precisa = dv > 0 ? dv * dv / 11 + 5 * folga : 0, curva = em(c.s + c.v * 1.1, 0, this.o).k, lim = Math.sqrt((c.aderencia * 9.81 * 0.86) / Math.max(1e-5, Math.abs(curva))); let a = 1; if (frente < precisa) a = -1; else if (frente < precisa * 1.6) a = 0.1; if (c.v > lim) a = Math.min(a, c.v > lim * 1.05 ? -0.7 : 0);
    return { leme: limitar((melhor - c.x) * 0.55 - c.vx * 0.11, -1, 1), acel: a };
  }
  *todos(menos) { for (const o of this.lista) if (o !== menos) yield o; for (const o of this.rivais) if (o !== menos) yield o; if (this.eu !== menos) yield this.eu; }
  passo(dt, clima, piso, corre) {
    const eu = this.eu, r = this.rnd; let longe = eu.s; for (const o of this.lista) longe = Math.max(longe, o.s);
    for (const o of this.lista) {
      if (o.s < eu.s - 45) { const s = Math.max(longe + 16 + r() * 20, eu.s + 330 + r() * 60); Object.assign(o, this._novo(s)); longe = s; continue; }
      let d = 200, v = o.base; for (const p of this.lista) if (p !== o && Math.abs(p.x - o.x) < 1.8) { const q = p.s - o.s; if (q > 0 && q < d) { d = q - p.comp - o.comp; v = p.v; } } const alvo = d < 9 ? v * 0.85 : d < 24 ? Math.min(o.base, v) : o.base; o.freia = alvo < o.v - 1 ? 1 : 0; o.v = seguir(o.v, alvo, 1.4, dt); o.s += o.v * dt; o.empurra = seguir(o.empurra, 0, 1.4, dt); o.x = seguir(o.x, FAIXAS[o.faixa], 0.9, dt) + o.empurra * dt;
    }
    for (const o of this.contrarios) { o.s += o.v * dt; if (o.s < eu.s - 40) { Object.assign(o, this._novo(0), { s: eu.s + 560 + r() * 100, x: -19.5 - Math.floor(r() * 3) * 4.4, v: -(26 + r() * 8) }); } }
    for (const c of this.rivais) { const dist = c.s - eu.s, e = em(c.s, 0, this.o), g = corre ? this.guiar(c, 1.2) : { acel: 0, leme: 0 }; const borracha = dist > 220 ? 0.84 : dist > 90 ? 0.93 : dist < -160 ? 1.12 : dist < -60 ? 1.05 : 1; if (g.acel > 0 && c.v > c.t.max * c.forca * borracha * (0.6 + 0.4 * Math.min(1, piso * 1.1))) g.acel = 0; c.passo(dt, g, e.k, clima, piso * 1.06); for (const o of this.lista) if (Math.abs(o.s - c.s) < o.comp + 2.2 && Math.abs(o.x - c.x) < o.larg + c.larg) { c.v = Math.min(c.v, o.v * 0.95); c.x += Math.sign(c.x - o.x || 1) * dt * 3; } }
  }
  _em(o, i, contra = false) { const p = em(o.s, o.x, this.o); this.q.setFromEuler(this.e.set(o.arf || 0, -p.th - (o.guina || 0) + (contra ? Math.PI : 0), 0, 'YXZ')); return this.M.compose(this.p.set(p.x, p.y, p.z), this.q, this.um); }
  desenhar(app, pista, noite, molhado) {
    for (const l of Object.values(this.lotes)) l.n = 0; let nS = 0, nR = 0, nH = 0; const cam = app.camera.position, eu = this.eu, halo = (x, y, z, r, g, b, t) => { if (nH >= this.nB) return; this.pB.setXYZ(nH, x, y, z); this.cB.setXYZW(nH, r, g, b, t); nH++; };
    const por = (o, contra) => { const d = o.s - eu.s; if (d > 620 || d < -60) return; const l = this.lotes[o.modelo]; if (l.n >= l.max) return; const M = this._em(o, 0, contra); for (const m of l.malhas) m.setMatrixAt(l.n, M); l.cor.setXYZW(l.n, o.cor.r, o.cor.g, o.cor.b, o.freia || (o.freando ? 1 : 0)); l.n++;
      const comp = o.comp, w = o.larg; if (nS < 48) { this._s ??= new T.Matrix4(); this._e ??= new T.Vector3(); this.sombras.setMatrixAt(nS++, this._s.compose(this.p, this.q, this._e.set(w * 3.1, 1, comp * 2.55))); }
      if (noite) { const c = CORPOS[o.modelo], y = c ? c.lanterna[0] : 0.98, xl = c ? c.lanterna[2] * 0.84 : 0.98, dc = this.p.distanceTo(cam); for (const s of [-1, 1]) { this.v.set(s * xl, y, contra ? -comp - 0.05 : comp + 0.02).applyMatrix4(M); const f = o.freia ? 2.2 : 1; if (contra) halo(this.v.x, this.v.y, this.v.z, 1.5, 1.35, 1.1, 1.5); else halo(this.v.x, this.v.y, this.v.z, 0.95 * f, 0.05, 0.03, 0.75);
        if (molhado && !contra && nR < 96) { const ang = Math.atan2(cam.x - this.v.x, cam.z - this.v.z), L = limitar(dc * 0.42, 1.5, 34), larg = 0.24 + dc * 0.0055; this._s.makeRotationY(ang); this._s.scale(this._e.set(larg, 1, L)); this._s.setPosition(this.v.x, this.p.y, this.v.z); this.riscos.setMatrixAt(nR++, this._s); } } } };
    for (const o of this.lista) por(o); for (const o of this.rivais) por(o); for (const o of this.contrarios) por(o, true);
    if (noite) for (const p of pista.lampadas) halo(p.x, p.y, p.z, 1.25, 0.74, 0.34, 1.7);
    for (const l of Object.values(this.lotes)) { for (const m of l.malhas) { m.count = l.n; m.instanceMatrix.needsUpdate = true; } l.cor.needsUpdate = true; } this.sombras.count = nS; this.sombras.instanceMatrix.needsUpdate = true; this.riscos.count = nR; this.riscos.instanceMatrix.needsUpdate = true; this.halos.geometry.setDrawRange(0, nH); this.pB.needsUpdate = this.cB.needsUpdate = true; this.uB.uEsc.value = app.pos.h / (2 * Math.tan(app.camera.getEffectiveFOV() * Math.PI / 360));
  }
}

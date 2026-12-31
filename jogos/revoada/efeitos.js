// Palha, poeira, o corte de vento, a rajada que voa, a guarda do rebote, os avisos no chão, as barras de vida e o bando de andorinhas de papel.
import * as T from 'three';
import { tinta } from './materiais.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), COR = new T.Color(), ZERO = new T.Matrix4().makeScale(0, 0, 0);
const saida = '\n#include <colorspace_fragment>\n';

/** Pedacinhos com gravidade; um desenho só para todos. */
export class Ciscos {
  constructor(cena, n = 420) { this.n = n; this.vez = 0; this.v = Array.from({ length: n }, () => ({ t: 1, d: 1 })); this.m = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshLambertMaterial(), n); this.m.frustumCulled = false; for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, ZERO); this.m.setColorAt(i, COR.set('#fff')); } cena.add(this.m); }
  soltar(x, y, z, cor, { n = 8, vel = 3, sobe = 3, tam = 0.07, dura = 0.6, peso = 9, dx = 0, dz = 0, fino = 1 } = {}) {
    for (let k = 0; k < n; k++) { const i = this.vez = (this.vez + 1) % this.n, a = Math.random() * 6.283, v = vel * (0.4 + Math.random() * 0.6); Object.assign(this.v[i], { x, y, z, vx: Math.cos(a) * v + dx, vy: sobe * (0.4 + Math.random() * 0.8), vz: Math.sin(a) * v + dz, t: 0, d: dura * (0.7 + Math.random() * 0.5), tam: tam * (0.6 + Math.random() * 0.8), peso, g: Math.random() * 6, fino }); this.m.setColorAt(i, COR.set(cor)); }
    this.m.instanceColor.needsUpdate = true;
  }
  passar(dt) {
    this.v.forEach((p, i) => { if (p.t >= p.d) return; p.t += dt; if (p.t >= p.d) { this.m.setMatrixAt(i, ZERO); return; } p.vy -= p.peso * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt; if (p.y < 0.04) { p.y = 0.04; p.vy *= -0.25; } const k = p.tam * Math.min(1, 3 * (1 - p.t / p.d)); this.m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.g + p.t * 7, p.g, p.t * 5)), S.set(k * p.fino, k, k * p.fino))); });
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/** Cores do vento, em luz linear: corpo, miolo e fio da lâmina. */
const VENTO = { corte: [[0.12, 0.62, 0.66], [1, 0.96, 0.84], [0.95, 0.2, 0.1]], piao: [[0.1, 0.5, 0.62], [0.72, 0.95, 0.9], [1, 0.72, 0.2]], tesoura: [[0.8, 0.12, 0.06], [1, 0.93, 0.76], [1, 0.66, 0.16]], rebote: [[0.95, 0.5, 0.08], [1, 0.95, 0.75], [1, 1, 1]] };

/** Meia-lua de vento que se abre na direção do golpe. */
export class Cortes {
  constructor(cena) {
    const g = new T.PlaneGeometry(1, 1, 40, 1); this.vez = 0; this.lista = Array.from({ length: 14 }, () => {
      const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uK: { value: 1 }, uR: { value: 2 }, uA: { value: 2.3 }, uS: { value: 1 }, uC: { value: VENTO.corte.map((c) => new T.Vector3(...c)) } },
        vertexShader: 'uniform float uR, uA, uS; varying vec2 vU; void main(){ vU = uv; float a = (uv.x - .5) * uA * uS, g = sin(3.14159 * uv.x); float r = uR * mix(1. - .42 * g, 1., uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, 0., cos(a) * r, 1.); }',
        fragmentShader: `uniform float uK; uniform vec3 uC[3]; varying vec2 vU; void main(){ float frente = smoothstep(0., .1, uK * 1.5 - vU.x), cauda = smoothstep(uK * 1.9 - 1.15, uK * 1.9 - .75, vU.x); float a = frente * cauda * smoothstep(0., .12, vU.y); vec3 c = mix(uC[0], uC[1], smoothstep(.35, .72, vU.y)); c = mix(c, uC[2], smoothstep(.9, .94, vU.y)); gl_FragColor = vec4(c, a * (.35 + .65 * vU.y)); ${saida} }` }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 4; cena.add(m); return { m, t: 1, d: 1 }; });
  }
  abrir(x, z, rumo, alcance, abertura, lado, inclina, dur = 0.2, tema = 'corte') { const c = this.lista[this.vez = (this.vez + 1) % this.lista.length]; c.t = 0; c.d = dur; c.m.position.set(x, 0.78, z); c.m.rotation.set(0, rumo, inclina, 'YXZ'); const u = c.m.material.uniforms; u.uR.value = alcance; u.uA.value = abertura; u.uS.value = lado; u.uK.value = 0; u.uC.value.forEach((v, i) => v.set(...VENTO[tema][i])); c.m.visible = true; }
  passar(dt) { for (const c of this.lista) { if (!c.m.visible) continue; c.t += dt; c.m.material.uniforms.uK.value = c.t / c.d; if (c.t >= c.d) c.m.visible = false; } }
}

/** A rajada: o corte se solta do braço e voa rente ao chão, furando o que encontra. */
export class Rajadas {
  constructor(cena) {
    const g = new T.PlaneGeometry(1, 1, 32, 3); this.ativas = []; this.malhas = Array.from({ length: 5 }, () => {
      const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uV: { value: 1 } },
        vertexShader: 'uniform float uT; varying vec2 vU; void main(){ vU = uv; float a = (uv.x - .5) * 2.5, g = sin(3.14159 * uv.x), r = mix(1. - .62 * g, 1.1, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, .1 + .42 * uv.y * g + .05 * sin(uv.x * 17. - uT * 26.) * uv.y, cos(a) * r - .8, 1.); }',
        fragmentShader: `uniform float uT, uV; varying vec2 vU; void main(){ float ponta = smoothstep(0., .16, vU.x) * smoothstep(1., .84, vU.x), fio = .5 + .5 * sin(vU.y * 21. + uT * 34. + sin(vU.x * 9.) * 1.5); vec3 c = mix(vec3(.1, .52, .6), vec3(1., .97, .88), smoothstep(.42, .8, vU.y)); c = mix(c, vec3(.95, .2, .1), smoothstep(.93, .96, vU.y)); float a = ponta * smoothstep(0., .3, vU.y) * mix(.3 + .6 * fio, 1., smoothstep(.55, .8, vU.y)); gl_FragColor = vec4(c, a * uV); ${saida} }` }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 4; cena.add(m); return m; });
  }
  soltar(x, z, rumo, { vel, alcance, largura, dano }) { const m = this.malhas.find((q) => !q.visible); if (!m) return; m.visible = true; m.rotation.y = rumo; this.ativas.push({ m, x, z, rumo, ux: Math.sin(rumo), uz: Math.cos(rumo), vel, alcance, largura, dano, foi: 0, t: 0, solta: 0, pegou: new Set() }); this.por(this.ativas.at(-1)); }
  por(o) { const v = Math.max(0, (o.foi / o.alcance - 0.72) / 0.28); o.m.position.set(o.x, 0.35, o.z); o.m.scale.setScalar(o.largura * (0.7 + 0.3 * Math.min(1, o.foi / 2.5))); o.m.material.uniforms.uT.value = o.t; o.m.material.uniforms.uV.value = 1 - v; }
  limpar() { this.ativas = []; this.malhas.forEach((m) => { m.visible = false; }); }
  passar(dt, { inimigos, mundo, ciscos, acertou, sementes }) {
    for (const o of this.ativas) {
      o.t += dt; o.x += o.ux * o.vel * dt; o.z += o.uz * o.vel * dt; o.foi += o.vel * dt;
      if ((o.solta -= dt) <= 0) { o.solta = 0.03; ciscos.soltar(o.x, 0.1, o.z, '#f3dcb0', { n: 2, vel: 1.6, sobe: 2, tam: 0.07, dura: 0.4, peso: 4 }); mundo.trigal.cortar(o.x, o.z, o.rumo, o.largura, 3.2).slice(0, 10).forEach(([x, z]) => ciscos.soltar(x, 0.4, z, '#e8c25a', { n: 2, vel: 1.4, sobe: 3.4, tam: 0.07, fino: 0.35, dx: o.ux * 5, dz: o.uz * 5 })); }
      for (const i of inimigos) if (i.vida > 0 && !o.pegou.has(i) && Math.hypot(i.x - o.x, i.z - o.z) < i.raio + o.largura * 0.7) { o.pegou.add(i); acertou(i, o.dano, o.ux, o.uz, 9); }
      for (const s of sementes) if (!s.fim && Math.hypot(s.x - o.x, s.z - o.z) < o.largura) { s.fim = true; ciscos.soltar(s.x, 0.6, s.z, '#e2432c', { n: 4 }); }
      if (o.foi >= o.alcance || mundo.resolver({ x: o.x, z: o.z }, 0.25)) { o.fim = true; o.m.visible = false; ciscos.soltar(o.x, 0.4, o.z, '#fff4d6', { n: 9, vel: 3, sobe: 2.6, tam: 0.08, dura: 0.4 }); } else this.por(o);
    }
    this.ativas = this.ativas.filter((o) => !o.fim);
  }
}

/** Redemoinho em volta do herói enquanto a guarda está de pé. */
export class Guarda {
  constructor(cena) {
    const g = new T.CylinderGeometry(1, 0.8, 1, 36, 1, true); this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uV: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT, uV; varying vec2 vU; void main(){ float f = fract(vU.x * 3. + vU.y * .7 - uT * 2.6), a = smoothstep(.0, .5, f) * smoothstep(1., .92, f) * smoothstep(0., .25, vU.y) * smoothstep(1., .75, vU.y); vec3 c = mix(vec3(1., .62, .14), vec3(1., .97, .86), smoothstep(.45, .85, f)); gl_FragColor = vec4(c, a * uV); ${saida} }` }));
    this.m.visible = false; this.m.frustumCulled = false; this.m.renderOrder = 4; cena.add(this.m);
  }
  passar(h) { const liga = h.acao === 'rebote'; this.m.visible = liga; if (!liga) return; const k = h.tAcao / h.durAcao, u = this.m.material.uniforms; this.m.position.set(h.x, 0.75, h.z); this.m.scale.set(0.95 + 0.1 * k, 1.25, 0.95 + 0.1 * k); u.uT.value = h.tAcao; u.uV.value = Math.min(1, k * 8) * Math.min(1, (1 - k) * 4) * 0.9; }
}

/** Marcas no chão que mostram onde o golpe do inimigo vai cair: círculo ou faixa. */
export class Avisos {
  constructor(cena) {
    const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.lista = Array.from({ length: 18 }, () => {
      const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uK: { value: 0 }, uF: { value: 0 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float uK, uF; varying vec2 vU; void main(){ float d = uF < .5 ? length(vU) : max(abs(vU.x), abs(vU.y)); if (d > 1.) discard; float q = uF < .5 ? d : (1. - vU.y) * .5; float cheio = step(q, uK), aro = step(uF < .5 ? .93 : .9, d); gl_FragColor = vec4(mix(vec3(.75, .06, .05), vec3(1., .75, .2), aro), max(aro * .95, .22 + .38 * cheio)); ${saida} }` }));
      m.visible = false; m.renderOrder = 2; cena.add(m); return { m, t: 0, d: 1 }; });
  }
  marcar(x, z, tx, tz, rumo, dur, faixa) { const a = this.lista.find((q) => !q.m.visible); if (!a) return null; a.t = 0; a.d = dur; a.m.visible = true; a.m.position.set(x, 0.04, z); a.m.rotation.y = rumo; a.m.scale.set(tx, 1, tz); a.m.material.uniforms.uF.value = faixa ? 1 : 0; a.m.material.uniforms.uK.value = 0; return a; }
  soltar(a) { if (a) a.m.visible = false; }
  limpar() { this.lista.forEach((a) => { a.m.visible = false; }); }
  passar(dt) { for (const a of this.lista) if (a.m.visible) { a.t += dt; a.m.material.uniforms.uK.value = Math.min(1, a.t / a.d); if (a.t > a.d + 0.06) a.m.visible = false; } }
}

/** Barras de vida sobre as cabeças, sempre de frente para a câmera que estiver desenhando. */
export class Barras {
  constructor(cena, n = 24) {
    const g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    this.p = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.f = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aP', this.p); g.setAttribute('aF', this.f); g.instanceCount = 0; this.g = g; this.n = n;
    const m = new T.Mesh(g, new T.ShaderMaterial({ depthTest: false, transparent: true, vertexShader: 'attribute vec4 aP; attribute vec2 aF; varying vec2 vU, vF; void main(){ vU = uv; vF = aF; vec4 p = viewMatrix * vec4(aP.xyz, 1.); p.xy += position.xy * vec2(aP.w, .17); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec2 vU, vF; void main(){ vec2 b = vec2(.05, .2); vec3 c = vec3(.012, .008, .03); if (all(greaterThan(vU, b)) && all(lessThan(vU, 1. - b))) { float k = (vU.x - b.x) / (1. - 2. * b.x); c = k < vF.x ? (vF.y > .5 ? vec3(.05, .42, .3) : vec3(.7, .05, .03)) : vec3(.09, .05, .08); } gl_FragColor = vec4(c, 1.); ${saida} }` })); m.frustumCulled = false; m.renderOrder = 6; cena.add(m);
  }
  mostrar(lista) { const k = Math.min(this.n, lista.length); for (let i = 0; i < k; i++) { const [x, y, z, larg, cheio, nosso] = lista[i]; this.p.setXYZW(i, x, y, z, larg); this.f.setXY(i, cheio, nosso ? 1 : 0); } this.g.instanceCount = k; this.p.needsUpdate = this.f.needsUpdate = true; }
}

/** Sementes da chefe, as sementes que o rebote devolve e as andorinhas (o chamado do herói). */
export class Voadores {
  constructor(cena) {
    const g = new T.BufferGeometry(); this.sem = []; this.volta = []; this.aves = []; this.mVolta = new T.InstancedMesh(new T.IcosahedronGeometry(0.24, 1), tinta({ cor: '#f6d270', chave: 'semente', borda: 0.9 }), 40); this.mSem = new T.InstancedMesh(new T.IcosahedronGeometry(0.2, 1), tinta({ cor: '#e2432c', chave: 'semente', borda: 0.5 }), 90);
    g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.36, -0.5, 0.16, -0.1, 0, 0, -0.12, 0, 0, 0.36, 0, 0, -0.12, 0.5, 0.16, -0.1, 0, 0, -0.05, -0.17, 0.02, -0.5, 0, 0, -0.24, 0, 0, -0.05, 0, 0, -0.24, 0.17, 0.02, -0.5], 3)); g.computeVertexNormals();
    this.mAve = new T.InstancedMesh(g, tinta({ cor: '#ffffff', lados: T.DoubleSide, chave: 'ave', borda: 0.4, mover: 'transformed.y += abs(position.x) * .9 * sin(uTempo * 26. + float(gl_InstanceID));' }), 20);
    for (const m of [this.mSem, this.mVolta, this.mAve]) { m.frustumCulled = false; m.castShadow = true; m.count = 0; cena.add(m); }
  }
  semear(x, z, rumo, vel, dano) { if (this.sem.length < 90) this.sem.push({ x, z, vx: Math.sin(rumo) * vel, vz: Math.cos(rumo) * vel, t: 0, dano }); }
  chamar(x, z, n, dano) { for (let i = 0; i < n; i++) this.aves.push({ x, z, y: 1.3, a: i / n * 6.283, t: -i * 0.03, dano, alvo: null, vez: i }); }
  /** Manda de volta as sementes por perto, cada uma para o inimigo mais próximo dela. */
  devolver(hx, hz, raio, inimigos) {
    const vivos = inimigos.filter((i) => i.vida > 0), longe = (i, s) => Math.hypot(i.x - s.x, i.z - s.z);
    for (const s of this.sem) { if (s.fim || Math.hypot(s.x - hx, s.z - hz) > raio) continue; s.fim = true; const a = vivos.length ? vivos.reduce((p, q) => (longe(p, s) < longe(q, s) ? p : q)) : null, dx = a ? a.x - s.x : -s.vx, dz = a ? a.z - s.z : -s.vz, d = Math.hypot(dx, dz) || 1; if (this.volta.length < 40) this.volta.push({ x: s.x, z: s.z, ux: dx / d, uz: dz / d, t: 0, dano: s.dano * 2 }); }
  }
  limpar() { this.sem = []; this.volta = []; this.aves = []; this.mSem.count = this.mVolta.count = this.mAve.count = 0; }
  passar(dt, { heroi, inimigos, mundo, acertou }) {
    for (const v of this.volta) { v.t += dt; v.x += v.ux * 17 * dt; v.z += v.uz * 17 * dt; const i = inimigos.find((q) => q.vida > 0 && Math.hypot(q.x - v.x, q.z - v.z) < q.raio + 0.3); if (i) { acertou(i, v.dano, v.ux, v.uz); v.fim = true; } else if (v.t > 2.5 || mundo.resolver({ x: v.x, z: v.z }, 0.12)) v.fim = true; }
    this.volta = this.volta.filter((v) => !v.fim); this.volta.forEach((v, i) => this.mVolta.setMatrixAt(i, M.compose(P.set(v.x, 0.7, v.z), Q.setFromEuler(E.set(v.t * 14, 0, v.t * 9)), S.setScalar(1)))); this.mVolta.count = this.volta.length; this.mVolta.instanceMatrix.needsUpdate = true;
    for (const s of this.sem) { if (s.fim) continue; s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; const p = { x: s.x, z: s.z }; if (s.t > 4 || mundo.resolver(p, 0.12)) s.fim = true; else if (Math.hypot(heroi.x - s.x, heroi.z - s.z) < 0.55 && heroi.sofrer(s.dano, s.vx, s.vz)) s.fim = true; }
    this.sem = this.sem.filter((s) => !s.fim); this.sem.forEach((s, i) => this.mSem.setMatrixAt(i, M.compose(P.set(s.x, 0.62 + 0.08 * Math.sin(s.t * 12), s.z), Q.setFromEuler(E.set(s.t * 9, 0, s.t * 6)), S.setScalar(1)))); this.mSem.count = this.sem.length; this.mSem.instanceMatrix.needsUpdate = true;
    const vivos = this.aves.length ? inimigos.filter((i) => i.vida > 0) : [];
    for (const b of this.aves) {
      b.t += dt; if (b.t < 0) continue; if (b.t > 0.35 && !(b.alvo?.vida > 0)) b.alvo = vivos.length ? vivos[b.vez % vivos.length] : null; let px, pz, py = 0.9;
      if (b.t < 0.35 || !b.alvo) { b.a += dt * 7; const r = 0.6 + Math.min(b.t, 1.4) * 2.2; px = heroi.x + Math.cos(b.a) * r; pz = heroi.z + Math.sin(b.a) * r; py = 1.2 + b.t; } else { px = b.alvo.x; pz = b.alvo.z; }
      const dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz) || 1, v = Math.min(17 * dt, d); b.rumo = Math.atan2(dx, dz); b.x += dx / d * v; b.z += dz / d * v; b.y += (py - b.y) * Math.min(1, dt * 6);
      if (b.alvo?.vida > 0 && b.t > 0.35 && d < b.alvo.raio + 0.5) { acertou(b.alvo, b.dano, dx / d, dz / d); b.fim = true; } if (b.t > 2.6) b.fim = true;
    }
    this.aves = this.aves.filter((b) => !b.fim); let n = 0; for (const b of this.aves) if (b.t >= 0 && n < 20) this.mAve.setMatrixAt(n++, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(0, b.rumo || 0, 0)), S.setScalar(1.15))); this.mAve.count = n; this.mAve.instanceMatrix.needsUpdate = true;
  }
}

// Cinturão: ~1.500 rochas com crateras. Cada uma troca de malha conforme o tamanho na tela; giram na placa de vídeo.
import * as T from 'three';
import { cristas, fbm, sorteio } from '../../nucleo/ruido.js';
import { PONTOS, DESTROCO, ESTACAO } from './percurso.js';
import { SOL, PLANETA } from './ceu.js';

/** Rocha de raio ~1 com crateras de borda erguida. A mesma semente dá a mesma pedra em qualquer detalhe. */
function rocha(sem, det) {
  const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, s = sorteio(sem * 131 + 7), e = [0.78 + s() * 0.30, 0.66 + s() * 0.26, 0.80 + s() * 0.34], C = []; for (let i = 0; i < 16; i++) { const y = s() * 2 - 1, a = s() * 6.283, r = Math.sqrt(1 - y * y); C.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.10 + s() ** 2.4 * 0.46]); }
  const mapa = new Map(), pos = [], idx = []; for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${Math.round(x * 8e3)},${Math.round(y * 8e3)},${Math.round(z * 8e3)}`; let j = mapa.get(k); if (j === undefined) {
      let d = 1 + fbm(x * 1.25 + sem * 5, y * 1.25, z * 1.25, 3) * 0.62 + (cristas(x * 2.1 + sem, y * 2.1, z * 2.1, 3) - 0.6) * 0.20 + fbm(x * 6 + sem, y * 6, z * 6, 3) * 0.055;
      for (const [a, b, c, r] of C) { const q = Math.acos(Math.min(1, a * x + b * y + c * z)) / r; if (q < 1.5) d += r * (q < 1 ? (q * q - 1) * 0.30 + 0.07 : 0.07 * Math.exp(-(((q - 1) / 0.20) ** 2))); }
      j = pos.length / 3; mapa.set(k, j); pos.push(x * d * e[0], y * d * e[1], z * d * e[2]); } idx.push(j); }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); r.setIndex(idx); r.computeVertexNormals(); return r;
}
const FORMAS = 4, NIVEIS = [[34, 14, 0.16], [15, 60, 0.045], [6, 260, 0.012], [2, 900, 0]]; // detalhe, vagas, tamanho aparente mínimo

export function materialRocha(app, extra = {}) {
  return new T.ShaderMaterial({ uniforms: { uCampo: { value: app.ruido.campo }, uRelevo: { value: app.ruido.relevo }, uSol: { value: SOL }, uPla: { value: PLANETA }, uT: { value: 0 }, uJato: { value: new T.Vector4() }, ...extra },
    vertexShader: /* glsl */`attribute vec4 lugar,giro; uniform float uT; varying vec3 vP,vN,vO,vNo; varying float vR,vTipo; vec3 gira(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
      void main(){ vec3 k=normalize(giro.xyz*2.-1.+.001); float a=giro.x*40.+uT*(fract(giro.w)-.5)*.5*min(1.,14./lugar.w); vTipo=floor(giro.w); vO=position*lugar.w; vNo=normal; vR=lugar.w; vec3 p=gira(position,k,a)*lugar.w+lugar.xyz; vP=p; vN=gira(normal,k,a); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */`uniform sampler2D uCampo,uRelevo; uniform vec3 uSol,uPla; uniform vec4 uJato; varying vec3 vP,vN,vO,vNo; varying float vR,vTipo;
      void main(){ vec3 n=normalize(vN), an=abs(vNo); vec3 dX=dFdx(vO), dY=dFdy(vO); vec2 q,x,y; if(an.y>an.x&&an.y>an.z){ q=vO.xz; x=dX.xz; y=dY.xz; } else if(an.x>an.z){ q=vO.zy; x=dX.zy; y=dY.zy; } else { q=vO.xy; x=dX.xy; y=dY.xy; }
        float e=1./(4.+vR*.55); vec4 a=textureGrad(uCampo,q*e*.35,x*e*.35,y*e*.35), b=textureGrad(uRelevo,q*e*.9,x*e*.9,y*e*.9), c=textureGrad(uRelevo,q*.115,x*.115,y*.115), f=textureGrad(uCampo,q*.045,x*.045,y*.045);
        vec2 g=(b.xy*2.-1.)*.85+(c.xy*2.-1.)*.65; vec3 t1=normalize(cross(n,vec3(.31,.9,.2))), t2=cross(n,t1); vec3 N=normalize(n+(t1*g.x+t2*g.y)*.75);
        vec3 cor=mix(vec3(.085,.074,.064),vec3(.30,.265,.225),clamp(b.a*.8+a.r*.7-.30,0.,1.)); cor=mix(cor,vec3(.19,.105,.060),smoothstep(.52,.70,f.r)*.55); float brilho=.05;
        if(vTipo>1.5){ float v=smoothstep(.47,.60,a.g+c.a*.2); cor=mix(cor,vec3(.42,.56,.66),v*.85); brilho=.05+v*.9; } else if(vTipo>.5){ float v=smoothstep(.60,.70,f.b*.7+a.a*.35); cor=mix(cor,vec3(.36,.27,.15),v*.6); brilho=.05+v*.45; }
        vec3 V=normalize(cameraPosition-vP), H=normalize(uSol+V); float nl=dot(N,uSol), lz=smoothstep(-.10,.10,dot(n,uSol)); float ab=.55+.6*b.a; vec3 s=cor*(vec3(3.1,2.8,2.45)*max(nl,0.)*lz*ab+vec3(.055,.085,.135)*pow(max(dot(n,uPla)*.5+.5,0.),2.)*ab+vec3(.010,.011,.016)); s+=vec3(3.,2.7,2.3)*pow(max(dot(N,H),0.),30.)*brilho*lz*max(nl,0.);
        vec3 j=uJato.xyz-vP; float dj=length(j); s+=cor*vec3(.35,.65,1.)*uJato.w*max(dot(N,j/dj),0.)*900./(dj*dj+60.);
        float D=length(vP-cameraPosition), nv=1.-exp(-D*.00024); vec3 po=vec3(.020,.017,.017)+vec3(.30,.20,.11)*pow(max(dot(-V,uSol),0.),6.)*.55; gl_FragColor=vec4(mix(s,po,nv),1.); }` });
}

export class Cinturao {
  constructor(app) {
    const s = sorteio(2024), L = this.l = [], P = PONTOS, perto = (x, y, z) => { let m = 1e9; for (let i = 0; i < P.length; i++) { const d = (P[i].x - x) ** 2 + (P[i].y - y) ** 2 + (P[i].z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
    const livre = (x, y, z, r) => !(Math.hypot(x - DESTROCO.x, y - DESTROCO.y) < 62 + r && z < DESTROCO.z0 + 60 && z > DESTROCO.z1 - 60) && Math.hypot(x - ESTACAO.x, y - ESTACAO.y, z - ESTACAO.z + 60) > 215 + r;
    const por = (x, y, z, r) => L.push({ x, y, z, r, a: s(), b: s(), c: s(), d: s() + (s() < 0.14 ? 2 : s() < 0.18 ? 1 : 0), f: Math.floor(s() * FORMAS), vivo: true, vida: Math.ceil(r / 4), dano: 0 });
    for (let t = 0; t < 60000 && L.length < 1500; t++) { const p = P[Math.floor(s() * P.length)], a = s() * 6.283, y = (s() * 2 - 1), dentro = s() < 0.13, o = dentro ? 9 + s() * 34 : 40 + s() ** 0.8 * 520, r = dentro ? 2.6 + s() * 7 : o > 190 && s() < 0.09 ? 48 + s() * 95 : 3 + s() ** 3.2 * 38; const x = p.x + Math.cos(a) * o, yy = p.y + y * o * 0.62, z = p.z + Math.sin(a) * o; if (z > -170 || !livre(x, yy, z, r)) continue; const d = perto(x, yy, z); if (d < r * 1.15 + (dentro ? 5 : 20)) continue; if (r > 20 && L.some((q) => q.r > 14 && Math.hypot(q.x - x, q.y - yy, q.z - z) < (q.r + r) * 0.95)) continue; por(x, yy, z, r); }
    this.caixas = new Map(); L.forEach((o) => { for (let k = Math.floor((o.z - o.r) / 160); k <= Math.floor((o.z + o.r) / 160); k++) { let c = this.caixas.get(k); if (!c) this.caixas.set(k, c = []); c.push(o); } });
    this.cacos = []; this.mat = materialRocha(app); this.grupo = new T.Group(); this.vagas = [];
    for (let f = 0; f < FORMAS; f++) for (let n = 0; n < NIVEIS.length; n++) { const [det, max] = NIVEIS[n], g = rocha(f + 1, det), q = new T.InstancedBufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(g.index); const lu = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage), gi = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage); q.setAttribute('lugar', lu); q.setAttribute('giro', gi); q.instanceCount = 0; const m = new T.Mesh(q, this.mat); m.frustumCulled = false; this.grupo.add(m); this.vagas.push({ q, lu, gi, max, n: 0 }); }
    // pedrisco em volta da câmera: dá a sensação de velocidade
    { const n = 520, g = rocha(9, 1), q = new T.InstancedBufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(g.index); const v = new Float32Array(n * 4); for (let i = 0; i < n; i++) v.set([s(), s(), s(), 0.05 + s() ** 3 * 0.42], i * 4); q.setAttribute('dado', new T.InstancedBufferAttribute(v, 4)); q.instanceCount = n; this.po = new T.Mesh(q, new T.ShaderMaterial({ uniforms: { uSol: { value: SOL }, uT: this.mat.uniforms.uT }, vertexShader: 'attribute vec4 dado; uniform float uT; varying vec3 vN; varying float vA; void main(){ const float L=260.; vec3 c=dado.xyz*L; vec3 w=c+L*floor((cameraPosition-c)/L+.5); float D=length(w-cameraPosition); float a=dado.x*30.+uT*(dado.y-.5)*2.; mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec3 p=position, n=normal; p.xz=m*p.xz; n.xz=m*n.xz; vN=n; vA=smoothstep(125.,90.,D); gl_Position=projectionMatrix*viewMatrix*vec4(w+p*dado.w*vA,1.); }', fragmentShader: 'varying vec3 vN; varying float vA; uniform vec3 uSol; void main(){ gl_FragColor=vec4(vec3(.19,.165,.14)*(max(dot(normalize(vN),uSol),0.)*3.2+.03),1.); }' })); this.po.frustumCulled = false; this.grupo.add(this.po); }
  }
  reiniciar() { this.l.forEach((o) => { o.vivo = true; o.vida = Math.ceil(o.r / 4); }); this.cacos.length = 0; }
  /** Rochas vivas perto de z. */
  perto(z) { return this.caixas.get(Math.floor(z / 160)) || VAZIO; }
  quebrar(o, vx, vy, vz, rnd) { o.vivo = false; const n = Math.round(7 + o.r * 0.7); for (let i = 0; i < n && this.cacos.length < 170; i++) { const a = rnd() * 6.283, y = rnd() * 2 - 1, h = Math.sqrt(1 - y * y), k = 5 + rnd() * 17, x = Math.cos(a) * h, z = Math.sin(a) * h; this.cacos.push({ x: o.x + x * o.r * 0.5, y: o.y + y * o.r * 0.5, z: o.z + z * o.r * 0.5, vx: x * k + vx, vy: y * k + vy, vz: z * k + vz, r: o.r * (0.14 + rnd() * 0.24), a: rnd(), b: rnd(), c: rnd(), d: Math.floor(o.d) + (rnd() < 0.5 ? 0.02 : 0.98), f: Math.floor(rnd() * FORMAS), t: 0, vivo: true }); } }
  atualizar(dt, t, camera) {
    this.mat.uniforms.uT.value = t; const C = camera.position, e = camera.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], V = this.vagas; for (const v of V) v.n = 0;
    const co = 1 / Math.tan(camera.getEffectiveFOV() * Math.PI / 360), por = (o) => { const x = o.x - C.x, y = o.y - C.y, z = o.z - C.z, D = Math.hypot(x, y, z); if (D > 3800 || x * fx + y * fy + z * fz < D * 0.42 - o.r * 1.6) return; const k = o.r / Math.max(D - o.r, 1) * co; if (k < 0.0016) return; let n = 0; while (n < NIVEIS.length - 1 && (k < NIVEIS[n][2] || V[o.f * NIVEIS.length + n].n >= V[o.f * NIVEIS.length + n].max)) n++; const v = V[o.f * NIVEIS.length + n]; if (v.n >= v.max) return; const i = v.n++ * 4; const l = v.lu.array, g = v.gi.array; l[i] = o.x; l[i + 1] = o.y; l[i + 2] = o.z; l[i + 3] = o.r; g[i] = o.a; g[i + 1] = o.b; g[i + 2] = o.c; g[i + 3] = o.d; };
    for (const o of this.l) if (o.vivo) por(o);
    for (let i = this.cacos.length - 1; i >= 0; i--) { const o = this.cacos[i]; o.t += dt; if (o.t > 9) { this.cacos.splice(i, 1); continue; } o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += dt * 0.012; por(o); }
    for (const v of V) { v.q.instanceCount = v.n; if (!v.n) continue; for (const a of [v.lu, v.gi]) { a.clearUpdateRanges(); a.addUpdateRange(0, v.n * 4); a.needsUpdate = true; } }
  }
}
const VAZIO = [];

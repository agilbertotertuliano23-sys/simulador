// Partículas integradas na GPU (só a emissão passa pela CPU) e rastros em fita.
import * as T from 'three';

export class Particulas {
  /** tipo: 'brilho' (aditivo, redondo), 'fumaca' (mistura, com ruído), 'risco' (aditivo, alongado na velocidade), 'fogo' (aditivo, língua turbulenta que esfria). */
  constructor(n, { tipo = 'brilho', campo = null } = {}) {
    this.n = n; this.i = 0; this.t = 0; this.min = n; this.max = -1; this.volta = false;
    const g = this.geo = new T.BufferGeometry();
    const a = (nome, k) => { const b = new T.BufferAttribute(new Float32Array(n * k), k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, b); return b; };
    this.pos = a('position', 3); this.vel = a('vel', 4); this.vida = a('vida', 4); this.cor = a('cor', 4);
    this.vida.array.fill(-1);
    this.u = { uT: { value: 0 }, uEsc: { value: 500 }, uCampo: { value: campo }, uVento: { value: new T.Vector3() } };
    const risco = tipo === 'risco', fumaca = tipo === 'fumaca', fogo = tipo === 'fogo';
    this.obj = new T.Points(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: fumaca ? T.NormalBlending : T.AdditiveBlending,
      vertexShader: /* glsl */`attribute vec4 vel,vida,cor; uniform float uT,uEsc; uniform vec3 uVento; varying vec4 vCor; varying vec3 vR; varying float vK;
        // vel.w = arrasto; vida = (nascimento, duração, tamanho inicial, tamanho final); cor.a < 0 → sem gravidade
        void main(){ float id=uT-vida.x, k=id/max(vida.y,.001); if(vida.y<=0.||k<0.||k>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
          float ar=max(vel.w,.001), f=(1.-exp(-ar*id))/ar; vK=k; vec3 p=position+vel.xyz*f+uVento*(id-f); if(cor.a>0.) p.y-=4.9*id*id/(1.+ar*id*.5);
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float tam=mix(vida.z,vida.w,sqrt(k));
          vec3 v=mat3(viewMatrix)*(vel.xyz*exp(-ar*id)); vR=vec3(normalize(v.xy+1e-4),fract(vida.x*37.7+position.x));
          gl_PointSize=min(tam*uEsc/max(-mv.z,.05),${risco ? '160.' : '340.'}); vCor=vec4(cor.rgb,abs(cor.a)*${fumaca ? 'smoothstep(0.,.12,k)*(1.-k)*(1.-k*.4)' : '(1.-k*k)'}); vCor.a*=smoothstep(.15,.9,-mv.z*uEsc*.002+.2); }`,
      fragmentShader: /* glsl */`varying vec4 vCor; varying vec3 vR; varying float vK; uniform sampler2D uCampo;
        void main(){ vec2 q=gl_PointCoord*2.-1.; ${risco ? 'q.y=-q.y; q=vec2(dot(q,vR.xy),dot(q,vec2(-vR.y,vR.x))); float d=length(q*vec2(1.,9.)); float a=smoothstep(1.,.0,d);'
          : fumaca ? 'float c=cos(vR.z*6.28),s=sin(vR.z*6.28); vec2 w=mat2(c,-s,s,c)*q; float n=texture2D(uCampo,w*.16+vR.z).b*.6+texture2D(uCampo,w*.42+vR.z).r*.4; float r=length(q); float a=smoothstep(1.,.25,r+(.55-n)*1.1); a*=a;'
            : fogo ? 'float c=cos(vR.z*6.28),s=sin(vR.z*6.28); vec2 w=mat2(c,-s,s,c)*q; float n=texture2D(uCampo,w*.13+vR.z+vec2(0.,vK*.10)).b*.62+texture2D(uCampo,w*.37-vR.z).g*.38; float r=length(q); float a=smoothstep(.95,.10,r+(.5-n)*1.3+vK*.35);'
              : 'float r=dot(q,q); float a=exp(-r*3.6)-.027; a=max(a,0.);'}
          ${fumaca ? 'vec3 cor=vCor.rgb*(.7+n*.6+(-q.y)*.16);' : fogo ? 'float q0=clamp(a*1.25-vK*.75,0.,1.); vec3 cor=vCor.rgb*mix(vec3(.55,.10,.03),mix(vec3(1.,.42,.10),vec3(1.,.86,.52),smoothstep(.45,1.,q0)),smoothstep(0.,.5,q0));' : 'vec3 cor=vCor.rgb;'} a*=vCor.a; if(a<.004) discard; gl_FragColor=vec4(cor,a); }`,
    }));
    this.obj.frustumCulled = false; this.obj.renderOrder = 20;
  }
  /** gravidade: true cai, false flutua. */
  emitir(x, y, z, vx, vy, vz, dur, t0, t1, r, g, b, a = 1, gravidade = false, arrasto = 1) {
    const i = this.i; this.i = (i + 1) % this.n;
    if (this.i === 0) this.volta = true;
    this.min = Math.min(this.min, i); this.max = Math.max(this.max, i);
    this.pos.setXYZ(i, x, y, z); this.vel.setXYZW(i, vx, vy, vz, arrasto); this.vida.setXYZW(i, this.t, dur, t0, t1); this.cor.setXYZW(i, r, g, b, gravidade ? a : -a);
  }
  atualizar(t, app) {
    this.t = t; this.u.uT.value = t;
    this.u.uEsc.value = app.pos.h / (2 * Math.tan(app.camera.getEffectiveFOV() * Math.PI / 360));
    if (this.max < 0) return;
    const [a, b] = this.volta ? [0, this.n] : [this.min, this.max + 1];
    for (const at of [this.pos, this.vel, this.vida, this.cor]) { at.clearUpdateRanges(); at.addUpdateRange(a * at.itemSize, (b - a) * at.itemSize); at.needsUpdate = true; }
    this.min = this.n; this.max = -1; this.volta = false;
  }
  limpar() { this.vida.array.fill(-1); this.min = 0; this.max = this.n - 1; }
}

/** Fita luminosa que segue um ponto e sempre encara a câmera. */
export class Rastro {
  constructor(n, largura, cor, { aditivo = true, intervalo = 0.016, alfa = 1 } = {}) {
    this.n = n; this.larg = largura; this.intervalo = intervalo; this.acum = 0; this.pts = []; this.alfa = alfa;
    const g = this.geo = new T.BufferGeometry();
    this.p = new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage);
    this.a = new T.BufferAttribute(new Float32Array(n * 4), 2).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('uv', this.a);
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.u = { uCor: { value: new T.Color(cor) }, uA: { value: alfa } };
    this.obj = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: aditivo ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform vec3 uCor; uniform float uA; void main(){ float b=1.-abs(vUv.x*2.-1.); gl_FragColor=vec4(uCor,uA*b*b*vUv.y*vUv.y*(1.-smoothstep(.90,1.,vUv.y))); }' }));
    this.obj.frustumCulled = false; this.obj.renderOrder = 15;
  }
  atualizar(ponto, camera, dt, ligado = true) {
    this.acum += dt;
    if (this.acum >= this.intervalo || !this.pts.length) { this.acum = 0; this.pts.unshift({ v: ponto.clone(), f: ligado ? 1 : 0 }); if (this.pts.length > this.n) this.pts.pop(); }
    else this.pts[0].v.copy(ponto);
    const L = this.pts.length, d = new T.Vector3(), c = new T.Vector3(), s = new T.Vector3();
    for (let i = 0; i < this.n; i++) {
      const q = this.pts[Math.min(i, L - 1)], w = this.pts[Math.min(i + 1, L - 1)], k = 1 - i / (this.n - 1);
      if (i < L - 1) { d.subVectors(q.v, w.v); c.subVectors(camera.position, q.v); s.crossVectors(d, c).normalize().multiplyScalar(this.larg * (0.35 + 0.65 * k)); }
      this.p.setXYZ(i * 2, q.v.x + s.x, q.v.y + s.y, q.v.z + s.z); this.p.setXYZ(i * 2 + 1, q.v.x - s.x, q.v.y - s.y, q.v.z - s.z);
      this.a.setXY(i * 2, 0, k * q.f); this.a.setXY(i * 2 + 1, 1, k * q.f);
    }
    this.p.needsUpdate = this.a.needsUpdate = true;
  }
  limpar() { this.pts.length = 0; }
}

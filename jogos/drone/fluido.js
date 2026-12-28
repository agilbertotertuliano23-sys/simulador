// Fluido do reservatório: superfície com ondas simuladas (a cascata e o sopro do drone perturbam), corpo luminoso e queda.
import * as T from 'three';
import { juntar, mover } from '../../nucleo/geo.js';

const N = 80, X = 16.4, Z = 2.6, W = 12.0, D = 13.2; export const NIVEL = 19.3;
export class Fluido {
  constructor(app, env, uT, mt) {
    this.h = new Float32Array(N * N); this.v = new Float32Array(N * N); this.obj = new T.Group(); this.resto = 0;
    const g = this.geo = new T.PlaneGeometry(W, D, N - 1, N - 1).rotateX(-Math.PI / 2); this.pos = g.attributes.position; this.nor = g.attributes.normal; this.pos.setUsage(T.DynamicDrawUsage); this.nor.setUsage(T.DynamicDrawUsage);
    const u = { uT, uCampo: { value: app.ruido.campo } };
    const sup = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: 'varying vec3 vP,vN; varying float vH; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normal; vH=position.y; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: /* glsl */`varying vec3 vP,vN; varying float vH; uniform float uT; uniform sampler2D uCampo;
        vec3 amb(vec3 r){ float y=max(r.y,0.); vec3 c=mix(vec3(.10,.02,.14),vec3(.035,.018,.06),y); c+=vec3(.75,.45,1.)*smoothstep(.93,.97,sin(r.x*5.+1.2)*.5+.5)*smoothstep(.25,.6,y)*.20; c+=vec3(1.,.8,1.)*smoothstep(.965,.99,dot(r,normalize(vec3(.35,.72,.60))))*2.2; c+=vec3(.25,.95,1.)*smoothstep(.90,.97,dot(r,normalize(vec3(-.62,.62,-.48))))*.55; return c; }
        void main(){ vec3 V=normalize(cameraPosition-vP); vec2 q=vP.xz*.045; vec2 d=vec2(texture2D(uCampo,q+uT*.006).r,texture2D(uCampo,q.yx-uT*.005).r)-.5; vec3 n=normalize(vN+vec3(d.x,0.,d.y)*.16); if(!gl_FrontFacing) n=-n; float nv=max(dot(n,V),0.), f=.03+.97*pow(1.-nv,5.);
          float borda=min(${(W / 2).toFixed(1)}-abs(vP.x-(${X.toFixed(1)})),${(D / 2).toFixed(1)}-abs(vP.z-(${Z.toFixed(1)}))); vec3 c=mix(vec3(.17,.006,.19),vec3(.42,.03,.40),clamp(.35+vH*2.6+d.x*.8,0.,1.)); c+=vec3(1.,.12,.72)*exp(-borda*2.2)*.7; c+=vec3(.9,.25,.8)*pow(max(dot(n,normalize(vec3(.2,1.,.5))),0.),70.)*.18;
          c=mix(c,amb(reflect(-V,n)),clamp(f+.05,0.,1.)); float e=smoothstep(.16,.42,vH)*.16; gl_FragColor=vec4(c+vec3(1.,.6,.95)*e,1.); }` })); sup.position.set(X, NIVEL, Z); this.obj.add(sup);
    // corpo: paredes internas luminosas com bolhas subindo
    const lados = []; for (const [l, a, p, r] of [[W, 13, [0, 0, D / 2], 0], [W, 13, [0, 0, -D / 2], Math.PI], [D, 13, [-W / 2, 0, 0], -Math.PI / 2], [D, 13, [W / 2, 0, 0], Math.PI / 2]]) lados.push(mover(new T.PlaneGeometry(l, a), p, [0, r, 0]));
    const corpo = new T.Mesh(juntar(lados), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vP; uniform float uT; uniform sampler2D uCampo; void main(){ float a=texture2D(uCampo,vec2(vP.x+vP.z,vP.y*.6-uT*.25)*.035).b; vec3 c=mix(vec3(.30,.012,.27),vec3(.85,.09,.68),a*a*1.2)*(.34+.46*vUv.y); vec2 b=min(vUv,1.-vUv); c+=vec3(1.,.25,.85)*exp(-min(b.x,b.y)*26.)*1.1; vec2 q=vec2((vP.x+vP.z)*1.6,vP.y*1.6-uT*1.3), i=floor(q); float s=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); if(s>.94){ float r=length(fract(q)-.5); c+=vec3(1.,.7,1.)*smoothstep(.05,.0,abs(r-.16-s*.05+.04))*.7; } gl_FragColor=vec4(c,1.); }` })); corpo.position.set(X, 12.9, Z); this.obj.add(corpo);
    // cascata que sai do bico
    const qg = new T.PlaneGeometry(4.6, 1, 40, 14), p = qg.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), x = p.getX(i); p.setXYZ(i, x, 21.5 - t * t * 2.3 - t * 0.1, -2.5 + t * 0.9 + Math.sin(x * 5) * 0.05 * (1 + t)); } qg.computeVertexNormals();
    const queda = new T.Mesh(qg, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: 'uniform float uT; varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vec3 q=position; q.z+=sin(q.x*7.+uT*9.+uv.y*8.)*.05*(1.-uv.y); vec4 p=modelMatrix*vec4(q,1.); vN=normal; vV=cameraPosition-p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vN,vV; uniform float uT; uniform sampler2D uCampo; void main(){ float a=texture2D(uCampo,vec2(vUv.x*.7,vUv.y*.10+uT*.22)).g, b=texture2D(uCampo,vec2(vUv.x*2.1,vUv.y*.2+uT*.36)).a; float f=a*.6+b*.6; vec3 c=mix(vec3(.38,.02,.33),vec3(1.,.42,.88),smoothstep(.35,.95,f)); c+=vec3(1.,.85,1.)*smoothstep(.78,1.,f)*.9; if(vUv.y<.12&&f<.5) discard; gl_FragColor=vec4(c*.95,1.); }` })); queda.position.set(16.6, 0, 0); this.obj.add(queda);
    this.luz = new T.PointLight(0xff3cc8, 120, 34, 1.6); this.luz.position.set(X, 15, Z + 1); this.obj.add(this.luz);
  }
  toque(x, z, raio, forca) { const i0 = (x - X) / W * (N - 1) + (N - 1) / 2, j0 = (z - Z) / D * (N - 1) + (N - 1) / 2, r = raio / W * N; for (let j = Math.max(1, Math.floor(j0 - r)); j <= Math.min(N - 2, j0 + r); j++) for (let i = Math.max(1, Math.floor(i0 - r)); i <= Math.min(N - 2, i0 + r); i++) { const d = Math.hypot(i - i0, j - j0) / r; if (d < 1) this.v[j * N + i] += forca * (1 - d * d); } }
  /** Altura da superfície sob (x, z), ou nada se estiver fora do tanque. */
  sobre(x, z) { return Math.abs(x - X) < W / 2 && Math.abs(z - Z) < D / 2; }
  passo(dt, t) {
    this.resto = Math.min(this.resto + dt, 0.05); const { h, v } = this; let mexeu = false;
    while (this.resto >= 1 / 60) { this.resto -= 1 / 60; mexeu = true; for (let k = 0; k < 5; k++) this.toque(16.6 - 2.2 + k * 1.1 + Math.sin(t * 7 + k * 2) * 0.3, -1.5, 0.55, Math.sin(t * 17 + k * 1.9) * 0.020);
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; v[k] = (v[k] + (h[k - 1] + h[k + 1] + h[k - N] + h[k + N] - 4 * h[k]) * 0.22) * 0.987; } for (let k = 0; k < N * N; k++) h[k] = (h[k] + v[k]) * 0.999; for (let i = 0; i < N; i++) { h[i] = h[i + N]; h[(N - 1) * N + i] = h[(N - 2) * N + i]; h[i * N] = h[i * N + 1]; h[i * N + N - 1] = h[i * N + N - 2]; } }
    if (!mexeu) return; const P = this.pos.array, Q = this.nor.array, e = (N - 1) / W * 0.30; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, a = (h[j * N + Math.max(0, i - 1)] - h[j * N + Math.min(N - 1, i + 1)]) * e, b = (h[Math.max(0, j - 1) * N + i] - h[Math.min(N - 1, j + 1) * N + i]) * e, m = 1 / Math.sqrt(a * a + b * b + 1); P[k * 3 + 1] = h[k]; Q[k * 3] = a * m; Q[k * 3 + 1] = m; Q[k * 3 + 2] = b * m; } this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}

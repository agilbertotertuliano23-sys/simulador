// Mar: ondas de Gerstner na GPU, a mesma conta na CPU (para flutuar) e espuma na margem.
import * as T from 'three';
import { GLSL_AMB } from './ambiente.js';

const ONDAS = [[1, 0.25, 62, 1], [0.7, -0.7, 34, 0.55], [-0.35, 0.95, 19, 0.32], [0.95, 0.6, 11, 0.18]]; // dir x, z, comprimento, amplitude relativa

export class Mar {
  /** op: { altura, funda, rasa, uniforms, glsl (marExtra no pixel), ondas (as quatro), onda (marOnda no vértice) } */
  constructor(amb, { altura = 0.5, funda = 0x02242b, rasa = 0x0f8a80, aneis = 150, setores = 144, primeiro = 1.1, razao = 1.052, uniforms = {}, glsl = 'vec3 marExtra(vec3 c,vec3 p,vec3 n,vec3 V,float D){ return c; }', aspereza = 1, nuvens = true, ondas = ONDAS, onda = 'void marOnda(vec2 b,inout vec3 p,inout vec3 n,inout float cr){}' } = {}) {
    this.altura = altura; this.t = 0;
    this.ondas = ondas.map(([x, z, L, a]) => { const m = Math.hypot(x, z), k = 2 * Math.PI / L; return { x: x / m, z: z / m, k, w: Math.sqrt(9.81 * k), a }; });
    const pos = [], idx = [], A = setores;
    for (let i = 0; i <= aneis; i++) { const r = i ? primeiro * (razao ** i - 1) / (razao - 1) : 0; for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < aneis; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + 1, c = a + A + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const vet = this.ondas.map((o) => new T.Vector4(o.x, o.z, o.k, o.w)), am = new T.Vector4(...this.ondas.map((o) => o.a));
    this.u = { ...amb, uCentro: { value: new T.Vector2() }, uOnda: { value: vet }, uAmp: { value: am }, uAlt: { value: altura }, uFunda: { value: new T.Color(funda) }, uRasa: { value: new T.Color(rasa) }, uAsp: { value: aspereza }, ...uniforms };
    this.obj = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, side: T.DoubleSide,
      vertexShader: /* glsl */`uniform vec2 uCentro; uniform vec4 uOnda[4]; uniform vec4 uAmp; uniform float uAlt,uTempo; varying vec3 vP; varying vec3 vN; varying float vCr;
        ${onda}
        void main(){ vec2 b=position.xz+uCentro; float D=length(position.xz); vec3 p=vec3(b.x,0.,b.y); vec3 n=vec3(0.,1.,0.); float cr=0.;
          for(int i=0;i<4;i++){ vec4 o=uOnda[i]; float f=smoothstep(26./o.z*6.,4./o.z*6.,D*.25); float a=uAmp[i]*uAlt*f; float t=dot(o.xy,b)*o.z-o.w*uTempo; float s=sin(t),c=cos(t);
            p.y+=a*s; p.xz+=o.xy*c*a*.75; n.xz-=o.xy*o.z*a*c; n.y-=o.z*a*s*.75; cr+=s*uAmp[i]; }
          marOnda(b,p,n,cr); vP=p; vN=n; vCr=cr; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: GLSL_AMB + /* glsl */`uniform vec3 uFunda,uRasa; uniform float uAsp,uAlt; varying vec3 vP,vN; varying float vCr;
        ${glsl}
        void main(){ vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec2 p=vP.xz; float t=uTempo;
          vec2 r1=texture2D(uRelevo,p*.021+vec2(t*.010,t*.006)).xy*2.-1., r2=texture2D(uRelevo,p*.057+vec2(-t*.018,t*.012)).xy*2.-1., r3=texture2D(uRelevo,p*.19+vec2(t*.04,-t*.03)).xy*2.-1.;
          float lod=1./(1.+D*.0035); vec2 r=(r1*.55+r2*.42*lod+r3*.35*lod*lod)*uAsp*(.35+.65*lod);
          vec3 n=normalize(vN+vec3(r.x,0.,r.y)*.50); bool baixo=!gl_FrontFacing;
          if(baixo){ ${glsl.includes('void marCorte') ? 'marCorte(vP);' : ''} // superfície vista de dentro da água: janela de Snell
            vec3 q=-V; float j=smoothstep(.55,.82,q.y+r.x*.25); vec3 c=mix(uRasa*.42,corCeu(normalize(vec3(q.x,abs(q.y),q.z)))*.9+uSolCor*pow(max(dot(q,uSolDir)+r.y*.12,0.),24.)*2.5,j); gl_FragColor=vec4(nevoa(c,vP),1.); return; }
          float nv=max(dot(n,V),0.02), fr=.022+.978*pow(1.-nv,5.); fr*=mix(.92,.50,smoothstep(150.,2500.,D));
          vec3 R=reflect(-V,n); R.y=abs(R.y)+.02; vec3 ref=corCeu(R); ${nuvens ? 'vec4 nu=corNuvem(normalize(R+vec3(0.,.08,0.))); ref=mix(ref,nu.rgb,nu.a*.7);' : ''}
          float sss=pow(max(dot(V,-normalize(uSolDir+n*.5)),0.),3.); vec3 agua=mix(uFunda,uRasa,clamp(.16+vCr*.16+r.x*.14+sss*.8,0.,1.));
          agua*=.55+.95*max(dot(n,uSolDir),0.);
          vec3 c=mix(agua,ref,fr); vec3 H=normalize(uSolDir+V); float hh=max(dot(n,H),0.); float gl=pow(hh,460.)*3.6+pow(hh,80.)*.13; c+=uSolCor*gl*smoothstep(0.,.08,uSolDir.y);
          float cr=smoothstep(1.05,1.75,vCr+r2.x*.9)*smoothstep(.45,.75,texture2D(uCampo,p*.05).a)*uAlt; c=mix(c,vec3(.75,.85,.85)*(uSolCor*.6+uAmbCeu*.6),clamp(cr,0.,.7));
          c=marExtra(c,vP,n,V,D); gl_FragColor=vec4(nevoa(c,vP),1.); }` }));
    this.obj.frustumCulled = false; this.obj.renderOrder = 5;
  }
  /** Altura da onda em (x, z), igual à da GPU. */
  nivel(x, z) { let y = 0; for (const o of this.ondas) y += o.a * this.altura * Math.sin((o.x * x + o.z * z) * o.k - o.w * this.t); return y; }
  atualizar(t, camera) { this.t = t; this.u.uCentro.value.set(camera.position.x, camera.position.z); this.u.uAlt.value = this.altura; }
}

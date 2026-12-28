// Em volta do jogador: o convés, os dois navios da escolta, a espuma nos cascos e as boias que projetam alvos e viram jardins.
import * as T from 'three';
import { sorteio } from '../../nucleo/ruido.js';
import { GLSL_CEU } from './ceu.js';
import { lerPecas } from './modelo.js';
import { lamina, COR_FOLHA } from './planta.js';

export const PISO = 9.3, OLHO = 1.7;
/** Boias: rumo em graus (0 = à frente) e distância. */
const BOIAS = [[-5, 40], [9, 46], [-17, 60], [17, 62], [2, 72], [-10, 88], [12, 92], [-23, 98], [23, 106], [4, 120], [-15, 134], [16, 140], [-4, 156], [-29, 120], [-3, 215], [7, 255], [-12, 295], [13, 330], [1, 385]];
export const LONGE = 14; // daqui em diante, só para a luneta

export function matMundo(u) {
  return new T.ShaderMaterial({ uniforms: { ...u }, side: T.DoubleSide, vertexShader: /* glsl */`attribute vec4 cor,mat; varying vec3 vP,vN,vL; varying vec4 vCor,vMat; void main(){ vec4 w=vec4(position,1.); vec3 n=normal; vL=position;
      #ifdef USE_INSTANCING
      w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
      #endif
      w=modelMatrix*w; vP=w.xyz; vN=mat3(modelMatrix)*n; vCor=cor; vMat=mat; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_CEU + /* glsl */`uniform sampler2D uCampo,uRelevo; varying vec3 vP,vN,vL; varying vec4 vCor,vMat; void main(){ vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec3 n=normalize(vN); if(dot(n,V)<0.) n=-n; vec3 an=abs(n); vec2 q=an.x>max(an.y,an.z)?vL.zy:an.y>an.z?vL.xz:vL.xy; vec3 cor=vCor.rgb*vCor.rgb; float rug=vMat.x, met=vMat.y, luz=vMat.z, ao=vCor.a;
      vec4 g=texture2D(uCampo,q*.045), f=texture2D(uCampo,q*.31); float perto=exp(-D*.05); vec3 r2=texture2D(uRelevo,q*1.9).xyz*2.-1.; n=normalize(n+vec3(r2.x,0.,r2.y)*.10*perto*step(.4,rug));
      float parede=1.-smoothstep(.2,.6,an.y); float escorre=texture2D(uCampo,vec2(q.x*.42,q.y*.022)).r*parede; float ferr=smoothstep(.62,.80,escorre+(g.a-.5)*.35+vMat.w*.12)*step(luz,.1)*step(met,.5); cor=mix(cor,vec3(.20,.085,.035),ferr*.42); cor*=.80+.40*g.a*.9+.10*f.r; float molhado=smoothstep(1.1,.0,vP.y)*parede; cor*=1.-molhado*.55; rug=mix(rug,.18,molhado); rug=clamp(rug+(f.a-.5)*.22,.05,1.);
      vec3 amb=mix(uAmbChao*1.3,uAmbCeu,n.y*.5+.5)*(.35+.65*ao)*ao; float nl=max(dot(n,uSolDir),0.); vec3 c=cor*(1.-met)*(amb*1.25+uSolCor*nl*smoothstep(.25,.7,ao)*1.15); vec3 R=reflect(-V,n); vec3 f0=mix(vec3(.04),cor,met); float nv=max(dot(n,V),0.); vec3 F=f0+(max(vec3(1.-rug),f0)-f0)*pow(1.-nv,5.); c+=lerEnv(R,rug*6.5)*F*ao; vec3 H=normalize(uSolDir+V); float e=mix(900.,12.,sqrt(rug)); c+=uSolCor*F*pow(max(dot(n,H),0.),e)*(e*.02+.2)*step(.001,nl)*ao;
      c+=vCor.rgb*vCor.rgb*luz*1.7; gl_FragColor=vec4(bruma(c,vP),1.); }` });
}

export async function criarMundo(app, ceu, mar) {
  const { geos } = await lerPecas('modelos/navios.bin'), obj = new T.Group(), m = matMundo(ceu.u), por = (g, p, ry) => { const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.y = ry; obj.add(o); return o; };
  const branco = por(geos.branco, [64, 0, -84], 0.62), patrulha = por(geos.patrulha, [-37, 0, -47], -0.95), conves = por(geos.conves, [0, PISO, 0], 0); conves.frustumCulled = false;
  // espuma onde a água encosta nos cascos e esteira curta
  const esp = (l, c, o) => { const e = new T.Mesh(new T.PlaneGeometry(l * 2.6, c * 1.5, 14, 30).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { ...ceu.u, uM: { value: new T.Vector2(l, c) } }, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vP; varying vec2 vL; void main(){ vL=position.xz; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z-=.0006*gl_Position.w; }', fragmentShader: GLSL_CEU + /* glsl */`uniform sampler2D uCampo; uniform vec2 uM; varying vec3 vP; varying vec2 vL; void main(){ vec2 q=vL/(uM*.5); float af=pow(clamp(1.-pow(max(-q.y,0.),2.4),0.,1.),.55); float d=abs(q.x)-af*step(abs(q.y),1.02); float n=texture2D(uCampo,vP.xz*.09+vec2(0.,uTempo*.02)).a*.6+texture2D(uCampo,vP.xz*.31-vec2(uTempo*.03,0.)).r*.4; float a=smoothstep(.34,.0,d)*smoothstep(.40,.66,n+smoothstep(.16,.0,d)*.24)*smoothstep(1.45,1.0,abs(q.y)); if(a<.01) discard; gl_FragColor=vec4(bruma(vec3(.50,.57,.60)*(uAmbCeu*1.1+uSolCor*.3),vP),a*.62); }` })); e.position.set(o.position.x, 0.42, o.position.z); e.rotation.y = o.rotation.y; e.renderOrder = 3; obj.add(e); return e; }; esp(12.5, 62, branco); esp(7.2, 27, patrulha);
  // boias
  const boias = BOIAS.map(([g, d], i) => { const a = g * Math.PI / 180; return { i, p: new T.Vector3(Math.sin(a) * d, 0, -Math.cos(a) * d), x: Math.sin(a) * d, z: -Math.cos(a) * d, planta: 0, alvo: 0, g, d }; }), inst = new T.InstancedMesh(geos.boia, m, boias.length); inst.frustumCulled = false; obj.add(inst);
  const FO = 26, lam = lamina(4, 7), jg = new T.InstancedBufferGeometry(); jg.index = lam.index; for (const k of ['position', 'normal', 'uv']) jg.setAttribute(k, lam.attributes[k]); jg.instanceCount = FO * boias.length; const s = sorteio(5), jA = [], jB = []; for (let b = 0; b < boias.length; b++) for (let i = 0; i < FO; i++) { const k = i / FO; jA.push(i * 2.39996 + s() * 0.5, 0.25 + k * 1.1 + s() * 0.2, 0.95 + s() * 0.75, b); jB.push(0.30 + 0.45 * (1 - k) * s(), 1.05 + (1 - k) * 0.55 - k * 0.5, k, s()); }
  jg.setAttribute('jA', new T.InstancedBufferAttribute(new Float32Array(jA), 4)); jg.setAttribute('jB', new T.InstancedBufferAttribute(new Float32Array(jB), 4)); const uP = { value: boias.map(() => new T.Vector4()) };
  const jardim = new T.Mesh(jg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...ceu.u, uP }, defines: { NB: boias.length }, vertexShader: /* glsl */`attribute vec4 jA,jB; uniform vec4 uP[NB]; uniform float uTempo; varying vec2 vQ; varying vec3 vP,vN; varying float vS; void main(){ vec4 b=uP[int(jA.w+.5)]; float k=smoothstep(jB.z*.7,jB.z*.7+.3,b.w); vQ=uv; vS=jB.w; float a=jA.x, e=jA.y+sin(uTempo*1.3+jA.x*3.)*.05; vec3 r=vec3(cos(a),0.,sin(a)), t=vec3(-sin(a),0.,cos(a)), d=r*sin(e)+vec3(0.,cos(e),0.), n=cross(t,d); vec3 p=b.xyz+r*jB.x+vec3(0.,jB.y,0.)+(t*position.x+d*position.y-n*position.z)*jA.z*k; vP=p; vN=t*normal.x+d*normal.y-n*normal.z; gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: GLSL_CEU + COR_FOLHA + /* glsl */`varying vec2 vQ; varying vec3 vP,vN; varying float vS; void main(){ vec3 V=normalize(cameraPosition-vP), n=normalize(vN); if(dot(n,V)<0.) n=-n; float sol=dot(n,uSolDir); vec3 cor=corFolha(vQ,vS)*1.2; vec3 c=cor*(uAmbCeu*(1.+.5*n.y)+uSolCor*max(sol,0.)*1.3)+cor*vec3(2.2,2.,.6)*uSolCor*max(-sol,0.); c+=lerEnv(reflect(-V,n),3.)*(.03+.3*pow(1.-max(dot(n,V),0.),5.)); gl_FragColor=vec4(bruma(c,vP),1.); }` })); jardim.frustumCulled = false; obj.add(jardim);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), um = new T.Vector3(1, 1, 1), nivel = (x, z) => mar.nivel(x, z);
  return { obj, boias, branco, patrulha, conves, limpar() { boias.forEach((b) => { b.planta = b.alvo = 0; }); },
    atualizar(dt, t) { boias.forEach((b, i) => { b.p.set(b.x, nivel(b.x, b.z) * 0.8, b.z); const gx = nivel(b.x + 1, b.z) - nivel(b.x - 1, b.z), gz = nivel(b.x, b.z + 1) - nivel(b.x, b.z - 1); q.setFromEuler(e.set(gz * 0.45, i * 1.7, -gx * 0.45)); inst.setMatrixAt(i, m4.compose(b.p, q, um)); b.planta += (b.alvo - b.planta) * (1 - Math.exp(-1.6 * dt)); uP.value[i].set(b.p.x, b.p.y, b.p.z, b.planta); }); inst.instanceMatrix.needsUpdate = true;
      patrulha.position.y = nivel(patrulha.position.x, patrulha.position.z) * 0.5; patrulha.rotation.z = Math.sin(t * 0.7) * 0.022; patrulha.rotation.x = Math.sin(t * 0.53 + 1) * 0.014; branco.position.y = Math.sin(t * 0.4) * 0.12; branco.rotation.z = Math.sin(t * 0.37 + 2) * 0.008; } };
}

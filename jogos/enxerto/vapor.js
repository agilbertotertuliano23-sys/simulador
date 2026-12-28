// Vapor frio que escapa quando a ampola sai ou encaixa, e a semente levada pela mão.
import * as T from 'three';
import { PROJ, REFL } from './materiais.js';

export function criarVapor(luz, planta) {
  const N = 26, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = N; const s = new Float32Array(N * 4); let k = 7; for (let i = 0; i < s.length; i++) { k = (k * 16807) % 2147483647; s[i] = k / 2147483647; } g.setAttribute('s', new T.InstancedBufferAttribute(s, 4));
  const u = { ...luz, uK: { value: 1 } }, obj = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: PROJ + /* glsl */`attribute vec4 s; uniform float uK; varying vec2 vUv; varying float vA,vS; void main(){ float n=clamp((uK-s.x*.35)/.65,0.,1.); float a=s.y*6.2832, r=.030+n*(.035+.10*s.z); vec3 p=vec3(cos(a)*r,sin(a)*r,.095+(s.w-.5)*.03+(s.z<.4?-.200:0.)); vec4 mv=modelViewMatrix*vec4(p,1.); mv.y-=n*n*.035; float g=s.w*6.28+n*1.5; vec2 o=mat2(cos(g),-sin(g),sin(g),cos(g))*position.xy; mv.xy+=o*(.035+n*.13); vUv=uv; vS=s.w; vA=smoothstep(0.,.10,n)*(1.-n)*(1.-n); gl_Position=projA(mv); }`,
    fragmentShader: REFL + /* glsl */`uniform sampler2D uCampo; varying vec2 vUv; varying float vA,vS; void main(){ vec2 q=vUv*2.-1.; float r=length(q), n=texture2D(uCampo,vUv*.22+vS*3.).b*.6+texture2D(uCampo,vUv*.55+vS).r*.4; float a=smoothstep(1.,.15,r+(.55-n)*1.3)*vA*.55; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.46,.53,.57),vec3(.20,.62,.50),uMenta*.22),a); }` }));
  obj.frustumCulled = false; obj.renderOrder = 60; obj.visible = false; const semente = new T.Mesh(planta.geoSemente, planta.matSem); semente.frustumCulled = false; semente.visible = false; let ini = -1, tk = 9;
  return { obj, semente, tocar(lista, t, dt) { tk += dt; for (const h of lista) if (t >= h && t - dt < h && ini !== h) { ini = h; tk = 0; } if (tk > 0.1) ini = -1; const v = tk / 2.4; obj.visible = v < 1; u.uK.value = v; } };
}

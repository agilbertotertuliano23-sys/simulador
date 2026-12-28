// Dupla hélice da câmara: duas fitas e os degraus, que se montam de trás para a frente e acendem.
import * as T from 'three';
import { PROJ } from './materiais.js';

export function criarDna(luz) {
  const P = [], D = [], S = [], I = [], Z0 = -0.166, Z1 = -0.262, VOLTAS = 3.1, R = 0.0058; let o = 0;
  const tubo = (f, n, r, s) => { const seg = 7; let u = new T.Vector3(0.2, 1, 0.1); for (let i = 0; i <= n; i++) { const p = f(i / n), t = f(Math.min(1, i / n + 0.01)).sub(f(Math.max(0, i / n - 0.01))).normalize(); u = u.addScaledVector(t, -u.dot(t)).normalize(); const v = t.clone().cross(u); for (let j = 0; j < seg; j++) { const a = j / seg * 6.2832, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); P.push(p.x, p.y, p.z); D.push(d.x * r, d.y * r, d.z * r); S.push(s(i / n)); } } for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = o + i * seg + j, b = o + i * seg + (j + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); } o = P.length / 3; };
  const ponto = (t, l) => { const a = t * VOLTAS * Math.PI * 2 + l * Math.PI; return new T.Vector3(Math.cos(a) * R, Math.sin(a) * R, Z0 + (Z1 - Z0) * t); };
  for (let q = 0; q < 3; q++) { const w = q / 3 * Math.PI * 2, c = new T.Vector3(Math.cos(w) * 0.0145, Math.sin(w) * 0.0145, 0), em = (t, l) => ponto(t, l).add(c); // três hélices em volta do êmbolo
    for (const l of [0, 1]) tubo((t) => em(t, l), 70, 0.00085, (t) => t); for (let i = 1; i < 24; i++) { const t = i / 24, a = em(t, 0), b = em(t, 1); tubo((k) => a.clone().lerp(b, 0.5 + (k - 0.5) * 0.92), 3, 0.0005, () => t); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('dir', new T.Float32BufferAttribute(D, 3)); g.setAttribute('s', new T.Float32BufferAttribute(S, 1)); g.setIndex(I);
  const u = { ...luz, uCresce: { value: 0 }, uBrilho: { value: 1 }, uT: { value: 0 }, uCaos: { value: 0 } };
  const obj = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: PROJ + /* glsl */`attribute vec3 dir; attribute float s; uniform float uCresce,uT,uCaos; varying float vS,vF; varying vec3 vN,vP; void main(){ vS=s; float k=smoothstep(s-.06,s+.02,uCresce*1.08); vF=k; float a=uT*1.4; mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec3 p=position+dir*k; p.xy=m*p.xy; p+=uCaos*vec3(sin(s*91.+uT*7.),cos(s*67.+uT*9.),sin(s*43.+uT*5.))*.010; vec4 mv=modelViewMatrix*vec4(p,1.); vec3 d=dir; d.xy=m*d.xy; vN=normalMatrix*d; vP=mv.xyz; gl_Position=projA(mv); }`,
    fragmentShader: /* glsl */`uniform float uBrilho,uT,uCresce; varying float vS,vF; varying vec3 vN,vP; void main(){ if(vF<.02) discard; float f=pow(1.-abs(dot(normalize(vN),normalize(vP))),1.5); float o=.6+.4*sin(vS*38.-uT*6.); float ponta=exp(-abs(vS-uCresce)*24.)*step(uCresce,.995); gl_FragColor=vec4((vec3(.04,.95,.66)*(.55+f*1.1)*o+vec3(.6,1.,.9)*(ponta*2.+f*.25))*uBrilho*vF,1.); }` }));
  obj.frustumCulled = false; obj.renderOrder = 12;
  // névoa acesa que enche a câmara
  const h = new T.CylinderGeometry(0.0245, 0.0245, 0.104, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.214), n = new T.Mesh(h, new T.ShaderMaterial({ uniforms: { ...u, uNevoaC: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: PROJ + 'varying vec3 vO,vN,vP; void main(){ vO=position; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vP=mv.xyz; gl_Position=projA(mv); }',
    fragmentShader: /* glsl */`uniform sampler2D uCampo; uniform float uT,uNevoaC; varying vec3 vO,vN,vP; void main(){ float f=abs(dot(normalize(vN),normalize(vP))); vec2 q=vec2(atan(vO.y,vO.x)*.10,vO.z*3.); float r=texture2D(uCampo,q+vec2(uT*.02,-uT*.07)).b*texture2D(uCampo,q*2.3-vec2(0.,uT*.11)).r; float e=smoothstep(-.262,-.235,vO.z)*smoothstep(-.158,-.172,vO.z); gl_FragColor=vec4(mix(vec3(.01,.55,.42),vec3(.25,1.,.82),r*1.6)*(.05+r*1.1)*f*e*uNevoaC,1.); }` }));
  n.frustumCulled = false; n.renderOrder = 13; const grupo = new T.Group(); grupo.add(obj, n);
  return { obj: grupo, u, set nevoa(v) { n.material.uniforms.uNevoaC.value = v; n.visible = v > 0.003; }, helice: obj };
}

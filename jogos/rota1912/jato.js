// O caça montado: bocal que gira, porta da turbina, trem de pouso e a chama do pós-combustor.
import * as T from 'three';
import { seguir, suave } from '../../nucleo/util.js';
import { geoJato, geoBocal, geoPorta, geoTrem, BOCAL, PORTA } from './jato-forma.js';
import { materialJato } from './pintura.js';

export function criarJato(u) {
  const obj = new T.Group(); obj.name = 'veiculo'; obj.rotation.order = 'YXZ'; const mat = materialJato(u), corpo = new T.Mesh(geoJato(), mat), bocal = new T.Group(), porta = new T.Mesh(geoPorta(), mat), trem = new T.Mesh(geoTrem(), mat); bocal.position.set(...BOCAL); porta.position.set(...PORTA); bocal.add(new T.Mesh(geoBocal(), mat)); obj.add(corpo, bocal, porta, trem);
  const uC = { uTempo: u.uTempo, uF: { value: 0 } }, g = new T.CylinderGeometry(0.02, 0.50, 1, 22, 14, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), chama = new T.Mesh(g, new T.ShaderMaterial({ uniforms: uC, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'uniform float uF; varying float vS; varying vec3 vN,vV; void main(){ vS=position.z; vec3 p=position; p.xy*=1.+.35*sin(vS*3.14)*uF; p.z*=1.2+uF*6.5; vec4 q=modelViewMatrix*vec4(p,1.); vV=normalize(-q.xyz); vN=normalize(normalMatrix*vec3(position.xy,0.)); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform float uF,uTempo; varying float vS; varying vec3 vN,vV; void main(){ float b=pow(abs(dot(normalize(vN),vV)),1.6); float d=pow(max(sin(vS*26.-1.2),0.),3.)*(1.-vS)*uF; vec3 c=mix(vec3(1.9,.72,.30),vec3(.42,.34,1.5),smoothstep(0.,.45,vS)); gl_FragColor=vec4(c*(.8+d*2.6)+vec3(2.,1.2,.7)*d,b*(1.-vS)*uF*1.05*(.92+.08*sin(uTempo*70.+vS*40.))); }' })); chama.position.z = 1.05; chama.frustumCulled = false; chama.renderOrder = 19; bocal.add(chama);
  let abre = 0; return { obj, bocal, mat,
    atualizar(dt, v) { abre = seguir(abre, v.k > 0.25 ? 1 : 0, 2.2, dt); bocal.rotation.x = suave(0.1, 1, v.k) * 1.62; porta.rotation.x = -abre * 1.12; trem.visible = abre > 0.03; trem.scale.set(1, Math.max(0.01, suave(0.3, 1, abre)), 1); mat.uniforms.uQuente.value = 0.25 + v.turbo * 1.3; uC.uF.value = Math.max(v.turbo, v.k * 0.10); } };
}

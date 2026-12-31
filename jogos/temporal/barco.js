// O barco montado: casco, roda do leme que gira, lanterna que balança, bandeira e o nome na popa.
import * as T from 'three';
import { textura } from '../../nucleo/tela2d.js';
import { limitar, seguir } from '../../nucleo/util.js';
import { geoBarco, geoLanterna, geoRoda, geoBandeira, borda, POPA, RODA, LANTERNA, LAMPIAO } from './barco-forma.js';
import { materialPeca } from './madeira.js';
import { GLSL_LUZ } from './luzes.js';

export const NOME = 'ESTRELA';
export function criarBarco(u) {
  const obj = new T.Group(); obj.name = 'veiculo'; obj.rotation.order = 'YXZ'; const mat = materialPeca(u), casco = new T.Mesh(geoBarco(), mat), roda = new T.Mesh(geoRoda(), mat), eixo = new T.Group(), lanterna = new T.Mesh(geoLanterna(), mat), pano = new T.Mesh(geoBandeira(), materialPeca(u, { bandeira: true }));
  eixo.position.set(...RODA); eixo.rotation.x = 0.16; eixo.add(roda); lanterna.position.set(...LANTERNA); pano.position.set(0, 6.0, -0.50); pano.rotation.y = 0.5; obj.add(casco, eixo, lanterna, pano);
  const letra = textura(512, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 74px Georgia, "Times New Roman", serif'; x.letterSpacing = '10px'; x.fillText(NOME, w / 2, 50); x.font = '700 24px Georgia, "Times New Roman", serif'; x.letterSpacing = '8px'; x.fillText('PARAÍBA', w / 2, 106); });
  const nome = new T.Mesh(new T.PlaneGeometry(1.75, 0.44), new T.ShaderMaterial({ uniforms: { ...u, uNome: { value: letra } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vUv; varying vec3 vP,vN; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: GLSL_LUZ + 'uniform sampler2D uNome; varying vec2 vUv; varying vec3 vP,vN; void main(){ float a=texture2D(uNome,vUv).r; if(a<.05) discard; vec3 n=normalize(vN),e; vec3 l=lampadas(vP,n,normalize(cameraPosition-vP),.5,e)+uAmbCeu*2.6+uSolCor*.6; gl_FragColor=vec4(nevoa(vec3(.80,.76,.66)*l+vec3(.10,.09,.075),vP),a); }' })); nome.position.set(0.12, borda(POPA) - 0.42, POPA + 0.06); obj.add(nome);
  const v = new T.Vector3(), luz = new T.Vector3(...LAMPIAO), balanco = { x: 0, z: 0, vx: 0, vz: 0 };
  return { obj, mat, casco: casco.geometry,
    /** b: estado do barco; leme de -1 a 1. */
    atualizar(dt, t, b, leme) {
      roda.rotation.z = seguir(roda.rotation.z, -leme * 2.6, 4, dt); mat.uniforms.uRumo.value = b.psi; const q = balanco, k = 14; q.vx += ((-b.arf - q.x) * k - q.vx * 0.7 - b.va * 1.2) * dt; q.vz += ((b.rol - q.z) * k - q.vz * 0.7 + b.vr * 1.2) * dt; q.x = limitar(q.x + q.vx * dt, -1.1, 1.1); q.z = limitar(q.z + q.vz * dt, -1.1, 1.1); lanterna.rotation.set(q.x, 0, q.z);
      obj.updateMatrixWorld(true); const L = u.uLamp.value, tr = 0.94 + 0.06 * Math.sin(t * 19) * Math.sin(t * 7.3); v.set(0, -0.40, 0).applyMatrix4(lanterna.matrixWorld); L[0].set(v.x, v.y, v.z, 3.2 * tr); v.copy(luz); v.y -= 0.2; v.applyMatrix4(obj.matrixWorld); L[1].set(v.x, v.y, v.z, 2.0 * tr);
      const h = u.uHolo.value; v.set(0, 3.6, -0.9).applyMatrix4(obj.matrixWorld); h.set(v.x, v.y, v.z, seguir(h.w, b.farol ? 5 : 0, 8, dt)); u.uHoloD.value.set(0, -0.10, -1).normalize().transformDirection(obj.matrixWorld);
    } };
}

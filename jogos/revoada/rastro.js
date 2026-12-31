// Silhuetas que ficam para trás na investida: cópias da pose, uma chamada de desenho por peça.
import * as T from 'three';

const VAGAS = 6, DURA = 0.3, zero = new T.Matrix4().makeScale(0, 0, 0);

export class Rastro {
  constructor(cena, malhas, camada) {
    this.malhas = malhas; this.idade = new Float32Array(VAGAS).fill(9); this.vez = 0; this.espera = 0; this.ux = this.uz = 1e6;
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {},
      vertexShader: 'attribute float aIdade; varying float vI; varying vec3 vN; void main(){ vI = aIdade; vN = normalMatrix * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float vI; varying vec3 vN; void main(){ float b = 1. - abs(normalize(vN).z); vec3 c = mix(vec3(1.,.27,.12), vec3(.2,.75,.8), vI); gl_FragColor = vec4(c, (1. - vI) * (.18 + .6 * b)); \n#include <colorspace_fragment>\n }' });
    this.attr = new T.InstancedBufferAttribute(new Float32Array(VAGAS).fill(1), 1);
    this.copias = malhas.map((m) => { const g = m.geometry.clone(); g.setAttribute('aIdade', this.attr); const i = new T.InstancedMesh(g, this.mat, VAGAS); for (let k = 0; k < VAGAS; k++) i.setMatrixAt(k, zero); i.frustumCulled = false; i.layers.set(camada); i.visible = false; i.renderOrder = 3; cena.add(i); return i; });
  }
  apagar() { this.idade.fill(9); this.copias.forEach((c) => { c.visible = false; }); }
  /** Só carimba se o herói já se afastou da última silhueta: em cima dele ela apagaria as cores. */
  passar(dt, ligado, intervalo, x, z) {
    this.espera -= dt; if (!ligado) { this.ux = x; this.uz = z; }
    if (ligado && this.espera <= 0 && Math.hypot(x - this.ux, z - this.uz) > 0.42) {
      this.ux = x; this.uz = z; this.espera = intervalo; const k = this.vez = (this.vez + 1) % VAGAS; this.idade[k] = 0;
      this.malhas.forEach((m, i) => { m.updateWorldMatrix(true, false); this.copias[i].setMatrixAt(k, m.matrixWorld); this.copias[i].instanceMatrix.needsUpdate = true; });
    }
    let vivo = false;
    for (let k = 0; k < VAGAS; k++) { this.idade[k] += dt; const v = Math.min(1, this.idade[k] / DURA); this.attr.array[k] = v; if (v < 1) vivo = true; }
    this.attr.needsUpdate = true; this.copias.forEach((c) => { c.visible = vivo; });
  }
}

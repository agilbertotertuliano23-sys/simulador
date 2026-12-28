// Passe de tela cheia: desenha um material num alvo (ou na tela, com alvo nulo).
import * as T from 'three';

const cena = new T.Scene();
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const geo = new T.BufferGeometry();
geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
geo.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const malha = new T.Mesh(geo);
malha.frustumCulled = false;
cena.add(malha);

export function passe(renderer, alvo, material) {
  const antes = renderer.getRenderTarget();
  malha.material = material;
  renderer.setRenderTarget(alvo);
  renderer.render(cena, camera);
  renderer.setRenderTarget(antes);
}
passe.VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

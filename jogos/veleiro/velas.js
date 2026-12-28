// Velas de pano: grade recalculada quando a escota ou o vento mudam. A forma dá a sombra e a luz atravessando o tecido.
import * as T from 'three';

const TOPO = 15.6;
export class Vela {
  /** corda(v) = largura na altura v; luff(v) = ponto da testa; n x m = malha. */
  constructor(mat, { luff, corda, n = 18, m = 30, bojo = 0.10, torce = 0.25 }) {
    Object.assign(this, { luff, corda, n, m, bojo, torce }); const I = [], U = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) U.push(i / n, j / m);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = this.geo = new T.BufferGeometry(); this.p = new T.BufferAttribute(new Float32Array((n + 1) * (m + 1) * 3), 3).setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    this.obj = new T.Mesh(g, mat); this.obj.castShadow = this.obj.receiveShadow = true; this.obj.frustumCulled = false;
  }
  /** ang = abertura da retranca (positivo a boreste); lado = para onde o pano enche; bate 0..1 = pano solto. */
  armar(ang, lado, bate, t) {
    const { n, m, p } = this; for (let j = 0; j <= m; j++) { const v = j / m, c = this.corda(v), [lx, ly, lz] = this.luff(v), a = ang * (1 + this.torce * v), s = Math.sin(a), k = Math.cos(a);
      for (let i = 0; i <= n; i++) { const u = i / n, f = Math.sin(Math.PI * u ** 0.78), cam = c * this.bojo * f * lado * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.12))) * (1 - bate * 0.85) + bate * Math.sin(u * 7 - t * 13 + v * 5) * u * 0.30 * Math.min(1, c); p.setXYZ(j * (n + 1) + i, lx + s * u * c + k * cam, ly - 0.10 * f * (1 - v), lz + k * u * c - s * cam); } }
    p.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
export function panoMaterial(u) {
  const m = new T.MeshStandardMaterial({ color: 0xf0ece1, roughness: 0.86, side: T.DoubleSide, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv; vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; varying vec3 vO; uniform float uCamada[7]; uniform sampler2D uCampo;')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        { float w=fwidth(vS.y)*16.; float pn=vS.y*15.+vS.x*.55-vS.x*vS.x*.35; float cost=1.-smoothstep(.02,.02+w*1.2+.03,abs(fract(pn)-.5)); float raio=length(vec2((1.-vS.x)*4.8,vS.y*13.)), leq=atan(vS.y*13.,(1.-vS.x)*4.8); float prega=sin(leq*26.)*exp(-raio*.55)*.16+sin(leq*15.+2.)*exp(-raio*.30)*.05; float ru=texture2D(uCampo,vec2(vS.x*.9,vS.y*2.4)).a-.5; float tala=(1.-smoothstep(.0,.012+w*.05,abs(fract(vS.y*4.+.12-vS.x*.10)-.5)*.25))*smoothstep(.52,.60,vS.x); float bainha=max(smoothstep(.975,.985,vS.x),smoothstep(.012,.006,vS.y));
          diffuseColor.rgb*=1.-uCamada[1]*(cost*.17-prega-ru*.07+tala*.10+bainha*.12); }`)
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        { vec3 ld=directionalLights[0].direction; float tr=max(dot(-normal,ld),0.); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*tr*vec3(.30,.285,.25)*mix(.55,1.,uCamada[6]); reflectedLight.indirectDiffuse+=diffuseColor.rgb*uCamada[6]*vec3(.02,.085,.085)*exp(-max(vO.y-1.,0.)*.24); }`);
  }; return m;
}
/** Vela mestra e genoa nas medidas do barco. zM = mastro. */
export const mestra = (mat, zM) => new Vela(mat, { n: 20, m: 34, bojo: 0.105, torce: 0.22, corda: (v) => 5.15 * (1 - v) * (1 + 0.50 * v * (1 - v * 0.35)) + 0.10, luff: (v) => [0, 2.72 + v * (TOPO - 2.72), zM + 0.14 + v * 0.16] });
export const genoa = (mat, zP, zM) => new Vela(mat, { n: 16, m: 32, bojo: 0.125, torce: 0.30, corda: (v) => 4.35 * (1 - v) ** 1.04 + 0.04, luff: (v) => [0, 1.72 + v * 12.4, zP + (zM - 0.18 - zP) * v] });

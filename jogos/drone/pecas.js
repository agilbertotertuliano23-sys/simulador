// Peças do computador: ventoinhas, tubos de fluido e etiquetas. Unidade: 1 = 1 cm.
import * as T from 'three';
import { juntar, pintar, mover, caixa, cilindro, loft, secao } from '../../nucleo/geo.js';
import { textura } from '../../nucleo/tela2d.js';

export const FONTE = 'Consolas, "Cascadia Mono", monospace';
export const luzCor = (h, k) => new T.Color(h).multiplyScalar(k);
/** Placa com texto. linhas: [texto, tamanho, x, y, cor]. */
export const placa = (l, a, linhas, { fundo = '#0c0a12', px = 60, alinhar = 'left' } = {}) => textura(Math.round(l * px), Math.round(a * px), (x, w, h) => { x.fillStyle = fundo; x.fillRect(0, 0, w, h); x.textAlign = alinhar; x.textBaseline = 'middle'; for (const [t, s, px_, py, cor, f] of linhas) { x.fillStyle = cor || '#e8e4f2'; x.font = `${f || '600'} ${Math.round(s * px)}px ${FONTE}`; x.fillText(t, px_ * px, py * px); } });

export const coroa = (r0, r1, h, seg = 48) => new T.LatheGeometry([[r0, -h / 2], [r1 - 0.02, -h / 2], [r1, -h * 0.3], [r1, h * 0.3], [r1 - 0.02, h / 2], [r0 + 0.02, h / 2], [r0, h * 0.35], [r0, -h / 2]].map(([a, b]) => new T.Vector2(a, b)), seg);

/** Geometria das pás de uma ventoinha de raio 1, no plano XY. */
export function pasVentoinha(n = 9) {
  const l = []; for (let k = 0; k < n; k++) { const A = 9, B = 5, pos = [], idx = []; for (let i = 0; i <= A; i++) { const t = i / A, r = 0.24 + t * 0.70, ab = 0.34 + 0.30 * Math.sin(t * 2.4), av = 0.95 * t ** 1.25; for (let j = 0; j <= B; j++) { const u = j / B - 0.5, a = k / n * 6.2832 + av + u * ab * (0.42 / r + 0.55), z = -u * 0.26 * (1 - t * 0.35) + Math.cos(u * 3.14) * 0.045; pos.push(Math.cos(a) * r, Math.sin(a) * r, z); } }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + 1, c = a + B + 1; idx.push(a, c, b, b, c, c + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); l.push(g); }
  return juntar(l);
}
const anel = (r0, r1, h) => coroa(r0, r1, h, 72).rotateX(Math.PI / 2);
/** Conjunto que devolve ventoinhas prontas: {obj, pas}. Compartilha geometria e material. */
export function fabricaVentoinhas(env) {
  const gp = pasVentoinha(), aro = juntar([anel(0.965, 1.06, 0.34), mover(new T.TorusGeometry(1.0, 0.02, 6, 72), [0, 0, 0.17])]), cubo = juntar([cilindro(0.25, 0.25, 0.26, [0, 0, 0.02], [Math.PI / 2, 0, 0], 0xffffff, 36), mover(new T.TorusGeometry(0.225, 0.022, 8, 48), [0, 0, 0.15])]);
  const mP = new T.MeshStandardMaterial({ color: 0x9d8fb4, roughness: 0.28, metalness: 0, envMap: env, envMapIntensity: 0.95, side: T.DoubleSide, forceSinglePass: true, transparent: true, opacity: 0.80, emissive: 0x3a1a55, emissiveIntensity: 0.28 }), mA = new T.MeshStandardMaterial({ color: 0x1a1622, metalness: 0.6, roughness: 0.3, envMap: env, envMapIntensity: 1.1 }), mC = new T.MeshStandardMaterial({ color: 0x453d55, metalness: 0.9, roughness: 0.28, envMap: env, envMapIntensity: 1.2 }), mL = new T.MeshBasicMaterial({ color: luzCor(0xa566ff, 1.9) });
  const led = juntar([mover(new T.TorusGeometry(0.955, 0.013, 6, 96), [0, 0, 0.13]), mover(new T.TorusGeometry(0.205, 0.008, 6, 48), [0, 0, 0.16]), ...[-1, 0, 1].map((k) => caixa(0.018, 0.13, 0.01, [k * 0.045, 0, 0.155], [0, 0, -0.35]))]);
  return (raio) => { const g = new T.Group(), pas = new T.Mesh(gp, mP); pas.castShadow = pas.receiveShadow = true; const a = new T.Mesh(aro, mA); a.receiveShadow = true; g.add(pas, a, new T.Mesh(cubo, mC), new T.Mesh(led, mL)); g.scale.setScalar(raio); return { obj: g, pas, raio }; };
}

/** Curva com cantos arredondados passando pelos pontos. */
export function dobra(pontos, raio = 1.6) {
  const c = new T.CurvePath(), v = pontos.map((p) => new T.Vector3(...p)); let a = v[0].clone();
  for (let i = 1; i < v.length - 1; i++) { const d0 = v[i - 1].clone().sub(v[i]), d1 = v[i + 1].clone().sub(v[i]), r = Math.min(raio, d0.length() * 0.45, d1.length() * 0.45), p = v[i].clone().addScaledVector(d0.normalize(), r), q = v[i].clone().addScaledVector(d1.normalize(), r); c.add(new T.LineCurve3(a, p)); c.add(new T.QuadraticBezierCurve3(p, v[i], q)); a = q; }
  c.add(new T.LineCurve3(a, v[v.length - 1])); return c;
}
/** Tubo de vidro com fluido: miolo que corre e brilha, casca com reflexo. */
export function materiaisTubo(uT, env) {
  const fluido = new T.ShaderMaterial({ uniforms: { uT, uCampo: { value: null }, uCor: { value: new T.Color(0xff2fc0) } }, vertexShader: 'varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=cameraPosition-p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vN,vV; uniform float uT; uniform sampler2D uCampo; uniform vec3 uCor; void main(){ float nv=abs(dot(normalize(vN),normalize(vV))); vec2 q=vec2(vUv.x-uT*.9,vUv.y); float a=texture2D(uCampo,q*vec2(.045,.5)).b, b=texture2D(uCampo,q*vec2(.12,1.)+.3).r; float veu=smoothstep(.35,.8,a*.6+b*.45);
      vec3 c=uCor*(.10+.34*pow(nv,1.5)+.32*veu)+vec3(1.,.55,.95)*pow(1.-nv,3.)*.30; vec2 g=vec2(vUv.x*1.4-uT*1.7,vUv.y*7.); vec2 i=floor(g); float s=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); if(s>.90){ float r=length((fract(g)-.5)/vec2(.8,1.)); c+=vec3(1.,.75,1.)*smoothstep(.20,.14,abs(r-.16)*2.4+.08)*.5; } gl_FragColor=vec4(c,1.); }` });
  const vidro = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec3 vN,vV; void main(){ vec4 p=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-p.xyz); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'varying vec3 vN,vV; void main(){ vec3 n=normalize(vN),v=normalize(vV); float f=pow(1.-max(dot(n,v),0.),3.5); vec3 r=reflect(-v,n); float l=smoothstep(.90,.965,r.y)*.9+smoothstep(.80,.86,dot(r,normalize(vec3(.6,.45,.66))))*.55+smoothstep(.90,.95,dot(r,normalize(vec3(-.75,.2,.6))))*.35; gl_FragColor=vec4(vec3(1.,.80,1.)*(f*.40+l*.36),1.); }' });
  return { fluido, vidro };
}
export const parafusos = (lista, eixo = [Math.PI / 2, 0, 0]) => lista.flatMap(([x, y, z, r = 0.32]) => [cilindro(r, r, 0.16, [x, y, z], eixo, 0x9a90ad, 18), cilindro(r * 0.52, r * 0.52, 0.18, [x, y, z + 0.005], eixo, 0x0c0a10, 6)]);

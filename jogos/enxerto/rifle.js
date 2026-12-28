// Monta o rifle: peças gravadas, vidros, rótulos e o DNA da câmara. Eixo do cano em -Z, centro da ampola na origem.
import * as T from 'three';
import { curva } from '../../nucleo/esculpir.js';
import { lerPecas } from './modelo.js';
import { matPeca, matVidro } from './materiais.js';
import { etiqueta, matRotulo } from './rotulos.js';
import { criarDna } from './dna.js';
import { criarPlanta } from './planta.js';

export const LUNETA = { y: 0.129, r: 0.0385, z0: -0.395, z1: -0.068 };
const AMP = curva([[-0.1000, 0.0262], [-0.090, 0.0295], [-0.070, 0.0345], [-0.040, 0.0394], [-0.005, 0.0428], [0.030, 0.0444], [0.055, 0.0442], [0.070, 0.0425]]);
export const raioAmpola = (z) => AMP(z);
/** Superfície de revolução em torno de Z, por função de raio. */
export function revolver(raio, z0, z1, n = 60, seg = 72, y = 0) {
  const P = [], N = [], I = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, r = raio(z), d = (raio(Math.min(z1, z + 5e-4)) - raio(Math.max(z0, z - 5e-4))) / 1e-3, h = Math.hypot(1, d); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; P.push(Math.cos(a) * r, y + Math.sin(a) * r, z); N.push(Math.cos(a) / h, Math.sin(a) / h, -d / h); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export async function criarRifle(luz, env) {
  const { geos } = await lerPecas('modelos/rifle.bin'), pele = matPeca(luz, env), obj = new T.Group(); obj.name = 'veiculo';
  const por = (pai, g, m, sombra = true, ordem = 0) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = sombra; o.frustumCulled = false; o.renderOrder = ordem; pai.add(o); return o; };
  const vidro = (pai, g, op, ordem = 30) => { const v = [por(pai, g, matVidro(luz, { ...op, lado: T.BackSide }), false, ordem), por(pai, g, matVidro(luz, op), false, ordem + 4)]; return v; };
  const frente = new T.Group(), varas = new T.Group(), embolo = new T.Group(), ampola = new T.Group(); obj.add(frente, varas, embolo, ampola); // o que se move sozinho
  const semSombra = (o) => { o.castShadow = false; return o; }; semSombra(por(frente, geos.cano, pele)); semSombra(por(varas, geos.varas, pele)); semSombra(por(embolo, geos.embolo, pele)); embolo.position.z = -0.213; por(obj, geos.corpo, pele); semSombra(por(obj, geos.pinos, pele));
  por(ampola, geos.coroaF, pele); por(ampola, geos.coroaT, pele);
  const presilhas = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 8 + [0, 1, 3, 4, 5, 7][i] * Math.PI / 4, g = new T.Group(), e = new T.Group(); g.position.set(Math.cos(a) * 0.0415, Math.sin(a) * 0.0415, -0.1245); g.rotation.z = a - Math.PI / 2; por(e, geos.presilha, pele); g.add(e); ampola.add(g); return e; });

  // vidro da câmara, da ampola (com os bicos de luz) e da luneta facetada
  const camara = new T.Group(); obj.add(camara); vidro(camara, revolver(() => 0.0265, -0.2745, -0.152, 8), { corpo: 0.16, borda: 0.70, tinta: [0.22, 0.28, 0.30], painel: 1.2 }, 30);
  vidro(ampola, revolver(raioAmpola, -0.1000, 0.0700, 70, 96), { corpo: 0.050, borda: 0.72, tinta: [0.80, 0.88, 0.98], painel: 0.95 }, 40);
  const bico = revolver((z) => 0.0056 - Math.max(0, z + 0.068) * 0.10, -0.092, -0.058, 6, 24); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3, g = new T.Group(); g.position.set(Math.cos(a) * 0.0145, Math.sin(a) * 0.0145, 0); vidro(g, bico, { corpo: 0.12, borda: 0.7 }, 34); ampola.add(g); }
  const L = LUNETA, facetas = /* glsl */`{ float ang=atan(vO.y-${L.y},vO.x), z=vO.z; vec2 g=vec2(ang*7.6394*2.,z*230.); g=vec2(g.x+g.y,g.x-g.y)*.5; vec2 f=fract(g)-.5; float t=smoothstep(-.235,-.13,z)*(1.-smoothstep(-.082,-.078,z)); float vira=smoothstep(-1.2,.4,sin(ang*2.+.6)); vec2 p=abs(f); vec3 T1=normalize(cross(n,vec3(.13,.2,.97))), T2=cross(n,T1); float l=smoothstep(.5,.40,max(p.x,p.y)); n=normalize(n+(T1*f.x+T2*f.y)*1.15*t*l); corpo+=t*l*(.16+.30*fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5))*(.45+.55*vira); extra+=vec3(.55,.68,.80)*(1.-l)*t*.10; float bz=smoothstep(.004,.0,abs(z+.0785))+smoothstep(.0035,.0,abs(z+.3925)); corpo+=bz*.25; ru+=.02; }`;
  const raioLun = (z) => { const a = Math.min(1, (z - L.z0) / 0.010), b = Math.min(1, (L.z1 - z) / 0.012); return L.r - 0.0060 * (1 - Math.sqrt(1 - (1 - a) ** 2)) - 0.0045 * (1 - Math.sqrt(1 - (1 - b) ** 2)); };
  const luneta = new T.Group(); obj.add(luneta); vidro(luneta, revolver(raioLun, L.z0, L.z1, 90, 96, L.y), { corpo: 0.13, borda: 0.85, tinta: [0.66, 0.80, 0.95], faceta: facetas, painel: 0.8, afina: 1 }, 50); vidro(luneta, revolver((z) => raioLun(z) - 0.0042, L.z0 + 0.004, L.z1 - 0.004, 20, 64, L.y), { corpo: 0.03, borda: 0.45, painel: 0.35, afina: 1 }, 52);

  // rótulos
  const rot = (pai, g, n, op, ordem) => por(pai, g, matRotulo(luz, n, op), false, ordem); rot(ampola, etiqueta(raioAmpola, 3.72, -0.010, 0.118, 0.0442), 'muda', { claro: 0.95 }, 46);
  const el = etiqueta(() => L.r, 2.98, -0.302, 0.088, 0.022); el.translate(0, L.y, 0); rot(luneta, el, 'fibra', { claro: 0.8 }, 56);
  const placa = (l, h, pos, quat, n) => { const g = new T.PlaneGeometry(l, h), o = rot(obj, g, n, { claro: 0.75 }, 6); o.position.set(...pos); o.quaternion.copy(quat); return o; }, base = (dir, corre) => { const z = new T.Vector3(...dir).normalize(), x = new T.Vector3(...corre).normalize(), y = z.clone().cross(x); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
  const c = Math.cos(0.72), s = Math.sin(0.72); placa(0.058, 0.0145, [-0.0455 - c * 0.0090 + s * 0.0062, -0.0480 - s * 0.0090 - c * 0.0062, 0.036], base([-c, -s, 0], [0, 0, 1]), 'modulo'); placa(0.066, 0.01375, [-0.0089, 0.0745, -0.137], base([-1, 0, 0], [0, 0, 1]), 'barra');

  const dna = criarDna(luz), planta = criarPlanta(luz, raioAmpola); obj.add(dna.obj); ampola.add(planta.obj);
  return { obj, frente, varas, embolo, ampola, camara, luneta, presilhas, dna, planta, pele, vidro, por };
}

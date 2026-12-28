// Microdrone de 4 cm: junta a forma esculpida com dutos de fibra de carbono, motores, hélices, câmera e luzes.
import * as T from 'three';
import { juntar, mover, caixa, cilindro } from '../../nucleo/geo.js';
import { textura } from '../../nucleo/tela2d.js';
import { pousar } from '../../nucleo/esculpir.js';
import { luzCor } from './pecas.js';
import { DUTO, branco, formaBranca, formaPreta } from './drone-forma.js';

/** Trama de carbono em sarja 2x2. */
const carbono = () => textura(64, 64, (x) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const deitado = (i + j) % 4 < 2, g = deitado ? x.createLinearGradient(0, j * 16, 0, j * 16 + 16) : x.createLinearGradient(i * 16, 0, i * 16 + 16, 0), c = deitado ? ['#17161b', '#4a4753', '#17161b'] : ['#08080a', '#1d1b22', '#08080a']; c.forEach((k, q) => g.addColorStop(q / 2, k)); x.fillStyle = g; x.fillRect(i * 16, j * 16, 16, 16); }
}, { repetir: true });
/** Topo do motor: metal escovado em leque. */
const escovado = () => textura(128, 128, (x) => { for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2, v = 120 + 90 * Math.abs(Math.sin(a * 2 + 0.6)) ** 3 + (i * 37 % 23); x.fillStyle = `rgb(${v},${v},${v + 6})`; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 92, a, a + 0.05); x.fill(); } x.fillStyle = '#26242c'; x.beginPath(); x.arc(64, 64, 9, 0, 7); x.fill(); });
const torno = (l, seg = 72) => new T.LatheGeometry(l.map(([a, b]) => new T.Vector2(a, b)), seg);

function helice() {
  const pas = [];
  for (let k = 0; k < 5; k++) {
    const g = new T.PlaneGeometry(1, 1, 8, 4), v = g.attributes.position;
    for (let j = 0; j < v.count; j++) { const t = v.getX(j) + 0.5, c = v.getY(j), r = 0.12 + t * 0.545, larg = 0.13 + 0.20 * Math.sin(Math.min(1, t * 1.15) * 2.75) ** 0.8, w = c * larg, a = k * 1.2566 + t * 0.5; v.setXYZ(j, Math.cos(a) * r - Math.sin(a) * w, 0.045 + w * (0.62 - t * 0.35), Math.sin(a) * r + Math.cos(a) * w); }
    g.computeVertexNormals(); pas.push(g);
  }
  return juntar(pas);
}

export function criarDrone(env) {
  const g = new T.Group(), helices = [], M = { carbono: [], preto: [], metal: [], tampa: [], luz: [], escuro: [], lente: [] }, S = [-1, 1];
  const { x: DX, zf, zt, r: R, dentro: Ri } = DUTO, gh = helice(), mh = new T.MeshStandardMaterial({ color: 0x57525f, metalness: 0.2, roughness: 0.3, envMap: env, side: T.DoubleSide, transparent: true, opacity: 0.62 });
  const casca = torno([[0.735, -0.172], [0.775, -0.165], [0.815, -0.125], [0.838, -0.065], [R, 0], [0.838, 0.065], [0.815, 0.125], [0.775, 0.165], [0.735, 0.172]]), uv = casca.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 46, uv.getY(i) * 3.6);
  for (const s of S) for (const z of [zf, zt]) {
    const x = s * DX, frente = z < 0;
    M.carbono.push(mover(casca.clone(), [x, 0, z]));
    M.preto.push(mover(torno([[0.735, 0.172], [0.722, 0.150], [Ri, 0.120], [Ri - 0.012, -0.02], [Ri + 0.01, -0.165], [0.735, -0.172]]), [x, 0, z]));
    M.metal.push(mover(new T.TorusGeometry(0.728, 0.011, 8, 72), [x, 0.170, z], [Math.PI / 2, 0, 0]), cilindro(0.128, 0.128, 0.075, [x, 0.115, z], [0, 0, 0], 0xffffff, 28), cilindro(0.118, 0.14, 0.05, [x, 0.005, z], [0, 0, 0], 0xffffff, 28));
    M.escuro.push(cilindro(0.117, 0.117, 0.05, [x, 0.062, z], [0, 0, 0], 0xffffff, 24), cilindro(0.16, 0.12, 0.13, [x, -0.09, z], [0, 0, 0], 0xffffff, 24));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; M.preto.push(caixa(0.58, 0.045, 0.055, [x + Math.cos(a) * 0.42, -0.125, z + Math.sin(a) * 0.42], [0, -a, 0])); }
    M.tampa.push(mover(new T.CircleGeometry(0.119, 28).rotateX(-Math.PI / 2), [x, 0.1535, z]));
    for (const [c, l] of frente ? [[-0.16, 0.40], [-0.86, 0.34]] : [[-0.20, 0.40], [0.72, 0.34]]) { const a = (s > 0 ? c : Math.PI - c) - l / 2; M.luz.push(mover(new T.TorusGeometry(R - 0.004, 0.021, 6, 16, l).rotateX(Math.PI / 2).rotateY(-a), [x, 0.012, z], [0, 0, 0], [1, 1.25, 1])); }
    const h = new T.Mesh(gh, mh); h.position.set(x, 0, z); g.add(h); helices.push([h, (s > 0) === frente ? 1 : -1]);
  }
  // respiros e parafusos assentados na carcaça
  const y = (a, b) => pousar(branco, a, b, 0.6, -0.2), inclina = (a, b) => Math.atan2(y(a + 0.02, b) - y(a - 0.02, b), 0.04);
  for (const s of S) {
    for (let k = 0; k < 3; k++) { const a = 0.30 + k * 0.038, b = -0.42 + k * 0.075; M.escuro.push(caixa(0.024, 0.012, 0.20, [s * a, y(a, b) + 0.001, b], [0, s * -0.16, s * inclina(a, b)])); }
    for (const [a, b] of [[0.285, -1.30], [0.385, -0.98], [0.415, -0.02], [0.38, 0.30]]) M.escuro.push(cilindro(0.026, 0.026, 0.016, [s * a, y(a, b) + 0.003, b], [0, 0, s * inclina(a, b)], 0xffffff, 6));
    for (const [a, b] of [[0.80, 0.025], [1.36, 0.025], [0.52, -1.52], [0.50, 1.55]]) M.metal.push(cilindro(0.03, 0.03, 0.02, [s * a, 0.105, b], [0, 0, 0], 0xffffff, 6));
    M.luz.push(mover(new T.CapsuleGeometry(0.020, 0.27, 4, 10).rotateX(Math.PI / 2), [s * 0.226, -0.012, -1.60], [0, s * 0.15, 0], [1, 1.2, 1])); // farol lateral do nariz
  }
  // riscos de luz sobre a bateria
  const risco = (z0) => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const f = 0.55 + i / 14 * 2.03, c = Math.abs(Math.cos(f)), z = z0 + c * 0.13, k = Math.sqrt(1 - ((z - 0.14) / 1.16) ** 2); return new T.Vector3(0.207 * k * Math.cos(f), 0.235 + 0.217 * k * Math.sin(f), z); })), 24, 0.006, 5);
  M.luz.push(risco(-0.34), risco(-0.12), mover(new T.SphereGeometry(0.026, 10, 8), [0, 0.02, 1.13]));
  // câmera do nariz
  M.escuro.push(mover(new T.TorusGeometry(0.098, 0.030, 12, 36), [0, -0.02, -1.935]), cilindro(0.10, 0.10, 0.05, [0, -0.02, -1.92], [Math.PI / 2, 0, 0], 0xffffff, 28)); M.metal.push(mover(new T.TorusGeometry(0.066, 0.006, 6, 32), [0, -0.02, -1.955])); M.lente.push(mover(new T.SphereGeometry(0.062, 20, 14), [0, -0.02, -1.935], [0, 0, 0], [1, 1, 0.6]));
  const fis = (o) => new T.MeshPhysicalMaterial({ envMap: env, ...o }), metal = { color: 0xc9c5d2, metalness: 1, roughness: 0.24, envMap: env, envMapIntensity: 1.3 }, trama = carbono();
  const mat = {
    carbono: fis({ map: trama, roughness: 0.42, metalness: 0.15, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 0.9 }), preto: fis({ color: 0x0a0a0d, roughness: 0.3, metalness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1, envMapIntensity: 1.0 }),
    metal: new T.MeshStandardMaterial(metal), tampa: new T.MeshStandardMaterial({ ...metal, map: escovado(), metalness: 0.7, roughness: 0.35 }), escuro: new T.MeshStandardMaterial({ color: 0x131217, metalness: 0.6, roughness: 0.35, envMap: env }),
    lente: fis({ color: 0x05060f, roughness: 0.02, metalness: 0.4, clearcoat: 1, envMapIntensity: 2 }), luz: new T.MeshBasicMaterial({ color: luzCor(0x9a4dff, 3.4) }) };
  const por = (geo, m, sombra = true) => { const q = new T.Mesh(geo, m); q.castShadow = sombra; g.add(q); };
  por(formaBranca(), fis({ color: 0xe4e1ea, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.6, emissive: 0x17161b })); por(formaPreta(), mat.preto);
  for (const k in M) por(juntar(M[k]), mat[k], k !== 'luz' && k !== 'lente');
  const inclinado = new T.Group(); inclinado.name = 'veiculo'; inclinado.add(g); return { obj: inclinado, helices, luz: mat.luz };
}

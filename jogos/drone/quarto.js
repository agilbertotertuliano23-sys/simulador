// Quarto à noite em volta do computador. Luz própria e barata: azul da janela, magenta do gabinete e a luminária.
import * as T from 'three';
import { sorteio } from '../../nucleo/ruido.js';
import { juntar, caixa, cilindro, pintar, mover } from '../../nucleo/geo.js';
import { textura } from '../../nucleo/tela2d.js';
import { FONTE } from './pecas.js';

export const MESA = [-78, 74, -20, 124, 2, 38];
export function criarQuarto() {
  const g = new T.Group(), s = sorteio(9), P = [];
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 vP,vN,vC; void main(){ vC=color; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */`varying vec3 vP,vN,vC; vec3 luz(vec3 p,vec3 c,float r,vec3 n,vec3 v){ vec3 L=p-vP; float d=length(L); L/=d; float a=1./(1.+d*d/(r*r)); return c*a*(max(dot(n,L),0.)*.85+.15+pow(max(dot(n,normalize(L+v)),0.),40.)*.3); }
      void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(!gl_FrontFacing) n=-n; vec3 l=vec3(.020,.018,.045); l+=luz(vec3(-210.,170.,40.),vec3(.20,.24,.95),120.,n,v)*1.1; l+=luz(vec3(165.,150.,60.),vec3(.95,.12,.62),110.,n,v)*1.2; l+=luz(vec3(0.,28.,46.),vec3(.95,.16,.80),42.,n,v)*1.1; l+=luz(vec3(36.,112.,-14.),vec3(1.,.55,.62),30.,n,v)*1.4; gl_FragColor=vec4(vC*l*1.75,1.); }` });
  const c = (...a) => P.push(caixa(...a));
  c(980, 1, 760, [-60, -3, 250], [0, 0, 0], 0x4a4058); c(520, 300, 2, [-260, 148, -63], [0, 0, 0], 0x5b6190); c(330, 300, 2, [165, 148, -64], [0, 0, 0], 0x4a2f3d); c(2, 300, 760, [-430, 148, 250], [0, 0, 0], 0x4a4d74); c(2, 300, 760, [330, 148, 250], [0, 0, 0], 0x5b3a4c); c(980, 300, 2, [-60, 148, 420], [0, 0, 0], 0x2c2a3c); c(980, 2, 760, [-60, 282, 250], [0, 0, 0], 0x23202e);
  for (let i = 0; i < 27; i++) c(6.4, 298, 5, [16 + i * 11.6, 148, -60], [0, 0, 0], i % 2 ? 0x8a5a62 : 0x7a4e58); c(980, 9, 2, [-60, 2, -61], [0, 0, 0], 0x3a3348);
  // mesa e objetos
  c(248, 4, 76, [MESA[0], MESA[1], MESA[2]], [0, 0, 0], 0x7d5866); for (const x of [-196, 42]) for (const z of [-50, 12]) c(5, 72, 5, [x, 36, z], [0, 0, 0], 0x16141c); c(238, 5, 3, [-77, 66, 12], [0, 0, 0], 0x16141c);
  c(112, 52, 3, [-88, 112, -34], [0, 0, 0], 0x101014); c(8, 26, 4, [-88, 84, -40], [0, 0, 0], 0x15141a); c(42, 1.6, 24, [-88, 77, -36], [0, 0, 0], 0x15141a); c(46, 2, 15, [-92, 77, -2], [0, 0, 0], 0x1c1a24); c(7, 3, 11, [-54, 77.5, -2], [0, 0, 0], 0x24212e);
  for (const x of [-164, -16]) { c(15, 26, 17, [x, 89, -34], [0, 0, 0], 0x1a1820); P.push(cilindro(5, 5, 1, [x, 85, -25.2], [Math.PI / 2, 0, 0], 0x3a3646, 24), cilindro(2.4, 2.4, 1, [x, 95, -25.2], [Math.PI / 2, 0, 0], 0x3a3646, 20)); }
  P.push(cilindro(1.2, 1.6, 22, [18, 87, -26], [0, 0, 0], 0xb9a6b0, 12), cilindro(7, 7.6, 1.6, [18, 76.8, -26], [0, 0, 0], 0xb9a6b0, 24));
  const vaso = (x, y, z, r, h) => { P.push(cilindro(r, r * 0.72, h, [x, y + h / 2, z], [0, 0, 0], 0x4b3f56, 24)); for (let i = 0; i < 26; i++) { const a = s() * 6.28, el = 0.35 + s() * 1.0, L = r * (2.0 + s() * 1.8), q = new T.PlaneGeometry(r * 0.62, L, 2, 6), v = q.attributes.position; for (let k = 0; k < v.count; k++) { const t = v.getY(k) / L + 0.5, w = Math.sin(Math.min(1, t * 1.05 + 0.04) * Math.PI) ** 0.7; const o = v.getX(k) * w, d = L * t * Math.cos(el) * (0.5 + t * 0.6), al = L * t * Math.sin(el) - L * t * t * 0.42 + Math.abs(o) * 0.35; v.setXYZ(k, Math.cos(a) * d - Math.sin(a) * o, al, Math.sin(a) * d + Math.cos(a) * o); } q.computeVertexNormals(); P.push(pintar(mover(q, [x, y + h, z]), i % 3 ? 0x3f7a68 : 0x5a9a80)); } };
  vaso(-190, 76, -34, 7, 11); vaso(38, 76, -30, 5, 8); vaso(92, -2.5, -22, 17, 30); vaso(-245, -2.5, -10, 18, 34);
  for (const x of [-105, -60]) { const q = new T.PlaneGeometry(44, 250, 88, 1), v = q.attributes.position; for (let k = 0; k < v.count; k++) v.setZ(k, Math.sin(v.getX(k) * 1.15) * 2.6); q.computeVertexNormals(); P.push(pintar(mover(q, [x, 140, -54]), 0x8a94d8)); }
  for (const y of [70, 262]) c(238, 5, 6, [-240, y, -60], [0, 0, 0], 0x14131a); for (const x of [-357, -298, -240, -182, -123]) c(3.5, 190, 5, [x, 166, -60], [0, 0, 0], 0x14131a);
  c(30, 1.2, 30, [0, -2.2, 0.4], [0, 0, 0], 0x0c0b10); for (const x of [-21, 21]) for (const z of [-9, 9]) P.push(cilindro(1.6, 1.9, 2.4, [x, -1.4, z], [0, 0, 0], 0x15141a, 14));
  g.add(new T.Mesh(juntar(P), mat));

  const cidade = textura(1024, 820, (x, w, h) => { const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#0a0c2a'); f.addColorStop(0.7, '#2b1d56'); f.addColorStop(1, '#5a2f78'); x.fillStyle = f; x.fillRect(0, 0, w, h); for (let l = 0; l < 3; l++) for (let i = 0; i < 26; i++) { const lw = 34 + s() * 58, lh = h * (0.18 + s() * (0.62 - l * 0.13)), px = s() * w - 20; x.fillStyle = ['#17163c', '#110f2c', '#0b0a1f'][l]; x.fillRect(px, h - lh, lw, lh); for (let a = h - lh + 8; a < h - 4; a += 9) for (let b = px + 5; b < px + lw - 5; b += 8) if (s() < 0.24) { x.fillStyle = s() < 0.6 ? '#b6a2ff' : s() < 0.5 ? '#ffd9b0' : '#79c8ff'; x.globalAlpha = 0.35 + s() * 0.65; x.fillRect(b, a, 4, 5); } x.globalAlpha = 1; } });
  const j = new T.Mesh(new T.PlaneGeometry(234, 190), new T.MeshBasicMaterial({ map: cidade })); j.material.color.setScalar(1.35); j.position.set(-240, 166, -61.5); g.add(j);
  const tela = textura(1100, 500, (x, w, h) => { x.fillStyle = '#0d0f18'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2effa'; x.font = `700 92px ${FONTE}`; x.textBaseline = 'middle'; x.fillText('SIMULADORES', 48, 88); const cor = [['#2c5f88', '#e0b27a', '#e2432f'], ['#0b2a33', '#ff8a2c', '#3fe0c5'], ['#0a0f2c', '#2f7dff', '#f0b64a']]; cor.forEach(([a, b, c2], i) => { const px = 48 + i * 340, f = x.createLinearGradient(0, 180, 0, 450); f.addColorStop(0, a); f.addColorStop(1, b); x.fillStyle = f; x.fillRect(px, 170, 320, 280); x.fillStyle = '#14141d'; x.beginPath(); x.moveTo(px, 450); x.lineTo(px, 230); x.lineTo(px + 110, 330); x.lineTo(px + 130, 450); x.moveTo(px + 320, 450); x.lineTo(px + 320, 210); x.lineTo(px + 215, 320); x.lineTo(px + 190, 450); x.fill(); x.fillStyle = c2; x.beginPath(); x.moveTo(px + 90, 372); x.lineTo(px + 160, 340); x.lineTo(px + 232, 372); x.lineTo(px + 160, 360); x.fill(); }); });
  const m = new T.Mesh(new T.PlaneGeometry(108, 48), new T.MeshBasicMaterial({ map: tela })); m.material.color.setScalar(1.25); m.position.set(-88, 112, -32.3); g.add(m);
  const l = new T.Mesh(new T.SphereGeometry(13, 28, 12, 0, 6.2832, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.25, 1.35), side: T.DoubleSide })); l.scale.y = 0.72; l.position.set(18, 97, -26); g.add(l);
  return g;
}

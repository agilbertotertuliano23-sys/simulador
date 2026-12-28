// Rótulos do rifle, desenhados na hora: emblema MUDA no vidro, F.I.B.R.A. na luneta e as etiquetas dos módulos.
import * as T from 'three';
import { textura } from '../../nucleo/tela2d.js';
import { PROJ, REFL } from './materiais.js';

const LETRA = 'Bahnschrift, "DIN Alternate", "Segoe UI", sans-serif';
const folha = (x, cx, cy, r, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * 0.55, -r * 0.55, r * 0.6, -r * 1.25, 0, -r * 1.75); x.bezierCurveTo(-r * 0.6, -r * 1.25, -r * 0.55, -r * 0.55, 0, 0); x.fill(); x.restore(); };
const espacado = (x, t, cx, y, e) => { const l = [...t].map((c) => x.measureText(c).width), tot = l.reduce((a, b) => a + b, 0) + e * (t.length - 1); let p = cx - tot / 2; [...t].forEach((c, i) => { x.fillText(c, p, y); p += l[i] + e; }); return tot; };
const TEX = {
  muda: [1024, 384, (x, w, h) => { x.fillStyle = x.strokeStyle = '#fff'; x.textBaseline = 'middle'; x.font = `600 150px ${LETRA}`; espacado(x, 'MUDA', 300, h / 2 + 8, 34); x.lineWidth = 13; x.beginPath(); x.arc(790, h / 2, 128, -1.15, 4.75); x.stroke(); x.beginPath(); x.moveTo(790, 312); x.quadraticCurveTo(780, 220, 790, 168); x.lineWidth = 11; x.stroke(); folha(x, 790, 236, 58, 0.98); folha(x, 790, 262, 58, -0.98); folha(x, 790, 176, 56, 0.04); x.globalAlpha = 0.7; x.fillRect(66, 330, 470, 3); x.font = `400 24px ${LETRA}`; x.fillText('cultivo 07 · luz fria', 66, 356); }],
  fibra: [1024, 256, (x, w, h) => { x.textBaseline = 'middle'; x.fillStyle = '#f4f7fa'; x.font = `600 128px ${LETRA}`; x.fillText('F.I.B.R.A.', 40, 96); x.fillStyle = '#dff01c'; x.fillRect(44, 176, 600, 9); x.fillRect(44, 196, 600, 5); x.fillStyle = '#35ff35'; folha(x, 764, 128, 34, 0.9); folha(x, 764, 128, 34, -0.9); x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `400 26px ${LETRA}`; x.fillText('óptica 12× · névoa', 44, 228); }],
  modulo: [768, 192, (x) => { x.textBaseline = 'middle'; x.fillStyle = '#15151a'; x.font = `600 104px ${LETRA}`; x.fillText('M.U.D.A.', 26, 100); x.fillStyle = '#d8e600'; for (const [a, b] of [[560, 66], [560, 122], [612, 94], [664, 66], [664, 122], [612, 38]]) { x.beginPath(); x.arc(a, b, 21, 0, 7); x.fill(); } x.lineWidth = 9; x.strokeStyle = '#d8e600'; x.beginPath(); x.moveTo(560, 66); x.lineTo(612, 94); x.lineTo(664, 122); x.moveTo(612, 38); x.lineTo(612, 94); x.stroke(); x.fillStyle = '#15151a'; x.beginPath(); x.moveTo(712, 124); x.lineTo(748, 124); x.lineTo(730, 92); x.fill(); }],
  barra: [768, 160, (x) => { x.textBaseline = 'middle'; x.fillStyle = '#d8e600'; for (const [a, b] of [[34, 52], [34, 104], [76, 78]]) { x.beginPath(); x.arc(a, b, 17, 0, 7); x.fill(); } x.fillStyle = '#17171c'; x.font = `600 62px ${LETRA}`; x.fillText('F.I.B.R.A.', 116, 82); let p = 440, s = 5; while (p < 740) { s = (s * 16807) % 2147483647; const l = 3 + s % 9; x.fillRect(p, 44, l, 50); p += l + 4 + (s >> 6) % 8; } x.font = `400 22px ${LETRA}`; x.fillText('0712 · não abrir com vento', 440, 116); }],
};
const criarTex = (n) => { const [w, h, fn] = TEX[n]; const t = textura(w, h, (x) => { x.clearRect(0, 0, w, h); fn(x, w, h); }); t.anisotropy = 8; return t; };
export function matRotulo(luz, nome, { claro = 0.75, frente = true } = {}) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: frente ? T.FrontSide : T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...luz, tR: { value: criarTex(nome) } }, vertexShader: PROJ + 'varying vec2 vUv; varying vec3 vN,vP; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vP=mv.xyz; gl_Position=projA(mv); }',
    fragmentShader: REFL + `varying vec2 vUv; varying vec3 vN,vP; uniform sampler2D tR; void main(){ vec4 t=texture2D(tR,vUv); if(t.a<.02) discard; vec3 n=normalize(vN); vec3 l=uAmbCeu*(.55+.45*n.y)+uSolCor*max(dot(n,normalize(transpose(uVistaMundo)*uSolDir)),0.)*.5+locais(vP,n)*.8+vec3(.16); gl_FragColor=vec4(t.rgb*l*${claro.toFixed(2)}*1.5,t.a); }` });
}
/** Etiqueta colada num corpo de revolução: raio(z), ângulo do meio, comprimento em z e altura em arco. O texto corre da frente para trás. */
export function etiqueta(raio, a0, z0, comp, alt, folga = 0.0004, inverte = false) {
  const n = 26, m = 16, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const z = z0 + (i / n - 0.5) * comp, r = raio(z) + folga, a = a0 + (j / m - 0.5) * alt / r, dr = (raio(z + 0.001) - raio(z - 0.001)) / 0.002, h = Math.hypot(1, dr); P.push(Math.cos(a) * r, Math.sin(a) * r, z); N.push(Math.cos(a) / h, Math.sin(a) / h, -dr / h); U.push(inverte ? 1 - i / n : i / n, inverte ? 1 - j / m : j / m); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// ==========================================================================
// CASAS TÉRREAS CONSTRUÍDAS PELA PRÓPRIA PLANTA (CS-01..CS-06)
// Cada casa sai da sua arte: contorno, paredes, janelas e porta de entrada vêm de
// src/casasPlantasDados.js (tools/gerar-casas3d.py) e a planta mobiliada vira o piso.
// Com a cobertura aberta a casa aparece cortada, como o pavimento dos reels.
// ==========================================================================

import * as THREE from 'three';
import { mergeGeometries } from '../../../vendor/three/utils/BufferGeometryUtils.js';
import { CASAS_PLANTAS_3D } from './casasPlantasDados.js';

// Lote de cada casa (unidades locais do grupo da casa, origem no centro do lote)
export const CASA_LOTE = { largura: 7.9, profundidade: 8.2, frente: 4.1 };
// Alturas a partir do chão do lote
const ALT = { piso: 0.16, parede: 2.35, laje: 0.24, peitoril: 0.82, verga: 2.02 };
export const CASA_ALTURA_TOTAL = ALT.piso + ALT.parede + ALT.laje + 0.02;
// Onde os móveis pousam: logo acima da arte da planta no piso (src/casasMobilia3d.js)
export const CASA_PISO_Y = ALT.piso + 0.006;

export const casaPlantaId = (casa) => `CS-0${casa.num}`;

// Porta da frente = vão sem caixilho, horizontal, na faixa da rua (o mais à frente)
function portaDeEntrada(d) {
  const candidatas = d.portas.filter((p) => p[4] === 'h' && !p[6] && (p[1] + p[3]) / 2 >= 0.78);
  candidatas.sort((a, b) => (b[1] + b[3]) - (a[1] + a[3]));
  return candidatas[0] || null;
}

// Maior v (mais perto da rua) entre os lados horizontais do contorno que passam por u
function frenteDoContorno(pegada, u) {
  let melhor = -Infinity;
  for (let i = 0; i < pegada.length; i++) {
    const [ua, va] = pegada[i];
    const [ub, vb] = pegada[(i + 1) % pegada.length];
    if (Math.min(ua, ub) <= u && u <= Math.max(ua, ub)) melhor = Math.max(melhor, (va + vb) / 2);
  }
  return Number.isFinite(melhor) ? melhor : 1;
}

const _layouts = new Map();

// Encaixe da planta no lote: escala única (px → unidade), frente alinhada à rua
export function casaLayout(casa) {
  const pid = casaPlantaId(casa);
  if (_layouts.has(pid)) return _layouts.get(pid);
  const d = CASAS_PLANTAS_3D[pid];
  const s = Math.min(CASA_LOTE.largura / d.w, CASA_LOTE.profundidade / d.h);
  const PW = d.w * s;
  const PD = d.h * s;
  const toX = (u) => (u - 0.5) * PW;
  const toZ = (v) => CASA_LOTE.frente - (1 - v) * PD;
  const porta = portaDeEntrada(d);
  const portaU = porta ? (porta[0] + porta[2]) / 2 : 0.5;
  const layout = {
    pid, d, s, PW, PD, toX, toZ,
    cz: CASA_LOTE.frente - PD / 2,
    porta,
    portaX: toX(portaU),
    // onde a passarela encontra a casa: a borda do contorno mais à frente na direção da porta
    frentePorta: toZ(frenteDoContorno(d.pegada, portaU))
  };
  _layouts.set(pid, layout);
  return layout;
}

// Caixa alinhada aos eixos entre (x0,z0)-(x1,z1), de y0 a y1, numa geometria unitária compartilhada
const _cubo = new THREE.BoxGeometry(1, 1, 1);
function caixa(parent, mat, x0, x1, z0, z1, y0, y1) {
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), h = y1 - y0;
  if (w < 1e-3 || d < 1e-3 || h < 1e-3) return null;
  const m = new THREE.Mesh(_cubo, mat);
  m.scale.set(w, h, d);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  parent.add(m);
  return m;
}

// Mesma caixa, mas como geometria solta (para fundir vidros transparentes numa malha só)
function caixaGeo(x0, x1, z0, z1, y0, y1) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

// Polígono da planta (u,v) extrudado na vertical entre y0 e y0 + altura
function laje(layout, pontos, y0, altura, mat) {
  const shape = new THREE.Shape(pontos.map(([u, v]) => new THREE.Vector2(layout.toX(u), -layout.toZ(v))));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: altura, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // (x, y, e) → (x, e, -y): a forma desenhada em (x, -z) deita no chão
  geo.translate(0, y0, 0);
  return new THREE.Mesh(geo, mat);
}

// Trecho de vão em coordenadas locais: comprimento no eixo do vão, espessura no outro
function vaoLocal(layout, p) {
  const [u0, v0, u1, v1, ori] = p;
  const x0 = layout.toX(u0), x1 = layout.toX(u1);
  const z0 = layout.toZ(v0), z1 = layout.toZ(v1);
  const horizontal = ori === 'h';
  return {
    x0, x1, z0, z1, horizontal,
    comp: horizontal ? x1 - x0 : z1 - z0,
    meio: horizontal ? (z0 + z1) / 2 : (x0 + x1) / 2,
    ini: horizontal ? x0 : z0
  };
}

/**
 * Monta a casa `casa` dentro do grupo `cg` (já posicionado no centro do lote).
 * @returns {{ cobertura: THREE.Group, layout: object }}
 */
export function construirCasaPorPlanta(cg, casa, m, nightLightObjects, maxAniso = 8) {
  const layout = casaLayout(casa);
  const { d, toX, toZ } = layout;
  const topoParede = ALT.piso + ALT.parede;

  // 1. Laje do piso no contorno exato da planta
  const piso = laje(layout, d.pegada, 0, ALT.piso, m.lajePiso);
  piso.receiveShadow = true;
  cg.add(piso);

  // 3. Paredes: cada retângulo da máscara vira um volume até o forro
  for (const [u0, v0, u1, v1] of d.paredes) {
    caixa(cg, m.parede, toX(u0), toX(u1), toZ(v0), toZ(v1), ALT.piso, topoParede);
  }

  // 4. Janelas: peitoril e verga em alvenaria, vidro e caixilho escuro no vão
  const vidros = [];
  for (const j of d.janelas) {
    const v = vaoLocal(layout, j);
    const largo = j[6];
    const peitoril = ALT.piso + (largo ? 0.05 : ALT.peitoril);
    const verga = ALT.piso + ALT.verga;
    caixa(cg, m.parede, v.x0, v.x1, v.z0, v.z1, ALT.piso, peitoril);
    caixa(cg, m.parede, v.x0, v.x1, v.z0, v.z1, verga, topoParede);
    const e = 0.018; // meia espessura do vidro
    if (v.horizontal) {
      vidros.push(caixaGeo(v.x0, v.x1, v.meio - e, v.meio + e, peitoril, verga));
      caixa(cg, m.caixilho, v.x0, v.x1, v.meio - 0.035, v.meio + 0.035, peitoril, peitoril + 0.045);
      caixa(cg, m.caixilho, v.x0, v.x1, v.meio - 0.035, v.meio + 0.035, verga - 0.045, verga);
    } else {
      vidros.push(caixaGeo(v.meio - e, v.meio + e, v.z0, v.z1, peitoril, verga));
      caixa(cg, m.caixilho, v.meio - 0.035, v.meio + 0.035, v.z0, v.z1, peitoril, peitoril + 0.045);
      caixa(cg, m.caixilho, v.meio - 0.035, v.meio + 0.035, v.z0, v.z1, verga - 0.045, verga);
    }
    // montantes a cada ~1 unidade
    const n = Math.max(1, Math.round(v.comp / 1.0));
    for (let i = 1; i < n; i++) {
      const t = v.ini + (v.comp * i) / n;
      if (v.horizontal) caixa(cg, m.caixilho, t - 0.025, t + 0.025, v.meio - 0.035, v.meio + 0.035, peitoril, verga);
      else caixa(cg, m.caixilho, v.meio - 0.035, v.meio + 0.035, t - 0.025, t + 0.025, peitoril, verga);
    }
  }
  if (vidros.length) {
    const vidro = new THREE.Mesh(mergeGeometries(vidros), m.vidro);
    vidro.renderOrder = 2;
    cg.add(vidro);
    vidros.forEach((g) => g.dispose());
  }

  // 5. Porta de entrada em madeira (como na arte das casas), com verga e revestimento em pedra ao lado
  const cobertura = new THREE.Group();
  if (layout.porta) {
    const v = vaoLocal(layout, layout.porta);
    const verga = ALT.piso + ALT.verga;
    caixa(cg, m.parede, v.x0, v.x1, v.z0, v.z1, verga, topoParede);
    const folga = v.comp * 0.03;
    caixa(cg, m.madeira, v.x0 + folga, v.x1 - folga, v.meio - 0.04, v.meio + 0.04, ALT.piso, verga - 0.01);
    caixa(cg, m.inox, v.x1 - v.comp * 0.24, v.x1 - v.comp * 0.24 + 0.035, v.meio + 0.04, v.meio + 0.075,
      ALT.piso + 0.45, ALT.piso + 1.75);

    // Pedra natural num lado da porta (o que não cair sobre janela)
    const faceExt = Math.max(v.z0, v.z1);
    const largura = 0.85;
    const livre = (a, b) => !d.janelas.some((j) => {
      const w = vaoLocal(layout, j);
      return w.horizontal && Math.abs(w.meio - v.meio) < 0.3 && w.x1 > a && w.x0 < b;
    }) && a > toX(0) && b < toX(1);
    const esq = [v.x0 - 0.06 - largura, v.x0 - 0.06];
    const dir = [v.x1 + 0.06, v.x1 + 0.06 + largura];
    const lado = livre(...esq) ? esq : (livre(...dir) ? dir : null);
    if (lado) caixa(cg, m.pedra, lado[0], lado[1], faceExt, faceExt + 0.07, ALT.piso, topoParede);

    // Forro de madeira e spots quentes sob o beiral da entrada (parte da cobertura removível),
    // sem passar da borda da laje
    const cx = (v.x0 + v.x1) / 2;
    const bordaLaje = toZ(Math.max(...d.cobertura.map((p) => p[1]))) - 0.02;
    const fundo = Math.min(faceExt + 0.55, bordaLaje);
    if (fundo - faceExt > 0.08) {
      caixa(cobertura, m.madeira, cx - v.comp * 0.5 - 0.5, cx + v.comp * 0.5 + 0.5, faceExt, fundo,
        topoParede - 0.05, topoParede);
      const zs = faceExt + (fundo - faceExt) * 0.5;
      for (const sx of [-0.45, 0.45]) {
        const spot = caixa(cobertura, m.luz, cx + sx - 0.06, cx + sx + 0.06, zs - 0.06, zs + 0.06,
          topoParede - 0.07, topoParede - 0.05);
        if (spot) nightLightObjects.push(spot);
      }
    }
  }

  // 6. Cobertura removível: laje branca com beiral fino e manta cinza por cima (como as casas da arte)
  cobertura.add(laje(layout, d.cobertura, topoParede, ALT.laje, m.parede));
  cobertura.add(laje(layout, d.pegada, topoParede + ALT.laje, 0.02, m.manta));
  cg.add(cobertura);

  return { cobertura, layout };
}

// Monta o mapa: céu, luz, chão, água, sede e mata.
import { carregado } from './carga.js';
import * as T from 'three';
import { criarAmbiente, criarCeu } from '../../nucleo/ambiente.js';
import { criarChao } from './chao.js';
import { criarLuz } from './luz.js';
import { criarSede } from './sede.js';
import { criarEspecies } from './especies.js';
import { criarMata } from './mata.js';
import { criarCapim } from './capim.js';
import { criarAguas } from './aguas.js';
import { foto } from './mundo-fotos.js';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { tempo } from './maquete/superficies.js';

const G = new GLTFLoader();

/** Assíncrono: as árvores são fotografadas depois que os modelos e as fotos chegam. */
export async function criarMundo(app) {
  const { cena, r } = app; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const amb = criarAmbiente(app.ruido), luz = criarLuz(cena, amb), ceu = criarCeu(amb), chao = criarChao({ ruidos: app.ruido, fotos: { grama: foto('materiais/grass-main'), terra: foto('materiais/sand'), areia: foto('materiais/areal'), pedra: foto('materiais/concrete-pavement') } }), sede = criarSede(), modelos = new T.Group();
  for (const o of await Promise.all(['jardim', 'lago', 'palm-3'].map((n) => G.loadAsync(`modelos/${n}.glb`)))) modelos.add(o.scene); const esp = criarEspecies(modelos); await carregado();
  const mata = criarMata(app, esp), capim = criarCapim(app), aguas = criarAguas(amb); cena.add(ceu, chao.grupo, sede.grupo, mata.grupo, capim.obj, aguas.grupo);
  return { amb, luz, ceu, chao, sede, mata, capim, aguas, assar(moveis) { luz.assar(r, cena, moveis); mata.sombras.removeFromParent(); }, atualizar(dt, t, cam) { amb.uTempo.value = tempo.value = t; mata.atualizar(cam); capim.atualizar(cam); aguas.atualizar(dt); } };
}

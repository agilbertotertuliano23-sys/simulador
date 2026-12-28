import { timoneiro } from '../../jogos/iate/fisica.js';
import { ROTA } from '../../jogos/iate/jogo.js';
const dirigir = (j, tecla) => { const b = ROTA[Math.min(j.S.prox, ROTA.length - 1)], c = timoneiro(j.casco, j.baia, b[0], b[1]); tecla('KeyA', c.leme < -0.2); tecla('KeyD', c.leme > 0.2); tecla('KeyW', c.acel > 0.6 || j.casco.u < 8); tecla('KeyS', false); };
export default {
  rota: ({ j, ok }) => { const ruim = ROTA.map((r, i) => [i, j.baia.margem(...r)]).filter(([, m]) => m < 14); ok(!ruim.length, `todos os anéis ficam na água, longe da margem ${ruim.map(([i, m]) => `(${i}: ${m.toFixed(0)} m)`).join(' ')}`); },
  pessoa: ({ j, rodar, tecla, ok }) => { j.comecar('jogar'); rodar(300, () => { dirigir(j, tecla); return !j.S.fim; }); ok(j.S.fim, `só com teclas fecha a rota (${j.S.prox}/16) em ${j.S.t.toFixed(0)} s, ${j.S.batidas} toques, ${j.S.cardumes} cardumes`); },
  demonstracao: ({ j, rodar, ok }) => { j.comecar('demo'); let min = 1e9; rodar(62, () => { min = Math.min(min, j.baia.margem(j.casco.x, j.casco.z)); }); ok(min > 3 && j.S.batidas === 0, `demonstração não encosta na margem (mínimo ${min.toFixed(1)} m)`); },
  casco: ({ j, rodar, tecla, ok }) => { j.comecar('passeio'); tecla('KeyW'); let arf = 0; rodar(12, () => { arf = Math.max(arf, j.casco.arf); return j.casco.u < 17; }); ok(j.casco.u > 14, `acelera e plana (${(j.casco.u * 1.944).toFixed(0)} nós, proa sobe ${(arf * 57.3).toFixed(1)}°)`); tecla('KeyW', false); const u = j.casco.u; rodar(6); ok(j.casco.u < u * 0.7, `sem motor perde velocidade (${(j.casco.u * 1.944).toFixed(0)} nós)`); },
};

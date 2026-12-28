import { piloto } from '../../jogos/manta/voo.js';
import { zona } from '../../jogos/manta/percurso.js';
// Dirige pelas teclas, como uma pessoa: liga e desliga conforme o erro.
const dirigir = (j, tecla, turbo) => { const c = piloto(j.voo, j.voo.V); tecla('KeyA', c.x < -0.25); tecla('KeyD', c.x > 0.25); tecla('KeyS', c.y < -0.18); tecla('KeyW', c.y > 0.18); tecla('Space', turbo && j.S.energia > 0.35); };
export default {
  demonstracao: ({ j, rodar, ok }) => { j.comecar('demo'); const t = rodar(70, () => !j.fim); ok(j.S.passados === 20, `piloto automático passa os 20 portais (${j.S.passados}) em ${t.toFixed(1)} s`); ok(j.S.pontos > 14000, `pontuação ${j.S.pontos}`); },
  pessoa: ({ j, rodar, tecla, ok }) => { j.comecar('jogar'); const t = rodar(120, (s) => { const e = zona(-j.voo.pos.z); if (j.S.para !== e) tecla('Digit' + (e + 1)); else for (const k of [1, 2, 3, 4]) tecla('Digit' + k, false); dirigir(j, tecla, true); return !j.fim; }); ok(j.S.passados >= 18, `só com teclas passa ${j.S.passados}/20 em ${j.S.t.toFixed(1)} s, casco ${Math.round(j.S.casco * 100)}%`); ok(j.fim, 'a corrida termina e abre o resultado'); },
  semTrocar: ({ j, rodar, tecla, ok }) => { j.comecar('jogar'); let min = 99, morreu = 0; rodar(90, () => { dirigir(j, tecla, false); min = Math.min(min, j.voo.pos.y); if (/rompido/.test(j.S.aviso)) morreu = 1; return !j.fim; }); ok(min > -1, `metal não afunda (mínimo ${min.toFixed(1)} m)`); ok(j.S.passados < 20, `sem mergulhar, o portal submerso é perdido (${j.S.passados}/20)`); ok(j.S.pontos < 9000, `sem trocar de matéria pontua menos (${j.S.pontos})`); },
  bater: ({ j, rodar, tecla, ok }) => { j.comecar('jogar'); let dentro = 0, menor = 1; const olhar = () => { if (j.mundo.folga(j.voo.pos.x, j.voo.pos.y, j.voo.pos.z, {}).dist < -2) dentro++; menor = Math.min(menor, j.S.casco); };
    rodar(30, () => { dirigir(j, tecla, false); return -j.voo.pos.z < 1350; }); for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) tecla(k, false);
    for (const k of ['KeyD', 'KeyA', 'KeyS']) { tecla(k); rodar(1.6, olhar); tecla(k, false); rodar(1, olhar); }
    ok(menor < 1, `bater na parede fere o casco (chegou a ${Math.round(menor * 100)}%)`); ok(dentro < 5, `a parede segura a nave (${dentro} quadros dentro da rocha)`); const p = -j.voo.pos.z; rodar(6, () => { dirigir(j, tecla, false); }); ok(-j.voo.pos.z > p + 500, `depois ela se recupera e segue (${Math.round(-j.voo.pos.z - p)} m em 6 s)`); },
};

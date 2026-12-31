// Tudo que define a sensação do movimento e do combate fica aqui.
export const MOV = {
  velocidade: 7.6,       // m/s correndo (a tela mostra ~19 m de largura)
  partida: 0.045,        // s até a velocidade cheia: resposta seca, sem patinar
  parada: 0.06,
  giro: 26,              // rapidez com que o corpo 3D vira para a direção
  raio: 0.36,
  investida: { dist: 5.4, dur: 0.17, penas: 3, recarga: 1.5, invulneravel: 0.24 },
};

// A sequência do botão de golpe. abertura de 6.28 = volta inteira.
export const GOLPES = [
  { tipo: 'corte', dur: 0.23, ativo: 0.065, alcance: 2.2, abertura: 2.4, dano: 11, avanco: 1.05, lado: -1, empurra: 5, trava: 0.032 },
  { tipo: 'corte', dur: 0.23, ativo: 0.065, alcance: 2.2, abertura: 2.4, dano: 11, avanco: 1.05, lado: 1, empurra: 5, trava: 0.032 },
  { tipo: 'piao', dur: 0.32, ativo: 0.095, alcance: 2.5, abertura: 6.28, dano: 15, avanco: 1.2, lado: 0, empurra: 7, trava: 0.045 },
  { tipo: 'tesoura', dur: 0.42, ativo: 0.14, alcance: 3, abertura: 3.4, dano: 26, avanco: 1.9, lado: 0, empurra: 12, trava: 0.08 }, // em X
];

export const ESPECIAIS = {
  rebote: { dur: 0.5, recarga: 1.1, volta: 0.34, alcance: 3.8, dano: 34, carga: 30, raio: 1.65 }, // guarda: devolve golpe e semente
  rajada: { dur: 0.36, ativo: 0.14, recarga: 2.3, vel: 14.5, alcance: 10.5, largura: 1.65, dano: 24, avanco: 0.5 }, // o corte que voa
};

export const HEROI = { vida: 100, carga: 100, descansoCombo: 0.42, aves: 14, danoAve: 9 };

// A versão em pixels: a mesma simulação, desenhada em poucas linhas, 4 direções e passos marcados.
export const PIXEL = { linhas: 200, quadros: 10, direcoes: 4, cabeca: 1.5, pernas: 0.74, alturaVista: 11.5, inclinacao: 0.92 };
export const CAM3D = { fov: 30, distancia: 18.6, inclinacao: 0.86 };

// Camadas do Three: cada vista enxerga só o seu herói.
export const CAMADA = { contorno: 1, heroi3d: 2, heroiPixel: 3 };

// Áreas da fazenda (retângulos livres por dentro dos muros): x0, z0, x1, z1.
export const AREAS = {
  terreiro: { x0: -14, z0: -10, x1: 14, z1: 10 },
  trigal: { x0: -23, z0: -52, x1: 23, z1: -14 },
  salina: { x0: -20, z0: -92, x1: 20, z1: -56 },
};
export const PASSAGEM = 2.4; // meia largura das porteiras, sempre em x = 0

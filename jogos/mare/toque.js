// Maré no celular: polegar esquerdo anda (pouco = devagar e em silêncio), direito atira pedras e corre.
export default {
  esquerda: { faz: 'andar; de leve, anda sem fazer onda', cima: 'andar' },
  botoes: [{ tecla: 'Space', nome: 'Pedra', icone: 'salto', vaga: 'A', faz: 'atira uma pedra para distrair o que está na água' }, { tecla: 'ShiftLeft', nome: 'Correr', icone: 'turbo', vaga: 'B0', faz: 'segure para correr' }],
};

// Por Dentro no celular: duas alavancas, como o rádio de um drone de verdade.
export default {
  esquerda: { faz: 'avançar, recuar e virar', cima: 'avançar', baixo: 'recuar' }, direita: { faz: 'subir, descer e deslizar', cima: 'subir', baixo: 'descer' },
  botoes: [{ tecla: 'KeyF', nome: 'Acelerar', icone: 'turbo', vaga: 'B2', faz: 'segure para ir mais rápido' }], apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }, { tecla: 'KeyT', nome: 'Voo manual', icone: 'modo', faz: 'liga e desliga o voo manual', aceso: (d) => d.modo === 'Manual' }],
};

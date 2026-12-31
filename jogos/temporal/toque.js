// Temporal no celular: polegar esquerdo no leme e no motor, direito na bomba de porão.
export default {
  olhar: true, esquerda: { faz: 'leme, acelerar e ré', cima: 'acelerar', baixo: 'ré' },
  botoes: [{ tecla: 'Space', nome: 'Bomba', icone: 'agua', vaga: 'A', faz: 'segure para tirar a água do porão' }, { tecla: 'KeyF', nome: 'Holofote', icone: 'farol', vaga: 'B2', faz: 'liga e desliga', aceso: (d) => !!d.farol }],
  apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }],
};

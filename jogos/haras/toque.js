// Galope no celular: polegar esquerdo conduz o cavalo, direito salta e pede o galope largo.
export default {
  olhar: true, esquerda: { faz: 'galopar, frear e virar', cima: 'galopar', baixo: 'frear' },
  botoes: [{ tecla: 'Space', nome: 'Saltar', icone: 'salto', vaga: 'A', faz: 'salta os troncos' }, { tecla: 'ShiftLeft', nome: 'Largo', icone: 'turbo', vaga: 'B0', faz: 'segure para o galope largo, gasta fôlego' }], apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }],
};

// 41° Norte no celular: polegar esquerdo pilota, direito controla potência, pairar e sinalizadores.
export default {
  esquerda: { faz: 'virar, subir e descer', cima: 'subir', baixo: 'descer' },
  botoes: [{ tecla: 'Space', nome: 'Sinal', icone: 'fogo', vaga: 'A', faz: 'solta um sinalizador' }, { tecla: 'KeyX', nome: 'Pairar', icone: 'baixo', vaga: 'B0', faz: 'segure para frear até parar no ar', aceso: (d) => d.paira > 0.5 }, { tecla: 'ShiftLeft', nome: 'Potência', icone: 'turbo', vaga: 'B2', faz: 'segure para a potência máxima' }],
  apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }],
};

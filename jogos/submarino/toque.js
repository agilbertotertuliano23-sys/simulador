// Abissal no celular: polegar esquerdo navega, direito sobe, desce e chama o sonar.
export default {
  olhar: true, esquerda: { faz: 'avançar, recuar e virar', cima: 'avançar', baixo: 'recuar' },
  botoes: [{ tecla: 'ShiftLeft', nome: 'Descer', icone: 'baixo', vaga: 'A', faz: 'segure para afundar' }, { tecla: 'Space', nome: 'Subir', icone: 'cima', vaga: 'B2', grande: true, faz: 'segure para subir' }, { tecla: 'KeyE', nome: 'Sonar', icone: 'sonar', vaga: 'B1', faz: 'mostra onde estão as cápsulas' }, { tecla: 'KeyX', nome: 'Força', icone: 'turbo', vaga: 'B0', faz: 'segure para a força máxima' }],
  apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }, { tecla: 'KeyF', nome: 'Faróis', icone: 'farol', faz: 'ligar e desligar', aceso: (d) => !!d.farol }],
};

// Dragão no celular: polegar esquerdo voa, direito bate as asas, mergulha e cospe fogo.
export default {
  esquerda: { faz: 'virar, subir e descer', cima: 'subir', baixo: 'descer' },
  botoes: [{ tecla: 'Space', nome: 'Asas', icone: 'cima', vaga: 'A', faz: 'segure para bater as asas e ganhar velocidade' }, { tecla: 'KeyF', nome: 'Fogo', icone: 'fogo', vaga: 'B2', faz: 'segure para cuspir fogo', aceso: (d) => d.fogo > 0.5 }, { tecla: 'ShiftLeft', nome: 'Mergulho', icone: 'baixo', vaga: 'B0', faz: 'segure para fechar as asas' }],
  apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }], opcoes: [['KeyI', 'Inverter o voo']],
};

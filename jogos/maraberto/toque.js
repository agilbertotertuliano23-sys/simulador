// Mar Aberto no celular: polegar esquerdo anda, arrastar à direita olha; os poderes ficam no arco.
export default {
  mira: true, placar: 'arco', esquerda: { faz: 'andar pelo fundo do mar', cima: 'andar' },
  botoes: [{ tecla: 'Space', nome: 'Abrir', icone: 'agua', vaga: 'A', mira: true, faz: 'segure para abrir o mar' }, { tecla: 'KeyE', nome: 'Erguer', icone: 'cima', vaga: 'B2', mira: true, faz: 'segure mirando numa baleia encalhada' }, { tecla: 'KeyQ', nome: 'Tromba', icone: 'folego', vaga: 'B1', faz: 'lança uma tromba-d’água' }, { tecla: 'ShiftLeft', nome: 'Surfar', icone: 'salto', vaga: 'B0', faz: 'segure para correr sobre uma onda' }],
};

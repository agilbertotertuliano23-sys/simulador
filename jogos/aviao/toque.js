// A Fenda no celular: polegar esquerdo pilota, direito põe de faca e controla a potência. O leme só aparece no voo realista.
const real = (d) => d.modo === 'REALISTA';
export default {
  esquerda: { faz: 'inclinar, subir e descer', cima: 'subir', baixo: 'descer' },
  botoes: [{ tecla: 'Space', nome: 'Faca', icone: 'faca', vaga: 'A', faz: 'segure para voar com a asa em pé' }, { tecla: 'KeyX', nome: 'Reduzir', icone: 'freio', vaga: 'B0', faz: 'segure para perder velocidade' }, { tecla: 'ShiftLeft', nome: 'Potência', icone: 'turbo', vaga: 'B2', faz: 'segure para o motor no máximo' }, { tecla: 'KeyQ', nome: 'Leme', icone: 'lemeE', vaga: 'C2', so: real }, { tecla: 'KeyE', nome: 'Leme', icone: 'lemeD', vaga: 'C3', so: real }],
  opcoes: [['KeyT', 'Assistido ou realista'], ['KeyI', 'Inverter o manche']],
};

// MANTA no celular: polegar esquerdo voa, direito muda a matéria e usa o poder.
const materia = (n) => (d) => d.elem === n;
export default {
  esquerda: { faz: 'virar, subir e descer', cima: 'subir', baixo: 'descer' },
  botoes: [{ tecla: 'Space', nome: 'Poder', icone: 'raio', vaga: 'A', faz: 'segure para usar o poder da matéria' }, { tecla: 'KeyX', nome: 'Reduzir', icone: 'freio', vaga: 'B0', faz: 'segure para frear' }, { tecla: 'KeyQ', nome: 'Giro', icone: 'giroE', vaga: 'B1', faz: 'giro completo para cada lado' }, { tecla: 'KeyE', nome: 'Giro', icone: 'giroD', vaga: 'B2' }],
  faixa: [{ tecla: 'Digit1', nome: 'Metal', icone: 'metal', aceso: materia(0) }, { tecla: 'Digit2', nome: 'Água', icone: 'agua', aceso: materia(1) }, { tecla: 'Digit3', nome: 'Gelo', icone: 'gelo', aceso: materia(2) }, { tecla: 'Digit4', nome: 'Fogo', icone: 'fogo', aceso: materia(3) }],
  faixaFaz: ['Metal a fogo', 'trocar de matéria'], opcoes: [['KeyI', 'Inverter o manche']],
};

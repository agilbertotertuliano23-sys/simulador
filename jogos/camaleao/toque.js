// Camaleão no celular: polegar esquerdo no volante, direito no pedal; a faixa de baixo troca a carroceria.
const corpo = (n) => (d) => d.tipo === n;
export default {
  esquerda: { faz: 'virar, acelerar e frear', cima: 'acelerar', baixo: 'frear' },
  botoes: [{ tecla: 'Space', nome: 'Acelerar', icone: 'turbo', vaga: 'A', faz: 'segure para acelerar' }, { tecla: 'KeyF', nome: 'Frear', icone: 'freio', vaga: 'B0', faz: 'segure para frear' }, { tecla: 'KeyX', nome: 'Raio-X', icone: 'olho', vaga: 'B2', faz: 'segure: tempo lento e as forças nos pneus', aceso: (d) => d.raiox > 0.5 }],
  faixa: [{ tecla: 'Digit1', nome: 'Turbo', icone: 'raio', aceso: corpo(0) }, { tecla: 'Digit2', nome: 'Lâmina', icone: 'faca', aceso: corpo(1) }, { tecla: 'Digit3', nome: 'Bruta', icone: 'metal', aceso: corpo(2) }, { tecla: 'Digit4', nome: 'Clássico', icone: 'folha', aceso: corpo(3) }],
  faixaFaz: ['Os quatro da faixa', 'trocar a carroceria'], apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }],
};

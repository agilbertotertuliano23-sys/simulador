// Enseada no celular: polegar esquerdo no leme e na vela, direito no motor. No modo das camadas, sete botões ligam cada uma.
const navega = (d) => d.modo !== 'camadas', NOMES = ['Pedra', 'Material', 'Fundo', 'Luz', 'Sombra', 'Reflexo', 'Global'];
export default {
  olhar: true, esquerda: { faz: 'leme, puxar e soltar a vela', cima: 'puxar', baixo: 'soltar', so: navega },
  botoes: [{ tecla: 'ShiftLeft', nome: 'Motor', icone: 'helice', vaga: 'A', faz: 'segure para o motor auxiliar', so: navega }, { tecla: 'Space', nome: 'Vela', icone: 'vela', vaga: 'B0', faz: 'vela no automático', so: navega, aceso: (d) => d.auto }], apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }],
  faixaSozinha: true, faixa: NOMES.map((nome, i) => ({ tecla: `Digit${i + 1}`, nome, numero: i + 1, so: (d) => d.modo === 'camadas', aceso: (d) => !!d.camadas?.[i] })),
};

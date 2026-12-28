// Enxerto no celular: polegar esquerdo anda, o direito arrasta para mirar em qualquer ponto livre. O botão de tiro também mira enquanto segura.
const naLuneta = (d) => !!d.luneta;
export default {
  mira: true, placar: 'arco', esquerda: { faz: 'andar no convés', cima: 'andar' },
  botoes: [{ tecla: 'Space', nome: 'Atirar', icone: 'tiro', vaga: 'A', mira: true, faz: 'atira, e arrastando também mira' }, { tecla: 'Space', nome: 'Atirar', icone: 'tiro', vaga: 'L0' }, { tecla: 'KeyQ', nome: 'Luneta', icone: 'luneta', vaga: 'B2', faz: 'abre e fecha', aceso: naLuneta }, { tecla: 'KeyR', nome: 'Plantar', icone: 'folha', vaga: 'B0', faz: 'muda nova: recarrega as folhas' }, { tecla: 'ShiftLeft', nome: 'Fôlego', icone: 'folego', vaga: 'B1', mira: true, faz: 'na luneta, segure para firmar a mira', so: naLuneta }, { tecla: 'KeyZ', nome: '4x 8x', icone: 'zoom', vaga: 'C3', faz: 'na luneta, troca o aumento', so: naLuneta }],
  apoio: [{ tecla: 'KeyF', nome: 'Examinar', icone: 'olho', faz: 'olhar o rifle de perto' }],
};

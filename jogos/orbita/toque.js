// Cinturão no celular: polegar esquerdo aponta a nave, direito cuida de canhões, turbo e freio.
export default {
  esquerda: { faz: 'apontar a nave', cima: 'subir', baixo: 'descer' },
  botoes: [{ tecla: 'Space', nome: 'Canhão', icone: 'tiro', vaga: 'A', faz: 'segure para atirar' }, { tecla: 'ShiftLeft', nome: 'Turbo', icone: 'turbo', vaga: 'B0', faz: 'segure para acelerar' }, { tecla: 'KeyX', nome: 'Frear', icone: 'freio', vaga: 'B2', faz: 'segure: no espaço nada freia sozinho' }, { tecla: 'KeyQ', nome: 'Girar', icone: 'giroE', vaga: 'C2', faz: 'girar a nave no próprio eixo' }, { tecla: 'KeyE', nome: 'Girar', icone: 'giroD', vaga: 'C3' }],
  apoio: [{ tecla: 'KeyC', nome: 'Câmera', icone: 'camera', faz: 'trocar de câmera' }],
};

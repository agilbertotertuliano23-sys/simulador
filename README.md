# Simuladores

Dezesseis jogos 3D no navegador, em Three.js puro: **Revoada** (ação em 3D e pixel art ao mesmo tempo), **Maré** (pixel art com água simulada e furtividade), **Mar Aberto** (abrir o mar com as mãos), **41° Norte** (caça de pouso vertical e o Titanic), **Camaleão** (corrida em que o carro se transforma), **Dragão** (voo), **Temporal** (barco na tempestade), **MANTA**, **A Fenda**, **Baía Azul**, **Por Dentro**, **Enseada** (veleiro), **Cinturão** (nave no espaço), **Abissal** (submarino), **Galope** (cavalo) e **Enxerto** (tiro ao alvo com um rifle de plantas).

**Jogar:** dois cliques em `Jogar.bat` (precisa do Node instalado). Ele sobe o servidor e abre http://localhost:18950/.
Teclado, controle de videogame ou toque. `P` pausa, `R` recomeça, `M` corta o som. No Enxerto, que usa também o mouse, `R` planta outra muda e `Backspace` recomeça. No Revoada, `R` solta a rajada, `F` rebate na hora do ataque e recomeçar fica no menu da pausa. Na luneta, `Z` ou a roda do mouse troca 4x e 8x e `Shift` prende o fôlego.

**No celular:** alavanca à esquerda, botões em arco à direita, em pé ou deitado. Cada jogo diz os seus controles em `jogos/<id>/toque.js`; `nucleo/disposicao.js` calcula as posições (respeita o recorte da tela) e `css/toque.css` cuida da aparência.

- `jogos/<id>/`: cada jogo, com a página e o `jogo.js`. `nucleo/`: o que os jogos dividem (imagem, mar, terreno, som, menu).
- A opção "Imagem automática" ajusta a resolução para manter a fluidez; "Imagem máxima" fixa em 100%.

**Conferir sem navegador** (WebGL real no Node; `tools/.glnode` aponta para a pasta com `gl`, `@napi-rs/canvas` e `jsdom`):

    node tools/robo.mjs manta      regras e física, jogadas por um robô
    node tools/pagina.mjs manta    a página inteira: menu, teclas, pausa, resultado
    node tools/celular.mjs manta foto    joga com os dedos, procura sobreposição em 16 telas e desenha a prévia em tools/saida
    node tools/foto.mjs manta 5,20 1280    fotos da demonstração em tools/saida
    node tools/veiculo.mjs iate            o veículo de perto, em vários ângulos

O Revoada tem casca própria e testes próprios em `tools/revoada/`:

    node tools/revoada/robo.mjs 3         movimento, golpes, muros e a jornada inteira jogada por um robô
    node tools/revoada/pagina.mjs         menu, teclas, controle, toque, pausa e resultado
    node tools/revoada/toque.mjs foto     sobreposição em 14 telas e a prévia em pé e deitado
    node tools/revoada/foto.mjs golpes    fotos (menu, terreiro, trigal, salina, golpes, capa)

**Créditos:** a forma das mãos do Mar Aberto vem do modelo de [FreeRoam TV Brasil](https://sketchfab.com/freeroamtvbrasil) no Sketchfab (licença Free Standard).

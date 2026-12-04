# Diário de Desenvolvimento — Cyber-Rescue

## Sessão 1 — 26 de novembro de 2026

### Objetivo
Criar o repositório do projeto, configurar os ficheiros a ignorar e montar a estrutura inicial do jogo em Phaser v4, com cenas base e placeholders geométricos para testar no browser.

### Atividades realizadas
- Criação do repositório e do `.gitignore` (documentos locais da proposta e ficheiros PDF/DOCX ficam fora do repositório).
- Criação da estrutura de pastas: `src/scenes`, `src/classes`, `assets/images`, `assets/maps`, `assets/audio`.
- `index.html` com Phaser 4.2.1 via CDN e carregamento de `src/main.js` como ES6 Module.
- `src/main.js` com resolução 800x600, `Phaser.Scale.FIT` e Arcade Physics sem gravidade.
- `MenuScene` (título, instruções e botão JOGAR), `GameScene` (mapa de teste com paredes, jogador com WASD/Setas e colisões, drone placeholder a patrulhar) e `GameOverScene` (pontuação e botão Jogar Novamente).

### Problemas
- Ainda não existem sprites, mapas nem lógica de jogo definitiva, pelo que o fluxo de cenas só pode ser testado com dados provisórios.

### Soluções
- Utilização de formas geométricas (retângulos e círculos) como placeholders temporários, com pontuação de teste e tecla ESC para chegar ao ecrã de fim de jogo.

### Decisões
- Usar ES6 Modules e Arcade Physics sem gravidade (vista de cima).
- Fixar a versão do Phaser (4.2.1) no CDN para evitar alterações inesperadas.
- Deixar as classes (`Rescuer`, `SmartDrone`, `Victim`, `HazardFire`, `FogOfWar`, `HUD`) para sessões seguintes, após validar a estrutura base.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** configurar o `.gitignore`, gerar a estrutura de pastas e os ficheiros base em Phaser v4, e redigir esta entrada do diário.
- **Resultado:** estrutura inicial funcional com três cenas e placeholders, pronta a testar no browser.
- **Decisões tomadas:** o código gerado foi revisto e aceite pelo autor; as funcionalidades específicas do jogo serão desenvolvidas de forma incremental.

## Sessão 2 — 26 de novembro de 2026

### Objetivo
Implementar o núcleo da jogabilidade cooperativa entre o socorrista e o drone inteligente, ainda com formas geométricas e etiquetas visuais.

### Atividades realizadas
- `Rescuer`: movimento com WASD/Setas, saúde e oxigénio (100), tecla E para resgatar vítimas próximas e tecla F para chamar o drone.
- `SmartDrone`: Máquina de Estados Finitos com PATROL, EXTINGUISH e ASSIST, com o estado visível acima do drone.
- `Victim` (+100 pontos ao ser resgatada) e `HazardFire` (causa dano ao toque e pode ser extinto pelo drone).
- `HUD` fixo no topo com pontuação, vítimas salvas/restantes, saúde, oxigénio e estado do drone.
- `GameScene` atualizada com paredes, 5 vítimas e 5 focos de fogo; o jogo termina ao salvar todas as vítimas ou se a saúde chegar a 0.

### Problemas
- O drone tinha de decidir entre patrulhar, apagar fogos e ajudar o jogador sem comportamentos contraditórios.

### Soluções
- Prioridade fixa nas transições: ASSIST (tecla F ou saúde abaixo de 40) > EXTINGUISH (fogo no raio de deteção) > PATROL. Em ASSIST o drone também apaga fogos junto ao jogador e recarrega-lhe oxigénio e saúde.

### Decisões
- O drone voa, por isso não colide com as paredes.
- O oxigénio desce lentamente e, a zero, a saúde começa a descer.
- Os valores (raios, danos, velocidades) são provisórios e serão afinados nos testes.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** gerar as classes `Rescuer`, `SmartDrone`, `Victim`, `HazardFire` e `HUD` e integrá-las na `GameScene`.
- **Resultado:** mecânica cooperativa jogável com placeholders, a testar no browser.
- **Decisões tomadas:** o código foi revisto pelo autor; a FSM e os parâmetros serão ajustados após testes.

## Sessão 3 — 26 de novembro de 2026

### Objetivo
Implementar a Fusão Sensorial (Fog of War com telemetria partilhada pelo drone).

### Atividades realizadas
- Criação de `FogOfWar`: duas camadas de `RenderTexture` por cima do mapa e abaixo do HUD. A primeira é um nevoeiro permanente, apagado nas zonas exploradas. A segunda é uma sombra de memória, que só fica limpa onde se vê em tempo real.
- Dois raios de visão: socorrista (110 px, visão direta) e drone (160 px, telemetria partilhada), com bordas suaves.
- Integração na `GameScene`, com o HUD sempre por cima.

### Problemas
- No Phaser v4 as operações de desenho em texturas ficam em memória e só aparecem após `render()`.

### Soluções
- Consulta do código-fonte do Phaser 4.2.1 e chamada explícita de `render()` a cada frame.

### Decisões
- Zonas nunca exploradas ficam totalmente ocultas; as visitadas ficam sombreadas (55%).
- Os raios são provisórios e serão afinados nos testes.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** gerar a classe `FogOfWar` e integrá-la na `GameScene`.
- **Resultado:** nevoeiro com visão partilhada, por testar no browser.
- **Decisões tomadas:** o código foi revisto pelo autor; valores a ajustar após testes.

## Sessão 4 — 26 de novembro de 2026

### Objetivo
Corrigir a visibilidade do Fog of War: o campo de visão do socorrista não acompanhava o jogador.

### Atividades realizadas
- Diagnóstico: o Phaser v4 guarda o comando de desenho com a referência do objeto e só lê posição e escala em `render()`. Como se reutilizava a mesma "borracha" para os dois círculos, ambos eram desenhados na última posição (a do drone).
- Correção em `FogOfWar`: uma borracha por fonte de visão (socorrista e drone), com a posição passada no próprio comando `erase`.
- A camada de memória continua a ser redesenhada a cada frame; só fica limpa dentro dos raios atuais, com sombra nas zonas já visitadas.

### Problemas
- Dois círculos de visão a partilharem o mesmo objeto temporário.

### Soluções
- Objetos independentes por fonte e coordenadas explícitas em cada `erase`.

### Decisões
- Manter a memória do mapa (zonas visitadas ficam sombreadas) em vez de voltarem a ficar totalmente ocultas.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** diagnosticar o erro a partir do código-fonte do Phaser 4.2.1 e corrigir `FogOfWar`.
- **Resultado:** correção aplicada, validada só por análise do código e verificação de sintaxe; falta confirmar no browser.
- **Decisões tomadas:** correção revista pelo autor.

## Sessão 5 — 26 de novembro de 2026

### Objetivo
Criar dois níveis em grelha inspirados em Viana do Castelo e a progressão completa do jogo.

### Atividades realizadas
- `src/data/levels.js` com dois mapas 20x15 (tiles de 40 px): Nível 1 "ESTG - IPVC" (salas, corredores e átrio; 3 vítimas, 3 fogos) e Nível 2 "Centro Histórico / Praça da República" (quarteirões, vielas estreitas e praça central; 5 vítimas, 6 fogos, dano maior).
- `GameScene` constrói paredes, jogador, drone, vítimas e fogos a partir dos dados; ao salvar todas as vítimas do Nível 1 mostra "Setor Limpo!" e avança para o Nível 2 mantendo a pontuação.
- `HUD` mostra o nível atual; `GameOverScene` mostra "MISSÃO CONCLUÍDA" ou "FALHA NA MISSÃO", pontuação, vítimas salvas e reinício no Nível 1.

### Problemas
- Garantir que todas as posições de vítimas e fogos são acessíveis e não ficam dentro de paredes.

### Soluções
- Script de validação (fora do repositório) que confirma dimensões, células livres e acessibilidade por flood fill nos dois mapas.

### Decisões
- Paredes agrupadas por linha para reduzir o número de corpos físicos.
- O socorrista começa cada nível com saúde e oxigénio cheios.
- Os layouts são inspirados nos locais, não plantas fiéis.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** desenhar os layouts, implementar a progressão de níveis e atualizar o HUD e a GameOverScene.
- **Resultado:** dois níveis jogáveis com vitória e derrota, ainda por testar no browser.
- **Decisões tomadas:** código revisto pelo autor; dificuldade a ajustar após testes.

## Sessão 6 — 27 de novembro de 2026

### Objetivo
Adicionar a camada visual em pixel-art animada e o sistema de áudio.

### Atividades realizadas
- Script Node.js temporário (só módulos nativos `fs` e `zlib`), executado fora do repositório, que gerou os PNG e WAV; não ficou no projeto.
- Em `assets/images/`: spritesheets 32x32 com 4 frames do socorrista (capacete, colete refletor, caminhada), drone (4 rotores), fogo, vítima (a acenar) e tiles de chão/parede para o Nível 1 (ESTG-IPVC) e Nível 2 (calçada e fachadas da Praça da República).
- Em `assets/audio/`: resgate, extintor, dano, passagem de nível, vitória, derrota e ambiente em loop (WAV curtos e leves).
- Nova `PreloadScene` que carrega tudo, aplica filtro nearest e cria as animações; entidades passam a usar sprites e o `GameScene` desenha o mapa com os tiles.
- Controlo de som no `HUD` (clique ou tecla M) com indicador Som ON/OFF.

### Problemas
- Não havia ferramentas de desenho nem bibliotecas de imagem/áudio disponíveis.

### Soluções
- Codificador PNG (com `zlib` e CRC) e sintetizador WAV escritos de raiz; pré-visualização ampliada para validar os sprites.

### Decisões
- Filtro nearest só nas texturas pixel-art, para não afetar o texto nem o nevoeiro suave.
- Ambiente de 8 s com ciclos inteiros para o loop não ter emenda.
- Mantidas as etiquetas de texto sobre as entidades para facilitar os testes.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** gerar os assets gráficos e sonoros por código e integrá-los nas cenas e entidades.
- **Resultado:** jogo com pixel-art animada e áudio, por testar no browser (sons e animações não foram ouvidos nem vistos a correr).
- **Decisões tomadas:** assets revistos pelo autor; estilo e volumes ajustáveis.

## Sessão 7 — 2 de dezembro de 2026

### Objetivo
Animação direcional completa do socorrista e minimapa de telemetria partilhada pelo drone.

### Atividades realizadas
- `Rescuer.js`: caminhada em 8 direções com flipX no eixo X, inclinação do sprite para o lado do movimento e balanço do passo.
- `HUD.js`: minimapa/radar semitransparente no canto inferior direito, acima do nevoeiro, com paredes descobertas, socorrista (azul), drone (ciano), vítimas detetadas (amarelo pulsante) e fogos detetados (vermelho pulsante).
- `GameScene.js`: passa o nível ao HUD e atualiza o minimapa a cada frame com os raios de visão do `FogOfWar`.

### Problemas
- O sprite só tem vista frontal, pelo que a caminhada lateral quase não se distinguia.

### Soluções
- Inclinação e balanço em código, em vez de novos frames.

### Decisões
- O drone só marca alvos dentro do seu raio de telemetria; as marcas persistem até o alvo desaparecer.
- Zonas descobertas ficam guardadas durante o nível.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** implementar a animação direcional e o minimapa.
- **Resultado:** funcionalidades implementadas, por testar no browser.
- **Decisões tomadas:** código revisto pelo autor; tamanhos e cores ajustáveis.

## Sessão 8 — 2 de dezembro de 2026

### Objetivo
Redesenhar o menu, o HUD e o ecrã final com a estética de um terminal tático de resgate.

### Atividades realizadas
- Novo `src/ui.js` com utilitários partilhados: fundo com grelha de radar, painéis com borda ciano, teclas destacadas e botões com hover.
- `MenuScene.js`: título e subtítulo, painel de controlos, legenda animada das entidades, socorrista e drone a desfilar e botão JOGAR (também com ENTER).
- `HUD.js`: barra superior em blocos (saúde com gradiente e oxigénio, vítimas com ícone, pontos, local, badge do estado do drone e botão de som) e barra inferior com atalhos; minimapa subido para não a tapar.
- `GameOverScene.js`: relatório de missão com pontuação, vítimas, nível alcançado e tempo total, e botões JOGAR NOVAMENTE e VOLTAR AO MENU.
- `GameScene.js`: regista o início da missão e envia nível e duração ao ecrã final.

### Problemas
- O tempo total tinha de sobreviver ao reinício da cena entre níveis.

### Soluções
- O instante de início é passado nos dados do `scene.restart`.

### Decisões
- Utilitários visuais num só ficheiro para manter a mesma aparência nas três cenas.
- Texto desenhado com gráficos Phaser, sem novos assets.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** redesenhar a interface das três cenas.
- **Resultado:** interface implementada e verificada só quanto à sintaxe; por testar no browser.
- **Decisões tomadas:** código revisto pelo autor; posições e cores ajustáveis.

## Sessão 9 — 2 de dezembro de 2026

### Objetivo
Corrigir o erro fatal no arranque do jogo (`HUD.atualizar` a ler `setText` de um elemento indefinido).

### Atividades realizadas
- Análise do `HUD.js`: o redesenho da sessão anterior deixou métodos duplicados, incluindo uma versão antiga de `atualizar()` que usava textos que já não existem (`textoEsq`, `textoMeio`).
- Remoção dos duplicados, ficando uma única versão de cada método, e verificação defensiva em `atualizar()` antes de usar os elementos.

### Problemas
- `Uncaught TypeError: Cannot read properties of undefined (reading 'setText')` em `HUD.atualizar`.

### Soluções
- Limpeza do ficheiro e guarda defensiva em `atualizar()`.

### Decisões
- Manter apenas a versão nova do HUD; sintaxe validada com `node --check`.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** diagnosticar e corrigir o erro no HUD.
- **Resultado:** erro corrigido, por confirmar no browser.
- **Decisões tomadas:** correção revista pelo autor.

## Sessão 10 — 2 de dezembro de 2026

### Objetivo
Adicionar partículas, feedback de dano, pontuação flutuante e alertas visuais.

### Atividades realizadas
- Novo `src/efeitos.js` com partículas (círculos + tweens), explosão, jato, texto flutuante e vinheta de dano com abanão da câmara.
- `HazardFire.js`: fumo escuro e faíscas laranja/amarelas a subir dos fogos ativos.
- `SmartDrone.js`: jato de espuma/água ao apagar fogos (EXTINGUISH e ASSIST); fogo extinto dá "+25 PTS".
- `Victim.js`: explosão verde/dourada e "+100 PTS" ao resgatar; indicador "[E] Resgatar" quando o socorrista está ao alcance.
- `Rescuer.js`: vinheta vermelha, abanão e "-N HP" ao levar dano.
- `HUD.js`: barra de saúde pulsa a vermelho e aparece "SAÚDE CRÍTICA" abaixo de 30%.

### Problemas
- A API de partículas do Phaser 4 difere da v3 e não pôde ser testada aqui.

### Soluções
- Partículas feitas à mão com círculos e tweens, sem depender dessa API.

### Decisões
- Os efeitos ficam abaixo do nevoeiro, tal como as entidades; vinheta e textos de dano ficam por cima.
- O drone passa a dar 25 pontos por fogo apagado.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** implementar os efeitos visuais e alertas.
- **Resultado:** código verificado só quanto à sintaxe; por testar no browser.
- **Decisões tomadas:** código revisto pelo autor; intensidades ajustáveis.

## Sessão 11 — 2 de dezembro de 2026

### Objetivo
Acertar o layout do HUD, eliminar o erro de favicon e documentar o código para a defesa.

### Atividades realizadas
- `HUD.js`: coluna LOCAL mais larga com letra menor, bloco DRONE e separadores deslocados para o nome do nível não ficar cortado.
- `index.html`: adicionado `<link rel="icon" href="data:,">`.
- Cabeçalho explicativo em todos os ficheiros de `src/` e blocos "PARÂMETROS CONFIGURÁVEIS" com constantes nomeadas (velocidades, raios, pontos, dano, penumbra), sem alterar valores nem lógica.
- Comentários didáticos da FSM do drone e da Fusão Sensorial.
- `GUIA_DEFESA.md` local com tabela de consulta rápida, incluído no `.gitignore`.

### Problemas
- O `SoundManager.js` pedido não existe no projeto.

### Soluções
- Ficheiro não criado; o som está no `PreloadScene.js` e o guia regista isso.

### Decisões
- Valores mantidos exatamente iguais; só passaram a constantes.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** ajuste de layout, documentação e organização de parâmetros.
- **Resultado:** código com sintaxe verificada; comportamento por confirmar no browser.
- **Decisões tomadas:** código revisto pelo autor.

## Sessão 12 — 3 de dezembro de 2026

### Objetivo
Aumentar o desafio tático: fogos como barreiras, temporizador, bateria do drone e propagação do fogo.

### Atividades realizadas
- `HazardFire.js`: corpo sólido imóvel de 40x40 px e contador de propagação (20 s); o dano por contacto mantém-se.
- `GameScene.js`: collider socorrista-fogos (o drone sobrevoa), propagação para tiles livres com máximo de 8 fogos, relógio de missão com +15 s e +10 HP por vítima.
- `SmartDrone.js`: bateria 0-100% e quarto estado `RECHARGING` (6 s, imóvel, visão reduzida via `FogOfWar.js`).
- `HUD.js`: blocos TEMPO e BATERIA e novo alinhamento da barra superior; `levels.js`: `tempoLimite` (90 s / 120 s) e `validarNivel()`; `GameOverScene.js`: "TEMPO ESGOTADO".

### Problemas
- A barra superior não tinha espaço para os novos indicadores.
- Os fogos sólidos podiam isolar vítimas ou o jogador.

### Soluções
- Blocos reorganizados e nome do local abreviado (ex.: "N2 Praça da República").
- Verificação por BFS (sem fogos) nos dois níveis e novos fogos nunca nascem perto do jogador nem em cima de vítimas.

### Decisões
- Valores configuráveis em constantes no topo de cada ficheiro e documentados no guia local.
- Durante o `RECHARGING` a tecla F é ignorada.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** implementar as novas mecânicas de desafio e atualizar a documentação.
- **Resultado:** sintaxe e validação dos mapas verificadas em Node; comportamento por testar no browser.
- **Decisões tomadas:** código revisto pelo autor; parâmetros ajustáveis.

## Sessão 13 — 3 de dezembro de 2026

### Objetivo
Colocar os fogos como bloqueios em portas e passagens dos mapas e afinar as mecânicas de dificuldade.

### Atividades realizadas
- `levels.js`: nível 1 com portas de 1 tile para cada sala e fogos nas portas; nível 2 com becos sem saída, pátio com uma entrada e canto isolado, cada um guardado por um fogo; novas rotas de patrulha.
- `validarNivel()` passou a exigir vítimas alcançáveis sem fogos e pelo menos metade bloqueadas por fogos (`contarVitimasBloqueadas()`).
- `HazardFire.js`: propagação a cada 22 s; `SmartDrone.js`: `RAIO_DETECAO` de 60 px para o `F` ser necessário.
- Corpo sólido dos fogos, bateria com `RECHARGING`, temporizador e propagação já existiam da sessão anterior e foram mantidos.

### Problemas
- O drone, com deteção de 260 px, apagava sozinho os fogos das portas.
- Algumas salas e vielas tinham várias entradas, impossíveis de bloquear com um só fogo.

### Soluções
- Deteção reduzida e patrulhas afastadas das portas.
- Redesenho dos mapas com uma única entrada por zona guardada.

### Decisões
- Uma vítima do nível 2 fica livre para dar ritmo ao início.
- Parâmetros documentados no guia local.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** redesenhar os mapas e ajustar as mecânicas.
- **Resultado:** sintaxe e validação dos mapas verificadas em Node; jogabilidade por testar no browser.
- **Decisões tomadas:** código revisto pelo autor.

## Sessão 14 — 3 de dezembro de 2026

### Objetivo
Permitir ao socorrista apagar fogos à mão com a tecla E, mantendo a propagação do fogo.

### Atividades realizadas
- `Rescuer.js`: `acaoE()` resgata a vítima mais perto ou apaga o fogo adjacente com E premido (25/s, mais lento que o drone).
- `HazardFire.js`: indicador "[E] Apagar"; `GameScene.js`: ligação da ação e dos indicadores.
- Legendas de controlos do `HUD.js` e do `MenuScene.js` passaram a "Resgatar / Apagar".
- Propagação confirmada: continua a cada 22 s até ao máximo de 8 fogos.

### Problemas
- O exemplo de 1,5 s seria mais rápido que o drone (2,5 s).
- O projeto não tem controlos táteis.

### Soluções
- Extinção manual de ~4 s, configurável em `VELOCIDADE_EXTINCAO_MANUAL`.
- Botão tátil não criado; o guia local regista isso.

### Decisões
- A vítima tem prioridade sobre o fogo quando está tão perto como ele.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** implementar a extinção manual e atualizar a documentação.
- **Resultado:** sintaxe verificada em Node; comportamento por testar no browser.
- **Decisões tomadas:** código revisto pelo autor.

## Sessão 15 — 3 de dezembro de 2026

### Objetivo
Corrigir a duração e o comportamento do estado ASSIST do drone ao premir F.

### Atividades realizadas
- `SmartDrone.js`: tempo mínimo de ASSIST de 5 s (`DURACAO_CHAMADA`) e raio de proteção de 130 px (`RAIO_PROTECAO`).
- O drone voa até ao fogo mais perto do jogador e apaga-o; sem fogos, acompanha o jogador.
- `decidirEstado()`: o ASSIST só termina com o tempo cumprido e sem fogos no raio, ou quando a bateria esgota (RECHARGING).

### Problemas
- O ASSIST acabava ao fim do tempo fixo, mesmo com fogos junto ao jogador, e só apagava quando já estava perto dele.

### Soluções
- Condição de saída com tempo mínimo e fogos no raio; o drone vai ao fogo em vez de esperar junto ao jogador.

### Decisões
- O drone segue o jogador em tempo real em vez de guardar uma posição fixa.
- Se os fogos se propagarem sem parar, o ASSIST dura até a bateria esgotar.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** corrigir a máquina de estados do drone.
- **Resultado:** sintaxe verificada em Node; comportamento por testar no browser.
- **Decisões tomadas:** código revisto pelo autor.

## Sessão 16 — 3 de dezembro de 2026

### Objetivo
Fazer da tecla F um interruptor ASSIST/PATROL e garantir o regresso automático do drone.

### Atividades realizadas
- `SmartDrone.js`: F com o drone em ASSIST cancela-o e volta a PATROL, com o texto flutuante "Drone em Patrulha".
- O ASSIST dura no máximo 5 s e termina antes quando o drone está a menos de 90 px do jogador e não há fogos a 130 px.
- Saúde baixa passou a chamar o ASSIST uma só vez, com intervalo de 10 s (`COOLDOWN_AUTO_ASSIST`).

### Problemas
- A saúde baixa voltava a forçar o ASSIST logo após sair, impedindo o regresso a PATROL.

### Soluções
- A chamada automática passou a definir o temporizador do ASSIST, com intervalo mínimo entre chamadas.

### Decisões
- O drone cura e recarrega oxigénio enquanto está perto do jogador, por isso com o jogador sem fogos por perto o ASSIST é muito curto.
- `F` é ignorada durante o RECHARGING.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** ajustar a FSM do drone e atualizar a documentação.
- **Resultado:** sintaxe verificada em Node; comportamento por testar no browser.
- **Decisões tomadas:** código revisto pelo autor.

## Sessão 17 — 3 de dezembro de 2026

### Objetivo
Substituir as referências a locais reais por nomes táticos de emergência, adequados ao tema.

### Atividades realizadas
- `levels.js`: níveis renomeados para "Setor A: Ala Administrativa" e "Setor B: Laboratório Subterrâneo"; novo campo `setor`; comentários dos mapas atualizados.
- `MenuScene.js`: subtítulo passou a "Unidade de Resgate Cooperativo Humano-IA".
- `HUD.js`: bloco LOCAL com "LOCAL · SETOR X" e o nome completo por baixo; blocos da barra superior reajustados para dar mais largura.

### Problemas
- O nome "Laboratório Subterrâneo" não cabia no espaço anterior do bloco LOCAL.

### Soluções
- Bloco LOCAL alargado para 144 px e letra reduzida automaticamente quando necessário (`ajustarLocal()`).

### Decisões
- O aviso de início de nível usa o nome curto ("Nível 1: Ala Administrativa").
- As entradas antigas deste diário não foram alteradas.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** renomear os mapas e ajustar o HUD.
- **Resultado:** sintaxe verificada em Node; alinhamento visual por confirmar no browser.
- **Decisões tomadas:** código revisto pelo autor.

## Sessão 18 — 4 de dezembro de 2026

### Objetivo
Gravar um vídeo demonstrativo de cerca de 20 segundos do jogo (Menu, Nível 1 e passagem ao Nível 2).

### Atividades realizadas
- Verificação das ferramentas da máquina: não havia ffmpeg, Playwright nem Puppeteer instalados; existiam Node.js e o Chrome.
- Gravação de uma partida automatizada num servidor local temporário: Menu, movimento no Nível 1, chamada do drone com `F`, extinção de fogos e resgate das 3 vítimas com `E`, e início do Nível 2.
- Montagem do ficheiro `CyberRescue_Demo.mp4` (800x600, 30 fps, 20 s) na raiz do projeto.
- `.gitignore`: adicionado `*.mp4`. Scripts e ficheiros temporários de gravação apagados.

### Problemas
- O Playwright exigia o seu próprio ffmpeg para gravar vídeo, que não estava instalado.
- A primeira versão com tempos fixos falhou os resgates (o fogo precisa de cerca de 4 s de `E` e um toque instantâneo em `E` perdia-se).

### Soluções
- Captura de frames pelo screencast do Chrome e junção com um ffmpeg descarregado só para a pasta temporária.
- Navegação em malha fechada, a ler a posição do jogador na instância do jogo, sem alterar o código do jogo.
- O tempo real (cerca de 35 s) foi acelerado ligeiramente para chegar aos 20 s.

### Decisões
- O vídeo não é versionado (`*.mp4` no `.gitignore`).
- O código do jogo não foi modificado.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** automatizar a gravação do vídeo demonstrativo e atualizar o diário.
- **Resultado:** vídeo de 20 s gerado e verificado visualmente (Menu, 3/3 vítimas, Nível 2).
- **Decisões tomadas:** o autor reviu o resultado.

## Sessão 19 — 4 de dezembro de 2026

### Objetivo
Refazer o vídeo demonstrativo (20 s, 1280x720, 30 fps) para mostrar claramente os dois níveis do jogo.

### Atividades realizadas
- Segmento A (~10 s): Menu, clique no botão JOGAR, Nível 1 (Setor A: Ala Administrativa) com Fog of War, chamada do drone com `F`, extinção de fogo e resgate de uma vítima com `E`.
- Segmento B (~10 s): arranque direto do Nível 2 (Setor B: Laboratório Subterrâneo) através do gestor de cenas, com o jogador a cooperar com o drone, a apagar os fogos que bloqueiam os becos e a resgatar 2 vítimas; termina no GameOverScene (missão abortada com ESC).
- Junção dos dois segmentos com ffmpeg em `CyberRescue_Demo.mp4` (20,2 s), na raiz e ignorado pelo Git (`*.mp4`).
- Ficheiros e scripts temporários apagados; código do jogo intacto.

### Problemas
- Concluir o Nível 2 inteiro (5 vítimas) não cabe em 10 s.

### Soluções
- O segmento B mostra a cooperação com o drone e termina no ecrã de fim de jogo por abortar a missão, e foi acelerado cerca de 1,8x.

### Decisões
- O ecrã final mostra "Falha na missão" porque a missão foi abortada de propósito.
- Nenhum ficheiro do jogo foi alterado.

### Declaração de Utilização de IA
- **Ferramenta usada:** Claude Code (modelo Sonnet 5.5).
- **Finalidade:** automatizar a gravação dos dois segmentos e montar o vídeo.
- **Resultado:** vídeo verificado visualmente (menu, Nível 1, Nível 2 e GameOverScene).
- **Decisões tomadas:** o autor reviu o resultado.

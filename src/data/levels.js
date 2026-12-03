/*
 * DADOS: NÍVEIS DO JOGO
 * Os 2 níveis são setores de uma instalação em emergência (Ala Administrativa e
 * Laboratório Subterrâneo). Para editar um nível basta alterar a matriz "mapa" e as listas
 * de posições; a GameScene constrói tudo a partir destes dados.
 */

// === PARÂMETROS CONFIGURÁVEIS ===
// Dados dos níveis (grelha 20x15, cada célula com 40x40 px = 800x600)
// '#' = parede, '.' = chão. As posições de entidades são [coluna, linha].
// Cada nível define: mapa (matriz de strings), jogador, drone, patrulha (pontos),
// nome/setor/nomeCurto (textos do HUD e avisos), vitimas, fogos, danoFogo (dano por contacto; o intervalo entre danos é
// INVULNERAVEL_MS em Rescuer.js) e tempoLimite (segundos de missão do nível;
// cada vítima resgatada acrescenta tempo, ver GameScene.js -> BONUS_TEMPO_VITIMA).
// Os fogos são barreiras sólidas: só o drone os remove. Por isso cada vítima
// tem de ser alcançável pelo chão assim que os fogos forem extintos
// (verificado por validarNivel() no fim deste ficheiro).
// === FIM DOS PARÂMETROS ===
export const TAM_TILE = 40;

export const NIVEIS = [
  {
    id: 1,
    nome: 'Setor A: Ala Administrativa',
    setor: 'SETOR A',               // etiqueta do bloco LOCAL no HUD
    nomeCurto: 'Ala Administrativa',
    // Salas de aula em cima e em baixo ligadas ao corredor por portas de 1 tile.
    // Cada sala com vítima tem um fogo exatamente na porta: [3,4], [16,4] e [9,11]
    mapa: [
      '####################',
      '#.....#......#.....#',
      '#.....#......#.....#',
      '#.....#......#.....#',
      '###.#####..#####.###',
      '#..................#',
      '#..................#',
      '###.####.##.####.###',
      '#.....#......#.....#',
      '#.....#......#.....#',
      '#..................#',
      '###.#####.######.###',
      '#.....#......#.....#',
      '#.....#......#.....#',
      '####################'
    ],
    jogador: [1, 5],
    drone: [18, 6],
    // Patrulha afastada das portas para o jogador ter de chamar o drone (F)
    patrulha: [[1, 6], [18, 6], [18, 9], [1, 9]],
    vitimas: [[2, 2], [16, 2], [9, 12]],
    fogos: [[3, 4], [16, 4], [9, 11], [10, 6]],
    danoFogo: 10,
    tempoLimite: 90
  },
  {
    id: 2,
    nome: 'Setor B: Laboratório Subterrâneo',
    setor: 'SETOR B',
    nomeCurto: 'Laboratório Subterrâneo',
    // Corredores estreitos e câmara central com equipamento. Becos sem saída
    // (colunas 5 e 9), uma câmara com uma única entrada (canto inferior
    // direito) e um canto isolado em baixo à esquerda guardam as vítimas
    mapa: [
      '####################',
      '#..................#',
      '#.###.###.####.###.#',
      '#.###.###.####.###.#',
      '#.###.###.##########',
      '#...##...#...#.....#',
      '#.##..........##...#',
      '#.##....##....##...#',
      '#.##....##....##...#',
      '#.##..........##...#',
      '#.....#......#.....#',
      '#.###.###..#######.#',
      '#####.###..###.###.#',
      '#..................#',
      '####################'
    ],
    jogador: [1, 1],
    drone: [18, 13],
    patrulha: [[3, 5], [12, 6], [16, 9], [12, 10], [3, 10]],
    // Beco [5,3] -> fogo [5,2]; beco [9,3] -> fogo [9,2]; pátio [17,7] -> fogo [18,12];
    // canto [1,13] -> fogo [2,13]; a vítima [6,8] está livre; [11,8] e [12,6] são perigos soltos
    vitimas: [[5, 3], [9, 3], [17, 7], [1, 13], [6, 8]],
    fogos: [[5, 2], [9, 2], [18, 12], [2, 13], [11, 8], [12, 6]],
    danoFogo: 15,
    tempoLimite: 120
  }
];

// Número de vítimas que só são alcançáveis atravessando um fogo (fogos tratados como paredes)
export function contarVitimasBloqueadas(nivel) {
  const { mapa } = nivel;
  const fogo = new Set(nivel.fogos.map(([c, l]) => `${c},${l}`));
  const livre = (c, l) => !!mapa[l] && mapa[l][c] === '.' && !fogo.has(`${c},${l}`);
  const visitadas = new Set([`${nivel.jogador}`]);
  const fila = [nivel.jogador];
  while (fila.length) {
    const [c, l] = fila.shift();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dl]) => {
      if (livre(c + dc, l + dl) && !visitadas.has(`${c + dc},${l + dl}`)) {
        visitadas.add(`${c + dc},${l + dl}`);
        fila.push([c + dc, l + dl]);
      }
    });
  }
  return nivel.vitimas.filter((v) => !visitadas.has(`${v}`)).length;
}

// Valida um nível e devolve a lista de problemas encontrados (vazia = nível válido).
// Os fogos são ignorados na pesquisa de caminhos porque o drone os extingue:
// o que interessa é que, sem fogos, todas as vítimas sejam alcançáveis a pé.
export function validarNivel(nivel) {
  const erros = [];
  const { mapa } = nivel;
  const chao = ([c, l]) => !!mapa[l] && mapa[l][c] === '.';
  const chave = ([c, l]) => `${c},${l}`;

  if (!chao(nivel.jogador)) erros.push('o jogador não começa em chão livre');
  nivel.vitimas.forEach((v) => { if (!chao(v)) erros.push(`vítima [${v}] fora do chão`); });
  nivel.fogos.forEach((f) => {
    if (!chao(f)) erros.push(`fogo [${f}] fora do chão`);
    if (chave(f) === chave(nivel.jogador)) erros.push(`fogo [${f}] em cima do jogador`);
    if (nivel.vitimas.some((v) => chave(v) === chave(f))) erros.push(`fogo [${f}] em cima de uma vítima`);
  });
  if (!(nivel.tempoLimite > 0)) erros.push('tempoLimite em falta ou inválido');

  // Pesquisa em largura (BFS) a partir do jogador pelas células de chão
  const visitadas = new Set([chave(nivel.jogador)]);
  const fila = [nivel.jogador];
  while (fila.length) {
    const [c, l] = fila.shift();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dl]) => {
      const n = [c + dc, l + dl];
      if (chao(n) && !visitadas.has(chave(n))) {
        visitadas.add(chave(n));
        fila.push(n);
      }
    });
  }
  nivel.vitimas.forEach((v) => {
    if (!visitadas.has(chave(v))) erros.push(`vítima [${v}] inalcançável mesmo sem fogos`);
  });
  // Desafio tático: pelo menos metade das vítimas tem de estar atrás de um fogo
  const bloqueadas = contarVitimasBloqueadas(nivel);
  if (bloqueadas < Math.ceil(nivel.vitimas.length / 2)) {
    erros.push(`só ${bloqueadas}/${nivel.vitimas.length} vítimas estão bloqueadas por fogos`);
  }
  return erros;
}

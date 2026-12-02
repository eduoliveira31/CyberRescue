/*
 * DADOS: NÍVEIS DO JOGO
 * Os 2 níveis inspirados em locais de Viana do Castelo (ESTG-IPVC e Praça da
 * República). Para editar um nível basta alterar a matriz "mapa" e as listas
 * de posições; a GameScene constrói tudo a partir destes dados.
 */

// === PARÂMETROS CONFIGURÁVEIS ===
// Dados dos níveis (grelha 20x15, cada célula com 40x40 px = 800x600)
// '#' = parede, '.' = chão. As posições de entidades são [coluna, linha].
// Cada nível define: mapa (matriz de strings), jogador, drone, patrulha (pontos),
// vitimas, fogos e danoFogo (dano por contacto; o intervalo entre danos é
// INVULNERAVEL_MS em Rescuer.js).
// === FIM DOS PARÂMETROS ===
export const TAM_TILE = 40;

export const NIVEIS = [
  {
    id: 1,
    nome: 'ESTG - IPVC (Viana do Castelo)',
    nomeCurto: 'ESTG-IPVC',
    // Salas de aula em cima e em baixo, corredor central e átrio no meio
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
      '#.....#......#.....#',
      '#.....#......#.....#',
      '####################',
      '####################'
    ],
    jogador: [1, 5],
    drone: [18, 6],
    patrulha: [[1, 5], [18, 5], [18, 10], [1, 10]],
    vitimas: [[2, 2], [16, 2], [9, 11]],
    fogos: [[8, 2], [2, 9], [10, 6]],
    danoFogo: 10
  },
  {
    id: 2,
    nome: 'Centro Histórico / Praça da República',
    nomeCurto: 'Praça da República',
    // Quarteirões separados por vielas estreitas e praça central com monumento
    mapa: [
      '####################',
      '#..................#',
      '#.###.###..###.###.#',
      '#.###.###..###.###.#',
      '#.###.###..###.###.#',
      '#...#........#.....#',
      '#.##..........##...#',
      '#.##....##....##...#',
      '#.##....##....##...#',
      '#.##..........##...#',
      '#.....#......#.....#',
      '#.###.###..###.###.#',
      '#.###.###..###.###.#',
      '#..................#',
      '####################'
    ],
    jogador: [1, 1],
    drone: [18, 13],
    patrulha: [[1, 1], [18, 1], [18, 13], [1, 13]],
    vitimas: [[1, 13], [9, 2], [5, 11], [17, 7], [6, 8]],
    fogos: [[9, 4], [14, 5], [11, 7], [5, 1], [14, 11], [18, 3]],
    danoFogo: 15
  }
];

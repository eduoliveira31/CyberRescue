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
// vitimas, fogos, danoFogo (dano por contacto; o intervalo entre danos é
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
    danoFogo: 10,
    tempoLimite: 90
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
    danoFogo: 15,
    tempoLimite: 120
  }
];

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
  return erros;
}

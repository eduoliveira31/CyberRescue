/*
 * PONTO DE ENTRADA DO JOGO (Cyber-Rescue)
 * Cria a instância do Phaser com a configuração global: resolução 800x600,
 * Arcade Physics sem gravidade (vista de cima) e a ordem das cenas:
 *   PreloadScene -> MenuScene -> GameScene -> GameOverScene.
 * É carregado por index.html como módulo ES6 (type="module").
 */

import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import GameOverScene from './scenes/GameOverScene.js';

// === PARÂMETROS CONFIGURÁVEIS ===
// Resolução lógica do jogo (o mapa tem 20x15 tiles de 40 px = 800x600)
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'jogo',
  backgroundColor: '#10161d',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  // Vista de cima, por isso sem gravidade
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false }
  },
  scene: [PreloadScene, MenuScene, GameScene, GameOverScene]
};

new Phaser.Game(config);

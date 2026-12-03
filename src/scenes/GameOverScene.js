/*
 * CENA: FIM DE JOGO (RELATÓRIO DE MISSÃO)
 * Recebe da GameScene { vitoria, pontuacao, salvas, total, nivel, duracao }
 * e apresenta as estatísticas. Permite recomeçar do Nível 1 (ENTER) ou
 * voltar ao MenuScene.
 */

import { desenharFundo, painel, botao, FONTE } from '../ui.js';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(dados) {
    this.vitoria = !!(dados && dados.vitoria);
    this.pontuacao = dados && dados.pontuacao ? dados.pontuacao : 0;
    this.salvas = dados && dados.salvas ? dados.salvas : 0;
    this.total = dados && dados.total ? dados.total : 0;
    this.nivel = dados && dados.nivel ? dados.nivel : 1;
    this.duracao = dados && dados.duracao ? dados.duracao : 0;
    this.tempoEsgotado = !!(dados && dados.motivo === 'tempo');
  }

  create() {
    desenharFundo(this);
    this.sound.play(this.vitoria ? 'vitoria' : 'derrota', { volume: 0.7 });
    const cor = this.vitoria ? 0x48bb78 : 0xf56565;
    const corTxt = this.vitoria ? '#68d391' : '#fc8181';

    painel(this, 140, 50, 520, 500, cor);
    this.add.text(400, 85, 'RELATÓRIO DE MISSÃO', { fontFamily: FONTE, fontSize: '18px', color: '#a0d8d0' }).setOrigin(0.5);
    this.add.rectangle(400, 140, 460, 60, cor, 0.18).setStrokeStyle(2, cor);
    this.add.text(400, 140, this.vitoria ? 'MISSÃO CONCLUÍDA' : (this.tempoEsgotado ? 'TEMPO ESGOTADO' : 'FALHA NA MISSÃO'), {
      fontFamily: FONTE, fontSize: '36px', color: corTxt, fontStyle: 'bold'
    }).setOrigin(0.5);

    const min = Math.floor(this.duracao / 60000);
    const seg = Math.floor((this.duracao % 60000) / 1000);
    const estat = [
      ['Pontuação final', `${this.pontuacao}`],
      ['Vítimas resgatadas', `${this.salvas} / ${this.total}`],
      ['Nível alcançado', `${this.nivel}`],
      ['Tempo total da missão', `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`]
    ];
    estat.forEach(([nome, valor], i) => {
      const y = 215 + i * 50;
      this.add.rectangle(400, y, 440, 40, 0x16394a, 0.7).setStrokeStyle(1, 0x4fd1c5, 0.4);
      this.add.text(185, y, nome, { fontFamily: FONTE, fontSize: '16px', color: '#cbd5e0' }).setOrigin(0, 0.5);
      this.add.text(615, y, valor, { fontFamily: FONTE, fontSize: '22px', color: '#ffffff', fontStyle: 'bold' })
        .setOrigin(1, 0.5);
    });

    // Reinicia sempre no Nível 1, com a pontuação a zero
    const reiniciar = () => this.scene.start('GameScene', { nivel: 1, pontuacao: 0, salvasTotal: 0 });
    botao(this, 400, 440, 320, 54, 'JOGAR NOVAMENTE', 0x2c7a7b, 0x38b2ac, reiniciar);
    botao(this, 400, 505, 320, 44, 'VOLTAR AO MENU', 0x2d3748, 0x4a5568, () => this.scene.start('MenuScene'));
    this.add.text(400, 472, '[ENTER]', { fontFamily: FONTE, fontSize: '11px', color: '#a0d8d0' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-ENTER', reiniciar);
  }
}

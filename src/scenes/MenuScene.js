/*
 * CENA: MENU INICIAL
 * Primeiro ecrã do jogo. Mostra o título, o painel de controlos, a legenda
 * das entidades (com as animações reais) e o botão JOGAR (ou tecla ENTER),
 * que inicia a GameScene no Nível 1. Os elementos visuais comuns vêm de ../ui.js.
 */

import { desenharFundo, painel, tecla, botao, FONTE } from '../ui.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    desenharFundo(this);

    // Cabeçalho
    painel(this, 40, 20, 720, 100);
    this.add.text(400, 56, 'CYBER-RESCUE', { fontFamily: FONTE, fontSize: '46px', color: '#4fd1c5', fontStyle: 'bold' })
      .setOrigin(0.5);
    this.add.text(400, 98, 'Unidade de Resgate Cooperativo Humano-IA — Viana do Castelo', {
      fontFamily: FONTE, fontSize: '14px', color: '#a0d8d0'
    }).setOrigin(0.5);

    this.criarControlos();
    this.criarLegenda();
    this.criarDesfile();

    const iniciar = () => this.scene.start('GameScene');
    botao(this, 400, 545, 240, 54, 'JOGAR  ▶', 0x2c7a7b, 0x38b2ac, iniciar);
    this.add.text(400, 582, 'ou prime ENTER', { fontFamily: FONTE, fontSize: '11px', color: '#718096' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-ENTER', iniciar);
  }

  criarControlos() {
    painel(this, 40, 140, 350, 240);
    this.add.text(60, 152, 'CONTROLOS', { fontFamily: FONTE, fontSize: '16px', color: '#4fd1c5', fontStyle: 'bold' });
    const linhas = [
      [['W', 'A', 'S', 'D'], 'Mover'],
      [['↑', '←', '↓', '→'], 'Mover (setas)'],
      [['E'], 'Resgatar / Apagar'],
      [['F'], 'Chamar drone'],
      [['M'], 'Som ligado/mudo'],
      [['ESC'], 'Abortar missão']
    ];
    linhas.forEach(([teclas, desc], i) => {
      const y = 182 + i * 31;
      let x = 60;
      teclas.forEach((t) => { x += tecla(this, x, y, t) + 4; });
      this.add.text(200, y + 12, desc, { fontFamily: FONTE, fontSize: '14px', color: '#e2e8f0' }).setOrigin(0, 0.5);
    });
  }

  criarLegenda() {
    painel(this, 410, 140, 350, 240);
    this.add.text(430, 152, 'LEGENDA', { fontFamily: FONTE, fontSize: '16px', color: '#4fd1c5', fontStyle: 'bold' });
    const itens = [
      ['socorrista', 'socorrista-andar', 'Socorrista', 'És tu: vês pouco sozinho'],
      ['drone', 'drone-voar', 'Drone Inteligente', 'Patrulha e partilha telemetria'],
      ['vitima', 'vitima-acenar', 'Vítima', 'Resgata-as com [E]'],
      ['fogo', 'fogo-arder', 'Foco de Incêndio', 'Causa dano; o drone apaga']
    ];
    itens.forEach(([textura, anim, nome, desc], i) => {
      const y = 205 + i * 45;
      this.add.rectangle(450, y, 38, 38, 0x16394a).setStrokeStyle(1, 0x4fd1c5, 0.6);
      this.add.sprite(450, y, textura).setScale(1.2).play(anim);
      this.add.text(482, y - 10, nome, { fontFamily: FONTE, fontSize: '14px', color: '#ffffff', fontStyle: 'bold' })
        .setOrigin(0, 0.5);
      this.add.text(482, y + 9, desc, { fontFamily: FONTE, fontSize: '11px', color: '#a0aec0' }).setOrigin(0, 0.5);
    });
  }

  // Socorrista a andar e drone a segui-lo, ao longo de uma "pista"
  criarDesfile() {
    const g = this.add.graphics();
    g.lineStyle(1, 0x4fd1c5, 0.35).lineBetween(60, 462, 740, 462);
    const socorrista = this.add.sprite(120, 440, 'socorrista').setScale(2).play('socorrista-andar');
    const drone = this.add.sprite(80, 410, 'drone').setScale(2).play('drone-voar');
    this.tweens.add({
      targets: socorrista, x: 680, duration: 4500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      onYoyo: () => socorrista.setFlipX(true), onRepeat: () => socorrista.setFlipX(false)
    });
    this.tweens.add({
      targets: drone, x: 640, duration: 4500, delay: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
    this.tweens.add({ targets: drone, y: 400, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

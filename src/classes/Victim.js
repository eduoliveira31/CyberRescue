/*
 * CLASSE: Victim
 * Pessoa a salvar. Fica parada a acenar; quando o socorrista está ao alcance
 * mostra "[E] Resgatar" e, ao ser resgatada, devolve os pontos e dispara os
 * efeitos visuais de resgate.
 */

import { explosao, textoFlutuante } from '../efeitos.js';

// === PARÂMETROS CONFIGURÁVEIS ===
const PONTOS_VITIMA = 100; // pontos atribuídos por cada vítima salva
// === FIM DOS PARÂMETROS ===

// Vítima a resgatar
export default class Victim extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'vitima', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.anims.play('vitima-acenar');

    this.pontos = PONTOS_VITIMA;
    this.etiqueta = scene.add.text(x, y - 24, 'VÍTIMA [E]', {
      fontFamily: 'monospace', fontSize: '11px', color: '#faf089'
    }).setOrigin(0.5).setDepth(5);
    // Indicador que aparece quando o socorrista está ao alcance
    this.indicador = scene.add.text(x, y - 40, '[E] Resgatar', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#2f855a', padding: { x: 4, y: 2 }
    }).setOrigin(0.5).setDepth(21).setVisible(false);
  }

  // Mostra/esconde o indicador "[E] Resgatar" com ligeiro flutuar
  mostrarIndicador(visivel) {
    this.indicador.setVisible(visivel);
    if (visivel) this.indicador.y = this.y - 40 + Math.sin(this.scene.time.now / 150) * 2;
  }

  // Devolve os pontos ganhos e remove a vítima do mapa
  resgatar() {
    const scene = this.scene;
    explosao(scene, this.x, this.y, [0x68d391, 0x48bb78, 0xfaf089, 0xf6e05e]);
    textoFlutuante(scene, this.x, this.y, `+${this.pontos} PTS`, '#68d391');
    const pontos = this.pontos;
    this.destroy();
    return pontos;
  }

  destroy(fromScene) {
    if (this.etiqueta) this.etiqueta.destroy();
    if (this.indicador) this.indicador.destroy();
    super.destroy(fromScene);
  }
}

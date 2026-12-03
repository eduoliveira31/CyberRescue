/*
 * CLASSE: HazardFire
 * Foco de incêndio: fere o socorrista por contacto (dano definido no nível),
 * emite fumo e faíscas e vai encolhendo à medida que o drone o apaga.
 * É também uma barreira sólida (corpo estático imóvel) que bloqueia o socorrista
 * até ser extinto, e, se ficar demasiado tempo aceso, alastra a um tile vizinho.
 */

import { particula } from '../efeitos.js';

// === PARÂMETROS CONFIGURÁVEIS ===
const ESCALA_BASE = 1.3;     // tamanho do sprite com o fogo na intensidade máxima
const INTENSIDADE_MAX = 100; // intensidade inicial (chega a 0 quando é apagado)
const RAIO_PERIGO = 20;      // raio de dano com intensidade máxima (px)
const TAMANHO_BLOQUEIO = 40; // lado do corpo sólido (px): igual a um tile, tapa um corredor de 1 tile
const TEMPO_PROPAGACAO = 22000; // ms que um fogo pode arder até alastrar a um tile vizinho
// (O dano causado é definido por nível em levels.js -> danoFogo)
// === FIM DOS PARÂMETROS ===

// Foco de incêndio (chamas animadas) que fere o jogador e pode ser extinto pelo drone
export default class HazardFire extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'fogo', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // Corpo estático (imóvel) com o tamanho de um tile, centrado no fogo. Não é
    // atualizado quando o sprite encolhe, por isso bloqueia até o fogo ser extinto
    this.body.setSize(TAMANHO_BLOQUEIO, TAMANHO_BLOQUEIO);
    this.body.position.set(x - TAMANHO_BLOQUEIO / 2, y - TAMANHO_BLOQUEIO / 2);
    this.body.updateCenter();
    this.setScale(ESCALA_BASE);
    this.anims.play('fogo-arder');

    this.intensidade = INTENSIDADE_MAX; // chega a 0 quando o fogo é apagado
    this.dano = 10;
    this.acumulador = 0;
    this.tempoAceso = 0; // ms desde que arde (ou desde a última propagação)
    // Indicador discreto que aparece quando o socorrista pode apagar este fogo com [E]
    this.indicador = scene.add.text(x, y - 46, '[E] Apagar', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffffff',
      backgroundColor: '#c05621', padding: { x: 3, y: 1 }
    }).setOrigin(0.5).setDepth(21).setVisible(false);
    this.etiqueta = scene.add.text(x, y - 32, 'FOGO', {
      fontFamily: 'monospace', fontSize: '11px', color: '#fbd38d'
    }).setOrigin(0.5).setDepth(5);
  }

  // Fumo escuro e faíscas laranja/amarelas a subir; menos partículas quanto mais fraco o fogo
  emitir(delta) {
    this.acumulador += delta;
    const intervalo = 90 / Math.max(0.3, this.intensidade / 100);
    if (this.acumulador < intervalo) return;
    this.acumulador = 0;
    const px = this.x + (Math.random() - 0.5) * 16;
    particula(this.scene, px, this.y - 6, {
      cor: 0x2d3748, raio: 4 + Math.random() * 3, vx: (Math.random() - 0.5) * 20, vy: -35 - Math.random() * 20,
      duracao: 1100, escalaFim: 2, alfa: 0.55, depth: 18
    });
    particula(this.scene, px, this.y - 4, {
      cor: Math.random() < 0.5 ? 0xed8936 : 0xfaf089, raio: 1.5 + Math.random(),
      vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 40, duracao: 600, escalaFim: 0.3, depth: 19
    });
  }

  // Mostra/esconde o indicador "[E] Apagar"
  mostrarIndicador(visivel) {
    this.indicador.setVisible(visivel);
  }

  // Conta o tempo aceso; devolve true quando chega a altura de alastrar (e reinicia a contagem)
  atualizarPropagacao(delta) {
    this.tempoAceso += delta;
    if (this.tempoAceso < TEMPO_PROPAGACAO) return false;
    this.tempoAceso = 0;
    return true;
  }

  // Reduz a intensidade; devolve true se o fogo ficou extinto
  apagar(quantidade) {
    this.intensidade -= quantidade;
    this.setScale(ESCALA_BASE * Math.max(0.2, this.intensidade / 100));
    if (this.intensidade <= 0) {
      this.destroy();
      return true;
    }
    return false;
  }

  // Raio de perigo (em píxeis) que diminui à medida que o fogo é apagado
  get raio() {
    return RAIO_PERIGO * Math.max(0.2, this.intensidade / 100);
  }

  destroy(fromScene) {
    if (this.etiqueta) this.etiqueta.destroy();
    if (this.indicador) this.indicador.destroy();
    super.destroy(fromScene);
  }
}

/*
 * CLASSE: Rescuer (jogador)
 * Sprite controlado pelo teclado. Gere movimento normalizado (sem andar mais
 * depressa na diagonal), animação de caminhada, oxigénio, saúde, dano com
 * invulnerabilidade temporária e o resgate de vítimas (tecla E).
 */

import { efeitoDano, textoFlutuante } from '../efeitos.js';

// === PARÂMETROS CONFIGURÁVEIS ===
const SAUDE_MAX = 100;        // saúde inicial/máxima do socorrista
const OXIGENIO_MAX = 100;     // oxigénio inicial/máximo
const VELOCIDADE = 200;       // velocidade de movimento (px/s)
const RAIO_RESGATE = 50;      // distância máxima para resgatar uma vítima (px)
const INVULNERAVEL_MS = 700;  // intervalo mínimo entre danos (ms)
const GASTO_OXIGENIO = 0.8;   // oxigénio perdido por segundo
const DANO_SEM_OXIGENIO = 3;  // saúde perdida por segundo sem oxigénio
// === FIM DOS PARÂMETROS ===

// Socorrista controlado pelo jogador (teclas WASD/setas; E resgata; F chama o drone)
export default class Rescuer extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'socorrista', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setSize(22, 26, true); // caixa de colisão mais pequena que o sprite
    this.body.setCollideWorldBounds(true);

    this.saude = SAUDE_MAX;
    this.oxigenio = OXIGENIO_MAX;
    this.velocidade = VELOCIDADE;
    this.raioResgate = RAIO_RESGATE;
    this.pedidoAjuda = false; // marcado quando o jogador prime F
    this.invulneravelAte = 0;

    this.cursores = scene.input.keyboard.createCursorKeys();
    this.teclas = scene.input.keyboard.addKeys('W,A,S,D,E,F');

    this.etiqueta = scene.add.text(x, y - 24, 'SOCORRISTA', {
      fontFamily: 'monospace', fontSize: '11px', color: '#bee3f8'
    }).setOrigin(0.5).setDepth(5);
  }

  // Atualização por frame; devolve nada, os pedidos ficam em flags/métodos
  atualizar(tempo, delta) {
    const esq = this.cursores.left.isDown || this.teclas.A.isDown;
    const dir = this.cursores.right.isDown || this.teclas.D.isDown;
    const cima = this.cursores.up.isDown || this.teclas.W.isDown;
    const baixo = this.cursores.down.isDown || this.teclas.S.isDown;

    // Vetor normalizado para não andar mais depressa na diagonal
    const direcao = new Phaser.Math.Vector2(
      (dir ? 1 : 0) - (esq ? 1 : 0),
      (baixo ? 1 : 0) - (cima ? 1 : 0)
    ).normalize().scale(this.velocidade);
    this.body.setVelocity(direcao.x, direcao.y);

    // Animação de caminhada em 8 direções: o sprite vira-se no eixo X (flipX),
    // inclina-se para o lado do movimento e "salta" ligeiramente em cada passo
    if (direcao.length() > 0) {
      this.anims.play('socorrista-andar', true);
      const nx = direcao.x / this.velocidade;
      const ny = direcao.y / this.velocidade;
      if (nx !== 0) this.setFlipX(nx < 0);
      const alvoAngulo = nx * 12 - (ny < 0 ? nx * 4 : 0);
      this.setAngle(Phaser.Math.Linear(this.angle, alvoAngulo, 0.3));
      this.setScale(1, 1 + Math.sin(tempo / 60) * 0.04); // balanço do passo
    } else {
      this.anims.stop();
      this.setFrame(0);
      this.setAngle(0);
      this.setScale(1);
    }

    // O oxigénio gasta-se devagar; sem oxigénio a saúde desce
    const segundos = delta / 1000;
    this.oxigenio = Math.max(0, this.oxigenio - GASTO_OXIGENIO * segundos);
    if (this.oxigenio <= 0) this.saude = Math.max(0, this.saude - DANO_SEM_OXIGENIO * segundos);

    if (Phaser.Input.Keyboard.JustDown(this.teclas.F)) this.pedidoAjuda = true;

    // Pisca enquanto está invulnerável após levar dano
    this.setAlpha(tempo < this.invulneravelAte ? 0.5 : 1);
    this.etiqueta.setPosition(this.x, this.y - 24);
  }

  // Tecla E: resgata a vítima mais próxima dentro do raio; devolve os pontos ganhos
  tentarResgatar(vitimas) {
    if (!Phaser.Input.Keyboard.JustDown(this.teclas.E)) return 0;
    let maisPerto = null;
    let melhorDist = this.raioResgate;
    vitimas.forEach((v) => {
      const d = Phaser.Math.Distance.Between(this.x, this.y, v.x, v.y);
      if (v.active && d <= melhorDist) {
        melhorDist = d;
        maisPerto = v;
      }
    });
    return maisPerto ? maisPerto.resgatar() : 0;
  }

  receberDano(quantidade, tempo) {
    if (tempo < this.invulneravelAte) return;
    this.saude = Math.max(0, this.saude - quantidade);
    this.invulneravelAte = tempo + INVULNERAVEL_MS;
    this.scene.sound.play('dano', { volume: 0.6 });
    efeitoDano(this.scene);
    textoFlutuante(this.scene, this.x, this.y - 10, `-${quantidade} HP`, '#fc8181');
  }

  // Recupera saúde (sem ultrapassar o máximo), por exemplo ao resgatar uma vítima
  curar(quantidade) {
    this.saude = Math.min(SAUDE_MAX, this.saude + quantidade);
  }

  estaMorto() {
    return this.saude <= 0;
  }

  destroy(fromScene) {
    if (this.etiqueta) this.etiqueta.destroy();
    super.destroy(fromScene);
  }
}

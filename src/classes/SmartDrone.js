/*
 * CLASSE: SmartDrone (autonomia partilhada)
 * O drone age sozinho através de uma Máquina de Estados Finitos (PATROL,
 * EXTINGUISH, ASSIST) mas colabora com o humano: o jogador pode chamá-lo (F) e
 * a sua telemetria alimenta o Fog of War e o minimapa.
 */

import { jato, textoFlutuante } from '../efeitos.js';

// === PARÂMETROS CONFIGURÁVEIS ===
const VELOCIDADE = 130;          // velocidade de voo do drone (px/s)
const RAIO_DETECAO = 260;        // PATROL -> EXTINGUISH: distância a que deteta fogos (px)
const RAIO_PROTECAO = 90;        // ASSIST: fogos a esta distância do jogador também são apagados (px)
const LIMITE_SAUDE_BAIXA = 40;   // PATROL/EXTINGUISH -> ASSIST: saúde abaixo disto chama o drone sozinho
const DURACAO_CHAMADA = 6000;    // duração do ASSIST depois de o jogador premir F (ms)
const VELOCIDADE_EXTINCAO = 40;  // intensidade de fogo removida por segundo
const DISTANCIA_EXTINCAO = 40;   // distância a que o drone pára para apagar o fogo (px)
const DISTANCIA_ASSIST = 50;     // distância a que o drone acompanha o jogador (px)
const RECARGA_OXIGENIO = 15;     // oxigénio dado ao jogador por segundo em ASSIST
const CURA_ASSIST = 4;           // saúde dada ao jogador por segundo em ASSIST
const PONTOS_FOGO = 25;          // pontos por cada fogo extinto pelo drone
const INTERVALO_SOM_EXTINTOR = 350; // ms entre sons do extintor
// === FIM DOS PARÂMETROS ===

// MÁQUINA DE ESTADOS FINITOS (FSM) do drone:
//   PATROL     - percorre os pontos de patrulha do nível (estado por defeito)
//   EXTINGUISH - voa até ao fogo detetado e apaga-o
//   ASSIST     - segue o jogador, recarrega-lhe oxigénio/saúde e apaga fogos junto dele
// Prioridade das transições: ASSIST > EXTINGUISH > PATROL
export const ESTADOS = {
  PATROL: 'PATROL',
  EXTINGUISH: 'EXTINGUISH',
  ASSIST: 'ASSIST'
};

// Cor aplicada ao sprite conforme o estado
const CORES = {
  PATROL: 0xffffff,
  EXTINGUISH: 0xffb27a,
  ASSIST: 0xc9a8ff
};

export default class SmartDrone extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y, pontosPatrulha) {
    super(scene, x, y, 'drone', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.anims.play('drone-voar');
    this.setDepth(10);
    this.proximoSomExtintor = 0;
    this.tempoAtual = 0;

    this.estado = ESTADOS.PATROL;
    this.pontosPatrulha = pontosPatrulha;
    this.indicePatrulha = 0;
    this.velocidade = VELOCIDADE;
    this.raioDeteccao = RAIO_DETECAO;     // distância a que deteta focos de incêndio
    this.raioProtecao = RAIO_PROTECAO;      // fogos próximos do jogador também são apagados
    this.limiteSaudeBaixa = LIMITE_SAUDE_BAIXA;  // abaixo disto o drone vai assistir sozinho
    this.duracaoChamada = DURACAO_CHAMADA;  // quanto tempo dura o ASSIST após tecla F
    this.assistAte = 0;
    this.alvoFogo = null;

    this.etiqueta = scene.add.text(x, y - 28, this.estado, {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff',
      backgroundColor: '#000000a0', padding: { x: 3, y: 1 }
    }).setOrigin(0.5).setDepth(15);
  }

  // Ciclo principal da FSM: 1) decidir o estado  2) executar o comportamento desse estado
  atualizar(tempo, delta, jogador, fogos) {
    this.tempoAtual = tempo;
    if (jogador.pedidoAjuda) {
      jogador.pedidoAjuda = false;
      this.assistAte = tempo + this.duracaoChamada;
    }

    this.mudarEstado(this.decidirEstado(tempo, jogador, fogos));

    switch (this.estado) {
      case ESTADOS.ASSIST:
        this.executarAssist(delta, jogador, fogos);
        break;
      case ESTADOS.EXTINGUISH:
        this.executarExtinguish(delta);
        break;
      default:
        this.executarPatrol();
    }

    this.etiqueta.setPosition(this.x, this.y - 28);
  }

  // Prioridade das transições: ASSIST > EXTINGUISH > PATROL
  decidirEstado(tempo, jogador, fogos) {
    if (tempo < this.assistAte || jogador.saude < this.limiteSaudeBaixa) {
      return ESTADOS.ASSIST;
    }
    this.alvoFogo = this.fogoMaisPerto(this, fogos, this.raioDeteccao);
    return this.alvoFogo ? ESTADOS.EXTINGUISH : ESTADOS.PATROL;
  }

  mudarEstado(novo) {
    if (novo === this.estado) return;
    this.estado = novo;
    this.setTint(CORES[novo]);
    this.etiqueta.setText(novo);
  }

  executarPatrol() {
    const alvo = this.pontosPatrulha[this.indicePatrulha];
    if (Phaser.Math.Distance.Between(this.x, this.y, alvo.x, alvo.y) < 8) {
      this.indicePatrulha = (this.indicePatrulha + 1) % this.pontosPatrulha.length;
    } else {
      this.irPara(alvo.x, alvo.y);
    }
  }

  executarExtinguish(delta) {
    const fogo = this.alvoFogo;
    if (!fogo || !fogo.active) return;
    if (Phaser.Math.Distance.Between(this.x, this.y, fogo.x, fogo.y) > DISTANCIA_EXTINCAO) {
      this.irPara(fogo.x, fogo.y);
    } else {
      this.body.setVelocity(0, 0);
      this.apagarFogo(fogo, VELOCIDADE_EXTINCAO * delta / 1000);
    }
  }

  // Acompanha o jogador, apaga fogos próximos e recarrega-lhe o oxigénio
  executarAssist(delta, jogador, fogos) {
    const segundos = delta / 1000;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, jogador.x, jogador.y);
    if (dist > DISTANCIA_ASSIST) {
      this.irPara(jogador.x, jogador.y);
    } else {
      this.body.setVelocity(0, 0);
      jogador.oxigenio = Math.min(100, jogador.oxigenio + RECARGA_OXIGENIO * segundos);
      jogador.saude = Math.min(100, jogador.saude + CURA_ASSIST * segundos);
    }
    const perigo = this.fogoMaisPerto(jogador, fogos, this.raioProtecao);
    if (perigo) {
      this.apagarFogo(perigo, VELOCIDADE_EXTINCAO * segundos);
    }
  }

  // Apaga o fogo com jato de espuma; dá pontos e texto flutuante quando fica extinto
  apagarFogo(fogo, quantidade) {
    const { x, y } = fogo;
    jato(this.scene, this.x, this.y + 6, x, y);
    this.tocarExtintor();
    if (fogo.apagar(quantidade)) {
      this.scene.pontuacao += PONTOS_FOGO;
      textoFlutuante(this.scene, x, y, `+${PONTOS_FOGO} PTS`, '#4fd1c5');
    }
  }

  // Som do extintor, repetido a cada 350 ms enquanto está a apagar
  tocarExtintor() {
    if (this.tempoAtual < this.proximoSomExtintor) return;
    this.scene.sound.play('extintor', { volume: 0.5 });
    this.proximoSomExtintor = this.tempoAtual + INTERVALO_SOM_EXTINTOR;
  }

  fogoMaisPerto(origem, fogos, raio) {
    let melhor = null;
    let melhorDist = raio;
    fogos.forEach((f) => {
      const d = Phaser.Math.Distance.Between(origem.x, origem.y, f.x, f.y);
      if (f.active && d <= melhorDist) {
        melhorDist = d;
        melhor = f;
      }
    });
    return melhor;
  }

  irPara(x, y) {
    this.scene.physics.moveTo(this, x, y, this.velocidade);
  }

  destroy(fromScene) {
    if (this.etiqueta) this.etiqueta.destroy();
    super.destroy(fromScene);
  }
}

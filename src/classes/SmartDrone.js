/*
 * CLASSE: SmartDrone (autonomia partilhada)
 * O drone age sozinho através de uma Máquina de Estados Finitos (PATROL,
 * EXTINGUISH, ASSIST, RECHARGING) mas colabora com o humano: o jogador pode chamá-lo (F) e
 * a sua telemetria alimenta o Fog of War e o minimapa.
 */

import { jato, textoFlutuante } from '../efeitos.js';

// === PARÂMETROS CONFIGURÁVEIS ===
const VELOCIDADE = 130;          // velocidade de voo do drone (px/s)
const RAIO_DETECAO = 60;         // PATROL -> EXTINGUISH: distância a que deteta fogos (px)
const RAIO_PROTECAO = 130;       // ASSIST: fogos a esta distância do jogador são apagados com prioridade (px)
const LIMITE_SAUDE_BAIXA = 40;   // PATROL/EXTINGUISH -> ASSIST: saúde abaixo disto chama o drone sozinho
const DURACAO_CHAMADA = 5000;    // duração MÁXIMA do ASSIST depois de o jogador premir F (ms)
const DISTANCIA_REGRESSO = 90;   // ASSIST termina quando o drone está a menos disto do jogador (px) e sem fogos
const COOLDOWN_AUTO_ASSIST = 10000; // ms até a saúde baixa voltar a chamar o ASSIST sozinha
const VELOCIDADE_EXTINCAO = 40;  // intensidade de fogo removida por segundo
const DISTANCIA_EXTINCAO = 40;   // distância a que o drone pára para apagar o fogo (px)
const DISTANCIA_ASSIST = 50;     // distância a que o drone acompanha o jogador (px)
const RECARGA_OXIGENIO = 15;     // oxigénio dado ao jogador por segundo em ASSIST
const CURA_ASSIST = 4;           // saúde dada ao jogador por segundo em ASSIST
const PONTOS_FOGO = 25;          // pontos por cada fogo extinto pelo drone
const INTERVALO_SOM_EXTINTOR = 350; // ms entre sons do extintor
// --- Bateria ---
const BATERIA_MAX = 100;         // bateria inicial/máxima (%)
const CONSUMO_EXTINCAO = 6;      // % consumida por segundo ao apagar um fogo
const CONSUMO_ASSIST = 3;        // % consumida por segundo em ASSIST (além da extinção)
const RECARGA_PATROL = 4;        // % recuperada por segundo em PATROL (lenta)
const DURACAO_RECARGA = 6000;    // ms em RECHARGING (imóvel até recuperar BATERIA_RETOMAR)
const BATERIA_RETOMAR = 40;      // % a atingir para sair de RECHARGING (recarga linear nos 6 s)
const FATOR_VISAO_RECARGA = 0.4; // fração do raio de telemetria durante RECHARGING
// === FIM DOS PARÂMETROS ===

// MÁQUINA DE ESTADOS FINITOS (FSM) do drone:
//   PATROL     - percorre os pontos de patrulha do nível (estado por defeito)
//   EXTINGUISH - voa até ao fogo detetado e apaga-o
//   ASSIST     - segue o jogador, recarrega-lhe oxigénio/saúde e apaga fogos junto dele
//   RECHARGING - bateria a 0%: fica imóvel, com visão reduzida, até chegar a 40%
// Prioridade das transições: RECHARGING > ASSIST > EXTINGUISH > PATROL
// (EXTINGUISH e ASSIST gastam bateria; PATROL recarrega-a lentamente)
export const ESTADOS = {
  PATROL: 'PATROL',
  EXTINGUISH: 'EXTINGUISH',
  ASSIST: 'ASSIST',
  RECHARGING: 'RECHARGING'
};

// Cor aplicada ao sprite conforme o estado
const CORES = {
  PATROL: 0xffffff,
  EXTINGUISH: 0xffb27a,
  ASSIST: 0xc9a8ff,
  RECHARGING: 0x718096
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
    this.proximaAutoAssist = 0;  // instante a partir do qual a saúde baixa pode chamar o ASSIST
    this.alvoFogo = null;
    this.bateria = BATERIA_MAX;  // percentagem de bateria (0 a 100)
    this.fatorVisao = 1;         // multiplicador do raio de telemetria (lido pelo FogOfWar)
    this.recargaAte = 0;         // instante em que acaba o período mínimo de RECHARGING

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
      if (this.estado === ESTADOS.RECHARGING) {
        textoFlutuante(this.scene, this.x, this.y - 20, 'SEM BATERIA', '#fc8181');
      } else if (this.estado === ESTADOS.ASSIST) {
        // F é um interruptor: com o drone já em ASSIST, dispensa-o e volta a PATROL
        this.assistAte = 0;
        this.proximaAutoAssist = tempo + COOLDOWN_AUTO_ASSIST;
        this.estado = ESTADOS.PATROL; // força a transição já neste frame
        this.fatorVisao = 1;
        this.setTint(CORES.PATROL);
        this.etiqueta.setText(ESTADOS.PATROL);
        textoFlutuante(this.scene, this.x, this.y - 20, 'Drone em Patrulha', '#4fd1c5');
      } else {
        this.assistAte = tempo + this.duracaoChamada;
      }
    }

    this.mudarEstado(this.decidirEstado(tempo, jogador, fogos));
    const segundos = delta / 1000;

    switch (this.estado) {
      case ESTADOS.RECHARGING:
        this.executarRecharging(segundos);
        break;
      case ESTADOS.ASSIST:
        this.bateria -= CONSUMO_ASSIST * segundos;
        this.executarAssist(delta, jogador, fogos);
        break;
      case ESTADOS.EXTINGUISH:
        this.executarExtinguish(delta);
        break;
      default:
        this.bateria = Math.min(BATERIA_MAX, this.bateria + RECARGA_PATROL * segundos);
        this.executarPatrol();
    }
    this.bateria = Phaser.Math.Clamp(this.bateria, 0, BATERIA_MAX);

    this.etiqueta.setPosition(this.x, this.y - 28);
  }

  // Prioridade das transições: RECHARGING > ASSIST > EXTINGUISH > PATROL
  // O ASSIST (F ou saúde baixa) dura no máximo DURACAO_CHAMADA e termina antes se o
  // drone já estiver perto do jogador e sem fogos no raio de proteção; ou se a
  // bateria esgotar (RECHARGING)
  decidirEstado(tempo, jogador, fogos) {
    if (this.estado === ESTADOS.RECHARGING) {
      // Só sai quando passou o tempo mínimo e a bateria chegou ao limiar
      if (tempo < this.recargaAte || this.bateria < BATERIA_RETOMAR) return ESTADOS.RECHARGING;
    } else if (this.bateria <= 0) {
      this.recargaAte = tempo + DURACAO_RECARGA;
      this.assistAte = 0; // a chamada pendente perde-se
      return ESTADOS.RECHARGING;
    }

    // Saúde baixa chama o ASSIST sozinha (com intervalo, para não reentrar logo após sair)
    if (this.estado !== ESTADOS.ASSIST && jogador.saude < this.limiteSaudeBaixa
        && tempo >= this.proximaAutoAssist) {
      this.assistAte = tempo + this.duracaoChamada;
      this.proximaAutoAssist = tempo + COOLDOWN_AUTO_ASSIST;
    }

    if (tempo < this.assistAte) {
      if (this.estado !== ESTADOS.ASSIST) return ESTADOS.ASSIST;
      // Já em ASSIST: sai se estiver perto do jogador e não houver fogos no raio
      const perto = Phaser.Math.Distance.Between(this.x, this.y, jogador.x, jogador.y) < DISTANCIA_REGRESSO;
      if (!(perto && !this.fogoMaisPerto(jogador, fogos, this.raioProtecao))) return ESTADOS.ASSIST;
    }
    this.assistAte = 0; // ASSIST terminado (tempo esgotado ou missão cumprida)
    this.alvoFogo = this.fogoMaisPerto(this, fogos, this.raioDeteccao);
    return this.alvoFogo ? ESTADOS.EXTINGUISH : ESTADOS.PATROL;
  }

  mudarEstado(novo) {
    if (novo === this.estado) return;
    this.estado = novo;
    this.fatorVisao = novo === ESTADOS.RECHARGING ? FATOR_VISAO_RECARGA : 1;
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

  // Imóvel a recuperar bateria de 0% a BATERIA_RETOMAR em DURACAO_RECARGA ms
  executarRecharging(segundos) {
    this.body.setVelocity(0, 0);
    this.bateria += (BATERIA_RETOMAR / (DURACAO_RECARGA / 1000)) * segundos;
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

  // Apaga com prioridade o fogo mais perto do jogador (raio de proteção); sem fogos,
  // acompanha o jogador. Junto dele recarrega-lhe o oxigénio e cura-o
  executarAssist(delta, jogador, fogos) {
    const segundos = delta / 1000;
    const perigo = this.fogoMaisPerto(jogador, fogos, this.raioProtecao);
    const dist = Phaser.Math.Distance.Between(this.x, this.y, jogador.x, jogador.y);

    if (perigo) {
      // Voa até ao fogo e apaga-o; o jogador continua a ser apoiado se estiver perto
      if (Phaser.Math.Distance.Between(this.x, this.y, perigo.x, perigo.y) > DISTANCIA_EXTINCAO) {
        this.irPara(perigo.x, perigo.y);
      } else {
        this.body.setVelocity(0, 0);
        this.apagarFogo(perigo, VELOCIDADE_EXTINCAO * segundos);
      }
    } else if (dist > DISTANCIA_ASSIST) {
      this.irPara(jogador.x, jogador.y);
    } else {
      this.body.setVelocity(0, 0);
    }

    if (dist <= DISTANCIA_ASSIST * 2) {
      jogador.oxigenio = Math.min(100, jogador.oxigenio + RECARGA_OXIGENIO * segundos);
      jogador.saude = Math.min(100, jogador.saude + CURA_ASSIST * segundos);
    }
  }

  // Apaga o fogo com jato de espuma; dá pontos e texto flutuante quando fica extinto
  apagarFogo(fogo, quantidade) {
    const { x, y } = fogo;
    jato(this.scene, this.x, this.y + 6, x, y);
    this.bateria -= CONSUMO_EXTINCAO * (quantidade / VELOCIDADE_EXTINCAO); // gasto proporcional ao tempo a apagar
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

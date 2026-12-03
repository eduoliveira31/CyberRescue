/*
 * CENA PRINCIPAL: GameScene
 * Constrói o nível atual a partir da grelha de levels.js e coordena todas as
 * entidades (Rescuer, SmartDrone, Victim, HazardFire), o nevoeiro (FogOfWar)
 * e o HUD. Trata ainda do dano do fogo, da pontuação, da passagem entre os
 * 2 níveis e do fim de jogo.
 */

import Rescuer from '../classes/Rescuer.js';
import SmartDrone from '../classes/SmartDrone.js';
import Victim from '../classes/Victim.js';
import HazardFire from '../classes/HazardFire.js';
import HUD from '../classes/HUD.js';
import FogOfWar from '../classes/FogOfWar.js';
import { NIVEIS, TAM_TILE, validarNivel } from '../data/levels.js';
import { explosao, textoFlutuante } from '../efeitos.js';

// === PARÂMETROS CONFIGURÁVEIS ===
// (O dano do fogo por contacto está em levels.js -> danoFogo; o intervalo entre
//  danos está em Rescuer.js -> INVULNERAVEL_MS; os pontos por vítima em Victim.js
//  e por fogo extinto em SmartDrone.js)
const RAIO_CONTACTO_JOGADOR = 14; // "raio" do socorrista para colidir com o fogo (px)
const DURACAO_AVISO_NIVEL = 2200; // tempo do aviso inicial do nível (ms)
const ATRASO_MUDANCA_NIVEL = 2300; // espera antes de passar ao nível seguinte (ms)
// (O tempo limite de cada nível está em levels.js -> tempoLimite)
const BONUS_TEMPO_VITIMA = 15;    // segundos acrescentados ao relógio por cada vítima resgatada
const CURA_VITIMA = 10;           // HP devolvidos ao socorrista por cada vítima resgatada
const MAX_FOGOS = 8;              // máximo de fogos em simultâneo no mapa (limita a propagação)
const DISTANCIA_MIN_SPAWN_JOGADOR = 60; // um fogo novo nunca nasce mais perto do jogador que isto (px)
// === FIM DOS PARÂMETROS ===

// Converte [coluna, linha] no centro do tile em píxeis
const centro = ([c, l]) => ({ x: c * TAM_TILE + TAM_TILE / 2, y: l * TAM_TILE + TAM_TILE / 2 });

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  // Dados recebidos entre níveis: nível atual, pontuação e vítimas salvas acumuladas
  init(dados) {
    this.indiceNivel = dados && dados.nivel ? dados.nivel - 1 : 0;
    this.pontuacao = dados && dados.pontuacao ? dados.pontuacao : 0;
    this.salvasAnteriores = dados && dados.salvasTotal ? dados.salvasTotal : 0;
    this.inicioMissao = dados && dados.inicioMissao ? dados.inicioMissao : Date.now();
  }

  // Constrói o nível: mapa, paredes, entidades, nevoeiro e HUD (ordem = camadas)
  create() {
    this.nivel = NIVEIS[this.indiceNivel];
    this.terminado = false;
    this.salvasNivel = 0;
    this.totalGlobal = NIVEIS.reduce((soma, n) => soma + n.vitimas.length, 0);

    this.desenharMapa();
    this.construirParedes();

    this.vitimas = this.nivel.vitimas.map((p) => {
      const { x, y } = centro(p);
      return new Victim(this, x, y);
    });
    this.totalNivel = this.vitimas.length;
    // Fogos: barreiras sólidas, agrupadas para o collider com o socorrista
    validarNivel(this.nivel).forEach((erro) => console.warn(`Nível ${this.nivel.id}: ${erro}`));
    this.grupoFogos = this.physics.add.staticGroup();
    this.fogos = this.nivel.fogos.map((p) => this.criarFogo(centro(p).x, centro(p).y));
    this.tempoRestante = this.nivel.tempoLimite; // segundos de missão

    // O jogador começa cada nível com a saúde e o oxigénio cheios
    const inicio = centro(this.nivel.jogador);
    this.jogador = new Rescuer(this, inicio.x, inicio.y);
    this.physics.add.collider(this.jogador, this.paredes);
    // Os fogos bloqueiam o socorrista; o drone voa e não tem collider com eles
    this.physics.add.collider(this.jogador, this.grupoFogos);

    // O drone voa, por isso não colide com as paredes
    const posDrone = centro(this.nivel.drone);
    this.drone = new SmartDrone(this, posDrone.x, posDrone.y,
      this.nivel.patrulha.map((p) => new Phaser.Math.Vector2(centro(p).x, centro(p).y)));

    // Nevoeiro (profundidade 50/51) por cima do mapa e abaixo do HUD (100+)
    this.nevoeiro = new FogOfWar(this, 800, 600, 50);
    this.hud = new HUD(this, this.nivel, TAM_TILE);
    this.input.keyboard.once('keydown-ESC', () => this.terminar(false));

    // Som ambiente em loop, parado ao sair da cena
    this.ambiente = this.sound.add('ambiente', { loop: true, volume: 0.35 });
    this.ambiente.play();
    this.events.once('shutdown', () => this.ambiente.stop());

    this.mostrarAviso(`Nível ${this.nivel.id}: ${this.nivel.nome}`, DURACAO_AVISO_NIVEL);
  }

  // Cria um foco de incêndio sólido (dano por contacto definido no nível)
  criarFogo(x, y) {
    const fogo = new HazardFire(this, x, y);
    fogo.dano = this.nivel.danoFogo;
    this.grupoFogos.add(fogo);
    return fogo;
  }

  // PROPAGAÇÃO: faz nascer um novo fogo num tile de chão livre adjacente ao de origem.
  // Respeita MAX_FOGOS e nunca escolhe paredes, tiles com fogo ou vítima, nem perto do jogador
  propagarFogo(origem) {
    if (this.fogos.length >= MAX_FOGOS) return;
    const c0 = Math.floor(origem.x / TAM_TILE);
    const l0 = Math.floor(origem.y / TAM_TILE);
    const tileDe = (e) => [Math.floor(e.x / TAM_TILE), Math.floor(e.y / TAM_TILE)];
    const livres = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dl]) => [c0 + dc, l0 + dl]).filter(([c, l]) => {
      if (!this.nivel.mapa[l] || this.nivel.mapa[l][c] !== '.') return false;
      const { x, y } = centro([c, l]);
      if (Phaser.Math.Distance.Between(x, y, this.jogador.x, this.jogador.y) < DISTANCIA_MIN_SPAWN_JOGADOR) return false;
      const ocupado = (e) => { const [ce, le] = tileDe(e); return ce === c && le === l; };
      return !this.fogos.some(ocupado) && !this.vitimas.some(ocupado);
    });
    if (livres.length === 0) return;
    const { x, y } = centro(Phaser.Utils.Array.GetRandom(livres));
    this.fogos.push(this.criarFogo(x, y));
    explosao(this, x, y, [0xed8936, 0xf56565, 0xfaf089], 14);
    textoFlutuante(this, x, y - 14, 'FOGO ALASTRA!', '#ed8936');
  }

  // Desenha o chão e as paredes do nível com os tiles pixel-art (32x32 ampliados para 40x40)
  desenharMapa() {
    const textura = `tiles_n${this.nivel.id}`;
    this.nivel.mapa.forEach((linha, l) => {
      [...linha].forEach((celula, c) => {
        const alternativo = (c * 7 + l * 13) % 3 === 0 ? 1 : 0;
        const frame = (celula === '#' ? 2 : 0) + alternativo;
        this.add.image(c * TAM_TILE + TAM_TILE / 2, l * TAM_TILE + TAM_TILE / 2, textura, frame)
          .setDisplaySize(TAM_TILE, TAM_TILE);
      });
    });
  }

  // Cria as paredes agrupando tiles consecutivos de cada linha num só retângulo
  construirParedes() {
    this.paredes = this.physics.add.staticGroup();
    this.nivel.mapa.forEach((linha, l) => {
      let c = 0;
      while (c < linha.length) {
        if (linha[c] !== '#') { c++; continue; }
        let fim = c;
        while (fim < linha.length && linha[fim] === '#') fim++;
        const largura = (fim - c) * TAM_TILE;
        // Corpo de colisão invisível; o aspeto vem dos tiles desenhados em desenharMapa()
        const parede = this.add.rectangle(
          c * TAM_TILE + largura / 2, l * TAM_TILE + TAM_TILE / 2, largura, TAM_TILE
        ).setVisible(false);
        this.physics.add.existing(parede, true);
        this.paredes.add(parede);
        c = fim;
      }
    });
  }

  // Mensagem temporária ao centro do ecrã (acima do nevoeiro e do HUD)
  mostrarAviso(texto, duracao) {
    const aviso = this.add.text(400, 300, texto, {
      fontFamily: 'monospace', fontSize: '26px', color: '#ffffff', align: 'center',
      backgroundColor: '#000000cc', padding: { x: 16, y: 10 }
    }).setOrigin(0.5).setDepth(200);
    this.tweens.add({
      targets: aviso, alpha: 0, delay: duracao, duration: 500, onComplete: () => aviso.destroy()
    });
    return aviso;
  }

  // Ciclo principal (a cada frame): entradas -> drone -> nevoeiro -> resgates -> dano -> HUD
  update(tempo, delta) {
    if (this.terminado) return;

    this.jogador.atualizar(tempo, delta);
    this.drone.atualizar(tempo, delta, this.jogador, this.fogos);

    // FUSÃO SENSORIAL: o que o socorrista vê = a sua visão + a telemetria do drone
    // Fusão sensorial: visão do socorrista + telemetria do drone
    this.nevoeiro.atualizar(this.jogador, this.drone);

    // Tecla E: resgatar a vítima mais perto ou apagar à mão o fogo adjacente
    const { pontos: pontosResgate, fogoAlvo } = this.jogador.acaoE(tempo, delta, this.vitimas, this.fogos);
    if (pontosResgate > 0) {
      this.sound.play('resgate', { volume: 0.7 });
      // Recompensa por vítima: mais tempo no relógio e um pouco de saúde
      this.tempoRestante += BONUS_TEMPO_VITIMA;
      this.jogador.curar(CURA_VITIMA);
      textoFlutuante(this, this.jogador.x, this.jogador.y - 30, `+${BONUS_TEMPO_VITIMA}s  +${CURA_VITIMA} HP`, '#4fd1c5');
    }
    this.pontuacao += pontosResgate;
    this.tempoRestante = Math.max(0, this.tempoRestante - delta / 1000);
    this.vitimas = this.vitimas.filter((v) => v.active);
    this.fogos = this.fogos.filter((f) => f.active);
    this.salvasNivel = this.totalNivel - this.vitimas.length;

    // Propagação: cada fogo que arde demasiado tempo alastra a um tile vizinho
    [...this.fogos].forEach((f) => { if (f.atualizarPropagacao(delta)) this.propagarFogo(f); });

    // Partículas dos fogos e indicador "[E] Resgatar" das vítimas ao alcance
    this.fogos.forEach((f) => { f.emitir(delta); f.mostrarIndicador(f === fogoAlvo); });
    this.vitimas.forEach((v) => {
      v.mostrarIndicador(Phaser.Math.Distance.Between(this.jogador.x, this.jogador.y, v.x, v.y) <= this.jogador.raioResgate);
    });

    // Dano ao tocar num foco de incêndio
    this.fogos.forEach((fogo) => {
      const dist = Phaser.Math.Distance.Between(this.jogador.x, this.jogador.y, fogo.x, fogo.y);
      if (dist < RAIO_CONTACTO_JOGADOR + fogo.raio) this.jogador.receberDano(fogo.dano, tempo);
    });

    this.hud.atualizar({
      pontos: this.pontuacao,
      salvas: this.salvasNivel,
      restantes: this.vitimas.length,
      saude: this.jogador.saude,
      oxigenio: this.jogador.oxigenio,
      estadoDrone: this.drone.estado,
      bateria: this.drone.bateria,
      tempo: this.tempoRestante,
      nivel: `N${this.nivel.id} ${this.nivel.nomeCurto}`
    });

    this.hud.atualizarMinimapa(tempo, this.jogador, this.drone, this.vitimas, this.fogos,
      this.nevoeiro.raioSocorrista, this.nevoeiro.raioDrone);

    if (this.jogador.estaMorto()) this.terminar(false);
    else if (this.tempoRestante <= 0 && this.vitimas.length > 0) this.terminar(false, 'tempo');
    else if (this.vitimas.length === 0) this.concluirNivel();
  }

  // Todas as vítimas salvas: avança de nível ou termina com vitória
  concluirNivel() {
    if (this.indiceNivel + 1 >= NIVEIS.length) {
      this.terminar(true);
      return;
    }
    this.terminado = true;
    this.jogador.body.setVelocity(0, 0);
    this.drone.body.setVelocity(0, 0);
    this.sound.play('nivel', { volume: 0.7 });
    this.mostrarAviso(`Setor Limpo!\nA avançar para o Nível ${this.nivel.id + 1}...`, 1800);
    this.time.delayedCall(ATRASO_MUDANCA_NIVEL, () => {
      this.scene.restart({
        nivel: this.nivel.id + 1,
        pontuacao: this.pontuacao,
        salvasTotal: this.salvasAnteriores + this.salvasNivel,
        inicioMissao: this.inicioMissao
      });
    });
  }

  terminar(vitoria, motivo) {
    if (this.terminado) return;
    this.terminado = true;
    this.scene.start('GameOverScene', {
      vitoria,
      motivo,
      pontuacao: this.pontuacao,
      salvas: this.salvasAnteriores + this.salvasNivel,
      total: this.totalGlobal,
      nivel: this.nivel.id,
      duracao: Date.now() - this.inicioMissao
    });
  }
}

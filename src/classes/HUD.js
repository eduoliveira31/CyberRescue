/*
 * CLASSE: HUD
 * Interface durante o jogo: barra superior (saúde, oxigénio, vítimas, pontos,
 * local, estado do drone, som), barra inferior de atalhos e o minimapa/radar
 * com a telemetria partilhada pelo drone. Fica acima do nevoeiro (depth >= 100).
 */

const COR_ESTADO = {
  PATROL: '#4fd1c5',
  EXTINGUISH: '#ed8936',
  ASSIST: '#b794f4',
  RECHARGING: '#fc8181'
};

// === PARÂMETROS CONFIGURÁVEIS ===
const MM_ESCALA = 6; // minimapa: píxeis por tile (canto inferior direito)
const SAUDE_CRITICA = 0.3; // abaixo desta fração a barra pulsa e surge o aviso
const LOCAL_LARGURA_MAX = 144; // largura máxima do nome do local no HUD (px)
const TEMPO_CRITICO = 15;  // segundos abaixo dos quais o relógio fica vermelho a pulsar
// === FIM DOS PARÂMETROS ===


export default class HUD {
  constructor(scene, nivel, tamTile) {
    this.cena = scene;
    const rot = { fontFamily: 'monospace', fontSize: '10px', color: '#7fb8b0' };
    const val = { fontFamily: 'monospace', fontSize: '15px', color: '#ffffff', fontStyle: 'bold' };

    // Barra superior tática
    const fundo = scene.add.graphics().setDepth(100);
    fundo.fillStyle(0x07121a, 0.88).fillRect(0, 0, 800, 44);
    fundo.lineStyle(2, 0x4fd1c5, 0.9).lineBetween(0, 44, 800, 44);
    fundo.lineStyle(1, 0x4fd1c5, 0.3);
    [160, 226, 290, 350, 510, 604, 716].forEach((x) => fundo.lineBetween(x, 6, x, 38));

    // Bloco 1: saúde (barra com gradiente) e oxigénio
    scene.add.text(10, 3, 'SAÚDE', rot).setDepth(101);
    this.textoSaude = scene.add.text(150, 3, '', { ...rot, color: '#ffffff' }).setOrigin(1, 0).setDepth(101);
    this.barras = scene.add.graphics().setDepth(101);

    // Bloco 2: vítimas com ícone
    scene.add.text(170, 3, 'VÍTIMAS', rot).setDepth(101);
    scene.add.sprite(181, 28, 'vitima', 0).setScale(0.6).setDepth(101);
    this.textoVitimas = scene.add.text(198, 17, '', val).setDepth(101);

    // Bloco 3: pontuação
    scene.add.text(236, 3, 'PONTOS', rot).setDepth(101);
    this.textoPontos = scene.add.text(236, 17, '', val).setDepth(101);

    // Bloco 4: tempo restante da missão (fica vermelho e a pulsar nos últimos segundos)
    scene.add.text(300, 3, 'TEMPO', rot).setDepth(101);
    this.textoTempo = scene.add.text(300, 17, '', val).setDepth(101);

    // Bloco 5: local / nível
    // Etiqueta com o setor (ex.: "LOCAL · SETOR A") e o nome completo por baixo;
    // o tamanho da letra reduz-se se o nome não couber (ver ajustarLocal)
    scene.add.text(360, 3, nivel.setor ? `LOCAL · ${nivel.setor}` : 'LOCAL', rot).setDepth(101);
    this.textoNivel = scene.add.text(360, 20, '', { ...val, fontSize: '10px', color: '#faf089' }).setDepth(101);
    this.localAnterior = null;

    // Bloco 6: bateria do drone (barra + percentagem)
    scene.add.text(520, 3, 'BATERIA', rot).setDepth(101);
    this.textoBateria = scene.add.text(594, 3, '', { ...rot, color: '#ffffff' }).setOrigin(1, 0).setDepth(101);
    this.barraBateria = scene.add.graphics().setDepth(101);

    // Bloco 7: badge do estado do drone
    scene.add.text(614, 3, 'DRONE', rot).setDepth(101);
    this.badge = scene.add.graphics().setDepth(101);
    this.textoDrone = scene.add.text(663, 25, '', { ...val, fontSize: '12px', color: '#07121a' })
      .setOrigin(0.5).setDepth(102);
    this.estadoAnterior = null;
    // Aviso discreto de saúde crítica
    this.avisoCritico = scene.add.text(400, 54, '⚠ SAÚDE CRÍTICA', {
      fontFamily: 'monospace', fontSize: '13px', color: '#fc8181', fontStyle: 'bold',
      backgroundColor: '#000000a0', padding: { x: 6, y: 2 }
    }).setOrigin(0.5).setDepth(101).setVisible(false);

    // Botão de som (clicável ou tecla M)
    this.textoSom = scene.add.text(758, 22, '', { ...val, fontSize: '12px' })
      .setOrigin(0.5).setDepth(101).setInteractive({ useHandCursor: true });
    this.textoSom.on('pointerdown', () => this.alternarSom());
    scene.input.keyboard.on('keydown-M', () => this.alternarSom());
    this.mostrarEstadoSom();

    // Barra inferior com atalhos
    const baixo = scene.add.graphics().setDepth(100);
    baixo.fillStyle(0x07121a, 0.8).fillRect(0, 582, 800, 18);
    baixo.lineStyle(1, 0x4fd1c5, 0.5).lineBetween(0, 582, 800, 582);
    scene.add.text(400, 591, 'E: Resgatar / Apagar   |   F: Chamar Drone   |   M: Mute   |   ESC: Abortar', {
      fontFamily: 'monospace', fontSize: '11px', color: '#8fb5b0'
    }).setOrigin(0.5).setDepth(101);

    this.criarMinimapa(scene, nivel, tamTile);
  }

  // Escreve o nome do local e reduz a letra até caber inteiro no bloco LOCAL (sem cortes)
  ajustarLocal(texto) {
    if (texto === this.localAnterior) return;
    this.localAnterior = texto;
    let tamanho = 10;
    this.textoNivel.setFontSize(`${tamanho}px`).setText(texto);
    while (this.textoNivel.width > LOCAL_LARGURA_MAX && tamanho > 7) {
      tamanho -= 0.5;
      this.textoNivel.setFontSize(`${tamanho}px`);
    }
  }

  // Silencia ou ativa todo o som do Phaser
  alternarSom() {
    this.cena.sound.mute = !this.cena.sound.mute;
    this.mostrarEstadoSom();
  }

  mostrarEstadoSom() {
    const ligado = !this.cena.sound.mute;
    this.textoSom.setText(ligado ? '♪ SOM [ON]' : '♪ SOM [OFF]')
      .setColor(ligado ? '#68d391' : '#fc8181');
  }

  // Barra horizontal com fundo e preenchimento
  desenharBarra(x, y, l, a, frac, cor) {
    this.barras.fillStyle(0x1a2b33, 1).fillRect(x, y, l, a);
    this.barras.fillStyle(cor, 1).fillRect(x, y, Math.max(0, l * frac), a);
    this.barras.lineStyle(1, 0x4fd1c5, 0.5).strokeRect(x, y, l, a);
  }

  // MINIMAPA: radar com a telemetria partilhada pelo drone (sempre acima do nevoeiro)
  criarMinimapa(scene, nivel, tamTile) {
    this.mmMapa = nivel.mapa;
    this.mmTile = tamTile;
    this.mmCols = nivel.mapa[0].length;
    this.mmLinhas = nivel.mapa.length;
    this.mmX = 800 - this.mmCols * MM_ESCALA - 8;
    this.mmY = 582 - this.mmLinhas * MM_ESCALA - 8; // acima da barra inferior
    this.mmDescoberto = new Set();   // tiles já revelados
    this.mmVitimas = new Set();      // vítimas detetadas pelo drone
    this.mmFogos = new Set();        // fogos detetados pelo drone
    this.mmGfx = scene.add.graphics().setDepth(110);
    this.mmTitulo = scene.add.text(this.mmX, this.mmY - 12, 'RADAR DRONE', {
      fontFamily: 'monospace', fontSize: '10px', color: '#4fd1c5'
    }).setDepth(110);
  }

  // Cada frame: marca tiles descobertos, as deteções do drone e redesenha
  // Atualiza descobertas, deteções do drone e redesenha o minimapa
  atualizarMinimapa(tempo, jogador, drone, vitimas, fogos, raioJogador, raioDrone) {
    const T = this.mmTile;
    // Marca como descobertos os tiles vistos pelo socorrista ou pela telemetria do drone
    [[jogador, raioJogador], [drone, raioDrone]].forEach(([e, r]) => {
      const c0 = Math.max(0, Math.floor((e.x - r) / T));
      const c1 = Math.min(this.mmCols - 1, Math.floor((e.x + r) / T));
      const l0 = Math.max(0, Math.floor((e.y - r) / T));
      const l1 = Math.min(this.mmLinhas - 1, Math.floor((e.y + r) / T));
      for (let l = l0; l <= l1; l++) {
        for (let c = c0; c <= c1; c++) {
          const dx = c * T + T / 2 - e.x;
          const dy = l * T + T / 2 - e.y;
          if (dx * dx + dy * dy <= r * r) this.mmDescoberto.add(l * this.mmCols + c);
        }
      }
    });
    // O drone "deteta e marca" alvos que passem dentro do seu raio de telemetria
    vitimas.forEach((v) => {
      if (Phaser.Math.Distance.Between(drone.x, drone.y, v.x, v.y) <= raioDrone) this.mmVitimas.add(v);
    });
    fogos.forEach((f) => {
      if (Phaser.Math.Distance.Between(drone.x, drone.y, f.x, f.y) <= raioDrone) this.mmFogos.add(f);
    });

    const g = this.mmGfx;
    const E = MM_ESCALA;
    const k = E / T;
    g.clear();
    g.fillStyle(0x000000, 0.55).fillRect(this.mmX - 2, this.mmY - 2, this.mmCols * E + 4, this.mmLinhas * E + 4);
    g.lineStyle(1, 0x4fd1c5, 0.8).strokeRect(this.mmX - 2, this.mmY - 2, this.mmCols * E + 4, this.mmLinhas * E + 4);
    this.mmDescoberto.forEach((id) => {
      const c = id % this.mmCols;
      const l = Math.floor(id / this.mmCols);
      const parede = this.mmMapa[l][c] === '#';
      g.fillStyle(parede ? 0x8a94a6 : 0x1f3a3a, parede ? 0.9 : 0.6)
        .fillRect(this.mmX + c * E, this.mmY + l * E, E, E);
    });

    const pulso = 0.5 + 0.5 * Math.sin(tempo / 180);
    this.mmFogos.forEach((f) => {
      if (!f.active) { this.mmFogos.delete(f); return; }
      g.fillStyle(0xf56565, 0.6 + 0.4 * pulso).fillCircle(this.mmX + f.x * k, this.mmY + f.y * k, 2 + pulso * 1.5);
    });
    this.mmVitimas.forEach((v) => {
      if (!v.active) { this.mmVitimas.delete(v); return; }
      const px = this.mmX + v.x * k;
      const py = this.mmY + v.y * k;
      g.lineStyle(1, 0xfaf089, 1 - pulso).strokeCircle(px, py, 3 + pulso * 4);
      g.fillStyle(0xfaf089, 1).fillCircle(px, py, 2.5);
    });
    g.fillStyle(0x4fd1c5, 1).fillCircle(this.mmX + drone.x * k, this.mmY + drone.y * k, 2.5);
    g.fillStyle(0x63b3ed, 1).fillCircle(this.mmX + jogador.x * k, this.mmY + jogador.y * k, 3);
  }

  atualizar({ pontos, salvas, restantes, saude, oxigenio, estadoDrone, nivel, bateria = 100, tempo = 0 }) {
    // Gradiente verde -> amarelo -> vermelho consoante a vida
    const f = Phaser.Math.Clamp(saude / 100, 0, 1);
    const [de, para, t] = f > 0.5 ? [0xecc94b, 0x48bb78, (f - 0.5) * 2] : [0xf56565, 0xecc94b, f * 2];
    const m = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(de), Phaser.Display.Color.ValueToColor(para), 100, t * 100);
    if (!this.barras || !this.textoVitimas || !this.textoPontos || !this.textoNivel || !this.textoDrone || !this.textoTempo) return;
    this.barras.clear();
    const critico = f < SAUDE_CRITICA;
    const pulso = 0.5 + 0.5 * Math.sin(this.cena.time.now / 120);
    const corBarra = critico
      ? Phaser.Display.Color.GetColor(150 + 105 * pulso, 20, 20) // pulsa a vermelho
      : Phaser.Display.Color.GetColor(m.r, m.g, m.b);
    this.desenharBarra(10, 16, 140, 10, f, corBarra);
    this.avisoCritico.setVisible(critico).setAlpha(0.5 + 0.5 * pulso);
    this.desenharBarra(10, 31, 140, 5, Phaser.Math.Clamp(oxigenio / 100, 0, 1), 0x63b3ed);
    this.textoSaude.setText(`${Math.ceil(saude)}  O2 ${Math.ceil(oxigenio)}`);

    this.textoVitimas.setText(`${salvas}/${salvas + restantes}`);
    this.textoPontos.setText(`${pontos}`);
    this.ajustarLocal(nivel || '');

    // Tempo restante em mm:ss; abaixo de TEMPO_CRITICO segundos pulsa a vermelho
    const seg = Math.ceil(tempo);
    this.textoTempo.setText(`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`)
      .setColor(seg <= TEMPO_CRITICO ? '#fc8181' : '#ffffff')
      .setAlpha(seg <= TEMPO_CRITICO ? 0.6 + 0.4 * pulso : 1);

    // Bateria do drone: verde-água > 40%, laranja > 15%, vermelha (a pulsar) abaixo disso
    const fb = Phaser.Math.Clamp(bateria / 100, 0, 1);
    const recarregar = estadoDrone === 'RECHARGING';
    const corBat = recarregar ? Phaser.Display.Color.GetColor(150 + 105 * pulso, 40, 40)
      : (fb > 0.4 ? 0x4fd1c5 : (fb > 0.15 ? 0xed8936 : 0xf56565));
    this.barraBateria.clear();
    this.barraBateria.fillStyle(0x1a2b33, 1).fillRect(520, 17, 74, 10);
    this.barraBateria.fillStyle(corBat, 1).fillRect(520, 17, 74 * fb, 10);
    this.barraBateria.lineStyle(1, 0x4fd1c5, 0.5).strokeRect(520, 17, 74, 10);
    this.textoBateria.setText(`${Math.round(bateria)}%`);

    if (estadoDrone !== this.estadoAnterior) {
      this.estadoAnterior = estadoDrone;
      const cor = Phaser.Display.Color.HexStringToColor(COR_ESTADO[estadoDrone] || '#ffffff').color;
      this.badge.clear().fillStyle(cor, 1).fillRoundedRect(614, 15, 98, 20, 5);
      this.textoDrone.setText(`[${estadoDrone}]`);
    }
  }
}

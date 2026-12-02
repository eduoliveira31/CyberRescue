/*
 * UTILITÁRIOS DE INTERFACE
 * Fundo tático, painéis, teclas e botões partilhados pelas cenas de menu e fim.
 */

// Utilitários visuais partilhados pelo menu, HUD e ecrã final (estética de terminal tático)
export const CIANO = 0x4fd1c5;
export const FONTE = 'monospace';

// Fundo escuro com grelha subtil estilo radar/blueprint
export function desenharFundo(cena) {
  const g = cena.add.graphics();
  g.fillStyle(0x07121a, 1).fillRect(0, 0, 800, 600);
  g.lineStyle(1, CIANO, 0.07);
  for (let x = 0; x <= 800; x += 40) g.lineBetween(x, 0, x, 600);
  for (let y = 0; y <= 600; y += 40) g.lineBetween(0, y, 800, y);
  g.lineStyle(1, CIANO, 0.15);
  for (let x = 0; x <= 800; x += 200) g.lineBetween(x, 0, x, 600);
  for (let y = 0; y <= 600; y += 200) g.lineBetween(0, y, 800, y);
  // Círculos de radar ao centro
  g.lineStyle(1, CIANO, 0.08);
  [100, 200, 300].forEach((r) => g.strokeCircle(400, 300, r));
  return g;
}

// Painel semitransparente com borda ciano
export function painel(cena, x, y, l, a, cor = CIANO) {
  const g = cena.add.graphics();
  g.fillStyle(0x0a1f2b, 0.82).fillRoundedRect(x, y, l, a, 8);
  g.lineStyle(2, cor, 0.9).strokeRoundedRect(x, y, l, a, 8);
  return g;
}

// Tecla destacada (keycap); devolve a largura ocupada
export function tecla(cena, x, y, texto) {
  const t = cena.add.text(0, 0, texto, { fontFamily: FONTE, fontSize: '13px', color: '#e6fffa', fontStyle: 'bold' });
  const l = Math.max(26, t.width + 14);
  const g = cena.add.graphics();
  g.fillStyle(0x16394a, 1).fillRoundedRect(x, y, l, 24, 5);
  g.lineStyle(1, CIANO, 1).strokeRoundedRect(x, y, l, 24, 5);
  t.setPosition(x + l / 2, y + 12).setOrigin(0.5).setDepth(1);
  return l;
}

// Botão com hover (cor + escala)
export function botao(cena, x, y, l, a, texto, corBase, corHover, aoClicar) {
  const r = cena.add.rectangle(0, 0, l, a, corBase).setStrokeStyle(2, 0xffffff, 0.8);
  const t = cena.add.text(0, 0, texto, { fontFamily: FONTE, fontSize: '22px', color: '#ffffff', fontStyle: 'bold' })
    .setOrigin(0.5);
  const c = cena.add.container(x, y, [r, t]).setSize(l, a).setInteractive({ useHandCursor: true });
  c.on('pointerover', () => { r.setFillStyle(corHover); cena.tweens.add({ targets: c, scale: 1.07, duration: 90 }); });
  c.on('pointerout', () => { r.setFillStyle(corBase); cena.tweens.add({ targets: c, scale: 1, duration: 90 }); });
  c.on('pointerdown', aoClicar);
  return c;
}

/*
 * EFEITOS VISUAIS
 * Partículas, textos flutuantes e vinheta de dano usados pelas entidades.
 */

// Efeitos visuais leves: partículas feitas com círculos + tweens, textos flutuantes e vinheta de dano

// Uma partícula que se desloca, encolhe/cresce e desvanece
export function particula(cena, x, y, { cor, raio = 3, vx = 0, vy = 0, duracao = 600, escalaFim = 0.2, depth = 19, alfa = 1 }) {
  const p = cena.add.circle(x, y, raio, cor, alfa).setDepth(depth);
  cena.tweens.add({
    targets: p, x: x + vx * duracao / 1000, y: y + vy * duracao / 1000,
    alpha: 0, scale: escalaFim, duration: duracao, onComplete: () => p.destroy()
  });
}

// Explosão circular de partículas
export function explosao(cena, x, y, cores, quantidade = 22) {
  for (let i = 0; i < quantidade; i++) {
    const ang = (i / quantidade) * Math.PI * 2 + Math.random() * 0.3;
    const vel = 50 + Math.random() * 80;
    particula(cena, x, y, {
      cor: Phaser.Utils.Array.GetRandom(cores), raio: 2 + Math.random() * 2.5,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, duracao: 500 + Math.random() * 300, depth: 21
    });
  }
}

// Jato de espuma/água de (x0,y0) para (x1,y1)
export function jato(cena, x0, y0, x1, y1) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 0; i < 3; i++) {
    const a = ang + (Math.random() - 0.5) * 0.35;
    const vel = 160 + Math.random() * 60;
    particula(cena, x0, y0, {
      cor: Phaser.Utils.Array.GetRandom([0xffffff, 0x4fd1c5, 0x90cdf4, 0xe6fffa]),
      raio: 2 + Math.random() * 2, vx: Math.cos(a) * vel, vy: Math.sin(a) * vel,
      duracao: 350, escalaFim: 1.4, depth: 21
    });
  }
}

// Texto que sobe e desvanece
export function textoFlutuante(cena, x, y, texto, cor = '#68d391') {
  const t = cena.add.text(x, y - 14, texto, {
    fontFamily: 'monospace', fontSize: '16px', color: cor, fontStyle: 'bold', stroke: '#000000', strokeThickness: 3
  }).setOrigin(0.5).setDepth(120);
  cena.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
}

// Vinheta vermelha nos cantos do ecrã + abanão subtil da câmara
export function efeitoDano(cena) {
  const g = cena.add.graphics().setDepth(150).setScrollFactor(0);
  for (let i = 0; i < 10; i++) {
    g.lineStyle(8, 0xff0000, 0.32 - i * 0.03);
    g.strokeRect(i * 8 + 4, i * 8 + 4, 800 - i * 16 - 8, 600 - i * 16 - 8);
  }
  cena.tweens.add({ targets: g, alpha: 0, duration: 450, onComplete: () => g.destroy() });
  cena.cameras.main.shake(150, 0.004);
}

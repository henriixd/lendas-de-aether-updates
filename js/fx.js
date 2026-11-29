// Efeitos visuais trazidos da V2 (Godot): corte em meia-lua, clarão de acerto, impacto mágico,
// círculo mágico, golpe no chão e mini explosão do Soulshot. Usam as imagens de assets/fx.
// Obs.: o tint das partículas não aparece no modo ?canvas (só no WebGL, que é o normal).

const FX_KEYS = ['glow', 'flare', 'ring', 'ring_sharp', 'smoke1', 'smoke2', 'smoke3', 'spark', 'shard', 'twinkle', 'magic_circle'];

const FX = {
  load(scene) {
    for (const k of FX_KEYS) scene.load.image('fx2_' + k, `assets/fx/${k}.png`);
  },
  ok(scene) { return scene.textures.exists('fx2_glow'); },

  // imagem que aparece crescendo e some (anel, clarão, estrela de luz)
  pop(scene, x, y, key, tint, s0, s1, dur, o = {}) {
    if (!FX.ok(scene)) return null;
    const im = scene.add.image(x, y, 'fx2_' + key).setTint(tint).setScale(s0 * (o.sx || 1), s0 * (o.sy || 1))
      .setAlpha(o.alpha ?? 1).setDepth(o.depth ?? 29);
    if (o.add !== false) im.setBlendMode('ADD');
    if (o.rot) im.setRotation(Math.random() * Math.PI * 2);
    scene.tweens.add({ targets: im, scaleX: s1 * (o.sx || 1), scaleY: s1 * (o.sy || 1), alpha: 0, duration: dur,
      delay: o.delay || 0, ease: o.ease || 'Quad.out', onComplete: () => im.destroy() });
    return im;
  },

  // explosão de partículas. ang/spread em graus (0 = para a direita, -90 = para cima)
  burst(scene, x, y, key, tint, n, life, vmin, vmax, smin, smax, o = {}) {
    if (!FX.ok(scene) || n <= 0) return;
    const ang = o.ang ?? 0, spread = o.spread ?? 180;
    const em = scene.add.particles(x, y, 'fx2_' + key, {
      speed: { min: vmin, max: vmax }, angle: { min: ang - spread, max: ang + spread },
      scale: { start: smax, end: smin * (o.end ?? 0.4) }, alpha: { start: o.alpha ?? 1, end: 0 },
      lifespan: { min: life * 600, max: life * 1000 }, gravityY: o.gravity || 0, tint,
      blendMode: o.add === false ? 'NORMAL' : 'ADD', rotate: o.spin ? { min: 0, max: 360 } : 0,
      emitting: false,
    }).setDepth(o.depth ?? 30);
    if (o.align) em.particleRotate = 0; // faíscas alinhadas são tratadas abaixo
    em.explode(n);
    scene.time.delayedCall(life * 1000 + 80, () => em.destroy());
  },

  // faíscas esticadas na direção em que voam
  sparks(scene, x, y, tint, n, vmin = 250, vmax = 650, o = {}) {
    if (!FX.ok(scene)) return;
    for (let i = 0; i < n; i++) {
      const a = Phaser.Math.DegToRad((o.ang ?? 0) + Phaser.Math.Between(-(o.spread ?? 180), o.spread ?? 180));
      const v = Phaser.Math.Between(vmin, vmax), s = Phaser.Math.FloatBetween(0.05, 0.12);
      const sp = scene.add.image(x, y, 'fx2_spark').setTint(tint).setBlendMode('ADD').setDepth(31)
        .setScale(s * 0.6, s * 1.6).setRotation(a + Math.PI / 2);
      scene.tweens.add({ targets: sp, x: x + Math.cos(a) * v * 0.28, y: y + Math.sin(a) * v * 0.28 + (o.gravity ? 30 : 0),
        alpha: 0, scaleY: s * 0.3, duration: Phaser.Math.Between(200, 320), ease: 'Quad.out', onComplete: () => sp.destroy() });
    }
  },

  // brilho de luz (simula a luz da V2)
  light(scene, x, y, tint, a = 0.6, size = 2.2, dur = 220) {
    return FX.pop(scene, x, y, 'glow', tint, size * 0.8, size, dur, { alpha: a, depth: 24 });
  },

  // clarão no ponto do acerto
  hitFlash(scene, x, y, tint = 0xfff0c0, k = 1) {
    FX.pop(scene, x, y, 'flare', 0xffffff, 0.1 * k, 0.42 * k, 130, { rot: true, alpha: 0.6 });
    FX.pop(scene, x, y, 'glow', tint, 0.25 * k, 0.7 * k, 170, { alpha: 0.45 });
    FX.sparks(scene, x, y, tint, Math.round(5 * k), 260, 620);
    FX.light(scene, x, y, tint, 0.22 * k, 1.5 * k, 150);
  },

  // impacto de magia: estrela de luz, anel nítido, brilho, faíscas e fumaça
  magicImpact(scene, x, y, tint, big = false) {
    const k = big ? 1.6 : 1;
    FX.pop(scene, x, y, 'flare', 0xffffff, 0.12 * k, 0.6 * k, 160, { rot: true, alpha: 0.6 });
    FX.pop(scene, x, y, 'ring_sharp', tint, 0.08 * k, 0.75 * k, 300, { alpha: 0.9 });
    FX.pop(scene, x, y, 'glow', tint, 0.35 * k, 1.1 * k, 240, { alpha: 0.5 });
    FX.sparks(scene, x, y, tint, Math.round(8 * k), 280, 700);
    FX.burst(scene, x, y, 'twinkle', tint, Math.round(6 * k), 0.45, 40, 160, 0.04, 0.09);
    FX.burst(scene, x, y, 'smoke' + Phaser.Math.Between(1, 3), 0x6a6070, Math.round(3 * k), 0.7, 20, 80, 0.2, 0.35, { add: false, alpha: 0.4, end: 1.6, spin: true });
    FX.light(scene, x, y, tint, 0.55 * k, 2.4 * k, 260);
  },

  // círculo mágico girando (mão do Mago, Nova Gélida)
  magicCircle(scene, x, y, tint, size = 0.35, dur = 500, o = {}) {
    if (!FX.ok(scene)) return null;
    const c = scene.add.image(x, y, 'fx2_magic_circle').setTint(tint).setBlendMode('ADD').setDepth(o.depth ?? 27)
      .setScale(size * 0.3 * (o.sx || 1), size * 0.3 * (o.sy || 1)).setAlpha(0.95);
    scene.tweens.add({ targets: c, scaleX: size * (o.sx || 1), scaleY: size * (o.sy || 1), duration: dur * 0.35, ease: 'Back.out' });
    scene.tweens.add({ targets: c, rotation: (o.spin ?? 2.4) * (dur / 1000), duration: dur });
    scene.tweens.add({ targets: c, alpha: 0, duration: dur * 0.4, delay: dur * 0.6, onComplete: () => c.destroy() });
    return c;
  },

  // corte da espada: meia-lua cheia (sólida perto da lâmina, afinando no fim) + borda de luz + faíscas
  // a0/a1: ângulos em radianos (0 = frente, -π/2 = cima), espelhados pelo lado (face)
  bladeArc(scene, cx, cy, r, a0, a1, face, heavy = false, tint = 0xffe6b0) {
    const N = 26, thick = r * (heavy ? 0.75 : 0.6);
    const outer = [], inner = [], al = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), a = Phaser.Math.Linear(a0, a1, t);
      const dx = Math.cos(a) * face, dy = Math.sin(a);
      const w = thick * Math.pow(t, 0.6) * Math.pow(1 - t, 0.22) * 1.25;
      outer.push({ x: dx * r * 1.06, y: dy * r * 1.06 });
      inner.push({ x: dx * (r * 1.06 - w), y: dy * (r * 1.06 - w) });
      al.push(Math.pow(t, 0.7));
    }
    const solid = scene.add.graphics({ x: cx, y: cy }).setDepth(25);
    const glow = scene.add.graphics({ x: cx, y: cy }).setDepth(25).setBlendMode('ADD').setScale(1.04);
    for (let i = 0; i < N - 1; i++) {
      const pts = [outer[i], outer[i + 1], inner[i + 1], inner[i]];
      solid.fillStyle(0xfff6e6, 0.9 * al[i]).fillPoints(pts, true);
      glow.fillStyle(tint, 0.3 * al[i]).fillPoints(pts, true);
    }
    const edge = scene.add.graphics({ x: cx, y: cy }).setDepth(26).setBlendMode('ADD');
    for (let i = Math.floor(N * 0.3); i < N - 1; i++) {
      edge.lineStyle((heavy ? 3.5 : 2.5) * (i < N - 3 ? 1 : 0.5), 0xffffff, 0.9 * al[i]);
      edge.lineBetween(outer[i].x, outer[i].y, outer[i + 1].x, outer[i + 1].y);
    }
    for (const g of [solid, glow, edge]) {
      scene.tweens.add({ targets: g, alpha: 0, duration: 180, delay: 90, onComplete: () => g.destroy() });
      scene.tweens.add({ targets: g, rotation: 0.12 * face, duration: 260 });
    }
    for (let i = 0; i < 5; i++) {
      const a = Phaser.Math.Linear(a0, a1, Phaser.Math.FloatBetween(0.5, 1));
      FX.burst(scene, cx + Math.cos(a) * r * face, cy + Math.sin(a) * r, 'twinkle', tint, 1, 0.3, 20, 80, 0.035, 0.07);
    }
    FX.light(scene, cx + face * r * 0.6, cy, tint, heavy ? 0.5 : 0.4, 2.0, 180);
  },

  // golpe pesado no chão: rachadura, poeira correndo pelo chão, pedrinhas
  groundSlam(scene, x, y, face) {
    if (!FX.ok(scene)) return;
    for (const side of [-1, 1]) {
      const g = scene.add.graphics().setDepth(16).lineStyle(3, 0x261a0e, 0.85);
      let px = x, py = y - 2;
      g.beginPath(); g.moveTo(px, py);
      for (let i = 0; i < 6; i++) { px += side * Phaser.Math.Between(14, 26); g.lineTo(px, y - 2 + Phaser.Math.Between(-3, 3)); }
      g.strokePath();
      scene.tweens.add({ targets: g, alpha: 0, delay: 600, duration: 600, onComplete: () => g.destroy() });
      FX.burst(scene, x + side * 10, y - 8, 'smoke' + Phaser.Math.Between(1, 3), 0xd1bd94, 6, 0.8, 200, 420, 0.14, 0.26,
        { ang: side > 0 ? -7 : 187, spread: 12, add: false, alpha: 0.55, end: 2, spin: true });
    }
    FX.burst(scene, x, y - 8, 'shard', 0x735c42, 9, 0.7, 250, 520, 0.05, 0.1, { ang: face > 0 ? -70 : -110, spread: 50, gravity: 1500, add: false, spin: true });
    FX.pop(scene, x, y - 10, 'ring_sharp', 0xffd98c, 0.1, 1.4, 340, { sy: 0.25, alpha: 0.6 });
    FX.light(scene, x, y - 30, 0xffcc80, 0.5, 2.6, 300);
  },

  // mini explosão da flecha com Soulshot
  soulBurst(scene, x, y) {
    FX.pop(scene, x, y, 'flare', 0xffffff, 0.08, 0.5, 150, { rot: true, alpha: 0.65 });
    FX.pop(scene, x, y, 'glow', 0xffb35a, 0.2, 0.8, 240, { alpha: 0.45 });
    FX.pop(scene, x, y, 'ring_sharp', 0x8cccff, 0.05, 0.55, 250, { alpha: 0.85 });
    FX.sparks(scene, x, y, 0xffd98c, 12, 260, 620);
    FX.burst(scene, x, y, 'smoke' + Phaser.Math.Between(1, 3), 0x807370, 4, 0.7, 30, 110, 0.18, 0.32, { add: false, alpha: 0.45, end: 1.8, spin: true });
    FX.light(scene, x, y, 0xffc070, 0.55, 2.6, 250);
  },
};

// Masmorra (modo sobrevivência, nível 6+): ondas de monstros vindo dos DOIS lados.
// Cada nível de Masmorra tem monstros mais fortes, em maior quantidade e recompensas melhores.
// A última onda traz um chefe. Morrer no meio paga uma parte pelas ondas vencidas.

const DUNGEON_LEVELS = 30;
const DUNGEON_MIN_LVL = 6;

// configuração de um nível de Masmorra
function dungeonLevel(L) {
  const gphase = 6 + 2 * L;                                    // força dos monstros (mesma conta das fases)
  const ai = Math.min(AREAS.length - 1, Math.floor((gphase - 1) / 10));
  const area = AREAS[ai];
  const waves = L < 10 ? 5 : L < 20 ? 6 : 7;
  // monstros da área (os que aparecem nas fases dela) + o chefe da fase 5 (ou o final, a cada 5 níveis)
  const types = [...new Set(PHASES[area.id].flatMap(ph => ph.screens.flat()))];
  const boss = PHASES[area.id][L % 5 === 0 ? 9 : 4].boss;
  const perWave = (w) => Math.min(10, 2 + Math.floor(L / 4) + w);   // w = 1..waves
  const rw = phaseRewards(Math.min(10, gphase - (area.tier || 0)), area.id);
  return {
    L, gphase, area, waves, types, boss, perWave,
    recLvl: Math.max(DUNGEON_MIN_LVL, Math.min(60, Math.round(gphase * 0.85))),
    total: Array.from({ length: waves }, (_, i) => perWave(i + 1)).reduce((a, b) => a + b, 0),
    gold: 200 + 90 * L + Math.round(rw.gold * 1.5),
    xp: Math.round(rw.xp * 1.6),
    rarity: 0.04 + L * 0.006,                                  // chance melhor de raro/épico
  };
}
function dungeonData(c) {
  if (!c.dungeon) c.dungeon = { best: 0, runs: 0, bestWave: {} };
  return c.dungeon;
}

// ======================================================== tela da Masmorra
class DungeonScene extends Phaser.Scene {
  constructor() { super('Dungeon'); }
  init(data) { this.sel = data && data.L; }
  create() {
    Music.play('town');
    this.cameras.main.fadeIn(220);
    const c = this.c = Save.cur(); if (!c) return this.scene.start('CharSelect');
    const d = dungeonData(c);
    if (!this.sel) this.sel = Math.min(DUNGEON_LEVELS, d.best + 1);
    this.add.image(W / 2, H / 2, 'swamp').setDisplaySize(W + 10, H + 6).setTint(0x8a7a9a);
    this.add.rectangle(W / 2, H / 2, W, H, 0x07060a, 0.62);
    txt(this, W / 2, 40, 'Masmorra', 46, '#f2c766', { origin: 0.5, title: true }).setStroke('#3a2208', 7);
    txt(this, W / 2, 80, 'Sobreviva às ondas de monstros que vêm dos dois lados', 18, COL.dim, { origin: 0.5 });
    // ---------- níveis
    ui(this, 30, 104, 'frame_big', 760, 540);
    for (let i = 0; i < DUNGEON_LEVELS; i++) {
      const L = i + 1, col = i % 6, row = Math.floor(i / 6);
      const x = 112 + col * 120, y = 166 + row * 100;
      const cleared = L <= d.best, open = L <= d.best + 1, sel = L === this.sel;
      const key = cleared ? (L % 5 === 0 ? 'medal_gold' : 'medal_bronze') : open ? 'medal_green_big' : 'medal_lock';
      if (sel) { const g = this.add.image(x, y, 'fx_glow').setTint(0xffe08a).setScale(1.25).setAlpha(0.55); this.tweens.add({ targets: g, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 }); }
      const m = uiImg(this, x, y, key, sel ? 84 : 72);
      if (open) txt(this, x, y + 1, L % 5 === 0 ? '☠' : String(L), L % 5 === 0 ? 34 : 30, '#f6e7c1', { origin: 0.5, title: L % 5 !== 0 });
      if (open) {
        m.setInteractive({ useHandCursor: true }).on('pointerdown', () => { Sfx.click(); this.scene.restart({ L }); });
      } else {
        m.setInteractive().on('pointerdown', () => toast(this, `Vença o nível ${L - 1} primeiro`, COL.red));
      }
      if ((d.bestWave[L] || 0) > 0 && !cleared) txt(this, x, y + 46, `onda ${d.bestWave[L]}`, 13, '#ffb36b', { origin: 0.5 });
    }
    // ---------- detalhes do nível escolhido
    const D = dungeonLevel(this.sel);
    ui(this, 810, 104, 'panel_header', 440, 540);
    txt(this, 1030, 146, `Nível ${D.L}${D.L % 5 === 0 ? ' — Chefe Final' : ''}`, 32, '#f3e2b8', { origin: 0.5, title: true });
    txt(this, 1030, 182, `Recomendado: nível ${D.recLvl}   •   Você: ${c.level}`, 17, c.level >= D.recLvl ? '#7dff6a' : '#ffb36b', { origin: 0.5 });
    const names = D.types.map(t => MONSTERS[t].name);
    const lines = [
      [`${D.waves} ondas  •  ${D.total} monstros`, COL.text],
      [`${names.slice(0, 2).join(', ')}${names.length > 2 ? ' e outros' : ''}`, COL.dim],
      [`Última onda: ${D.boss.name}`, '#ffb3b3'],
      [`Cenário: ${D.area.name}`, COL.dim],
    ];
    lines.forEach(([s, col], i) => txt(this, 840, 214 + i * 30, s, 17, col));
    txt(this, 840, 344, 'Recompensas', 20, COL.goldTxt, { title: true });
    const first = D.L > d.best;
    [
      [`+${D.xp} EXP   •   +${D.gold} ouro`, COL.text],
      ['1 equipamento (mais chance de raro)', COL.dim],
      ['Pergaminho + Soulshots ou Poção', COL.dim],
      [first ? `1ª vitória: +${GEM_REWARDS.dungeon} 💎` : 'Já vencido: dá para repetir', first ? '#9fe3ff' : COL.dim],
    ].forEach(([s, col], i) => txt(this, 840, 378 + i * 28, s, 17, col));
    txt(this, 1030, 518, 'Entre as ondas: +15% de vida • até 3 poções', 15, COL.dim, { origin: 0.5 });
    button(this, 1030, 590, 300, 70, 'ENTRAR', () => fadeTo(this, 'DungeonBattle', { L: D.L }), { size: 30, title: true, skin: 'btn_buy_long' });
    txt(this, 410, 672, `Melhor: nível ${d.best}   •   Tentativas: ${d.runs}`, 17, COL.dim, { origin: 0.5 });
    button(this, 110, H - 40, 160, 52, '‹ Vila', () => fadeTo(this, 'Hub'), { size: 22, skin: 'btn_dark3' });
    screenFrame(this);
  }
}

// ======================================================== combate da Masmorra (ondas)
class DungeonBattleScene extends BattleScene {
  constructor() { super('DungeonBattle'); }
  init(data) {
    this.D = dungeonLevel(data.L || 1);
    this.areaId = this.D.area.id;
    this.phase = this.D.gphase - (this.D.area.tier || 0);   // força dos monstros (usada no spawnMonster)
    this.wave = 0; this.queue = []; this.spawnT = 0; this.cleared = 0; this.dungeon = true;
    this.hudTitle = `Masmorra • Nível ${this.D.L}`;
  }
  create() {
    super.create();
    // uma arena só: o herói começa no meio e os monstros vêm dos dois lados
    this.segments = [{ list: [] }];
    const p = this.p; p.x = SEG / 2; p.spr.x = p.x; this.camTarget.x = p.x;
    this.cameras.main.centerOn(p.x, H / 2);
    dungeonData(this.ch).runs++; Save.write();
    this.waveTxt = this.hud(txt(this, W / 2, 62, '', 22, '#f3e2b8', { origin: 0.5, title: true }));
  }
  // no lugar do trecho da fase: começa a 1ª onda
  spawnSegment() {
    if (this.wave) return;
    this.time.delayedCall(1600, () => this.nextWave());
  }
  banner(title, sub, color, hold) {
    if (!this.wave && /Fase/.test(title)) return super.banner(`Masmorra — Nível ${this.D.L}`, `${this.D.waves} ondas • sobreviva!`, '#f2c766', hold);
    return super.banner(title, sub, color, hold);
  }
  nextWave() {
    if (this.state !== 'play') return;
    this.wave++;
    const D = this.D, n = D.perWave(this.wave), last = this.wave === D.waves;
    const list = [];
    for (let i = 0; i < (last ? n - 1 : n); i++) list.push(Phaser.Utils.Array.GetRandom(D.types));
    // os monstros entram alternando os lados, aos poucos (no máximo 6 vivos ao mesmo tempo)
    this.queue = list.map((t, i) => ({ type: t, side: i % 2 ? -1 : 1 }));
    if (last) this.queue.splice(Math.min(2, this.queue.length), 0, { type: D.boss.type, side: Math.random() < 0.5 ? -1 : 1, boss: D.boss });
    this.spawnT = 0.2;
    this.waveTxt.setText(`Onda ${this.wave}/${D.waves}`);
    if (last) { Music.play('boss'); super.banner(`ÚLTIMA ONDA`, `${D.boss.name} chegou!`, '#ff6b6b'); }
    else super.banner(`Onda ${this.wave}`, `${n} monstros • dos dois lados!`, '#f2c766', 900);
    Sfx.play('warn', 0.7);
  }
  update(time, delta) {
    super.update(time, delta);
    if (this.state !== 'play' || !this.queue.length) return;
    this.spawnT -= delta / 1000;
    const alive = this.monsters.filter(m => m.hp > 0).length;
    if (this.spawnT <= 0 && alive < 6) {
      const q = this.queue.shift();
      const x = Phaser.Math.Clamp(this.p.x + q.side * Phaser.Math.Between(540, 640), 90, SEG - 90);
      this.spawnMonster(q.type, x, q.boss || null);
      const m = this.monsters[this.monsters.length - 1];
      m.look = -q.side; m.state = 'enter';
      this.spawnT = q.boss ? 1.2 : 0.65;
      this.dust(x, 5);
    }
  }
  // todos os monstros vivos morreram
  segmentCleared() {
    if (this.state !== 'play') return;
    if (this.queue.length) return; // ainda tem monstro para entrar nesta onda
    this.cleared = this.wave;
    const d = dungeonData(this.ch); d.bestWave[this.D.L] = Math.max(d.bestWave[this.D.L] || 0, this.wave);
    if (this.wave >= this.D.waves) return this.victory();
    // pausa entre ondas: recupera 15% da vida
    const p = this.p, heal = Math.round(p.maxHp * 0.15);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    this.floatText(p.x, p.y - 200, `+${heal}`, '#7dff6a', 28);
    Sfx.play('levelup', 0.5, 0);
    super.banner(`Onda ${this.wave} vencida!`, 'Prepare-se…', '#7dff6a', 900);
    this.time.delayedCall(2600, () => this.nextWave());
  }
  nextSegment() {}
  // monstros da Masmorra: 20% mais vida e 15% mais dano que na Aventura
  spawnMonster(type, x, boss, opt) {
    super.spawnMonster(type, x, boss, opt);
    const m = this.monsters[this.monsters.length - 1];
    m.hp = m.max = Math.round(m.max * 1.2); m.dmg = Math.round(m.dmg * 1.15);
  }
  // ---------- recompensas
  rewards(full) {
    const c = this.ch, D = this.D, d = dungeonData(c);
    const k = full ? 1 : 0.25 * (this.cleared / D.waves); // morreu: 25% pelo que venceu
    const gold = Math.round(D.gold * k), xpBase = Math.round(D.xp * k);
    const xpBuff = full && c.buffs && c.buffs.xp2 > 0;
    if (xpBuff) c.buffs.xp2--;
    const xp = xpBase * (xpBuff ? 2 : 1);
    const lvlBefore = c.level, ups = addXp(c, xp);
    c.gold += gold;
    const first = full && D.L > d.best;
    if (full && D.L > d.best) d.best = D.L;
    const gemJobs = [];
    if (first) gemJobs.push(Wallet.earn('dungeon', D.L));
    for (let lv = lvlBefore + 1; lv <= c.level; lv++) gemJobs.push(Wallet.earn('level', lv));
    const got = [];
    if (full) {
      const pool = Object.keys(ITEMS).filter(id => ITEMS[id].slot !== 'pergaminho' && ITEMS[id].slot !== 'consumivel' &&
        (D.area.id === 'forest' ? ITEMS[id].drop === true : ITEMS[id].drop === D.area.id));
      const own = pool.filter(id => ITEMS[id].type === this.k.gearType);
      const drops = [];
      if (pool.length) { const id = Phaser.Utils.Array.GetRandom(own.length && Math.random() < 0.6 ? own : pool); drops.push([id, rollRarity(D.rarity)]); }
      drops.push(['s_enchant', 'comum']);
      if (D.L >= 15 && Math.random() < 0.2 + D.L * 0.01) drops.push(['s_blessed', 'comum']);
      for (const [id, r] of drops) if (c.bag.length < bagCap(c)) { const it = Save.makeItem(id, r); c.bag.push(it); got.push(it); }
      // consumíveis: Soulshots ou Poção
      if (Math.random() < 0.5) { const q = 40 + D.L * 4; addItem(c, 'c_soulshot', { qty: q }); got.push({ id: 'c_soulshot', qty: q }); }
      else { addItem(c, 'c_potion', 1); got.push({ id: 'c_potion', qty: 1 }); }
    }
    Save.write();
    return { gold, xp, xpBuff, ups, lvlBefore, got, first, gemsP: Promise.all(gemJobs).then(a => a.reduce((n, v) => n + (v || 0), 0)) };
  }
  victory() {
    this.state = 'ended';
    this.hideControls(); Music.stop(500); this.clearHazards();
    const r = this.rewards(true), c = this.ch, D = this.D;
    Sfx.win();
    if (r.ups) this.time.delayedCall(900, () => Sfx.play('levelup', 0.8, 0));
    this.time.delayedCall(700, () => this.endPanel(true, r));
  }
  defeat() {
    // derrota: o personagem cai (mesma animação da Aventura), mas o painel é o da Masmorra
    this.queue = [];
    const tm = this.time, orig = tm.delayedCall;
    const r = this.rewards(false);
    tm.delayedCall = function (ms, fn, a, ctx) { return orig.call(tm, ms, ms === 800 ? () => this.scene.endPanel(false, r) : fn, a, ctx); };
    try { super.defeat(); } finally { tm.delayedCall = orig; }
  }
  endPanel(win, r) {
    const L = (o) => this.hud(o), D = this.D, c = this.ch;
    L(this.add.rectangle(W / 2, H / 2, W, H, win ? 0x000000 : 0x200000, 0.6));
    L(panel(this, W / 2 - 340, 80, 680, 540, 0.95));
    L(txt(this, W / 2, 122, win ? 'MASMORRA VENCIDA!' : 'VOCÊ CAIU NA MASMORRA', 40, win ? COL.goldTxt : COL.red, { origin: 0.5, title: true }));
    L(txt(this, W / 2, 166, `Nível ${D.L} • ondas vencidas ${this.cleared}/${D.waves}`, 20, COL.dim, { origin: 0.5 }));
    let y = 220;
    L(txt(this, W / 2, y, `+${r.xp} EXP${r.xpBuff ? ' (x2)' : ''}      +${r.gold} 🪙`, 28, COL.text, { origin: 0.5 }));
    const gT = L(txt(this, W / 2 + 250, y, '', 24, '#9fe3ff', { origin: [0, 0.5] }));
    r.gemsP.then(g => { if (g > 0 && gT.active) { gT.setText(`+${g} 💎`); Sfx.coin(); } });
    y += 46;
    if (r.ups) { L(txt(this, W / 2, y, `⬆ SUBIU DE NÍVEL!  ${r.lvlBefore} → ${c.level}`, 26, '#7dff6a', { origin: 0.5, title: true })); y += 42; }
    const need = xpToNext(c.level);
    const xb = L(bar(this, W / 2 - 200, y, 400, 16, 0x4fa3ff)); xb.set(c.xp / need);
    L(txt(this, W / 2, y + 30, `Nível ${c.level} • EXP ${c.xp}/${need}`, 17, COL.dim, { origin: 0.5 })); y += 70;
    if (!win) L(txt(this, W / 2, y, 'Derrota paga 25% das recompensas pelas ondas vencidas.\nItens só vencendo todas as ondas.', 17, COL.dim, { origin: 0.5, align: 'center' }));
    r.got.forEach((it, k) => {
      const tag = it.rarity ? ` (${RARITY[it.rarity].name})` : '', q = it.qty > 1 ? ` x${it.qty}` : '';
      L(txt(this, W / 2, y + k * 28, `${ITEMS[it.id].name}${q}${tag}`, 19, it.uid ? itemColor(it) : '#9fe3ff', { origin: 0.5 }));
    });
    if (win && r.first) L(txt(this, W / 2, 520, D.L < DUNGEON_LEVELS ? `Nível ${D.L + 1} liberado!` : 'Você venceu a Masmorra inteira!', 22, '#7dff6a', { origin: 0.5 }));
    const pcKeys = !(this.sys.game.device.input.touch || location.search.includes('touch'));
    const nextL = win ? Math.min(DUNGEON_LEVELS, D.L + 1) : D.L;
    const again = () => fadeTo(this, 'DungeonBattle', { L: nextL });
    L(button(this, W / 2 + 150, 572, 270, 60, win ? (pcKeys ? 'PRÓXIMO NÍVEL (J)' : 'PRÓXIMO NÍVEL ▶') : (pcKeys ? 'TENTAR DE NOVO (J)' : 'TENTAR DE NOVO'), again, { size: 20, title: true, color: win ? 0x3a4a22 : 0x5a3a12 }));
    this.keyShortcut(again);
    L(button(this, W / 2 - 150, 572, 260, 60, 'MASMORRA', () => fadeTo(this, 'Dungeon', { L: nextL }), { size: 22, title: true }));
  }
  // na pausa, "sair" volta para a tela da Masmorra
  get exitLabel() { return 'Sair da Masmorra'; }
  exitTo() { this.paused = false; this.tweens.resumeAll(); fadeTo(this, 'Dungeon', { L: this.D.L }); }
}

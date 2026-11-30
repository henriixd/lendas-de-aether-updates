// FORJA: onde os itens são melhorados.
// • Encantamento (+1 a +10) com Pergaminho de Encantamento (chance) ou Pergaminho Abençoado (100%).
// • Modificadores: espaços reservados (ainda em criação) — é o que vai diferenciar dois itens da mesma classe e rank.

const ENCHANT_CHANCE = [100, 100, 100, 80, 65, 50, 40, 30, 20, 10]; // chance para ir de +N para +N+1
const MOD_SLOTS = 3;

class ForgeScene extends Phaser.Scene {
  constructor() { super('Forge'); }
  init(data) { this.wantUid = data && data.uid; }
  create() {
    Music.play('town');
    this.cameras.main.fadeIn(200);
    this.c = Save.cur(); if (!this.c) return this.scene.start('CharSelect');
    bgForest(this, 0.6);
    this.add.image(W / 2, H / 2, 'fx_glow').setTint(0xff7a2a).setScale(9, 5).setAlpha(0.12).setBlendMode('ADD');
    txt(this, W / 2, 38, 'Forja', 46, '#f2c766', { origin: 0.5, title: true }).setStroke('#3a2208', 7);
    button(this, 110, H - 46, 160, 54, '‹ Vila', () => fadeTo(this, 'Hub'), { size: 22, skin: 'btn_dark3' });
    button(this, 300, H - 46, 180, 54, 'Mochila', () => fadeTo(this, 'Bag'), { size: 21, skin: 'btn_dark' });
    screenFrame(this);
    this.layer = this.add.container(0, 0);
    this.page = 0;
    const all = this.items();
    this.sel = all.find(e => e.it.uid === this.wantUid) || all[0] || null;
    this.draw();
  }
  // itens que podem ir à Forja: equipados primeiro, depois os da mochila
  items() {
    const c = this.c, out = [];
    for (const k of ['arma', 'armadura', 'joia']) if (c.equip[k]) out.push({ it: c.equip[k], eq: k });
    for (const it of c.bag) { const d = ITEMS[it.id]; if (d && ['arma', 'armadura', 'joia'].includes(d.slot)) out.push({ it }); }
    return out;
  }
  draw() {
    this.layer.removeAll(true);
    const L = (o) => { this.layer.add(o); return o; };
    const c = this.c, all = this.items();
    // ---------- lista de itens
    L(panel(this, 20, 74, 420, 560));
    L(txt(this, 40, 90, 'Escolha o item', 22, COL.goldTxt, { title: true }));
    const per = 20, pages = Math.max(1, Math.ceil(all.length / per));
    this.page = Math.min(this.page, pages - 1);
    if (pages > 1) {
      L(txt(this, 330, 96, `${this.page + 1}/${pages}`, 16, COL.dim, { origin: [0.5, 0] }));
      if (this.page > 0) L(button(this, 280, 104, 40, 34, '‹', () => { this.page--; this.draw(); }, { size: 20 }));
      if (this.page < pages - 1) L(button(this, 384, 104, 40, 34, '›', () => { this.page++; this.draw(); }, { size: 20 }));
    }
    if (!all.length) L(txt(this, 230, 330, 'Nenhum equipamento', 20, COL.dim, { origin: 0.5 }));
    all.slice(this.page * per, this.page * per + per).forEach((e, j) => {
      const x = 74 + (j % 4) * 92, y = 170 + Math.floor(j / 4) * 92;
      const ic = L(itemIcon(this, x, y, e.it, 76));
      ic.setSize(76, 76).setInteractive({ useHandCursor: true }).on('pointerup', () => { Sfx.click(); this.sel = e; this.draw(); });
      if (e.eq) L(txt(this, x, y + 32, 'equipado', 12, '#7dff6a', { origin: 0.5 }));
      if (this.sel && this.sel.it === e.it) L(this.add.rectangle(x, y, 84, 84).setStrokeStyle(3, 0xffffff));
    });
    // ---------- encantamento
    L(panel(this, 456, 74, 420, 560));
    if (!this.sel) return;
    const it = this.sel.it, d = ITEMS[it.id], rk = itemRank(it);
    L(itemIcon(this, 666, 150, it, 100));
    L(txt(this, 666, 210, itemLabel(it), 24, itemColor(it), { origin: [0.5, 0], title: true, align: 'center', wrap: 390 }));
    L(txt(this, 666, 244, `${SLOT_LABEL[d.slot]} • ${GEAR_TYPE_LABEL[d.type]}${rk ? ' • Rank ' + rk.id : d.premium ? ' • Premium' : ''}`, 16, COL.dim, { origin: [0.5, 0] }));
    L(txt(this, 486, 286, 'Encantamento', 22, COL.goldTxt, { title: true }));
    // barra +0..+10
    for (let i = 0; i < 10; i++) L(this.add.rectangle(492 + i * 36, 330, 30, 14, i < it.plus ? 0xffc94a : 0x2a241c).setOrigin(0, 0.5).setStrokeStyle(1, 0x6b5a3a));
    const max = it.plus >= 10;
    const now = statsLine(it, c), next = max ? '' : statsLine({ ...it, plus: it.plus + 1 }, c);
    L(txt(this, 486, 358, `Agora (+${it.plus}):  ${now}`, 16, COL.text, { wrap: 380 }));
    if (!max) L(txt(this, 486, 386, `Com +${it.plus + 1}:  ${next}`, 16, '#7dff6a', { wrap: 380 }));
    const chance = max ? 0 : ENCHANT_CHANCE[it.plus];
    L(txt(this, 666, 430, max ? 'Encantamento máximo (+10)!' : `Chance de sucesso: ${chance}%`, 20, max ? COL.goldTxt : chance >= 80 ? '#7dff6a' : chance >= 40 ? '#ffd36b' : '#ff8a6b', { origin: 0.5, title: true }));
    if (!max) L(txt(this, 666, 458, 'Se falhar, o item não se perde (só o pergaminho).', 14, COL.dim, { origin: 0.5 }));
    const nS = c.bag.filter(b => b.id === 's_enchant').length, nB = c.bag.filter(b => b.id === 's_blessed').length;
    L(button(this, 666, 516, 330, 56, `Encantar  (📜 ${nS})`, () => this.enchant(it, 's_enchant'), { size: 21, title: true, skin: 'btn_buy_long', disabled: max || !nS,
      onLocked: () => toast(this, max ? 'Encantamento máximo (+10)' : 'Sem Pergaminho de Encantamento (compre na Loja)', COL.red) }));
    L(button(this, 666, 582, 330, 52, `Abençoado 100%  (${nB})`, () => this.enchant(it, 's_blessed'), { size: 19, skin: 'btn_blue', disabled: max || !nB,
      onLocked: () => toast(this, max ? 'Encantamento máximo (+10)' : 'Sem Pergaminho Abençoado (Loja Premium ou Masmorra)', COL.red) }));
    // ---------- modificadores (em breve)
    L(panel(this, 892, 74, 368, 560));
    L(txt(this, 1076, 106, 'Modificadores', 24, COL.goldTxt, { origin: 0.5, title: true }));
    L(txt(this, 1076, 140, 'Itens da mesma classe e rank têm\no mesmo valor. O que vai deixar o\nseu item único são os modificadores.', 15, COL.dim, { origin: [0.5, 0], align: 'center' }));
    for (let i = 0; i < MOD_SLOTS; i++) {
      const y = 262 + i * 104, m = it.mods && it.mods[i];
      L(this.add.rectangle(1076, y, 308, 84, 0x15110c, 0.85).setStrokeStyle(2, 0x6b5a3a));
      L(uiImg(this, 966, y, 'lock_dark', 46).setAlpha(0.8));
      L(txt(this, 1000, y - 14, m ? m.name : `Espaço ${i + 1}`, 19, m ? '#9fe3ff' : '#d8ccb0', { title: true }));
      L(txt(this, 1000, y + 12, m ? m.info : 'Em breve', 15, COL.dim));
    }
    L(txt(this, 1076, 584, 'Os modificadores ainda estão\nsendo criados.', 15, '#ffb36b', { origin: 0.5, align: 'center' }));
  }
  enchant(it, scrollId) {
    const c = this.c, blessed = scrollId === 's_blessed';
    const scroll = c.bag.find(b => b.id === scrollId); if (!scroll || it.plus >= 10) return;
    const chance = blessed ? 100 : ENCHANT_CHANCE[it.plus];
    c.bag.splice(c.bag.indexOf(scroll), 1);
    if (this.sel && this.sel.it === scroll) this.sel = null;
    const x = 666, y = 150;
    if (Math.random() * 100 < chance) {
      it.plus++; Sfx.win(); toast(this, `Sucesso! ${itemLabel(it)}`, COL.green);
      if (typeof FX !== 'undefined' && FX.ok(this)) FX.magicImpact(this, x, y, 0xffc94a, true);
    } else {
      Sfx.lose(); toast(this, `Falhou (chance ${chance}%). O item não foi perdido.`, COL.red);
      this.cameras.main.shake(180, 0.006);
    }
    Save.write(); this.draw();
  }
}

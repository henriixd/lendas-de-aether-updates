// ============================================================
//  DADOS DO JOGO — classes, itens, áreas, progressão
//  Tudo que é "balanceamento" fica aqui para ajustar fácil.
// ============================================================

const GAME_TITLE = 'Lendas de Eldrin'; // nome do jogo (até a v0.5.8 era 'Lendas de Aether')
const GAME_VERSION = '0.6.10'; // tools/make_update.py atualiza sozinho
const SOULSHOT_MULT = 1.25; // Soulshot: +25% de dano no ataque básico (gasta 1 por ataque)
const DASH_COOLDOWN = 4000; // ms entre um desvio (Espaço) e outro — vale para todas as classes
const W = 1280, H = 720, GROUND_Y = 590;

const CLASSES = {
  warrior: {
    id: 'warrior', name: 'Guerreiro', weapon: 'Espada e Escudo', gearType: 'pesada',
    desc: 'Linha de frente. Muita vida e defesa (Pele de Ferro: recebe 25% menos dano), golpes corpo a corpo fortes.',
    base: { hp: 110, atk: 14, def: 10, crit: 5 },
    perLevel: { hp: 20, atk: 3, def: 3, crit: 0.3 },
    attack: { kind: 'melee', range: 175, cooldown: 430, mult: 1.0 },
    skill: { name: 'Escudada', mult: 2.6, stun: 1.0 },
    dmgTaken: 0.75, // Pele de Ferro
    originX: 0.58, color: 0xc0392b,
  },
  hunter: {
    id: 'hunter', name: 'Caçador', weapon: 'Arco e Flecha', gearType: 'leve',
    desc: 'Ataca de longe com flechas rápidas. Alta chance de crítico.',
    base: { hp: 100, atk: 12, def: 5, crit: 12 },
    perLevel: { hp: 11, atk: 3, def: 1, crit: 0.6 },
    attack: { kind: 'arrow', range: 900, cooldown: 360, mult: 0.85 },
    skill: { name: 'Chuva de Flechas', mult: 1.6, count: 5 },
    originX: 0.5, color: 0x27ae60,
  },
  mage: {
    id: 'mage', name: 'Mago', weapon: 'Cajado Mágico', gearType: 'magica',
    desc: 'Orbes arcanos de alto dano e magias em área. Pouca defesa.',
    base: { hp: 100, atk: 17, def: 4, crit: 8 },
    perLevel: { hp: 9, atk: 4, def: 1, crit: 0.4 },
    attack: { kind: 'orb', range: 800, cooldown: 620, mult: 1.15 },
    skill: { name: 'Bola de Fogo', mult: 3.4 },
    originX: 0.55, color: 0x8e44ad,
  },
};

// raridade dos itens que caem dos monstros (loja vende só Comum)
const RARITY = {
  comum: { name: 'Comum', mul: 1, color: '#e8dfc8', glow: null },
  raro:  { name: 'Raro', mul: 1.25, color: '#62a8ff', glow: 0x3d7bff },
  epico: { name: 'Épico', mul: 1.55, color: '#c77dff', glow: 0xa64dff },
};
// bonus: chance extra (3 estrelas, chefe final...)
function rollRarity(bonus = 0) {
  const r = Math.random();
  if (r < 0.07 + bonus) return 'epico';
  if (r < 0.35 + bonus * 2) return 'raro';
  return 'comum';
}
// ---------------- Habilidades por classe (árvore simples: nível 1 / 3 / 5)
// K = Especial (100 MP) • L = Habilidade (35 MP) • nível 5 = Maestria (passiva) • I (nível 8) = fuga/defesa (só recarga)
const CLASS_SKILLS = {
  warrior: [
    { lvl: 1, key: 'K', name: 'Escudada', desc: 'Avança com o escudo e acerta todos à frente: dano alto e deixa atordoado por 1 segundo (chefes também). Custa 100 MP.' },
    { lvl: 3, key: 'L', name: 'Investida de Escudo', desc: 'Avança com o escudo atravessando os inimigos: dano alto e quebra o ataque deles. 35 MP.' },
    { lvl: 5, key: '', name: 'Fúria', desc: 'Passiva: o 3º golpe do combo solta uma onda de choque pelo chão.' },
    { lvl: 8, key: 'I', name: 'Muralha de Escudo', desc: 'Levanta o escudo por 1,5 s: bloqueia todo dano pela frente e devolve metade a quem atacou (flechas e magias voltam). Pelas costas acerta. Recarga 12 s.' },
  ],
  hunter: [
    { lvl: 1, key: 'K', name: 'Chuva de Flechas', desc: 'Rajada de flechas que atravessam os inimigos. Custa 100 MP.' },
    { lvl: 3, key: 'L', name: 'Flecha Explosiva', desc: 'Flecha que explode no impacto, acertando todos por perto. 35 MP.' },
    { lvl: 5, key: '', name: 'Tiro Triplo', desc: 'Passiva: o 3º disparo do combo solta três flechas em leque.' },
    { lvl: 8, key: 'I', name: 'Salto Evasivo', desc: 'Salta para trás sem tomar dano e dispara uma flecha de rede: quem for acertado fica 40% mais lento por 2 s. Recarga 10 s.' },
  ],
  mage: [
    { lvl: 1, key: 'K', name: 'Bola de Fogo', desc: 'Bola de fogo gigante que atravessa a tela. Custa 100 MP.' },
    { lvl: 3, key: 'L', name: 'Prisão de Gelo', desc: 'Esfera de gelo que congela os inimigos atingidos por 2 segundos. 35 MP.' },
    { lvl: 5, key: '', name: 'Teleporte Arcano', desc: 'Passiva: o teleporte explode em energia arcana na saída e na chegada.' },
    { lvl: 8, key: 'I', name: 'Nova Gélida', desc: 'Explosão de gelo em volta: empurra os inimigos perto para longe e deixa 50% mais lentos por 2 s. Recarga 12 s.' },
  ],
};
const SKILL2_MP = 35;
// tecla I (nível 8): fuga dos atiradores / defesa do guerreiro. Não gasta MP, só tem recarga (ms)
const SKILL3 = {
  warrior: { cd: 12000, dur: 1500, reflect: 0.5, move: 0.3 },           // Muralha de Escudo
  hunter:  { cd: 10000, speed: 760, jump: -820, slow: 0.6, slowT: 2 },  // Salto Evasivo (slow = velocidade que sobra)
  mage:    { cd: 12000, radius: 270, mult: 0.5, push: 300, slow: 0.5, slowT: 2 }, // Nova Gélida
};
// ícones (assets/skills/<classe>_<tipo>.png): k = especial, l = habilidade, p = passiva, dash = esquiva, e = tecla I
const SKILL_ICON_KINDS = ['k', 'l', 'p', 'dash', 'e'];
const SKILL_LIST_ICONS = ['k', 'l', 'p', 'e']; // ordem dos cartões da tela de Habilidades (= CLASS_SKILLS)
// ---------------- Loja Premium (diamantes 💎)
// gems = preço em diamantes. O servidor confere o mesmo preço (supabase/migrations/002).
// Itens são fixos (sem sorteio): o jogador sabe exatamente o que está comprando.
const PREMIUM_SHOP = {
  equip: [
    { id: 'p_dragonblade', gems: 120, cls: 'warrior' }, { id: 'p_lionplate', gems: 140, cls: 'warrior' },
    { id: 'p_stormbow', gems: 120, cls: 'hunter' }, { id: 'p_shadowcloak', gems: 140, cls: 'hunter' },
    { id: 'p_starstaff', gems: 120, cls: 'mage' }, { id: 'p_archrobe', gems: 140, cls: 'mage' },
    { id: 'p_phoenixamulet', gems: 100 },
  ], // a Loja Premium mostra estes no rank escolhido (premiumId + PREMIUM_RANK_GEMS)
  items: [
    { id: 'c_potion', gems: 15, qty: 3, name: '3 Poções de Vida' },
    { id: 'c_phoenix', gems: 40 },
    { id: 's_blessed', gems: 30 },
    { id: 'c_xp', gems: 35 },
    { id: 'c_gold', gems: 20 },
    { id: 'bag_plus', gems: 60, name: 'Mochila +8 espaços', info: 'Aumenta a mochila deste personagem em 8 espaços (até 40).', service: true },
  ],
  // pacotes de diamantes (dinheiro real, pela Google Play — liga quando o app estiver publicado)
  packs: [
    { id: 'gems_100', gems: 100, price: 'R$ 4,90', icon: 'gems_s' },
    { id: 'gems_550', gems: 550, bonus: '+10% bônus', price: 'R$ 19,90', icon: 'gems_m' },
    { id: 'gems_1200', gems: 1200, bonus: '+20% bônus', price: 'R$ 39,90', icon: 'gems_l', best: true },
  ],
};
const PREMIUM_ICONS = ['p_dragonblade', 'p_stormbow', 'p_starstaff', 'p_lionplate', 'p_shadowcloak', 'p_archrobe', 'p_phoenixamulet',
  'c_potion', 'c_phoenix', 's_blessed', 'c_xp', 'c_gold', 'bag_plus', 'gems_s', 'gems_m', 'gems_l'];
const BAG_MAX = 40;
const POTION_LIMIT = 3; // poções por fase
// Diamantes ganhos jogando (cada um só uma vez por conta):
//  cada estrela nova em uma fase = 2 💎 · conquistar uma área (chefe final) = 25 💎 · subir de nível = 5 💎
const GEM_REWARDS = { star: 2, area: 25, level: 5, dungeon: 10 };
const GEAR_TYPE_LABEL = { pesada: 'Pesada', leve: 'Leve', magica: 'Mágica', any: 'Qualquer' };
const SLOT_LABEL = { arma: 'Arma', armadura: 'Armadura', joia: 'Joia', pergaminho: 'Pergaminho', consumivel: 'Consumível' };

// type: pesada/leve/magica (restrição de classe) — joias e pergaminhos: 'any'
const ITEMS = {
  s_enchant:     { name: 'Pergaminho de Encantamento', slot: 'pergaminho', type: 'any', price: 120, lvl: 1, shop: true,
                   info: 'Use na Forja: +1 nível de encantamento no item (+12% dos atributos).' },
  // ---------- Loja Premium (diamantes): já vêm Épicos e encantados +3
  p_dragonblade:   { name: 'Lâmina do Dragão', slot: 'arma', type: 'pesada', atk: 18, crit: 4, price: 900, lvl: 3, premium: true, gclass: 'espada', look: '🔥 Rastro de fogo nos golpes' },
  p_stormbow:      { name: 'Arco da Tempestade', slot: 'arma', type: 'leve', atk: 16, crit: 9, price: 900, lvl: 3, premium: true, gclass: 'arco', look: '⚡ Flechas com raios' },
  p_starstaff:     { name: 'Cajado Estelar', slot: 'arma', type: 'magica', atk: 20, crit: 2, price: 900, lvl: 3, premium: true, gclass: 'cajado', look: '✨ Brilho de estrelas no cajado' },
  p_lionplate:     { name: 'Armadura do Leão', slot: 'armadura', type: 'pesada', def: 32, hp: 50, price: 900, lvl: 4, premium: true, gclass: 'couraca', look: '👑 Muda o visual do personagem' },
  p_shadowcloak:   { name: 'Manto das Sombras', slot: 'armadura', type: 'leve', def: 9, hp: 35, crit: 5, price: 900, lvl: 4, premium: true, gclass: 'couro', look: '👑 Muda o visual do personagem' },
  p_archrobe:      { name: 'Túnica do Arquimago', slot: 'armadura', type: 'magica', def: 7, hp: 35, atk: 5, price: 900, lvl: 4, premium: true, gclass: 'manto', look: '👑 Muda o visual do personagem' },
  p_phoenixamulet: { name: 'Amuleto da Fênix', slot: 'joia', type: 'any', hp: 40, atk: 4, crit: 3, price: 700, lvl: 2, premium: true, gclass: 'amuleto', look: '🔥 Aura de brasas' },
  // ---------- consumíveis
  c_soulshot: { name: 'Soulshot', slot: 'consumivel', type: 'any', price: 100, lvl: 1, shop: true, shopQty: 100, use: 'auto',
    info: '100 cargas. Cada ataque gasta 1: +25% de dano e pó mágico na arma (automático).' },
  c_potion:  { name: 'Poção de Vida', slot: 'consumivel', type: 'any', price: 60, lvl: 1, shop: true, use: 'battle', info: 'Na batalha (tecla Q ou botão da poção): recupera 40% da vida. Até 3 por fase.' },
  c_phoenix: { name: 'Pena da Fênix', slot: 'consumivel', type: 'any', price: 200, lvl: 1, use: 'auto', info: 'Se você cair na batalha, revive na hora com 50% da vida (gasta 1 pena).' },
  s_blessed: { name: 'Pergaminho Abençoado', slot: 'pergaminho', type: 'any', price: 240, lvl: 1, info: 'Use na Forja: +1 nível de encantamento com 100% de sucesso (até +10).' },
  c_xp:      { name: 'Elixir da Sabedoria', slot: 'consumivel', type: 'any', price: 150, lvl: 1, use: 'bag', info: 'Use na mochila: EXP em dobro nas próximas 3 fases vencidas.' },
  c_gold:    { name: 'Saco de Ouro', slot: 'consumivel', type: 'any', price: 250, lvl: 1, use: 'bag', info: 'Use na mochila: recebe 1500 de ouro.' },
};

// ---------------- RANKS (estilo Solo Leveling): o rank do herói vem do nível
const RANKS = [
  { id: 'C', min: 1,  color: '#b8c4cc', glow: null,     slot: 'slot_dark' },
  { id: 'B', min: 20, color: '#62a8ff', glow: 0x3d7bff, slot: 'slot_blue' },
  { id: 'A', min: 40, color: '#c77dff', glow: 0xa64dff, slot: 'slot_purple' },
  { id: 'S', min: 60, color: '#ffcc4d', glow: 0xffb300, slot: 'slot_gold' },
];
function rankOf(level) { let r = RANKS[0]; for (const k of RANKS) if (level >= k.min) r = k; return r; }
function rankById(id) { return RANKS.find(r => r.id === id) || RANKS[0]; }
// ---------------- CLASSES DE ITEM: cada classe tem um valor fixo por rank (C, B, A, S).
// O que diferencia dois itens iguais: encantamento (+1..+10) e, no futuro, os modificadores da Forja.
const GEAR_CLASSES = {
  espada:  { name: 'Espada',             slot: 'arma',     type: 'pesada', icon: 'icon_sword_green', ranks: { C: { atk: 10, crit: 1 }, B: { atk: 44, crit: 5 }, A: { atk: 84, crit: 7 }, S: { atk: 120, crit: 9 } } },
  arco:    { name: 'Arco',               slot: 'arma',     type: 'leve',   icon: 'icon_bow2',        ranks: { C: { atk: 9, crit: 3 }, B: { atk: 40, crit: 11 }, A: { atk: 76, crit: 15 }, S: { atk: 108, crit: 19 } } },
  cajado:  { name: 'Cajado',             slot: 'arma',     type: 'magica', icon: 'icon_staff',       ranks: { C: { atk: 11 }, B: { atk: 48, crit: 3 }, A: { atk: 92, crit: 5 }, S: { atk: 130, crit: 7 } } },
  couraca: { name: 'Couraça',    slot: 'armadura', type: 'pesada', icon: 'icon_plate',       ranks: { C: { def: 18, hp: 25 }, B: { def: 85, hp: 130 }, A: { def: 160, hp: 250 }, S: { def: 230, hp: 360 } } },
  couro:   { name: 'Gibão de Couro',  slot: 'armadura', type: 'leve',   icon: 'icon_leather',     ranks: { C: { def: 5, hp: 12, crit: 2 }, B: { def: 25, hp: 90, crit: 8 }, A: { def: 46, hp: 175, crit: 12 }, S: { def: 66, hp: 255, crit: 15 } } },
  manto:   { name: 'Manto Arcano',       slot: 'armadura', type: 'magica', icon: 'icon_robe',        ranks: { C: { def: 4, hp: 15, atk: 2 }, B: { def: 19, hp: 95, atk: 11 }, A: { def: 36, hp: 185, atk: 22 }, S: { def: 52, hp: 270, atk: 32 } } },
  anel:    { name: 'Anel',               slot: 'joia',     type: 'any',    icon: 'icon_ring',        ranks: { C: { atk: 3 }, B: { atk: 9, crit: 2 }, A: { atk: 18, crit: 3 }, S: { atk: 27, crit: 4 } } },
  amuleto: { name: 'Amuleto',            slot: 'joia',     type: 'any',    icon: 'icon_amulet',      ranks: { C: { hp: 25 }, B: { hp: 70, def: 4 }, A: { hp: 140, def: 8 }, S: { hp: 210, def: 12 } } },
  brinco:  { name: 'Brinco',             slot: 'joia',     type: 'any',    icon: 'icon_earring',     ranks: { C: { crit: 4 }, B: { crit: 7, atk: 4 }, A: { crit: 9, atk: 8 }, S: { crit: 12, atk: 12 } } },
};
const RANK_PRICE = { C: 250, B: 2200, A: 5000, S: 9500 };
// cria os itens "classe + rank" (ex.: g_espada_C = "Espada Rank C")
for (const [g, gc] of Object.entries(GEAR_CLASSES)) for (const r of RANKS) {
  ITEMS[`g_${g}_${r.id}`] = { name: `${gc.name} Rank ${r.id}`, slot: gc.slot, type: gc.type, gclass: g, rank: r.id, lvl: r.min,
    price: Math.round(RANK_PRICE[r.id] * (gc.slot === 'joia' ? 0.7 : 1)), shop: true, ...gc.ranks[r.id] };
}
function gearId(g, rank) { return `g_${g}_${rank}`; }
// ---------- itens PREMIUM (diamantes) por rank: p_dragonblade = Rank C, p_dragonblade_B / _A / _S
// valor = o da classe no mesmo rank +10% (crítico +1); visual e brilho iguais em todos os ranks
const PREMIUM_RANK_GEMS = { C: 1, B: 2, A: 3, S: 4.5 }; // multiplicador do preço em diamantes
function premiumId(base, rank) { return rank === 'C' ? base : `${base}_${rank}`; }
for (const base of Object.keys(ITEMS).filter(id => ITEMS[id].premium && ITEMS[id].gclass)) {
  const t = ITEMS[base], gc = GEAR_CLASSES[t.gclass];
  for (const r of RANKS) {
    const st = {}; for (const [k, v] of Object.entries(gc.ranks[r.id])) st[k] = k === 'crit' ? v + 1 : Math.round(v * 1.1);
    const { hp, atk, def, crit, ...rest } = t;
    ITEMS[premiumId(base, r.id)] = { ...rest, ...st, name: `${t.name} Rank ${r.id}`, rank: r.id, lvl: r.min, pbase: base, price: Math.round(t.price * PREMIUM_RANK_GEMS[r.id]) };
  }
}
// rank dos itens que caem em cada área (Floresta/Pântano/Cavernas = C, Deserto/Picos = B, Cidadela/Abismo = A)
const AREA_RANK = { forest: 'C', swamp: 'C', caves: 'C', desert: 'B', peaks: 'B', citadel: 'A', abyss: 'A' };
// sorteia um item de rank: own = chance de ser da classe do herói (arma/armadura do tipo dele)
function rollGear(rank, gearType, own = 0.6) {
  const all = Object.keys(GEAR_CLASSES), mine = all.filter(g => GEAR_CLASSES[g].type === gearType || GEAR_CLASSES[g].type === 'any');
  return gearId(Phaser.Utils.Array.GetRandom(Math.random() < own ? mine : all), rank);
}
// itens de antes dos ranks (saves antigos) -> [classe, rank]
const OLD_ITEMS = { w_train_sword: ['espada', 'C'], w_train_bow: ['arco', 'C'], w_train_staff: ['cajado', 'C'], a_chain: ['couraca', 'C'], a_leather: ['couro', 'C'], a_robe: ['manto', 'C'], w_longsword: ['espada', 'C'], w_recurve: ['arco', 'C'], w_oakstaff: ['cajado', 'C'], a_plate: ['couraca', 'C'], a_hardleather: ['couro', 'C'], a_arcane: ['manto', 'C'], j_ring_str: ['anel', 'C'], j_amulet_life: ['amuleto', 'C'], j_earring: ['brinco', 'C'], w_thornblade: ['espada', 'C'], w_shadowbow: ['arco', 'C'], w_rootstaff: ['cajado', 'C'], j_moss_ring: ['amuleto', 'C'], w_venomblade: ['espada', 'C'], w_reedbow: ['arco', 'C'], w_bogstaff: ['cajado', 'C'], a_scalemail: ['couraca', 'C'], a_toadhide: ['couro', 'C'], a_mirerobe: ['manto', 'C'], j_fang: ['anel', 'C'], w_crystalblade: ['espada', 'C'], w_prismbow: ['arco', 'C'], w_geodestaff: ['cajado', 'C'], a_golemplate: ['couraca', 'C'], a_minervest: ['couro', 'C'], a_gemrobe: ['manto', 'C'], j_geode: ['amuleto', 'C'], w_sunsaber: ['espada', 'B'], w_stingbow: ['arco', 'B'], w_pharaohstaff: ['cajado', 'B'], a_sandplate: ['couraca', 'B'], a_dunecloak: ['couro', 'B'], a_tombrobe: ['manto', 'B'], j_scarab: ['anel', 'B'], w_frostbrand: ['espada', 'B'], w_frostbow: ['arco', 'B'], w_icestaff: ['cajado', 'B'], a_frostplate: ['couraca', 'B'], a_furcoat: ['couro', 'B'], a_snowrobe: ['manto', 'B'], j_frostgem: ['anel', 'B'], w_hellblade: ['espada', 'A'], w_emberbow: ['arco', 'A'], w_demonstaff: ['cajado', 'A'], a_demonplate: ['couraca', 'A'], a_ashcloak: ['couro', 'A'], a_flamerobe: ['manto', 'A'], j_hellheart: ['anel', 'A'], w_voidblade: ['espada', 'A'], w_eclipsebow: ['arco', 'A'], w_voidstaff: ['cajado', 'A'], a_voidplate: ['couraca', 'A'], a_wraithcloak: ['couro', 'A'], a_eclipserobe: ['manto', 'A'], j_voideye: ['anel', 'A'] };

const STARTER_GEAR = {
  warrior: ['g_espada_C', 'g_couraca_C'],
  hunter: ['g_arco_C', 'g_couro_C'],
  mage: ['g_cajado_C', 'g_manto_C'],
};

// ---------------- Áreas do Modo Aventura
// tier = "dificuldade base" da área (a fase N da área vale como fase tier+N no cálculo dos monstros)
const AREAS = [
  { id: 'forest', name: 'Floresta Sombria', minLvl: 1, maxLvl: 5, phases: 10, bg: 'forest', tint: 0xb8c8c0, ready: true, tier: 0, music: 'forest',
    fog: 0x0a1410, leaves: [0x6b8f3a, 0x9a7a32, 0x4f6b2a], plat: 'plat_forest' },
  { id: 'swamp',  name: 'Pântano Venenoso', minLvl: 5, maxLvl: 10, phases: 10, bg: 'swamp', tint: 0xc8d0c0, ready: true, tier: 10, music: 'swamp',
    fog: 0x0c140a, leaves: [0x8fd34a, 0x5fa83a, 0xb3e26a], plat: 'plat_swamp', rising: true },
  { id: 'caves',  name: 'Cavernas de Cristal', minLvl: 10, maxLvl: 20, phases: 10, bg: 'caves', tint: 0xc8c8d8, ready: true, tier: 20, music: 'caves',
    fog: 0x080a18, leaves: [0x7fe8ff, 0xb48cff, 0xe0f4ff], plat: 'plat_caves', rising: true },
  { id: 'desert', name: 'Deserto Escarlate', minLvl: 20, maxLvl: 30, phases: 10, bg: 'desert', tint: 0xe0d0c8, ready: true, tier: 30, music: 'desert',
    fog: 0x1a0c06, leaves: [0xe0a060, 0xc87a40, 0xf0c890], plat: 'plat_desert' },
  { id: 'peaks',  name: 'Picos Gelados', minLvl: 30, maxLvl: 40, phases: 10, bg: 'peaks', tint: 0xe4ecf4, ready: true, tier: 40, music: 'peaks',
    fog: 0x0a1424, leaves: [0xffffff, 0xe4f2ff, 0xc8e0f8], plat: 'plat_peaks', snow: true },          // neve caindo
  { id: 'citadel',name: 'Cidadela Infernal', minLvl: 40, maxLvl: 50, phases: 10, bg: 'citadel', tint: 0xe8d8d0, ready: true, tier: 50, music: 'citadel',
    fog: 0x1a0604, leaves: [0xff8a3c, 0xffc040, 0xff4020], plat: 'plat_citadel', rising: true },       // brasas subindo
  { id: 'abyss',  name: 'Abismo do Vazio', minLvl: 50, maxLvl: 60, phases: 10, bg: 'abyss', tint: 0xe0d4e8, ready: true, tier: 60, music: 'abyss',
    fog: 0x0e0618, leaves: [0xc080ff, 0xff80e0, 0x8040ff], plat: 'plat_abyss', rising: true },
];
const areaById = (id) => AREAS.find(a => a.id === id) || AREAS[0];

// ---------------- Monstros (sprites em assets/monsters)
const MONSTERS = {
  goblin:   { name: 'Goblin', key: 'm_goblin', speed: 230,  range: 95,  scale: 1, hpMul: 1.0, dmgMul: 1.0 },
  wolf:     { name: 'Lobo Sombrio', key: 'm_wolf', speed: 320, range: 105, scale: 1, hpMul: 0.85, dmgMul: 1.1 },
  mushroom: { name: 'Cogumelo Venenoso', key: 'm_mushroom', speed: 175, range: 95, scale: 1, hpMul: 1.25, dmgMul: 1.0 },
  treant:   { name: 'Raiz Viva', key: 'm_treant', speed: 135, range: 120, scale: 1, hpMul: 1.5, dmgMul: 1.15 },
  // Pântano Venenoso
  toad:     { name: 'Sapo Venenoso', key: 'm_toad', speed: 250, range: 110, scale: 1, hpMul: 0.95, dmgMul: 1.1 },
  slime:    { name: 'Lodo Tóxico', key: 'm_slime', speed: 150, range: 95, scale: 1, hpMul: 1.3, dmgMul: 0.95 },
  lizard:   { name: 'Guerreiro Escamado', key: 'm_lizard', speed: 240, range: 140, scale: 1, hpMul: 1.15, dmgMul: 1.15 },
  // Cavernas de Cristal
  golem:    { name: 'Golem de Cristal', key: 'm_golem', speed: 150, range: 125, scale: 1, hpMul: 1.6, dmgMul: 1.2 },
  miner:    { name: 'Goblin Mineiro', base: 'goblin', speed: 250, range: 95, scale: 1, hpMul: 1.05, dmgMul: 1.05 },
  crystal:  { name: 'Lodo de Cristal', base: 'slime', speed: 160, range: 95, scale: 1, hpMul: 1.35, dmgMul: 1.0 },
  // Deserto Escarlate
  scorpion: { name: 'Escorpião Rubro', key: 'm_scorpion', speed: 270, range: 130, scale: 1, hpMul: 1.1, dmgMul: 1.2 },
  skeleton: { name: 'Esqueleto Guerreiro', key: 'm_skeleton', speed: 235, range: 115, scale: 1, hpMul: 1.0, dmgMul: 1.15 },
  jackal:   { name: 'Chacal das Dunas', base: 'wolf', speed: 330, range: 105, scale: 1, hpMul: 0.9, dmgMul: 1.15 },
  raider:   { name: 'Saqueador das Areias', base: 'lizard', speed: 245, range: 140, scale: 1, hpMul: 1.2, dmgMul: 1.2 },
  // Picos Gelados (um pouco mais fortes que o normal: +10% vida, +25% dano)
  snowgoblin: { name: 'Goblin das Neves', base: 'goblin', speed: 245, range: 95, scale: 1, hpMul: 1.1, dmgMul: 1.25 },
  frostwolf:  { name: 'Lobo da Nevasca', base: 'wolf', speed: 335, range: 105, scale: 1, hpMul: 0.95, dmgMul: 1.4 },
  icegolem:   { name: 'Golem de Gelo', base: 'golem', speed: 150, range: 125, scale: 1, hpMul: 1.75, dmgMul: 1.5 },
  frostbones: { name: 'Esqueleto Congelado', base: 'skeleton', speed: 240, range: 115, scale: 1, hpMul: 1.1, dmgMul: 1.45 },
  // Cidadela Infernal (+20% vida, +50% dano)
  imp:         { name: 'Diabrete', base: 'goblin', speed: 270, range: 95, scale: 1, hpMul: 1.2, dmgMul: 1.5 },
  hellhound:   { name: 'Cão Infernal', base: 'wolf', speed: 345, range: 105, scale: 1, hpMul: 1.0, dmgMul: 1.65 },
  demonknight: { name: 'Cavaleiro Demoníaco', base: 'lizard', speed: 250, range: 140, scale: 1, hpMul: 1.4, dmgMul: 1.7 },
  magmagolem:  { name: 'Golem de Magma', base: 'golem', speed: 155, range: 125, scale: 1, hpMul: 1.9, dmgMul: 1.8 },
  // Abismo do Vazio (+30% vida, +75% dano)
  voidscorp:  { name: 'Escorpião do Vazio', base: 'scorpion', speed: 280, range: 130, scale: 1, hpMul: 1.45, dmgMul: 2.1 },
  voidtreant: { name: 'Árvore Corrompida', base: 'treant', speed: 140, range: 120, scale: 1, hpMul: 1.95, dmgMul: 2.0 },
  voidshroom: { name: 'Fungo Abissal', base: 'mushroom', speed: 180, range: 95, scale: 1, hpMul: 1.6, dmgMul: 1.75 },
  wraith:     { name: 'Cavaleiro Espectral', base: 'skeleton', speed: 250, range: 115, scale: 1, hpMul: 1.3, dmgMul: 2.0 },
};

// Composição de cada fase: [trecho 1, trecho 2, chefe]. Cada trecho é a lista de monstros que aparecem juntos.
const FOREST_PHASES = [
  /* 1 */ { screens: [['goblin'], ['goblin']], boss: { type: 'goblin', name: 'Chefe Goblin' } },
  /* 2 */ { screens: [['goblin'], ['wolf']], boss: { type: 'goblin', name: 'Goblin Saqueador' } },
  /* 3 */ { screens: [['wolf'], ['goblin', 'goblin']], boss: { type: 'wolf', name: 'Lobo Alfa' } },
  /* 4 */ { screens: [['wolf'], ['mushroom', 'goblin']], boss: { type: 'wolf', name: 'Lobo da Névoa' } },
  /* 5 */ { screens: [['mushroom', 'goblin'], ['wolf']], boss: { type: 'mushroom', name: 'Cogumelo Rei' } },
  /* 6 */ { screens: [['mushroom', 'goblin'], ['goblin', 'wolf']], boss: { type: 'mushroom', name: 'Esporo Ancião' } },
  /* 7 */ { screens: [['treant'], ['wolf', 'goblin']], boss: { type: 'treant', name: 'Raiz Furiosa' } },
  /* 8 */ { screens: [['treant', 'goblin'], ['mushroom', 'wolf']], boss: { type: 'wolf', name: 'Lobo Fantasma' } },
  /* 9 */ { screens: [['mushroom', 'treant'], ['wolf', 'goblin', 'goblin']], boss: { type: 'treant', name: 'Guardião do Bosque' } },
  /*10 */ { screens: [['wolf', 'wolf'], ['treant', 'mushroom', 'goblin']], boss: { type: 'treant', name: 'Ent Sombrio', final: true } },
];
const SWAMP_PHASES = [
  /* 1 */ { screens: [['slime'], ['toad']], boss: { type: 'slime', name: 'Lodo Rei' } },
  /* 2 */ { screens: [['toad'], ['slime', 'toad']], boss: { type: 'toad', name: 'Sapo Gigante' } },
  /* 3 */ { screens: [['lizard'], ['toad', 'slime']], boss: { type: 'lizard', name: 'Batedor Escamado' } },
  /* 4 */ { screens: [['slime', 'slime'], ['lizard']], boss: { type: 'toad', name: 'Sapo Ancião' } },
  /* 5 */ { screens: [['lizard', 'toad'], ['slime', 'lizard']], boss: { type: 'slime', name: 'Lodo Pestilento' } },
  /* 6 */ { screens: [['toad', 'toad'], ['lizard', 'slime']], boss: { type: 'lizard', name: 'Guerreiro da Lama' } },
  /* 7 */ { screens: [['lizard', 'lizard'], ['toad', 'slime', 'toad']], boss: { type: 'toad', name: 'Rei dos Sapos' } },
  /* 8 */ { screens: [['slime', 'lizard', 'slime'], ['lizard', 'toad']], boss: { type: 'slime', name: 'Grande Lodo' } },
  /* 9 */ { screens: [['lizard', 'toad', 'lizard'], ['slime', 'lizard', 'toad']], boss: { type: 'lizard', name: 'Xamã Escamado' } },
  /*10 */ { screens: [['toad', 'lizard', 'slime'], ['lizard', 'lizard', 'toad']], boss: { type: 'lizard', name: 'Rei Lagarto', final: true } },
];
const CAVES_PHASES = [
  /* 1 */ { screens: [['miner'], ['crystal']], boss: { type: 'miner', name: 'Capataz Goblin' } },
  /* 2 */ { screens: [['miner', 'miner'], ['golem']], boss: { type: 'golem', name: 'Golem Rachado' } },
  /* 3 */ { screens: [['crystal', 'miner'], ['golem']], boss: { type: 'crystal', name: 'Geodo Vivo' } },
  /* 4 */ { screens: [['golem'], ['miner', 'crystal']], boss: { type: 'miner', name: 'Chefe da Mina' } },
  /* 5 */ { screens: [['golem', 'miner'], ['crystal', 'crystal']], boss: { type: 'golem', name: 'Golem de Ametista' } },
  /* 6 */ { screens: [['miner', 'crystal', 'miner'], ['golem']], boss: { type: 'crystal', name: 'Lodo Prismático' } },
  /* 7 */ { screens: [['golem', 'crystal'], ['miner', 'golem']], boss: { type: 'miner', name: 'Dinamitador' } },
  /* 8 */ { screens: [['crystal', 'golem', 'miner'], ['golem', 'miner']], boss: { type: 'golem', name: 'Sentinela de Quartzo' } },
  /* 9 */ { screens: [['golem', 'golem'], ['miner', 'crystal', 'miner']], boss: { type: 'crystal', name: 'Coração da Caverna' } },
  /*10 */ { screens: [['miner', 'golem', 'crystal'], ['golem', 'golem', 'miner']], boss: { type: 'golem', name: 'Colosso de Cristal', final: true } },
];
const DESERT_PHASES = [
  /* 1 */ { screens: [['jackal'], ['skeleton']], boss: { type: 'jackal', name: 'Chacal Alfa' } },
  /* 2 */ { screens: [['skeleton', 'jackal'], ['scorpion']], boss: { type: 'scorpion', name: 'Escorpião Gigante' } },
  /* 3 */ { screens: [['raider'], ['skeleton', 'skeleton']], boss: { type: 'skeleton', name: 'Capitão Ossudo' } },
  /* 4 */ { screens: [['scorpion', 'jackal'], ['raider']], boss: { type: 'raider', name: 'Líder Saqueador' } },
  /* 5 */ { screens: [['skeleton', 'raider'], ['scorpion', 'jackal']], boss: { type: 'scorpion', name: 'Ferrão Carmesim' } },
  /* 6 */ { screens: [['jackal', 'jackal'], ['skeleton', 'scorpion']], boss: { type: 'skeleton', name: 'Guardião da Tumba' } },
  /* 7 */ { screens: [['raider', 'scorpion'], ['skeleton', 'jackal', 'skeleton']], boss: { type: 'raider', name: 'Senhor das Dunas' } },
  /* 8 */ { screens: [['scorpion', 'skeleton', 'jackal'], ['raider', 'scorpion']], boss: { type: 'jackal', name: 'Chacal Fantasma' } },
  /* 9 */ { screens: [['skeleton', 'raider', 'skeleton'], ['scorpion', 'scorpion', 'jackal']], boss: { type: 'skeleton', name: 'Faraó Esquecido' } },
  /*10 */ { screens: [['raider', 'scorpion', 'jackal'], ['skeleton', 'scorpion', 'raider']], boss: { type: 'scorpion', name: 'Rei Escorpião', final: true } },
];
const PEAKS_PHASES = [
  /* 1 */ { screens: [['snowgoblin'], ['frostwolf']], boss: { type: 'snowgoblin', name: 'Chefe da Tribo Gelada' } },
  /* 2 */ { screens: [['frostwolf', 'snowgoblin'], ['frostbones']], boss: { type: 'frostwolf', name: 'Lobo Branco' } },
  /* 3 */ { screens: [['frostbones', 'snowgoblin'], ['icegolem']], boss: { type: 'frostbones', name: 'Sentinela Congelado' } },
  /* 4 */ { screens: [['icegolem'], ['frostwolf', 'frostwolf']], boss: { type: 'icegolem', name: 'Golem da Avalanche' } },
  /* 5 */ { screens: [['snowgoblin', 'frostbones'], ['icegolem', 'snowgoblin']], boss: { type: 'snowgoblin', name: 'Xamã das Neves' } },
  /* 6 */ { screens: [['frostwolf', 'frostbones'], ['icegolem', 'frostwolf']], boss: { type: 'frostbones', name: 'Rei Sem Calor' } },
  /* 7 */ { screens: [['icegolem', 'snowgoblin'], ['frostbones', 'frostwolf', 'snowgoblin']], boss: { type: 'frostwolf', name: 'Matilha da Nevasca' } },
  /* 8 */ { screens: [['frostbones', 'icegolem', 'frostwolf'], ['snowgoblin', 'icegolem']], boss: { type: 'icegolem', name: 'Colosso de Gelo Eterno' } },
  /* 9 */ { screens: [['frostwolf', 'frostwolf', 'snowgoblin'], ['icegolem', 'frostbones', 'frostbones']], boss: { type: 'frostbones', name: 'Lorde do Inverno' } },
  /*10 */ { screens: [['icegolem', 'frostbones', 'frostwolf'], ['icegolem', 'icegolem', 'snowgoblin']], boss: { type: 'icegolem', name: 'Titã dos Picos', final: true } },
];
const CITADEL_PHASES = [
  /* 1 */ { screens: [['imp'], ['hellhound']], boss: { type: 'imp', name: 'Diabrete Chefe' } },
  /* 2 */ { screens: [['imp', 'imp'], ['demonknight']], boss: { type: 'hellhound', name: 'Cérbero Jovem' } },
  /* 3 */ { screens: [['hellhound', 'imp'], ['magmagolem']], boss: { type: 'demonknight', name: 'Guarda do Portão' } },
  /* 4 */ { screens: [['demonknight'], ['imp', 'hellhound']], boss: { type: 'magmagolem', name: 'Fornalha Viva' } },
  /* 5 */ { screens: [['magmagolem', 'imp'], ['demonknight', 'hellhound']], boss: { type: 'imp', name: 'Arquidiabrete' } },
  /* 6 */ { screens: [['hellhound', 'hellhound'], ['demonknight', 'magmagolem']], boss: { type: 'hellhound', name: 'Cão do Abismo de Fogo' } },
  /* 7 */ { screens: [['demonknight', 'imp', 'demonknight'], ['magmagolem', 'hellhound']], boss: { type: 'demonknight', name: 'Comandante Demoníaco' } },
  /* 8 */ { screens: [['magmagolem', 'hellhound', 'imp'], ['demonknight', 'magmagolem']], boss: { type: 'magmagolem', name: 'Golem do Vulcão' } },
  /* 9 */ { screens: [['demonknight', 'demonknight', 'hellhound'], ['magmagolem', 'imp', 'imp']], boss: { type: 'hellhound', name: 'Cérbero' } },
  /*10 */ { screens: [['magmagolem', 'demonknight', 'hellhound'], ['demonknight', 'magmagolem', 'imp']], boss: { type: 'demonknight', name: 'Senhor da Cidadela', final: true } },
];
const ABYSS_PHASES = [
  /* 1 */ { screens: [['voidshroom'], ['wraith']], boss: { type: 'voidshroom', name: 'Esporo do Vazio' } },
  /* 2 */ { screens: [['wraith', 'voidshroom'], ['voidscorp']], boss: { type: 'wraith', name: 'Cavaleiro Perdido' } },
  /* 3 */ { screens: [['voidscorp', 'wraith'], ['voidtreant']], boss: { type: 'voidscorp', name: 'Ferrão Sombrio' } },
  /* 4 */ { screens: [['voidtreant'], ['voidshroom', 'voidscorp']], boss: { type: 'voidtreant', name: 'Raiz do Esquecimento' } },
  /* 5 */ { screens: [['wraith', 'wraith'], ['voidtreant', 'voidshroom']], boss: { type: 'wraith', name: 'Lorde Espectral' } },
  /* 6 */ { screens: [['voidscorp', 'voidshroom'], ['wraith', 'voidtreant']], boss: { type: 'voidshroom', name: 'Mãe dos Fungos' } },
  /* 7 */ { screens: [['voidtreant', 'wraith', 'voidscorp'], ['voidshroom', 'wraith']], boss: { type: 'voidscorp', name: 'Rainha Escorpião do Vazio' } },
  /* 8 */ { screens: [['wraith', 'voidscorp', 'voidshroom'], ['voidtreant', 'voidtreant']], boss: { type: 'voidtreant', name: 'Árvore do Fim' } },
  /* 9 */ { screens: [['voidscorp', 'voidscorp', 'wraith'], ['voidtreant', 'voidshroom', 'wraith']], boss: { type: 'wraith', name: 'Rei dos Espectros' } },
  /*10 */ { screens: [['voidtreant', 'wraith', 'voidscorp'], ['wraith', 'voidscorp', 'voidtreant']], boss: { type: 'voidscorp', name: 'Devorador do Vazio', final: true } },
];
const PHASES = { forest: FOREST_PHASES, swamp: SWAMP_PHASES, caves: CAVES_PHASES, desert: DESERT_PHASES,
  peaks: PEAKS_PHASES, citadel: CITADEL_PHASES, abyss: ABYSS_PHASES };

// Status do monstro. "phase" já é a fase global (tier da área + fase). Fase 1: 10 de dano por golpe.
function monsterStats(phase, typeId, isBoss) {
  const t = MONSTERS[typeId];
  let hp = Math.round((45 + 16 * (phase - 1) + (phase > 10 ? 6 * (phase - 10) : 0)) * t.hpMul);
  let dmg = Math.round((10 + 1.6 * (phase - 1)) * t.dmgMul);
  if (phase === 1 && !isBoss) dmg = 10;
  if (isBoss) { hp = Math.round(hp * 3.6); dmg = Math.round(dmg * 1.5); }
  return { hp, dmg };
}

// ---------------- Progressão
// EXP necessária para passar do nível L para L+1
function xpToNext(lvl) {
  if (lvl < 5) return 50 + 50 * lvl;          // 100,150,200,250 => 700 até o nível 5
  return 250 + 120 * (lvl - 4);
}
// EXP e ouro ao completar a fase N (Floresta: soma das 10 fases = 730 => nível 5;
// Pântano: soma ≈ 2680 => nível 9, e repetindo fases chega ao 10)
function phaseRewards(phase, area = 'forest') {
  if (area === 'swamp') return { xp: 180 + 16 * phase, gold: 60 + 10 * phase };
  if (area === 'caves') return { xp: 800 + 60 * phase, gold: 150 + 20 * phase };   // soma ≈ 11300 (nível 10 → ~17)
  if (area === 'desert') return { xp: 1700 + 120 * phase, gold: 300 + 30 * phase }; // soma ≈ 23600 (nível 20 → ~27)
  if (area === 'peaks') return { xp: 2600 + 180 * phase, gold: 420 + 40 * phase };   // soma ≈ 35900 (nível 30 → ~38)
  if (area === 'citadel') return { xp: 3300 + 220 * phase, gold: 560 + 50 * phase }; // soma ≈ 45100 (nível 40 → ~48)
  if (area === 'abyss') return { xp: 4000 + 280 * phase, gold: 720 + 60 * phase };   // soma ≈ 55400 (nível 50 → ~58)
  return { xp: 40 + 6 * phase, gold: 20 + 6 * phase };
}
// estrelas: 1 por vencer, +1 por pouco dano, +1 por terminar rápido
function parTime(phase, area = 'forest') { return Math.round(55 + phase * 6 + ({ swamp: 20, caves: 30, desert: 40, peaks: 45, citadel: 50, abyss: 55 }[area] || 0)); }
const MAX_LEVEL = 60;

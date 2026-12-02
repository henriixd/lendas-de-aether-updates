// ============================================================
//  ARENA RANQUEADA — jogador × jogador
//  O servidor (Supabase, projeto lendas-de-eldrin) guarda pontos, fila e partidas.
//  Ele junta dois jogadores da fila e entrega um código de sala secreto; a luta em si
//  vai direto de um aparelho para o outro (o mesmo do Duelo com amigo, js/net.js).
//  Regras de pontos (no servidor, migration 006_pvp.sql):
//    vitória +30 (com 10+ lutas: taxa > 60% → +33; < 40% → +27) • derrota −30 • empate 0
//    quem sai da partida perde • resultado só vale quando os dois aparelhos concordam
//  Cada personagem tem um id + segredo criados aqui (c.pvp); o servidor guarda só o hash do segredo.
// ============================================================
const PVP_START = 800;
const ARENA_RANKS = [
  { id: 'C', min: 0, color: '#b8c4cc', tint: 0xb8c4cc },
  { id: 'B', min: 800, color: '#62a8ff', tint: 0x3d7bff },
  { id: 'A', min: 1001, color: '#c77dff', tint: 0xa64dff },
  { id: 'S', min: 1101, color: '#ffcc4d', tint: 0xffb300 },
];
function arenaRankOf(pts) { let r = ARENA_RANKS[0]; for (const k of ARENA_RANKS) if (pts >= k.min) r = k; return r; }

function pvpRandHex(n) {
  const a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a);
  return Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
}
function pvpUuid() {
  if (window.crypto && crypto.randomUUID) try { return crypto.randomUUID(); } catch (e) {}
  const h = pvpRandHex(16).split('');
  h[12] = '4'; h[16] = '89ab'[parseInt(h[16], 16) & 3];
  const s = h.join(''); return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

const PvP = {
  get url() { return (typeof CONFIG !== 'undefined' && CONFIG.PVP_URL) || ''; },
  get key() { return (typeof CONFIG !== 'undefined' && CONFIG.PVP_KEY) || ''; },
  get enabled() { return !!(this.url && this.key); },
  // id + segredo do personagem (criados uma vez, guardados no save)
  ident(c) {
    if (!c.pvp || !c.pvp.id || !c.pvp.secret) { c.pvp = Object.assign(c.pvp || {}, { id: pvpUuid(), secret: pvpRandHex(24) }); Save.write(); }
    return c.pvp;
  },
  // pontos que o aparelho conhece (os de verdade estão no servidor)
  points(c) { return (c.pvp && c.pvp.me && c.pvp.me.points != null) ? c.pvp.me.points : PVP_START; },
  async rpc(fn, args, ms = 10000) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => ctl && ctl.abort(), ms);
    try {
      const r = await fetch(`${this.url}/rest/v1/rpc/${fn}`, {
        method: 'POST', signal: ctl ? ctl.signal : undefined,
        headers: { 'Content-Type': 'application/json', apikey: this.key, Authorization: `Bearer ${this.key}` },
        body: JSON.stringify(args || {}),
      });
      const txt = await r.text(); let d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) {}
      if (!r.ok) throw new Error((d && (d.message || d.error)) || `Erro ${r.status}`);
      return d;
    } catch (e) {
      if (e.name === 'AbortError' || /fetch|network|Failed/i.test(e.message)) throw new Error('Sem conexão com o servidor da Arena');
      throw e;
    } finally { clearTimeout(t); }
  },
  auth(c) { const i = this.ident(c); return { p_id: i.id, p_secret: i.secret }; },
  keep(c, me) { if (me && me.points != null) { c.pvp.me = me; Save.write(); } return me; },
  async register(c) {
    const me = await this.rpc('pvp_register', Object.assign(this.auth(c), { p_name: c.name, p_cls: c.cls, p_gender: c.gender, p_level: c.level }));
    return this.keep(c, me);
  },
  join(c) { return this.rpc('pvp_join', this.auth(c)); },
  poll(c) { return this.rpc('pvp_poll', this.auth(c)); },
  leave(c) { return this.rpc('pvp_leave', this.auth(c)); },
  async report(c, match, res) {
    const d = await this.rpc('pvp_report', Object.assign(this.auth(c), { p_match: match, p_res: res }));
    if (d && d.me) this.keep(c, d.me);
    return d;
  },
  top(n = 30) { return this.rpc('pvp_top', { p_limit: n }); },
};

// Analyse : statistiques par champion et évaluation d'un joueur (OTP ? poste/build atypique ?).
// Format compact d'une partie : { id, t, p: [[puuid, champ, pos, items[], keystone, win, name, tag], ...] }
export const P = { puuid: 0, champ: 1, pos: 2, items: 3, key: 4, win: 5, name: 6, tag: 7,
  spells: 8, perks: 9, kda: 10, ban: 11, team: 12 };

const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

/** Agrège, pour chaque champion, la répartition des postes, objets finis et keystones. */
export function championStats(matches, legendary) {
  const stats = {};
  for (const m of Object.values(matches)) {
    for (const row of m.p) {
      const s = (stats[row[P.champ]] ||= { games: 0, roles: {}, items: {}, keys: {} });
      s.games++;
      inc(s.roles, row[P.pos] || 'NONE');
      for (const id of new Set(row[P.items])) if (legendary[id]) inc(s.items, id);
      if (row[P.key]) inc(s.keys, row[P.key]);
    }
  }
  return stats;
}

/** Évalue un joueur à partir de ses parties en cache. Renvoie null si pas assez de données. */
export function evaluatePlayer(puuid, matchIds, matches, stats, statics, cfg, skills = {}) {
  const rows = [];
  for (const id of matchIds) {
    const m = matches[id];
    if (!m) continue;
    const row = m.p.find(r => r[P.puuid] === puuid);
    if (row) rows.push({ row, t: m.t, id, m });
  }
  if (rows.length < cfg.minGames) return null;

  const byChamp = {};
  for (const { row } of rows) inc(byChamp, row[P.champ]);
  const [champ, champGames] = Object.entries(byChamp).sort((a, b) => b[1] - a[1])[0];
  const otpShare = champGames / rows.length;
  const latest = rows.reduce((a, b) => (b.t > a.t ? b : a));
  const base = {
    name: latest.row[P.name], tag: latest.row[P.tag],
    games: rows.length, champion: champ, otpShare: round(otpShare),
    lastGame: latest.t,
  };
  if (otpShare < cfg.otpShare) return { ...base, otp: false };

  // Parties du joueur sur son champion
  const own = rows.filter(r => r.row[P.champ] === champ).map(r => r.row);
  const ownRoles = {}, ownItems = {}, ownKeys = {};
  let wins = 0;
  for (const r of own) {
    inc(ownRoles, r[P.pos] || 'NONE');
    for (const id of new Set(r[P.items])) if (statics.legendary[id]) inc(ownItems, id);
    if (r[P.key]) inc(ownKeys, r[P.key]);
    if (r[P.win]) wins++;
  }
  const [role, roleGames] = Object.entries(ownRoles).sort((a, b) => b[1] - a[1])[0];

  // Population de référence = toutes les parties du champion observées, SANS celles du joueur
  const s = stats[champ] || { games: 0, roles: {}, items: {}, keys: {} };
  const popGames = s.games - own.length;
  const reliable = popGames >= cfg.minSample;
  const popShare = (bucket, ownBucket, k) =>
    reliable ? round(((bucket[k] || 0) - (ownBucket[k] || 0)) / popGames) : null;

  // --- Poste ---
  let rolePop = popShare(s.roles, ownRoles, role);
  let roleAtypical = false, roleSource = 'stats';
  if (rolePop !== null) {
    roleAtypical = rolePop < cfg.roleRareShare;
  } else if (statics.positions[champ]) {
    roleSource = 'reference';
    roleAtypical = !statics.positions[champ].includes(role);
  } else {
    roleSource = 'inconnu';
  }

  // --- Build ---
  const coreItems = Object.entries(ownItems)
    .filter(([, n]) => n / own.length >= cfg.itemCoreShare)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id, n]) => {
      const pop = popShare(s.items, ownItems, id);
      return { id, own: round(n / own.length), pop, rare: pop !== null && pop < cfg.itemRareShare };
    });

  let keystone = null;
  const topKey = Object.entries(ownKeys).sort((a, b) => b[1] - a[1])[0];
  if (topKey) {
    const [id, n] = topKey;
    const pop = popShare(s.keys, ownKeys, id);
    keystone = { id: Number(id), own: round(n / own.length), pop,
      rare: pop !== null && pop < cfg.keystoneRareShare && n / own.length >= 0.5 };
  }
  const buildAtypical = coreItems.some(i => i.rare) || Boolean(keystone?.rare);

  // Score d'originalité (0–100) pour le tri : plus le poste et les objets sont rares, plus il monte.
  const rarity = [];
  if (rolePop !== null) rarity.push(1 - rolePop);
  for (const i of coreItems) if (i.pop !== null) rarity.push(1 - i.pop);
  const score = Math.round(100 * (
    (roleAtypical ? 0.5 : 0) + (buildAtypical ? 0.3 : 0) +
    0.2 * (rarity.length ? Math.max(...rarity) : 0)));

  const details = playerDetails(puuid, rows.filter(r => r.row[P.champ] === champ), skills, statics);

  return {
    ...base, otp: true, details,
    champGames: own.length, champWins: wins,
    role, roleShare: round(roleGames / own.length), rolePop, roleAtypical, roleSource,
    sample: Math.max(popGames, 0),
    coreItems, keystone, buildAtypical, score,
  };
}

/** Runes, sorts d'invocateur, ban, montée des sorts et dernières parties sur le champion. */
function playerDetails(puuid, games, skills, statics) {
  const most = (list) => {
    const c = {};
    for (const x of list) if (x) c[x] = (c[x] || 0) + 1;
    const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return top ? { key: top[0], n: top[1] } : null;
  };
  const n = games.length;

  const runeTop = most(games.map(g => (g.row[P.perks] || []).join(',')).filter(k => k && !k.startsWith('0,')));
  const runes = runeTop && { ids: runeTop.key.split(',').map(Number), share: round(runeTop.n / n) };

  const spellTop = most(games.map(g => (g.row[P.spells] || []).slice().sort((a, b) => a - b).join(',')));
  let spells = null;
  if (spellTop) {
    // On garde l'ordre (touche D / F) le plus fréquent pour cette paire
    const ordered = most(games.map(g => g.row[P.spells])
      .filter(sp => sp && sp.slice().sort((a, b) => a - b).join(',') === spellTop.key).map(sp => sp.join(',')));
    spells = { ids: ordered.key.split(',').map(Number), share: round(spellTop.n / n) };
  }

  const bans = games.map(g => g.row[P.ban]).filter(b => b !== undefined && b > 0);
  const banTop = most(bans);
  const ban = banTop && { id: banTop.key, n: banTop.n, of: n };

  // Montée des sorts : ordre de maximisation (Q/W/E) et séquence type
  const seqs = games.map(g => skills[`${g.id}:${puuid}`]).filter(s => s && s.length >= 6);
  let skill = null;
  if (seqs.length) {
    const maxOrder = seq => {
      const cnt = { Q: 0, W: 0, E: 0 }, order = [];
      for (const c of seq) if (c in cnt && ++cnt[c] === 5) order.push(c);
      for (const c of 'QWE') if (!order.includes(c)) order.push(c);
      return order.join('>');
    };
    const orderTop = most(seqs.map(maxOrder));
    const example = seqs.find(s => maxOrder(s) === orderTop.key);
    skill = { order: orderTop.key, sequence: example.slice(0, 18), sample: seqs.length };
  }

  const recent = games.slice().sort((a, b) => b.t - a.t).slice(0, 10).map(g => {
    const r = g.row;
    const opp = g.m.p.find(o => o[P.team] !== r[P.team] && o[P.pos] && o[P.pos] === r[P.pos]);
    return {
      id: g.id, t: g.t, d: g.m.d || 0, win: r[P.win], kda: r[P.kda] || null,
      items: r[P.items] || [], vs: opp ? statics.champions[opp[P.champ]]?.key || null : null,
      vsName: opp ? opp[P.champ] : null, skills: skills[`${g.id}:${puuid}`] || null,
    };
  });

  return { runes, spells, ban, skill, games: recent };
}

const round = x => Math.round(x * 1000) / 1000;

const MATCH_REGION = { EUW1: 'euw', EUN1: 'eune', KR: 'kr', NA1: 'na' };

/**
 * Toutes les parties (n'importe quel joueur) où un champion est joué à un poste rare pour lui.
 * Renvoie [{ champ, role, share, total, games: [...] }], les combinaisons les plus jouées en premier.
 */
export function offRoleGames(matches, stats, statics, cfg, ladder) {
  const combos = {};
  const watch = new Set((cfg.watch || []).map(s => s.toLowerCase()));
  for (const [id, m] of Object.entries(matches)) {
    if (m.v !== 2) continue;
    const region = MATCH_REGION[id.split('_')[0]] || '';
    for (const r of m.p) {
      const champ = r[P.champ], role = r[P.pos];
      if (!role) continue;
      const s = stats[champ];
      const share = s && s.games ? (s.roles[role] || 0) / s.games : 0;
      const rare = s && s.games >= cfg.minSample && share < cfg.roleRareShare;
      if (!rare && !watch.has(`${champ}:${role}`.toLowerCase())) continue;
      const opp = m.p.find(o => o[P.team] !== r[P.team] && o[P.pos] === role);
      const lad = ladder[r[P.puuid]];
      const c = (combos[`${champ}:${role}`] ||= { champ, role, share: round(share), total: 0, games: [] });
      c.total++;
      c.games.push({
        id, t: m.t, d: m.d || 0, region,
        name: r[P.name], tag: r[P.tag], tier: lad?.tier || null, lp: lad?.lp ?? null,
        win: r[P.win], kda: r[P.kda], items: r[P.items], perks: r[P.perks], spells: r[P.spells],
        vs: opp ? opp[P.champ] : null,
      });
    }
  }
  const list = Object.values(combos);
  for (const c of list) c.games = c.games.sort((a, b) => b.t - a.t).slice(0, cfg.offroleMax);
  return list.sort((a, b) => b.total - a.total);
}

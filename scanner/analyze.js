// Analyse : statistiques par champion et évaluation d'un joueur (OTP ? poste/build atypique ?).
// Format compact d'une partie : { id, t, p: [[puuid, champ, pos, items[], keystone, win, name, tag], ...] }
export const P = { puuid: 0, champ: 1, pos: 2, items: 3, key: 4, win: 5, name: 6, tag: 7 };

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
export function evaluatePlayer(puuid, matchIds, matches, stats, statics, cfg) {
  const rows = [];
  for (const id of matchIds) {
    const m = matches[id];
    if (!m) continue;
    const row = m.p.find(r => r[P.puuid] === puuid);
    if (row) rows.push({ row, t: m.t });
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

  return {
    ...base, otp: true,
    champGames: own.length, champWins: wins,
    role, roleShare: round(roleGames / own.length), rolePop, roleAtypical, roleSource,
    sample: Math.max(popGames, 0),
    coreItems, keystone, buildAtypical, score,
  };
}

const round = x => Math.round(x * 1000) / 1000;

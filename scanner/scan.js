// Point d'entrée : node scanner/scan.js
// 1. lit les ladders Challenger / GM / Master   2. repère les OTP probables (maîtrise)
// 3. télécharge leurs parties récentes (cache)  4. analyse → site/data/players.json
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, REGIONS } from './config.js';
import { RiotClient, TimeUp, FatalApiError } from './riot.js';
import { loadStatic } from './ddragon.js';
import { championStats, evaluatePlayer, offRoleGames, P } from './analyze.js';
import { summarizeTimeline, styleProfile } from './style.js';

const DAY = 86400000;
const TIER_PATH = {
  CHALLENGER: 'challengerleagues', GRANDMASTER: 'grandmasterleagues', MASTER: 'masterleagues',
};
const TIER_ORDER = { CHALLENGER: 0, GRANDMASTER: 1, MASTER: 2 };

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, data) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(data));
  fs.renameSync(f + '.tmp', f);
};

async function main() {
  const cfg = CONFIG;
  const started = Date.now();
  const deadline = started + cfg.maxMinutes * 60000;
  const riot = new RiotClient({ apiKey: cfg.apiKey, rateLimits: cfg.rateLimits, deadline });

  const playersFile = path.join(cfg.stateDir, 'players.json');
  const matchesFile = path.join(cfg.stateDir, 'matches.json');
  const skillsFile = path.join(cfg.stateDir, 'skills.json');
  const tlsFile = path.join(cfg.stateDir, 'timelines.json');
  const players = readJson(playersFile, {});   // puuid → { region, checkedAt, matchIds, otp }
  const matches = readJson(matchesFile, {});   // matchId → partie compacte
  const skills = readJson(skillsFile, {});     // "matchId:puuid" → "QWEQQRQ…"
  const tls = readJson(tlsFile, {});           // "matchId:puuid" → résumé de style de la partie
  const save = () => {
    writeJson(playersFile, players); writeJson(matchesFile, matches); writeJson(skillsFile, skills);
    writeJson(tlsFile, tls);
  };

  console.log('Chargement des données du jeu…');
  const statics = await loadStatic(cfg.lang);
  console.log(`Patch ${statics.version}, ${Object.keys(statics.legendary).length} objets finis.`);

  const ladders = {};
  let timeUp = false;
  let saving = setInterval(save, 5 * 60000);

  const isFresh = m => m?.v === 2;

  async function fetchMatch(region, id) {
    if (isFresh(matches[id])) return;
    const m = await riot.get(region.regional, `/lol/match/v5/matches/${id}`);
    if (!m?.info) return;
    const bans = {};
    for (const team of m.info.teams || []) {
      for (const b of team.bans || []) bans[`${team.teamId}:${b.pickTurn}`] = b.championId;
    }
    matches[id] = {
      v: 2,
      t: m.info.gameCreation,
      d: m.info.gameDuration,
      p: m.info.participants.map((x, i) => {
        const team = x.teamId || (i < 5 ? 100 : 200);
        const st = x.perks?.styles || [];
        const sh = x.perks?.statPerks || {};
        return [
          x.puuid, x.championName, x.teamPosition || x.individualPosition || '',
          [x.item0, x.item1, x.item2, x.item3, x.item4, x.item5].filter(Boolean).map(String),
          st[0]?.selections?.[0]?.perk || 0,
          x.win ? 1 : 0, x.riotIdGameName || x.summonerName || '?', x.riotIdTagline || '',
          [x.summoner1Id, x.summoner2Id],
          [st[0]?.style || 0, st[1]?.style || 0,
            ...[0, 1, 2, 3].map(k => st[0]?.selections?.[k]?.perk || 0),
            ...[0, 1].map(k => st[1]?.selections?.[k]?.perk || 0),
            sh.offense || 0, sh.flex || 0, sh.defense || 0],
          [x.kills, x.deaths, x.assists],
          bans[`${team}:${(i % 5) + 1}`] ?? bans[`${team}:${i + 1}`] ?? -1,
          team,
        ];
      }),
    };
  }

  // Chronologie d'une partie (1 requête) : montée des sorts + résumé du style de jeu
  async function fetchTimeline(region, id, puuid) {
    const k = `${id}:${puuid}`;
    if (tls[k] !== undefined) return;
    const tl = await riot.get(region.regional, `/lol/match/v5/matches/${id}/timeline`);
    const m = matches[id];
    if (!tl?.info || !m) { tls[k] = null; return; }
    const idx = m.p.findIndex(r => r[P.puuid] === puuid);
    const row = m.p[idx];
    const opp = m.p.findIndex(o => o[P.team] !== row[P.team] && o[P.pos] && o[P.pos] === row[P.pos]);
    const sum = summarizeTimeline(tl, { pid: idx + 1, oid: opp >= 0 ? opp + 1 : null, role: row[P.pos],
      team: row[P.team], win: row[P.win] }, statics);
    if (sum) { sum.t = m.t; sum.id = id; sum.vs = opp >= 0 ? m.p[opp][P.champ] : null; }
    tls[k] = sum;
    skills[k] = sum?.seq || '';
  }

  async function scanPlayer(regionKey, entry) {
    const region = REGIONS[regionKey];
    const now = Date.now();
    if (cfg.masteryPrefilter) {
      const top = await riot.get(region.platform,
        `/lol/champion-mastery/v4/champion-masteries/by-puuid/${entry.puuid}/top?count=2`);
      const ok = !top || top.length < 2 ||
        top[0].championPoints >= cfg.masteryRatio * top[1].championPoints;
      if (!ok) {
        players[entry.puuid] = { region: regionKey, checkedAt: now, otp: false, prefiltered: true };
        return;
      }
    }
    const ids = await riot.get(region.regional,
      `/lol/match/v5/matches/by-puuid/${entry.puuid}/ids?queue=420&type=ranked&count=${cfg.matchIds}`) || [];
    const keep = ids.slice(0, cfg.matchDetails);
    for (const id of keep) await fetchMatch(region, id);

    // OTP probable → on récupère aussi la montée des sorts de ses dernières parties sur le champion
    const mine = keep.map(id => ({ id, row: matches[id]?.p.find(r => r[0] === entry.puuid) }))
      .filter(x => x.row);
    const counts = {};
    for (const { row } of mine) counts[row[1]] = (counts[row[1]] || 0) + 1;
    const [champ, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
    if (champ && n / Math.max(mine.length, 1) >= cfg.otpShare) {
      for (const { id } of mine.filter(x => x.row[1] === champ).slice(0, cfg.timelines)) {
        await fetchTimeline(region, id, entry.puuid);
      }
    }
    players[entry.puuid] = { region: regionKey, checkedAt: now, matchIds: keep };
  }

  async function scanRegion(regionKey) {
    const region = REGIONS[regionKey];
    if (!region) { console.warn(`Région inconnue : ${regionKey}`); return; }
    const entries = [];
    for (const tier of cfg.tiers) {
      const league = await riot.get(region.platform,
        `/lol/league/v4/${TIER_PATH[tier]}/by-queue/RANKED_SOLO_5x5`);
      for (const e of league?.entries || []) {
        if (e.puuid) entries.push({ puuid: e.puuid, tier, lp: e.leaguePoints, wins: e.wins, losses: e.losses });
      }
    }
    entries.sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || b.lp - a.lp);
    ladders[regionKey] = entries;

    const now = Date.now();
    const todo = entries.filter(e => {
      const p = players[e.puuid];
      if (!p) return true;
      if (p.matchIds?.some(id => !isFresh(matches[id]))) return true; // ancien format de cache
      const days = p.otp === false ? cfg.recheckOtherDays : cfg.recheckOtpDays;
      return now - p.checkedAt > days * DAY;
    });
    console.log(`[${region.label}] ${entries.length} joueurs Master+, ${todo.length} à (re)vérifier.`);

    let i = 0, done = 0;
    const worker = async () => {
      while (i < todo.length && !timeUp) {
        const e = todo[i++];
        try { await scanPlayer(regionKey, e); done++; }
        catch (err) {
          if (err instanceof TimeUp || timeUp) { timeUp = true; return; }
          if (err instanceof FatalApiError) throw err;
          // Erreur inattendue sur un joueur : on la note et on passe au suivant
          console.warn(`[${region.label}] joueur ignoré (${err.message})`);
        }
        if (done % 100 === 0) console.log(`[${region.label}] ${done}/${todo.length}`);
      }
    };
    await Promise.all(Array.from({ length: cfg.workersPerRegion }, worker));
    console.log(`[${region.label}] terminé : ${done} joueurs vérifiés${timeUp ? ' (temps écoulé, reprise au prochain passage)' : ''}.`);
  }

  let fatal = null;
  try {
    await Promise.all(cfg.regions.map(r => scanRegion(r).catch(err => {
      if (err instanceof TimeUp) { timeUp = true; return; }
      if (err instanceof FatalApiError) { fatal = err; timeUp = true; return; }
      console.error(`[${r}] scan interrompu :`, err); // on garde ce qui a été trouvé et on publie quand même
    })));
  } finally {
    clearInterval(saving);
    save();
  }

  // --- Analyse ---
  const stats = championStats(matches, statics.legendary);
  const out = [];
  const puuidOf = new Map(); // joueur publié → puuid (le puuid n'est pas publié sur le site)
  for (const [regionKey, entries] of Object.entries(ladders)) {
    for (const e of entries) {
      const p = players[e.puuid];
      if (!p?.matchIds) continue;
      const res = evaluatePlayer(e.puuid, p.matchIds, matches, stats, statics, cfg, skills);
      p.otp = Boolean(res?.otp);
      if (!res?.otp) continue;
      p.firstSeen ||= p.checkedAt || Date.now(); // première détection comme OTP
      out.push({ region: regionKey, tier: e.tier, lp: e.lp, wins: e.wins, losses: e.losses,
        checkedAt: p.checkedAt, firstSeen: p.firstSeen, ...res });
      puuidOf.set(out[out.length - 1], e.puuid);
    }
  }

  // Nettoyage du cache : on garde les parties récentes ou encore utilisées
  const used = new Set(Object.values(players).flatMap(p => p.matchIds || []));
  const cutoff = Date.now() - cfg.matchMaxAgeDays * DAY;
  for (const [id, m] of Object.entries(matches)) {
    if ((m.t < cutoff || !isFresh(m)) && !used.has(id)) delete matches[id];
  }
  for (const k of Object.keys(skills)) if (!matches[k.split(':')[0]]) delete skills[k];
  for (const k of Object.keys(tls)) if (!matches[k.split(':')[0]]) delete tls[k];
  save();

  const usedChamps = new Set(out.map(p => p.champion));
  const usedItems = new Set(out.flatMap(p => p.coreItems.map(i => i.id)));
  const usedKeys = new Set(out.map(p => p.keystone?.id).filter(Boolean));
  const usedRunes = new Set(out.flatMap(p => p.details?.runes?.ids || []));
  const usedSpells = new Set(out.flatMap(p => p.details?.spells?.ids || []));
  const usedChampKeys = new Set(out.flatMap(p => [p.details?.ban?.id,
    ...(p.details?.games || []).map(g => g.vs)]).filter(Boolean));
  for (const p of out) for (const g of p.details?.games || []) for (const i of g.items) usedItems.add(i);
  const champByKey = Object.fromEntries(Object.entries(statics.champions).map(([id, c]) => [c.key, id]));
  for (const k of usedChampKeys) if (champByKey[k]) usedChamps.add(champByKey[k]);
  const pick = (obj, keys) => Object.fromEntries([...keys].filter(k => obj[k]).map(k => [k, obj[k]]));

  // Référence « méta » par champion (toutes les parties Master+ observées) pour le comparateur
  const top = (bucket, games, n) => Object.entries(bucket || {}).sort((a, b) => b[1] - a[1]).slice(0, n)
    .map(([k, c]) => [k, Math.round(1000 * c / games) / 1000]);
  const meta = {};
  for (const champ of new Set(out.map(p => p.champion))) {
    const st = stats[champ];
    if (!st?.games) continue;
    meta[champ] = { games: st.games, roles: top(st.roles, st.games, 5), items: top(st.items, st.games, 8),
      keys: top(st.keys, st.games, 3) };
    meta[champ].items.forEach(([i]) => usedItems.add(i));
    meta[champ].keys.forEach(([k]) => usedKeys.add(Number(k)));
  }

  writeJson(cfg.outFile, {
    generatedAt: Date.now(),
    version: statics.version,
    regions: Object.fromEntries(Object.keys(ladders).map(r => [r, {
      ...REGIONS[r], ladder: ladders[r].length,
      checked: ladders[r].filter(e => players[e.puuid]).length,
    }])),
    thresholds: { otpShare: cfg.otpShare, roleRare: cfg.roleRareShare, itemRare: cfg.itemRareShare,
      minSample: cfg.minSample, minGames: cfg.minGames },
    champions: pick(Object.fromEntries(Object.entries(statics.champions).map(([k, v]) => [k, v.name])), usedChamps),
    items: pick(statics.itemNames, usedItems),
    keystones: pick(statics.keystones, usedKeys),
    runes: statics.runes, trees: statics.trees,
    spells: pick(statics.spells, usedSpells),
    champByKey: pick(champByKey, usedChampKeys),
    matchesAnalysed: Object.keys(matches).length,
    meta,
    players: out,
  });

  // --- Page « Matchups hors poste » : toutes les parties, pas seulement les OTP ---
  const ladderMap = {};
  for (const entries of Object.values(ladders)) for (const e of entries) ladderMap[e.puuid] = { tier: e.tier, lp: e.lp };
  const combos = offRoleGames(matches, stats, statics, cfg, ladderMap);
  const oItems = new Set(), oRunes = new Set(), oSpells = new Set(), oChamps = new Set();
  for (const c of combos) {
    oChamps.add(c.champ);
    for (const g of c.games) {
      g.items.forEach(i => oItems.add(i)); (g.perks || []).forEach(r => oRunes.add(r));
      (g.spells || []).forEach(sp => oSpells.add(sp)); if (g.vs) oChamps.add(g.vs);
    }
  }
  writeJson(cfg.offroleFile, {
    generatedAt: Date.now(), version: statics.version,
    regions: Object.fromEntries(Object.keys(ladders).map(r => [r, REGIONS[r]])),
    matchesAnalysed: Object.keys(matches).length,
    champions: pick(Object.fromEntries(Object.entries(statics.champions).map(([k, v]) => [k, v.name])), oChamps),
    items: pick(statics.itemNames, oItems), runes: pick(statics.runes, oRunes), spells: pick(statics.spells, oSpells),
    combos,
  });
  // --- Style de jeu (fichier séparé, chargé seulement à l'ouverture d'un profil) ---
  const styles = {};
  for (const p of out) {
    const puuid = puuidOf.get(p);
    const games = (players[puuid]?.matchIds || []).map(id => tls[`${id}:${puuid}`])
      .filter(x => x && matches[x.id]?.p.find(r => r[P.puuid] === puuid)?.[P.champ] === p.champion);
    const prof = styleProfile(games, p.role);
    if (prof) styles[`${p.region}:${p.name}#${p.tag}`] = prof;
  }
  writeJson(cfg.stylesFile, { generatedAt: Date.now(), styles });
  console.log(`Style de jeu : ${Object.keys(styles).length} profils.`);

  console.log(`Matchups hors poste : ${combos.length} combinaisons, ${combos.reduce((n, c) => n + c.total, 0)} parties.`);

  const mins = ((Date.now() - started) / 60000).toFixed(1);
  console.log(`OK : ${out.length} OTP trouvés (${out.filter(p => p.roleAtypical).length} hors poste, ` +
    `${out.filter(p => p.buildAtypical).length} build atypique) — ${riot.requests} requêtes, ${mins} min.`);
  if (fatal) throw fatal; // résultats déjà enregistrés, mais on signale l'erreur
}

main().catch(err => {
  console.error(err instanceof FatalApiError ? `ERREUR : ${err.message}` : err);
  process.exit(1);
});

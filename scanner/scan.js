// Point d'entrée : node scanner/scan.js
// 1. lit les ladders Challenger / GM / Master   2. repère les OTP probables (maîtrise)
// 3. télécharge leurs parties récentes (cache)  4. analyse → site/data/players.json
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, REGIONS } from './config.js';
import { RiotClient, TimeUp, FatalApiError } from './riot.js';
import { loadStatic } from './ddragon.js';
import { championStats, evaluatePlayer } from './analyze.js';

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
  const players = readJson(playersFile, {});   // puuid → { region, checkedAt, matchIds, otp }
  const matches = readJson(matchesFile, {});   // matchId → partie compacte
  const save = () => { writeJson(playersFile, players); writeJson(matchesFile, matches); };

  console.log('Chargement des données du jeu…');
  const statics = await loadStatic(cfg.lang);
  console.log(`Patch ${statics.version}, ${Object.keys(statics.legendary).length} objets finis.`);

  const ladders = {};
  let timeUp = false;
  let saving = setInterval(save, 5 * 60000);

  async function fetchMatch(region, id) {
    if (matches[id]) return;
    const m = await riot.get(region.regional, `/lol/match/v5/matches/${id}`);
    if (!m?.info) return;
    matches[id] = {
      t: m.info.gameCreation,
      p: m.info.participants.map(x => [
        x.puuid, x.championName, x.teamPosition || x.individualPosition || '',
        [x.item0, x.item1, x.item2, x.item3, x.item4, x.item5].filter(Boolean).map(String),
        x.perks?.styles?.[0]?.selections?.[0]?.perk || 0,
        x.win ? 1 : 0, x.riotIdGameName || x.summonerName || '?', x.riotIdTagline || '',
      ]),
    };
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
      const days = p.otp === false ? cfg.recheckOtherDays : cfg.recheckOtpDays;
      return now - p.checkedAt > days * DAY;
    });
    console.log(`[${region.label}] ${entries.length} joueurs Master+, ${todo.length} à (re)vérifier.`);

    let i = 0, done = 0;
    const worker = async () => {
      while (i < todo.length && !timeUp) {
        const e = todo[i++];
        try { await scanPlayer(regionKey, e); done++; }
        catch (err) { if (err instanceof TimeUp || timeUp) { timeUp = true; return; } throw err; }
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
      throw err;
    })));
  } finally {
    clearInterval(saving);
    save();
  }

  // --- Analyse ---
  const stats = championStats(matches, statics.legendary);
  const out = [];
  for (const [regionKey, entries] of Object.entries(ladders)) {
    for (const e of entries) {
      const p = players[e.puuid];
      if (!p?.matchIds) continue;
      const res = evaluatePlayer(e.puuid, p.matchIds, matches, stats, statics, cfg);
      p.otp = Boolean(res?.otp);
      if (!res?.otp) continue;
      out.push({ region: regionKey, tier: e.tier, lp: e.lp, wins: e.wins, losses: e.losses,
        checkedAt: p.checkedAt, ...res });
    }
  }

  // Nettoyage du cache : on garde les parties récentes ou encore utilisées
  const used = new Set(Object.values(players).flatMap(p => p.matchIds || []));
  const cutoff = Date.now() - cfg.matchMaxAgeDays * DAY;
  for (const [id, m] of Object.entries(matches)) if (m.t < cutoff && !used.has(id)) delete matches[id];
  save();

  const usedChamps = new Set(out.map(p => p.champion));
  const usedItems = new Set(out.flatMap(p => p.coreItems.map(i => i.id)));
  const usedKeys = new Set(out.map(p => p.keystone?.id).filter(Boolean));
  const pick = (obj, keys) => Object.fromEntries([...keys].filter(k => obj[k]).map(k => [k, obj[k]]));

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
    items: pick(Object.fromEntries(Object.entries(statics.legendary).map(([k, v]) => [k, v.name])), usedItems),
    keystones: pick(statics.keystones, usedKeys),
    matchesAnalysed: Object.keys(matches).length,
    players: out,
  });

  const mins = ((Date.now() - started) / 60000).toFixed(1);
  console.log(`OK : ${out.length} OTP trouvés (${out.filter(p => p.roleAtypical).length} hors poste, ` +
    `${out.filter(p => p.buildAtypical).length} build atypique) — ${riot.requests} requêtes, ${mins} min.`);
  if (fatal) throw fatal; // résultats déjà enregistrés, mais on signale l'erreur
}

main().catch(err => {
  console.error(err instanceof FatalApiError ? `ERREUR : ${err.message}` : err);
  process.exit(1);
});

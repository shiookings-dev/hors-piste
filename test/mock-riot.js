// Faux serveur Riot + Data Dragon pour tester le scanner sans clé API.
// node test/mock-riot.js  → écoute sur http://localhost:9911
import http from 'node:http';

let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = a => a[Math.floor(rnd() * a.length)];

const CHAMPS = {
  Elise:  { role: 'JUNGLE',  items: ['3100', '4645', '3157'], key: 8128 },
  Garen:  { role: 'TOP',     items: ['3071', '3053', '6333'], key: 8010 },
  Ahri:   { role: 'MIDDLE',  items: ['6655', '3020x', '3157'], key: 8112 },
  Jinx:   { role: 'BOTTOM',  items: ['3031', '3094', '3036'], key: 8008 },
  Thresh: { role: 'UTILITY', items: ['3190', '3109', '2065'], key: 8439 },
  Lux:    { role: 'MIDDLE',  items: ['6655', '4645', '3089'], key: 8229 },
};
const SKILLS = 'QWEQQRQEQERRWEEWWW';
const ITEMS = { '3100': 'Fléau de liche', '4645': 'Ombreflamme', '3157': 'Sablier de Zhonya',
  '3071': 'Couperet noir', '3053': 'Force de Sterak', '6333': 'Danse de la mort',
  '6655': 'Compagnon de Luden', '3031': "Lame d'infini", '3094': 'Canon ultrarapide',
  '3036': 'Salutations de Dominik', '3190': 'Médaillon des Solari', '3109': 'Vœu du chevalier',
  '2065': "Hymne de guerre de Shurelya", '3089': 'Coiffe de Rabadon', '3068': 'Cape solaire',
  '3075': "Cotte d'épines", '3020x': 'x' };
const KEYS = { 8128: 'Moisson noire', 8010: 'Conquérant', 8112: 'Électrocution', 8008: 'Tempo mortel',
  8439: 'Après-coup', 8229: 'Comète arcanique', 8437: 'Poigne de l’immortel' };

// Joueurs : quelques OTP atypiques, des OTP classiques, des non-OTP
const players = {};
const regions = ['euw1', 'eun1', 'kr', 'na1'];
let n = 0;
for (const plat of regions) {
  for (let i = 0; i < 40; i++) {
    const id = `p${n++}`;
    let profile;
    if (i === 0) profile = { champ: 'Elise', role: 'TOP', items: ['3068', '3075', '3157'], key: 8437, name: 'ArachnéeTop', spells: [12, 4], ban: 86 };
    else if (i === 1) profile = { champ: 'Ahri', role: 'MIDDLE', items: ['3068', '6655', '3157'], key: 8112, name: 'AhriSolaire' };
    else if (i === 2) profile = { champ: 'Jinx', role: 'MIDDLE', items: CHAMPS.Jinx.items, key: 8008, name: 'JinxMid' };
    else if (i < 10) { const c = pick(Object.keys(CHAMPS)); profile = { champ: c, ...CHAMPS[c], name: `OTP${c}${i}` }; }
    else profile = null; // non-OTP
    players[id] = { plat, tier: i < 5 ? 'CHALLENGER' : i < 15 ? 'GRANDMASTER' : 'MASTER',
      lp: 1500 - i * 30, profile, name: profile?.name || `Joueur${n}` };
  }
}

const matches = {};
let mid = 0;
function makeMatch(pid) {
  const pl = players[pid];
  const parts = [];
  const isOtpGame = pl.profile && rnd() < 0.85;
  const champ = isOtpGame ? pl.profile.champ : pick(Object.keys(CHAMPS));
  const me = isOtpGame ? pl.profile : { ...CHAMPS[champ] };
  parts.push(part(pid, pl.name, champ, me.role, me.items, me.key, pl.profile?.spells));
  for (let k = 0; k < 9; k++) {
    const c = pick(Object.keys(CHAMPS));
    parts.push(part(`filler${Math.floor(rnd() * 1e6)}`, 'Filler', c, rnd() < 0.95 ? CHAMPS[c].role : 'TOP',
      CHAMPS[c].items.filter(() => rnd() < 0.9), CHAMPS[c].key));
  }
  parts.forEach((p, i) => { p.teamId = i < 5 ? 100 : 200; });
  const id = `${pl.plat.toUpperCase()}_${7000000000 + mid++}`;
  const ban = () => ({ championId: pick([103, 222, 412, 99, 60]), pickTurn: 0 });
  const teams = [100, 200].map(teamId => ({ teamId, bans: [1, 2, 3, 4, 5].map(k => ({ ...ban(), pickTurn: k })) }));
  if (pl.profile?.ban) teams[0].bans[0].championId = pl.profile.ban;
  matches[id] = { info: { gameCreation: Date.now() - mid * 3600000, gameDuration: 1500 + Math.floor(rnd() * 900), participants: parts, teams } };
  return id;
}
function part(puuid, name, champ, role, items, key, spells = [4, 14]) {
  const it = [...items.filter(i => i !== '3020x'), 0, 0, 0, 0, 0, 0].slice(0, 6).map(Number);
  return { puuid, riotIdGameName: name, riotIdTagline: 'DEMO', championName: champ, teamPosition: role,
    item0: it[0], item1: it[1], item2: it[2], item3: it[3], item4: it[4], item5: it[5], item6: 3340,
    win: rnd() < 0.55, summoner1Id: spells[0], summoner2Id: spells[1],
    kills: Math.floor(rnd() * 12), deaths: Math.floor(rnd() * 8), assists: Math.floor(rnd() * 14),
    perks: { statPerks: { offense: 5008, flex: 5008, defense: 5011 }, styles: [
      { style: 8400, selections: [{ perk: key }, { perk: 8446 }, { perk: 8429 }, { perk: 8451 }] },
      { style: 8300, selections: [{ perk: 8304 }, { perk: 8345 }] }] } };
}
const history = {};
for (const pid of Object.keys(players)) history[pid] = Array.from({ length: 20 }, () => makeMatch(pid));

const routes = [
  [/^\/dd\/api\/versions\.json$/, () => ['99.1.1']],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/champion\.json$/, () => ({ data: Object.fromEntries(
    Object.keys(CHAMPS).map(c => [c, { id: c, key: String({ Elise: 60, Garen: 86, Ahri: 103, Jinx: 222, Thresh: 412, Lux: 99 }[c]), name: c }])) })],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/item\.json$/, () => ({ data: Object.fromEntries(
    Object.entries(ITEMS).map(([id, name]) => [id, { name, maps: { 11: true }, gold: { purchasable: true, total: 3000 }, tags: [] }])) })],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/runesReforged\.json$/, () => [{ slots: [{ runes:
    Object.entries(KEYS).map(([id, name]) => ({ id: Number(id), name, icon: 'perk-images/x.png' })) }] }]],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/summoner\.json$/, () => ({ data: {
    SummonerFlash: { key: '4', name: 'Saut éclair', image: { full: 'SummonerFlash.png' } },
    SummonerTeleport: { key: '12', name: 'Téléportation', image: { full: 'SummonerTeleport.png' } },
    SummonerDot: { key: '14', name: 'Embrasement', image: { full: 'SummonerDot.png' } } } })],
  [/^\/riot\/\w+\/lol\/match\/v5\/matches\/(\w+)\/timeline$/, (m) => {
    const mt = matches[m[1]]; if (!mt) return null;
    const pids = mt.info.participants.map(p => p.puuid);
    return { metadata: { participants: pids }, info: { frames: [{ events:
      [...SKILLS].map(c => ({ type: 'SKILL_LEVEL_UP', participantId: 1, skillSlot: 'QWER'.indexOf(c) + 1, levelUpType: 'NORMAL' })) }] } };
  }],
  [/^\/meraki$/, () => Object.fromEntries(Object.entries(CHAMPS).map(([c, v]) => [c, { key: c, positions: [v.role === 'UTILITY' ? 'SUPPORT' : v.role] }]))],
  [/^\/riot\/([a-z0-9]+)\/lol\/league\/v4\/(\w+)leagues\/by-queue\/RANKED_SOLO_5x5$/, (m) => {
    const tier = { challenger: 'CHALLENGER', grandmaster: 'GRANDMASTER', master: 'MASTER' }[m[2]];
    return { entries: Object.entries(players).filter(([, p]) => p.plat === m[1] && p.tier === tier)
      .map(([puuid, p]) => ({ puuid, leaguePoints: p.lp, wins: 200, losses: 160 })) };
  }],
  [/^\/riot\/[a-z0-9]+\/lol\/champion-mastery\/v4\/champion-masteries\/by-puuid\/(\w+)\/top/, (m) =>
    players[m[1]].profile ? [{ championPoints: 900000 }, { championPoints: 100000 }]
      : [{ championPoints: 200000 }, { championPoints: 180000 }]],
  [/^\/riot\/\w+\/lol\/match\/v5\/matches\/by-puuid\/(\w+)\/ids/, (m) => history[m[1]]],
  [/^\/riot\/\w+\/lol\/match\/v5\/matches\/(\w+)$/, (m) => matches[m[1]] || null],
];

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  for (const [re, fn] of routes) {
    const m = url.match(re);
    if (m) {
      const body = fn(m);
      res.writeHead(body ? 200 : 404, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(body));
    }
  }
  res.writeHead(404); res.end('null');
}).listen(9911, () => console.log('Mock Riot sur :9911'));

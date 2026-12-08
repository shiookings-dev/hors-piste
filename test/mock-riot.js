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
  Belveth: { role: 'JUNGLE', items: ['3153', '3124', '6333'], key: 8010 },
  Nidalee: { role: 'JUNGLE', items: ['3100', '4645', '3157'], key: 8128 },
  Fiora:  { role: 'TOP',     items: ['6333', '3053', '3071'], key: 8010 },
  Caitlyn: { role: 'BOTTOM', items: ['3031', '3094', '3036'], key: 8008 },
};
// Arbres de runes réels (extrait) pour que l'aperçu ressemble au vrai site
const R = (id, name, icon) => ({ id, name, icon: `perk-images/Styles/${icon}.png` });
const RUNES = [
  { id: 8000, name: 'Précision', icon: 'perk-images/Styles/7201_Precision.png', slots: [
    { runes: [R(8005, 'Attaque soutenue', 'Precision/PressTheAttack/PressTheAttack'), R(8008, 'Tempo mortel', 'Precision/LethalTempo/LethalTempoTemp'), R(8021, 'Jeu de jambes', 'Precision/FleetFootwork/FleetFootwork'), R(8010, 'Conquérant', 'Precision/Conqueror/Conqueror')] },
    { runes: [R(9101, 'Absorption de vie', 'Precision/AbsorbLife/AbsorbLife'), R(9111, 'Triomphe', 'Precision/Triumph'), R(8009, "Présence d'esprit", 'Precision/PresenceOfMind/PresenceOfMind')] },
    { runes: [R(9104, 'Légende : alacrité', 'Precision/LegendAlacrity/LegendAlacrity'), R(9105, 'Légende : hâte', 'Precision/LegendHaste/LegendHaste'), R(9103, 'Légende : lignée', 'Precision/LegendBloodline/LegendBloodline')] },
    { runes: [R(8014, 'Coup de grâce', 'Precision/CoupDeGrace/CoupDeGrace'), R(8017, 'Abattage', 'Precision/CutDown/CutDown'), R(8299, 'Baroud d\'honneur', 'Sorcery/LastStand/LastStand')] }] },
  { id: 8100, name: 'Domination', icon: 'perk-images/Styles/7200_Domination.png', slots: [
    { runes: [R(8112, 'Électrocution', 'Domination/Electrocute/Electrocute'), R(8128, 'Moisson noire', 'Domination/DarkHarvest/DarkHarvest'), R(9923, 'Déluge de lames', 'Domination/HailOfBlades/HailOfBlades')] },
    { runes: [R(8126, 'Coup bas', 'Domination/CheapShot/CheapShot'), R(8139, 'Goût du sang', 'Domination/TasteOfBlood/GreenTerror_TasteOfBlood'), R(8143, 'Impact soudain', 'Domination/SuddenImpact/SuddenImpact')] },
    { runes: [R(8137, 'Sentinelle', 'Domination/SixthSense/SixthSense'), R(8140, 'Souvenir macabre', 'Domination/GrislyMementos/GrislyMementos'), R(8141, 'Vision profonde', 'Domination/DeepWard/DeepWard')] },
    { runes: [R(8135, 'Chasseur de trésors', 'Domination/TreasureHunter/TreasureHunter'), R(8105, 'Chasseur implacable', 'Domination/RelentlessHunter/RelentlessHunter'), R(8106, 'Chasseur ultime', 'Domination/UltimateHunter/UltimateHunter')] }] },
  { id: 8200, name: 'Sorcellerie', icon: 'perk-images/Styles/7202_Sorcery.png', slots: [
    { runes: [R(8214, 'Invocation : Aery', 'Sorcery/SummonAery/SummonAery'), R(8229, 'Comète arcanique', 'Sorcery/ArcaneComet/ArcaneComet'), R(8230, 'Rush de phase', 'Sorcery/PhaseRush/PhaseRush')] },
    { runes: [R(8224, 'Ruban d\'axiome', 'Sorcery/NullifyingOrb/Axiom_Arcanist'), R(8226, 'Bande de flux de mana', 'Sorcery/ManaflowBand/ManaflowBand'), R(8275, 'Cape du nimbus', 'Sorcery/NimbusCloak/6361')] },
    { runes: [R(8210, 'Transcendance', 'Sorcery/Transcendence/Transcendence'), R(8234, 'Célérité', 'Sorcery/Celerity/CelerityTemp'), R(8233, 'Concentration absolue', 'Sorcery/AbsoluteFocus/AbsoluteFocus')] },
    { runes: [R(8237, 'Brûlure', 'Sorcery/Scorch/Scorch'), R(8232, 'Marche sur l\'eau', 'Sorcery/Waterwalking/Waterwalking'), R(8236, 'Tempête menaçante', 'Sorcery/GatheringStorm/GatheringStorm')] }] },
  { id: 8400, name: 'Volonté', icon: 'perk-images/Styles/7204_Resolve.png', slots: [
    { runes: [R(8437, "Poigne de l'immortel", 'Resolve/GraspOfTheUndying/GraspOfTheUndying'), R(8439, 'Après-coup', 'Resolve/VeteranAftershock/VeteranAftershock'), R(8465, 'Gardien', 'Resolve/Guardian/Guardian')] },
    { runes: [R(8446, 'Démolition', 'Resolve/Demolish/Demolish'), R(8463, 'Fontaine de vie', 'Resolve/FontOfLife/FontOfLife'), R(8401, 'Bouclier frappant', 'Resolve/MirrorShell/MirrorShell')] },
    { runes: [R(8429, 'Conditionnement', 'Resolve/Conditioning/Conditioning'), R(8444, 'Second souffle', 'Resolve/SecondWind/SecondWind'), R(8473, 'Ossature', 'Resolve/BonePlating/BonePlating')] },
    { runes: [R(8451, 'Surcroissance', 'Resolve/Overgrowth/Overgrowth'), R(8453, 'Revitalisation', 'Resolve/Revitalize/Revitalize'), R(8242, 'Inébranlable', 'Sorcery/Unflinching/Unflinching')] }] },
  { id: 8300, name: 'Inspiration', icon: 'perk-images/Styles/7203_Whimsy.png', slots: [
    { runes: [R(8351, 'Amélioration glaciale', 'Inspiration/GlacialAugment/GlacialAugment'), R(8360, 'Grimoire déchaîné', 'Inspiration/UnsealedSpellbook/UnsealedSpellbook'), R(8369, 'Premier coup', 'Inspiration/FirstStrike/FirstStrike')] },
    { runes: [R(8306, 'Flashtraption hextech', 'Inspiration/HextechFlashtraption/HextechFlashtraption'), R(8304, 'Chaussures magiques', 'Inspiration/MagicalFootwear/MagicalFootwear'), R(8321, 'Avance de fonds', 'Inspiration/CashBack/CashBack2')] },
    { runes: [R(8313, 'Minuteur parfait', 'Inspiration/PerfectTiming/AlchemistCabinet'), R(8352, 'Distorsion temporelle', 'Inspiration/TimeWarpTonic/TimeWarpTonic'), R(8345, 'Livraison de biscuits', 'Inspiration/BiscuitDelivery/BiscuitDelivery')] },
    { runes: [R(8347, 'Connaissance cosmique', 'Inspiration/CosmicInsight/CosmicInsight'), R(8410, 'Vitesse d\'approche', 'Resolve/ApproachVelocity/ApproachVelocity'), R(8316, 'Jack de tous les métiers', 'Inspiration/JackOfAllTrades/JackofAllTrades2')] }] },
];

const SKILLS = 'QWEQQRQEQERRWEEWWW';
// Petits objets (achats de départ / premier retour) et bottes, pour la chronologie
const SMALL = {
  1055: { name: 'Lame de Doran', gold: { purchasable: true, total: 450 }, tags: [], into: ['x'] },
  2003: { name: 'Potion de soin', gold: { purchasable: true, total: 50 }, tags: ['Consumable'] },
  1036: { name: 'Épée longue', gold: { purchasable: true, total: 350 }, tags: [], into: ['x'] },
  1037: { name: 'Pioche', gold: { purchasable: true, total: 875 }, tags: [], into: ['x'] },
  1001: { name: 'Bottes', gold: { purchasable: true, total: 300 }, tags: ['Boots'], into: ['3047'] },
  3047: { name: 'Coques en acier renforcé', gold: { purchasable: true, total: 1200 }, tags: ['Boots'], from: ['1001'] },
};
const LANE_POS = { TOP: [[1500, 9000], [3000, 12500], [5500, 13500]], MIDDLE: [[6500, 6500], [7500, 7500], [8200, 8200]],
  BOTTOM: [[9000, 1500], [12500, 3000], [13500, 5500]], UTILITY: [[9500, 1500], [12000, 2500], [13500, 5000]],
  JUNGLE: [[4000, 7000], [7000, 4000], [10000, 8000], [5000, 10000]] };
const RIVER = [[4800, 9800], [9800, 4800], [6200, 8800]];
// Chronologie simulée : positions chaque minute, achats, combats, objectifs, balises
function timeline(id) {
  const mt = matches[id]; if (!mt) return null;
  const P = mt.info.participants;
  const prof = players[P[0].puuid]?.profile;
  const roamy = prof?.name === 'ArachnéeTop' || prof?.champ === 'Belveth';
  const mins = Math.floor(mt.info.gameDuration / 60);
  const frames = [];
  const gold = P.map(() => 500), cs = P.map(() => 0), xp = P.map(() => 0);
  for (let m = 0; m <= mins; m++) {
    const events = [];
    const participantFrames = {};
    P.forEach((p, i) => {
      if (m > 1) { gold[i] += 330 + Math.floor(rnd() * 120) + (i === 0 && prof ? 40 : 0); cs[i] += 7 + Math.floor(rnd() * 3); xp[i] += 380 + Math.floor(rnd() * 60); }
      let [x, y] = pick(LANE_POS[p.teamPosition] || LANE_POS.MIDDLE);
      if (i === 0 && m >= 3 && m <= 14 && roamy && rnd() < 0.35) [x, y] = pick(RIVER);
      if (i === 0 && m >= 20 && rnd() < (roamy ? 0.7 : 0.3)) [x, y] = pick([...LANE_POS.TOP, ...LANE_POS.BOTTOM]);
      participantFrames[i + 1] = { participantId: i + 1, position: { x: x + Math.floor(rnd() * 400), y: y + Math.floor(rnd() * 400) },
        totalGold: gold[i], minionsKilled: cs[i], jungleMinionsKilled: 0, xp: xp[i], level: Math.min(18, 1 + Math.floor(m / 1.6)) };
    });
    const T = s => m * 60000 + s * 1000;
    if (m === 0) {
      events.push({ type: 'ITEM_PURCHASED', participantId: 1, itemId: 1055, timestamp: 12000 }, { type: 'ITEM_PURCHASED', participantId: 1, itemId: 2003, timestamp: 13000 });
      [...SKILLS].forEach((c, k) => events.push({ type: 'SKILL_LEVEL_UP', participantId: 1, skillSlot: 'QWER'.indexOf(c) + 1, levelUpType: 'NORMAL', timestamp: k * 90000 }));
    }
    const back = roamy ? 4 : 5;
    if (m === back) events.push({ type: 'ITEM_PURCHASED', participantId: 1, itemId: 1037, timestamp: T(32) }, { type: 'ITEM_PURCHASED', participantId: 1, itemId: 1001, timestamp: T(35) });
    if (m === 8) events.push({ type: 'ITEM_PURCHASED', participantId: 1, itemId: 3047, timestamp: T(10) });
    const it = (P[0].item0 ? [P[0].item0, P[0].item1, P[0].item2] : []).filter(Boolean);
    [[11, 0], [17, 1], [23, 2]].forEach(([mm, k]) => { if (m === mm && it[k]) events.push({ type: 'ITEM_PURCHASED', participantId: 1, itemId: it[k], timestamp: T(20) }); });
    if (m === 6) events.push({ type: 'ELITE_MONSTER_KILL', monsterType: 'HORDE', killerId: rnd() < 0.5 ? 2 : 7, assistingParticipantIds: roamy ? [1] : [], timestamp: T(5) });
    if (m === 9 || m === 15) events.push({ type: 'ELITE_MONSTER_KILL', monsterType: 'DRAGON', killerId: rnd() < 0.6 ? 2 : 7, assistingParticipantIds: rnd() < 0.4 ? [1] : [], timestamp: T(5) });
    if (m >= 5 && m <= 13 && rnd() < 0.25) events.push({ type: 'TURRET_PLATE_DESTROYED', killerId: 1, timestamp: T(15) });
    if (rnd() < 0.5) events.push({ type: 'WARD_PLACED', creatorId: 1, wardType: 'YELLOW_TRINKET', timestamp: T(30) });
    if (m >= 3 && rnd() < 0.18) {
      const pos = participantFrames[1].position;
      events.push(rnd() < 0.55
        ? { type: 'CHAMPION_KILL', killerId: 1, victimId: 6, assistingParticipantIds: rnd() < 0.5 ? [] : [2], position: pos, timestamp: T(40) }
        : { type: 'CHAMPION_KILL', killerId: 6, victimId: 1, assistingParticipantIds: rnd() < 0.5 ? [] : [7], position: pos, timestamp: T(40) });
    }
    if (rnd() < 0.2) events.push({ type: 'CHAMPION_KILL', killerId: 3, victimId: 8, assistingParticipantIds: [], position: { x: 7000, y: 7000 }, timestamp: T(50) });
    frames.push({ timestamp: m * 60000, participantFrames, events });
  }
  return { metadata: { participants: P.map(p => p.puuid) }, info: { frames } };
}
const ITEMS = { '3100': 'Fléau de liche', '4645': 'Ombreflamme', '3157': 'Sablier de Zhonya',
  '3071': 'Couperet noir', '3053': 'Force de Sterak', '6333': 'Danse de la mort',
  '6655': 'Compagnon de Luden', '3031': "Lame d'infini", '3094': 'Canon ultrarapide',
  '3036': 'Salutations de Dominik', '3190': 'Médaillon des Solari', '3109': 'Vœu du chevalier',
  '2065': "Hymne de guerre de Shurelya", '3089': 'Coiffe de Rabadon', '3068': 'Cape solaire',
  '3075': "Cotte d'épines", '3153': 'Lame du roi déchu', '3124': 'Lame enragée de Guinsoo', '3020x': 'x' };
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
    else if (i === 3) profile = { champ: 'Belveth', role: 'TOP', items: ['3153', '3071', '3053'], key: 8010, name: 'VoidQueenTop', spells: [12, 4], ban: 114 };
    else if (i === 4) profile = { champ: 'Caitlyn', role: 'MIDDLE', items: ['3031', '3094', '3036'], key: 8008, name: 'SniperMid' };
    else if (i === 5) profile = { champ: 'Fiora', role: 'BOTTOM', items: ['6333', '3053', '3071'], key: 8010, name: 'DuelistBot' };
    else if (i < 10) { const c = pick(Object.keys(CHAMPS)); profile = { champ: c, ...CHAMPS[c], name: `OTP${c}${i}` }; }
    else profile = null; // non-OTP
    players[id] = { plat, tier: i < 5 ? 'CHALLENGER' : i < 15 ? 'GRANDMASTER' : 'MASTER',
      lp: 1500 - i * 30 + Math.floor(rnd() * 200), profile, name: profile ? `${profile.name}${plat === 'euw1' ? '' : plat.slice(0, 2).toUpperCase()}` : `Joueur${n}` };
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
    Object.keys(CHAMPS).map(c => [c, { id: c, key: String({ Elise: 60, Garen: 86, Ahri: 103, Jinx: 222, Thresh: 412, Lux: 99, Belveth: 200, Nidalee: 76, Fiora: 114, Caitlyn: 51 }[c]), name: c === 'Belveth' ? "Bel'Veth" : c }])) })],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/item\.json$/, () => ({ data: Object.fromEntries(
    Object.entries({ ...ITEMS, ...SMALL }).map(([id, v]) => [id, typeof v === 'string'
      ? { name: v, maps: { 11: true }, gold: { purchasable: true, total: 3000 }, tags: [] }
      : { maps: { 11: true }, ...v }])) })],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/runesReforged\.json$/, () => RUNES],
  [/^\/dd\/cdn\/[^/]+\/data\/[^/]+\/summoner\.json$/, () => ({ data: {
    SummonerFlash: { key: '4', name: 'Saut éclair', image: { full: 'SummonerFlash.png' } },
    SummonerTeleport: { key: '12', name: 'Téléportation', image: { full: 'SummonerTeleport.png' } },
    SummonerDot: { key: '14', name: 'Embrasement', image: { full: 'SummonerDot.png' } } } })],
  [/^\/riot\/\w+\/lol\/match\/v5\/matches\/(\w+)\/timeline$/, (m) => timeline(m[1])],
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

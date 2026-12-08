// Style de jeu : résumé d'une partie à partir de la chronologie Riot (match-v5 timeline),
// puis profil agrégé sur les dernières parties d'un joueur. Fonctions pures (testables).

const MIN = 60000;

// Zones de la Faille de l'invocateur (coordonnées 0–15 000, base bleue en bas à gauche)
export function zone(x, y) {
  if ((x < 2200 && y < 2200) || (x > 12600 && y > 12600)) return 'base';
  if ((x < 2600 && y > 4200) || (y > 12200 && x < 10800) || (x < 4500 && y > 10500)) return 'top';
  if ((y < 2600 && x > 4200) || (x > 12200 && y < 10800) || (x > 10500 && y < 4500)) return 'bot';
  if (Math.abs(x - y) < 2000) return 'mid';
  return 'jungle';
}
export const LANE_OF = { TOP: 'top', MIDDLE: 'mid', BOTTOM: 'bot', UTILITY: 'bot' };
const r100 = v => Math.round(v / 100);

/**
 * Résume une partie pour un joueur.
 * pid / oid : participantId (1–10) du joueur et de son adversaire de lane (ou null).
 */
export function summarizeTimeline(tl, { pid, oid, role, team, win }, statics) {
  const frames = tl?.info?.frames || [];
  if (!frames.length) return null;
  const pf = (i, id) => frames[Math.min(i, frames.length - 1)]?.participantFrames?.[id];
  const cs = f => f ? (f.minionsKilled || 0) + (f.jungleMinionsKilled || 0) : null;
  const at = (min, id, fn) => (frames.length > min ? fn(pf(min, id)) : null);
  const allies = id => (team === 100 ? id <= 5 : id > 5);

  const out = {
    win: win ? 1 : 0, dur: Math.round((frames.length - 1) * 60),
    cs10: at(10, pid, cs), cs15: at(15, pid, cs), g10: at(10, pid, f => f?.totalGold ?? null),
    g15: at(15, pid, f => f?.totalGold ?? null), xp10: at(10, pid, f => f?.xp ?? null),
    d: null, lvl6: null, start: [], back1: null, buys: [], away: 0, roam: [], early: [0, 0, 0],
    solo: 0, deaths: [], obj: {}, plates: 0, towers: 0, wards: 0, kp: [0, 0], side: [0, 0],
    seq: '',
  };
  if (oid) {
    const diff = (min, fn) => (frames.length > min && fn(pf(min, pid)) !== null && fn(pf(min, oid)) !== null)
      ? fn(pf(min, pid)) - fn(pf(min, oid)) : null;
    out.d = { cs10: diff(10, cs), g10: diff(10, f => f?.totalGold ?? null), xp10: diff(10, f => f?.xp ?? null),
      cs15: diff(15, cs), g15: diff(15, f => f?.totalGold ?? null) };
  }

  // Positions minute par minute : sorties de lane (3–14 min) et lanes latérales après 20 min
  const lane = LANE_OF[role];
  for (let m = 1; m < frames.length; m++) {
    const p = pf(m, pid)?.position;
    if (!p) continue;
    const z = zone(p.x, p.y);
    if (lane && m >= 3 && m <= 14 && z !== lane && z !== 'base') {
      out.away++;
      if (out.roam.length < 12) out.roam.push([r100(p.x), r100(p.y)]);
    }
    if (m >= 20 && z !== 'base') { out.side[1]++; if (z === 'top' || z === 'bot') out.side[0]++; }
  }

  // Événements
  const purchases = [];
  for (const f of frames) {
    for (const e of f.events || []) {
      const t = e.timestamp || 0;
      switch (e.type) {
        case 'ITEM_PURCHASED':
          if (e.participantId === pid) purchases.push([t, String(e.itemId)]);
          break;
        case 'ITEM_UNDO':
          if (e.participantId === pid) {
            const i = purchases.map(x => x[1]).lastIndexOf(String(e.beforeId));
            if (i >= 0) purchases.splice(i, 1);
          }
          break;
        case 'SKILL_LEVEL_UP':
          if (e.participantId === pid && e.levelUpType !== 'EVOLVE') {
            out.seq += 'QWER'[e.skillSlot - 1] || '';
            if (e.skillSlot === 4 && out.lvl6 === null) out.lvl6 = Math.round(t / 1000);
          }
          break;
        case 'CHAMPION_KILL': {
          const assists = e.assistingParticipantIds || [];
          const killerAlly = e.killerId && allies(e.killerId);
          const mine = e.killerId === pid || assists.includes(pid);
          if (killerAlly) { out.kp[0]++; if (mine) out.kp[1]++; }
          if (t < 14 * MIN) {
            if (e.killerId === pid) out.early[0]++;
            if (e.victimId === pid) out.early[1]++;
            if (assists.includes(pid)) out.early[2]++;
          }
          if (e.killerId === pid && !assists.length) out.solo++;
          if (e.victimId === pid && e.position && out.deaths.length < 15) {
            out.deaths.push([Math.round(t / 1000), r100(e.position.x), r100(e.position.y), assists.length ? 0 : 1]);
          }
          break;
        }
        case 'ELITE_MONSTER_KILL': {
          const type = e.monsterType === 'HORDE' ? 'grubs' : e.monsterType === 'RIFTHERALD' ? 'herald'
            : e.monsterType === 'DRAGON' ? 'drag' : e.monsterType === 'BARON_NASHOR' ? 'baron' : null;
          if (!type || !e.killerId || !allies(e.killerId)) break;
          const o = (out.obj[type] ||= [0, 0]);
          o[0]++;
          if (e.killerId === pid || (e.assistingParticipantIds || []).includes(pid)) o[1]++;
          break;
        }
        case 'TURRET_PLATE_DESTROYED':
          if (e.killerId === pid) out.plates++;
          break;
        case 'BUILDING_KILL':
          if (e.buildingType === 'TOWER_BUILDING' && (e.killerId === pid || (e.assistingParticipantIds || []).includes(pid))) out.towers++;
          break;
        case 'WARD_PLACED':
          if (e.creatorId === pid && e.wardType !== 'UNDEFINED') out.wards++;
          break;
        default:
      }
    }
  }

  // Achats : départ, premier retour, objets finis (avec la minute)
  out.start = purchases.filter(([t]) => t < 75000).map(([, id]) => id);
  const firstBack = purchases.find(([t]) => t >= 90000);
  if (firstBack) {
    const session = purchases.filter(([t]) => t >= firstBack[0] && t <= firstBack[0] + 25000).map(([, id]) => id);
    const gold = session.reduce((s, id) => s + (statics.itemGold?.[id] || 0), 0);
    out.back1 = { t: Math.round(firstBack[0] / 1000), items: session, gold };
  }
  out.buys = purchases.filter(([, id]) => statics.legendary?.[id] || statics.boots?.[id])
    .map(([t, id]) => [Math.round(t / 1000), id, statics.boots?.[id] ? 1 : 0]);
  return out;
}

// ---------------------------------------------------------------------------
const avg = arr => { const v = arr.filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const rnd = (x, d = 1) => (x === null ? null : Math.round(x * 10 ** d) / 10 ** d);
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const fr = x => String(x).replace('.', ',');
const nf = x => Number(x).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
const sg = x => (x > 0 ? '+' : '') + nf(x);
const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);

/** Profil de style agrégé sur plusieurs parties (résumés produits par summarizeTimeline). */
export function styleProfile(games, role) {
  const g = games.filter(Boolean);
  if (g.length < 2) return null;
  const n = g.length;
  const lane = LANE_OF[role];
  const P = {
    n, role,
    cs10: rnd(avg(g.map(x => x.cs10)), 0), g10: rnd(avg(g.map(x => x.g10)), 0),
    d: {
      cs10: rnd(avg(g.map(x => x.d?.cs10))), g10: rnd(avg(g.map(x => x.d?.g10)), 0),
      xp10: rnd(avg(g.map(x => x.d?.xp10)), 0), g15: rnd(avg(g.map(x => x.d?.g15)), 0),
    },
    lvl6: rnd(avg(g.map(x => x.lvl6)), 0),
    early: g[0].early.map((_, i) => rnd(avg(g.map(x => x.early[i])))),
    solo: rnd(sum(g, x => x.solo) / n),
    back1: { t: rnd(avg(g.map(x => x.back1?.t)), 0), gold: rnd(avg(g.map(x => x.back1?.gold || null)), 0) },
    away: lane ? rnd(avg(g.map(x => x.away))) : null,
    side: (() => { const a = sum(g, x => x.side[0]), b = sum(g, x => x.side[1]); return b >= 10 ? rnd(a / b, 2) : null; })(),
    kp: (() => { const t = sum(g, x => x.kp[0]); return t ? rnd(sum(g, x => x.kp[1]) / t, 2) : null; })(),
    wards: rnd(sum(g, x => x.wards) / Math.max(1, sum(g, x => x.dur) / 60), 2),
    plates: rnd(sum(g, x => x.plates) / n),
    towers: rnd(sum(g, x => x.towers) / n),
    obj: {},
    roam: g.flatMap(x => x.roam).slice(0, 60),
    deaths: g.flatMap(x => x.deaths).slice(0, 40),
    soloDeaths: null,
    games: g.map(x => ({ t: x.t, id: x.id, win: x.win, start: x.start, back1: x.back1, buys: x.buys.slice(0, 7), vs: x.vs || null })),
  };
  for (const k of ['grubs', 'herald', 'drag', 'baron']) {
    const team = sum(g, x => x.obj[k]?.[0] || 0), mine = sum(g, x => x.obj[k]?.[1] || 0);
    if (team) P.obj[k] = { team, mine, rate: rnd(mine / team, 2) };
  }
  const dAll = P.deaths.length;
  if (dAll >= 3) P.soloDeaths = rnd(P.deaths.filter(x => x[3]).length / dAll, 2);

  // Achats les plus fréquents
  const top = list => { const m = new Map(); for (const k of list) if (k) m.set(k, (m.get(k) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0] || null; };
  const startTop = top(g.map(x => x.start.slice().sort().join(',')));
  P.startItems = startTop ? { items: startTop[0].split(',').filter(Boolean), n: startTop[1] } : null;
  const orderTop = top(g.map(x => x.buys.slice(0, 3).map(b => b[1]).join('>')));
  P.order = orderTop && orderTop[0] ? { items: orderTop[0].split('>'), n: orderTop[1] } : null;
  P.firstItem = rnd(avg(g.map(x => x.buys.find(b => !b[2])?.[0] ?? null)), 0);

  P.tags = styleTags(P);
  return P;
}

/** Phrases lisibles, chacune appuyée sur un chiffre réel. */
export function styleTags(P) {
  const T = [];
  const add = (kind, txt, tone = 'n') => T.push({ kind, txt, tone });
  const lane = LANE_OF[P.role];
  // Phase de lane
  if (P.d.g10 !== null) {
    if (P.d.g10 >= 300 || P.d.cs10 >= 8) add('lane', `Prend l'avantage en lane : ${sg(P.d.g10)} or et ${P.d.cs10 > 0 ? '+' : ''}${fr(P.d.cs10)} CS sur son adversaire à 10 min en moyenne`, 'good');
    else if (P.d.g10 <= -300 || P.d.cs10 <= -8) {
      add('lane', `Concède la lane : ${sg(P.d.g10)} or à 10 min en moyenne face à son adversaire` +
        (P.d.g15 !== null && P.d.g15 > P.d.g10 + 150 ? ", mais rattrape une partie de l'écart à 15 min" : ''), 'bad');
    } else add('lane', `Lane équilibrée : ${sg(P.d.g10)} or à 10 min en moyenne face à son adversaire`);
  }
  const [k, d, a] = P.early;
  if (k + d >= 2.5) add('lane', `Lane très active : ${fr(k)} kill${k >= 2 ? 's' : ''} et ${fr(d)} mort${d >= 2 ? 's' : ''} avant 14 min par partie`);
  else if (k + d + a <= 1) add('lane', `Lane calme : peu de combats avant 14 min (${fr(k)} kill, ${fr(d)} mort par partie)`);
  if (P.solo >= 1) add('lane', `${fr(P.solo)} kills en solo par partie`, 'good');
  if (P.lvl6) add('lane', `Niveau 6 vers ${mmss(P.lvl6)} en moyenne`);
  // Retours et achats
  if (P.back1.t) add('back', `Premier retour à la base vers ${mmss(P.back1.t)}` + (P.back1.gold ? ` en dépensant environ ${nf(P.back1.gold)} or` : ''));
  if (P.firstItem) add('back', `Premier objet fini vers ${mmss(P.firstItem)}`);
  // Carte
  if (lane && P.away !== null) {
    if (P.away >= 2.5) add('map', `Quitte souvent sa lane avant 14 min : ${fr(P.away)} min passées ailleurs en moyenne`);
    else if (P.away <= 0.8) add('map', `Reste sur sa lane jusqu'à 14 min (${fr(P.away)} min ailleurs en moyenne)`);
  }
  if (P.side !== null) {
    if (P.side >= 0.55) add('map', `Joue en split-push : ${Math.round(P.side * 100)} % de son temps sur une lane latérale après 20 min`);
    else if (P.side <= 0.3) add('map', `Joue groupé après 20 min : seulement ${Math.round(P.side * 100)} % du temps sur une lane latérale`);
  }
  if (P.kp !== null) {
    if (P.kp >= 0.6) add('map', `Très présent dans les combats : participe à ${Math.round(P.kp * 100)} % des kills de son équipe`, 'good');
    else if (P.kp <= 0.35) add('map', `Joue souvent loin des combats : ${Math.round(P.kp * 100)} % de participation aux kills`);
  }
  // Objectifs
  const o = P.obj;
  if (o.grubs && o.grubs.team >= 3) add('obj', `Présent sur ${Math.round(o.grubs.rate * 100)} % des larves du Néant prises par son équipe`, o.grubs.rate >= 0.6 ? 'good' : 'n');
  if (o.drag && o.drag.team >= 3) add('obj', `Présent sur ${Math.round(o.drag.rate * 100)} % des dragons de son équipe`);
  if (P.plates >= 2) add('obj', `${fr(P.plates)} plaques de tour prises par partie`, 'good');
  // Risques
  if (P.soloDeaths !== null && P.soloDeaths >= 0.5) add('risk', `${Math.round(P.soloDeaths * 100)} % de ses morts sont des 1 contre 1 perdus (voir la carte des morts)`, 'bad');
  if (P.wards >= 0.6) add('risk', `Pose beaucoup de balises : ${fr(P.wards)} par minute`, 'good');
  else if (P.wards <= 0.25) add('risk', `Pose peu de balises : ${fr(P.wards)} par minute`);
  return T;
}

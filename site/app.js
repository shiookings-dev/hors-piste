// Hors-Piste — affichage et filtres. Les données viennent de data/players.json (généré par le scanner).
const ROLE = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support', NONE: '?' };
const TIER = { CHALLENGER: 'Challenger', GRANDMASTER: 'Grandmaster', MASTER: 'Master' };
const TIER_ORDER = { CHALLENGER: 0, GRANDMASTER: 1, MASTER: 2 };
const DD = 'https://ddragon.leagueoflegends.com/cdn';
const $ = s => document.querySelector(s);
const pct = x => (x === null || x === undefined ? '—' : `${Math.round(x * 100)} %`);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};

const state = { q: '', mode: 'any', regions: new Set(), tier: '', role: '', sort: 'score', favOnly: false };
let favs = new Set(store.get('hp-favs', []));
let DATA = null;
const open = new Set();
const SHARDS = { 5008: 'Force adaptative', 5005: "Vitesse d'attaque", 5007: 'Accélération de compétence',
  5002: 'Armure', 5003: 'Résistance magique', 5001: 'PV (selon niveau)', 5010: 'Vitesse de déplacement',
  5011: 'PV', 5013: 'Ténacité et résistance aux ralentissements' };

async function load() {
  if (window.__DATA__) return window.__DATA__;
  const res = await fetch('data/players.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

function header(d) {
  const p = d.players;
  const when = d.generatedAt ? new Date(d.generatedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const cover = Object.values(d.regions || {}).map(r =>
    `${r.label} ${r.ladder ? Math.round(100 * r.checked / r.ladder) : 0} %`).join(' · ');
  $('#meta').innerHTML = `
    <div class="stat"><b>${p.length}</b><small>OTP repérés</small></div>
    <div class="stat s-role"><b>${p.filter(x => x.roleAtypical).length}</b><small>hors poste</small></div>
    <div class="stat s-build"><b>${p.filter(x => x.buildAtypical).length}</b><small>build atypique</small></div>
    <div class="stat"><b style="font-size:14px">${esc(when)}</b><small>Ladder scanné : ${esc(cover)}</small></div>`;

  $('#regions').innerHTML = Object.entries(d.regions || {})
    .map(([k, r]) => `<button data-r="${esc(k)}">${esc(r.label)}</button>`).join('');
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  const list = DATA.players.filter(p => {
    if (state.mode === 'role' && !p.roleAtypical) return false;
    if (state.mode === 'build' && !p.buildAtypical) return false;
    if (state.mode === 'any' && !p.roleAtypical && !p.buildAtypical) return false;
    if (state.regions.size && !state.regions.has(p.region)) return false;
    if (state.tier && p.tier !== state.tier) return false;
    if (state.role && p.role !== state.role) return false;
    if (state.favOnly && !favs.has(key(p))) return false;
    if (q) {
      const hay = `${p.name}#${p.tag} ${p.champion} ${DATA.champions[p.champion] || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const wr = p => p.champWins / Math.max(p.champGames, 1);
  const byLp = (a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || b.lp - a.lp;
  const sorts = {
    score: (a, b) => b.score - a.score || byLp(a, b),
    lp: byLp,
    wr: (a, b) => wr(b) - wr(a) || byLp(a, b),
    otp: (a, b) => b.otpShare - a.otpShare || byLp(a, b),
    recent: (a, b) => b.lastGame - a.lastGame,
  };
  return list.sort(sorts[state.sort]);
}

const key = p => `${p.region}:${p.name}#${p.tag}`;

function links(p) {
  const r = DATA.regions[p.region];
  const id = `${encodeURIComponent(p.name)}-${encodeURIComponent(p.tag)}`;
  return `
    <a href="https://op.gg/lol/summoners/${r.opgg}/${id}" target="_blank" rel="noopener">op.gg</a>
    <a href="https://u.gg/lol/profile/${r.ugg}/${id}/overview" target="_blank" rel="noopener">u.gg</a>
    <a href="https://www.deeplol.gg/summoner/${r.opgg}/${id}" target="_blank" rel="noopener">deeplol</a>`;
}

function row(p) {
  const v = DATA.version;
  const cname = DATA.champions[p.champion] || p.champion;
  const wr = p.champGames ? Math.round(100 * p.champWins / p.champGames) : 0;
  let why = '';
  if (p.roleAtypical) {
    why = p.rolePop !== null
      ? `seulement ${pct(p.rolePop)} des ${esc(cname)} jouent ${ROLE[p.role]}`
      : `${ROLE[p.role]} n'est pas un poste habituel de ${esc(cname)}`;
  } else if (p.rolePop !== null) {
    why = `${pct(p.rolePop)} des ${esc(cname)} jouent ${ROLE[p.role]}`;
  }
  const items = p.coreItems.map(i => {
    const name = DATA.items[i.id] || i.id;
    const title = `${name} — dans ${pct(i.own)} de ses parties` +
      (i.pop !== null ? `, ${pct(i.pop)} des autres ${cname}` : '');
    return `<span class="it ${i.rare ? 'rare' : ''}" data-pop="${pct(i.pop)}" title="${esc(title)}">
      <img src="${DD}/${v}/img/item/${esc(i.id)}.png" alt="${esc(name)}" loading="lazy"></span>`;
  }).join('');
  const k = p.keystone && DATA.keystones[p.keystone.id];
  const key_ = k ? `<span class="it key ${p.keystone.rare ? 'rare' : ''}" data-pop="${pct(p.keystone.pop)}"
      title="${esc(`${k.name} — ${pct(p.keystone.pop)} des autres ${cname}`)}">
      <img src="${DD}/img/${esc(k.icon)}" alt="${esc(k.name)}" loading="lazy"></span>` : '';
  const fav = favs.has(key(p));

  return `<li class="row">
    <div class="champ"><img src="${DD}/${v}/img/champion/${esc(p.champion)}.png" alt="${esc(cname)}" loading="lazy">
      <span class="score" title="Score d'originalité">${p.score}</span></div>
    <div class="who">
      <div class="name">${esc(p.name)} <small>#${esc(p.tag)}</small></div>
      <div class="rank"><span class="reg">${esc(DATA.regions[p.region].label)}</span>
        <span class="tier-${p.tier}">${TIER[p.tier]} ${p.lp} LP</span></div>
    </div>
    <div class="pick">
      <span class="cname">${esc(cname)}</span>
      <span class="pill ${p.roleAtypical ? 'atyp' : ''}">${ROLE[p.role]}</span>
      <span class="why">${why}</span>
    </div>
    <div class="nums"><b>${pct(p.otpShare)}</b> sur ${esc(cname)}<br>
      ${p.champGames} parties · <b>${wr} %</b> WR</div>
    <div class="build">${key_}${items}${p.buildAtypical ? '<span class="tag-build">build atypique</span>' : ''}</div>
    <div class="links"><button class="more" data-open="${esc(key(p))}" aria-expanded="${open.has(key(p))}">Détails ${open.has(key(p)) ? '▴' : '▾'}</button>${links(p)}
      <button class="star ${fav ? 'on' : ''}" data-fav="${esc(key(p))}" title="Favori" aria-pressed="${fav}">★</button></div>
    ${open.has(key(p)) ? details(p, cname) : ''}
  </li>`;
}

const img = (src, alt, cls = '') => `<img class="${cls}" src="${src}" alt="${esc(alt)}" title="${esc(alt)}" loading="lazy">`;
const runeImg = id => { const r = DATA.runes?.[id]; return r ? img(`${DD}/img/${r.icon}`, r.name, 'rune') : ''; };
const champImg = (id, cls = 'mini') => id ? img(`${DD}/${DATA.version}/img/champion/${id}.png`, DATA.champions[id] || id, cls) : '';
const fmtDate = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const fmtDur = d => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;

function skillRow(seq) {
  return `<div class="skills">${[...seq].map((c, i) =>
    `<span class="sk sk-${c}" title="Niveau ${i + 1}">${c}</span>`).join('')}</div>`;
}

function details(p, cname) {
  const d = p.details;
  if (!d) return '<div class="det"><p class="muted">Détails disponibles au prochain scan.</p></div>';
  const r = DATA.regions[p.region];
  const parts = [];

  if (d.runes) {
    const [, , ...rest] = d.runes.ids;
    const prim = rest.slice(0, 4), sec = rest.slice(4, 6), shards = rest.slice(6, 9);
    parts.push(`<section><h4>Runes <small>${Math.round(d.runes.share * 100)} % de ses parties</small></h4>
      <div class="runes"><span class="tree">${runeImg(d.runes.ids[0])}</span>${prim.map((id, i) => runeImg(id).replace('class="rune"', i ? 'class="rune"' : 'class="rune key"')).join('')}</div>
      <div class="runes"><span class="tree">${runeImg(d.runes.ids[1])}</span>${sec.map(runeImg).join('')}</div>
      <div class="shards">${shards.map(id => `<span>${esc(SHARDS[id] || id)}</span>`).join('')}</div></section>`);
  }
  if (d.spells) {
    parts.push(`<section><h4>Sorts d'invocateur <small>${Math.round(d.spells.share * 100)} %</small></h4>
      <div class="spells">${d.spells.ids.map(id => {
        const s = DATA.spells?.[id];
        return s ? `<span>${img(`${DD}/${DATA.version}/img/spell/${s.image}`, s.name, 'spell')}<small>${esc(s.name)}</small></span>` : '';
      }).join('')}</div></section>`);
  }
  if (d.ban) {
    const bid = DATA.champByKey?.[d.ban.id];
    parts.push(`<section><h4>Ban favori</h4><div class="ban">${champImg(bid, 'banimg')}
      <span><b>${esc(DATA.champions[bid] || '?')}</b><small>${d.ban.n} parties sur ${d.ban.of}</small></span></div></section>`);
  }
  if (d.skill) {
    parts.push(`<section class="wide"><h4>Montée des sorts <small>sur ${d.skill.sample} partie${d.skill.sample > 1 ? 's' : ''}</small></h4>
      <p class="order">Maximise <b>${esc(d.skill.order.replace(/>/g, ' › '))}</b></p>${skillRow(d.skill.sequence)}</section>`);
  }

  const vodQ = encodeURIComponent(`${p.name} ${cname}`);
  const games = (d.games || []).map(g => {
    const gid = String(g.id).split('_')[1];
    const vs = DATA.champByKey?.[g.vs];
    return `<tr class="${g.win ? 'w' : 'l'}">
      <td>${fmtDate(g.t)}</td><td class="res">${g.win ? 'Victoire' : 'Défaite'}</td>
      <td>${vs ? `vs ${champImg(vs)}` : '—'}</td>
      <td class="num">${g.kda ? g.kda.join(' / ') : '—'}</td><td class="num">${g.d ? fmtDur(g.d) : ''}</td>
      <td class="gi">${g.items.map(i => img(`${DD}/${DATA.version}/img/item/${i}.png`, DATA.items[i] || i, 'gitem')).join('')}</td>
      <td><a href="https://www.leagueofgraphs.com/match/${r.opgg}/${gid}" target="_blank" rel="noopener">Détail de la partie</a></td>
    </tr>`;
  }).join('');

  return `<div class="det">
    <div class="det-grid">${parts.join('')}</div>
    ${games ? `<h4>Dernières parties sur ${esc(cname)}</h4><div class="scroll"><table class="games">${games}</table></div>` : ''}
    <p class="vod">En direct :
      <a href="https://op.gg/lol/summoners/${r.opgg}/${encodeURIComponent(p.name)}-${encodeURIComponent(p.tag)}/ingame" target="_blank" rel="noopener">partie en cours (op.gg)</a>
      <span class="muted">champions, runes et adversaires de sa partie actuelle, sans vidéo</span></p>
    <p class="vod">Revoir ses parties :
      <a href="https://www.youtube.com/results?search_query=${vodQ}" target="_blank" rel="noopener">YouTube</a>
      <a href="https://www.twitch.tv/search?term=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Twitch</a>
      <a href="https://www.sooplive.co.kr/search?szLocation=total_search&amp;szSearchType=total&amp;szKeyword=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">SOOP</a>
      <a href="https://chzzk.naver.com/search?query=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Chzzk</a>
      <span class="muted">Riot ne fournit pas les vidéos : ces liens cherchent si le joueur stream ou publie ses games (SOOP et Chzzk pour les Coréens).</span></p>
  </div>`;
}

function render() {
  const list = filtered();
  $('#count').textContent = `${list.length} joueur${list.length > 1 ? 's' : ''}`;
  $('#list').innerHTML = list.length
    ? list.slice(0, 400).map(row).join('')
    : '<li class="empty">Aucun joueur ne correspond à ces filtres.</li>';
}

function bind() {
  $('#q').addEventListener('input', e => { state.q = e.target.value; render(); });
  $('#mode').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    state.mode = b.dataset.v;
    document.querySelectorAll('#mode button').forEach(x => x.classList.toggle('on', x === b));
    render();
  });
  $('#regions').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const r = b.dataset.r;
    state.regions.has(r) ? state.regions.delete(r) : state.regions.add(r);
    b.classList.toggle('on', state.regions.has(r));
    render();
  });
  for (const id of ['tier', 'role', 'sort']) {
    $('#' + id).addEventListener('change', e => { state[id] = e.target.value; render(); });
  }
  $('#favOnly').addEventListener('change', e => { state.favOnly = e.target.checked; render(); });
  $('#list').addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) { const k = o.dataset.open; open.has(k) ? open.delete(k) : open.add(k); render(); return; }
    const b = e.target.closest('[data-fav]'); if (!b) return;
    const k = b.dataset.fav;
    favs.has(k) ? favs.delete(k) : favs.add(k);
    store.set('hp-favs', [...favs]);
    render();
  });
}

load().then(d => {
  DATA = d;
  if (d.demo) document.body.insertAdjacentHTML('afterbegin',
    '<div class="demo-banner">Aperçu avec des données de démonstration — les vrais joueurs apparaîtront après le premier scan.</div>');
  header(d); bind(); render();
}).catch(() => {
  $('#list').innerHTML = '<li class="empty">Pas encore de données : le premier scan n\'a pas tourné.</li>';
});

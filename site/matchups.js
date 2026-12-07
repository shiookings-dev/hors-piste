// Hors-Piste — page « Matchups hors poste ». Données : data/offrole.json (généré par le scanner).
const ROLE = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support' };
const TIER = { CHALLENGER: 'Chall', GRANDMASTER: 'GM', MASTER: 'Master' };
const DD = 'https://ddragon.leagueoflegends.com/cdn';
const SHARDS = { 5008: 'Force adaptative', 5005: "Vitesse d'attaque", 5007: 'Accélération de compétence',
  5002: 'Armure', 5003: 'Résistance magique', 5001: 'PV (selon niveau)', 5010: 'Vitesse de déplacement',
  5011: 'PV', 5013: 'Ténacité' };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => `${Math.round(x * 100)} %`;

let D = null;
const state = { combo: null, regions: new Set(), vs: null };

const cname = id => D.champions[id] || id;
const champIco = (id, cls = 'ico') => id ? `<img class="${cls}" src="${DD}/${D.version}/img/champion/${esc(id)}.png" alt="${esc(cname(id))}" title="${esc(cname(id))}" loading="lazy">` : '';
const itemIco = id => `<img class="ico" src="${DD}/${D.version}/img/item/${esc(id)}.png" alt="${esc(D.items[id] || id)}" title="${esc(D.items[id] || id)}" loading="lazy">`;
const runeIco = (id, cls = 'ico r') => { const r = D.runes[id]; return r ? `<img class="${cls}" src="${DD}/img/${esc(r.icon)}" alt="${esc(r.name)}" title="${esc(r.name)}" loading="lazy">` : ''; };
const spellIco = id => { const s = D.spells[id]; return s ? `<img class="ico sm" src="${DD}/${D.version}/img/spell/${esc(s.image)}" alt="${esc(s.name)}" title="${esc(s.name)}" loading="lazy">` : ''; };

function runeSet(p, full) {
  if (!p || !p.length) return '—';
  const [prim, sub, key, r1, r2, r3, s1, s2, ...sh] = p;
  if (!full) return `<span class="runeset">${runeIco(key)}${runeIco(sub, 'ico r sm')}</span>`;
  const shards = sh.map(x => SHARDS[x] || x).join(', ');
  return `<span class="runeset" title="Bonus : ${esc(shards)}">${runeIco(key)}${runeIco(r1, 'ico r sm')}${runeIco(r2, 'ico r sm')}${runeIco(r3, 'ico r sm')}<span class="gap"></span>${runeIco(s1, 'ico r sm')}${runeIco(s2, 'ico r sm')}</span>`;
}

const most = (arr, keyFn) => {
  const c = new Map();
  for (const x of arr) { const k = keyFn(x); if (k == null || k === '') continue; c.set(k, (c.get(k) || 0) + 1); }
  return [...c.entries()].sort((a, b) => b[1] - a[1]);
};

function games() {
  const c = D.combos.find(x => `${x.champ}:${x.role}` === state.combo);
  if (!c) return [c, []];
  return [c, c.games.filter(g => !state.regions.size || state.regions.has(g.region))];
}

function fillCombos() {
  const q = $('#q').value.trim().toLowerCase();
  const list = D.combos.filter(c => !q ||
    `${cname(c.champ)} ${c.champ} ${ROLE[c.role]} ${c.role}`.toLowerCase().includes(q));
  $('#combo').innerHTML = list.map(c => `<option value="${esc(c.champ)}:${esc(c.role)}">${esc(cname(c.champ))} ${ROLE[c.role] || c.role} — ${c.total} partie${c.total > 1 ? 's' : ''} (${pct(c.share)} des ${esc(cname(c.champ))})</option>`).join('')
    || '<option value="">Aucune combinaison</option>';
  if (!list.some(c => `${c.champ}:${c.role}` === state.combo)) state.combo = list[0] ? `${list[0].champ}:${list[0].role}` : null;
  $('#combo').value = state.combo || '';
}

function render() {
  const [c, gs] = games();
  if (!c) { $('#main').innerHTML = '<p class="empty">Aucune combinaison ne correspond.</p>'; return; }
  try { history.replaceState(null, '', `#${c.champ}-${c.role}`); } catch { /* ignoré */ }

  const wins = gs.filter(g => g.win).length;
  const head = `<div class="combo-head">${champIco(c.champ, '')}<div>
    <h2>${esc(cname(c.champ))} ${ROLE[c.role] || c.role}</h2>
    <p>${gs.length} parties affichées sur ${c.total} vues · ${gs.length ? pct(wins / gs.length) : '—'} de victoires ·
      ce poste représente ${pct(c.share)} des parties de ${esc(cname(c.champ))} en Master+</p></div></div>`;

  // Résumé par adversaire
  const byVs = new Map();
  for (const g of gs) { const k = g.vs || '?'; if (!byVs.has(k)) byVs.set(k, []); byVs.get(k).push(g); }
  const rows = [...byVs.entries()].sort((a, b) => b[1].length - a[1].length).map(([vs, list]) => {
    const w = list.filter(g => g.win).length;
    const keyTop = most(list, g => g.perks?.join(','))[0];
    const items = most(list.flatMap(g => g.items), i => i).slice(0, 4).map(([i]) => i);
    const spells = most(list, g => g.spells?.join(','))[0];
    return `<tr class="click ${state.vs === vs ? 'sel' : ''}" data-vs="${esc(vs)}">
      <td>${vs === '?' ? 'Inconnu' : `${champIco(vs)} ${esc(cname(vs))}`}</td>
      <td class="num">${list.length}</td><td class="num">${pct(w / list.length)}</td>
      <td>${keyTop ? runeSet(keyTop[0].split(',').map(Number), true) : '—'}</td>
      <td>${spells ? spells[0].split(',').map(spellIco).join('') : ''}</td>
      <td>${items.map(itemIco).join('')}</td></tr>`;
  }).join('');

  const shown = state.vs ? gs.filter(g => (g.vs || '?') === state.vs) : gs;
  const list = shown.map(g => {
    const r = D.regions[g.region] || { opgg: g.region, label: g.region.toUpperCase() };
    const gid = String(g.id).split('_')[1];
    const pid = `${encodeURIComponent(g.name)}-${encodeURIComponent(g.tag)}`;
    return `<tr class="${g.win ? 'w' : 'l'}">
      <td>${new Date(g.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</td>
      <td><span class="reg">${esc(r.label)}</span></td>
      <td class="who"><a href="https://op.gg/lol/summoners/${esc(r.opgg)}/${pid}" target="_blank" rel="noopener">${esc(g.name)}</a> <small>#${esc(g.tag)}${g.tier ? ` · ${TIER[g.tier]} ${g.lp} LP` : ''}</small></td>
      <td class="res">${g.win ? 'Victoire' : 'Défaite'}</td>
      <td>${g.vs ? `vs ${champIco(g.vs)}` : '—'}</td>
      <td class="num">${g.kda ? g.kda.join(' / ') : ''}</td>
      <td>${runeSet(g.perks, true)}</td>
      <td>${(g.spells || []).map(spellIco).join('')}</td>
      <td>${g.items.map(itemIco).join('')}</td>
      <td><a href="https://www.leagueofgraphs.com/match/${esc(r.opgg)}/${esc(gid)}" target="_blank" rel="noopener">Détail</a></td>
    </tr>`;
  }).join('');

  $('#main').innerHTML = `${head}
    <h3>Par adversaire de lane <small class="muted">— clique sur une ligne pour filtrer les parties</small></h3>
    <div class="scroll"><table class="mu"><tr><th>Adversaire</th><th>Parties</th><th>Victoires</th><th>Runes les plus jouées</th><th>Sorts</th><th>Objets fréquents</th></tr>${rows}</table></div>
    <h3>Parties${state.vs ? ` contre ${esc(state.vs === '?' ? 'adversaire inconnu' : cname(state.vs))} <a href="#" id="allvs" class="muted">(voir toutes)</a>` : ''}</h3>
    <div class="scroll"><table class="mu"><tr><th>Date</th><th></th><th>Joueur</th><th>Résultat</th><th>Matchup</th><th>KDA</th><th>Runes</th><th>Sorts</th><th>Objets</th><th></th></tr>${list || '<tr><td colspan="10">Aucune partie pour ces filtres.</td></tr>'}</table></div>
    <p class="note">Les parties viennent du cache du scanner (joueurs Master+ analysés et leurs adversaires), donc pas de toutes les parties du serveur. La liste se remplit à chaque scan.</p>`;
}

function bind() {
  $('#q').addEventListener('input', () => { fillCombos(); state.vs = null; render(); });
  $('#combo').addEventListener('change', e => { state.combo = e.target.value; state.vs = null; render(); });
  $('#regions').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const r = b.dataset.r; state.regions.has(r) ? state.regions.delete(r) : state.regions.add(r);
    b.classList.toggle('on', state.regions.has(r)); render();
  });
  $('#main').addEventListener('click', e => {
    if (e.target.id === 'allvs') { e.preventDefault(); state.vs = null; render(); return; }
    const tr = e.target.closest('tr[data-vs]'); if (!tr) return;
    state.vs = state.vs === tr.dataset.vs ? null : tr.dataset.vs; render();
  });
}

fetch('data/offrole.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  D = d;
  const when = d.generatedAt ? new Date(d.generatedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  $('#meta').innerHTML = `<div class="stat s-role"><b>${d.combos.length}</b><small>combinaisons hors poste</small></div>
    <div class="stat"><b>${d.combos.reduce((n, c) => n + c.total, 0)}</b><small>parties</small></div>
    <div class="stat"><b style="font-size:14px">${esc(when)}</b><small>${d.matchesAnalysed} parties Master+ analysées</small></div>`;
  $('#regions').innerHTML = Object.entries(d.regions || {}).map(([k, r]) => `<button data-r="${esc(k)}">${esc(r.label)}</button>`).join('');
  const h = decodeURIComponent(location.hash.slice(1)).split('-');
  state.combo = h.length === 2 ? `${h[0]}:${h[1]}` : null;
  fillCombos(); bind(); render();
}).catch(() => {
  $('#main').innerHTML = '<p class="empty">Pas encore de données : cette page se remplira au prochain scan.</p>';
});

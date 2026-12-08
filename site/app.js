// =============================================================================
// Hors-Piste — interface (application d'une page, routage par #/…)
// Données : data/players.json et data/offrole.json, générés par le scanner.
// =============================================================================
(() => {
'use strict';

// ---------- Constantes ----------
const DD = 'https://ddragon.leagueoflegends.com/cdn';
const CD = 'https://raw.communitydragon.org/latest/plugins';
const ROLE = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support', NONE: '?' };
const ROLE_FILE = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'middle', BOTTOM: 'bottom', UTILITY: 'utility' };
const TIER = { CHALLENGER: 'Challenger', GRANDMASTER: 'Grandmaster', MASTER: 'Master' };
const TIER_ORDER = { CHALLENGER: 0, GRANDMASTER: 1, MASTER: 2 };
const RARITY = ['Peu commun', 'Rare', 'Très rare', 'Extrêmement rare']; // < 10 %, < 6 %, < 3 %, < 1 %
const SHARDS = {
  5008: ['Force adaptative', 'StatModsAdaptiveForceIcon.png'], 5005: ["Vitesse d'attaque", 'StatModsAttackSpeedIcon.png'],
  5007: 'Accélération de compétence|StatModsCDRScalingIcon.png', 5002: ['Armure', 'StatModsArmorIcon.png'],
  5003: ['Résistance magique', 'StatModsMagicResIcon.MagicResist_Fix.png'], 5001: ['PV (selon le niveau)', 'StatModsHealthScalingIcon.png'],
  5010: ['Vitesse de déplacement', 'StatModsMovementSpeedIcon.png'], 5011: ['PV', 'StatModsHealthPlusIcon.png'],
  5013: ['Ténacité et résistance aux ralentissements', 'StatModsTenacityIcon.png'],
};
SHARDS[5007] = SHARDS[5007].split('|');
const PAGE = 40;

// ---------- Icônes (tracés Lucide, licence ISC) ----------
const ICONS = {
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  flask: '<path d="M10 2v7.31L4.5 19A2 2 0 0 0 6.24 22h11.52a2 2 0 0 0 1.74-3L14 9.31V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/><path d="M12 22.08V12"/>',
  compare: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><path d="M11 18H8a2 2 0 0 1-2-2V9"/>',
  panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  gem: '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
};
const ic = (name, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
const LOGO = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#151922"/><path d="M9 26V6M17 26V6" stroke="#343C4C" stroke-width="3" stroke-linecap="round"/><path d="M13 22 26 9M19 9h7v7" stroke="#C5F36B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;

// ---------- Utilitaires ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x, digits) => {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  const v = x * 100;
  const d = digits ?? (v > 0 && v < 10 ? 1 : 0);
  return `${v.toFixed(d).replace('.', ',')} %`;
};
const fmtDate = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const fmtDur = d => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const keyOf = p => `${p.region}:${p.name}#${p.tag}`;
const wrOf = p => p.champGames ? p.champWins / p.champGames : 0;
const byLp = (a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || b.lp - a.lp;
const most = (arr, keyFn = x => x) => {
  const m = new Map();
  for (const x of arr) { const k = keyFn(x); if (k === null || k === undefined || k === '') continue; m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------- État ----------
let DATA = null, OFF = null, offPromise = null, STY = null, styPromise = null;
let favs = new Set(store.get('hp-favs', []));
const DEFAULT_F = { q: '', regions: [], tier: '', role: '', sort: 'rare', favOnly: false, view: 'list' };
let F = { ...DEFAULT_F, ...store.get('hp-filters', {}) };
let shown = PAGE;
let collapsed = store.get('hp-nav', false);
const saveF = () => store.set('hp-filters', F);

// ---------- Rendu des petits éléments ----------
const cname = id => DATA.champions?.[id] || OFF?.champions?.[id] || id;
const v = () => DATA.version;
const champImg = (id, cls = 'portrait') => id ? `<img class="${cls}" src="${DD}/${v()}/img/champion/${esc(id)}.png" alt="${esc(cname(id))}" loading="lazy" decoding="async">` : '';
const itemImg = (id, cls = 'ico', tip = true) => {
  const n = DATA.items?.[id] || OFF?.items?.[id] || `Objet ${id}`;
  return `<img class="${cls}" src="${DD}/${v()}/img/item/${esc(id)}.png" alt="${esc(n)}" ${tip ? `title="${esc(n)}"` : ''} loading="lazy" decoding="async">`;
};
const runeImg = (id, cls = 'ico rune-ic') => {
  const r = DATA.runes?.[id] || DATA.keystones?.[id] || OFF?.runes?.[id];
  return r ? `<img class="${cls}" src="${DD}/img/${esc(r.icon)}" alt="${esc(r.name)}" title="${esc(r.name)}" loading="lazy" decoding="async">` : '';
};
const spellImg = (id, cls = 'ico sm') => {
  const s = DATA.spells?.[id] || OFF?.spells?.[id];
  return s ? `<img class="${cls}" src="${DD}/${v()}/img/spell/${esc(s.image)}" alt="${esc(s.name)}" title="${esc(s.name)}" loading="lazy">` : '';
};
const roleImg = (r, cls = 'role') => ROLE_FILE[r]
  ? `<img class="${cls}" src="${CD}/rcp-fe-lol-clash/global/default/assets/images/position-selector/positions/icon-position-${ROLE_FILE[r]}.png" alt="" loading="lazy">` : '';
const tierBadge = p => `<span class="tier tier-${p.tier}"><img src="${CD}/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/${p.tier.toLowerCase()}.svg" alt="" loading="lazy">${TIER[p.tier]} <span>${p.lp} LP</span></span>`;
const regLabel = r => (DATA.regions?.[r]?.label) || (OFF?.regions?.[r]?.label) || r.toUpperCase();

function rarityOf(p) {
  if (!p.roleAtypical) return null;
  if (p.rolePop === null || p.rolePop === undefined) return { lvl: 2, label: 'Poste inhabituel', ref: true };
  const x = p.rolePop;
  const lvl = x < 0.01 ? 4 : x < 0.03 ? 3 : x < 0.06 ? 2 : 1;
  return { lvl, label: RARITY[lvl - 1] };
}
function rarityHtml(p) {
  const r = rarityOf(p);
  if (!r) return '';
  return `<span class="rarity lvl-${r.lvl}"><span class="segs">${[1, 2, 3, 4].map(i => `<i class="${i <= r.lvl ? 'f' : ''}"></i>`).join('')}</span><span class="label">${r.label}</span></span>`;
}
const roleWord = r => ({ TOP: 'au top', JUNGLE: 'en jungle', MIDDLE: 'au mid', BOTTOM: 'en ADC', UTILITY: 'en support' }[r] || '');
function whyText(p) {
  const c = esc(cname(p.champion));
  if (p.roleAtypical) {
    return p.rolePop !== null && p.rolePop !== undefined
      ? `Seulement ${pct(p.rolePop)} des parties de ${c} se jouent ${roleWord(p.role)}`
      : `${ROLE[p.role]} n'est pas un poste habituel de ${c}`;
  }
  return p.rolePop !== null && p.rolePop !== undefined ? `Poste habituel : ${pct(p.rolePop)} des parties de ${c}` : 'Poste habituel';
}
const comboHtml = p => `<span class="combo">${esc(cname(p.champion))}<span class="role-tag ${p.roleAtypical ? 'off' : ''}">${roleImg(p.role)}${ROLE[p.role]}</span></span>`;
function wrHtml(wins, games, label) {
  const w = games ? wins / games : 0;
  const cls = games < 5 ? '' : w >= 0.55 ? 'good' : w < 0.47 ? 'bad' : '';
  return `<div class="wr"><div class="wr-top"><span>${label}</span><b class="${cls}">${games ? pct(w, 0) : '—'}</b></div><div class="wr-bar"><i class="${cls}" style="width:${Math.round(w * 100)}%"></i></div></div>`;
}
function sigHtml(p, max = 5) {
  const k = p.keystone && (DATA.keystones?.[p.keystone.id] || DATA.runes?.[p.keystone.id]);
  const items = p.coreItems.slice(0, max).map(i => {
    const n = DATA.items[i.id] || i.id;
    const tip = `${n} : dans ${pct(i.own, 0)} de ses parties` + (i.pop !== null ? `, ${pct(i.pop)} des autres ${cname(p.champion)}` : '');
    return `<span class="it ${i.rare ? 'rare' : ''}" data-tip="${esc(tip)}">${itemImg(i.id, 'ico', false)}${i.rare ? `<span class="pop">${pct(i.pop, 0)}</span>` : ''}</span>`;
  }).join('');
  const key = k ? `<span class="it ${p.keystone.rare ? 'rare' : ''}" data-tip="${esc(`${k.name} : ${pct(p.keystone.own, 0)} de ses parties` + (p.keystone.pop !== null ? `, ${pct(p.keystone.pop)} des autres ${cname(p.champion)}` : ''))}"><img class="ico rune-ic" src="${DD}/img/${esc(k.icon)}" alt="${esc(k.name)}" loading="lazy">${p.keystone.rare ? `<span class="pop">${pct(p.keystone.pop, 0)}</span>` : ''}</span><span class="sep"></span>` : '';
  return `<div class="sig">${key}${items || '<span class="dim">—</span>'}</div>`;
}
function linksMenu(p, cls = 'btn sm icon') {
  const r = DATA.regions[p.region] || { opgg: p.region, ugg: p.region };
  const id = `${encodeURIComponent(p.name)}-${encodeURIComponent(p.tag)}`;
  const L = [
    ['OP.GG', `https://op.gg/lol/summoners/${r.opgg}/${id}`],
    ['U.GG', `https://u.gg/lol/profile/${r.ugg}/${id}/overview`],
    ['DPM.LOL', `https://dpm.lol/${id}`],
    ['DeepLoL', `https://www.deeplol.gg/summoner/${r.opgg}/${id}`],
  ];
  return `<div class="menu"><button class="${cls}" data-menu aria-haspopup="true" aria-label="Profils externes" title="Profils externes">${ic('ext')}</button>
    <div class="menu-pop" role="menu">${L.map(([n, u]) => `<a role="menuitem" href="${u}" target="_blank" rel="noopener">${n}${ic('ext')}</a>`).join('')}</div></div>`;
}
const favBtn = (p, cls = 'btn sm icon') => {
  const on = favs.has(keyOf(p));
  return `<button class="${cls} star ${on ? 'on' : ''}" data-fav="${esc(keyOf(p))}" aria-pressed="${on}" aria-label="${on ? 'Retirer des favoris' : 'Ajouter aux favoris'}" title="${on ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${ic('star')}</button>`;
};

// ---------- Ligne et carte joueur ----------
function rowHtml(p) {
  const k = esc(keyOf(p));
  return `<div class="row" role="button" tabindex="0" data-open="${k}" aria-label="Profil de ${esc(p.name)}">
    <div class="id">${champImg(p.champion)}<div class="who">
      <div class="name">${esc(p.name)} <small>#${esc(p.tag)}</small></div>
      <div class="meta"><span class="reg">${esc(regLabel(p.region))}</span>${tierBadge(p)}</div></div></div>
    <div class="pk">${comboHtml(p)}<div class="why" title="${esc(whyText(p))}">${whyText(p)}</div>${rarityHtml(p)}</div>
    <div class="perf">${wrHtml(p.champWins, p.champGames, `${p.champGames} parties · ${pct(p.otpShare, 0)} OTP`)}</div>
    <div>${sigHtml(p)}${p.buildAtypical ? '<div style="margin-top:10px"><span class="tag-build">Build atypique</span></div>' : ''}</div>
    <div class="acts">${favBtn(p)}${linksMenu(p)}<button class="btn sm ext" data-open="${k}">Profil ${ic('arrow')}</button></div>
  </div>`;
}
function cardHtml(p) {
  const k = esc(keyOf(p));
  return `<div class="card" role="button" tabindex="0" data-open="${k}" aria-label="Profil de ${esc(p.name)}">
    <div class="top">${champImg(p.champion)}<div class="who" style="min-width:0">
      <div class="name" style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)} <small class="dim">#${esc(p.tag)}</small></div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:2px"><span class="reg">${esc(regLabel(p.region))}</span>${tierBadge(p)}</div></div></div>
    <div class="pk" style="display:grid;gap:4px">${comboHtml(p)}<div class="why" style="font-size:12px;color:var(--text-2)">${whyText(p)}</div>${rarityHtml(p)}</div>
    ${wrHtml(p.champWins, p.champGames, `${p.champGames} parties · ${pct(p.otpShare, 0)} OTP`)}
    <div class="foot">${sigHtml(p, 4)}<div class="acts">${favBtn(p)}${linksMenu(p)}</div></div>
  </div>`;
}

// ---------- Navigation ----------
const NAV = [
  ['Explorer', [
    ['decouvrir', 'Découvrir', 'compass', null],
    ['hors-poste', 'Hors poste', 'route', p => p.roleAtypical],
    ['builds', 'Builds atypiques', 'flask', p => p.buildAtypical],
    ['otp', 'Tous les OTP', 'users', () => true],
    ['favoris', 'Favoris', 'star', p => favs.has(keyOf(p))],
  ]],
  ['Outils', [
    ['champions', 'Champion Explorer', 'layers', null],
    ['objets', 'Build Explorer', 'box', null],
    ['comparateur', 'Comparateur', 'compare', null],
  ]],
];
function renderNav(route) {
  const g = DATA?.generatedAt;
  const ageH = g ? (Date.now() - g) / 3.6e6 : null;
  const when = g ? new Date(g).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
  $('#nav').innerHTML = `
    <a class="logo" href="#/decouvrir" aria-label="Hors-Piste, accueil">${LOGO}<span class="logo-word">Hors<b>-</b>Piste</span></a>
    ${NAV.map(([sec, items]) => `<div class="nav-sec">${sec}</div>${items.map(([id, label, icon, fn]) => {
      const n = DATA && fn ? DATA.players.filter(fn).length : '';
      return `<a class="item ${route === id ? 'on' : ''}" href="#/${id}" title="${label}">${ic(icon)}<span class="label">${label}</span>${n !== '' ? `<span class="n">${n}</span>` : ''}</a>`;
    }).join('')}`).join('')}
    <div class="nav-foot">
      <div class="scan-state" title="Un scan dure environ 5 h 30 et se relance toutes les 6 heures">
        <span class="dot ${ageH !== null && ageH > 14 ? 'late' : ''}"></span>
        <div><b>${ageH === null ? 'Scanner en attente' : ageH > 14 ? 'Scan en retard' : 'Scanner actif'}</b>Mis à jour le ${esc(when)}</div>
      </div>
      <button class="collapse-btn desk" id="collapse" aria-label="${collapsed ? 'Déplier' : 'Réduire'} la navigation">${ic('panel')}<span class="label">Réduire le menu</span></button>
    </div>`;
}

// ---------- Filtres et liste ----------
const MODES = {
  'hors-poste': { title: 'Hors poste', desc: "OTP qui jouent leur champion à un poste que moins de 10 % des joueurs Master+ choisissent.", fn: p => p.roleAtypical },
  'builds': { title: 'Builds atypiques', desc: "OTP dont un objet ou une rune clé est rarement vu sur ce champion (moins de 8 % des builds, 10 % pour la rune).", fn: p => p.buildAtypical },
  'otp': { title: 'Tous les OTP', desc: 'Tous les joueurs Master+ qui jouent au moins 60 % de leurs parties classées sur le même champion.', fn: () => true },
  'favoris': { title: 'Favoris', desc: 'Les joueurs que tu suis. Ils sont enregistrés dans ce navigateur.', fn: p => favs.has(keyOf(p)) },
};
function sorted(list) {
  const rareKey = p => p.roleAtypical ? (p.rolePop ?? 0.05)
    : 1 + Math.min(1, ...p.coreItems.filter(i => i.pop !== null).map(i => i.pop), p.keystone?.pop ?? 1);
  const S = {
    rare: (a, b) => rareKey(a) - rareKey(b) || byLp(a, b),
    lp: byLp,
    wr: (a, b) => (b.champGames >= 5) - (a.champGames >= 5) || wrOf(b) - wrOf(a) || byLp(a, b),
    otp: (a, b) => b.otpShare - a.otpShare || byLp(a, b),
    recent: (a, b) => b.lastGame - a.lastGame,
  };
  return list.sort(S[F.sort] || S.rare);
}
function applyFilters(base) {
  const q = F.q.trim().toLowerCase();
  return base.filter(p => {
    if (F.regions.length && !F.regions.includes(p.region)) return false;
    if (F.tier && p.tier !== F.tier) return false;
    if (F.role && p.role !== F.role) return false;
    if (F.favOnly && !favs.has(keyOf(p))) return false;
    if (q && !`${p.name}#${p.tag} ${p.champion} ${cname(p.champion)}`.toLowerCase().includes(q)) return false;
    return true;
  });
}
function filtersHtml(mode) {
  const regions = Object.entries(DATA.regions || {});
  return `<div class="filters" id="filters">
    <div class="f-row">
      <label class="field">${ic('search')}<span class="sr">Recherche</span><input id="q" type="search" placeholder="Pseudo ou champion" value="${esc(F.q)}" autocomplete="off"><kbd>/</kbd></label>
      <div class="seg" role="group" aria-label="Régions">${regions.map(([k, r]) => `<button data-region="${esc(k)}" class="${F.regions.includes(k) ? 'on' : ''}" aria-pressed="${F.regions.includes(k)}">${esc(r.label)}</button>`).join('')}</div>
      <div class="seg roles" role="group" aria-label="Poste">${Object.keys(ROLE_FILE).map(r => `<button data-role="${r}" class="${F.role === r ? 'on' : ''}" aria-pressed="${F.role === r}" title="${ROLE[r]}">${roleImg(r)}<span class="sr">${ROLE[r]}</span></button>`).join('')}</div>
      <select class="sel" id="tier" aria-label="Rang"><option value="">Tous les rangs</option>${Object.entries(TIER).map(([k, n]) => `<option value="${k}" ${F.tier === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select class="sel" id="sort" aria-label="Tri">${[['rare', 'Les plus rares'], ['lp', 'Meilleur classement'], ['wr', 'Meilleur winrate'], ['otp', 'Plus « one-trick »'], ['recent', 'Joué récemment']].map(([k, n]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      ${mode !== 'favoris' ? `<button class="btn ${F.favOnly ? 'on' : ''}" id="favOnly" aria-pressed="${F.favOnly}">${ic('star')}Favoris</button>` : ''}
      <span class="spacer"></span>
      <div class="seg" role="group" aria-label="Affichage"><button data-view="list" class="${F.view === 'list' ? 'on' : ''}" title="Liste" aria-label="Liste">${ic('list')}</button><button data-view="grid" class="${F.view === 'grid' ? 'on' : ''}" title="Grille compacte" aria-label="Grille compacte">${ic('grid')}</button></div>
    </div>
    <div class="f-meta" id="fmeta"></div>
  </div>`;
}
function activeChips() {
  const c = [];
  if (F.q) c.push(['q', `« ${F.q} »`]);
  for (const r of F.regions) c.push([`region:${r}`, regLabel(r)]);
  if (F.role) c.push(['role', ROLE[F.role]]);
  if (F.tier) c.push(['tier', TIER[F.tier]]);
  if (F.favOnly) c.push(['favOnly', 'Favoris']);
  return c;
}
function renderList(mode) {
  const M = MODES[mode];
  const all = DATA.players.filter(M.fn);
  const list = sorted(applyFilters(all));
  const chips = activeChips();
  $('#fmeta').innerHTML = `<span class="count"><b>${list.length}</b> joueur${list.length > 1 ? 's' : ''}${list.length !== all.length ? ` sur ${all.length}` : ''}</span>
    ${chips.map(([k, l]) => `<button class="chip" data-unset="${esc(k)}" aria-label="Retirer le filtre ${esc(l)}">${esc(l)}${ic('x')}</button>`).join('')}
    ${chips.length ? `<button class="link-btn" id="resetF">${'Réinitialiser'}</button>` : ''}`;
  const box = $('#results');
  if (!list.length) {
    box.innerHTML = mode === 'favoris' && !favs.size
      ? `<div class="empty"><h3>Aucun favori pour l'instant</h3>Clique sur l'étoile d'un joueur pour le suivre ici.</div>`
      : `<div class="empty"><h3>Aucun joueur ne correspond</h3>Essaie d'enlever un filtre${chips.length ? ' ou <button class="link-btn" id="resetF2">réinitialise-les</button>' : ''}.</div>`;
    return;
  }
  const page = list.slice(0, shown);
  box.innerHTML = (F.view === 'grid'
    ? `<div class="grid">${page.map(cardHtml).join('')}</div>`
    : `<div class="list"><div class="list-head"><span>Joueur</span><span>Pick</span><span>Performances</span><span>Build signature</span><span></span></div>${page.map(rowHtml).join('')}</div>`)
    + (list.length > shown ? `<div class="more-wrap"><button class="btn" id="more">Afficher ${Math.min(PAGE, list.length - shown)} joueurs de plus <span class="dim">(${list.length - shown} restants)</span></button></div>` : '');
}
function viewList(mode) {
  const M = MODES[mode];
  $('#view').innerHTML = `<div class="page-head"><div><h1>${M.title}</h1><p>${M.desc}</p></div></div>${filtersHtml(mode)}<div id="results"></div>`;
  shown = PAGE;
  renderList(mode);
  const rerender = () => { saveF(); shown = PAGE; renderList(mode); };
  $('#q').addEventListener('input', e => { F.q = e.target.value; rerender(); });
  $('#tier').addEventListener('change', e => { F.tier = e.target.value; rerender(); });
  $('#sort').addEventListener('change', e => { F.sort = e.target.value; rerender(); });
  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.region) { const r = b.dataset.region; F.regions = F.regions.includes(r) ? F.regions.filter(x => x !== r) : [...F.regions, r]; b.classList.toggle('on'); b.setAttribute('aria-pressed', F.regions.includes(r)); }
    else if (b.dataset.role) { F.role = F.role === b.dataset.role ? '' : b.dataset.role; $$('[data-role]').forEach(x => { x.classList.toggle('on', x.dataset.role === F.role); x.setAttribute('aria-pressed', x.dataset.role === F.role); }); }
    else if (b.dataset.view) { F.view = b.dataset.view; $$('[data-view]').forEach(x => x.classList.toggle('on', x === b)); }
    else if (b.id === 'favOnly') { F.favOnly = !F.favOnly; b.classList.toggle('on', F.favOnly); b.setAttribute('aria-pressed', F.favOnly); }
    else if (b.dataset.unset) {
      const k = b.dataset.unset;
      if (k.startsWith('region:')) F.regions = F.regions.filter(x => x !== k.slice(7)); else F[k] = k === 'favOnly' ? false : '';
      return viewList(mode);
    } else if (b.id === 'resetF') { F = { ...DEFAULT_F, view: F.view, sort: F.sort }; saveF(); return viewList(mode); }
    else return;
    rerender();
  });
  $('#results').addEventListener('click', e => {
    if (e.target.closest('#more')) { shown += PAGE; renderList(mode); }
    if (e.target.closest('#resetF2')) { F = { ...DEFAULT_F, view: F.view, sort: F.sort }; saveF(); viewList(mode); }
  });
}

// ---------- Découvrir ----------
function miniRow(p, i, val) {
  return `<button class="mini" data-open="${esc(keyOf(p))}"><span class="rk">${i + 1}</span>
    <span class="mid">${champImg(p.champion, 'portrait sm')}<span style="min-width:0"><span style="display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)} <span class="dim" style="font-weight:400">#${esc(p.tag)}</span></span>
      <span style="display:flex;gap:8px;align-items:center;font-size:12px;color:var(--text-2)"><span class="reg">${esc(regLabel(p.region))}</span>${esc(cname(p.champion))} ${ROLE[p.role]}</span></span></span>
    <span class="val">${val}</span></button>`;
}
function panel(icon, title, hint, items, empty) {
  return `<section class="panel"><div class="panel-h">${ic(icon)}<h2>${title}</h2><p>${hint}</p></div>${items || `<div class="empty" style="border:0">${empty}</div>`}</section>`;
}
function viewDiscover() {
  const P = DATA.players;
  const atyp = P.filter(p => p.roleAtypical || p.buildAtypical);
  const regions = Object.values(DATA.regions || {});
  // Pick exotique du jour : tiré parmi les 30 associations les plus rares, change chaque jour
  const pool = P.filter(p => p.roleAtypical).sort((a, b) => (a.rolePop ?? 0.05) - (b.rolePop ?? 0.05)).slice(0, 30);
  const today = new Date().toLocaleDateString('fr-CA');
  const potd = pool.length ? pool[hash(today) % pool.length] : null;
  const breakers = atyp.filter(p => p.champGames >= 8).sort((a, b) => wrOf(b) - wrOf(a) || b.champGames - a.champGames).slice(0, 6);
  const hof = atyp.slice().sort(byLp).slice(0, 6);
  const gems = P.filter(p => p.roleAtypical && p.tier === 'MASTER').sort((a, b) => (a.rolePop ?? 0.05) - (b.rolePop ?? 0.05) || b.lp - a.lp).slice(0, 6);
  const fresh = atyp.filter(p => p.firstSeen).sort((a, b) => b.firstSeen - a.firstSeen).slice(0, 6);

  $('#view').innerHTML = `
    <header class="hero">
      <div><h1>Découvrez ceux qui défient la méta.</h1>
        <p>Hors-Piste repère, dans les ladders Master, Grandmaster et Challenger, les joueurs qui ont choisi un seul champion et le jouent à un poste ou avec un build que presque personne n'utilise.</p></div>
      <div class="kpis">
        <div class="kpi"><b>${P.length}</b><small>OTP détectés</small></div>
        <div class="kpi k-role"><b>${P.filter(p => p.roleAtypical).length}</b><small>hors poste</small></div>
        <div class="kpi k-build"><b>${P.filter(p => p.buildAtypical).length}</b><small>builds atypiques</small></div>
        <div class="kpi"><b>${regions.length}</b><small>régions analysées</small></div>
      </div>
      <div class="coverage">${regions.map(r => `<span class="cov" title="${r.checked} joueurs vérifiés sur ${r.ladder}"><span class="reg">${esc(r.label)}</span><span class="bar"><i style="width:${r.ladder ? Math.round(100 * r.checked / r.ladder) : 0}%"></i></span><span class="mono">${r.ladder ? Math.round(100 * r.checked / r.ladder) : 0} %</span></span>`).join('')}<span class="dim">part du ladder Master+ déjà analysée</span></div>
    </header>
    <div class="disc">
      ${potd ? `<article class="potd" data-open="${esc(keyOf(potd))}" tabindex="0" role="button" aria-label="Pick exotique du jour : ${esc(potd.name)}">
        <div class="bg" style="background-image:url('${DD}/img/champion/splash/${esc(potd.champion)}_0.jpg')"></div>
        <div><div class="eyebrow">${ic('calendar')}Pick exotique du jour</div>
          <h2>${esc(cname(potd.champion))} <span class="combo"><span class="role-tag off">${roleImg(potd.role)}${ROLE[potd.role]}</span></span></h2>
          <div class="line"><b>${esc(potd.name)}</b> #${esc(potd.tag)} · ${esc(regLabel(potd.region))} · ${TIER[potd.tier]} ${potd.lp} LP</div>
          <div class="line" style="margin-top:4px">${whyText(potd)}</div></div>
        <div class="stats"><div><b>${pct(wrOf(potd), 0)}</b><small>winrate (${potd.champGames} parties)</small></div><div><b>${pct(potd.otpShare, 0)}</b><small>de ses parties</small></div><div>${rarityHtml(potd)}</div></div>
      </article>` : ''}
      ${panel('zap', 'Meta Breakers', 'meilleur winrate, 8 parties min.', breakers.map((p, i) => miniRow(p, i, `${pct(wrOf(p), 0)}<small>${p.champGames} parties</small>`)).join(''), 'Pas encore assez de parties analysées.')}
      ${panel('trophy', 'Hall of Fame', 'les mieux classés', hof.map((p, i) => miniRow(p, i, `<span class="tier-${p.tier}">${p.lp} LP</span><small>${TIER[p.tier]}</small>`)).join(''), 'Aucun joueur atypique pour l\'instant.')}
      ${panel('gem', 'Hidden Gems', 'Master, picks les plus rares', gems.map((p, i) => miniRow(p, i, `${p.rolePop !== null ? pct(p.rolePop) : '—'}<small>des ${esc(cname(p.champion))} à ce poste</small>`)).join(''), 'Aucun joueur Master hors poste pour l\'instant.')}
      ${panel('sparkles', 'Nouveaux talents', 'détectés récemment', fresh.map((p, i) => miniRow(p, i, `${fmtDate(p.firstSeen)}<small>détecté</small>`)).join(''), 'La date de détection apparaîtra au prochain scan.')}
    </div>`;
}

// ---------- Explorateur de champions (+ matchups hors poste) ----------
function loadOff() {
  if (OFF) return Promise.resolve(OFF);
  if (!offPromise) offPromise = fetch('data/offrole.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null).then(d => (OFF = d || { combos: [], champions: {} }));
  return offPromise;
}
function viewChampions(champ, role) {
  $('#view').innerHTML = `<div class="page-head"><div><h1>Champion Explorer</h1><p>Tous les postes inhabituels d'un champion : les OTP détectés et chaque partie Master+ jouée à ce poste, quel que soit le joueur.</p></div></div><div class="sk" style="height:200px"></div>`;
  loadOff().then(() => {
    const counts = new Map();
    for (const p of DATA.players) { const c = counts.get(p.champion) || { otp: 0, games: 0 }; c.otp++; counts.set(p.champion, c); }
    for (const c of OFF.combos) { const x = counts.get(c.champ) || { otp: 0, games: 0 }; x.games += c.total; counts.set(c.champ, x); }
    const champs = [...counts.entries()].sort((a, b) => cname(a[0]).localeCompare(cname(b[0]), 'fr'));
    const q = store.get('hp-cq', '');
    $('#view').innerHTML = `<div class="page-head"><div><h1>Champion Explorer</h1><p>Tous les postes inhabituels d'un champion : les OTP détectés et chaque partie Master+ jouée à ce poste, quel que soit le joueur.</p></div>
      <label class="field">${ic('search')}<input id="cq" type="search" placeholder="Chercher un champion" value="${esc(q)}" autocomplete="off"></label></div>
      <div class="champ-grid" id="cgrid">${champs.map(([id, c]) => `<button class="champ-tile ${id === champ ? 'on' : ''}" data-champ="${esc(id)}" data-name="${esc(cname(id).toLowerCase())} ${esc(id.toLowerCase())}">${champImg(id, '')}<span>${esc(cname(id))}</span><span class="n">${c.otp} OTP<br>${c.games} parties</span></button>`).join('') || '<div class="empty">Pas encore de données.</div>'}</div>
      <div id="cdetail"></div>`;
    const filt = () => { const v2 = $('#cq').value.trim().toLowerCase(); store.set('hp-cq', v2); $$('.champ-tile').forEach(t => { t.hidden = v2 && !t.dataset.name.includes(v2); }); };
    $('#cq').addEventListener('input', filt); filt();
    $('#cgrid').addEventListener('click', e => { const t = e.target.closest('[data-champ]'); if (t) location.hash = `#/champions/${t.dataset.champ}`; });
    if (champ) renderChampion(champ, role);
  });
}
function renderChampion(champ, role) {
  const meta = DATA.meta?.[champ];
  const combos = OFF.combos.filter(c => c.champ === champ);
  const otps = DATA.players.filter(p => p.champion === champ).sort((a, b) => (b.roleAtypical - a.roleAtypical) || byLp(a, b));
  if (!role && combos[0]) role = combos[0].role;
  const combo = combos.find(c => c.role === role);
  const offRoles = new Set(combos.map(c => c.role));
  const dist = meta?.roles?.length ? meta.roles : combos.map(c => [c.role, c.share]);
  $('#cdetail').innerHTML = `
    <div class="section-t" style="margin-top:28px">${champImg(champ, 'portrait sm')}${esc(cname(champ))}<small>${meta ? `${meta.games} parties Master+ observées` : ''}</small></div>
    <div class="p-body" style="padding:0;gap:16px;align-items:start">
      <div class="box c-5"><h3>Répartition par poste</h3><div class="roles-dist">${dist.map(([r, s]) => `<div class="rd ${offRoles.has(r) ? 'off' : ''}"><span class="cell-ic">${roleImg(r)}${ROLE[r] || r}</span><span class="b"><i style="width:${Math.max(1, Math.round(s * 100))}%"></i></span><span class="v">${pct(s)}</span></div>`).join('') || '<span class="dim">Pas encore de statistiques.</span>'}</div>
        <p class="note">En vert : postes rares (moins de 10 % des parties).</p></div>
      <div class="box c-7"><h3>OTP de ${esc(cname(champ))} <small>${otps.length} détecté${otps.length > 1 ? 's' : ''}</small></h3>
        ${otps.length ? otps.slice(0, 8).map((p, i) => miniRow(p, i, `${pct(wrOf(p), 0)}<small>${p.champGames} parties</small>`)).join('').replaceAll('class="mini"', 'class="mini" style="padding-left:0;padding-right:0"') : '<span class="dim">Aucun OTP détecté pour l\'instant.</span>'}</div>
    </div>
    <div class="section-t">Parties hors poste<small>tous les joueurs, pas seulement les OTP</small></div>
    ${combos.length ? `<div class="combo-tabs">${combos.map(c => `<a class="btn ${c.role === role ? 'on' : ''}" href="#/champions/${esc(champ)}/${c.role}">${roleImg(c.role)}${ROLE[c.role]} <span class="mono dim">${c.total}</span></a>`).join('')}</div>
      <div id="mu" style="margin-top:16px"></div>` : `<div class="empty">Aucune partie de ${esc(cname(champ))} à un poste rare n'a encore été vue.</div>`}`;
  if (combo) renderMatchups(combo);
  $('#cdetail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function renderMatchups(c, vsSel = null) {
  const gs = c.games;
  const byVs = new Map();
  for (const g of gs) { const k = g.vs || '?'; if (!byVs.has(k)) byVs.set(k, []); byVs.get(k).push(g); }
  const rows = [...byVs.entries()].sort((a, b) => b[1].length - a[1].length).map(([vs, list]) => {
    const w = list.filter(g => g.win).length;
    const page = most(list, g => g.perks?.join(','))[0];
    const items = most(list.flatMap(g => g.items)).slice(0, 4).map(([i]) => i);
    const sp = most(list, g => g.spells?.join(','))[0];
    const pr = page ? page[0].split(',').map(Number) : [];
    return `<tr class="click ${vsSel === vs ? 'sel' : ''}" data-vs="${esc(vs)}">
      <td><span class="cell-ic">${vs === '?' ? '<span class="dim">Inconnu</span>' : `${champImg(vs, 'portrait xs')}${esc(cname(vs))}`}</span></td>
      <td class="num">${list.length}</td><td class="num">${pct(w / list.length, 0)}</td>
      <td><span class="cell-ic">${pr.length ? runeImg(pr[2]) + [3, 4, 5].map(i => runeImg(pr[i], 'ico sm rune-ic')).join('') + '<span style="width:6px"></span>' + [6, 7].map(i => runeImg(pr[i], 'ico sm rune-ic')).join('') : '—'}</span></td>
      <td><span class="cell-ic">${sp ? sp[0].split(',').map(x => spellImg(x)).join('') : ''}</span></td>
      <td><span class="items">${items.map(i => itemImg(i)).join('')}</span></td></tr>`;
  }).join('');
  const list = vsSel ? gs.filter(g => (g.vs || '?') === vsSel) : gs;
  const gamesRows = list.map(g => {
    const r = DATA.regions[g.region] || OFF.regions?.[g.region] || { opgg: g.region, label: g.region.toUpperCase() };
    const id = `${encodeURIComponent(g.name)}-${encodeURIComponent(g.tag)}`;
    const k = g.kda || [0, 0, 0];
    return `<tr class="${g.win ? 'w' : 'l'}">
      <td class="${g.win ? 'res-w' : 'res-l'}">${g.win ? 'Victoire' : 'Défaite'}</td><td>${fmtDate(g.t)}</td>
      <td><span class="cell-ic"><span class="reg">${esc(r.label)}</span><a href="https://op.gg/lol/summoners/${esc(r.opgg)}/${id}" target="_blank" rel="noopener">${esc(g.name)}</a><span class="dim">#${esc(g.tag)}</span>${g.tier ? `<span class="tier tier-${g.tier}">${g.lp} LP</span>` : ''}</span></td>
      <td>${g.vs ? `<span class="vs">vs ${champImg(g.vs, 'portrait xs')}</span>` : '—'}</td>
      <td class="num kda"><b>${k[0]}</b> / <span class="dd">${k[1]}</span> / <b>${k[2]}</b></td>
      <td><span class="cell-ic">${g.perks?.length ? runeImg(g.perks[2]) + runeImg(g.perks[1], 'ico sm rune-ic') : ''}</span></td>
      <td><span class="cell-ic">${(g.spells || []).map(x => spellImg(x)).join('')}</span></td>
      <td><span class="items">${g.items.map(i => itemImg(i)).join('')}</span></td>
      <td><a href="https://www.leagueofgraphs.com/match/${esc(r.opgg)}/${esc(String(g.id).split('_')[1])}" target="_blank" rel="noopener" class="muted">Détail</a></td></tr>`;
  }).join('');
  $('#mu').innerHTML = `
    <div class="section-t" style="margin-top:0">Par adversaire de lane<small>clique sur un adversaire pour filtrer les parties</small></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Adversaire</th><th class="num">Parties</th><th class="num">Victoires</th><th>Page de runes la plus jouée</th><th>Sorts</th><th>Objets fréquents</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="section-t">Parties${vsSel ? ` contre ${esc(vsSel === '?' ? 'adversaire inconnu' : cname(vsSel))} <button class="link-btn" data-vs="${esc(vsSel)}">voir toutes</button>` : ''}<small>${list.length} sur ${c.total} vues</small></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Résultat</th><th>Date</th><th>Joueur</th><th>Matchup</th><th class="num">K / D / A</th><th>Runes</th><th>Sorts</th><th>Objets finaux</th><th></th></tr></thead><tbody>${gamesRows}</tbody></table></div>
    <p class="note">Ces parties viennent du cache du scanner (joueurs Master+ analysés, leurs coéquipiers et adversaires) : ce n'est pas la totalité des parties du serveur. Les objets affichés sont l'inventaire de fin de partie, pas l'ordre d'achat.</p>`;
  $('#mu').onclick = e => { const t = e.target.closest('[data-vs]'); if (t) renderMatchups(c, vsSel === t.dataset.vs ? null : t.dataset.vs); };
}

// ---------- Build Explorer ----------
function viewItems() {
  const agg = new Map();
  for (const p of DATA.players) {
    const add = (kind, id, pop, own) => {
      if (pop === null || pop === undefined || pop >= 0.15) return;
      const k = `${p.champion}|${kind}|${id}`;
      const a = agg.get(k) || { champ: p.champion, kind, id, pops: [], players: [] };
      a.pops.push(pop); a.players.push({ p, own }); agg.set(k, a);
    };
    for (const i of p.coreItems) add('item', i.id, i.pop, i.own);
    if (p.keystone) add('rune', p.keystone.id, p.keystone.pop, p.keystone.own);
  }
  const rows = [...agg.values()].map(a => ({ ...a, pop: a.pops.reduce((x, y) => x + y, 0) / a.pops.length }))
    .sort((a, b) => a.pop - b.pop || b.players.length - a.players.length);
  const q = store.get('hp-iq', '');
  $('#view').innerHTML = `<div class="page-head"><div><h1>Build Explorer</h1><p>Les associations champion + objet (ou rune clé) les plus improbables, construites régulièrement par des OTP Master+. Le pourcentage indique la part des autres joueurs du champion qui font ce choix.</p></div>
    <label class="field">${ic('search')}<input id="iq" type="search" placeholder="Champion ou objet" value="${esc(q)}" autocomplete="off"></label></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Champion</th><th>Choix</th><th class="num">Vu chez les autres</th><th>Joueurs qui le font</th><th class="num">Winrate de ces joueurs</th></tr></thead><tbody id="irows"></tbody></table></div>
    <p class="note">Seuls les choix vus dans moins de 15 % des parties du champion apparaissent. Un objet compte s'il est présent dans au moins 40 % des parties du joueur.</p>`;
  const draw = () => {
    const s = $('#iq').value.trim().toLowerCase(); store.set('hp-iq', s);
    const nameOf = r => r.kind === 'item' ? (DATA.items[r.id] || r.id) : (DATA.keystones?.[r.id]?.name || DATA.runes?.[r.id]?.name || r.id);
    const list = rows.filter(r => !s || `${cname(r.champ)} ${r.champ} ${nameOf(r)}`.toLowerCase().includes(s)).slice(0, 200);
    $('#irows').innerHTML = list.map(r => {
      const w = r.players.reduce((n, x) => n + x.p.champWins, 0), g = r.players.reduce((n, x) => n + x.p.champGames, 0);
      return `<tr><td><span class="cell-ic">${champImg(r.champ, 'portrait xs')}${esc(cname(r.champ))}</span></td>
        <td><span class="cell-ic">${r.kind === 'item' ? itemImg(r.id) : runeImg(Number(r.id))}${esc(nameOf(r))}${r.kind === 'rune' ? ' <span class="dim">(rune)</span>' : ''}</span></td>
        <td class="num" style="color:var(--build)">${pct(r.pop)}</td>
        <td>${r.players.slice(0, 3).map(x => `<button class="link-btn" data-open="${esc(keyOf(x.p))}">${esc(x.p.name)}</button>`).join(', ')}${r.players.length > 3 ? ` <span class="dim">+${r.players.length - 3}</span>` : ''}</td>
        <td class="num">${g ? pct(w / g, 0) : '—'}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="dim">Aucune association ne correspond.</td></tr>';
  };
  $('#iq').addEventListener('input', draw); draw();
}

// ---------- Comparateur ----------
function viewCompare(k) {
  const cands = DATA.players.filter(p => DATA.meta?.[p.champion]).sort((a, b) => (b.roleAtypical || b.buildAtypical) - (a.roleAtypical || a.buildAtypical) || byLp(a, b));
  const p = DATA.players.find(x => keyOf(x) === k) || cands[0];
  if (!p) { $('#view').innerHTML = '<div class="page-head"><div><h1>Comparateur</h1></div></div><div class="empty"><h3>Pas encore de données</h3>Le comparateur sera disponible après le prochain scan.</div>'; return; }
  const m = DATA.meta?.[p.champion];
  const metaItems = (m?.items || []).filter(([, sh]) => sh >= 0.2); // « build méta » = objets dans au moins 20 % des parties
  const metaIds = new Set(metaItems.map(([i]) => i));
  const ownIds = new Set(p.coreItems.map(i => i.id));
  const shared = p.coreItems.filter(i => metaIds.has(i.id)).length;
  const keyName = id => DATA.keystones?.[id]?.name || DATA.runes?.[id]?.name || id;
  const left = p.coreItems.map(i => `<div class="cmp-row">${itemImg(i.id)}<span class="nm">${esc(DATA.items[i.id] || i.id)}<small class="${metaIds.has(i.id) ? 'shared' : 'only'}">${metaIds.has(i.id) ? 'aussi dans le build méta' : `absent du build méta · ${pct(i.pop)} des autres joueurs`}</small></span><span class="v">${pct(i.own, 0)}</span></div>`).join('');
  const right = metaItems.map(([i, s]) => `<div class="cmp-row">${itemImg(i)}<span class="nm">${esc(DATA.items[i] || i)}<small class="${ownIds.has(i) ? 'shared' : 'only'}">${ownIds.has(i) ? 'aussi chez lui' : 'il ne le construit pas'}</small></span><span class="v">${pct(s, 0)}</span></div>`).join('');
  const metaKey = m?.keys?.[0];
  $('#view').innerHTML = `<div class="page-head"><div><h1>Comparateur</h1><p>Le build d'un OTP comparé à ce que font les autres joueurs Master+ du même champion (tous postes confondus).</p></div>
    <select class="sel" id="cmpSel" aria-label="Joueur à comparer" style="min-width:280px">${cands.map(x => `<option value="${esc(keyOf(x))}" ${x === p ? 'selected' : ''}>${esc(x.name)} — ${esc(cname(x.champion))} ${ROLE[x.role]} (${esc(regLabel(x.region))})</option>`).join('')}</select></div>
    <div class="kpis" style="margin-bottom:16px;flex-wrap:wrap">
      <div class="kpi"><b>${shared}/${p.coreItems.length || 0}</b><small>objets en commun avec la méta</small></div>
      <div class="kpi"><b>${pct(wrOf(p), 0)}</b><small>son winrate (${p.champGames} parties)</small></div>
      <div class="kpi k-role"><b>${ROLE[p.role]}</b><small>son poste · ${p.rolePop !== null ? pct(p.rolePop) + ' des joueurs' : 'n/d'}</small></div>
      <div class="kpi"><b>${m?.roles?.[0] ? ROLE[m.roles[0][0]] : '—'}</b><small>poste méta · ${m?.roles?.[0] ? pct(m.roles[0][1]) : ''}</small></div>
    </div>
    <div class="cmp">
      <div class="box"><h3>${ic('star')}Build de ${esc(p.name)} <small>part de ses parties</small></h3>
        <div class="cmp-row">${runeImg(p.keystone?.id)}<span class="nm">${esc(keyName(p.keystone?.id))}<small class="${metaKey && String(metaKey[0]) === String(p.keystone?.id) ? 'shared' : 'only'}">rune clé</small></span><span class="v">${p.keystone ? pct(p.keystone.own, 0) : ''}</span></div>
        ${left || '<p class="dim">Pas d\'objet récurrent.</p>'}
        <p class="note"><button class="link-btn" data-open="${esc(keyOf(p))}">Ouvrir son profil</button></p></div>
      <div class="box"><h3>${ic('users')}Build méta de ${esc(cname(p.champion))} <small>${m?.games || 0} parties Master+</small></h3>
        ${metaKey ? `<div class="cmp-row">${runeImg(Number(metaKey[0]))}<span class="nm">${esc(keyName(metaKey[0]))}<small class="shared">rune clé la plus jouée</small></span><span class="v">${pct(metaKey[1], 0)}</span></div>` : ''}
        ${right || '<p class="dim">Pas encore de référence.</p>'}</div>
    </div>
    <p class="note">La référence méta est calculée sur toutes les parties Master+ téléchargées par le scanner pour ce champion ; le « build méta » regroupe les objets présents dans au moins 20 % de ces parties. Les pourcentages sont la part des parties où l'objet figure dans l'inventaire final.</p>`;
  $('#cmpSel').addEventListener('change', e => { location.hash = `#/comparateur?p=${encodeURIComponent(e.target.value)}`; });
}

// ---------- Profil (panneau latéral) ----------
let lastFocus = null;
function openProfile(k, push = true) {
  const p = DATA.players.find(x => keyOf(x) === k);
  if (!p) return;
  lastFocus = document.activeElement;
  const d = p.details || {};
  const r = rarityOf(p);
  const seasonG = (p.wins || 0) + (p.losses || 0);
  const el = $('#drawer');
  el.innerHTML = `
    <div class="p-hero">
      <div class="bg" style="background-image:url('${DD}/img/champion/splash/${esc(p.champion)}_0.jpg')"></div>
      <button class="btn icon p-close" id="pclose" aria-label="Fermer le profil">${ic('x')}</button>
      <div class="p-id">${champImg(p.champion, 'portrait lg')}<div>
        <h2>${esc(p.name)} <small>#${esc(p.tag)}</small></h2>
        <div class="p-sub"><span class="reg">${esc(regLabel(p.region))}</span>${tierBadge(p)}${comboHtml(p)}${rarityHtml(p)}</div></div></div>
      <div class="p-stats">
        <div class="kpi"><b>${pct(wrOf(p), 0)}</b><small>winrate sur ${esc(cname(p.champion))} (${p.champGames} parties)</small></div>
        <div class="kpi"><b>${pct(p.otpShare, 0)}</b><small>de ses ${p.games} dernières parties</small></div>
        <div class="kpi k-role"><b>${p.rolePop !== null && p.rolePop !== undefined ? pct(p.rolePop) : '—'}</b><small>des parties de ${esc(cname(p.champion))} ${roleWord(p.role)}${r ? ` · ${r.label.toLowerCase()}` : ''}</small></div>
        ${seasonG ? `<div class="kpi"><b>${pct(p.wins / seasonG, 0)}</b><small>winrate de la saison (${seasonG} parties)</small></div>` : ''}
      </div>
      <div class="p-actions">${favBtn(p, 'btn')}<a class="btn" href="#/comparateur?p=${encodeURIComponent(keyOf(p))}">${ic('compare')}Comparer au build méta</a><a class="btn" href="#/champions/${esc(p.champion)}/${esc(p.role)}">${ic('layers')}Explorer ${esc(cname(p.champion))}</a>${linksInline(p)}</div>
    </div>
    <div class="p-body">
      <section class="box c-12 style-box" id="stylebox"><h3>Style de jeu</h3><div class="sk" style="height:220px"></div></section>
      ${d.runes ? `<section class="box c-7"><h3>Runes <small>page utilisée dans ${pct(d.runes.share, 0)} de ses parties</small></h3>${treesHtml(d.runes.ids)}</section>`
        : `<section class="box c-7"><h3>Runes</h3><p class="dim">Disponibles après le prochain scan.</p></section>`}
      <section class="box c-5"><h3>Build signature <small>part de ses parties · des autres joueurs</small></h3>${buildHtml(p)}</section>
      <section class="box c-8"><h3>Ordre des compétences ${d.skill ? `<small>sur ${d.skill.sample} partie${d.skill.sample > 1 ? 's' : ''}</small>` : ''}</h3>${skillsHtml(d.skill)}</section>
      <section class="box c-4"><h3>Sorts et bannissement</h3>${spellsBanHtml(d)}</section>
      <section class="box c-12" style="padding:0;overflow:hidden"><h3 style="padding:16px 16px 0">Dernières parties sur ${esc(cname(p.champion))} <small>inventaire final, pas l'ordre d'achat</small></h3>${historyHtml(p, d.games || [])}</section>
    </div>`;
  el.classList.add('open'); $('#scrim').classList.add('open');
  el.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  $('#pclose').focus();
  loadStyles().then(() => { const box = $('#stylebox'); if (box && $('#drawer').classList.contains('open')) box.innerHTML = styleHtml(p, STY?.[keyOf(p)]); });
  if (push) { const h = location.hash.split('?')[0] || '#/decouvrir'; history.replaceState(null, '', `${h}?p=${encodeURIComponent(k)}`); }
}
// ---------- Style de jeu (données : data/styles.json, chargées à la première ouverture d'un profil) ----------
function loadStyles() {
  if (STY) return Promise.resolve(STY);
  if (!styPromise) styPromise = fetch('data/styles.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
    .catch(() => null).then(d => (STY = d?.styles || {}));
  return styPromise;
}
const mmss = s => s === null || s === undefined ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const signed = (x, unit = '') => x === null || x === undefined ? '—' : `${x > 0 ? '+' : ''}${String(x).replace('.', ',')}${unit}`;
const STYLE_KIND = { lane: ['Phase de lane', 'route'], back: ['Retours et achats', 'box'], map: ['Carte et combats', 'compass'], obj: ['Objectifs', 'trophy'], risk: ['Points à regarder', 'zap'] };
function styleHtml(p, S) {
  if (!S) return `<h3>Style de jeu</h3><p class="dim">Pas encore analysé : le style est calculé à partir de la chronologie de ses 5 dernières parties sur ${esc(cname(p.champion))}. Il apparaîtra après un prochain scan.</p>`;
  const groups = Object.entries(STYLE_KIND).map(([k, [label, icon]]) => {
    const tags = S.tags.filter(t => t.kind === k);
    return tags.length ? `<div class="st-group"><div class="st-h">${ic(icon)}${label}</div>${tags.map(t => `<p class="st-tag ${t.tone}">${esc(t.txt)}</p>`).join('')}</div>` : '';
  }).join('');
  // Mini-carte : sorties de lane (3–14 min) et morts
  const X = x => (x * 100 / 14870 * 400).toFixed(1), Y = y => (400 - y * 100 / 14980 * 400).toFixed(1);
  const roam = S.roam.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="5" class="m-roam"/>`).join('');
  const deaths = S.deaths.map(([t, x, y, solo]) => `<g class="m-death ${solo ? 'solo' : ''}" transform="translate(${X(x)} ${Y(y)})"><title>Mort à ${mmss(t)}${solo ? ' (1 contre 1)' : ''}</title><path d="M-5-5 5 5M5-5-5 5"/></g>`).join('');
  const map = `<figure class="minimap"><div class="mm-wrap"><img src="${DD}/${v()}/img/map/map11.png" alt="Carte de la Faille de l'invocateur" loading="lazy"><svg viewBox="0 0 400 400" aria-hidden="true">${roam}${deaths}</svg></div>
    <figcaption><span><i class="lg-roam"></i>hors de sa lane entre 3 et 14 min</span><span><i class="lg-death">×</i>morts</span><span><i class="lg-death solo">×</i>morts en 1 contre 1</span></figcaption></figure>`;
  const tiles = [
    ['CS à 10 min', S.cs10 ?? '—', S.d?.cs10 !== null && S.d?.cs10 !== undefined ? `${signed(S.d.cs10)} vs adversaire` : ''],
    ['Or à 10 min', S.d?.g10 !== null && S.d?.g10 !== undefined ? signed(S.d.g10) : '—', 'écart avec l\'adversaire'],
    ['Or à 15 min', S.d?.g15 !== null && S.d?.g15 !== undefined ? signed(S.d.g15) : '—', 'écart avec l\'adversaire'],
    ['Avant 14 min', `${String(S.early[0]).replace('.', ',')} / ${String(S.early[1]).replace('.', ',')}`, 'kills / morts par partie'],
    ['Niveau 6', mmss(S.lvl6), 'en moyenne'],
    ['Premier retour', mmss(S.back1?.t), S.back1?.gold ? `${S.back1.gold.toLocaleString('fr-FR')} or dépensés` : ''],
  ].map(([l, val, sub]) => `<div class="st-tile"><small>${l}</small><b>${val}</b><span>${sub}</span></div>`).join('');
  const obj = [['grubs', 'Larves du Néant'], ['herald', 'Héraut'], ['drag', 'Dragons'], ['baron', 'Nashor']]
    .filter(([k]) => S.obj?.[k]).map(([k, l]) => `<div class="rd off"><span>${l}</span><span class="b"><i style="width:${Math.round(S.obj[k].rate * 100)}%"></i></span><span class="v">${S.obj[k].mine}/${S.obj[k].team}</span></div>`).join('');
  const buyRow = gm => {
    const vs = gm.vs;
    return `<tr class="${gm.win ? 'w' : 'l'}"><td class="${gm.win ? 'res-w' : 'res-l'}">${gm.win ? 'V' : 'D'}</td>
      <td>${vs ? champImg(vs, 'portrait xs') : ''}</td>
      <td><span class="items">${(gm.start || []).map(i => itemImg(i, 'ico sm')).join('')}</span></td>
      <td>${gm.back1 ? `<span class="cell-ic"><span class="mono dim">${mmss(gm.back1.t)}</span><span class="items">${gm.back1.items.map(i => itemImg(i, 'ico sm')).join('')}</span></span>` : '—'}</td>
      <td><span class="buys">${(gm.buys || []).map(([t, i]) => `<span class="buy">${itemImg(i)}<small>${mmss(t)}</small></span>`).join('<span class="arrow">›</span>')}</span></td></tr>`;
  };
  return `<h3>Style de jeu <small>calculé sur ses ${S.n} dernières parties sur ${esc(cname(p.champion))} · chronologie officielle Riot</small></h3>
    <div class="st-grid"><div class="st-tags">${groups}</div>${map}</div>
    <div class="st-tiles">${tiles}</div>
    ${obj ? `<div class="st-obj"><div class="st-h">${ic('trophy')}Objectifs pris par son équipe auxquels il participe</div><div class="roles-dist">${obj}</div></div>` : ''}
    <div class="st-h" style="margin-top:20px">${ic('box')}Ordre d'achat réel, partie par partie</div>
    <div style="overflow-x:auto"><table class="tbl buy-tbl"><thead><tr><th></th><th>vs</th><th>Départ</th><th>1er retour</th><th>Objets finis (minute d'achat)</th></tr></thead><tbody>${S.games.map(buyRow).join('')}</tbody></table></div>
    <p class="note">Ces chiffres décrivent ce qu'il fait et quand (positions minute par minute, achats, combats, objectifs). Ils ne montrent pas ses mécaniques : pour ça, regarde ses parties aux minutes indiquées.</p>`;
}

function closeProfile() {
  $('#drawer').classList.remove('open'); $('#scrim').classList.remove('open');
  document.body.style.overflow = '';
  const h = location.hash.split('?')[0];
  if (location.hash.includes('?p=')) history.replaceState(null, '', h || '#/decouvrir');
  if (lastFocus) try { lastFocus.focus(); } catch { /* ignoré */ }
}
function linksInline(p) {
  const r = DATA.regions[p.region] || { opgg: p.region, ugg: p.region };
  const id = `${encodeURIComponent(p.name)}-${encodeURIComponent(p.tag)}`;
  return [['OP.GG', `https://op.gg/lol/summoners/${r.opgg}/${id}`], ['U.GG', `https://u.gg/lol/profile/${r.ugg}/${id}/overview`],
    ['DPM.LOL', `https://dpm.lol/${id}`], ['DeepLoL', `https://www.deeplol.gg/summoner/${r.opgg}/${id}`],
    ['En direct', `https://op.gg/lol/summoners/${r.opgg}/${id}/ingame`]]
    .map(([n, u]) => `<a class="btn" href="${u}" target="_blank" rel="noopener">${n}${ic('ext')}</a>`).join('');
}
function treesHtml(ids) {
  const [prim, sub, ...sel] = ids;
  const chosen = new Set(sel.slice(0, 6));
  const tree = (id, secondary) => {
    const t = (DATA.trees || []).find(x => x.id === id);
    const tr = DATA.runes?.[id];
    const head = `<div class="tree-h">${tr ? `<img src="${DD}/img/${esc(tr.icon)}" alt="">` : ''}${esc(tr?.name || '')} <span class="dim">· ${secondary ? 'secondaire' : 'principale'}</span></div>`;
    if (!t) return `<div class="tree">${head}<div class="slot">${sel.filter((_, i) => secondary ? i >= 4 && i < 6 : i < 4).map(x => runeImg(x, 'on')).join('')}</div></div>`;
    const slots = t.slots.map((s, i) => (secondary && i === 0) ? '' : `<div class="slot ${i === 0 ? 'keys' : ''}">${s.map(x => {
      const ru = DATA.runes?.[x];
      return ru ? `<img src="${DD}/img/${esc(ru.icon)}" alt="${esc(ru.name)}" title="${esc(ru.name)}" class="${chosen.has(x) ? 'on' : ''}" loading="lazy">` : '';
    }).join('')}</div>`).join('');
    return `<div class="tree">${head}${slots}</div>`;
  };
  const shardRows = ['Offensif', 'Flexible', 'Défensif'].map((lab, i) => {
    const s = SHARDS[sel[6 + i]];
    return `<div class="shard">${s ? `<img src="${DD}/img/perk-images/StatMods/${s[1]}" alt="" onerror="this.style.visibility='hidden'">` : ''}<span><span class="dim">${lab} ·</span> ${esc(s ? s[0] : sel[6 + i] || '—')}</span></div>`;
  }).join('');
  return `<div class="trees">${tree(prim, false)}${tree(sub, true)}<div class="tree"><div class="tree-h">Fragments</div><div class="shards">${shardRows}</div></div></div>`;
}
function buildHtml(p) {
  const items = p.coreItems.map(i => `<div class="bitem" data-tip="${esc(i.rare ? 'Choix atypique : rarement construit sur ce champion' : 'Objet courant sur ce champion')}">
    ${itemImg(i.id)}<div><div class="nm">${esc(DATA.items[i.id] || i.id)}${i.rare ? ' <span class="tag-build">atypique</span>' : ''}</div>
    <div class="bars"><span class="b"><i style="width:${Math.round(i.own * 100)}%"></i></span><span class="b pop ${i.rare ? 'rare' : ''}"><i style="width:${Math.round((i.pop || 0) * 100)}%"></i></span></div></div>
    <div class="vals"><b>${pct(i.own, 0)}</b><br>${i.pop !== null ? pct(i.pop) : '—'}</div></div>`).join('');
  const fin = most((p.details?.games || []).flatMap(g => g.items)).slice(0, 8);
  return `<div class="bitems">${items || '<p class="dim">Pas d\'objet récurrent.</p>'}</div>
    <div class="legend"><span><i style="background:var(--accent)"></i>lui</span><span><i style="background:var(--text-3)"></i>les autres joueurs</span><span><i style="background:var(--build)"></i>choix atypique</span></div>
    ${fin.length ? `<div style="margin-top:16px"><div class="tree-h" style="margin-bottom:8px">Objets finaux les plus fréquents · ${(p.details.games || []).length} dernières parties</div><div class="items" style="flex-wrap:wrap;gap:6px">${fin.map(([i, n]) => `<span data-tip="${esc(`${DATA.items[i] || i} : ${n} partie${n > 1 ? 's' : ''}`)}">${itemImg(i, 'ico', false)}</span>`).join('')}</div></div>` : ''}`;
}
function skillsHtml(s) {
  if (!s) return '<p class="dim">Disponible après le prochain scan (calculé sur ses 3 dernières parties).</p>';
  const seq = [...s.sequence];
  const head = `<span></span>${Array.from({ length: 18 }, (_, i) => `<span class="lv">${i + 1}</span>`).join('')}`;
  const rows = 'QWER'.split('').map(k => `<span class="k">${k}</span>${Array.from({ length: 18 }, (_, i) => `<span class="c ${seq[i] === k ? k : ''}">${seq[i] === k ? i + 1 : ''}</span>`).join('')}`).join('');
  return `<div class="maxo">Maximise ${s.order.split('>').map(k => `<span class="k ${k}">${k}</span>`).join(ic('chevron').replace('class="i"', 'class="i" style="transform:rotate(-90deg);color:var(--text-3)"'))}</div>
    <div style="overflow-x:auto"><div class="skg" style="min-width:520px">${head}${rows}</div></div>`;
}
function spellsBanHtml(d) {
  const sp = d.spells ? `<div class="spells">${d.spells.ids.map(id => {
    const s = DATA.spells?.[id];
    return s ? `<div class="spell"><img src="${DD}/${v()}/img/spell/${esc(s.image)}" alt="" loading="lazy"><div>${esc(s.name)}<small>${pct(d.spells.share, 0)} des parties</small></div></div>` : '';
  }).join('')}</div>` : '<p class="dim">Sorts disponibles après le prochain scan.</p>';
  const bid = d.ban && DATA.champByKey?.[d.ban.id];
  const ban = bid ? `<div class="ban" style="margin-top:16px">${champImg(bid, '')}<div><span class="dim" style="font-size:12px">Bannissement le plus fréquent</span><b>${esc(cname(bid))}</b><span class="muted" style="font-size:12px">${d.ban.n} parties sur ${d.ban.of}</span></div></div>` : '';
  return sp + ban;
}
function historyHtml(p, games) {
  if (!games.length) return '<p class="dim" style="padding:0 16px 16px">Historique disponible après le prochain scan.</p>';
  const r = DATA.regions[p.region] || { opgg: p.region };
  return `<div style="overflow-x:auto;margin-top:12px"><table class="tbl"><thead><tr><th>Résultat</th><th>Date</th><th>Champion</th><th>Adversaire</th><th class="num">K / D / A</th><th class="num">KDA</th><th class="num">Durée</th><th>Objets finaux</th><th></th></tr></thead><tbody>${games.map(g => {
    const [k, de, a] = g.kda || [0, 0, 0];
    const ratio = de ? ((k + a) / de).toFixed(2).replace('.', ',') : 'Parfait';
    const vs = DATA.champByKey?.[g.vs];
    return `<tr class="${g.win ? 'w' : 'l'}"><td class="${g.win ? 'res-w' : 'res-l'}">${g.win ? 'Victoire' : 'Défaite'}</td><td>${fmtDate(g.t)}</td>
      <td>${champImg(p.champion, 'portrait sm')}</td><td>${vs ? `<span class="cell-ic">${champImg(vs, 'portrait sm')}<span class="muted">${esc(cname(vs))}</span></span>` : '<span class="dim">—</span>'}</td>
      <td class="num kda"><b>${k}</b> / <span class="dd">${de}</span> / <b>${a}</b></td><td class="num">${ratio}</td><td class="num">${g.d ? fmtDur(g.d) : '—'}</td>
      <td><span class="items">${g.items.map(i => itemImg(i)).join('')}</span></td>
      <td><a class="muted" href="https://www.leagueofgraphs.com/match/${esc(r.opgg)}/${esc(String(g.id).split('_')[1])}" target="_blank" rel="noopener">Détail</a></td></tr>`;
  }).join('')}</tbody></table></div>`;
}

// ---------- Routage ----------
function route() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const name = parts[0] || 'decouvrir';
  const params = new URLSearchParams(query || '');
  renderNav(name);
  $('#app').classList.remove('nav-open');
  if (MODES[name]) viewList(name);
  else if (name === 'champions') viewChampions(parts[1], parts[2]);
  else if (name === 'objets') viewItems();
  else if (name === 'comparateur') viewCompare(params.get('p'));
  else viewDiscover();
  const p = params.get('p');
  if (p && name !== 'comparateur') openProfile(p, false); else if ($('#drawer').classList.contains('open')) closeProfile();
  window.scrollTo(0, 0);
}

// ---------- Événements globaux ----------
function bindGlobal() {
  document.addEventListener('click', e => {
    const menuBtn = e.target.closest('[data-menu]');
    $$('.menu.open').forEach(m => { if (!menuBtn || m !== menuBtn.parentElement) m.classList.remove('open'); });
    if (menuBtn) { e.stopPropagation(); menuBtn.parentElement.classList.toggle('open'); return; }
    if (e.target.closest('.menu-pop')) return;
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.stopPropagation();
      const k = fav.dataset.fav;
      favs.has(k) ? favs.delete(k) : favs.add(k);
      store.set('hp-favs', [...favs]);
      $$(`[data-fav="${CSS.escape(k)}"]`).forEach(b => { const on = favs.has(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      renderNav((location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]) || 'decouvrir');
      return;
    }
    const open = e.target.closest('[data-open]');
    if (open && !e.target.closest('a')) { openProfile(open.dataset.open); return; }
    if (e.target.closest('#collapse')) { collapsed = !collapsed; store.set('hp-nav', collapsed); $('#app').classList.toggle('collapsed', collapsed); renderNav((location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]) || 'decouvrir'); }
    if (e.target.closest('#navToggle')) $('#app').classList.toggle('nav-open');
    if (e.target.closest('#pclose') || e.target.id === 'scrim') closeProfile();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('#drawer').classList.contains('open')) closeProfile(); $$('.menu.open').forEach(m => m.classList.remove('open')); $('#app').classList.remove('nav-open'); }
    if (e.key === '/' && !/input|select|textarea/i.test(document.activeElement.tagName)) { const q = $('#q') || $('#cq') || $('#iq'); if (q) { e.preventDefault(); q.focus(); } }
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.matches?.('[role="button"][data-open]')) { e.preventDefault(); openProfile(document.activeElement.dataset.open); }
  });
  window.addEventListener('hashchange', route);
}

// ---------- Démarrage ----------
async function load() {
  if (window.__DATA__) return window.__DATA__;
  const res = await fetch('data/players.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
$('#app').classList.toggle('collapsed', collapsed);
renderNav('decouvrir');
load().then(d => {
  DATA = d;
  DATA.players ||= []; DATA.items ||= {}; DATA.regions ||= {};
  if (d.demo) document.body.insertAdjacentHTML('afterbegin', '<div class="banner-demo">Aperçu avec des données de démonstration.</div>');
  if (!DATA.players.length) {
    renderNav('decouvrir');
    $('#view').innerHTML = `<div class="empty"><h3>Le premier scan n'a pas encore publié de résultats</h3>Le scanner tourne toutes les 6 heures : les joueurs apparaîtront ici automatiquement.</div>`;
    return;
  }
  bindGlobal();
  // Anciens liens de la page « matchups » : #Belveth-TOP
  const old = location.hash.match(/^#([A-Za-z]+)-(TOP|JUNGLE|MIDDLE|BOTTOM|UTILITY)$/);
  if (old) history.replaceState(null, '', `#/champions/${old[1]}/${old[2]}`);
  route();
}).catch(err => {
  $('#view').innerHTML = `<div class="empty"><h3>Impossible de charger les données</h3>Le fichier des joueurs n'a pas pu être lu (${esc(err.message)}). Réessaie dans quelques minutes.</div>`;
});
})();

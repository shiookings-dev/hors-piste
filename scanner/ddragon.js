// Données statiques du jeu : champions, objets, runes (Data Dragon) + postes habituels (Meraki, optionnel).
const DD = () => process.env.DDRAGON_BASE || 'https://ddragon.leagueoflegends.com';
const MERAKI = () => process.env.MERAKI_URL ||
  'https://cdn.merakianalytics.com/riot/lol/resources/latest/en-US/champions.json';

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json();
}

export async function loadStatic(lang) {
  const [version] = await getJson(`${DD()}/api/versions.json`);
  const base = `${DD()}/cdn/${version}/data/${lang}`;
  const [champs, items, runes] = await Promise.all([
    getJson(`${base}/champion.json`),
    getJson(`${base}/item.json`),
    getJson(`${base}/runesReforged.json`),
  ]);

  const champions = {};
  for (const c of Object.values(champs.data)) champions[c.id] = { name: c.name, key: c.key };

  // Objets « finis » de la Faille : pas d'amélioration possible, achetables, assez chers.
  const legendary = {};
  for (const [id, it] of Object.entries(items.data)) {
    const tags = it.tags || [];
    if (!it.maps?.['11'] || !it.gold?.purchasable) continue;
    if (it.into && it.into.length) continue;
    if (tags.includes('Consumable') || tags.includes('Trinket')) continue;
    if ((it.gold.total || 0) < 1600) continue;
    legendary[id] = { name: it.name, boots: tags.includes('Boots') };
  }

  const keystones = {};
  for (const tree of runes) {
    for (const r of tree.slots[0].runes) keystones[r.id] = { name: r.name, icon: r.icon };
  }

  let positions = {};
  try {
    const meraki = await getJson(MERAKI());
    for (const c of Object.values(meraki)) {
      if (c.key && Array.isArray(c.positions)) {
        positions[c.key] = c.positions.map(p => (p === 'SUPPORT' ? 'UTILITY' : p));
      }
    }
  } catch (e) {
    console.warn('Postes Meraki indisponibles (facultatif) :', e.message);
  }

  return { version, champions, legendary, keystones, positions };
}

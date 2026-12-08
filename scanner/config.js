// Réglages du scanner. Tout peut être surchargé par variable d'environnement.
const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? process.env[k] : d);
const num = (k, d) => Number(env(k, d));

export const REGIONS = {
  euw:  { platform: 'euw1', regional: 'europe',   opgg: 'euw',  ugg: 'euw1', label: 'EUW' },
  eune: { platform: 'eun1', regional: 'europe',   opgg: 'eune', ugg: 'eun1', label: 'EUNE' },
  kr:   { platform: 'kr',   regional: 'asia',     opgg: 'kr',   ugg: 'kr',   label: 'KR' },
  na:   { platform: 'na1',  regional: 'americas', opgg: 'na',   ugg: 'na1',  label: 'NA' },
};

export const CONFIG = {
  apiKey: env('RIOT_API_KEY', ''),
  // Régions à scanner, séparées par des virgules
  regions: env('REGIONS', 'euw,kr,na,eune').split(',').map(s => s.trim()).filter(Boolean),
  // Paliers à scanner : CHALLENGER, GRANDMASTER, MASTER
  tiers: env('TIERS', 'CHALLENGER,GRANDMASTER,MASTER').split(',').map(s => s.trim()),
  // Limites de la clé : "requêtes:secondes", séparées par des virgules (clé perso par défaut)
  rateLimits: env('RIOT_RATE_LIMITS', '20:1,100:120')
    .split(',').map(s => s.split(':').map(Number)).map(([n, s]) => [n, s * 1000]),
  // Durée max d'un passage (le prochain reprend là où celui-ci s'arrête)
  maxMinutes: num('MAX_MINUTES', 330),
  workersPerRegion: num('WORKERS_PER_REGION', 3),

  // --- Détection OTP ---
  matchIds: num('MATCH_IDS', 20),          // parties récentes listées (ranked solo)
  matchDetails: num('MATCH_DETAILS', 15),  // parties dont on télécharge le détail
  timelines: num('TIMELINES', 5),          // parties dont on récupère la chronologie (OTP) : style de jeu
  minGames: num('MIN_GAMES', 8),           // nb minimum de parties analysées
  otpShare: num('OTP_SHARE', 0.6),         // part minimale sur le champion principal
  masteryPrefilter: env('MASTERY_PREFILTER', '1') === '1',
  masteryRatio: num('MASTERY_RATIO', 1.5), // maîtrise champion n°1 >= ratio × champion n°2

  // --- Détection atypique ---
  minSample: num('MIN_SAMPLE', 40),        // parties d'un champion nécessaires pour juger
  roleRareShare: num('ROLE_RARE', 0.10),   // poste joué dans < 10 % des parties du champion
  itemCoreShare: num('ITEM_CORE', 0.4),    // objet présent dans >= 40 % des parties du joueur
  itemRareShare: num('ITEM_RARE', 0.08),   // ... mais dans < 8 % des parties du champion
  keystoneRareShare: num('KEYSTONE_RARE', 0.10),

  // --- Rafraîchissement ---
  recheckOtpDays: num('RECHECK_OTP_DAYS', 3),
  recheckOtherDays: num('RECHECK_OTHER_DAYS', 10),
  matchMaxAgeDays: num('MATCH_MAX_AGE_DAYS', 45),

  // Page « Matchups hors poste » : parties gardées par combinaison champion/poste
  offroleMax: num('OFFROLE_MAX', 80),
  // Combinaisons à toujours inclure même si elles ne sont pas rares, ex. "Belveth:TOP,Elise:TOP"
  watch: env('WATCH', '').split(',').map(s => s.trim()).filter(Boolean),

  stateDir: env('STATE_DIR', 'state'),
  outFile: env('OUT_FILE', 'site/data/players.json'),
  offroleFile: env('OFFROLE_FILE', 'site/data/offrole.json'),
  stylesFile: env('STYLES_FILE', 'site/data/styles.json'),
  lang: env('DDRAGON_LANG', 'fr_FR'),
};

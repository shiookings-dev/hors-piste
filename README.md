# Hors-Piste — scout des OTP atypiques (Master+)

Le site liste les joueurs **Master, Grandmaster et Challenger** (EUW, KR, NA, EUNE) qui jouent presque
toujours le même champion, et signale ceux qui le jouent **à un poste inhabituel** (Elise top, Jinx mid…)
ou avec **un build inhabituel** (objets ou keystone rarement vus sur ce champion).

```
GitHub Actions (toutes les 6 h)          Netlify
  scanner/scan.js  ──► site/data/players.json ──► site affiché (filtres, favoris, liens op.gg / u.gg / deeplol)
  (Riot API)
```

## Mise en route

### 1. Obtenir une clé API Riot
1. Va sur <https://developer.riotgames.com> et connecte-toi avec ton compte Riot.
2. Clique **Register Product → Personal API Key**, décris le projet (« site perso qui liste les one-tricks
   Master+ jouant à des postes atypiques »). La validation prend en général quelques jours.
3. En attendant, la **Development API Key** de la page d'accueil fonctionne pour tester, mais elle
   **expire toutes les 24 h** : il faudra la remplacer à chaque fois. La clé perso, elle, n'expire pas.

### 2. Mettre le projet sur GitHub
1. Crée un dépôt (privé ou public) sur GitHub.
2. Envoie-y tout le contenu de ce dossier (bouton **Add file → Upload files**, ou `git push`).
   ⚠️ Pense au dossier caché `.github` : s'il n'est pas envoyé, le scan automatique ne tournera pas.

### 3. Donner la clé à GitHub
Dans le dépôt : **Settings → Secrets and variables → Actions → New repository secret**
- Nom : `RIOT_API_KEY`
- Valeur : ta clé (`RGAPI-…`)

### 4. Lancer le premier scan
Onglet **Actions → Scan Riot API → Run workflow**. Ensuite le scan se relance tout seul toutes les 6 heures
et met à jour `site/data/players.json`.

### 5. Mise en ligne : GitHub Pages
Le site est publié sur **https://shiookings-dev.github.io/hors-piste/** par le workflow
`Publier le site (GitHub Pages)`, après chaque scan et à chaque modification du dossier `site`.
(Réglage du dépôt : **Settings → Pages → Source : GitHub Actions**.) Netlify n'est plus utilisé : son
offre gratuite limite le nombre de mises en ligne par mois.

## Combien de temps avant d'avoir des résultats ?
Une clé perso autorise environ **100 requêtes toutes les 2 minutes par région**. Il y a plusieurs milliers
de Master+ par serveur, donc le premier passage complet prend **plusieurs jours** (environ 11 000 Master+ par serveur) : chaque scan dure
5 h 30 au maximum, puis le suivant reprend là où il s'était arrêté (le haut du ladder est traité en premier).
Les parties déjà téléchargées sont gardées en cache, et les joueurs ne sont revérifiés que tous les 3 jours
(OTP) ou 10 jours (les autres). EUW et EUNE partagent la même limite pour les parties, donc ces deux
serveurs avancent un peu moins vite.

## Comment la détection marche
1. **Ladder** : liste de tous les Challenger / GM / Master en solo/duo.
2. **Pré-filtre** : un joueur dont le champion n°1 n'a pas au moins 1,5 × les points de maîtrise du n°2
   est écarté sans télécharger ses parties (économise beaucoup de requêtes).
3. **OTP** : sur ses 15 dernières ranked solo, au moins 60 % sur le même champion (et 8 parties minimum).
4. **Poste atypique** : à partir de toutes les parties Master+ téléchargées (10 joueurs par partie), le
   scanner calcule où chaque champion est joué. Si le poste du joueur représente moins de 10 % des parties
   des *autres* joueurs de ce champion, c'est « hors poste ». Pour un champion trop rare pour avoir des
   stats (moins de 40 parties), on se rabat sur la liste des postes habituels de Meraki Analytics.
5. **Build atypique** : un objet présent dans au moins 40 % de ses parties mais dans moins de 8 % de celles
   des autres joueurs du champion, ou une keystone utilisée par moins de 10 % d'entre eux.
6. **Score d'originalité** (0–100) pour le tri : hors poste +50, build atypique +30, + rareté du choix.

## Réglages
Tout se règle sans toucher au code, dans **Settings → Secrets and variables → Actions → Variables**
(`REGIONS`, `RIOT_RATE_LIMITS`) ou directement dans `scanner/config.js` (seuils OTP, rareté, nombre de
parties…). Exemples :
- `REGIONS` = `euw,kr` pour ne scanner que deux serveurs (plus rapide).
- `RIOT_RATE_LIMITS` = `20:1,100:120` (format `requêtes:secondes`) : à adapter si Riot t'accorde plus.

## Tester sans clé
```
npm test
```
lance un faux serveur Riot avec des joueurs inventés et produit `test/players.demo.json`.

---
Hors-Piste n'est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque
officiellement impliqué dans la production ou la gestion de League of Legends.

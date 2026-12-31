# Base des nageurs arabes

`data/athletes.json` : tous les nageurs des 22 pays arabes qui ont nagé aux Championnats du monde
(50 m depuis 1973, 25 m depuis 1993), les engagés de Pékin 2026 en tête. Données sportives publiques uniquement.

Mise à jour :
1. `fetch-wa.js` dans la console d'un navigateur ouvert sur api.worldaquatics.com → `wa-snapshot.json`
   (l'API n'est pas joignable depuis le conteneur cloud).
2. `wikidata-snapshot.json` : noms arabes et noms usuels (query.wikidata.org).
3. `node scripts/athletes/build-athletes.mjs`

**Aucun contact (comptes, e-mails, agents) dans ce dépôt public** : le suivi des contacts est dans une Google Sheet privée.

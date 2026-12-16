# Muscu

Appli web installable sur iPhone : 4 séances, charges dessinées, repos chronométré, bilan et progrès.
Tout est enregistré sur le téléphone (`localStorage`), sans compte ni serveur.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Lance l'appli pendant le développement. L'adresse « Network » s'ouvre sur l'iPhone, en Wi-Fi. |
| `npm test` | Vérifie les calculs (disques, enchaînement des séries, records…). |
| `npm run build` | Fabrique la version à mettre en ligne dans `dist/`, avec le mode hors ligne. |

L'installation sur l'écran d'accueil, le mode hors ligne et l'écran qui reste allumé demandent une adresse en `https`.

## Où trouver quoi

- `src/plan.ts` : le plan de départ. Une fois l'appli lancée, tout se modifie dans l'onglet Plan.
- `src/catalogue.ts` : les exercices proposés pour ajouter ou remplacer, et la reconnaissance des noms.
- `src/notes.ts` : transforme un plan collé depuis l'appli Notes en séances. Testé dans `src/notes.test.ts`.
- `src/logique.ts` : tous les calculs, sans affichage. Testés dans `src/logique.test.ts`.
- `src/magasin.ts` : les données enregistrées et les sauvegardes.
- `src/ecrans/` : un fichier par écran.
- `src/composants/` : le corps, les disques, les haltères, l’écran allumé.
- `src/composants/sonneries.ts` : les sonneries de fin de repos, calculées par le code (aucun fichier audio). `son.ts` les joue.
- `vite.config.ts` : fabrique `sw.js`, qui garde l'appli sur le téléphone.

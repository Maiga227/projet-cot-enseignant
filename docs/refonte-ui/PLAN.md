# Plan de refonte UI — U-Connect

Dernière mise à jour : 2026-12-21

## Branches

| Élément | Valeur |
|---|---|
| Base validée (commit commun) | `50cc03c` |
| Branche WIP (28 fichiers figés) | `fix/audit-ui-tiroir-dropdowns-notes` → `dd3b0cb` |
| Branche lot 1 | `refonte-ui/lot-1-donnees-connexion-edt` (depuis `dd3b0cb`) |
| Dépôt cible | `https://github.com/Maiga227/projet-cot-enseignant.git` (remote `destination`) |
| Base d'intégration | `destination/main` (`1f4cc00`) |

## Phases

| Phase | Contenu | État |
|---|---|---|
| Pilotage | `docs/refonte-ui/*` créés et tenus à jour | en cours |
| Lot 1 | Base de données, connexion, emploi du temps, messages d'erreur | en cours |
| Lot 2 | Zoom à deux doigts et stabilité à la saisie | à faire |
| Lot 3 | Système de design, épuration, écran pilote Feuille de notes | à faire |
| Lot 4 | Espace doctorants (après accord et intégration de l'autre agent) | à faire |
| Intégration | Push de chaque branche de lot + pull request, fusion par le décideur uniquement | à faire |

## Règles de travail

- Un lot = une branche = plusieurs commits logiques, chacun annulable seul.
- Après chaque lot : `tsc`, `vitest`, `build`, Playwright WebKit iPhone (375 et 430 px), captures avant/après, rapport, puis attente du « validé ».
- Aucun fichier partagé touché par l'autre agent n'est modifié sans décision explicite (voir `COORDINATION.md`).
- Aucune régression sur les choix assumés : tableau plein largeur sur téléphone, pas de cartes (voir `DESIGN.md`).
- Aucun identifiant ni jeton dans le dépôt, les commits ou les rapports.

## État du lot 1

- [x] WIP figé : `dd3b0cb` (tsc OK, vitest 160 OK avant commit).
- [x] Sauvegardes des bases dans `.backups/db/` (dossier ignoré par Git).
- [x] Grille horaire manquante migrée dans la base utilisée (1 ligne `HoraireGrille`).
- [x] Fichiers de pilotage créés.
- [ ] Connexion : try/catch, messages distincts, « Réessayer ».
- [ ] Emploi du temps : distinction des cas d'erreur, 401 → connexion, détection réseau par échec réel.
- [ ] Messages génériques corrigés (choix-filiere, FormulaireClassement, add-file-dialog).
- [ ] Tests connexion et emploi du temps.
- [ ] tsc, vitest, build, Playwright WebKit, captures avant/après.
- [ ] Rapport et attente de validation.

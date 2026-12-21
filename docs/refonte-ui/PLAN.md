# Plan de refonte UI — U-Connect

Dernière mise à jour : 2026-12-21

## Branches

| Élément | Valeur |
|---|---|
| Base validée (commit commun) | `50cc03c` |
| Branche WIP (28 fichiers figés) | `fix/audit-ui-tiroir-dropdowns-notes` → `dd3b0cb` |
| Branche lot 1 | `refonte-ui/lot-1-donnees-connexion-edt` (rejouée sur `destination/main` sans le WIP) |
| Dépôt cible | `https://github.com/Maiga227/projet-cot-enseignant.git` (remote `destination`) |
| Base d'intégration | `destination/main` (`1f4cc00`) |

## Phases

| Phase | Contenu | État |
|---|---|---|
| Pilotage | `docs/refonte-ui/*` créés et tenus à jour | en cours |
| Lot 1 | Base de données, connexion, emploi du temps, messages d'erreur | en attente de validation |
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

- [x] WIP figé : `dd3b0cb` sur `fix/audit-ui-tiroir-dropdowns-notes` (hors lot 1 ; tsc OK, vitest 160 OK avant commit).
- [x] Sauvegardes des bases dans `.backups/db/` (dossier ignoré par Git).
- [x] Grille horaire manquante migrée dans la base utilisée (1 ligne `HoraireGrille`).
- [x] Fichiers de pilotage créés : `b69e17f`.
- [x] Connexion : try/catch, messages distincts, « Réessayer » : `6aa2bb7`.
- [x] Emploi du temps : distinction des cas d'erreur, 401 → connexion, détection réseau par échec réel : `c2d448b`.
- [x] Messages génériques corrigés (choix-filiere, FormulaireClassement, add-file-dialog) : `ee2a6ef`.
- [x] Documentation base unique : `6da1f1b`.
- [x] Tests Playwright WebKit (375 et 430 px) : `9041b01` — 24/24 réussis sur la branche avec WIP.
- [!] Rejeu sur `destination/main` sans WIP : 12/24. Les 12 échecs sont l'emploi du temps (session perdue après connexion). Cause : `secure: process.env.NODE_ENV === "production"` dans `actions.ts` / `teacher-session.ts` sur `destination/main` ; le correctif est dans le commit à venir de l'autre agent (`fix(auth): cookie non Secure en HTTP`). À revérifier après son push et rebase.
- [x] Tests unitaires : 176/176 réussis (dont 16 nouveaux : connexion, emploi du temps).
- [x] `tsc` OK, `npm run build` OK.
- [x] Captures « après » dans `docs/refonte-ui/captures/lot1/` (375 et 430 px).
- [ ] Captures « avant » du lot 1 : non réalisées avant modification (limite signalée dans le rapport).
- [ ] Rapport et attente de validation.
- [x] Rejeu du lot 1 sans le WIP, directement sur `destination/main` : 7 commits, arbre identique au lot 1 validé (hors WIP).

Commits du lot (dans l'ordre) :
`6da1f1b`, `6aa2bb7`, `c2d448b`, `ee2a6ef`, `9041b01`. Chacun s'annule seul, sauf dépendance technique des tests sur les correctifs (`9041b01`).

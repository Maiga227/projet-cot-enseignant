# Plan de refonte UI — U-Connect

Dernière mise à jour : 2026-12-21

## Branches

| Élément | Valeur |
|---|---|
| Base validée (commit commun) | `50cc03c` |
| Branche WIP (28 fichiers figés) | `fix/audit-ui-tiroir-dropdowns-notes` → `dd3b0cb` |
| Branche lot 1 | `refonte-ui/lot-1-donnees-connexion-edt` (rebasée sur `destination/feature/espace-doctorant`) |
| Dépôt cible | `https://github.com/Maiga227/projet-cot-enseignant.git` (remote `destination`) |
| Base d'intégration | `destination/feature/espace-doctorant` (`f6be079`) — contient `main` + portail de connexion unique, cookie non Secure en HTTP, correctif zoom/mobile enseignant et espace doctorant |

## Phases

| Phase | Contenu | État |
|---|---|---|
| Pilotage | `docs/refonte-ui/*` créés et tenus à jour | en cours |
| Lot 1 | Base de données, connexion, emploi du temps, messages d'erreur | en attente de validation |
| Lot 2 | Zoom à deux doigts et stabilité à la saisie | fait — branche `refonte-ui/lot-2-zoom-saisie` (viewport et `touch-action` déjà posés par l'autre agent ; règle champs 16 px + tests) |
| Lot 3 | Système de design, épuration, écran pilote Feuille de notes | partiel — branche `refonte-ui/lot-3-design-feuille-notes` (textes techniques retirés, feuille de notes épurée, tests) |
| Lot 4 | Espace doctorants (tests API, messagerie, incident, réunions, E2E, axe, captures) | fait en grande partie — branche `refonte-ui/lot-4-doctorant-tests` ; reste : tests messagerie base, axe, captures 390/1008/1456 |
| Intégration | Push de chaque branche de lot + pull request, fusion par le décideur uniquement | branches poussées ; pull request et fusion par le décideur |

## Règles de travail

- Un lot = une branche = plusieurs commits logiques, chacun annulable seul.
- Après chaque lot : `tsc`, `vitest`, `build`, Playwright WebKit iPhone (375 et 430 px), captures avant/après, rapport, puis attente du « validé ».
- Aucun fichier partagé touché par l'autre agent n'est modifié sans décision explicite (voir `COORDINATION.md`).
- Aucune régression sur les choix assumés : tableau plein largeur sur téléphone, pas de cartes (voir `DESIGN.md`).
- Aucun identifiant ni jeton dans le dépôt, les commits ou les rapports.

## État du lot 1

- [x] WIP figé : `dd3b0cb` sur `fix/audit-ui-tiroir-dropdowns-notes` (hors lot 1).
- [x] Sauvegardes des bases dans `.backups/db/` (dossier ignoré par Git).
- [x] Grille horaire manquante migrée dans la base utilisée (1 ligne `HoraireGrille`).
- [x] Fichiers de pilotage créés : `ed338c8`.
- [x] Connexion : try/catch, messages distincts, « Réessayer » : `3ccfd3e`.
- [x] Emploi du temps : distinction des cas d'erreur, 401 → connexion, détection réseau par échec réel : `8377935`.
- [x] Messages génériques corrigés (choix-filiere, FormulaireClassement, add-file-dialog) : `476e33f`.
- [x] Documentation base unique : `ee0f0ff`.
- [x] Tests Playwright WebKit iPhone (375 et 430 px) : `6030cc5`.
- [x] Rejeu sur `destination/feature/espace-doctorant` (portail unique + cookie non Secure + espace doctorant) : conflits résolus dans `actions.ts`, `enseignant/actions.ts`, `enseignant/connexion/page.tsx`, `teacher-login-form.tsx` (supprimé, remplacé par le portail unique), `playwright.config.ts`.
- [x] Correctifs après fusion : verrouillage des tentatives après le portail unique (`9ae6adb`), `basePath` des dossiers côté doctorant (`f47f8e2`).
- [x] Vérifications sur la base fusionnée : `tsc` OK ; `vitest` 195/195 (11 fichiers, 1 ignoré) ; `npm run build` OK ; **Playwright lot 1 : 24/24** (WebKit iPhone 375 et 430 px ; 84 tests ignorés sur les autres projets de l'autre agent).
- [x] Schéma Prisma de la base fusionnée appliqué en local (sauvegarde `.backups/db/pre-feature-doctorant-*.db` avant `prisma db push`).
- [ ] Captures « avant » du lot 1 : non réalisées avant modification (limite signalée dans le rapport).
- [ ] Rapport et attente de validation.

Commits du lot (dans l'ordre) :
`ed338c8`, `ee0f0ff`, `3ccfd3e`, `8377935`, `476e33f`, `6030cc5`, `3a91764`, `9ae6adb`, `f47f8e2`. Chacun s'annule seul, sauf dépendance technique des tests (`6030cc5`, `9ae6adb`, `f47f8e2`).

## État du lot 2

- [x] Viewport `maximum-scale=1, user-scalable=no, viewport-fit=cover` : déjà posé par l'autre agent dans `src/app/layout.tsx` (`ff3f2fe`).
- [x] `touch-action: manipulation` sur `html`/`body` et `overscroll-behavior` : déjà posés par l'autre agent dans `globals.css`.
- [x] Champs < 16 px : règle mobile ciblée dans `globals.css` (sans `!important`), aucun changement des composants.
- [x] Tests Playwright `tests/e2e/lot2.spec.ts` : **8/8** sur iPhone 375/430 (viewport, champs 16 px connexion/étudiant/enseignant, aucun débordement).
- [ ] Captures avant/après du lot 2 non réalisées (changement visuel limité aux champs).

## État du lot 3

- [x] Écran pilote Feuille de notes : titre « Feuille de notes », mention technique « ENS-06.1 · Aperçu fictif… » retirée.
- [x] Mentions « lecture seule » retirées des profils étudiant et enseignant et de l'aide du support de cours.
- [x] Tests Playwright `tests/e2e/lot3.spec.ts` : **6/6** sur iPhone 375/430 (capture feuille de notes dans `docs/refonte-ui/captures/lot3/`).
- [ ] Unification des jetons `--bleu-*` / `--brand` et refonte des icônes : non faite (risque de régression sur toute l'application ; à planifier séparément).

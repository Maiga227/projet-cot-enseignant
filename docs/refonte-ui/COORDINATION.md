# Coordination avec l'agent doctorants

Dernière mise à jour : 2026-12-21

## Dépôts et copies locales

| Copie | Rôle | Branche active |
|---|---|---|
| `C:/Users/abdou/Desktop/github-schoolapp` | Agent étudiant + enseignant (moi) | `refonte-ui/lot-1-donnees-connexion-edt` |
| `C:/Users/abdou/github-schoolapp` | Copie de l'agent doctorants / messagerie | `fix/messagerie-audit` (copie non à jour depuis le push) |

Remote `destination` = `https://github.com/Maiga227/projet-cot-enseignant.git` (dépôt cible).
Remote `origin` = `https://github.com/abdomaigaa-ops/schoolapp.git`.

## Branches distantes après `git fetch --all`

| Branche | Dernier commit | Contenu | Propriétaire probable |
|---|---|---|---|
| `destination/main` | `1f4cc00` merge: aligner main sur la refonte messagerie v2 | Messagerie v2, encadrement, documents, `globals.css` | Agent doctorants |
| `destination/feature/espace-doctorant` | `f6be079` test: client HTTP central testable et paliers Playwright 390/1008/1456 | Espace doctorant, portail de connexion unique, cookie non Secure, zoom/mobile enseignant, messagerie commune (contient `fix/messagerie-audit`) | Agent doctorants (poussé le 2026-12-21) |
| `destination/fix/messagerie-audit` | `563c647` wip: refactor messagerie (non commité) - état de référence | Base de `feature/espace-doctorant` | Agent doctorants (poussé le 2026-12-21) |
| `origin/main` | `cac8857` feat(enseignant): refonte messagerie + menu lateral repliable | Messagerie, menu latéral, `globals.css` | Agent doctorants |
| `origin/feat/etudiant-prompt1` | `4645347` Espace étudiant — corrections visuelles | Écrans étudiants (ancien) | Travaux antérieurs |
| `origin/feat/import-notes-csv` | `a7602f4` chore(gitignore) | Ignore `prisma/prisma` | Travaux antérieurs |
| `origin/feat/teacher-space-ens-01-02` | `2a68eae` docs(enseignant) | Docs enseignant | Travaux antérieurs |
| `origin/feat/teacher-space-foundations` | `f4fc359` docs(ENS-06.1) | Docs | Travaux antérieurs |
| `origin/freebuff/e73305bbf96485b29faafa8b` | `1e11350` feat(lmd): compte 2403103 | Seed / README | Travaux antérieurs |
| `destination/backup/emploi-du-temps-avant-fusion` | `8cf7abf` espace Emploi du temps | Sauvegarde | Travaux antérieurs |

Branches poussées par l'agent doctorants (2026-12-21) :
- `feature/espace-doctorant` → `f6be079` : 12 commits (espace doctorant, co-encadrement, réunions avec participants, API `?role=`, messagerie commune, surveillances, client HTTP, Playwright 390/1008/1456).
- `fix/messagerie-audit` → `563c647` : base de `feature/espace-doctorant` (contient aussi portail unique, cookie non Secure et correctif zoom/mobile).

Dernière mise à jour : 2026-12-21

## Carte des fichiers partagés

| Fichier | Modifié par l'autre branche ? | Usage lot |
|---|---|---|
| `src/app/layout.tsx` | Oui, dans `feature/espace-doctorant` (viewport ajouté) | Lot 2 — à compléter |
| `src/app/globals.css` | Oui, `destination/main` (+2099 lignes) et `feature/espace-doctorant` (+2 lignes) | Lots 2 et 3 — fichier partagé, modifications ciblées seulement |
| `src/components/select-menu.tsx` | Non | Créé dans le WIP |
| `src/components/emploi-du-temps/emploi-du-temps-view.tsx` | Non | Lot 1 — modifié |
| `src/app/enseignant/teacher-app-shell.tsx` | Oui, branche locale (2 lignes) ; WIP l'a déjà modifié | Lots 2/3 |
| `src/features/encadrement/**` | Oui (messagerie v2, `conversation-view.tsx` supprimé) | Espace doctorants — non modifié |
| `src/features/encadrement/components/ui.tsx` | Non dans `destination/main`, partagé | `useOnline` / `ErrorState` — non modifié, variante à prévoir |
| `src/app/enseignant/encadres/*` | Oui | Non modifié |
| `src/app/enseignant/messages/*` | Oui, `[conversationId]` supprimé | Non modifié |
| `src/app/enseignant/enseignements/teacher-tables.tsx` | Oui, branche locale (4 lignes) ; WIP l'a déjà modifié | Lots 2/3 |
| `src/lib/session.ts`, `src/lib/teacher-session.ts` | Oui, branche locale ; WIP les a déjà modifiés | Intégration |
| `src/app/enseignant/notes/teacher-note-sheet.tsx` | Oui, branche locale (4 lignes) | Lot 3 |
| `src/features/support-cours/components/dialogs.tsx` | Oui, `destination/main` | Lots 2/3 |
| `src/app/enseignant/teacher-sidebar-nav.tsx` | Oui, `destination/main` | Lot 3 |
| `prisma/schema.prisma` | Oui, `destination/main` | Non modifié au lot 1 |

## État au lot 1

- Aucun fichier partagé avec l'autre agent n'est modifié au lot 1.
- `emploi-du-temps-view.tsx` n'est pas modifié par l'autre branche.
- La page `messages/[conversationId]` est supprimée par l'autre branche : le message générique de cet écran n'est pas corrigé ici. Il sera revu lors du lot 4 ou lors de l'intégration de la nouvelle messagerie.

## Décisions du décideur

- **Tableaux** : le tableau plein largeur sur téléphone est un choix assumé. Pas de cartes. Ne pas modifier la disposition ni les colonnes. (Rappelé par le décideur le 2026-12-21.)

## Stratégie d'intégration retenue

- Les branches de lot partent de `destination/feature/espace-doctorant` (`f6be079`), qui contient `main` et tout le travail de l'agent doctorants.
- Le lot 1 y a été rebasé le 2026-12-21 (9 commits).
- Les fichiers perdus de l'agent doctorants (`src/app/globals.css` +74/-34 et `mail-folders-screen.tsx` +78/-34, non commités dans sa copie) ne sont pas dans la branche : le `basePath` de `mail-folders-screen.tsx` a été refait au lot 1 (`f47f8e2`) ; les ajustements CSS mobile de la messagerie restent à refaire.

## Ancienne stratégie proposée pour l'intégration (archivée)

1. Base d'intégration : `destination/main`.
2. Pousser la branche WIP `fix/audit-ui-tiroir-dropdowns-notes` en premier, puis rebaser la branche de lot dessus après fusion éventuelle.
3. Pour le lot 1 : rebaser `refonte-ui/lot-1-donnees-connexion-edt` sur `destination/main`. Conflits prévisibles : aucun sur les fichiers du lot 1, mais `src/app/globals.css` et `src/features/encadrement/components/encadres-view.tsx` ont été modifiés dans le WIP et par l'autre branche → prendre la version de `destination/main` pour ces fichiers lors de la résolution.
4. Lots 2 et 3 : attendre la décision sur `layout.tsx`, `globals.css` et les autres fichiers partagés. Proposition : créer des variantes locales (ex. `globals-ui.css`, garde gestuelle dans un composant client monté par les layouts étudiant/enseignant) pour ne pas écraser l'autre agent, puis migrer écran par écran.
5. Ordre de fusion proposé : lot 1 → lot 2 → lot 3 → travail de l'agent doctorants → lot 4.

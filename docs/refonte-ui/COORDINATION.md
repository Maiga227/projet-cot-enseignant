# Coordination avec l'agent doctorants

Dernière mise à jour : 2026-12-21

## Dépôts et copies locales

| Copie | Rôle | Branche active |
|---|---|---|
| `C:/Users/abdou/Desktop/github-schoolapp` | Agent étudiant + enseignant (moi) | `refonte-ui/lot-1-donnees-connexion-edt` |
| `C:/Users/abdou/github-schoolapp` | Copie de l'agent doctorants / messagerie | `fix/messagerie-audit` |

Remote `destination` = `https://github.com/Maiga227/projet-cot-enseignant.git` (dépôt cible).
Remote `origin` = `https://github.com/abdomaigaa-ops/schoolapp.git`.

## Branches distantes après `git fetch --all`

| Branche | Dernier commit | Contenu | Propriétaire probable |
|---|---|---|---|
| `destination/main` | `1f4cc00` merge: aligner main sur la refonte messagerie v2 | Messagerie v2, encadrement, documents, `globals.css` | Agent doctorants |
| `origin/main` | `cac8857` feat(enseignant): refonte messagerie + menu lateral repliable | Messagerie, menu latéral, `globals.css` | Agent doctorants |
| `origin/feat/etudiant-prompt1` | `4645347` Espace étudiant — corrections visuelles | Écrans étudiants (ancien) | Travaux antérieurs |
| `origin/feat/import-notes-csv` | `a7602f4` chore(gitignore) | Ignore `prisma/prisma` | Travaux antérieurs |
| `origin/feat/teacher-space-ens-01-02` | `2a68eae` docs(enseignant) | Docs enseignant | Travaux antérieurs |
| `origin/feat/teacher-space-foundations` | `f4fc359` docs(ENS-06.1) | Docs | Travaux antérieurs |
| `origin/freebuff/e73305bbf96485b29faafa8b` | `1e11350` feat(lmd): compte 2403103 | Seed / README | Travaux antérieurs |
| `destination/backup/emploi-du-temps-avant-fusion` | `8cf7abf` espace Emploi du temps | Sauvegarde | Travaux antérieurs |

Branches locales non poussées dans la copie `C:/Users/abdou/github-schoolapp` (à confirmer avec l'autre agent) :
- `main` : `ff3f2fe` fix(ui): zoom et menu mobile enseignant, `d41973a` fix(auth): cookie non Secure en HTTP, `565de66` feat(auth): portail de connexion unique.
- `fix/messagerie-audit` : `9168da6`, `ed1d334`, `b03b436`, `9f4c1ef` (messagerie).

Ces commits locaux ne sont pas dans `destination/main`. Ils touchent notamment `layout.tsx`, `teacher-login-form.tsx`, `lib/session.ts`, `lib/teacher-session.ts`, `teacher-app-shell.tsx`, `teacher-tables.tsx`, `conversation-view.tsx` (supprimé).

## Carte des fichiers partagés

| Fichier | Modifié par l'autre branche ? | Usage lot |
|---|---|---|
| `src/app/layout.tsx` | Oui, branche locale `ff3f2fe` (pas dans `destination/main`) | Lot 2 — **bloqué, décision attendue** |
| `src/app/globals.css` | Oui, `destination/main` (+2099 lignes) et branche locale | Lots 2 et 3 — **bloqué, décision attendue** |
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

## Stratégie proposée pour l'intégration (à valider)

1. Base d'intégration : `destination/main`.
2. Pousser la branche WIP `fix/audit-ui-tiroir-dropdowns-notes` en premier, puis rebaser la branche de lot dessus après fusion éventuelle.
3. Pour le lot 1 : rebaser `refonte-ui/lot-1-donnees-connexion-edt` sur `destination/main`. Conflits prévisibles : aucun sur les fichiers du lot 1, mais `src/app/globals.css` et `src/features/encadrement/components/encadres-view.tsx` ont été modifiés dans le WIP et par l'autre branche → prendre la version de `destination/main` pour ces fichiers lors de la résolution.
4. Lots 2 et 3 : attendre la décision sur `layout.tsx`, `globals.css` et les autres fichiers partagés. Proposition : créer des variantes locales (ex. `globals-ui.css`, garde gestuelle dans un composant client monté par les layouts étudiant/enseignant) pour ne pas écraser l'autre agent, puis migrer écran par écran.
5. Ordre de fusion proposé : lot 1 → lot 2 → lot 3 → travail de l'agent doctorants → lot 4.

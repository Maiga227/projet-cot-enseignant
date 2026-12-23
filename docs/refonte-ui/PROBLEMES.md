# Problèmes de l'audit et correctifs

Dernière mise à jour : 2026-12-21

## Problème 1 — Connexion enseignant et étudiant

**Cause exacte**
- `src/app/enseignant/actions.ts:29-62` (`loginTeacherAction`) : aucun `try/catch` autour de l'accès Prisma, de la vérification du mot de passe et de la création de session. Une erreur serveur remonte en erreur non gérée.
- `src/app/actions.ts:36-90` (`loginAction`) : même absence de `try/catch` autour de la recherche étudiant et de la pose du cookie.
- `src/app/enseignant/teacher-login-form.tsx` et `src/app/connexion/login-form.tsx` : un seul message possible, pas de bouton « Réessayer », pas de distinction erreur réseau / service indisponible.
- Documentation de démonstration : les identifiants historiques n'existent pas dans le seed. Les comptes réellement seedés sont dans `prisma/seed-uam.mjs` (aucun identifiant recopié ici).

**Correctif prévu**
- Encadrer les accès base, la session et les cookies par `try/catch`.
- Messages distincts : identifiants incorrects, trop de tentatives, service momentanément indisponible, problème de connexion.
- Bouton « Réessayer » affiché pour les erreurs service et réseau.
- Garde cliente (`LoginErrorBoundary`) pour l'échec réseau d'une Server Action.
- Renvoi vers le README / le seed pour les comptes de démonstration.

**Écrans concernés** : `/connexion`, `/enseignant/connexion`.

**Commit** : `6aa2bb7` (et `6da1f1b` pour la documentation de la base).

## Problème 2 — Emploi du temps et messages d'erreur génériques

**Cause exacte**
- `.env:1` : `DATABASE_URL=file:./prisma/dev-lmd.db` est résolu par Prisma depuis `prisma/`, donc vers `prisma/prisma/dev-lmd.db`. Cette base avait 0 ligne `HoraireGrille` → API `/api/v1/horaires/grille` en 404.
- `src/components/emploi-du-temps/emploi-du-temps-view.tsx:174-193` : un seul `catch` affiche « Impossible de charger la grille horaire. Vérifiez votre connexion. » pour 401, 404, 5xx, réponse invalide et vraie coupure réseau.
- `src/app/(app)/choix-filiere/error.tsx:5` : « Une erreur est survenue. » sans précision utile.
- `src/features/choix-filiere/components/FormulaireClassement.tsx:108` : « Envoi impossible. Vérifiez votre connexion. » pour toute exception.
- `src/features/support-cours/components/add-file-dialog.tsx:82` : « Vérifiez votre connexion » pour tout `onerror`.
- `src/features/encadrement/components/ui.tsx:123` : `useOnline()` se base sur `navigator.onLine` seul (fichier partagé doctorants, non modifié).

**Correctif prévu**
- Migrer la ligne `HoraireGrille` dans la base utilisée (fait, après sauvegarde) et documenter le chemin dans `.env` et `README.md`.
- Classer les erreurs : hors connexion réelle (échec de requête), session expirée (401 → redirection connexion), aucune grille (404, message métier), erreur serveur (5xx), réponse invalide. Chaque cas a un message et « Réessayer ».
- Supprimer l'écriture hasardeuse de l'état en cas d'erreur partielle.
- Corriger les messages génériques des écrans étudiant/enseignant cités.
- `conversationId` (messages enseignant) : page supprimée par l'autre agent dans `destination/main` → non modifiée, voir `COORDINATION.md`.

**Écrans concernés** : `/emploi-du-temps`, `/enseignant/emploi-du-temps`, `/choix-filiere`, support de cours (dialogue d'envoi).

**Commit** : `c2d448b` (emploi du temps), `ee2a6ef` (messages génériques), `9041b01` (tests Playwright).

## Problème 3 — Zoom à deux doigts

**Cause exacte**
- `src/app/layout.tsx:18-25` : viewport sans `maximum-scale`, sans `userScalable: false`.
- Aucun écouteur `gesturestart` / `gesturechange` / `gestureend` dans `src`.
- `src/app/globals.css` : pas de `touch-action` sur `html`, `body`, `.phone`.

**Correctif prévu (lot 2)**
- Viewport `width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover`.
- `touch-action: manipulation` sur les racines.
- Blocage des gestes iOS dans le layout racine.
- Signalement accessibilité : zoom manuel désactivé.

**Fichiers partagés** : `src/app/layout.tsx`, `src/app/globals.css` → voir `COORDINATION.md` (modifiés par l'autre agent). Décision attendue avant lot 2.

## Problème 4 — Saut à la saisie sur iPhone

**Cause exacte**
- `src/app/enseignant/emploi-du-temps/teacher-edt.module.css:1091-1102` : champs à 14 px ; `.searchInput` ligne 1237 à 13 px.
- `src/app/enseignant/encadrement/encadrement.module.css:468-476` : `.searchInput` à 15 px.
- `src/app/enseignant/notes/teacher-note-sheet.tsx:678,717` : `!text-[13px]` + `autoFocus` ; champs de notes ligne 776 à 14 px.
- `src/app/enseignant/enseignements/teacher-tables.tsx:202` : `!text-[13px]` + `autoFocus`.
- `src/features/encadrement/components/conversation-view.tsx:190-210` : écriture directe de `root.style.height` depuis `visualViewport` (supprimé par l'autre agent dans `destination/main`).
- Focus automatiques : `appel-view.tsx:78,124`, `documents-view.tsx:415`, `support-cours/components/dialogs.tsx`.
- `100vh` restants, barres fixes (FAB, toast, composer).

**Correctif prévu (lot 2)** : champs ≥ 16 px, `dvh`, focus non agressif, revue des barres fixes. Fichiers partagés à traiter après décision.

## Problème 5 — Harmonisation visuelle

**Cause exacte**
- Textes techniques visibles : `src/app/enseignant/notes/teacher-note-sheet.tsx:854` (« ENS-06.1 · Aperçu fictif en lecture seule · Aucune écriture »), `:670` (« Aperçu d'une feuille de notes »), `src/app/(app)/profil/page.tsx:62`, `src/app/enseignant/profil/page.tsx:86` (« lecture seule »), `src/app/(app)/support-de-cours/[courseId]/page.tsx:31`, `src/features/support-cours/components/course-view.tsx:654`, PDF de convocations / documents / sanctions (mentions de démonstration).
- 53 fichiers `.ts/.tsx` avec couleurs hex en dur ; deux jeux de jetons (`--brand`, `--bleu-*`) ; 157 `!important` ; icônes SVG inline de tailles et épaisseurs variées ; champs hétérogènes.

**Correctif prévu (lot 3)** : jetons uniques, composants communs, jeu d'icônes, suppression des textes techniques, écran pilote Feuille de notes, tiroir enseignant aligné. Les tableaux pleine largeur sur téléphone sont un choix assumé et restent tels quels.

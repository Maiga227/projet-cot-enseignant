# Capture preuves — Vérification ENS-04 / ENS-05 (espace enseignant)

> **Objet :** dossier de preuves à consulter tel quel. Chaque capture est
> isolée, numérotée, avec ce qu'on y voit, ce qui a été essayé, et le
> verdict. Le visuel fait foi : jugez sur les images.
>
> **Branche vérifiée :** `feat/teacher-space-foundations` @ `31681d32`
> (voir §0 pour l'écart avec l'annonce initiale de 12 commits).
> **Environnement :** base de test locale (`/tmp/teacher-test.db`),
> `PROFIL_ETABLISSEMENT=UNIVERSITE_LMD`, seed UAM relancé, navigateur cloud.
> **Vérificateur :** rôle de vérification uniquement. Aucun fichier du
> dépôt n'a été modifié ni commité par la vérification. Le seul correctif
> local (une ligne d'import) a servi à pouvoir tester le reste ; il a été
> restauré à l'original ensuite. Voir §1.
> **Date :** 15 décembre 2026.

```
capture preuves/
├── README.md          ← ce document : observations + paradigme d'écran
└── images/            ← les captures, dans l'ordre du parcours
```

---

## 0. Ce qui a réellement été vérifié (état des lieux honnête)

- La branche compte **21 commits** d'avance sur `main` (vérifié par
  `git rev-list origin/main..origin/feat/teacher-space-foundations`),
  pas 12 comme annoncé. Les 9 derniers portent déjà sur ENS-05
  (affectations, périmètres, liste d'étudiants).
- `main` = ancêtre de la branche, 0 commit de retard. `main` n'a pas
  été modifié.
- Fichiers ajoutés par la branche : 15 (5 documents ENS-01→05, schéma
  Prisma, seed UAM, 3 pages enseignant + formulaire + 2 actions +
  2 bibliothèques). **Aucun fichier étudiant modifié** — vérifié par
  `git diff --stat origin/main...branche`.
- Comptes de test présents après seed : `ENS-DEMO-001`
  (Moussa Garba, moussa.garba@uam.test) et `ENS-DEMO-002`
  (Aïssata Mahamadou, aissata.mahamadou@uam.test), mot de passe
  `TeacherDemo2026!`. Affectations de démo : ENS-DEMO-001 →
  MAT3011 (TD) et MAT3012 (CM), Groupe MPI-2 ; ENS-DEMO-002 →
  MAT3013 (TP) et PHY3011 (TD), Groupe MPI-2B. Un étudiant par groupe
  (2403101 / Groupe MPI-2, 2403102 / Groupe MPI-2B).
- Contrôles automatisés **sur la copie locale corrigée** (voir §1) :
  `npm test` → **96/96** ; `npx tsc --noEmit` → **0 erreur** ;
  `npm run build` → **succès**. Sur le code d'origine de la branche,
  `tsc` et `build` échouent (voir §1). Il n'y a **aucun test automatisé
  enseignant** dans la branche : les 96 tests sont ceux de l'espace
  étudiant.

---

## 1. 🔴 Défaut bloquant trouvé avant le navigateur

**Fichier :** `src/app/enseignant/connexion/page.tsx`, ligne 7.

```ts
// Code de la branche (faux) :
import { TeacherLoginForm } from "./teacher-login-form";
// Le fichier est en fait dans le dossier parent :
// src/app/enseignant/teacher-login-form.tsx
// Correction (une ligne) :
import { TeacherLoginForm } from "../teacher-login-form";
```

**Preuves :**

| Contrôle | Code d'origine de la branche | Après correction locale |
|---|---|---|
| `npx tsc --noEmit` | ❌ 1 erreur TS2307 « Cannot find module './teacher-login-form' » | ✅ 0 erreur |
| `npm run build` | ❌ échec « Module not found », code de sortie 1 | ✅ succès, les 4 routes enseignant dans le build |
| `GET /enseignant/connexion` (navigateur) | ❌ HTTP 500, page d'erreur Next.js | ✅ 200, page de connexion enseignant |
| `GET /enseignant` (navigateur) | ❌ HTTP 500 | ✅ 200 après connexion |

**Conséquence :** en l'état, la branche ne peut pas être fusionnée —
elle casse le build et rend l'espace enseignant inaccessible.

**À faire par l'équipe dev :** corriger cette ligne sur la branche,
relancer `npm test`, `npx tsc --noEmit`, `npm run build`, puis refaire
l'essai navigateur. Le reste de ce dossier a été vérifié **avec**
cette correction appliquée uniquement dans la copie locale de test.

---

## 2. Les captures, une par une

Convention : **Écran** = ce qui est à l'écran · **Essai** = l'action faite ·
**Verdict** = conforme ou non, et pourquoi.

### Capture 01 — `images/01-connexion-erreur-1280.png`

![01](images/01-connexion-erreur-1280.png)

- **Écran :** page d'erreur du serveur (HTTP 500) affichée par le navigateur.
- **Essai :** ouvrir `/enseignant/connexion` sur le code d'origine de la branche.
- **Verdict :** 🔴 **Échec confirmé.** C'est la preuve visuelle du §1 :
  la page enseignant ne se construit même pas. L'image montre l'écran
  d'erreur, pas la connexion enseignant.

### Capture 02 — `images/02-connexion-enseignant-apres-correction-import-1280.png`

![02](images/02-connexion-enseignant-apres-correction-import-1280.png)

- **Écran :** « Connexion enseignant » — bandeau bleu U-connect avec
  logo, `U-connect`, `Université Abdou Moumouni`, « Espace enseignant »,
  « Accès professionnel sécurisé ». Champs « Matricule ou adresse
  professionnelle » et « Mot de passe » (bouton « Voir »), case
  « Se souvenir de moi », bouton « Se connecter ». Lien « Accéder à
  l'espace étudiant ». Pied : « Accès réservé aux comptes enseignants
  habilités par l'établissement. » + `Université Abdou Moumouni © 2026`.
- **Essai :** rouvrir `/enseignant/connexion` après la correction locale
  de l'import (§1).
- **Verdict :** ✅ **La page s'affiche.** La connexion enseignant réutilise
  la coquille de connexion étudiante (`phone login`, `brand-head`,
  `login-card`, `page-foot`) — sur cet écran, le paradigme est respecté.
  Réserve de forme : à ≥768 px, le deuxième panneau est vide (fond clair
  sans texte) alors que la connexion étudiante y affiche son argumentaire ;
  et les textes sont durs (`Espace enseignant`, `Accès professionnel
  sécurisé`) au lieu de venir de la marque. Détail au §4.5.

### Capture 03 — `images/03-mauvais-mot-de-passe-1280.png`

![03](images/03-mauvais-mot-de-passe-1280.png)

- **Écran :** la même page, avec le bandeau rouge
  « Identifiant ou mot de passe incorrect. »
- **Essai :** `ENS-DEMO-001` + mauvais mot de passe, bouton « Se connecter ».
- **Verdict :** ✅ **Refus correct.** Message générique : il ne révèle ni
  si le compte existe, ni quel champ est faux. Conforme à la règle
  du guide d'authentification (guide 02 du dossier
  `docs/nextjs-local-guides/`).

### Capture 04 — `images/04-accueil-ens001-1280.png`

![04](images/04-accueil-ens001-1280.png)

- **Écran :** barre bleue (logo `U-connect`, `Université Abdou Moumouni`,
  bouton « Déconnexion ») ; « ESPACE ENSEIGNANT » ; « Bonjour, Moussa
  Garba » ; « Voici votre espace professionnel U-connect. » ; carte
  « Compte enseignant authentifié » avec badge vert « Session active »,
  matricule `ENS-DEMO-001`, adresse `moussa.garba@uam.test` ; encadré
  « Fondation de l'espace enseignant » ; bouton « Consulter mes
  enseignements ».
- **Essai :** connexion réussie avec `ENS-DEMO-001` / `TeacherDemo2026!`.
- **Verdict :** ✅ **Connexion et redirection correctes** (`/enseignant`,
  nom et matricule affichés). ⚠️ **Mais pas notre paradigme d'écran** :
  c'est une page « bricolée » hors de la coquille étudiante — pas de
  barre du haut à 56 px, pas de pied fixe, pas de navigateur latéral,
  une grosse carte avec bordure et un encadré dans l'encadré. Voir §4.
- **Essai complémentaire (sans capture) :** actualisation de la page →
  la session reste valide, même accueil. ✅

### Capture 05 — `images/05-enseignements-ens001-1280.png`

![05](images/05-enseignements-ens001-1280.png)

- **Écran :** « Mes enseignements » ; deux cartes : **TD** — Suites et
  séries, `MAT3011 · ENSEIGNANT TD`, Groupe MPI-2, 1 étudiant ;
  **CM** — Intégrales généralisées, `MAT3012 · ENSEIGNANT CM`,
  Groupe MPI-2, 1 étudiant. Bouton « Consulter le groupe » sur chaque carte.
- **Essai :** clic sur « Consulter mes enseignements » depuis l'accueil.
- **Verdict :** ✅ **Périmètre correct côté données** : ENS-DEMO-001 ne
  voit que ses deux affectations, Groupe MPI-2. ⚠️ **Paradigme non
  respecté** : liste en cartes empilées au lieu d'un tableau sans cadre
  (§4.2). Sur ordinateur, la grille passe en 2 colonnes (`md:grid-cols-2`) :
  ici les cartes restent empilées car la fenêtre est étroite — point à
  rsolidifier dans le lot d'écran (§5).

### Capture 06 — `images/06-detail-groupe-ens001-1280.png`

![06](images/06-detail-groupe-ens001-1280.png)

- **Écran :** « Suites et séries » — `MAT3011 · Groupe MPI-2 · TD ·
  2026/2027 / S3` ; carte « Liste des étudiants — 1 inscrit(s) » ;
  tableau Matricule / Nom et prénom / Formation / Niveau ; une ligne :
  `2403101`, `Diop Aminata`, `FAST — Licence 2 MPI`, `Licence 2`.
- **Essai :** clic « Consulter le groupe » sur MAT3011.
- **Verdict :** ✅ **Données correctes** : seul l'étudiant du Groupe MPI-2
  apparaît. ⚠️ **Paradigme non respecté** : le tableau est enfermé dans
  une carte à bordure et un en-tête de carte, avec un fond d'en-tête
  inventé (`#edf2f7`) au lieu du bleu fixe des tableaux étudiants
  (`#dbe6f2`) ; pas de `TableScroller`, donc pas d'en-tête immobile (§4.3).

### Capture 07 — `images/07-enseignements-ens002-1280.png`

![07](images/07-enseignements-ens002-1280.png)

- **Écran :** « Mes enseignements » d'Aïssata Mahamadou : **TP** — Séries
  de fonctions, `MAT3013 · ENSEIGNANT TP`, Groupe MPI-2B, 1 étudiant ;
  **TD** — Mécanique du point, `PHY3011 · ENSEIGNANT TD`, Groupe MPI-2B,
  1 étudiant.
- **Essai :** déconnexion de l'enseignant 1, connexion `ENS-DEMO-002`.
- **Verdict :** ✅ **Périmètre correct** : l'enseignant 2 ne voit que le
  Groupe MPI-2B. Aucune affectation de l'enseignant 1 n'apparaît.
  ⚠️ Même réserve de paradigme que la capture 05 (§4).

### Capture 08 — `images/08-acces-croise-404-1280.png`

![08](images/08-acces-croise-404-1280.png)

- **Écran :** « 404 — This page could not be found. »
- **Essai :** sous la session de l'enseignant 2, ouvrir directement l'URL
  du détail de l'enseignant 1
  (`/enseignant/enseignements/cmxp1dc8a000ctqvwzll45wkx`).
- **Verdict :** ✅ **Refus correct côté serveur.** Aucune donnée révélée.
  Le contrôle se fait dans la fonction serveur
  (`getTeacherAssignmentStudents` filtre par `teacherId` + permission
  `STUDENT_LIST_READ`), pas seulement en masquant un lien. C'est
  exactement la règle exigée : **chaque page et chaque action vérifie
  les droits côté serveur ; un layout seul ne protège rien.**
- **Essais complémentaires (sans capture) :**
  - Session enseignant seule → `/tableau-de-bord` redirige vers la
    connexion étudiante (`/connexion`). ✅ Les deux cookies ne se
    mélangent pas (`uconnect_teacher_session` ≠ `schoolapp_student`).
  - Déconnexion de l'enseignant 1 → retour à `/enseignant/connexion` ;
    `/enseignant` ensuite → redirigé vers la connexion. ✅
  - Champs vides à la connexion enseignant → bloqués (champs `required`). ✅

### Capture 09 — `images/09-connexion-enseignant-375.png`

![09](images/09-connexion-enseignant-375.png)

- **Écran :** la connexion enseignant en mobile 375 px : bandeau bleu,
  champs pleine largeur, bouton « Se connecter », pied visible.
- **Essai :** viewport 375 × 812, page déconnectée.
- **Verdict :** ✅ **Aucun débordement horizontal** (largeur de défilement
  = 375 = largeur d'écran, mesurée). Champs et bouton entièrement visibles.
  C'est le seul écran enseignant construit avec la coquille étudiante ;
  il est conforme sur ce point.

### Capture 10 — `images/10-enseignements-ens002-375.png`

![10](images/10-enseignements-ens002-375.png)

- **Écran :** « Mes enseignements » de l'enseignant 2 en mobile 375 px :
  les deux cartes empilées pleine largeur.
- **Essai :** viewport 375 × 812, session ENS-DEMO-002.
- **Verdict :** ✅ **Pas de débordement horizontal.** ⚠️ Reste le problème
  de paradigme : des cartes à bordure au lieu du tableau sans cadre (§4.2).

### Capture 11 — `images/11-detail-groupe-ens002-375.png`

![11](images/11-detail-groupe-ens002-375.png)

- **Écran :** détail MAT3013 en mobile 375 px : « Séries de fonctions »,
  `MAT3013 · Groupe MPI-2B · TP · 2026/2027 / S3`, « Liste des étudiants —
  1 inscrit(s) » ; tableau Matricule / Nom et prénom / Formation, une
  ligne (`2403102`, Issoufou Ibrahim, `FAST — Lice…` coupé) ; **une barre
  de défilement horizontal est visible en bas du tableau**.
- **Essai :** viewport 375 × 812, clic sur « Consulter le groupe » (MAT3013).
- **Verdict :** ✅ **Page sans débordement** (375 = 375 mesuré) et ✅ données
  correctes (seul l'étudiant du Groupe MPI-2B). 🔴 **Mais scroll horizontal
  interdit dans notre paradigme** : le tableau a une largeur minimale
  forcée de 520 px (`min-w-[520px]`) dans un conteneur `overflow-x-auto`.
  La page ne casse pas parce que le défilement est enfermé dans la carte,
  mais **l'utilisateur doit faire défiler à gauche/droite pour lire la
  Formation et le Niveau** — c'est exactement ce que nos écrans étudiants
  interdisent. Voir §4.3 et le correctif §5.3.

---

## 3. Synthèse des verdicts

| # | Contrôle | Résultat |
|---|----------|----------|
| 1 | Build et types sur le code d'origine | 🔴 Échec (import faux) — §1 |
| 2 | Page `/enseignant/connexion` | ✅ après correction locale |
| 3 | Mauvais mot de passe refusé, message générique | ✅ |
| 4 | Connexion ENS-DEMO-001, accueil, actualisation | ✅ fonctionnel · ⚠️ hors paradigme |
| 5 | Enseignements ENS-DEMO-001 (Groupe MPI-2 uniquement) | ✅ données · ⚠️ hors paradigme |
| 6 | Détail de groupe ENS-DEMO-001 | ✅ données · ⚠️ hors paradigme |
| 7 | Enseignements ENS-DEMO-002 (Groupe MPI-2B uniquement) | ✅ données · ⚠️ hors paradigme |
| 8 | Accès croisé par URL directe → 404 | ✅ |
| 9 | Déconnexion + accès direct après déconnexion | ✅ |
| 10 | Cloisonnement étudiant/enseignant (cookies distincts) | ✅ |
| 11 | Mobile 375 px : connexion, liste, détail | ✅ pas de débordement de page |
| 12 | Mobile 375 px : scroll horizontal **dans** le tableau | 🔴 présent (capture 11) |
| 13 | Espace étudiant inchangé par la branche | ✅ (diff : aucun fichier étudiant) |

**En une phrase :** la mécanique (session, droits, périmètres) est bonne ;
le **build est cassé** (§1) et les **écrans enseignant ne suivent pas notre
paradigme** (§4). La section suivante définit ce paradigme, relevé sur les
écrans étudiants réels, puis §5 donne l'ordre de correction.

---

## 4. Notre paradigme d'écran — la règle à appliquer à l'espace enseignant

Relevé sur le code étudiant actuel : `src/app/(app)/layout.tsx`,
`src/app/globals.css` (2903 lignes), `src/components/table-scroller.tsx`,
`src/app/connexion/page.tsx`, les vues Notes/Absences/Sanctions.

### 4.1 La coquille : un écran = un en-tête fixe, une zone qui défile, un pied fixe

- La page elle-même **ne défile jamais** : `html`/`body` en
  `overflow: hidden`, hauteur `100dvh`. Une seule zone interne défile,
  **verticalement uniquement** (`overflow-y: auto`, `overflow-x: hidden`,
  barre de défilement masquée, inertie tactile).
- Structure type d'un écran (`src/app/(app)/layout.tsx` + `.page`) :
  - **`.topbar` — barre du haut fixe, 56 px** (`--topbar-h: 56px`),
    toujours visible, jamais dans la zone qui défile. Fond bleu
    institutionnel (`.brand-head`, `--brand: #1b4b82`, trame fixe).
    Trois zones : gauche = menu (hamburger sur mobile/tablette),
    centre = emblème + nom de l'app + nom de l'établissement
    (`BrandLogo` 26 px, nom sur 1 à 2 lignes, jamais tronqué),
    droite = cloche des notifications + avatar du profil (44 px).
  - **`.page-head` — en-tête d'écran fixe** (titre, filtres, sélecteur de
    semestre…) : hors défilement, fond blanc.
  - **Zone centrale défilante** : `.page-scroll` (listes) ou le corps
    d'un tableau `.tbl-body`. C'est la **seule** zone qui défile.
  - **`.page-foot` — pied fixe** dans le flux en bas : synthèse
    (`.notes-foot`, fond `#eef2f7`, séparateur `--border`), note légale
    (`.foot-note`, 0.6875rem, gris `#6b7b8c`), ou bouton d'action principal.
    Marge basse de sécurité : `--bottom-clear` (zone sûre + 80 px) pour ne
    jamais passer sous les boutons du navigateur mobile.
- **Largeurs :** mobile < 768 px : colonne unique, 430 px maximum,
  centrée (`max-width: 430px`). Tablette ≥ 768 px : pleine largeur,
  contenu limité à `--content-max: 1200px`, centré, marges latérales
  `--page-pad: clamp(16px, 3vw, 32px)`. Ordinateur ≥ 1024 px : menu
  latéral permanent de `--sidebar-w: 288px` à gauche (fond bleu,
  marque en tête, hamburger et marque centrale masqués), barre du haut
  de 56 px conservée à droite, contenu à droite du menu.
- **Les pop-ups** (fenêtre Justifier, etc.) suivent le même patron partout :
  feuille descendant du haut sur mobile, fenêtre centrée de 520 px dès
  ≥ 768 px, en-tête fixe, formulaire défilant, pied fixe avec le bouton
  pleine largeur. Jamais de fenêtre inventée par écran.

> **Écart enseignant actuel :** pas de coquille du tout. Chaque page
> enseignant est une page libre : `min-h-screen` + conteneur centré
> `max-w-6xl` inventé, en-tête maison différente à chaque page
> (accueil : barre avec logo 42 px et bouton Déconnexion ; liste et
> détail : aucun en-tête, juste un lien « retour »). Il faut un layout
> enseignant unique, sur le même patron que `(app)/layout.tsx` :
> barre du haut 56 px (marque + nom de l'enseignant/avatar +
> déconnexion), menu latéral dès 1024 px, pied fixe.

### 4.2 Pas de cartes-cadres : les listes sont des tableaux sans cadre

- **Règle : pas de boîtes empilées.** Sur les écrans étudiants, une liste
  de données = **un tableau pleine largeur, sans cadre extérieur** :
  fond blanc, lignes séparées par un simple filet bas
  (`border-bottom: 1px solid var(--border)`), alternance de fond très
  discrète (blanc / `#faf9f6`), en-tête de tableau fixe bleu clair
  (`#dbe6f2`, texte `#1c3552`). La page est le tableau ; il n'y a pas de
  « carte » autour, pas d'ombre, pas de coin arrondi sur la liste.
- Les seuls endroits où une carte blanche existe : **l'écran de
  connexion** (exception voulue et documentée dans le CSS : « La carte
  blanche est l'exception voulue à la règle sans carte ») et les
  **tuiles du tableau de bord étudiant** (accès rapides, pas des données).
  Une liste de données n'est jamais rendue en cartes.
- **`.card` existe mais est sobre** : fond blanc, bordure 1 px `--border`,
  rayon 10 px (12 px dès 768 px), ombre quasi nulle. Elle sert aux panneaux
  ponctuels, jamais à empiler les lignes d'une liste.

> **Écart enseignant actuel :** « Mes enseignements » rend chaque
> affectation en **carte à bordure avec encadré intérieur** (badge +
> grille 2 colonnes + bouton pleine largeur), l'accueil empile une carte
> dans une carte (carte « Compte authentifié » contenant un encadré
> « Fondation… » à fond `#faf9f6`), et l'état vide est aussi une carte.
> À remplacer par un tableau sans cadre : colonnes
> **Modalité · Matière (code + intitulé) · Groupe · Étudiants · Action**,
> sur le patron Notes/Absences, avec pied fixe de synthèse si besoin
> (ex. nombre d'affectations).

### 4.3 Les tableaux : largeur 100 %, jamais de scroll horizontal

C'est la règle la plus importante de nos écrans, et celle que l'écran
enseignant casse aujourd'hui (capture 11).

- **Le tableau fait toujours 100 % de la largeur.** Aucune largeur
  minimale (`min-width`) sur un tableau, aucun conteneur
  `overflow-x: auto`. Le défilement horizontal est **interdit** :
  sur mobile, seul le défilement vertical existe.
- **Comment on fait, concrètement :**
  1. `table-layout: fixed` + `width: 100%` + un `<colgroup>` qui fixe la
     part de chaque colonne en % (`TableScroller`, `cols={[...]}`).
     Exemples étudiants réels :
     - Notes LMD mobile : `["27%","0px","9%","9%","10%","10%","10%","12%","0px","13%"]`
     - Absences LMD mobile : `["34%","0px","12%","20%","14%","0px","20%"]`
  2. **Colonnes ajoutées sur grand écran = `0px` sur mobile.** La colonne
     existe dans le tableau (`visibility: hidden`, contenu `display: none`,
     largeur `0px` via le colgroup) : elle ne décale rien sur mobile et
     apparaît en vraie colonne dès 768 px. C'est la méthode « présente
     mais invisible ». Les libellés longs d'ordinateur (`lbl-l`) sont
     masqués sur mobile au profit des libellés courts (`lbl-s`).
  3. **Le texte passe à la ligne, il n'est jamais coupé ni caché** :
     `white-space: normal`, `overflow-wrap: break-word` sur les cellules
     de texte (matière, objet). Un nom de matière long revient à la ligne
     dans sa colonne (preuve validée : « Intégrales généralisées » entier
     sur deux lignes). Les en-têtes de colonnes restent sur une ligne
     (`white-space: nowrap`) avec une taille adaptée pour tenir dès 320 px.
  4. **En-tête immobile :** l'en-tête du tableau est un **frère** de la zone
     qui défile (`TableScroller` : `.tbl-head` fixe au-dessus de
     `.tbl-body` qui défile verticalement). Aucun rebond ne peut déplacer
     les libellés de colonnes. Dégradé discret en bas quand il reste des
     lignes cachées (`.tbl-fade`).
  5. **Flèches de détail :** quand une ligne se déplie, la flèche est en
     haut à droite de la cellule principale (32 × 32 px), jamais dans une
     colonne séparée sur mobile ; le détail ouvert occupe toute la largeur.

> **Écart enseignant actuel :** le détail de groupe utilise un tableau
> classique `w-full min-w-[520px]` dans un `overflow-x-auto`, enfermé
> dans une carte (`card mt-6 overflow-hidden`) avec un en-tête de carte
> « Liste des étudiants ». Résultat capture 11 : à 375 px, l'utilisateur
> doit faire défiler horizontalement pour voir Formation et Niveau.
> **Correctif exigé (§5.3) :** tableau `TableScroller` à 4 colonnes en %
> qui tiennent à 375 px (ex. Matricule 22 % · Nom et prénom 38 % ·
> Formation 25 % · Niveau 15 %), nom et formation qui passent à la ligne,
> aucune largeur minimale, en-tête bleu fixe `#dbe6f2`, lignes sans cadre.

### 4.4 En-têtes et pieds d'écran : mêmes rôles, mêmes places

- **En-tête institutionnel (`.brand-head`) :** bleu fixe `--brand`
  (`#1b4b82`), trame discrète en fond (aucune photo externe), décor
  en cercles à droite. Il porte **toujours** : emblème de la marque
  (`BrandLogo`, taille adaptative : 26 px en barre du haut, 54 px mobile /
  88 px ordinateur sur la connexion), nom de l'application
  (`brand.appName`, jamais « SchoolApp » en dur), nom de l'établissement
  (`brand.schoolName` / `schoolFullName`). **Les couleurs ne viennent
  jamais de la configuration** : seul le texte de la marque est lu
  (`src/lib/brand.ts`).
- **En-tête d'écran (`.page-head`, blanc, fixe) :** sur chaque écran de
  données, dans cet ordre : fil d'Ariane ou retour (petit, en haut),
  surtitre `.eyebrow` (0.6875rem, capitales, gris), titre `.page-title`
  (1.25rem mobile → 1.5rem tablette → 1.75rem ordinateur), sous-titre
  `.muted` si besoin, puis les réglages de l'écran (sélecteur, filtres).
- **Pied d'écran (`.page-foot`, fixe) :** synthèse chiffrée ou note
  légale ou action principale — toujours en bas, toujours visible,
  jamais noyé dans le défilement. Sur la connexion : mention de
  confidentialité + `Nom de l'établissement © année`, centrés.

> **Écarts enseignants actuels :**
> - Accueil : en-tête maison (`min-h-16`, logo 42 px, bouton
>   « Déconnexion » bordé blanc) qui ne ressemble ni à la `.topbar`
>   étudiante ni à une barre d'écran ; **aucun pied fixe**.
> - Liste des enseignements et détail de groupe : **aucun en-tête
>   institutionnel**, juste un lien « retour » et des titres en page ;
>   **aucun pied fixe** ; la mention « données fictives » est un petit
>   texte gris en bas de page, pas un pied d'écran.
> - Connexion enseignant : ✅ conforme (même patron que la connexion
>   étudiante), sauf deux textes en dur au lieu de la marque
>   (« Espace enseignant », « Accès professionnel sécurisé ») et le
>   panneau droit vide sur grand écran.

### 4.5 Responsive : mobile d'abord, < 768 px strictement figé

- **Points de rupture (jetons uniques `--bp-*` dans `:root`) :**
  mobile < 768 px · tablette 768–1023 px · ordinateur ≥ 1024 px ·
  large ≥ 1440 px. Le CSS des grandes tailles est **uniquement** en
  `@media (min-width: …)` : en dessous de 768 px, le rendu ne change
  jamais. Aucun JavaScript de mise en page (seul le déplier/replier des
  lignes est permis).
- **À chaque palier, seuls changent :** la largeur du conteneur, les
  marges, la taille des titres, l'apparition du menu latéral (≥ 1024 px),
  l'apparition des colonnes réservées (0 px → vraies largeurs), les
  libellés courts → longs, les pop-ups feuille → fenêtre centrée 520 px.
  Les lignes et leur contenu restent identiques entre mobile et ordinateur.
- **Tactile :** zones d'appui ≥ 44 px partout (`--tap-min: 44px`) : champs
  44 px (46 px dès 768 px), boutons 46–50 px, lignes de menu 44 px,
  bouton « Voir » du mot de passe 40 px (44 px au tactile ≥ 768 px).

> **Écart enseignant actuel :** les pages enseignement inventent leurs
> propres paliers (`sm:`, `md:grid-cols-2`, `max-w-6xl` = 1152 px) au lieu
> des jetons du projet (1200 px, 768/1024). Le détail de groupe n'a
> aucune adaptation mobile (d'où le scroll horizontal, capture 11).
> Il faut repartir des classes et jetons existants (`.page`, `.tbl`,
> `--content-max`, `--page-pad`, `--tap-min`) — **aucune nouvelle valeur**.

### 4.6 Couleurs, textes, densités (à ne pas réinventer)

- **Couleurs fixes du projet** (`:root`, jamais lues depuis la configuration) :
  `--brand: #1b4b82`, `--brand-dark: #133761`, fond de page `#f3f5f8`,
  bordures `--border: #d6dde6`, en-tête de tableau `#dbe6f2`,
  texte d'en-tête de tableau `#1c3552`, lignes alternées blanc / `#faf9f6`,
  erreur fond `#fce8e6` / texte `#9b221a`. Les badges d'état réutilisent
  les classes existantes (`badge-green/-amber/-red/-grey`).
- **Typographie :** titres et corps de tableau en `clamp()` fluide
  (ex. cellules `clamp(0.6875rem, 3vw, 0.8125rem)`) pour tenir de 320 px
  à l'ordinateur sans seuil brutal ; chiffres en `tabular-nums`.
- **Textes profilés :** les libellés viennent des dictionnaires de
  vocabulaire (`src/lib/vocabulaire.ts`) — jamais de mot d'un autre profil
  en dur (« Génie », « Ingénieur », « Apogée », « ENSAM » interdits hors
  du dictionnaire école). Pour l'enseignant : créer l'entrée de
  vocabulaire « enseignant » si de nouveaux libellés apparaissent.

> **Écart enseignant actuel :** couleurs en dur inventées par écran
> (`#edf2f7` pour l'en-tête du tableau de groupe, `#faf9f6` en fond de
> carte, `#718096`, `#536579`…) et classes Tailwind ad hoc
> (`min-w-[520px]`, `max-w-6xl`, `rounded-lg`…) au lieu des classes du
> projet. À remplacer par les jetons et classes ci-dessus.

### 4.7 Règles de contrôle associées (le fond suit la forme)

- **Chaque page, action serveur et route API vérifie les droits côté
  serveur**, au plus près de la ressource (Data Access Layer) : le layout
  seul ne protège rien. L'écran enseignant le fait déjà bien
  (`requireTeacher()` sur chaque page, permission revérifiée avant la
  liste) — à conserver tel quel dans le lot d'écran.
- **Cookies asynchrones :** toujours `await cookies()` (Next.js 16.5.1,
  guides locaux `docs/nextjs-local-guides/`). Lecture en composant
  serveur ; écriture uniquement en action serveur ou route handler.
- **Un lot à la fois :** code → tests → captures → validation → commit.
  Pas de fusion sans les trois contrôles (`npm test`, `tsc`, `build`)
  relancés dans un environnement où les dépendances sont installées.

---

## 5. Ordre de correction demandé (lot « écrans enseignant »)

À faire par l'équipe dev, **étape par étape**, captures à l'appui à
chaque étape, sans toucher à l'espace étudiant ni à `< 768 px` étudiant :

1. **🔴 Débloquer le build** : corriger l'import
   (`./teacher-login-form` → `../teacher-login-form` ou déplacer le
   fichier), relancer `npx tsc --noEmit` (0 erreur) et `npm run build`
   (succès). C'est le §1 ; sans ça, rien d'autre n'est testable.
2. **Créer le layout enseignant** sur le patron `(app)/layout.tsx` :
   coquille `.phone.app-shell`, barre du haut `.topbar.brand-head` 56 px
   (hamburger + marque centrale sur mobile/tablette ; marque en tête du
   menu latéral et actions à droite dès 1024 px), zone `.app-main`,
   pied fixe. L'enseignant y voit son nom/avatar et la déconnexion.
   Les pages actuelles sont alors réduites à `.page` + `.page-head` +
   zone défilante + `.page-foot`.
3. **Refaire « Mes enseignements » en tableau sans cadre** : un seul
   tableau `.tbl`/`TableScroller` pleine largeur (colonnes Modalité ·
   Matière · Groupe · Étudiants · Action), en-tête fixe `#dbe6f2`,
   lignes à filet bas, état vide en ligne du tableau (pas en carte),
   pied de synthèse si besoin. Supprimer les cartes et leurs encadrés.
4. **Refaire le détail de groupe selon §4.3** : `TableScroller` 4 colonnes
   en % adaptées au mobile, nom et formation qui passent à la ligne,
   **supprimer `min-w-[520px]` et `overflow-x-auto`**. Preuve exigée :
   capture 375 px sans barre de défilement horizontal et formation lisible
   en entier (même patron que la capture 11 actuelle, corrigée).
5. **Aligner la connexion enseignant** : textes de la marque au lieu des
   textes en dur, panneau droit ≥ 768 px comme la connexion étudiante,
   pied inchangé. (Écran déjà conforme dans sa structure.)
6. **Contrôles à chaque étape :** `npm test` (96/96 attendu, espace
   étudiant inchangé), `npx tsc --noEmit` (0), `npm run build` (succès),
   captures ordinateur **et** 375 px de chaque écran touché, preuve
   « aucun scroll horizontal » (largeur de défilement = largeur d'écran,
   et tableau lisible sans faire glisser), puis validation avant commit.
   Ne pas pousser sur `main` sans validation explicite.

---

## 6. Ce que la vérification n'a pas fait

- Aucune modification du dépôt GitHub, aucun commit, aucun push.
- Le correctif d'import (§1) n'a été appliqué que dans une copie locale
  de test, puis restauré ; le serveur de test a été arrêté.
- L'espace étudiant n'a été ni modifié ni re-testé en entier : seule
  l'absence de diff sur ses fichiers a été vérifiée, plus la redirection
  `/tableau-de-bord` sous session enseignant.
- Les contrats ENS-03 (données/API de la plateforme centrale) n'ont pas
  été vérifiés : aucun endpoint central n'existe encore ; les données
  vérifiées sont les données locales de démonstration du seed.

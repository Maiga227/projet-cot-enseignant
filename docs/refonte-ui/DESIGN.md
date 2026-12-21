# Système de design U-Connect

Dernière mise à jour : 2026-12-21

## Identité institutionnelle (à conserver)

- Bleu institutionnel : `#1b4b82` (jeton `--brand`).
- Dérivés existants : `--brand-dark` `#133761`, `--bleu-principal` `#1b4a8a`, `#1B4F8F` (choix de filière).
- En-tête avec grille « plan technique » conservé.
- Aucune nouvelle couleur en dur. Les hex existants sont remplacés progressivement par des jetons, écran par écran, au lot 3.

## Jetons actuels (extraits de `src/app/globals.css`)

| Catégorie | Jetons |
|---|---|
| Couleurs | `--brand`, `--brand-dark`, `--bg-page`, `--border`, `--err-bg`, `--err-text`, `--grid`, `--bleu-principal`, `--bleu-pale`, `--gris-fond`, `--texte`, `--texte-secondaire`, `--bordure-champ`, `--bordure-fine`, `--rouge-absent` |
| Typographie | Pile système : `"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif` ; corps 16 px ; champs ≥ 16 px (anti-zoom iOS) |
| Espacements | `--page-pad: clamp(16px, 3vw, 32px)`, `--tap-min: 44px`, `--row-compact: 40px`, `--content-max: 1200px`, `--bottom-clear` |
| Rayons | `--radius-card: 6px`, `--radius-field: 12px`, `--radius-chip: 999px`, `--radius-tag: 6px` |
| Z-index | `--z-topbar: 30`, `--z-toast: 60`, `--z-popover: 70`, `--z-popup: 80`, `--z-drawer: 100`, `--z-scrim: 90` |
| Points de rupture | `--bp-tablet: 768px`, `--bp-desktop: 1024px`, `--bp-wide: 1440px` |
| Structures | `--topbar-h: 56px`, `--sidebar-w: 236px` |

Le lot 3 unifie `--brand` et `--bleu-*` en un seul jeu, sans changer les valeurs institutionnelles.

## Règles d'usage

- Zones tactiles : minimum 44 px (`--tap-min`).
- Champs : hauteur et texte ≥ 16 px sur mobile.
- Hauteur de page : `100dvh`, marges `env(safe-area-inset-*)`.
- États : vide, chargement, erreur avec message précis et action (« Réessayer »).
- Boutons désactivés : toujours expliqués par un texte visible.
- Icônes : un seul jeu, une taille par usage (lot 3).
- Aucun `!important` ajouté ; aucun `overflow: hidden` posé pour masquer.
- Pas de refactorisation opportuniste, pas de logique métier modifiée hors périmètre.

## Choix assumés à ne pas casser

- **Tableaux pleine largeur sur téléphone** : disposition et colonnes choisies volontairement. Pas de transformation en cartes. Les textes de 11–12 px pourront être remontés au lot 3 sans changer la structure.
- **En-tête bleu à grille technique** : identité de l'université, conservée.
- **Coquille `.phone` (430 px max)** : conservée.

## Base de données locale (règle technique)

- Prisma résout `DATABASE_URL` depuis le dossier `prisma/` (fichier `schema.prisma`).
- `DATABASE_URL=file:./prisma/dev-lmd.db` pointe donc vers `prisma/prisma/dev-lmd.db`.
- **Base unique de référence : `prisma/prisma/dev-lmd.db`** (78 Mo), qui contient les données récentes (S4, notes) et désormais la grille horaire (`HoraireGrille`).
- `prisma/dev-lmd.db` est une ancienne copie (ne pas l'utiliser comme base applicative).
- Sauvegardes dans `.backups/db/`, dossier ignoré par Git (via `.git/info/exclude`).
- Aucun reseed destructif sans accord écrit.

# Série de corrections — liste de contrôle

Règle d'or : aucune page, barre, en-tête de tableau ni pied ne défile. Seul l'intérieur
d'un tableau / d'une liste défile.

## Étape 1 — Architecture commune
- [x] html/body : height 100 %, overflow hidden, overscroll none
- [x] .phone : 100dvh, flex colonne, overflow hidden
- [x] .topbar : hors défilement, grille 3 zones (hamburger / logo centré / cloche+avatar)
- [x] main : flex 1, min-height 0, overflow hidden, padding-bottom --bottom-clear
- [x] viewport : viewport-fit=cover, interactive-widget=resizes-content
- [x] Composant <TableScroller> (en-tête hors scroller, corps seul défilant, repli iOS)
- [x] Composant <Avatar> (photo du dossier, repli initiales)

## Étape 2 — Écrans
- [x] Accueil (P1, P2) : tout visible sans défilement
- [x] Emploi du temps (P4) : en-tête fixe, toast remonté, icônes dessinées (plus d'emoji)
- [x] Notes (P5) : TableScroller, stats chargées au tap, colonne Déc. assez large pour VRAT
- [x] Absences (P6, P7, P8) : TableScroller, bande rouge refaite (une icône), import multi-fichiers
- [x] Documents (P9) : liste seule défilante, barre remontée
- [x] Historique (P10) : deux sections défilantes internes
- [x] Choix de filière (P11) : seule la liste défile, bloc bas visible
- [x] Sanctions (P12) : colgroup %, dates non coupées (« 25/10 » sur une ligne), deux scrollers 112 px min.
- [x] Connexion (P13) : pas de défilement
- [x] Annonces, Cours, Notifications, Profil : en-tête fixe + liste interne

## Étape 3 — Robustesse (P16, partiel)
- [x] Cache court du compteur de notifications (20 s)
- [x] Cache partagé des statistiques de promotion (5 min) + chargement au tap
- [x] Index base (studentId, year, semester)
- [ ] Reste à faire en production : cache Redis/CDN partagé, PgBouncer + réplicas,
      files d'attente, envoi direct des fichiers vers le stockage, test de charge k6
      30 000 utilisateurs. Le code actuel ne suffit pas seul pour ce pic : voir le
      message de livraison.

## Étape 4 — Vérifications
- [x] tsc --noEmit : OK
- [x] npm run build : OK
- [x] Navigateur : scrollHeight === innerHeight sur tous les écrans à 320 / 375 / 430 px
- [x] Positions barre du haut et en-têtes identiques après défilement interne et navigation
- [x] Pieds au-dessus de --bottom-clear (80 px + zone sûre)
- [x] Logo centré (mesuré), avatar photo si présente sinon initiales
- [x] Dates sanctions sur une ligne à 320 px, « VRAT » non tronqué dans Notes
- [x] Formulaire Justifier : bouton d'import, accept images/PDF/Word/ODT/HEIC, multiple
- [ ] Commit + push : en attente de votre accord

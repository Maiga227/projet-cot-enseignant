# To-do — Annonces & avis, Mon profil, Tiroir, Marque dynamique

Méthode : étape par étape, sans régression. À la fin de chaque étape :
typecheck + build + mesures navigateur, liste des fichiers touchés,
captures. On ne passe à l'étape suivante qu'après validation.

Règle d'or rappelée : aucune page, barre du haut, en-tête ou pied ne bouge
au geste. Seul le contenu intérieur d'une liste défile.

## Étape 1 — Configuration dynamique de la marque
- [x] `src/lib/brand.ts` : source unique `brand` (appName, schoolName, logo,
  legalLine, contactScolarite), valeurs par défaut, `getBrand()` serveur
  mis en cache, validation (longueurs, types d'image, SVG assaini).
- [x] Contexte React `BrandProvider` / `useBrand()` pour les composants client.
- [x] Brancher : barre du haut, en-tête du tiroir, connexion, pied Accueil,
  sous-titre Annonces, `<title>`, manifest, en-têtes PDF, emails.
- [x] `Emblem` = repli si aucun logo fourni. Aucun libellé en dur restant.
- [x] Tests : changer la config → tout suit ; build + mesures.

## Étape 2 — Tiroir (ajustements)
- [x] Icônes exactes de la maquette (fichier unique, 22 px). Choix de filière,
  Tableau de bord, Absences, Documents, Historique corrigés.
- [x] En-tête : grille 44px / 1fr / 44px, logo à gauche, texte centré,
  « filière • Semestre » centré dessous.
- [x] « Déconnexion » centrée, épinglée en bas au-dessus de --bottom-clear.
- [x] Libellés : « Annonces & avis », « Mon profil » partout.
- [x] Tests : icônes vs maquette, centrage, aucune régression tiroir.

## Étape 3 — Annonces & avis
- [x] Prisma : modèle `Announcement` + `AnnouncementRead` (lu/non lu par
  étudiant, ciblage filière/niveau/groupe), seed des 3 annonces de la maquette.
- [x] Serveur : ne renvoie que les annonces ciblées ; tri urgentes non lues →
  non lues → date déc. ; pagination 30 ; cache court ; marquer lue (léger,
  idempotent) ; nouvelle urgente → notification cloche.
- [x] Écran : en-tête fixe (titre + filtre Toutes…), liste native pleine
  largeur sans cartes (point bleu si non lue, catégorie colorée sans fond,
  date, aperçu 2 lignes, chevron), dépliage multiple (texte complet, pièce
  jointe PDF, lien d'action), ouverture = marquée lue.
- [x] Bas de page fixe : barre de résumé + « Tout marquer comme lu »,
  bande rouge si urgente non lue (lien « Lire › »), note 11 px.
- [x] État vide « Aucune annonce pour le moment. »
- [x] Tests : 320/375/430, 667/844, filtre, dépliage, lu persistant.

## Étape 4 — Mon profil
- [x] Supprimer le défilement de page : colonne flex, en-tête fixe, bloc
  identité (photo 64 px ou initiales, nom 18 px, « niveau • Apogée n° »),
  liste clé/valeur native (Courriel, Filière, Niveau, Groupe, Statut
  « Inscrit » vert, Année d'entrée), bloc du bas fixe.
- [x] Bloc du bas : « Une donnée est incorrecte ? », texte, bouton
  « Écrire à la scolarité » → mailto pré-rempli (objet + corps).
- [x] Retirer « Se déconnecter » de la page. Note de synchronisation si la
  date est fournie.
- [x] Tests : un écran à 320–430 px, 667/844, photo/initiales, mailto.

## Robustesse (chaque étape)
- [x] Cache : brand, annonces par groupe de ciblage, photo immuable.
- [x] Aucune requête N+1, aucun appel bloquant à l'affichage.

## Livrables
- [x] Liste des fichiers modifiés par étape.
- [x] Captures 320 / 375 / 430 px (Annonces, annonce dépliée, Profil, Tiroir).
- [x] Résultats des tests (typecheck, build, mesures navigateur).

# ENS-07 — Import de notes par fichier CSV

## Ce qui est fait

- Bouton « Importer » (libellé accessible « Importer des notes ») sous le titre, tout à droite, icône flèche vers le haut, fond bleu pâle, sans bord, 36 px de haut (zone tactile 44 px). Clic direct sur la fenêtre « Importer des notes » (pas de menu intermédiaire).
- Fenêtre unique : elle monte du bas sur téléphone et est centrée (520 px) à partir de 768 px. La feuille reste affichée derrière la fenêtre ; la croix et « Annuler » la ferment sans rien changer. Il n'y a plus d'écran « Aperçu avant import », ni d'écran « Fichier non accepté », ni de « Retour à la feuille ».
- Étape 1 : « Télécharger le modèle (.csv) » génère un fichier UTF-8 avec BOM, séparateur `;`, CRLF, en-tête exact `code_feuille;matricule;nom;prenom;note`, une ligne par étudiant, colonne note vide. Nom de fichier `MAT3011_Controle-continu.csv`. Neutralisation des valeurs nom/prénom commençant par `=`, `+`, `-`, `@`.
- Étape 2 : « Importer le fichier rempli » ouvre le choix du fichier ; affichage du nom, de la taille et de « Changer » ; « Vérifier le fichier » actif seulement si un fichier est choisi. Fichier de plus de 1 Mo refusé avant l'envoi : « Fichier trop gros : 4,2 Mo. Le maximum est 1 Mo. » avec « Changer ».
- « Vérifier le fichier » envoie le fichier par `XMLHttpRequest` avec un vrai suivi de progression (`xhr.upload.onprogress`) vers `POST /api/enseignant/notes/import-analysis` (multipart). Pendant l'envoi : nom du fichier, « 86 Ko sur 160 Ko · 54 % », barre de progression, croix pour annuler l'envoi, bouton principal « Envoi en cours… » inactif, « Annuler l'envoi ».
- Fin de l'envoi : barre verte, « Envoi terminé », puis « Analyse du fichier en cours… » avec indicateur, bouton « Analyse en cours… » inactif. Envoi interrompu : carte rouge pâle « Envoi interrompu à N % : la connexion a été perdue. Rien n'a été enregistré. », bouton « Réessayer l'envoi ».
- Résultat de l'analyse dans la même fenêtre (les étapes 1 et 2 disparaissent), avec un seuil nommé `MAX_REFUSED_LINES_LISTED = 2` (`src/lib/notes-csv.ts`) :
  - 0 ligne refusée : carte du fichier, « Analyse terminée », « N notes prêtes à être importées. », bouton « Remplir la feuille avec les N notes », « Changer de fichier » ;
  - 1 ou 2 lignes refusées : « 3 notes prêtes · 2 lignes refusées », ligne grise « 1 étudiant sans note : sa case restera vide. » (si applicable), liste des lignes refusées (« Ligne 5 · ETU2400099 » en gras, motif en rouge, hauteur maximale 150 px avec défilement interne), « Les 2 lignes refusées ne seront pas importées. », même bouton et même lien. Aucun bouton de rapport ;
  - 3 lignes refusées ou plus : aucune liste. Ligne « N notes prêtes · M lignes refusées », encadré rouge pâle dans la carte du fichier : titre en gras « Votre fichier comporte plusieurs problèmes. », puis « Trop de lignes sont refusées pour les afficher toutes. Corrigez le fichier, puis importez-le à nouveau. » ; bouton principal « Changer de fichier » ; bouton secondaire à contour, libellé fixe sans nombre, « Remplir avec les notes valides » (pleine largeur et 48 px de haut sous « Changer de fichier » sous 768 px ; côte à côte sur ordinateur). Ce bouton est absent quand il n'y a aucune note valide ; « Aucune note à importer. » s'affiche alors ;
  - dans ce même message générique, sous l'encadré rouge et à l'intérieur de la carte, bouton secondaire à contour avec icône de téléchargement : « Télécharger le rapport des erreurs (.csv) ». Le libellé peut passer sur deux lignes sur téléphone ; aucun débordement ;
  - aucune note valide (1 ou 2 refus) : bouton « Remplir la feuille » inactif et phrase « Aucune note à importer. » ;
  - fichier d'une autre feuille, colonne manquante ou fichier illisible : carte rouge pâle « Fichier non accepté » avec le motif (et les deux codes pour une autre feuille), bouton « Télécharger le bon modèle », « Changer de fichier ».
- « Remplir la feuille avec les N notes », et le bouton « Remplir avec les notes valides » du message générique, ferment la fenêtre et remplissent les cases (surbrillance bleue, message en bas « N notes importées. Vérifiez-les puis enregistrez. Rien n'est transmis. »). S'il existe déjà des notes saisies, la confirmation « Remplacer les notes saisies ? » s'affiche par-dessus la feuille (même largeur que la fenêtre d'import à partir de 768 px).
- L'import n'appelle jamais la transmission ; enregistrer et transmettre restent manuels.
- Rapport des erreurs :
  - généré à la demande par le serveur à partir de la dernière analyse conservée en mémoire, sans aucune écriture dans les notes ;
  - colonnes exactes : `ligne;matricule;nom;prenom;note_lue;motif` ;
  - une ligne par ligne refusée, `ligne` = numéro de ligne physique du fichier de l'enseignant ; motifs : « Matricule absent de cette feuille », « Matricule en double », « Note hors plage », « Note illisible » ;
  - même format que le modèle : UTF-8 avec BOM, point-virgule, CRLF ; toute valeur commençant par `=`, `+`, `-` ou `@` est neutralisée par une apostrophe (`'`) ; les valeurs contenant `;`, guillemet ou saut de ligne sont mises entre guillemets ;
  - nom du fichier : `MAT3011_Controle-continu_erreurs.csv` (code matière + évaluation + `_erreurs`) ;
  - route locale : `GET /api/enseignant/notes/{evaluationId}/import-analysis/{analysisId}/errors.csv` ; 404 pour un enseignant non connecté, un autre enseignant, une autre feuille ou une analyse inconnue ; 410 `RAPPORT_EXPIRE` avec le message « Le rapport n'est plus disponible. Importez à nouveau le fichier. » après expiration. L'interface affiche ce message sous le bouton ;
  - durée de vie proposée : **30 minutes** (`IMPORT_ANALYSIS_TTL_MS`). Seule la dernière analyse par enseignant et par feuille est conservée, uniquement quand il y a plus de 2 lignes refusées ; au-delà du seuil, la route d'analyse ne renvoie plus la liste complète des lignes, seulement `rejectedCount` et `analysisId`. Les données sont effacées à l'expiration (seul un marqueur sans donnée d'étudiant reste 30 minutes de plus pour répondre 410) et aucune donnée n'est écrite dans les journaux ;
  - en-têtes de réponse : `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="MAT3011_Controle-continu_erreurs.csv"`, `Cache-Control: no-store`.
- Analyse du CSV dans une fonction pure testable : `src/lib/notes-csv.ts` (`analyzeCsv`, `buildCsvModel`, `downloadCsv`, `downloadCsvBlob`, `neutralizeFormula`). Elle lit aussi les colonnes `nom` et `prenom` (optionnelles) et la valeur brute de la note pour le rapport.
- Génération du rapport dans une fonction pure : `src/lib/notes-error-report.ts` (`buildErrorReportCsv`, `buildErrorReportFileName`).
- Stockage local de test : `src/lib/notes-import-store.ts` (`ImportAnalysisStore`, `importAnalysisStore`, TTL 30 minutes).
- États de la fenêtre dans une fonction pure testable : `src/lib/notes-import-state.ts` (`describeImport`, `messageErreurRapport`).
- Routes locales : `src/app/api/enseignant/notes/import-analysis/route.ts` (POST, sans écriture) et `src/app/api/enseignant/notes/[evaluationId]/import-analysis/[analysisId]/errors.csv/route.ts` (GET, rapport).

## Ce qui est testé

- `npx tsc --noEmit` : OK.
- `npm test` : **141/141 tests verts** (5 fichiers), dont :
  - `tests/import-notes.test.ts` (29 tests) : états de la fenêtre ; seuil avec 0, 1, 2, 3, 9 et 12 lignes refusées ; 3 refus avec 0 note valide ; 3 refus avec N notes valides ; libellé fixe « Remplir avec les notes valides » ; 300 notes et 250 refus ; absence de bouton de rapport pour 1 ou 2 refus ; absence de bouton si `analysisId` manquant ; messages d'erreur du rapport (410/404 et autre) ; libellés et textes génériques présents dans le composant ; absence de route/composant/textes d'aperçu ;
  - `tests/import-error-report.test.ts` (16 tests) : analyse des 4 motifs avec lignes physiques, noms, prénoms et note lue ; sans colonnes nom/prénom ; en-tête, BOM, point-virgule et CRLF uniquement ; accents conservés ; neutralisation des formules `=`, `+`, `-`, `@` et mise entre guillemets ; nom de fichier ; TTL de 30 minutes avant/après échéance ; autre enseignant ou autre feuille ; remplacement de la dernière analyse ; aucun appel aux journaux ; route GET : 200 avec BOM/CRLF/en-tête/accents/nom de fichier, 404 autre enseignant sans fuite de contenu, 404 non connecté, 404 analyse inconnue ou autre feuille, 410 `RAPPORT_EXPIRE` avec le message exact, deux téléchargements identiques ; absence de `db`/`prisma` dans les routes, le stockage et le rapport.
- `npm run build` : OK (la route `errors.csv` est bien compilée).
- Vérification navigateur headless (Chrome, CDP) à **375, 576, 768, 1024, 1280 et 1440 px** : **294 contrôles, 0 échec** (report JSON dans le dossier temporaire de capture).
  - Fichier à 2 lignes refusées : liste de 2 lignes, aucun message générique, aucun bouton de rapport, boutons « Remplir la feuille avec les 3 notes » et « Changer de fichier ».
  - Fichier à 9 lignes refusées : message générique exact, aucune liste, bouton principal « Changer de fichier », bouton secondaire à contour (48 px et pleine largeur sous 768 px, côte à côte à partir de 768 px, aligné à 44 px sur ordinateur), bouton de rapport présent (48 px). Sur 375 px, le libellé tient sur une ligne ; aucun débordement horizontal ni interne.
  - Fichier à 3 lignes refusées sans note valide : « Aucune note à importer. », bouton « Remplir avec les notes valides » absent, « Changer de fichier » et rapport présents.
  - Téléchargement réel depuis le navigateur à 375 px : fichier `MAT3011_Controle-continu_erreurs.csv`, BOM `EF BB BF`, CRLF uniquement, en-tête exact, 9 lignes, accents (`Élève`, `Nouveau`), motifs, neutralisation (`'=Dupont`, `'+Zoé`), aucune note modifiée, fenêtre restée ouverte.
  - Grands nombres à 375 px : ligne « 300 notes prêtes · 250 lignes refusées » injectée dans le DOM (test de mise en page, le serveur de démonstration n'a que 4 étudiants) ; aucun débordement, libellé du bouton sans nombre.
  - Message d'expiration affiché dans la fenêtre après une réponse 410 simulée (interception CDP avec le corps ProblemDetails exact) à 375, 768 et 1280 px ; aucun débordement.
  - Non-régression : tous les autres états (vide, fichier choisi, trop gros, envoi avec progression, analyse, résultat sans problème, aucune note, autre feuille, envoi interrompu, feuille remplie, confirmation de remplacement et largeurs identiques, annuler) repassés aux six largeurs.
- Captures régénérées dans `capture preuves/` (375 à la racine, 576 à 1440 dans `grand écran/`) : 15 états par largeur, plus 16 à 375 px avec `import-resultat-grands-nombres-375.png` ; noms nouveaux : `import-resultat-plusieurs-problemes-{w}.png` (9 refus), `import-resultat-plusieurs-problemes-sans-note-{w}.png` (3 refus sans note valide), `import-rapport-expire-{375,768,1280}.png`. `import-resultat-problemes-{w}.png` montre maintenant les 2 refus listés.

## Ce qui n'est pas vérifié

- L'expiration réelle après 30 minutes d'attente dans un navigateur : elle est vérifiée par test unitaire avec horloge simulée (route GET → 410) et l'affichage du message par capture avec réponse 410 simulée. Le délai réel n'a pas été attendu.
- Accès d'un autre enseignant testé par test unitaire de la route (404, sans contenu), pas par connexion réelle du second enseignant dans le navigateur.
- Téléchargement réel du modèle (vérifié par le code, non cliqué dans le navigateur headless).
- Confirmation de remplacement avec un fichier réellement importé deux fois : parcours couvert par les captures et le script ; la vérification que « Annuler » laisse la feuille intacte est dans le script.
- Envoi réel vers un serveur de production, authentification centrale et persistance durable des analyses (adaptateur HTTP non livré ; le stockage local est en mémoire de processus).
- Inspection visuelle de toutes les captures une par une : seules les captures clés (375, 768, 1280 et quelques autres) ont été regardées ; le reste est couvert par les contrôles automatiques de débordement et de libellés.
- Pour la progression, les captures montrent un pourcentage issu du fichier de test de 160 Ko (pas exactement 54 %) ; la formule de progression est testée unitairement.

## Hypothèses appliquées

- Barème : 0 à 20, virgule ou point, 2 décimales au plus ; `DEF` accepté (aligné sur `REGLES_UNIVERSITE_LMD.statutDefaillantActif`).
- Code DEF : `DEF` (majuscules/minuscules acceptées).
- Plafonds : 1 Mo et 2 000 lignes.
- Format du code de feuille : `${code matière}-CC-2026S1` (ex. `MAT3011-CC-2026S1`), proposé à la plateforme.
- `DEF` traité comme valeur valide dans la validation manuelle de la feuille.
- Seuil d'affichage : liste pour 1 ou 2 lignes refusées, message générique à partir de 3 (`MAX_REFUSED_LINES_LISTED = 2`).
- Durée de vie d'une analyse pour le rapport d'erreurs : 30 minutes, une seule analyse conservée par enseignant et par feuille.
- Rapport d'erreurs : les valeurs `nom`, `prenom`, `matricule`, `note_lue` sont celles du fichier de l'enseignant (lues à l'analyse), `ligne` est le numéro de ligne physique du fichier.
- Message d'erreur affiché dans la fenêtre pour une analyse expirée ou introuvable : « Le rapport n'est plus disponible. Importez à nouveau le fichier. » ; autre échec : « Le rapport n'a pas pu être téléchargé. Réessayez. ».

## Contrat REST proposé (à valider avec l'équipe plateforme, M07)

- `GET .../grade-sheets/{id}/import-template`
- `POST .../grade-sheets/{id}/import-analysis` (multipart, sans écriture) — implémentation locale de test : `POST /api/enseignant/notes/import-analysis`. Renvoie `{ preview, analysisId }` ; `preview.rejected` est vide quand `preview.rejectedCount > 2` ; `analysisId` est présent quand le rapport est disponible.
- `GET .../grade-sheets/{id}/import-analysis/{analysisId}/errors.csv` — implémentation locale de test : `GET /api/enseignant/notes/{evaluationId}/import-analysis/{analysisId}/errors.csv`. 200 `text/csv` avec `Content-Disposition`; 404 si non connecté, non affecté, feuille inconnue ou analyse inconnue ; 410 `RAPPORT_EXPIRE` avec message clair si l'analyse a expiré (durée proposée : 30 minutes).
- L'application de l'import se fait par la saisie existante.
- Erreurs en ProblemDetails avec code stable et traceId.

## Questions pour l'équipe plateforme

1. Validation du format du code de feuille et de son génération côté serveur.
2. Confirmation du code DEF exact et de sa casse.
3. Validation des plafonds 1 Mo / 2 000 lignes.
4. Authentification et droits (404 si non affecté) à brancher sur l'adaptateur HTTP ; vérifier que l'analyse et son rapport sont bien liés à l'enseignant affecté à la feuille.
5. Traçabilité de l'import (qui, quand, nom du fichier, nombre de notes) à persister côté serveur.
6. Confirmation de la durée de vie de 30 minutes pour le rapport d'erreurs et du stockage (mémoire ou stockage temporaire du serveur) à utiliser en production, sans journaliser les données des étudiants.
7. Confirmation du nom de fichier `MAT3011_Controle-continu_erreurs.csv` (code matière + évaluation + `_erreurs`).

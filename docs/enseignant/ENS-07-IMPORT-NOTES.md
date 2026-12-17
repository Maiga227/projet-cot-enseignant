# ENS-07 — Import de notes par fichier CSV

## Ce qui est fait

- Bouton « Importer » (libellé accessible « Importer des notes ») sous le titre, tout à droite, icône flèche vers le haut, fond bleu pâle, sans bord, 36 px de haut (zone tactile 44 px). Clic direct sur la fenêtre « Importer des notes » (pas de menu intermédiaire).
- Fenêtre unique : elle monte du bas sur téléphone et est centrée (520 px) à partir de 768 px. La feuille reste affichée derrière la fenêtre ; la croix et « Annuler » la ferment sans rien changer. Il n'y a plus d'écran « Aperçu avant import », ni d'écran « Fichier non accepté », ni de « Retour à la feuille ».
- Étape 1 : « Télécharger le modèle (.csv) » génère un fichier UTF-8 avec BOM, séparateur `;`, CRLF, en-tête exact `code_feuille;matricule;nom;prenom;note`, une ligne par étudiant, colonne note vide. Nom de fichier `MAT3011_Controle-continu.csv`. Neutralisation des valeurs nom/prénom commençant par `=`, `+`, `-`, `@`.
- Étape 2 : « Importer le fichier rempli » ouvre le choix du fichier ; affichage du nom, de la taille et de « Changer » ; « Vérifier le fichier » actif seulement si un fichier est choisi. Fichier de plus de 1 Mo refusé avant l'envoi : « Fichier trop gros : 4,2 Mo. Le maximum est 1 Mo. » avec « Changer ».
- « Vérifier le fichier » envoie le fichier par `XMLHttpRequest` avec un vrai suivi de progression (`xhr.upload.onprogress`) vers `POST /api/enseignant/notes/import-analysis` (multipart). Pendant l'envoi : nom du fichier, « 86 Ko sur 160 Ko · 54 % », barre de progression, croix pour annuler l'envoi, bouton principal « Envoi en cours… » inactif, « Annuler l'envoi ».
- Fin de l'envoi : barre verte, « Envoi terminé », puis « Analyse du fichier en cours… » avec indicateur, bouton « Analyse en cours… » inactif. Envoi interrompu : carte rouge pâle « Envoi interrompu à N % : la connexion a été perdue. Rien n'a été enregistré. », bouton « Réessayer l'envoi ».
- Résultat de l'analyse dans la même fenêtre (les étapes 1 et 2 disparaissent) :
  - sans problème : carte du fichier, « Analyse terminée », « N notes prêtes à être importées. », bouton « Remplir la feuille avec les N notes », « Changer de fichier » ;
  - avec problèmes : « 3 notes prêtes · 2 lignes refusées », ligne grise « 1 étudiant sans note : sa case restera vide. » (si applicable), liste des lignes refusées (« Ligne 5 · ETU2400099 » en gras, motif en rouge, hauteur maximale 150 px avec défilement interne), « Les 2 lignes refusées ne seront pas importées. », même bouton et même lien ;
  - aucune note valide : bouton « Remplir la feuille » inactif et phrase « Aucune note à importer. » ;
  - fichier d'une autre feuille, colonne manquante ou fichier illisible : carte rouge pâle « Fichier non accepté » avec le motif (et les deux codes pour une autre feuille), bouton « Télécharger le bon modèle », « Changer de fichier ».
- « Remplir la feuille avec les N notes » ferme la fenêtre et remplit les cases (surbrillance bleue, message en bas « N notes importées. Vérifiez-les puis enregistrez. Rien n'est transmis. »). S'il existe déjà des notes saisies, la confirmation « Remplacer les notes saisies ? » s'affiche par-dessus la feuille (même largeur que la fenêtre d'import à partir de 768 px).
- L'import n'appelle jamais la transmission ; enregistrer et transmettre restent manuels.
- Analyse du CSV dans une fonction pure testable : `src/lib/notes-csv.ts` (`analyzeCsv`, `buildCsvModel`, `downloadCsv`, `neutralizeFormula`).
- États de la fenêtre dans une fonction pure testable : `src/lib/notes-import-state.ts` (`describeImport`).
- Route locale d'envoi/analyse : `src/app/api/enseignant/notes/import-analysis/route.ts` (multipart, sans écriture ; 404 pour un enseignant non connecté ou une feuille inconnue ; 422 ProblemDetails `FICHIER_NON_ACCEPTE` avec `traceId`).

## Ce qui est testé

- `tsc --noEmit` : OK.
- `npm test` : 114/114 tests verts, dont `tests/import-notes.test.ts` (états de la fenêtre : envoi, analyse, résultat sans problème, avec problèmes, 12 lignes refusées, aucune note valide, autre feuille, fichier illisible, interrompu, trop gros ; « Remplir la feuille » inactif quand N vaut 0 ; absence de route/composant/textes d'aperçu).
- `npm run build` : OK.
- Vérification navigateur à 375, 576, 768, 1024, 1280 et 1440 px : captures des états dans `capture preuves/`.

## Ce qui n'est pas vérifié

- Téléchargement réel du modèle (vérifié par le code, non cliqué dans le navigateur headless).
- Confirmation de remplacement avec un fichier réellement importé deux fois (le parcours de confirmation est vérifié par le code et les captures avec état simulé).
- Envoi réel vers un serveur de production et authentification centrale (adaptateur HTTP non livré).

## Hypothèses appliquées

- Barème : 0 à 20, virgule ou point, 2 décimales au plus ; `DEF` accepté (aligné sur `REGLES_UNIVERSITE_LMD.statutDefaillantActif`).
- Code DEF : `DEF` (majuscules/minuscules acceptées).
- Plafonds : 1 Mo et 2 000 lignes.
- Format du code de feuille : `${code matière}-CC-2026S1` (ex. `MAT3011-CC-2026S1`), proposé à la plateforme.
- `DEF` traité comme valeur valide dans la validation manuelle de la feuille (mise à jour de `invalid`).

## Contrat REST proposé (à valider avec l'équipe plateforme, M07)

- `GET .../grade-sheets/{id}/import-template`
- `POST .../grade-sheets/{id}/import-analysis` (multipart) — implémentation locale de test : `POST /api/enseignant/notes/import-analysis`
- L'application de l'import se fait par la saisie existante.
- Erreurs en ProblemDetails avec code stable et traceId.

## Questions pour l'équipe plateforme

1. Validation du format du code de feuille et de son génération côté serveur.
2. Confirmation du code DEF exact et de sa casse.
3. Validation des plafonds 1 Mo / 2 000 lignes.
4. Authentification et droits (404 si non affecté) à brancher sur l'adaptateur HTTP.
5. Traçabilité de l'import (qui, quand, nom du fichier, nombre de notes) à persister côté serveur.

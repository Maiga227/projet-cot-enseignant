# ENS-07 — Import de notes par fichier CSV

## Ce qui est fait

- Bouton « Actions de la feuille de notes » (trois points verticaux) ajouté dans l'en-tête de la feuille, après la loupe, cible 44 px, libellé accessible exact.
- Clic direct sur la fenêtre « Importer des notes » (pas de menu intermédiaire), modale qui monte du bas sur téléphone et centrée (max 520 px) sur ordinateur, avec croix et « Annuler ».
- Étape 1 : « Télécharger le modèle (.csv) » génère un fichier UTF-8 avec BOM, séparateur `;`, CRLF, en-tête exact `code_feuille;matricule;nom;prenom;note`, une ligne par étudiant, colonne note vide. Nom de fichier `MAT3011_Controle-continu.csv`. Neutralisation des valeurs nom/prénom commençant par `=`, `+`, `-`, `@`.
- Étape 2 : « Importer le fichier rempli » ouvre le choix du fichier ; affichage du nom, de la taille et de « Changer » ; « Vérifier le fichier » actif seulement si un fichier est choisi.
- Aperçu avant import : « Retour à la feuille », trois lignes de résumé avec pastilles verte/rouge/grise (sans cases colorées), liste des lignes refusées avec motif, boutons « Remplir la feuille avec les N notes » et « Choisir un autre fichier ».
- Écran « Fichier non accepté » : « Retour à la feuille », motif, « Télécharger le bon modèle », « Choisir un autre fichier ».
- Confirmation « Remplacer les notes saisies ? » si des notes sont déjà saisies pour les étudiants importés.
- Feuille remplie : cases importées en surbrillance bleue, toujours modifiables ; message en bas « N notes importées. Vérifiez-les puis enregistrez. Rien n'est transmis. »
- L'import n'appelle jamais la transmission ; enregistrer et transmettre restent manuels.
- Analyse du CSV dans une fonction pure testable : `src/lib/notes-csv.ts` (`analyzeCsv`, `buildCsvModel`, `downloadCsv`, `neutralizeFormula`).

## Ce qui est testé

- `tsc --noEmit` : OK.
- `npm test` : 96/96 tests verts (aucun test existant modifié).
- `npm run build` : OK.
- Vérification navigateur à 375, 576 et 1280 px : feuille, modale d'import, aperçu, pas de débordement horizontal.
- Parcours manuel vérifié : ouverture, choix de fichier, vérification, aperçu, remplissage, message en bas, surbrillance bleue.

## Ce qui n'est pas vérifié

- Téléchargement réel du modèle (vérifié par le code, non cliqué dans le navigateur headless).
- Écran « Fichier non accepté » pour feuille verrouillée/transmise (cas `locked` non déclenché manuellement dans la démo).
- Tests unitaires dédiés à `analyzeCsv` non ajoutés (fonction pure prête, à couvrir).

## Hypothèses appliquées

- Barème : 0 à 20, virgule ou point, 2 décimales au plus ; `DEF` accepté (aligné sur `REGLES_UNIVERSITE_LMD.statutDefaillantActif`).
- Code DEF : `DEF` (majuscules/minuscules acceptées).
- Plafonds : 1 Mo et 2 000 lignes.
- Format du code de feuille : `${code matière}-CC-2026S1` (ex. `MAT3011-CC-2026S1`), proposé à la plateforme.
- `DEF` traité comme valeur valide dans la validation manuelle de la feuille (mise à jour de `invalid`).

## Contrat REST proposé (à valider avec l'équipe plateforme, M07)

- `GET .../grade-sheets/{id}/import-template`
- `POST .../grade-sheets/{id}/import-preview` (multipart)
- L'application de l'import se fait par la saisie existante.
- Erreurs en ProblemDetails avec code stable et traceId.

## Questions pour l'équipe plateforme

1. Validation du format du code de feuille et de son génération côté serveur.
2. Confirmation du code DEF exact et de sa casse.
3. Validation des plafonds 1 Mo / 2 000 lignes.
4. Authentification et droits (404 si non affecté) à brancher sur l'adaptateur HTTP.
5. Traçabilité de l'import (qui, quand, nom du fichier, nombre de notes) à persister côté serveur.

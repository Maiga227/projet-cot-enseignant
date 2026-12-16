# ENS-06 — Conception du cycle de notes enseignant

- Dépendances : ENS-01 à ENS-05 et ENS-05-A (contrat plateforme)
- Profil : `UNIVERSITE_LMD`
- Statut : ENS-06.1 dispose d'un aperçu d'interface fictif en lecture seule ; aucune consultation de données officielles, saisie ni transmission n'est encore livrée
- Source des statuts : contrat communiqué par l'équipe plateforme .NET
- Règle non négociable : la publication officielle reste exclusivement centrale

## 1. Objectif

Préparer la fonctionnalité qui permettra à un enseignant habilité de consulter les évaluations qui relèvent de ses affectations, de préparer une feuille de notes, d'enregistrer un brouillon, de transmettre un lot et d'en suivre le traitement.

ENS-06 ne donne aucun droit de validation institutionnelle ou de publication à l'enseignant.

## 2. Séparation des responsabilités

| Opération | Espace enseignant U-connect | Plateforme centrale |
|---|---|---|
| Consulter les évaluations autorisées | Affiche les évaluations de son périmètre | Fournit les évaluations et permissions |
| Saisir une note | Prépare et modifie un brouillon si autorisé | Vérifie périmètre, fenêtre et contraintes |
| Enregistrer un brouillon | Envoie la modification et affiche le résultat confirmé | Persiste le brouillon officiel |
| Transmettre un lot | Déclenche la transmission et affiche l'accusé de réception | Reçoit, contrôle, horodate et attribue le statut |
| Demander une correction | Suit le statut et agit si une correction est demandée | Définit les lignes à corriger et les droits de réouverture |
| Valider institutionnellement | Aucune action | Service/acteur institutionnel habilité |
| Publier officiellement | Aucune action | Plateforme centrale uniquement |

Un bouton « Transmettre » ne signifie jamais « Publier ». Une réponse HTTP réussie doit être interprétée selon le DTO et le statut effectivement renvoyés.

## 3. Codes d'état contractuels

Les codes communiqués par la plateforme sont :
- `DRAFT` : brouillon ;
- `SUBMITTED` : soumis par le client ;
- `RECEIVED` : reçu par la plateforme ;
- `UNDER_REVIEW` : en cours de validation ;
- `NEEDS_CORRECTION` : correction demandée ;
- `REJECTED` : rejeté ;
- `VALIDATED` : validé, mais non publié ;
- `PUBLISHED` : publié officiellement ;
- `CANCELLED` : annulé selon une décision autorisée.

Les libellés visibles seront traduits en français dans l'interface, mais les décisions et transitions utiliseront les codes stables.

**Publication :** seule la confirmation centrale `PUBLISHED` autorise l'interface à présenter le lot comme publié. `VALIDATED` ne doit jamais être assimilé à `PUBLISHED`.

## 4. Périmètre d'autorisation

Chaque opération sera contrôlée côté serveur avec :
- compte actif et rôle `ENSEIGNANT` ;
- affectation active et dans sa période UTC ;
- UE et ECUE concernés ;
- groupe(s) exact(s) ;
- modalité et responsabilité ;
- permission de consultation/saisie/transmission ;
- `evaluationScopes` correspondant au type d'évaluation ;
- fenêtre d'ouverture et de clôture de saisie ;
- état courant du lot et éventuel verrouillage ;
- version de la feuille pour éviter les écrasements concurrents.

L'enseignant ne peut pas étendre lui-même son périmètre en envoyant un autre `teacherId`, `assignmentId`, `groupId` ou `studentId`.

Le contrat central prévoit 404 pour une ressource absente ou hors périmètre et 403 pour un droit manquant sur une ressource accessible. U-connect affichera un message fonctionnel neutre sans révéler de données hors périmètre.

## 5. Modèle de données logique

Les ressources logiques de l'ENS-03 sont conservées :
- `Evaluation` : UE/ECUE, affectation, groupe, période, type, barème, pondération, fenêtre de saisie, état et version ;
- `GradeEntry` : étudiant, valeur facultative, statut de note, commentaire facultatif, auteur et horodatages ;
- `GradeSubmissionBatch` : identifiant du lot, évaluation, groupe, auteur, statut central, dates de soumission/réception/validation/publication, version, correlationId et erreurs.

Les données de notes du prototype doivent rester distinctes des notes officielles lues par l'espace étudiant. Ne jamais écrire un brouillon enseignant dans la table `Grade` existante qui alimente les relevés étudiants.

Le schéma local éventuel d'ENS-06 sera clairement identifié comme jeu de test et ne doit pas prétendre reproduire les tables centrales. À l'intégration, les DTO M07 deviennent la source de vérité.

## 6. Contrat API cible

Routes communiquées par l'équipe plateforme :
- `GET /api/teacher/evaluations`
- `GET /api/teacher/evaluations/{id}/grade-sheet`
- `PUT /api/teacher/evaluations/{id}/grade-draft`
- `POST /api/teacher/evaluations/{id}/grade-submissions`
- `GET /api/teacher/grade-submissions/{batchId}`

Le client web doit utiliser `TeacherAdapter`. L'adaptateur local reste uniquement pour les tests. L'adaptateur HTTP sera activé lorsque M07 fournira les DTO et endpoints déployés.

Le format d'erreur doit conserver les `ProblemDetails`, le `code` stable et le `traceId` de la plateforme. Le serveur web ne retourne au navigateur aucun JWT central.

## 7. Gestion de la saisie

Règles d'interface prévues :
1. afficher les données d'identité de l'évaluation et le périmètre autorisé ;
2. charger uniquement les étudiants du groupe autorisé ;
3. distinguer explicitement une note vide, une absence et tout statut spécial fourni par M07 ;
4. ne jamais convertir une valeur vide en zéro ;
5. ne jamais inventer précision décimale, bornes, pondérations ou coefficients ;
6. afficher les règles et contraintes renvoyées par la plateforme ;
7. enregistrer un brouillon avec contrôle de version ;
8. signaler les erreurs par ligne sans perdre les autres données valides ;
9. demander une confirmation avant transmission ;
10. afficher « transmis » uniquement après accusé de réception central ;
11. suivre le lot à partir de son identifiant central ;
12. traiter `NEEDS_CORRECTION` selon les droits et instructions centrales ;
13. n'afficher « publié » qu'après confirmation `PUBLISHED`.

Les saisies multiples doivent être protégées contre les doubles soumissions par un mécanisme d'idempotence défini par M07.

## 8. Éléments attendus de M07 avant implémentation complète

1. DTO complet d'`Evaluation`, de la feuille de notes et de chaque ligne.
2. Codes de permission exacts pour lecture, brouillon, transmission, correction et éventuelle annulation.
3. Règles de précision, barème, valeurs spéciales et validation des notes.
4. Fenêtres d'ouverture/clôture et fuseaux horaires.
5. Règles de concurrence et de version (ETag, If-Match ou champ version).
6. Clé d'idempotence et comportement en cas de répétition.
7. Structure de l'accusé de réception et des erreurs par ligne.
8. Détail des transitions permises, acteurs responsables et délais.
9. Contrat du suivi de lot et événement de publication.
10. Politique d'audit et correlationId.

## 9. Ordre de réalisation proposé

- ENS-06.1 : lecture des évaluations et de la feuille de notes (sans écriture).
- ENS-06.2 : brouillon local de test, distinct des notes étudiantes officielles.
- ENS-06.3 : validation côté client des saisies selon les règles M07.
- ENS-06.4 : transmission simulée sur l'adaptateur de test et suivi de lot.
- ENS-06.5 : adaptateur HTTP M07 dès disponibilité de l'API, tests d'intégration et vérification des erreurs.
- ENS-06.6 : captures desktop/mobile, tests d'accès hors périmètre, tests de concurrence et validation indépendante.

Aucun de ces sous-lots ne sera considéré comme validé sans tests automatisés, contrôles navigateur et preuves de l'équipe de vérification.

## 10. Critères d'acceptation

- [ ] Aucun brouillon enseignant ne modifie les notes officielles visibles aux étudiants.
- [ ] L'accès à une évaluation est contrôlé par affectation, groupe, permission et période.
- [ ] Une note vide n'est jamais transformée en zéro.
- [ ] Les codes de statut sont mappés sans approximation.
- [ ] Une transmission ne devient pas une publication.
- [ ] Seul `PUBLISHED` confirmé par la plateforme marque la note comme publiée.
- [ ] Aucune route/action de validation institutionnelle ou publication n'existe dans l'espace enseignant.
- [ ] Les erreurs exposent un message neutre, le code stable et le traceId utile sans fuite de données.
- [ ] Les tests de concurrence et d'idempotence passent.
- [ ] L'équipe de vérification valide les captures et les tests.


## 11. État d'implémentation — ENS-06.1 (premier socle visuel)

Référence de travail : branche `feat/teacher-space-foundations`.

Un premier écran protégé par `requireTeacher` est disponible à `/enseignant/notes`. Il est accessible depuis la navigation latérale et le tiroir mobile. Il présente une liste d'évaluations fictives ainsi qu'un aperçu de feuille de notes avec des identifiants d'étudiants explicitement fictifs et aucune valeur de note préremplie.

Limites explicites de cette livraison :
- les exemples sont codés comme données de présentation dans la page ; ils ne proviennent ni de Prisma ni de la plateforme centrale ;
- aucune route API, action serveur, écriture, brouillon, transmission ou publication n'est ajoutée ;
- aucune permission de consultation n'est supposée ou accordée par cet écran ; la page est uniquement protégée par la session enseignant ;
- les données et les exemples doivent être remplacés par la lecture M07 dès que les permissions et DTO officiels sont confirmés ;
- cette livraison est un support de validation visuelle et ne satisfait pas encore les critères métier de consultation réelle d'ENS-06.1.

Aucune modification n'a été apportée au modèle `Grade` ni aux écrans étudiant, ENS-04 ou ENS-05.

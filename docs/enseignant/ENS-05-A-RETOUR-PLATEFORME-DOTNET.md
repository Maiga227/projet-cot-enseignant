# ENS-05-A — Retour de l'équipe plateforme .NET et alignement du contrat

- Date de réception du retour : 15 décembre 2026
- Source : synthèse communiquée par le coordinateur depuis l'équipe plateforme
- Périmètre : M00, M01, M06, M07, M08 et contrat du client U-connect
- Statut : contrat de référence annoncé par l'équipe plateforme ; endpoints M06/M07 encore en construction
- Document lié : ENS-05-AFFECTATIONS-ET-PERIMETRES.md

## 1. Décisions confirmées par la plateforme

### 1.1 Groupe pédagogique

L'identifiant canonique est `groupId`, UUID du référentiel M01 `AcademicStructure`, avec les types `GroupeTD` et `GroupeTP`. Le dossier étudiant référence les groupes par `TdGroupId` et `TpGroupId`.

M06 enrichit le groupe avec les rattachements à l'année académique, au niveau, au parcours et au semestre.

Le DTO de groupe expose :
- `groupId`
- `code`
- `label`
- `level`
- `program`
- `academicYearId`
- `semesterId`

**Conséquence U-connect :** le `groupCode` texte du seed local est uniquement un substitut de démonstration. Il ne doit pas être présenté comme l'identifiant du référentiel et sera remplacé par le `groupId` central à la bascule API. Le dépôt web actuel ne contient pas encore le modèle central `AcademicStructure` ni les champs `TdGroupId`/`TpGroupId` ; ne pas les inventer localement.

### 1.2 Affectation pédagogique

Une affectation porte :
- l'UE ;
- l'ECUE si pertinent ;
- un ou plusieurs `groupIds` ;
- la modalité ;
- la responsabilité ;
- la période ;
- les droits `permissionCodes` et `evaluationScopes`.

Modalités adoptées : `CM`, `TD`, `TP`, `TPE`.

Responsabilités communiquées : responsable UE, chargé CM/TD/TP, intervenant, surveillant et membre de jury.

Les droits restent attachés à chaque affectation. U-connect ne doit pas fusionner deux affectations si leurs droits ou périmètres diffèrent.

### 1.3 Permissions

Correspondance communiquée :
- `ASSIGNMENT_READ` → `M06.Assignment.Read`
- `STUDENT_LIST_READ` → `M06.Students.Read`

Le rôle système `ENSEIGNANT` est prévu dans M00. Le catalogue complet des permissions doit être communiqué avec M06.

Chaque lecture et chaque écriture doit être contrôlée côté serveur. Le client ne doit jamais utiliser le rôle seul comme preuve d'accès à un groupe ou à une UE.

### 1.4 Validité, refus et révocation

- Une affectation est exploitable si son état est `ACTIVE` et si la date courante est comprise dans `validFrom`/`validTo` (UTC).
- Affectation hors période, inactive ou appartenant à un autre enseignant : réponse 404, sans révéler la ressource.
- Droit manquant sur une ressource autrement accessible : réponse 403.
- Compte désactivé ou session révoquée : refus immédiat.
- La plateforme revérifie à chaque requête le compte, le rôle, la session et le périmètre.

**Correction par rapport au premier prototype :** le prototype web renvoyait actuellement 404 lorsqu'une permission de consultation de liste était absente. À l'intégration centrale, respecter la distinction contractuelle 404 (ressource hors périmètre/inexistante) et 403 (droit manquant). Ne pas exposer la différence si elle permettrait de révéler une ressource hors périmètre.

### 1.5 Liste des étudiants

Route centrale confirmée :
`GET /api/teacher/me/groups/{groupId}/students`

Réponse : `{ students: [...], total }`.

Le filtre de périmètre doit être identique pour la liste, le détail et l'export.

Données minimales autorisées communiquées :
- matricule ;
- nom ;
- prénom ;
- groupe ;
- niveau ;
- parcours ;
- statut d'inscription.

La sélection actuelle du prototype local est donc à réexaminer lors du mapping API : ne pas ajouter de données personnelles non prévues par ce DTO.

## 2. Surface API annoncée

L'équipe plateforme adopte la surface de routes proposée dans ENS-03, notamment :
- `GET /api/teacher/me`
- `GET /api/teacher/me/assignments`
- `GET /api/teacher/me/teaching-units`
- `GET /api/teacher/me/timetable`
- `GET /api/teacher/me/groups/{groupId}/students`
- `GET /api/teacher/evaluations`
- `GET /api/teacher/evaluations/{id}/grade-sheet`
- `PUT /api/teacher/evaluations/{id}/grade-draft`
- `POST /api/teacher/evaluations/{id}/grade-submissions`
- `GET /api/teacher/grade-submissions/{batchId}`
- `GET /api/teacher/sessions/{id}/attendance`
- `PUT /api/teacher/sessions/{id}/attendance-draft`
- `POST /api/teacher/sessions/{id}/attendance-submissions`

Ces routes sont le contrat cible annoncé, pas une preuve que les endpoints sont déjà déployés. Les écrans continuent d'utiliser le jeu local de test jusqu'à disponibilité et documentation de M06/M07.

Réponses d'erreur : ProblemDetails avec un champ `code` stable et `traceId`. L'identité est issue du jeton, jamais d'un identifiant de compte fourni par le navigateur.

## 3. Authentification centrale et session web

Le navigateur ne doit jamais recevoir de JWT central.

Flux cible :
1. U-connect échange les identifiants auprès de `/api/auth/login`.
2. Les jetons centraux sont conservés exclusivement côté serveur web.
3. Le navigateur conserve uniquement la session web opaque HttpOnly.
4. Le serveur renouvelle les jetons auprès de `/api/auth/refresh`.
5. La clé de signature JWT demeure sous le contrôle de la plateforme.

La session opaque mise en place dans ENS-04 est conservée comme enveloppe de session web. L'authentification locale par mot de passe et les comptes seed restent strictement limités à l'environnement de démonstration ; ils seront remplacés par le flux central avant production.

La révocation doit être effective à chaque requête : un jeton ou une session web encore présent dans le navigateur ne doit pas maintenir les droits après désactivation du compte ou révocation centrale.

## 4. Workflow des notes — base ENS-06

Codes stables communiqués :
- `DRAFT`
- `SUBMITTED`
- `RECEIVED`
- `UNDER_REVIEW`
- `NEEDS_CORRECTION`
- `REJECTED`
- `VALIDATED`
- `PUBLISHED`
- `CANCELLED`

Invariant confirmé : seul `PUBLISHED`, explicitement confirmé par la plateforme, rend la note visible à l'étudiant. `VALIDATED` ne publie pas.

U-connect enseignant ne doit donc proposer aucune action de validation institutionnelle ou de publication. Le suivi du lot doit refléter le statut renvoyé par la plateforme et son accusé de réception.

## 5. Paramétrage institutionnel

Les valeurs suivantes restent sous contrôle du référentiel et du paramétrage central :
- heures/crédit (20 h ou 25 h) ;
- pondérations ;
- seuils ;
- compensation ;
- règles de validation.

Aucune de ces règles ne doit être codée en dur dans U-connect.

## 6. Conséquences sur les lots web

### ENS-05
- Le modèle local actuel reste un adaptateur de démonstration avec `groupCode`.
- Le contrat cible est un `groupId` UUID et une affectation pouvant référencer plusieurs groupes.
- Le contrôle d'accès doit suivre la granularité de chaque affectation et ses permissions.
- À la bascule API, le service de liste sera alimenté par `/me/groups/{groupId}/students` et ses DTO.

### ENS-06
- Construire le brouillon de note et la transmission comme deux opérations distinctes.
- Prévoir suivi de lot et affichage des états officiels.
- Ne jamais implémenter validation institutionnelle ou publication côté enseignant.
- Afficher une confirmation de transmission uniquement après réception d'un accusé de la plateforme.
- Utiliser les codes de statut stables, pas les libellés affichés, pour les transitions.

### TeacherAdapter
- Conserver une interface applicative stable entre les écrans et la source de données.
- Garder le jeu local uniquement pour le développement.
- Ajouter l'adaptateur HTTP lorsque les endpoints M06/M07 sont livrés et documentés.
- Mapper les UUID, DTO, ProblemDetails `code` et `traceId` sans faire dépendre les composants React des modèles Prisma.

## 7. Questions résiduelles à faire confirmer au fil de M06/M07

1. DTO complet et noms exacts des propriétés pour les affectations multi-groupes.
2. Endpoint de liste des affectations : filtres, pagination, tri, version et format exact.
3. Catalogue exhaustif des permissions et correspondance ENS-02.
4. États exacts d'une affectation et gestion d'une modification/révocation en cours de session.
5. DTO de la feuille de notes, précision décimale, valeurs de statut de note et contraintes d'édition.
6. Politique de version/concurrence (ETag, If-Match ou version DTO) et clé d'idempotence.
7. Accusé de réception de transmission, format des erreurs par ligne et délai de disponibilité du suivi.
8. Contrat des séances d'appel, états de présence et traitement administratif des justificatifs.

Le document plateforme annoncé `docs/modules/M00-Harmonisation-web-20261215.md` est référencé par l'équipe .NET comme document de son côté. Le lien vers son dépôt n'était pas inclus dans la synthèse reçue ; le présent document consigne donc fidèlement les décisions transmises par le coordinateur, sans prétendre remplacer le document source de l'équipe plateforme. Dès que son lien direct sera disponible, nous confronterons ce compte rendu au fichier original.

## 8. Critères d'intégration

- [ ] M00 confirme le rôle et les permissions ENSEIGNANT.
- [ ] M06 publie les DTO et endpoints affectations/groupes.
- [ ] M06 confirme la granularité multi-groupes et les contrôles de permission.
- [ ] M07 publie les DTO et transitions de notes/présences.
- [ ] Le flux login/refresh/revocation est documenté et testé.
- [ ] TeacherAdapter HTTP remplace le jeu local sans réécriture des écrans.
- [ ] Aucun JWT central n'est exposé au navigateur.
- [ ] Aucun état autre que PUBLISHED n'est affiché comme note publiée aux étudiants.

# ENS-03 — Contrat de données et d'API pour l’espace enseignant

- Produit client : U-connect — profil UNIVERSITE_LMD
- Système maître : plateforme universitaire centrale .NET
- Documents liés : ENS-01 (spécifications fonctionnelles), ENS-02 (matrice des permissions)
- Statut : proposition à valider par l'équipe plateforme avant tout appel réel
- Important : les routes ci-dessous sont des propositions, pas des endpoints déclarés existants.

## 1. Principes d'intégration

1. La plateforme centrale est l'autorité pour les comptes, rôles, profils, affectations, référentiels, séances, notes officielles, absences enregistrées, validations, publication, notifications et audit.
2. U-connect est un client web responsive ; il ne crée pas de vérité institutionnelle parallèle.
3. Les bases U-connect actuelles sont exclusivement des bases de développement/test contenant des données fictives.
4. Les écrans consomment des interfaces applicatives via un TeacherAdapter, et non Prisma directement. L'adaptateur de test pourra être remplacé par un adaptateur HTTP sans réécrire les pages.
5. Toute lecture et mutation est autorisée côté serveur. Les identifiants envoyés par le navigateur ne constituent jamais une preuve d'autorisation.
6. Les mutations sont traçables, versionnées et idempotentes lorsque nécessaire.
7. U-connect n'affiche jamais une confirmation de succès si la plateforme centrale ne l'a pas confirmée.

## 2. Identité et authentification

### 2.1 Identité canonique

| Champ logique | Type indicatif | Autorité | Notes |
|---|---|---|---|
| accountId | string/UUID | Centrale | Identifiant du compte |
| teacherId | string/UUID | Centrale | Identifiant stable du profil enseignant |
| username | string | Centrale | Identifiant de connexion si utilisé |
| displayName | string | Centrale | Nom d'affichage |
| professionalEmail | string nullable | Centrale | Facultatif |
| roleCodes | string[] | Centrale | Doit inclure ENSEIGNANT |
| accountStatus | enum/string | Centrale | Valeurs exactes à confirmer |
| institutionId | string/UUID | Centrale | Établissement/composante |
| permissions | string[] | Centrale | Droits globaux éventuels |
| tokenIssuer, tokenAudience, expiresAt | métadonnées | Centrale | Validation stricte du JWT |

Ne pas dupliquer localement les mots de passe ou secrets JWT. Ne jamais faire confiance à un JWT simplement décodé : signature, issuer, audience, expiration, algorithme et état/révocation doivent être vérifiés selon le protocole central.

### 2.2 Informations requises de l'équipe centrale

- URL et environnement de l'autorité d'authentification ;
- méthode de connexion et éventuelle authentification multifacteur ;
- algorithmes et clés de validation (JWKS ou mécanisme documenté) ;
- issuer, audience, scopes/claims, expiration et tolérance d'horloge ;
- renouvellement, révocation, déconnexion et désactivation de compte ;
- exigences CORS/CSRF et domaines autorisés ;
- stratégie recommandée de conservation du jeton côté serveur.

Orientation de sécurité proposée : session web opaque ou cookie HttpOnly, Secure en production, SameSite adapté, avec jeton central conservé côté serveur si l'architecture retenue le permet. Éviter localStorage pour les jetons de longue durée. Le flux définitif dépend du contrat d'authentification officiel.

## 3. Ressources canoniques proposées

Les noms ci-dessous sont des noms logiques. Le contrat final peut conserver les conventions de nommage des DTO .NET existants.

### 3.1 TeacherProfile

- id : identifiant enseignant central ;
- accountId : compte central lié ;
- institutionId : établissement/composante ;
- employeeNumber : matricule professionnel facultatif ;
- firstName, lastName, displayName ;
- professionalEmail facultatif ;
- status : état du profil ;
- gradeOrTitle facultatif ;
- createdAt, updatedAt.

### 3.2 Référentiels académiques

- AcademicYear : année académique, dates et état ;
- Semester : semestre, période, année académique ;
- Program : formation, diplôme/cycle et composante ;
- Level : niveau (L1/L2/L3, etc.) ;
- Pathway : parcours ;
- TeachingUnit : UE, code, intitulé, semestre, crédits ;
- CourseElement : ECUE, code, intitulé, UE parente ;
- StudentGroup : groupe, niveau, parcours, année académique ;
- StudentSummary : identifiant étudiant, matricule, nom affichable, groupe et statut d'inscription utile au cours.

Crédits, volumes horaires, coefficients, seuils, règles de validation et de compensation viennent du référentiel ou du paramétrage central. U-connect ne les déduit pas de constantes locales.

### 3.3 TeachingAssignment — ressource fondamentale d'autorisation

| Propriété | Type logique | Description |
|---|---|---|
| id | string/UUID | Identifiant de l'affectation |
| teacherId | string/UUID | Enseignant affecté |
| academicYearId, semesterId | string/UUID | Période académique |
| programId, levelId, pathwayId | string/UUID nullable | Contexte pédagogique |
| teachingUnitId | string/UUID | UE |
| courseElementId | string/UUID nullable | ECUE si pertinent |
| groupIds | string/UUID[] | Groupes concernés |
| modality | enum/string | CM, TD, TP, TPE ou code central |
| responsibility | enum/string | Responsable UE, enseignant CM/TD/TP, intervenant, etc. |
| permissionCodes | string[] | Droits explicites de l'affectation |
| evaluationScopes | string[] | Types d'évaluations autorisés |
| validFrom, validTo | date/datetime nullable | Période de validité |
| status | enum/string | État central |
| updatedAt | datetime | Version/actualisation |

Une affectation peut couvrir plusieurs groupes ou être découpée par groupe/modalité. L'équipe centrale doit préciser la granularité. Le client ne fusionne pas des affectations dont les droits diffèrent.

### 3.4 TimetableSession

- id, academicYearId, semesterId ;
- assignmentId, teachingUnitId, courseElementId ;
- groupId, modality ;
- startsAt, endsAt (ISO 8601 avec fuseau) ;
- roomId, roomLabel, siteId ;
- status (planifiée, déplacée, annulée ou codes centraux) ;
- updatedAt, version.

La séance doit être liée à l'affectation qui autorise l'enseignant.

### 3.5 Evaluation et GradeEntry

Evaluation :
- id, teachingUnitId, courseElementId, assignmentId ;
- groupId, academicYearId, semesterId, sessionId ;
- evaluationType, label, heldAt ;
- scaleMax, weight si définis centralement ;
- entryOpensAt, entryClosesAt, status, version.

GradeEntry :
- id, evaluationId, studentId ;
- value (decimal nullable selon statut) ;
- markStatus (valeurs centrales uniquement) ;
- comment facultatif ;
- enteredByTeacherId, enteredAt, updatedAt ;
- batchId, version.

La précision décimale, les bornes, les statuts (absent, dispensé, etc.) et le traitement des absences sont définis par la plateforme. Une note manquante n'est jamais assimilée automatiquement à zéro.

### 3.6 GradeSubmissionBatch et workflow

| Propriété | Type logique | Description |
|---|---|---|
| id | string/UUID | Identifiant du lot |
| assignmentId, evaluationId, groupId | string/UUID | Périmètre du lot |
| submittedByTeacherId | string/UUID | Auteur |
| status | enum central | État officiel |
| submittedAt, receivedAt | datetime nullable | Transmission et réception |
| validatedAt, publishedAt | datetime nullable | Validation et publication |
| version | integer/string | Version optimiste |
| correlationId | string | Traçabilité |
| errors | array | Erreurs structurées |

États logiques proposés pour l'interface, à mapper aux codes .NET réels :
- DRAFT : brouillon non transmis ;
- SUBMITTED : envoyé par le client ;
- RECEIVED : accusé de réception central ;
- UNDER_REVIEW : en validation ;
- NEEDS_CORRECTION : correction demandée ;
- REJECTED : rejeté ;
- VALIDATED : validé mais pas nécessairement publié ;
- PUBLISHED : publication explicitement confirmée ;
- CANCELLED : annulé selon décision autorisée.

Le mapping doit utiliser des codes stables fournis par l'équipe centrale, pas une comparaison approximative des libellés.

**Invariant absolu :** l'espace étudiant n'affiche une note officielle que lorsque la plateforme centrale renvoie explicitement un état publié et que l'API étudiant l'autorise. SUBMITTED, RECEIVED, UNDER_REVIEW ou VALIDATED ne suffisent jamais.

### 3.7 AttendanceSession et AttendanceRecord

AttendanceSession :
- id, timetableSessionId, assignmentId, groupId ;
- openedAt, submittedAt, lockedAt ;
- status, version, correlationId.

AttendanceRecord :
- id, attendanceSessionId, studentId ;
- attendanceStatus (codes centraux) ;
- minutesLate facultatif ;
- recordedByTeacherId, recordedAt, updatedAt.

Le traitement administratif des justificatifs est une ressource et une permission distinctes, hors droits enseignants par défaut.

### 3.8 PedagogicalDocument

- id, ownerTeacherId, assignmentId, groupId facultatif ;
- title, description, documentType ;
- fileName, mediaType, sizeBytes, storageReference ;
- visibilityStatus, createdAt, updatedAt, version.

Le téléchargement passe par un endpoint autorisé. L'équipe centrale précise stockage, antivirus, limites et droits de diffusion.

### 3.9 CommunicationMessage, ServiceRequest et Notification

CommunicationMessage :
- id, senderAccountId, recipientServiceId ou destinataire autorisé ;
- subject, body, relatedResourceType, relatedResourceId ;
- sentAt, status, attachments (références contrôlées).

ServiceRequest :
- id, requesterAccountId, requestType, subject, description ;
- relatedResourceType, relatedResourceId ;
- status, createdAt, updatedAt, history, correlationId.

Notification :
- id, recipientAccountId, type, title, body ;
- resourceType, resourceId, createdAt, readAt.

Messages, demandes, pièces jointes et notifications sont cloisonnés selon le compte et les destinataires autorisés.

## 4. Endpoints REST proposés à valider

Les routes ci-dessous sont des exemples de contrat et ne doivent pas être codées comme existantes avant confirmation de l'équipe centrale.

| Méthode | Route proposée | Usage |
|---|---|---|
| GET | /api/teacher/me | Profil du compte connecté |
| GET | /api/teacher/me/assignments | Affectations autorisées |
| GET | /api/teacher/me/timetable?from=&to= | Séances sur une période |
| GET | /api/teacher/me/groups/{groupId}/students | Étudiants d'un groupe affecté |
| GET | /api/teacher/me/teaching-units | UE/ECUE accessibles |
| GET | /api/teacher/me/evaluations | Évaluations attribuées |
| GET | /api/teacher/evaluations/{id}/grade-sheet | Feuille de notes autorisée |
| PUT | /api/teacher/evaluations/{id}/grade-draft | Enregistrer un brouillon |
| POST | /api/teacher/evaluations/{id}/grade-submissions | Transmettre un lot |
| GET | /api/teacher/grade-submissions/{batchId} | Suivre un lot |
| POST | /api/teacher/grade-submissions/{batchId}/correction-requests | Demander une correction/réouverture |
| GET | /api/teacher/sessions/{id}/attendance | Feuille d'appel |
| PUT | /api/teacher/sessions/{id}/attendance-draft | Enregistrer l'appel |
| POST | /api/teacher/sessions/{id}/attendance-submissions | Transmettre l'appel |
| GET/POST | /api/teacher/documents | Consulter/déposer des documents |
| GET/POST | /api/teacher/messages | Consulter/envoyer des messages |
| GET/POST | /api/teacher/requests | Créer et suivre des demandes |
| GET | /api/teacher/notifications | Notifications du compte |
| PATCH | /api/teacher/notifications/{id}/read | Marquer comme lue |

Aucun endpoint enseignant de validation institutionnelle ou de publication n'est prévu.

## 5. Format de réponse et erreurs

Format logique proposé :

```json
{
  "data": {},
  "meta": {
    "correlationId": "opaque-id",
    "version": "opaque-version",
    "generatedAt": "2026-12-15T10:00:00Z"
  },
  "errors": []
}
```

Codes HTTP à normaliser :
- 400 : entrée invalide ;
- 401 : session/JWT absent, invalide ou expiré ;
- 403 : authentifié mais non autorisé ;
- 404 : ressource absente ou masquée hors périmètre ;
- 409 : conflit de version, verrouillage ou transition impossible ;
- 422 : validation métier refusée ;
- 429 : limite de fréquence ;
- 5xx : erreur serveur/indisponibilité.

Les codes métier stables sont distincts des messages destinés à l'utilisateur. Ne pas exposer les traces internes.

## 6. Contrôles de sécurité API

- Valider le JWT selon issuer, audience, signature, algorithme et expiration documentés.
- Vérifier le compte actif et le rôle ENSEIGNANT.
- Vérifier affectation, groupe, modalité, type d'évaluation, période et état à chaque opération.
- Extraire l'identité du principal authentifié, jamais du teacherId fourni par le navigateur.
- Filtrer listes, recherches, exports, téléchargements et accès unitaires.
- Utiliser ETag/If-Match ou une version équivalente pour les feuilles de notes et d'appel.
- Utiliser une clé d'idempotence pour les transmissions.
- Journaliser les transitions, corrections, auteurs, horodatages et correlationId.
- Ne fournir aucune action de publication à l'espace enseignant.
- Revalider les droits lors de chaque téléchargement.
- Ne jamais inclure jetons, mots de passe ou données personnelles inutiles dans les journaux.

## 7. Contrat de remplacement de l'adaptateur

L'interface applicative U-connect doit couvrir conceptuellement :
- getMyProfile()
- getMyAssignments(filters)
- getMyTimetable(range)
- getStudentsForAssignedGroup(groupId, assignmentId)
- getEvaluations(filters)
- getGradeSheet(evaluationId)
- saveGradeDraft(evaluationId, payload, version)
- submitGradeBatch(evaluationId, payload, idempotencyKey)
- getGradeBatchStatus(batchId)
- getAttendanceSheet(sessionId)
- saveAttendanceDraft(sessionId, payload, version)
- submitAttendance(sessionId, payload, idempotencyKey)
- getDocuments(filters), createDocument(metadata, file)
- getMessages(filters), sendMessage(payload)
- getRequests(filters), createRequest(payload)
- getNotifications()

L'adaptateur de test retourne des données fictives clairement identifiées. L'adaptateur HTTP mappe ces mêmes méthodes sur les endpoints et DTO confirmés. Les composants React ne connaissent ni Prisma, ni le schéma local, ni les URLs centrales.

## 8. Questions à retourner à l'équipe plateforme

1. Quel endpoint et quel flux authentifient un enseignant ? Le JWT étudiant actuel est-il commun ou existe-t-il une audience/scope distinct ?
2. Quel est le modèle compte ↔ profil enseignant et quel identifiant stable U-connect doit-il utiliser ?
3. Quels codes exacts représentent le rôle et les permissions enseignants ?
4. Quelle est la granularité des affectations UE/ECUE/groupe/sous-groupe/modalité/période/responsabilité ?
5. Les droits de saisie dépendent-ils de la modalité, du type d'évaluation, du groupe ou d'une campagne ?
6. Quels endpoints/DTO sont prévus pour l'emploi du temps et les séances ?
7. Quels sont les états et transitions officiels des lots de notes ?
8. Qui valide pédagogiquement, qui valide institutionnellement et quel événement rend les notes visibles aux étudiants ?
9. Quel est le modèle d'appel, de verrouillage et de correction des présences ? Qui traite les justificatifs ?
10. Quels services couvrent documents, stockage, communications, demandes et notifications ?
11. Comment la désactivation d'un compte ou le retrait d'une affectation révoque-t-il les droits ?
12. Quel mécanisme de concurrence, idempotence, audit et corrélation est retenu ?
13. Quelles règles LMD et maquettes officielles sont paramétrées centralement pour l'année concernée ?

## 9. Critères d'acceptation

- L'équipe centrale confirme identifiants, DTO, endpoints, permissions et états réels.
- Un enseignant ne récupère que ses affectations.
- L'API refuse l'accès à un groupe ou une évaluation hors périmètre, même avec un identifiant connu.
- Une transmission produit un accusé de réception vérifiable et un identifiant de suivi.
- Aucun endpoint enseignant ne permet validation institutionnelle ou publication.
- L'espace étudiant n'affiche les notes qu'après publication centrale confirmée.
- Saisie et appel sont versionnés, tracés et protégés contre les doubles soumissions.
- Les données de test peuvent être remplacées par l'API sans réécrire les écrans.

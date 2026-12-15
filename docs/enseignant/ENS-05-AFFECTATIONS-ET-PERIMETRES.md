# ENS-05 — Affectations pédagogiques et cloisonnement des groupes

- Produit : U-connect — espace enseignant
- Profil concerné par ce lot : `UNIVERSITE_LMD`
- Dépendances : ENS-01, ENS-02, ENS-03, ENS-04
- Statut : implémentation locale de démonstration ; contrat central à confirmer
- Branche : `feat/teacher-space-foundations`

## 1. Objectif du lot

Mettre en place la première fonctionnalité métier après l'authentification : afficher les enseignements réellement affectés à l'enseignant connecté et permettre la consultation de la liste des étudiants uniquement dans le groupe couvert par une affectation active et autorisée.

Ce lot ne met en place ni saisie de notes, ni transmission de notes, ni appel, ni validation institutionnelle.

## 2. Modèle local de démonstration

Le modèle Prisma `TeachingAssignment` relie :
- un compte `Teacher` ;
- un `Course` ;
- un code de groupe ;
- une modalité (`CM`, `TD`, `TP`, `TPE`, selon les données du jeu) ;
- une responsabilité pédagogique ;
- une année académique et un semestre ;
- un état ;
- des codes de permission et des périmètres d'évaluation ;
- des bornes temporelles facultatives.

Les affectations sont supprimées en cascade avec leur enseignant ou leur cours dans ce jeu local. Les codes de permission et les périmètres d'évaluation sont conservés sous forme JSON texte dans SQLite pour rester compatibles avec le fournisseur de base actuel.

**Limite connue :** `groupCode` réutilise temporairement le champ texte `Student.group`. Ce n'est pas un référentiel de groupes robuste : il n'a ni identifiant canonique, ni rattachement formel à un parcours/période. Il sert uniquement à démontrer le contrôle d'accès sur les données fictives. Le modèle central devra fournir un identifiant de groupe stable.

## 3. Jeu de test ajouté

Deux enseignants fictifs ont des périmètres différents :

| Compte | Affectations | Groupe |
|---|---|---|
| `ENS-DEMO-001` — Moussa Garba | MAT3011 (TD), MAT3012 (CM) | Groupe MPI-2 |
| `ENS-DEMO-002` — Aïssata Mahamadou | MAT3013 (TP), PHY3011 (TD) | Groupe MPI-2B |

Deux étudiants fictifs permettent de vérifier la séparation des groupes. Ces identités ne représentent pas des personnes réelles et ne doivent jamais être importées en production.

## 4. Parcours livré

1. Après authentification, le tableau de bord propose « Consulter mes enseignements ».
2. `/enseignant/enseignements` liste les affectations actives de l'enseignant connecté.
3. Chaque carte présente l'UE/ECUE de démonstration, la modalité, la responsabilité, le groupe et le nombre d'étudiants inscrits dans ce groupe.
4. « Consulter le groupe » ouvre `/enseignant/enseignements/{assignmentId}`.
5. La page détail vérifie de nouveau, côté serveur, que l'affectation appartient à l'enseignant de la session, qu'elle est active et dans sa période de validité.
6. La liste n'est retournée que si le code `STUDENT_LIST_READ` est présent dans les permissions de cette affectation.
7. La requête étudiants filtre simultanément le profil de données `UNIVERSITE_LMD`, le statut `INSCRIT` et le groupe exact de l'affectation.

Un identifiant d'affectation transmis dans l'URL n'est jamais considéré comme une autorisation.

**Alignement plateforme reçu après rédaction :** la plateforme distingue désormais 404 (affectation inexistante, hors période, inactive ou hors périmètre) et 403 (permission absente sur une ressource autrement accessible). Le prototype local renvoie actuellement 404 dans les deux cas pour ne pas divulguer l'existence d'une affectation ; le mapping HTTP devra respecter le contrat central 404/403.

## 5. Contrôles de sécurité réalisés dans le code

- L'identité du demandeur provient de `requireTeacher()`, jamais d'un identifiant fourni par le navigateur.
- La requête d'affectation détail utilise une condition combinée `id + teacherId + status + période`.
- La permission `STUDENT_LIST_READ` est vérifiée côté serveur avant la lecture des étudiants.
- Les étudiants sont filtrés sur le groupe exact de l'affectation.
- Une affectation inexistante, inactive, hors période ou appartenant à un autre enseignant ne renvoie pas la liste (404). Dans le prototype local, l'absence de permission est également masquée par un 404 ; à l'intégration centrale, le contrat plateforme prévoit 403 pour une permission manquante sur une ressource accessible.
- Les pages sont dynamiques et ne doivent pas être mises en cache entre comptes.

## 6. Vérifications navigateur à effectuer par l'utilisateur

Après mise à jour de la branche et réinitialisation de la base de test selon la procédure habituelle :

1. Ouvrir `/enseignant/connexion`.
2. Se connecter comme `ENS-DEMO-001` avec le mot de passe de démonstration indiqué dans ENS-04.
3. Ouvrir « Mes enseignements » : seules MAT3011 et MAT3012 / Groupe MPI-2 doivent apparaître.
4. Ouvrir le groupe de MAT3011 : seul l'étudiant du Groupe MPI-2 doit apparaître.
5. Se déconnecter, puis se connecter comme `ENS-DEMO-002`.
6. Vérifier que seules MAT3013 et PHY3011 / Groupe MPI-2B apparaissent, et que seul l'étudiant du Groupe MPI-2B est listé.
7. Copier l'URL de détail d'une affectation de l'enseignant 2, puis tenter de l'ouvrir dans la session de l'enseignant 1 : la page ne doit pas révéler de données (404).
8. Répéter les contrôles à largeur desktop et mobile.
9. Vérifier que l'espace étudiant existant fonctionne toujours.

Ne pas se limiter à masquer un lien dans l'interface : le test d'accès direct par URL est obligatoire.

## 7. Commandes de contrôle local

À lancer uniquement avec `DATABASE_URL` pointant vers une base de test :

```powershell
$env:PROFIL_ETABLISSEMENT="UNIVERSITE_LMD"
npm run db:push
npm run db:seed
npm run dev
```

Puis, dans un terminal séparé :

```powershell
npm test
npx tsc --noEmit
npm run build
```

Aucune de ces commandes n'a été exécutée par l'équipe U-connect dans le cadre de ce commit. Aucun résultat de compilation ou de test n'est revendiqué ici.

## 8. Points à confirmer par l'équipe plateforme (.NET)

Les réponses plateforme déjà reçues sont consignées dans [ENS-05-A — Retour de l'équipe plateforme .NET](./ENS-05-A-RETOUR-PLATEFORME-DOTNET.md). Les points suivants restent à préciser dans les contrats M06/M07 :

1. Quel identifiant stable représente un groupe pédagogique (UUID/ID) ? Le groupe est-il rattaché à l'année, au parcours, au niveau et au semestre ?
2. Une affectation est-elle définie au niveau UE, ECUE, séance, groupe ou sous-groupe ?
3. Les modalités et responsabilités utilisent-elles les codes `CM`, `TD`, `TP`, `TPE` ou d'autres codes officiels ?
4. Les permissions sont-elles portées directement par l'affectation ou résolues à partir d'un rôle, d'une responsabilité et d'une politique centrale ?
5. Quelle est la règle de validité temporelle et quel état central rend une affectation exploitable par le client ?
6. Quel endpoint et quel DTO doivent remplacer les données Prisma de démonstration ?
7. L'API centrale doit-elle renvoyer directement le nombre d'étudiants et la liste filtrée, ou U-connect doit-il les obtenir par des endpoints dédiés ?
8. Quelle information minimale d'étudiant est autorisée à l'enseignant dans une liste de groupe ?

**Important :** les noms de modèles et champs de ce lot sont locaux. Ils ne préjugent ni des noms de DTO .NET ni des endpoints définitifs. Aucun endpoint central enseignant n'est supposé exister.

## 9. Critères de sortie ENS-05

- [ ] Les deux comptes voient uniquement leurs propres affectations.
- [ ] La liste d'étudiants est limitée au groupe affecté.
- [ ] L'accès direct à l'affectation d'un autre enseignant est refusé côté serveur.
- [ ] Une permission absente entraîne un refus côté serveur.
- [ ] Les vérifications automatisées (tests, TypeScript, build) passent localement.
- [ ] Les captures desktop/mobile et le retour de test utilisateur sont reçus.
- [ ] L'équipe plateforme a confirmé le contrat de groupe et d'affectation ou a documenté les écarts.

ENS-05 ne sera considéré comme validé qu'après vérification des critères ci-dessus.
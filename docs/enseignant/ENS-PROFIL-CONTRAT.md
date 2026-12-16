# Profil enseignant — contrat de données attendu

Statut : écran initial implémenté ; données institutionnelles complémentaires à fournir et confirmer par la plateforme centrale.

## 1. Règles fonctionnelles

- Le profil est consultable en lecture seule par l'enseignant connecté.
- L'identité, le matricule, l'adresse professionnelle et le grade/titre viennent de la source centrale.
- Le statut professionnel est distinct de l'état du compte informatique.
- Une personne peut avoir plusieurs rattachements institutionnels et plusieurs responsabilités administratives simultanées ou successives.
- Un grade académique ne permet jamais de déduire une fonction administrative.
- Les affectations d'enseignement et les préfixes de codes de cours ne constituent pas une preuve de rattachement administratif.
- Aucune valeur n'est inventée lorsqu'une donnée n'est pas fournie.

## 2. Données attendues

Les noms ci-dessous sont des champs logiques à mapper sur les DTO .NET réellement retenus. Ils ne présument pas de noms de propriétés ni d'endpoints déjà déployés.

### Statut professionnel

`professionalStatus` :
- `code` : code stable du référentiel central ;
- `label` : libellé officiel ;
- `validFrom`, `validTo` : dates d'effet, si applicables.

Exemples non exhaustifs de libellés possibles : vacataire, permanent, contractuel. La liste officielle et les codes doivent être fournis par la plateforme.

### Rattachements institutionnels

`affiliations[]` :
- `id` ;
- `institutionId`, `institutionLabel` ;
- `facultyId`, `facultyLabel` ;
- `departmentId`, `departmentLabel` ;
- `isPrimary` ;
- `validFrom`, `validTo` ;
- `status`.

Le modèle doit permettre plusieurs facultés ou départements et conserver les périodes de validité.

### Responsabilités administratives

`administrativeResponsibilities[]` :
- `id` ;
- `roleCode`, `roleLabel` ;
- `organizationalUnitId`, `organizationalUnitLabel` ;
- `validFrom`, `validTo` ;
- `status`.

Exemples non exhaustifs : chef de département, chef de filière, responsable de formation. Une responsabilité doit toujours être rattachée à une unité organisationnelle et à une période. Plusieurs responsabilités peuvent coexister.

### État du compte

`accountStatus` reste un champ d'authentification/accès séparé. Il ne remplace jamais `professionalStatus`.

## 3. Intégration U-Connect

- Le contrat ENS-03 propose déjà une lecture du profil connecté via `GET /api/teacher/me`, mais cette route reste une proposition à confirmer : aucune disponibilité réelle n'est présumée.
- La plateforme centrale doit confirmer le DTO, les référentiels, les codes et les règles de validité.
- L'adaptateur enseignant mappera les données confirmées vers le modèle d'affichage du profil.
- L'interface ne doit pas interroger Prisma directement et ne doit proposer aucune modification de ces données.
- Tant que les données officielles ne sont pas disponibles, le statut professionnel et les responsabilités sont signalés comme non renseignés ; les rattachements déduits des affectations de démonstration sont explicitement indicatifs.

## 4. Critères d'acceptation

1. Le statut professionnel est affiché avec le libellé officiel et reste distinct de l'état du compte.
2. Tous les rattachements actifs et leurs dates de validité sont affichés sans fusion abusive.
3. Toutes les responsabilités actives sont affichées avec leur unité organisationnelle et leurs dates.
4. Les responsabilités échues peuvent être distinguées si l'historique est fourni.
5. Aucun rôle n'est inféré du grade, du département pédagogique ou des cours attribués.
6. Les données restent en lecture seule pour l'enseignant.
7. L'absence de données centrales ne provoque ni erreur d'écran ni affichage de valeurs fictives.

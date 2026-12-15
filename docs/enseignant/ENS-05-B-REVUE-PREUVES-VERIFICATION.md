# ENS-05-B — Revue du dossier de preuves navigateur

- Dossier examiné : `capture preuves/README.md` sur `main`, commit `e5537f9b`
- Méthode : lecture du README et inspection visuelle des PNG versionnés dans `capture preuves/images/`
- Objet : préparer la correction des défauts et assurer la traçabilité des preuves
- Statut : revue documentaire/visuelle effectuée ; aucun test navigateur n'a été relancé par l'équipe web

## 1. Observations confirmées

Les captures suivantes concordent avec la description du README :
- `02-connexion-enseignant-apres-correction-import-1280.png` : formulaire enseignant affiché.
- `03-mauvais-mot-de-passe-1280.png` : message générique de refus.
- `04-accueil-ens001-1280.png` : accueil ENS-DEMO-001, encore construit avec des cartes.
- `05-enseignements-ens001-1280.png` et `07-enseignements-ens002-1280.png` : listes d'affectations présentées en cartes.
- `06-detail-groupe-ens001-1280.png` : tableau desktop enfermé dans une carte.
- `08-acces-croise-404-1280.png` : page 404 affichée lors du test d'accès croisé.
- `10-enseignements-ens002-375.png` : cartes empilées en mobile.
- `11-detail-groupe-ens002-375.png` : tableau mobile avec barre de défilement horizontal et données de formation coupées.
- `12-connexion-enseignant-375.png` : véritable formulaire enseignant mobile.

Ces observations confirment la priorité donnée au correctif d'import, à la coquille commune, au tableau d'affectations et au tableau de groupe sans défilement horizontal.

## 2. Incohérences entre noms, README et images

Deux incohérences doivent être corrigées dans le dossier de preuves sur `main` par l'équipe de vérification :

1. `01-connexion-erreur-1280.png` ne montre pas l'écran HTTP 500 décrit au §1 et à la capture 01 du README. L'image consultée affiche un formulaire de connexion étudiant fonctionnel (champs d'identification et mot de passe). Elle ne constitue donc pas la preuve visuelle du défaut d'import. Merci de remplacer ce PNG par la véritable capture HTTP 500, ou de corriger son nom et sa description si le fichier actuel était destiné à une autre preuve.
2. `09-connexion-enseignant-375.png` et `09-accueil-ens002-375.png` ont le même SHA Git et affichent le même accueil connecté d'Aïssata Mahamadou. Le fichier nommé `09-connexion-enseignant-375.png` n'est donc pas une capture de connexion. La véritable capture de connexion mobile est `12-connexion-enseignant-375.png`. Merci de supprimer le doublon ou de le renommer et de mettre à jour les références du README.

## 3. Portée des résultats de test

Le README indique :
- 96/96 tests sur la copie locale corrigée ;
- TypeScript sans erreur sur cette copie ;
- build réussi après correction locale de l'import ;
- échec de TypeScript/build sur le code original de la branche à cause de l'import relatif incorrect.

Ces résultats sont rapportés par l'équipe de vérification. Ils ne sont pas des tests exécutés par l'équipe web et ne valident pas encore les nouveaux commits postérieurs à la copie vérifiée.

Il n'existe pas encore, dans les preuves consultées, de tests automatisés dédiés à l'espace enseignant. Les 96 tests correspondent à l'espace étudiant, selon le README.

## 4. Correctifs web entrepris après cette revue

Sur `feat/teacher-space-foundations) :
1. L'import de `TeacherLoginForm` a été corrigé vers `../teacher-login-form`.
2. Une coquille enseignant partagée a été ajoutée, reprenant les classes de structure communes de l'espace étudiant : `.phone.app-shell`, `.app-sidebar`, `.topbar`, `.app-main`, `.page`, `.page-head`, `.page-scroll` et `.page-foot`.
3. L'accueil enseignant a été ramené dans cette coquille.
4. « Mes enseignements » a été converti en tableau sans cartes, avec `TableScroller`.
5. Le détail de groupe a été converti en tableau `TableScroller` à quatre colonnes en pourcentage. Les règles `min-w-[520px]` et `overflow-x-auto` ont été supprimées de cette page.
6. Les libellés de marque de la connexion utilisent désormais la configuration institutionnelle disponible.
7. Une frontière `TeacherAdapter` est introduite pour isoler les pages de la source de données ; l'adaptateur local est explicitement interdit en production tant que l'adaptateur HTTP central n'est pas configuré.

**Attention :** ces modifications sont des changements de code committés, pas des résultats de test. Il faut encore exécuter les contrôles automatisés et refaire les captures à 1280 px et 375 px, notamment pour prouver que le tableau de groupe ne défile plus horizontalement et que la formation reste entièrement lisible.

## 5. Demande à l'équipe de vérification

Après récupération de la branche mise à jour :
- relancer `npm test`, `npx tsc --noEmit` et `npm run build` ;
- vérifier la connexion enseignant à 1280 px et 375 px ;
- vérifier la nouvelle coquille (barre haute, menu, sidebar desktop, pied de page) ;
- vérifier le tableau « Mes enseignements » à 1280 px et 375 px ;
- vérifier le détail de groupe à 1280 px et 375 px ;
- mesurer `scrollWidth === clientWidth` sur la page et confirmer que le contenu Formation est intégralement lisible sans geste horizontal ;
- tester les liens et la déconnexion depuis le menu ;
- revalider l'accès croisé 404 et le cloisonnement étudiant/enseignant ;
- confirmer que l'espace étudiant n'a subi aucune régression.

Aucune fusion sur `main` n'est demandée à ce stade.

## 6. Commits de correction disponibles

- Correctif de l'import de formulaire : `e90b7f038c8ea77adb6595c508db4718f89baef3`.
- Coquille enseignant et navigation responsive : `112bf0fa38ae97721d876d8849d8452687247e2f`.
- Refonte des pages et tableaux : commits `d4ef7c34a5eade68a8066dfa8be597a7324fa34c`, `33a5df43ca8ab0ab9b1fb100a2d1adae2ad0e032`, `847fcdf57ba1af309f342558f8be0235952019af`, `2096b21294aa3324411285fc4c0b1388b0bafc8e`, `32b551f8e934846199049ebf2c9e314314c5c6a0`.
- Frontière `TeacherAdapter` et consommation par les pages : `4ff901c9bd234414a569c0170498bf0b55069ad5`, `24ba1c93d43d6908c1da780bb48b8e6f86d88115`, `3baf94f9e8a9976a12525f206136cf097db7adab`.

Ces commits n'ont pas été exécutés localement par l'équipe web ; la vérification indépendante doit porter sur le HEAD actuel de la branche, pas sur le SHA initial `31681d32`.

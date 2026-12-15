# ENS-05-C — Finition des tableaux enseignant

- Branche : `feat/teacher-space-foundations`
- Dernier commit de code au moment de cette note : `3c24b36e`
- Référence de vérification : `main` / dossier de preuves commit `74ae9d7a`, §8 et §9.
- Statut : corrections de code appliquées ; captures navigateur et revalidation indépendante encore requises.
- Aucun changement sur `main`, aucun changement dans les vues étudiantes ni dans `src/app/globals.css`.

## 1. Corrections réalisées selon le §9

1. **Nom et Prénom séparés** : le détail de groupe affiche désormais Matricule, Nom, Prénom, Formation et Niveau. Le tri serveur existant (Nom puis Prénom) est conservé.
2. **Une seule zone de défilement** : les deux enveloppes `.page-scroll` autour de `TableScroller` ont été retirées. Le `.tbl-body` du composant partagé est la seule zone défilante ; l'en-tête est son frère fixe.
3. **Patron de colonnes** : le tableau des affectations sépare Code et Matière sur ordinateur, masque Code à 0 px sur mobile et utilise les libellés courts/longs « Étud. » / « Étudiants ». Le détail masque Niveau sur mobile et le réaffiche à partir de 768 px ; Matricule utilise « Mat. » / « Matricule ».
4. **Recherche et filtre** :
   - recherche côté client sur les étudiants déjà autorisés par le serveur, sur matricule, nom et prénom ; insensible à la casse et aux accents ;
   - sélecteur Toutes/CM/TD/TP dans l'en-tête fixe de la liste ;
   - état vide explicite et compteurs de résultats filtrés.
   Ces filtres ne font aucun nouvel appel serveur et ne peuvent donc pas élargir le périmètre de session/affectation/permission.
5. **Cellules** : retrait des styles en ligne présents sur les cellules ; réutilisation de `.notes-table`, `.col-module` et `.num`. Les règles spécifiques aux colonnes enseignant sont confinées au CSS Module `teacher-tables.module.css`, sans modification du CSS global ni des styles étudiants.
6. **Action** : lien « Voir » en mobile / « Voir le groupe » sur écran large, hauteur minimale 44 px et focus clavier visible.

## 2. Fichiers modifiés

- `src/app/enseignant/enseignements/page.tsx`
- `src/app/enseignant/enseignements/[assignmentId]/page.tsx`
- `src/app/enseignant/enseignements/teacher-tables.tsx` (nouveaux composants client)
- `src/app/enseignant/enseignements/teacher-tables.module.css` (styles isolés)

Aucun fichier de l'espace étudiant, aucun `globals.css`, aucun schéma de données et aucune règle d'autorisation serveur n'ont été modifiés pour cette finition.

## 3. Vérification demandée

L'équipe de vérification doit récupérer le HEAD actuel de la branche et contrôler les étapes §9 dans l'ordre, avec captures 1440/1280 px et 375 px :

- colonnes Nom/Prénom distinctes ;
- en-tête immobile pendant le défilement d'une liste suffisamment longue ;
- une seule zone de défilement verticale ;
- colonnes et libellés courts/longs non tronqués ;
- recherche positive et recherche sans résultat ;
- filtre Toutes/CM/TD/TP ;
- accès croisé toujours en 404 ;
- aucun débordement horizontal à 375 px ;
- zone tactile « Voir » d'au moins 44 px ;
- espace étudiant inchangé.

Contrôles automatisés à relancer sur le HEAD courant : `npm test`, `npx tsc --noEmit`, `npm run build`.

**Important :** l'équipe web n'a pas exécuté ces contrôles ni les tests navigateur. Aucun verdict visuel « conforme » n'est revendiqué avant les nouvelles captures et la revalidation indépendante.

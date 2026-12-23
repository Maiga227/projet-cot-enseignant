# Workflow Git de l'équipe — U-Connect / SchoolApp

Date d'adoption : 23 décembre 2026.

Ce document est la référence commune pour le travail sur le code.
Il s'applique aux deux dépôts :

- `abdomaigaa-ops/schoolapp` (dépôt principal)
- `Maiga227/projet-cot-enseignant` (second dépôt, à garder synchronisé)

## 1. Principe

- Tout le monde travaille et pousse sur la branche `main`.
- Le serveur `172.16.10.108:3000` tourne sur `main`.
- Pas de développement sur une autre branche. Pas de développement sur une ancienne copie sans synchronisation.

## 2. Règles obligatoires

| Moment | Action |
|---|---|
| Début du travail | `git pull origin main` |
| Avant de pousser | `git pull origin main` |
| Vérification | `npx tsc --noEmit` et les tests |
| Compilation | `npm run build` |
| Publication | `git push origin main`, seulement si tout est valide |
| Serveur | `git pull origin main`, puis `npm run build` et redémarrage |

Règles complémentaires :

- Ne jamais pousser sur une branche autre que `main`.
- Ne jamais publier si `tsc`, les tests ou `build` échouent.
- Ne jamais utiliser de commande destructive (`reset --hard`, `push --force`, suppression de branche) pour régler une divergence Git.
- Préserver les fonctions étudiantes et enseignantes déjà validées.
- Ne pas développer séparément dans les deux dépôts. Le même changement va dans les deux, sur `main`.

## 3. Commandes du quotidien

Début du travail :

```bash
git checkout main
git pull origin main
```

Avant de pousser :

```bash
git pull origin main
npx tsc --noEmit
npx vitest run
npm run build
git status
git add <fichiers modifiés>
git commit -m "<message clair>"
git push origin main
```

Si `git pull origin main` signale une divergence : ne pas forcer. Appeler quelqu'un de l'équipe et régler le conflit à la main.

## 4. Mise à jour du serveur (172.16.10.108:3000)

```bash
cd <dossier du projet sur le serveur>
git checkout main
git pull origin main
npm run build
# redémarrer le serveur
```

Contrôle : `git log --oneline -3` doit montrer le dernier commit poussé sur `main`.

## 5. Les deux dépôts

- `abdomaigaa-ops/schoolapp` est la référence principale.
- `Maiga227/projet-cot-enseignant` doit rester synchronisé avec elle.
- Un changement validé est poussé sur `main` dans les deux dépôts.

## 6. Option (plus de sécurité, non retenue pour l'instant)

Une branche `dev` peut servir au travail quotidien. On la fusionne dans `main` seulement quand elle est stable. Le serveur reste sur `main`. Pour notre cas, le travail direct sur `main` est le plus simple.

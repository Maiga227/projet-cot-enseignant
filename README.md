# U-connect — Université Abdou Moumouni

## Profil d'établissement

Deux profils, même code, sélection par configuration (aucun rechargement de code) :

| Profil | Aucune variable | `PROFIL_ETABLISSEMENT` |
|---|---|---|
| `ECOLE_INGENIEUR` (défaut) | libellés école, notes par matière | — |
| `UNIVERSITE_LMD` | — | modules UE/ECUE, DEF explicite, faculté/niveau/parcours |

Ordre de priorité : `BRAND_CONFIG_JSON.profilEtablissement` >
`PROFIL_ETABLISSEMENT` > défaut `ECOLE_INGENIEUR`.

Sans variable, la production reste sur le profil école. Ne jamais
positionner `PROFIL_ETABLISSEMENT=UNIVERSITE_LMD` sur l'environnement
de production école.

Pondérations : affichées dans le profil école (`affichePonderations=true`),
masquées en LMD par défaut (`false`, valeurs « à confirmer » dans la
configuration). Compensation (« VC ») : désactivée par défaut.

DEF : champ explicite `statutDefaillance` (NORMAL | DEFAILLANT) sur la
matière, avec `motifDefaillance` et `sourceDefaillance`. Jamais déduit.

## Données de démonstration

- École : `npm run db:seed`
- UAM (séparé, clé `profilDonnees=UNIVERSITE_LMD`) :
  `PROFIL_ETABLISSEMENT=UNIVERSITE_LMD npm run db:seed`
  Fichier : `prisma/seed-uam.mjs`. Ne jamais insérer ce jeu dans la base école.


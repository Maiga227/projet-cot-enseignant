# Guides locaux Next.js 16.5.1 — à lire avant le premier changement de code

> **Pour qui :** la personne qui va travailler sur ce dépôt depuis GitHub,
> sans accès à `node_modules/` sur sa machine.
>
> **Pourquoi ce dossier existe :** `AGENTS.md` (à la racine du dépôt) impose
> de lire les guides de la version locale de Next.js dans
> `node_modules/next/dist/docs/` avant toute modification. Cette version a
> des changements cassants par rapport aux versions connues.
> Comme la personne ne peut pas cloner le dépôt ni lancer `npm test` /
> `npm run build` depuis son connecteur GitHub, les guides pertinents sont
> copiés ici, dans le dépôt, pour être lisibles sans installation.
>
> **Source exacte :** `node_modules/next/dist/docs/` du package installé,
> version **Next.js 16.5.1** (voir `package.json` : `"next": "^16.5.1"`).
> Copie faite le 15 décembre 2026, dans l'environnement où les dépendances
> sont installées. Aucun guide n'a été réécrit ni résumé de mémoire.

## Règle de travail (rappel)

Un lot à la fois : **code → tests → corrections → commit → lot suivant**.
Ne pas toucher à la branche `main` directement. Ne pas casser l'espace
étudiant (mobile < 768 px strictement identique pour l'école). Voir le
guide complet GitHub et `README.md` pour le contexte global.

## Fichiers de ce dossier (ordre de lecture)

| # | Fichier ici | Guide d'origine dans `node_modules/next/dist/docs/` | Sujet |
|---|-------------|--------------------------------------------------------|-------|
| 01 | `01-cookies.md` | `app/api-reference/functions/cookies.md` | Lire/écrire/supprimer les cookies (`await cookies()`) |
| 02 | `02-authentication.md` | `app/guides/authentication.md` | Authentification complète, sessions, autorisation |
| 03 | `03-route-handlers-getting-started.md` | `app/getting-started/route-handlers.md` | Routes serveur (`route.ts`, GET/POST…) — découverte |
| 04 | `04-route-handlers-reference.md` | `app/api-reference/file-conventions/route.md` | Routes serveur — référence complète |
| 05 | `05-server-actions.md` | `app/guides/server-actions.md` | Actions serveur (les `actions.ts` du projet) |
| 06 | `06-use-server.md` | `app/api-reference/directives/use-server.md` | Directive `'use server'` |
| 07 | `07-proxy-getting-started.md` | `app/getting-started/proxy.md` | Proxy (remplace Middleware) — découverte |
| 08 | `08-proxy-reference.md` | `app/api-reference/file-conventions/proxy.md` | Proxy — référence complète |
| 09 | `09-middleware-to-proxy.md` | `messages/middleware-to-proxy.md` | Migration Middleware → Proxy (avec avertissements) |
| 10 | `10-authentication-with-cache-components.md` | `app/guides/authentication-with-cache-components.md` | Auth avec Cache Components (à lire si le projet les active) |

Les liens internes des guides (liens relatifs vers d'autres pages de la
doc) pointent vers des fichiers qui ne sont pas dans ce dossier. Pour ces
liens, ouvrir la doc complète sur nextjs.org **ou** relancer
`npm install` puis lire le fichier équivalent dans
`node_modules/next/dist/docs/`.

## Points cassants de cette version — ce que le code du projet fait déjà

Ces points sont lus dans les guides ci-dessus et déjà appliqués dans le
code actuel. Ne pas régresser vers les anciennes habitudes.

### 1. `cookies()` est asynchrone — toujours `await`

Guide 01 (`cookies.md`) :

> `cookies` is an **asynchronous** function … You must use `async/await`.
> In version 14 and earlier, `cookies` was a synchronous function.

Le projet l'applique déjà :

- `src/lib/session.ts` :

  ```ts
  import { cookies } from "next/headers";

  export const SESSION_COOKIE = "schoolapp_student";

  export async function getStudentId(): Promise<string | null> {
    const store = await cookies();
    return store.get(SESSION_COOKIE)?.value ?? null;
  }
  ```

- `src/app/actions.ts` (`loginAction` / `logoutAction`, dans un fichier
  `'use server'`) : `const store = await cookies();` puis
  `store.set(...)` / `store.delete(SESSION_COOKIE)`.

Règle : **lecture** possible dans un composant serveur ; **écriture**
(`.set` / `.delete`) uniquement dans une Server Function ou un Route
Handler, jamais pendant le rendu d'un composant serveur.

### 2. Cookie de session du projet

Posé à la connexion (`loginAction` dans `src/app/actions.ts`) :

```ts
store.set(SESSION_COOKIE, student.id, {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 8,
});
```

- `httpOnly: true` : pas d'accès depuis le JavaScript du navigateur.
- `sameSite: "lax"`, `path: "/"` : cookie envoyé sur tout le site.
- `secure` seulement en production (HTTPS).
- `maxAge` : 30 jours si « se souvenir de moi », sinon 8 heures.

La vérification de session se fait côté serveur via
`getCurrentStudent()` / `requireStudent()` (`src/lib/session.ts`) :
si pas d'étudiant connecté, redirection vers `/connexion`.
C'est le modèle « vérification dans les composants serveur / actions /
routes » du guide 02 (chapitres *Session Management*, *Authorization*,
*Creating a Data Access Layer*). Le projet n'utilise **pas** de JWT ni de
librairie d'auth : le cookie contient l'identifiant de l'étudiant, et
chaque action/route revérifie la session côté serveur.

### 3. Middleware est déprécié, remplacé par Proxy

Guides 07, 08 et 09 :

> You are using the `middleware` file convention, which is deprecated and
> has been renamed to `proxy`.
> Proxy always runs on the Node.js runtime, and you can't configure it to
> use a different runtime. Setting `runtime` in a Proxy file causes
> `next build` to fail.

Le projet n'a **ni** `middleware.ts` **ni** `proxy.ts` aujourd'hui :
la protection se fait dans chaque page/action/route via
`requireStudent()` / `getCurrentStudent()`. Si un lot futur a besoin
d'un filtre avant les routes (ex. en-têtes, redirection précoce), créer
`proxy.ts` avec `export function proxy()` — **ne pas** recréer un
`middleware.ts`, et **ne pas** mettre de `runtime` dans `proxy.ts`.
Vérifications « optimistes » seulement : la vraie autorisation reste
côté serveur dans la couche d'accès aux données (guide 02).

### 4. Routes serveur = fichiers `route.ts`

Guides 03 et 04 : un gestionnaire de requête par fichier `route.ts`
dans `app/`, méthodes `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`,
`OPTIONS`. Pas de `route.ts` au même niveau qu'un `page.ts`.
Les routes ne passent pas dans les layouts et ne font pas de navigation
côté client : lien avec `<a>`, pas `<Link>`, pour les télécharger.

Exemples actuels du projet :

| Route | Fichier | Rôle |
|-------|---------|------|
| `GET /api/notifications/unread` | `src/app/api/notifications/unread/route.ts` | Compteur de notifications non lues (401 si pas connecté) |
| `GET /api/documents/[id]/pdf` | `src/app/api/documents/[id]/pdf/route.ts` | PDF d'un document |
| `GET /api/convocations/[id]/pdf` | `src/app/api/convocations/[id]/pdf/route.ts` | PDF d'une convocation |
| `GET /api/sanctions/[id]/pdf` | `src/app/api/sanctions/[id]/pdf/route.ts` | PDF d'une sanction |

Chaque route revérifie la session (`getCurrentStudent()`) avant tout
accès aux données. Les routes `GET` ne sont pas mises en cache par
défaut ; pour cacher, utiliser les options de segment (`dynamic`, etc.)
du guide 04 — sauf si Cache Components est activé (guide 10).

### 5. Actions serveur = fichiers `'use server'`

Guides 05 et 06. Le projet a trois fichiers d'actions :

- `src/app/actions.ts` — connexion, justificatifs école, documents,
  notifications, annonces.
- `src/app/actions-lmd.ts` — dépôt de justificatif LMD uniquement
  (403 si le profil n'est pas `UNIVERSITE_LMD`).
- `src/features/choix-filiere/server/actions.ts` — choix de filière.

Règle du projet : chaque action commence par vérifier la session côté
serveur (`getCurrentStudent()`), puis valide les entrées, puis écrit.
Ne jamais faire confiance à un identifiant envoyé par le navigateur.

## Ce qui n'a pas pu être fait depuis le connecteur GitHub

Pour être clair, sans prétendre le contraire :

- `npm test` et `npm run build` **n'ont pas** été lancés dans
  l'environnement sans réseau côté visiteur. Ils doivent être lancés
  dans un environnement avec les dépendances installées (`npm install`
  depuis le lockfile), avant chaque commit.
- Le clonage du dépôt sans réseau a échoué : c'est normal, il faut un
  accès réseau pour cloner et pour installer les dépendances.
- Les tests actuels du dépôt (96 tests) et le build passent dans
  l'environnement où les dépendances sont installées ; ce dossier ne
  prouve pas qu'ils passent chez le visiteur. À vérifier chez lui,
  lot par lot.

## Checklist avant le premier commit de code

1. Lire les guides 01 → 06 ci-dessus (cookies, authentification,
   routes serveur, actions serveur).
2. Lire le guide 09 avant de créer le moindre fichier `proxy.ts`
   ou `middleware.ts`.
3. `npm install` (depuis le lockfile), puis vérifier l'accès à
   `node_modules/next/dist/docs/` pour les liens non copiés ici.
4. `npm run test` — attendu : 96/96 (voir `tests/`).
5. `npx tsc --noEmit` — attendu : 0 erreur.
6. `npm run build` — attendu : succès.
7. Faire **un seul lot**, montrer les fichiers changés, les tests et
   les captures si un écran change, puis attendre la validation avant
   de committer. Ne pas pousser sur `main` sans validation explicite.

## Mettre à jour ce dossier

Si la version de Next.js change dans `package.json`
(`"next": "^16.5.1"`), recoller les guides depuis le nouveau
`node_modules/next/dist/docs/` et mettre à jour la version en haut
de ce fichier. Ne pas recopier les guides de mémoire ou depuis un
site non officiel : seule la copie depuis le package installé fait foi.

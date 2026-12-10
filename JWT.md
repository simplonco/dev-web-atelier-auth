---
title: "Sécuriser les requêtes"
show_toc: true
parent: dev-web-atelier-auth
---

[revoir l'épisode précédent](HASHING-PASSWORD)

## Sécuriser les requêtes

Lors de l'interaction avec un serveur, garantir que les requêtes proviennent d'utilisateurs authentifiés et autorisés est une étape cruciale pour assurer la sécurité de votre application.

Dans le code de l'étape précédente (`starter-hash-password`), une vulnérabilité existe dans le fichier `server/src/modules/item/itemActions.ts` : la vérification de l'authentification se fonde sur la présence de `req.body.userId` :

```js
// Rappel : router.post("/api/items", itemActions.add);

const add: RequestHandler = async (req, res, next) => {
  // Autorisé uniquement si authentifié... mais est-ce vraiment le cas ?
  if (req.body.userId == null) {
    res.sendStatus(401);
    return;
  }

  // ...
};
```

Cette approche est vulnérable à des manipulations côté client.
La requête est envoyée par `client/src/pages/Home.tsx`, mais toute personne malveillante peut la modifier (ou en écrire une autre, depuis la console du navigateur ou un outil comme Postman) pour y injecter un ID de son choix :

```js
const response = await fetch(`${import.meta.env.VITE_API_URL}/api/items`, {
  method: "post",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    title: titleRef.current.value,
    userId: 42, // Le serveur pense que je suis le user 42
  }),
});
```

Pour renforcer la sécurité, nous adopterons une approche basée sur l'utilisation de JSON Web Tokens (JWT) côté serveur.
L'idée est de générer un jeton JWT côté serveur après l'authentification réussie d'un utilisateur, puis d'exiger ce jeton dans les en-têtes de toutes les requêtes ultérieures.

Arrêtez le projet en cours (`Ctrl + C`), puis passez au dossier [`starter-jwt`](https://github.com/simplonco/dev-web-atelier-auth/tree/main/starter-jwt) du dépôt, qui contient le code de cette étape. Copiez-y vos fichiers d'environnement (si vous êtes encore à la racine du dépôt après le `git diff` de l'étape précédente, remplacez `cd ../starter-jwt` par `cd starter-jwt`) :

```bash
cd ../starter-jwt
cp ../starter-hash-password/server/.env server/.env
cp ../starter-hash-password/client/.env client/.env
```

Le jeton sera signé avec la clé secrète `APP_SECRET` de `server/.env`. Remplacez la valeur d'exemple `YOUR_APP_SECRET_KEY` par une longue chaîne aléatoire, que vous pouvez générer avec :

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Installez les dépendances et relancez le projet. Pas besoin de migration : la structure de la base n'a pas changé, vos utilisateurs de l'étape précédente sont conservés.

```bash
npm install
npm run dev
```

Connectez-vous sur [http://localhost:3000/login](http://localhost:3000/login) avec le compte créé à l'étape précédente, ou avec `jdoe@mail.com` / `123456`.

En apparence, rien n'a changé… sauf une chose : essayez d'ajouter un item depuis la page d'accueil. Rien ne s'affiche ! Ouvrez les outils de développement du navigateur (`F12`, onglet Console ou Réseau) : le serveur a répondu `403 Forbidden`. C'est normal, l'ajout d'items est désormais réservé aux administrateurs. Nous verrons pourquoi, et comment devenir administrateur, dans la partie [Authentication & Authorization](#authentication--authorization).

Pour voir toutes les modifications par rapport à l'étape précédente, lancez ces commandes depuis la racine du dépôt :

```bash
cd ..
git diff --no-index starter-hash-password/server/src starter-jwt/server/src
git diff --no-index starter-hash-password/client/src starter-jwt/client/src
```

Nous allons regarder en détail quelques points en repartant du login.

## Login 2.0

Côté serveur, la modification que nous avons apportée est de générer un jeton JWT lors du processus de connexion, plutôt que de renvoyer simplement les informations de l'utilisateur.

Avant la modification dans `server/src/modules/auth/authActions.ts` :

```js
const login: RequestHandler = async (req, res, next) => {
  // ... (vérification de l'utilisateur et du mot de passe)

  res.json(userWithoutHashedPassword);

  // ...
};
```

Après la modification :

```js
import jwt from "jsonwebtoken";

const login: RequestHandler = async (req, res, next) => {
  // ... (vérification de l'utilisateur et du mot de passe)

  const myPayload: MyPayload = {
    sub: user.id.toString(),
    // MySQL renvoie is_admin sous forme de nombre (0 ou 1) : conversion en booléen
    isAdmin: Boolean(user.is_admin),
  };

  const token = await jwt.sign(
    myPayload,
    process.env.APP_SECRET as string,
    {
      expiresIn: "1h",
    },
  );

  res.json({
    token,
    user: userWithoutHashedPassword,
  });

  // ...
};
```

Avec cette modification, au lieu de simplement renvoyer les informations de l'utilisateur, le serveur génère un jeton JWT en utilisant une clé secrète (`APP_SECRET`) et les données pertinentes.
Dans cet exemple, l'identifiant de l'utilisateur et s'il est administrateur.
Le jeton est ensuite renvoyé au client avec les informations de l'utilisateur.

Vous pouvez ajuster les données incluses dans le jeton selon vos besoins, mais le but est de le garder minimaliste.
Il sera envoyé avec chaque requête, et doit être le plus léger possible.
Vous devez y intégrer le minimum d'informations qui seront utiles ensuite à votre serveur. Le contenu d'un JWT est signé, mais **pas chiffré** : n'y mettez jamais de donnée sensible (comme un mot de passe ou son haché).
{:.alert-warning}

Et le type `MyPayload` ? Nous y reviendrons un peu après (si vous êtes pressé, regardez `server/src/types/express/index.d.ts`… à vos risques et périls).

## Client 2.0

Côté client, la réponse du login (`{ token, user }`) est stockée dans un état `auth` (voir `client/src/App.tsx` et `client/src/pages/Login.tsx`), qui remplace l'état `user` de l'étape précédente.

Dans `client/src/pages/Home.tsx`, le jeton est envoyé dans l'en-tête `Authorization`, et le `userId` a disparu du body : c'est désormais le serveur qui identifie l'utilisateur, grâce au jeton.

```js
const response = await fetch(`${import.meta.env.VITE_API_URL}/api/items`, {
  method: "post",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${auth.token}`, // Inclusion du jeton JWT
  },
  body: JSON.stringify({
    title: titleRef.current.value,
    // Plus de userId : le serveur identifie l'utilisateur grâce au jeton
  }),
});
```

Avec cette mise à jour côté client, chaque requête est désormais accompagnée du jeton JWT, renforçant ainsi la sécurité du processus d'authentification.
Le jeton ne peut être modifié sans la clé secrète pour le signer : le client ne peut plus usurper une identité sans casser l'authenticité du jeton.

## Authentication & Authorization

Pour sécuriser vos routes et garantir que seuls les utilisateurs authentifiés et autorisés accèdent à certaines fonctionnalités, vous pouvez créer des middlewares d'authentification. Par exemple, pour protéger une seule route :

```js
// Importation des services d'authentification pour les opérations de sécurité
import authActions from "./modules/auth/authActions";

// ...

// Cette route est protégée
router.post("/api/items", authActions.verifyToken, itemActions.add);
```

Dans cet extrait, le middleware `verifyToken` est utilisé pour s'assurer que seuls les utilisateurs authentifiés peuvent faire une requête POST à la route `/api/items`.
Le middleware `verifyToken` est responsable de la vérification de l'authenticité et de la validité du jeton d'authentification.

Dans `server/src/modules/auth/authActions.ts` :

```js
const verifyToken: RequestHandler = (req, res, next) => {
  try {
    // Vérifier la présence de l'en-tête "Authorization" dans la requête
    const authorizationHeader = req.get("Authorization");

    if (authorizationHeader == null) {
      throw new Error("Authorization header is missing");
    }

    // Vérifier que l'en-tête a la forme "Bearer <token>"
    const [type, token] = authorizationHeader.split(" ");

    if (type !== "Bearer") {
      throw new Error("Authorization header has not the 'Bearer' type");
    }

    // Vérifier la validité du token (son authenticité et sa date d'expiration)
    // En cas de succès, le payload est extrait et décodé
    req.auth = jwt.verify(token, process.env.APP_SECRET as string) as MyPayload;

    next();
  } catch (err) {
    console.error(err);
    res.sendStatus(401);
  }
};
```

Ce middleware `verifyToken` vérifie la présence de l'en-tête d'autorisation dans la requête, valide le format du jeton, et s'assure de l'authenticité et de la validité du jeton à l'aide de la clé secrète (`APP_SECRET`).

Si le jeton est valide, le "payload" est extrait et décodé, puis attaché à l'objet de requête (`req.auth`) pour une utilisation ultérieure. Par exemple, dans `itemActions.add` (`server/src/modules/item/itemActions.ts`), qui est exécuté "après" (`next` en anglais) `authActions.verifyToken` :

```js
const add: RequestHandler = async (req, res, next) => {
  // Nous savons qu'un utilisateur est authentifié
  // Autorisé uniquement si administrateur
  if (!req.auth.isAdmin) {
    res.sendStatus(403);
    return;
  }

  // ...
};
```

Dans `itemActions.add`, l'objet `req.auth` (attaché par le middleware `verifyToken`) est utilisé pour autoriser uniquement les utilisateurs administrateurs à accéder à cette fonctionnalité. L'auteur de l'item n'est plus lu dans le body, mais dans le jeton : `user_id: Number.parseInt(req.auth.sub)`.

On distingue ainsi deux notions :

- **Authentification** (`401 Unauthorized`) : qui êtes-vous ? Sans jeton valide, `verifyToken` bloque la requête.
- **Autorisation** (`403 Forbidden`) : avez-vous le droit ? Avec un jeton valide mais sans être administrateur, `itemActions.add` refuse la requête.

C'est pourquoi l'ajout d'item échouait tout à l'heure : par défaut, les utilisateurs ne sont pas administrateurs. Pour le vérifier, passez votre compte administrateur dans la base de données (remplacez l'adresse par celle de votre compte) :

```sql
update user set is_admin = 1 where email = 'vous@mail.com';
```

Essayez à nouveau d'ajouter un item : toujours `403` ! Le statut administrateur est inscrit **dans le jeton**, au moment du login. Votre jeton actuel indique toujours `isAdmin: false`. Déconnectez-vous (Logout), reconnectez-vous pour obtenir un nouveau jeton, puis ajoutez un item : cette fois, ça fonctionne.

Notez que pour expliquer à TypeScript l'existence d'une clé `auth` sur `req`, nous avons dû l'expliciter dans un fichier de déclaration de type en surchargeant les types d'Express (à voir dans `server/src/types/express/index.d.ts`). Cette partie est imposée par le fonctionnement du système, et nous avons "simplement" suivi la contrainte (après quelques heures de recherches sur les forums et les documentations d'Express et de TypeScript).

## Mur d'authentification

Dans l'exemple de la partie précédente, le middleware `verifyToken` est utilisé sur une seule route.
Il existe un moyen simple de l'utiliser sur un ensemble de routes. C'est ce que fait le fichier `server/src/router.ts` de `starter-jwt` (extrait simplifié) :

```js
// Avant le mur
// Ces routes ne sont pas protégées
router.get("/api/items", itemActions.browse);
router.post("/api/login", authActions.login);
router.post("/api/users", authActions.hashPassword, userActions.add);

// Mur d'authentification
router.use(authActions.verifyToken);

// Après le mur
// Cette route est protégée
router.post("/api/items", itemActions.add);
```

Dans cet exemple, le middleware `verifyToken` est utilisé comme un "mur d'authentification".
Avant ce mur, les routes sont accessibles sans authentification.
Après le mur, les routes sont protégées et nécessitent une authentification valide.

L'ordre de déclaration est donc important : les routes de connexion (`/api/login`) et d'inscription (`/api/users` en POST) doivent rester **avant** le mur, sinon personne ne pourrait obtenir de jeton !
{:.alert-warning}

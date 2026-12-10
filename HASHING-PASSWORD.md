---
title: "La vie en clair"
show_toc: true
parent: dev-web-atelier-auth
---

[revoir l'épisode précédent](./)

## La vie en clair

Lorsque vous interagissez avec une application, celle-ci stocke souvent vos informations dans une base de données.
Parmi ces informations, les mots de passe jouent un rôle crucial pour sécuriser l'accès aux comptes utilisateur.

Jetez un coup d'œil à la table utilisateur (`user`), où les informations sont stockées de manière lisible. Connectez-vous à la base de l'atelier avec votre client MySQL habituel (MySQL Workbench, DBeaver, extension VS Code…) ou en ligne de commande, en remplaçant `DB_USER` et `DB_NAME` par les valeurs de votre `server/.env` :

```bash
mysql -u DB_USER -p DB_NAME
```

Puis exécutez :

```sql
select * from user;
```

Vous devriez obtenir un tableau semblable à celui-ci (avec, en plus, les comptes que vous avez créés) :

| id  | email         | password | is_admin |
| --- | ------------- | -------- | -------- |
| 1   | jdoe@mail.com | 123456   | 0        |

Ces informations comprennent l'identifiant (`id`), l'adresse e-mail (`email`), le mot de passe (`password`), et une indication du statut administrateur (`is_admin`). Cependant, stocker les mots de passe de cette manière n'est pas sûr.

Arrêtez le projet en cours (`Ctrl + C` dans le terminal), puis passez au dossier [`starter-hash-password`](https://github.com/simplonco/dev-web-atelier-auth/tree/main/starter-hash-password) du dépôt, qui contient le code de cette étape. Copiez-y vos fichiers d'environnement :

```bash
cd ../starter-hash-password
cp ../starter/server/.env server/.env
cp ../starter/client/.env client/.env
```

La migration (`npm run db:migrate`) supprime et recrée la base : tous les utilisateurs créés à l'étape précédente seront perdus. C'est voulu, car la structure de la table `user` change (la colonne `password` devient `hashed_password`).
{:.alert-warning}

Installez les dépendances, relancez la migration, puis le projet :

```bash
npm install
npm run db:migrate
npm run dev
```

Créez ensuite un nouvel utilisateur depuis la page [http://localhost:3000/register](http://localhost:3000/register), et vérifiez que vous pouvez vous connecter avec lui. Le compte de démonstration `jdoe@mail.com` (mot de passe `123456`) existe toujours.

Explorez à nouveau le contenu de la table `user`. Vous remarquerez que le mot de passe n'est plus stocké en texte brut, mais sous la forme d'un haché généré par Argon2. La table ressemble désormais à ceci (votre haché sera différent pour le compte que vous avez créé) :

| id  | email         | hashed_password                                                                                   | is_admin |
| --- | ------------- | ------------------------------------------------------------------------------------------------- | -------- |
| 1   | jdoe@mail.com | $argon2id$v=19$m=19456,t=2,p=1$XyhVb2zLCIYD8GXMWB3+Lg$3YTu0JmhtLpMKk+xSEhSO4LefX2oD8aD1hfTCr1hvio | 0        |
| 2   | vous@mail.com | $argon2id$v=19$m=19456,t=2,p=1$Y33wybGYubGZUCyU+4Zv2Q$+gK0pmru4l8AXWHzKgm2FxBFqf9uUAavkIl59QA3Z8g | 0        |

Cette transformation offre une sécurité renforcée en empêchant la récupération facile des mots de passe originaux, même en cas d'accès non autorisé à la base de données.
Dans la prochaine section, nous explorerons plus en détail la structure des hachés de mots de passe générés avec Argon2.

## Hacher les mots de passe

Dans la nouvelle configuration, vous avez probablement remarqué le changement dans la manière dont les mots de passe sont stockés dans la base de données.
Auparavant, ils étaient stockés en texte brut, mais maintenant, ils sont hachés à l'aide de l'algorithme Argon2.

### Qu'est-ce que le hachage de mot de passe ?

Le hachage de mot de passe est une technique de sécurité essentielle pour protéger les informations sensibles, telles que les mots de passe, stockées dans une base de données.
Plutôt que de stocker les mots de passe en texte brut, on utilise des fonctions de hachage pour les transformer en chaînes de caractères apparemment aléatoires, appelées hachés.

Contrairement à l'encodage ou au cryptage, le hachage est une opération à sens unique :

| Opération | Opération inverse |
| --------- | ----------------- |
| encoder   | décoder           |
| crypter   | décrypter         |
| hacher    | ~~déhacher~~      |

### Avantages du hachage de mot de passe :

- Sécurité améliorée : En cas d'accès non autorisé à la base de données, les attaquants ne peuvent pas récupérer les mots de passe d'origine car seuls les hachés sont stockés.
- Protection contre les attaques par force brute : Les fonctions de hachage, en particulier celles comme Argon2, sont conçues pour ralentir les attaques par force brute en rendant le processus de hachage intensif en ressources.
- Confidentialité accrue : Même les administrateurs du système ne peuvent pas connaître les mots de passe réels des utilisateurs, renforçant ainsi la confidentialité.

### Structure d'un mot de passe haché avec Argon2

Un mot de passe haché avec Argon2 est structuré comme suit :

```
$argon2id$v=19$m=19456,t=2,p=1$XyhVb2zLCIYD8GXMWB3+Lg$3YTu0JmhtLpMKk+xSEhSO4LefX2oD8aD1hfTCr1hvio
```

- `argon2id` : Indique l'utilisation de l'algorithme Argon2 avec la variante `id`.
- `v=19` : Version du format de hachage.
- `m=19456,t=2,p=1` : Paramètres de coût, indiquant la mémoire (en kilooctets), le temps et le parallélisme utilisés lors du hachage.
- `XyhVb2zLCIYD8GXMWB3+Lg` : Sel (une "perturbation") généré de manière aléatoire.
- `3YTu0JmhtLpMKk+xSEhSO4LefX2oD8aD1hfTCr1hvio` : Haché proprement dit.

Il est important de noter que comprendre tous les détails de cette structure n'est pas nécessaire pour les utilisateurs réguliers. Cependant, la présence de ces informations dans le haché permet de générer un haché avec la même configuration. Cette propriété est cruciale lors de la vérification des mots de passe pendant le processus d'authentification.

Grâce au sel aléatoire, deux utilisateurs ayant le même mot de passe n'auront pas le même haché.

Lorsque vous vous connectez avec votre mot de passe, le système utilise ces détails pour recréer le même haché et le compare à celui stocké en base de données. Si les hachés correspondent, cela signifie que le mot de passe fourni est correct, tout en évitant de stocker le mot de passe réel. C'est une pratique essentielle pour assurer la sécurité des mots de passe des utilisateurs.

## Comment ça se code ?

Pour voir toutes les modifications liées au hachage des mots de passe par rapport au code de départ, lancez ces commandes depuis la racine du dépôt (`dev-web-atelier-auth`, le dossier parent de `starter-hash-password`) :

```bash
cd ..
git diff --no-index starter/server starter-hash-password/server
```

Le côté client n'a pas changé : seul le serveur (et le schéma de la base, dans `server/database/schema.sql`) a évolué.

Voici un aperçu des principales modifications.

### Modifications sur la création d'utilisateurs

- Middleware de hachage :

  - Un nouveau middleware, appelé `hashPassword`, a été ajouté dans `server/src/modules/auth/authActions.ts`.
  - Ce middleware utilise la bibliothèque `argon2` pour hacher le mot de passe fourni lors de la création d'un nouvel utilisateur.
  - Le mot de passe haché est ensuite stocké dans la requête à la place du mot de passe en texte brut.

```js
const hashPassword: RequestHandler = async (req, res, next) => {
  try {
    // Extraction du mot de passe de la requête
    const { password } = req.body;

    // Hachage du mot de passe avec les options spécifiées
    const hashedPassword = await argon2.hash(password, hashingOptions);

    // Remplacement du mot de passe non haché par le mot de passe haché dans la requête
    req.body.hashed_password = hashedPassword;

    // Oubli du mot de passe non haché de la requête : il restera un secret même pour notre code dans les autres actions
    req.body.password = undefined;

    next();
  } catch (err) {
    next(err);
  }
};
```

- Utilisation du middleware :

  - Ce middleware est utilisé dans le fichier des routes (`server/src/router.ts`).
  - Lorsqu'un nouvel utilisateur est enregistré, le middleware est appelé pour hacher le mot de passe avant de le stocker en base de données.

```js
router.post("/api/users", authActions.hashPassword, userActions.add);
```

### Modifications sur la connexion

- Récupération de l'utilisateur :

  - La méthode `readByEmail` du repository a été renommée `readByEmailWithPassword` : son nom rappelle qu'elle renvoie le haché, qui ne doit jamais être envoyé au client.

- Vérification du mot de passe :

  - Lorsqu'un utilisateur tente de se connecter, le mot de passe fourni est comparé au mot de passe haché stocké en base de données.
  - La bibliothèque `argon2` est utilisée pour effectuer cette comparaison de manière sécurisée.

```js
const verified = await argon2.verify(user.hashed_password, req.body.password);
```

- Gestion des erreurs :

  - Si l'utilisateur n'existe pas ou si le mot de passe est incorrect, le serveur répond avec le statut `422`. Sinon, il renvoie l'utilisateur… sans son haché.

```js
if (verified) {
  // Respond with the user in JSON format (but without the hashed password)
  const { hashed_password, ...userWithoutHashedPassword } = user;

  res.json(userWithoutHashedPassword);
} else {
  res.sendStatus(422);
}
```

## Next

Ces modifications apportent une couche supplémentaire de sécurité en adoptant le hachage de mots de passe avec l'algorithme Argon2.

Cependant, la sécurité ne s'arrête pas là.
Dans la prochaine étape passionnante, nous explorerons la sécurisation du processus de connexion en utilisant JSON Web Tokens (JWT).

[GO 🚀](JWT)

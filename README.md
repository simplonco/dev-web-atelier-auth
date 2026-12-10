---
title: "Atelier : Auth"
description: "Développer une authentification sécurisée"
show_toc: true
---

## Vers l'infini et au-delà

Dans cet atelier sur l'authentification (auth), plongez dans l'architecture d'une application web existante. Explorez la création de compte utilisateur et la requête de connexion en utilisant comme grille de lecture le schéma ci-dessous, illustrant l'interaction entre le client (React et fetch), le serveur web (Express et un client de base de données), le serveur de base de données.

![Architecture Web](assets/web.png)
{:.text-center}

Clonez ce dépôt : le code de départ se trouve dans le dossier [`starter`](https://github.com/simplonco/dev-web-atelier-auth/tree/main/starter).
{:.alert-info}

```bash
git clone https://github.com/simplonco/dev-web-atelier-auth.git
cd dev-web-atelier-auth/starter
```

Toutes les commandes de cet atelier se lancent à la racine du dossier de l'étape en cours (ici `starter`), jamais dans `client` ou `server`.
{:.alert-info}

Créez les fichiers d'environnement à partir des modèles fournis :

```bash
cp server/.env.sample server/.env
cp client/.env.sample client/.env
```

Dans `server/.env`, renseignez `DB_USER`, `DB_PASSWORD` et `DB_NAME` avec les informations de votre serveur MySQL (qui doit être démarré). Choisissez un nom de base dédié à l'atelier, par exemple `atelier_auth` : la migration supprime puis recrée cette base, l'utilisateur MySQL doit donc avoir le droit de créer des bases.

Installez les dépendances, créez la base de données, puis lancez le projet :

```bash
npm install
npm run db:migrate
npm run dev
```

Les pages [http://localhost:3000/register](http://localhost:3000/register) et [http://localhost:3000/login](http://localhost:3000/login) devraient être fonctionnelles : le client tourne sur le port `3000`, le serveur (API) sur le port `3310`.
Testez-les en créant un compte utilisateur, puis en vous connectant. Un compte de démonstration existe déjà : `jdoe@mail.com`, mot de passe `123456`.

## Créer un compte utilisateur

![Architecture Web](assets/web.png)
{:.text-center}

Dans cette première partie, explorez la création de compte utilisateur.
Consultez le schéma ci-dessus, représentant l'architecture de l'application web. Remplissez la grille ci-dessous en indiquant les éléments clés pour chaque étape du schéma.

| Étape           | Réponse |
| --------------- | ------- |
| Composant React |         |
| body du fetch   |         |
| Action          |         |
| Repository      |         |

<details markdown=block>
<summary markdown=span>
La solution ?
</summary>

| Étape           | Réponse                                            |
| --------------- | -------------------------------------------------- |
| Composant React | client/src/pages/Register.tsx                      |
| body du fetch   | { email, password }                                |
| Action          | server/src/modules/user/userActions.ts             |
| Repository      | server/src/modules/user/userRepository.ts (create) |

</details>

## Se connecter

![Architecture Web](assets/web.png)
{:.text-center}

Dans cette seconde partie, concentrez-vous sur la requête de connexion.
Utilisez le schéma ci-dessus comme référence et remplissez la grille ci-dessous en identifiant les éléments associés à chaque étape.

| Étape           | Réponse |
| --------------- | ------- |
| Composant React |         |
| body du fetch   |         |
| Action          |         |
| Repository      |         |

<details markdown=block>
<summary markdown=span>
La solution ?
</summary>

| Étape           | Réponse                                                 |
| --------------- | ------------------------------------------------------- |
| Composant React | client/src/pages/Login.tsx                              |
| body du fetch   | { email, password }                                     |
| Action          | server/src/modules/auth/authActions.ts                  |
| Repository      | server/src/modules/user/userRepository.ts (readByEmail) |

</details>

## Sécurité

Si cette version du login est fonctionnelle, elle n'est pas du tout sécurisée.

Plusieurs étapes clés sont importantes à mettre en place. Première étape : [hacher les mots de passe](HASHING-PASSWORD).

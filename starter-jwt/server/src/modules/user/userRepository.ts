import databaseClient from "../../../database/client";

import type { Result, Rows } from "../../../database/client";

type User = {
  id: number;
  email: string;
  hashed_password: string;
  is_admin: boolean;
};

// Un utilisateur tel qu'il peut être envoyé au client : sans son mot de passe haché
type PublicUser = Omit<User, "hashed_password">;

// Colonnes "publiques" de la table user.
// On évite volontairement "select *" : sinon le haché du mot de passe serait renvoyé
// par les routes GET /api/users et GET /api/users/:id, donc visible par n'importe qui.
// Même haché, un mot de passe ne doit jamais quitter le serveur : un attaquant pourrait
// tenter de le retrouver hors ligne (attaque par dictionnaire), sans limite d'essais.
const publicColumns = "id, email, is_admin";

class UserRepository {
  // The C of CRUD - Create operation

  async create(user: Omit<User, "id" | "is_admin">) {
    // Execute the SQL INSERT query to add a new user to the "user" table
    const [result] = await databaseClient.query<Result>(
      "insert into user (email, hashed_password) values (?, ?)",
      [user.email, user.hashed_password],
    );

    // Return the ID of the newly inserted user
    return result.insertId;
  }

  // The Rs of CRUD - Read operations

  async read(id: number) {
    // Execute the SQL SELECT query to retrieve a specific user by its ID
    // (sans le mot de passe haché : voir publicColumns plus haut)
    const [rows] = await databaseClient.query<Rows>(
      `select ${publicColumns} from user where id = ?`,
      [id],
    );

    // Return the first row of the result, which represents the user
    return rows[0] as PublicUser;
  }

  // Seule méthode qui renvoie le mot de passe haché : elle est réservée au login
  // (authActions.login), qui en a besoin pour vérifier le mot de passe avec argon2.
  // Son nom le rappelle, pour éviter de l'utiliser ailleurs par erreur.
  async readByEmailWithPassword(email: string) {
    // Execute the SQL SELECT query to retrieve a specific user by its email
    const [rows] = await databaseClient.query<Rows>(
      "select * from user where email = ?",
      [email],
    );

    // Return the first row of the result, which represents the user
    return rows[0] as User;
  }

  async readAll() {
    // Execute the SQL SELECT query to retrieve all users from the "user" table
    // (sans les mots de passe hachés : voir publicColumns plus haut)
    const [rows] = await databaseClient.query<Rows>(
      `select ${publicColumns} from user`,
    );

    // Return the array of users
    return rows as PublicUser[];
  }

  // The U of CRUD - Update operation
  // TODO: Implement the update operation to modify an existing user

  // async update(user: User) {
  //   ...
  // }

  // The D of CRUD - Delete operation
  // TODO: Implement the delete operation to remove an user by its ID

  // async delete(id: number) {
  //   ...
  // }
}

export default new UserRepository();

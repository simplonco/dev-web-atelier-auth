import argon2 from "argon2";

import AbstractSeeder from "./AbstractSeeder";

// Mot de passe commun à tous les utilisateurs générés, pour pouvoir se connecter avec.
// À réserver aux données de test : jamais de mot de passe connu en production !
const seedPassword = "123456";

// Mêmes options de hachage que le middleware hashPassword (server/src/modules/auth/authActions.ts) :
// le login vérifie les mots de passe avec argon2.verify, il faut donc les stocker hachés.
const hashingOptions = {
  type: argon2.argon2id,
  memoryCost: 19 * 2 ** 10 /* 19 Mio en kio (19 * 1024 kio) */,
  timeCost: 2,
  parallelism: 1,
};

class UserSeeder extends AbstractSeeder {
  constructor() {
    // Call the constructor of the parent class (AbstractSeeder) with appropriate options
    super({ table: "user", truncate: true });
  }

  // The run method - Populate the 'user' table with fake data
  // La méthode est asynchrone car le hachage (argon2.hash) l'est :
  // bin/seed.ts attend (await) la fin de run() avant de lancer les seeders suivants.

  async run() {
    // Generate and insert fake data into the 'user' table
    for (let i = 0; i < 10; i += 1) {
      // Generate fake user data
      const fakeUser = {
        email: this.faker.internet.email(), // Generate a fake email using faker library
        // La colonne "password" n'existe plus : on stocke le mot de passe haché.
        // Chaque appel à argon2.hash tire un sel aléatoire différent : les 10 hachés
        // seront tous différents, alors que le mot de passe est le même pour tous.
        hashed_password: await argon2.hash(seedPassword, hashingOptions),
        refName: `user_${i}`, // Create a reference name for the user
      };

      // Insert the fakeUser data into the 'user' table
      this.insert(fakeUser); // insert into user(email, hashed_password) values (?, ?)
    }
  }
}

// Export the UserSeeder class
export default UserSeeder;

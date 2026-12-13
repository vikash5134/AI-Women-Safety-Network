// JS knexfile wrapper — used by knex CLI for migrations/seeds
// The actual config lives in src/db/knexfile.ts but knex CLI can't run TS directly.
require('dotenv').config();

/** @type {import('knex').Knex.Config} */
module.exports = {
  development: {
    client: 'pg',
    connection: process.env.DATABASE_URL,
    migrations: {
      directory: './src/db/migrations',
      // Use tsx loader so knex CLI can load TypeScript migration files
      loadExtensions: ['.ts'],
    },
    seeds: {
      directory: './src/db/seeds',
      loadExtensions: ['.ts'],
    },
  },
  production: {
    client: 'pg',
    connection: {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    },
    migrations: {
      directory: './src/db/migrations',
      loadExtensions: ['.ts'],
    },
    seeds: {
      directory: './src/db/seeds',
      loadExtensions: ['.ts'],
    },
    pool: { min: 2, max: 10 },
  },
};

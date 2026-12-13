import knex from 'knex';
import path from 'path';
import 'dotenv/config';

const useSQLite = !process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith('sqlite');

const db = knex(
  useSQLite
    ? {
        client: 'better-sqlite3',
        connection: {
          filename: path.join(process.cwd(), 'dev.sqlite3'),
        },
        useNullAsDefault: true,
        migrations: {
          directory: path.join(__dirname, 'migrations'),
          extension: 'ts',
        },
        seeds: {
          directory: path.join(__dirname, 'seeds'),
          extension: 'ts',
        },
      }
    : {
        client: 'pg',
        connection: process.env.DATABASE_URL,
        pool: { min: 2, max: 10 },
        migrations: {
          directory: path.join(__dirname, 'migrations'),
          extension: 'ts',
        },
        seeds: {
          directory: path.join(__dirname, 'seeds'),
          extension: 'ts',
        },
      }
);

export const isSQLite = useSQLite;
export default db;

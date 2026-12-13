import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  const isSQLite = knex.client.config.client === 'better-sqlite3';

  await knex.schema.createTable('users', (t) => {
    // SQLite: use text UUID generated in app layer; PG: gen_random_uuid()
    t.string('id', 36).primary();
    t.string('phone', 20).unique().nullable();
    t.string('email', 255).unique().nullable();
    t.string('password_hash', 255).nullable();
    t.string('display_name', 100).notNullable();
    t.text('avatar_url').nullable();
    t.string('otp_secret', 64).nullable();
    t.boolean('is_verified').defaultTo(false);
    t.timestamps(true, true);
  });

  await knex.schema.createTable('user_privacy', (t) => {
    t.string('user_id', 36).primary().references('id').inTable('users').onDelete('CASCADE');
    t.integer('location_retention').defaultTo(30);
    t.boolean('audio_analysis_on').defaultTo(false);
    t.boolean('anonymous_reports').defaultTo(true);
    t.boolean('data_sharing_consent').defaultTo(false);
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('user_privacy');
  await knex.schema.dropTableIfExists('users');
}

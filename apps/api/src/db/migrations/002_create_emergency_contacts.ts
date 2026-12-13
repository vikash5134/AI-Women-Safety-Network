import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('emergency_contacts', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 100).notNullable();
    t.string('phone', 20).nullable();
    t.string('email', 255).nullable();
    t.boolean('notify_sms').defaultTo(true);
    t.boolean('notify_email').defaultTo(true);
    t.boolean('notify_push').defaultTo(false);
    t.text('push_token').nullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('emergency_contacts');
}

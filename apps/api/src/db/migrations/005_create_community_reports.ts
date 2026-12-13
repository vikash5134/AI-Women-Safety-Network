import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('incident_reports', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('type', 40).notNullable();
    t.text('description').nullable();
    t.double('lat').notNullable();
    t.double('lng').notNullable();
    t.text('photo_url').nullable();
    t.integer('upvotes').defaultTo(0);
    t.integer('flags').defaultTo(0);
    t.string('status', 20).defaultTo('active');
    t.timestamp('reported_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('report_votes', (t) => {
    t.string('report_id', 36).notNullable().references('id').inTable('incident_reports').onDelete('CASCADE');
    t.string('user_id', 36).notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('vote_type', 10).notNullable();
    t.primary(['report_id', 'user_id']);
  });

  await knex.schema.createTable('fake_call_configs', (t) => {
    t.string('user_id', 36).primary().references('id').inTable('users').onDelete('CASCADE');
    t.string('caller_name', 100).defaultTo('Mom');
    t.text('caller_photo').nullable();
    t.integer('delay_seconds').defaultTo(0);
    t.string('audio_clip', 50).defaultTo('default');
  });

  await knex.schema.createTable('chat_sessions', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.timestamp('started_at').defaultTo(knex.fn.now());
    t.timestamp('ended_at').nullable();
  });

  await knex.schema.createTable('chat_messages', (t) => {
    t.increments('id');
    t.string('session_id', 36).notNullable().references('id').inTable('chat_sessions').onDelete('CASCADE');
    t.string('role', 10).notNullable();
    t.text('content').notNullable();
    t.string('intent', 40).nullable();
    t.timestamp('sent_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('chat_messages');
  await knex.schema.dropTableIfExists('chat_sessions');
  await knex.schema.dropTableIfExists('fake_call_configs');
  await knex.schema.dropTableIfExists('report_votes');
  await knex.schema.dropTableIfExists('incident_reports');
}

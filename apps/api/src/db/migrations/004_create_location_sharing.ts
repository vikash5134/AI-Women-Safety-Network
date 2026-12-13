import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('location_shares', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('share_token', 64).unique().notNullable();
    t.timestamp('expires_at').notNullable();
    t.double('destination_lat').nullable();
    t.double('destination_lng').nullable();
    t.string('destination_label', 200).nullable();
    t.text('route_polyline').nullable();
    t.string('status', 20).defaultTo('active');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('location_pings', (t) => {
    t.increments('id');
    t.string('share_id', 36).notNullable().references('id').inTable('location_shares').onDelete('CASCADE');
    t.double('lat').notNullable();
    t.double('lng').notNullable();
    t.float('accuracy_m').nullable();
    t.timestamp('recorded_at').notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('location_pings');
  await knex.schema.dropTableIfExists('location_shares');
}

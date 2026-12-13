import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Audit log
  await knex.schema.createTable('audit_logs', (t) => {
    t.increments('id');
    t.string('user_id', 36).nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('action', 60).notNullable();
    t.string('resource', 40).nullable();
    t.string('resource_id', 36).nullable();
    t.text('metadata').defaultTo('{}');   // JSON as text for SQLite compat
    t.string('ip_address', 45).nullable();
    t.string('user_agent', 255).nullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  // Indexes — SQLite supports these fine
  await knex.schema.table('sos_events', (t) => {
    t.index(['user_id', 'status'], 'idx_sos_user_status');
  });
  await knex.schema.table('incident_reports', (t) => {
    t.index(['type', 'status'], 'idx_reports_type_status');
  });
  await knex.schema.table('emergency_contacts', (t) => {
    t.index(['user_id'], 'idx_contacts_user');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('audit_logs');
}

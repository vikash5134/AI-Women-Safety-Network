import type { Knex } from 'knex';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

export async function seed(knex: Knex): Promise<void> {
  // ─── Wipe in FK-safe order ────────────────────────────────
  await knex('chat_messages').del();
  await knex('chat_sessions').del();
  await knex('report_votes').del();
  await knex('incident_reports').del();
  await knex('fake_call_configs').del();
  await knex('sos_location_pings').del();
  await knex('sos_events').del();
  await knex('location_pings').del();
  await knex('location_shares').del();
  await knex('emergency_contacts').del();
  await knex('user_privacy').del();
  await knex('users').del();

  const userId = '11111111-1111-1111-1111-111111111111';
  const passwordHash = await bcrypt.hash('Demo@1234', 12);

  // ─── Demo user ────────────────────────────────────────────
  await knex('users').insert({
    id: userId,
    display_name: 'Priya Sharma',
    email: 'priya@demo.com',
    phone: '+919876543210',
    password_hash: passwordHash,
    is_verified: true,
  });

  await knex('user_privacy').insert({ user_id: userId });
  await knex('fake_call_configs').insert({ user_id: userId, caller_name: 'Mom' });

  // ─── Emergency contacts ───────────────────────────────────
  await knex('emergency_contacts').insert([
    {
      id: '22222222-2222-2222-2222-222222222222',
      user_id: userId,
      name: 'Anjali (Sister)',
      phone: '+919876543211',
      email: 'anjali@demo.com',
      notify_sms: true,
      notify_email: true,
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      user_id: userId,
      name: 'Ravi (Brother)',
      phone: '+919876543212',
      email: 'ravi@demo.com',
      notify_sms: true,
      notify_email: false,
    },
  ]);

  // ─── Sample incident reports (New Delhi area) ─────────────
  await knex('incident_reports').insert([
    { id: uuid(), user_id: userId,  type: 'harassment',   description: 'Street harassment near metro station at night', lat: 28.6329, lng: 77.2195, upvotes: 7,  status: 'verified' },
    { id: uuid(), user_id: null,    type: 'poor_lighting', description: 'No street lights on this lane after 8pm',        lat: 28.6280, lng: 77.2150, upvotes: 3,  status: 'active'   },
    { id: uuid(), user_id: userId,  type: 'suspicious',   description: 'Group following women from bus stop',            lat: 28.6350, lng: 77.2250, upvotes: 12, status: 'verified' },
    { id: uuid(), user_id: null,    type: 'poor_lighting', description: 'Broken streetlights on this road',               lat: 28.6200, lng: 77.2100, upvotes: 1,  status: 'active'   },
    { id: uuid(), user_id: userId,  type: 'other',        description: 'No CCTV coverage in this area',                  lat: 28.6400, lng: 77.2300, upvotes: 5,  status: 'verified' },
  ]);

  console.log('');
  console.log('✅  Seed complete');
  console.log('    Email   : priya@demo.com');
  console.log('    Password: Demo@1234');
  console.log('');
}

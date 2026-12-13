import db from '../db/connection';
import { sendSosAlert } from './sms.service';
import { sendSosEmail } from './email.service';
import { logger } from '../utils/logger';

interface AlertResult {
  contact_id: string;
  channel: string;
  sent_at: string;
  status: 'sent' | 'failed';
  error?: string;
}

export async function dispatchSosAlerts(
  sosId: string,
  userId: string,
  lat: number,
  lng: number,
  trackingUrl: string
): Promise<AlertResult[]> {
  const user = await db('users').where({ id: userId }).first();
  const contacts = await db('emergency_contacts').where({ user_id: userId });

  if (!contacts.length) {
    logger.warn(`SOS triggered but user ${userId} has no emergency contacts`);
    return [];
  }

  const results: AlertResult[] = [];

  for (const contact of contacts) {
    // ─── SMS ──────────────────────────────────────────────
    if (contact.notify_sms && contact.phone) {
      try {
        await sendSosAlert(contact.phone, user.display_name, lat, lng, trackingUrl);
        results.push({
          contact_id: contact.id,
          channel: 'sms',
          sent_at: new Date().toISOString(),
          status: 'sent',
        });
      } catch (err: any) {
        logger.error(`SMS alert failed for contact ${contact.id}: ${err.message}`);
        results.push({
          contact_id: contact.id,
          channel: 'sms',
          sent_at: new Date().toISOString(),
          status: 'failed',
          error: err.message,
        });
      }
    }

    // ─── Email ────────────────────────────────────────────
    if (contact.notify_email && contact.email) {
      try {
        await sendSosEmail(
          contact.email,
          contact.name,
          user.display_name,
          lat,
          lng,
          trackingUrl
        );
        results.push({
          contact_id: contact.id,
          channel: 'email',
          sent_at: new Date().toISOString(),
          status: 'sent',
        });
      } catch (err: any) {
        logger.error(`Email alert failed for contact ${contact.id}: ${err.message}`);
        results.push({
          contact_id: contact.id,
          channel: 'email',
          sent_at: new Date().toISOString(),
          status: 'failed',
          error: err.message,
        });
      }
    }
  }

  // Update alert log in DB
  await db('sos_events')
    .where({ id: sosId })
    .update({ alert_log: JSON.stringify(results) });

  return results;
}

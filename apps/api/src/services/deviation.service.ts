import db from '../db/connection';
import { getDistanceFromLatLonInM } from '../utils/geo';
import { sendDeviationAlert } from './sms.service';
import { getIO } from '../socket';
import { logger } from '../utils/logger';

// Store session deviation states in memory
const deviatedSessions = new Map<string, { firstDeviatedAt: Date; alertSent: boolean }>();

export function startDeviationWorker() {
  logger.info('Starting Route Deviation background worker (15s interval)');
  
  setInterval(async () => {
    try {
      const activeShares = await db('location_shares').where({ status: 'active' });

      for (const share of activeShares) {
        // Auto-expire check
        if (new Date() > new Date(share.expires_at)) {
          await db('location_shares').where({ id: share.id }).update({ status: 'expired' });
          try {
            getIO().of('/location').to(`track:${share.share_token}`).emit('share:ended');
            getIO().of('/sos').to(`track:${share.share_token}`).emit('share:ended');
          } catch {}
          deviatedSessions.delete(share.id);
          continue;
        }

        // Get latest user location ping
        const latestPing = await db('location_pings')
          .where({ share_id: share.id })
          .orderBy('recorded_at', 'desc')
          .first();

        if (!latestPing) continue;

        // Check if ping is stale (older than 5 minutes)
        const pingTime = new Date(latestPing.recorded_at).getTime();
        if (Date.now() - pingTime > 5 * 60 * 1000) continue;

        if (share.route_polyline) {
          let polyline: Array<[number, number]>;
          try {
            polyline = JSON.parse(share.route_polyline);
          } catch (e) {
            logger.error(`Failed to parse route_polyline for share ${share.id}:`, e);
            continue;
          }

          if (!Array.isArray(polyline) || polyline.length === 0) continue;

          const distanceM = getDistanceToPolyline(latestPing.lat, latestPing.lng, polyline);

          // Threshold check: 200m to trigger deviation
          if (distanceM > 200) {
            const state = deviatedSessions.get(share.id);

            if (!state) {
              // Mark first deviation timestamp
              deviatedSessions.set(share.id, { firstDeviatedAt: new Date(), alertSent: false });
              logger.info(`Share ${share.id}: User deviated by ${Math.round(distanceM)}m. Starting 60s countdown.`);
            } else {
              const elapsedSeconds = (Date.now() - state.firstDeviatedAt.getTime()) / 1000;
              
              // If deviated for more than 60s and alert not sent yet
              if (elapsedSeconds >= 60 && !state.alertSent) {
                state.alertSent = true;
                deviatedSessions.set(share.id, state);

                const user = await db('users').where({ id: share.user_id }).first();
                const contacts = await db('emergency_contacts').where({ user_id: share.user_id });

                logger.warn(`🚨 ROUTE DEVIATION ALERT: User ${user.display_name} has been off-route for ${Math.round(elapsedSeconds)}s (${Math.round(distanceM)}m)`);

                // Send alerts to emergency contacts
                for (const contact of contacts) {
                  if (contact.notify_sms && contact.phone) {
                    try {
                      await sendDeviationAlert(contact.phone, user.display_name, latestPing.lat, latestPing.lng);
                    } catch (err: any) {
                      logger.error(`Failed to send deviation SMS to ${contact.name}: ${err.message}`);
                    }
                  }
                }

                // Emit real-time Socket.IO alert
                try {
                  const payload = {
                    share_id: share.id,
                    user_name: user.display_name,
                    lat: latestPing.lat,
                    lng: latestPing.lng,
                    distance_m: Math.round(distanceM),
                    deviated_seconds: Math.round(elapsedSeconds),
                  };
                  getIO().of('/sos').to(`track:${share.share_token}`).emit('share:deviation', payload);
                  getIO().of('/location').to(`track:${share.share_token}`).emit('share:deviation', payload);
                } catch (socketErr) {
                  logger.warn('Socket deviation emit failed:', socketErr);
                }
              }
            }
          } 
          // Return threshold: 100m to mark back on route
          else if (distanceM <= 100) {
            const state = deviatedSessions.get(share.id);
            if (state) {
              if (state.alertSent) {
                const user = await db('users').where({ id: share.user_id }).first();
                logger.info(`✨ User ${user.display_name} is back on route.`);

                // Notify contacts (mock log / SMS)
                const contacts = await db('emergency_contacts').where({ user_id: share.user_id });
                for (const contact of contacts) {
                  if (contact.notify_sms && contact.phone) {
                    const msg = `✨ UPDATE: ${user.display_name} is back on the expected route.`;
                    if (process.env.TWILIO_MOCK === 'true') {
                      logger.info(`[MOCK SMS] On-Route Update → ${contact.phone}: ${msg}`);
                    }
                  }
                }

                // Emit Socket.IO back on route event
                try {
                  getIO().of('/sos').to(`track:${share.share_token}`).emit('share:on_route', { share_id: share.id });
                  getIO().of('/location').to(`track:${share.share_token}`).emit('share:on_route', { share_id: share.id });
                } catch {}
              }
              deviatedSessions.delete(share.id);
            }
          }
        }
      }
    } catch (err: any) {
      logger.error('Error in deviation background worker:', err.message);
    }
  }, 15000);
}

// ─── Distance Helpers ─────────────────────────────────────────

function getDistanceToPolyline(lat: number, lng: number, polyline: Array<[number, number]>): number {
  if (polyline.length === 0) return Infinity;
  if (polyline.length === 1) return getDistanceFromLatLonInM(lat, lng, polyline[0][0], polyline[0][1]);

  let minDistance = Infinity;

  for (let i = 0; i < polyline.length - 1; i++) {
    const p1 = polyline[i];
    const p2 = polyline[i + 1];

    const dist = getDistanceToSegment(lat, lng, p1[0], p1[1], p2[0], p2[1]);
    if (dist < minDistance) {
      minDistance = dist;
    }
  }

  return minDistance;
}

function getDistanceToSegment(y: number, x: number, y1: number, x1: number, y2: number, x2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;

  if (len2 === 0) {
    return getDistanceFromLatLonInM(y, x, y1, x1);
  }

  // Projection parameter normalized between 0 and 1
  let t = ((x - x1) * dx + (y - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));

  const projX = x1 + t * dx;
  const projY = y1 + t * dy;

  return getDistanceFromLatLonInM(y, x, projY, projX);
}

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';
import { getIO } from '../socket';
import { sendSosAlert } from '../services/sms.service';
import { logger } from '../utils/logger';

export async function startShare(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { duration_minutes = 30, contact_ids = [], destination, route_polyline } = req.body;
    const userId = req.user!.userId;
    const shareToken = uuidv4().replace(/-/g, '');
    const expiresAt = new Date(Date.now() + duration_minutes * 60 * 1000);

    const shareId = uuidv4();
    await db('location_shares').insert({
      id: shareId,
      user_id: userId,
      share_token: shareToken,
      expires_at: expiresAt,
      destination_lat: destination?.lat,
      destination_lng: destination?.lng,
      destination_label: destination?.label,
      route_polyline: route_polyline ? JSON.stringify(route_polyline) : null,
    });
    const share = await db('location_shares').where({ id: shareId }).first();

    const trackingUrl = `${process.env.FRONTEND_URL}/track/${shareToken}`;

    // Notify selected contacts
    if (contact_ids.length > 0) {
      const contacts = await db('emergency_contacts')
        .whereIn('id', contact_ids)
        .where({ user_id: userId });

      const user = await db('users').where({ id: userId }).first();

      for (const contact of contacts) {
        if (contact.phone && contact.notify_sms) {
          const msg = `📍 ${user.display_name} is sharing their live location with you for ${duration_minutes} minutes.\nTrack here: ${trackingUrl}`;
          if (process.env.TWILIO_MOCK === 'true') {
            logger.info(`[MOCK SMS] Location share → ${contact.phone}: ${msg}`);
          }
        }
      }
    }

    return res.status(201).json({
      share_id: share.id,
      share_token: shareToken,
      tracking_url: trackingUrl,
      expires_at: expiresAt,
    });
  } catch (err) { next(err); }
}

export async function endShare(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const share = await db('location_shares')
      .where({ id, user_id: req.user!.userId })
      .first();
    if (!share) return next(new AppError(404, 'Share session not found'));

    await db('location_shares').where({ id }).update({ status: 'ended' });

    try {
      getIO().of('/location').to(`track:${share.share_token}`).emit('share:ended');
    } catch {}

    return res.json({ message: 'Location sharing ended' });
  } catch (err) { next(err); }
}

export async function pingLocation(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { share_id, lat, lng, accuracy_m } = req.body;

    const share = await db('location_shares')
      .where({ id: share_id, user_id: req.user!.userId, status: 'active' })
      .first();

    if (!share) return next(new AppError(404, 'Active share session not found'));

    if (new Date() > new Date(share.expires_at)) {
      await db('location_shares').where({ id: share_id }).update({ status: 'expired' });
      return next(new AppError(400, 'Share session expired'));
    }

    await db('location_pings').insert({ share_id, lat, lng, accuracy_m });

    try {
      getIO().of('/location').to(`track:${share.share_token}`).emit('location:update', {
        lat, lng, accuracy_m, recorded_at: new Date().toISOString(),
      });
    } catch {}

    return res.json({ ok: true });
  } catch (err) { next(err); }
}

export async function batchPing(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { share_id, pings } = req.body; // pings: [{lat, lng, accuracy_m, recorded_at}]
    const share = await db('location_shares')
      .where({ id: share_id, user_id: req.user!.userId })
      .first();
    if (!share) return next(new AppError(404, 'Share session not found'));

    const rows = pings.map((p: any) => ({
      share_id,
      lat: p.lat,
      lng: p.lng,
      accuracy_m: p.accuracy_m,
      recorded_at: p.recorded_at || new Date(),
    }));

    await db('location_pings').insert(rows);
    return res.json({ inserted: rows.length });
  } catch (err) { next(err); }
}

export async function getTrackingData(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;

    // Check SOS dashboard first
    const sos = await db('sos_events').where({ dashboard_token: token }).first();
    if (sos) {
      const user = await db('users').where({ id: sos.user_id }).first();
      const pings = await db('sos_location_pings')
        .where({ sos_id: sos.id })
        .orderBy('recorded_at', 'desc')
        .limit(200);
      return res.json({
        type: 'sos',
        user_name: user.display_name,
        status: sos.status,
        triggered_at: sos.triggered_at,
        initial_location: { lat: sos.lat, lng: sos.lng },
        pings,
      });
    }

    // Check location share
    const share = await db('location_shares').where({ share_token: token }).first();
    if (!share) return next(new AppError(404, 'Tracking session not found'));

    const user = await db('users').where({ id: share.user_id }).first();
    const pings = await db('location_pings')
      .where({ share_id: share.id })
      .orderBy('recorded_at', 'desc')
      .limit(200);

    return res.json({
      type: 'share',
      user_name: user.display_name,
      status: share.status,
      expires_at: share.expires_at,
      destination: share.destination_label ? {
        lat: share.destination_lat,
        lng: share.destination_lng,
        label: share.destination_label,
      } : null,
      route_polyline: share.route_polyline ? JSON.parse(share.route_polyline) : null,
      pings,
    });
  } catch (err) { next(err); }
}

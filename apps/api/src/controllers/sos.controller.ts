import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';
import { dispatchSosAlerts } from '../services/alert.service';
import { getIO } from '../socket';
import { logger } from '../utils/logger';

// ─── Trigger SOS ─────────────────────────────────────────────
export async function triggerSos(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    const { lat, lng, trigger_type = 'manual' } = req.body;

    // Check for existing active SOS
    const existing = await db('sos_events')
      .where({ user_id: userId, status: 'active' })
      .first();

    if (existing) {
      return res.json({
        sos_id: existing.id,
        already_active: true,
        tracking_url: `${process.env.FRONTEND_URL}/track/${existing.dashboard_token}`,
      });
    }

    const dashboardToken = uuidv4().replace(/-/g, '');
    const sosId = uuidv4();

    await db('sos_events').insert({
      id: sosId,
      user_id: userId,
      lat,
      lng,
      trigger_type,
      status: 'active',
      dashboard_token: dashboardToken,
    });
    const sos = await db('sos_events').where({ id: sosId }).first();

    const trackingUrl = `${process.env.FRONTEND_URL}/track/${dashboardToken}`;

    // Emit Socket.IO event immediately
    try {
      const io = getIO();
      io.of('/sos').to(`user:${userId}`).emit('sos:started', {
        sos_id: sos.id,
        lat,
        lng,
        triggered_at: sos.triggered_at,
        tracking_url: trackingUrl,
      });
    } catch (socketErr) {
      logger.warn('Socket emit failed (non-fatal):', socketErr);
    }

    // Dispatch alerts async (don't block the response)
    dispatchSosAlerts(sos.id, userId, lat, lng, trackingUrl)
      .then((results) => {
        const sentCount = results.filter(r => r.status === 'sent').length;
        logger.info(`SOS ${sos.id}: ${sentCount}/${results.length} alerts sent`);
      })
      .catch((err) => logger.error('Alert dispatch error:', err));

    return res.status(201).json({
      sos_id: sos.id,
      tracking_url: trackingUrl,
      alerts_queued: true,
    });
  } catch (err) {
    next(err);
  }
}

// ─── Get Active SOS ──────────────────────────────────────────
export async function getActiveSos(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const sos = await db('sos_events')
      .where({ user_id: req.user!.userId, status: 'active' })
      .first();

    if (!sos) return res.json({ active: false });

    const lastPing = await db('sos_location_pings')
      .where({ sos_id: sos.id })
      .orderBy('recorded_at', 'desc')
      .first();

    return res.json({
      active: true,
      sos_id: sos.id,
      triggered_at: sos.triggered_at,
      tracking_url: `${process.env.FRONTEND_URL}/track/${sos.dashboard_token}`,
      last_location: lastPing ? { lat: lastPing.lat, lng: lastPing.lng } : null,
    });
  } catch (err) {
    next(err);
  }
}

// ─── Push Location During SOS ────────────────────────────────
export async function pushLocation(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { lat, lng, accuracy_m } = req.body;

    const sos = await db('sos_events')
      .where({ id, user_id: req.user!.userId, status: 'active' })
      .first();

    if (!sos) return next(new AppError(404, 'Active SOS not found'));

    await db('sos_location_pings').insert({ sos_id: id, lat, lng, accuracy_m });

    // Real-time update to dashboard
    try {
      const io = getIO();
      io.of('/sos').to(`track:${sos.dashboard_token}`).emit('sos:location', {
        lat, lng, accuracy_m, recorded_at: new Date().toISOString(),
      });
    } catch (socketErr) {
      logger.warn('Socket location emit failed:', socketErr);
    }

    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// ─── Resolve SOS ─────────────────────────────────────────────
export async function resolveSos(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { resolution = 'resolved' } = req.body; // 'resolved' | 'false_alarm'

    const sos = await db('sos_events')
      .where({ id, user_id: req.user!.userId })
      .first();

    if (!sos) return next(new AppError(404, 'SOS event not found'));

    await db('sos_events').where({ id }).update({
      status: resolution,
      resolved_at: new Date(),
    });

    // Notify contacts via socket
    try {
      const io = getIO();
      io.of('/sos').to(`track:${sos.dashboard_token}`).emit('sos:resolved', {
        sos_id: id,
        resolution,
        resolved_at: new Date().toISOString(),
      });
    } catch (socketErr) {
      logger.warn('Socket resolve emit failed:', socketErr);
    }

    logger.info(`SOS ${id} resolved as: ${resolution}`);
    return res.json({ message: 'SOS resolved', resolution });
  } catch (err) {
    next(err);
  }
}

// ─── Dashboard (Public, Token-gated) ────────────────────────
export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;

    const sos = await db('sos_events')
      .where({ dashboard_token: token })
      .first();

    if (!sos) return next(new AppError(404, 'Dashboard not found'));

    const user = await db('users').where({ id: sos.user_id }).first();
    const pings = await db('sos_location_pings')
      .where({ sos_id: sos.id })
      .orderBy('recorded_at', 'desc')
      .limit(100);

    return res.json({
      sos_id: sos.id,
      user_name: user.display_name,
      status: sos.status,
      triggered_at: sos.triggered_at,
      resolved_at: sos.resolved_at,
      initial_location: { lat: sos.lat, lng: sos.lng },
      pings: pings.map(p => ({ lat: p.lat, lng: p.lng, recorded_at: p.recorded_at })),
    });
  } catch (err) {
    next(err);
  }
}

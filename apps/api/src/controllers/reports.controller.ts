import { Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';
import { getIO } from '../socket';

export async function listReports(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { sw_lat, sw_lng, ne_lat, ne_lng, type, since = '7d', verified_only } = req.query;
    const days = parseInt((since as string).replace('d', '')) || 7;
    const since_date = new Date(Date.now() - days * 86400000);

    let query = db('incident_reports')
      .where('reported_at', '>=', since_date)
      .whereIn('status', ['active', 'verified']);

    if (sw_lat && ne_lat) {
      query = query
        .whereBetween('lat', [parseFloat(sw_lat as string), parseFloat(ne_lat as string)])
        .whereBetween('lng', [parseFloat(sw_lng as string), parseFloat(ne_lng as string)]);
    }
    if (type) query = query.where({ type });
    if (verified_only === 'true') query = query.where({ status: 'verified' });

    const reports = await query.orderBy('reported_at', 'desc').limit(500);
    res.json({ reports, total: reports.length });
  } catch (err) { next(err); }
}

export async function getHeatmap(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { since = '30d' } = req.query;
    const days = parseInt((since as string).replace('d', '')) || 30;
    const since_date = new Date(Date.now() - days * 86400000);

    const reports = await db('incident_reports')
      .select('lat', 'lng', 'upvotes', 'status')
      .where('reported_at', '>=', since_date)
      .whereIn('status', ['active', 'verified']);

    const points = reports.map(r => ({
      lat: r.lat,
      lng: r.lng,
      weight: r.status === 'verified' ? 1.0 : (r.upvotes > 3 ? 0.7 : 0.4),
    }));

    res.json({ points });
  } catch (err) { next(err); }
}

export async function createReport(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { type, description, lat, lng, anonymous } = req.body;
    if (!type || lat === undefined || lng === undefined) {
      return next(new AppError(400, 'type, lat, and lng are required'));
    }

    const privacy = await db('user_privacy').where({ user_id: req.user!.userId }).first();
    const useAnonymous = anonymous === true || privacy?.anonymous_reports === true;

    const reportId = uuidv4();
    await db('incident_reports').insert({
      id: reportId,
      user_id: useAnonymous ? null : req.user!.userId,
      type,
      description,
      lat,
      lng,
    });
    const report = await db('incident_reports').where({ id: reportId }).first();

    // Broadcast to community map viewers
    try {
      getIO().of('/community').to('community:global').emit('report:new', {
        id: report.id, type, lat, lng, upvotes: 0, status: 'active', reported_at: report.reported_at,
      });
    } catch {}

    return res.status(201).json(report);
  } catch (err) { next(err); }
}

export async function voteReport(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { vote_type } = req.body; // 'upvote' | 'flag'
    const userId = req.user!.userId;

    const report = await db('incident_reports').where({ id }).first();
    if (!report) return next(new AppError(404, 'Report not found'));

    // Check if already voted
    const existing = await db('report_votes').where({ report_id: id, user_id: userId }).first();
    if (existing) return next(new AppError(409, 'Already voted on this report'));

    await db('report_votes').insert({ report_id: id, user_id: userId, vote_type });

    if (vote_type === 'upvote') {
      await db('incident_reports').where({ id }).increment('upvotes', 1);
      const updated = await db('incident_reports').where({ id }).first();
      if (updated.upvotes >= 5 && updated.status === 'active') {
        await db('incident_reports').where({ id }).update({ status: 'verified' });
      }
    } else if (vote_type === 'flag') {
      await db('incident_reports').where({ id }).increment('flags', 1);
      const updated = await db('incident_reports').where({ id }).first();
      if (updated.flags >= 3) {
        await db('incident_reports').where({ id }).update({ status: 'moderation' });
      }
    }

    return res.json({ ok: true });
  } catch (err) { next(err); }
}

/**
 * Standardised API response format.
 * All endpoints should use these helpers for consistency.
 *
 * Success:  { ok: true,  data: T,      meta?: M }
 * Error:    { ok: false, error: string, code?: string }
 */
import { Response } from 'express';

export function ok<T>(res: Response, data: T, status = 200): Response {
  return res.status(status).json({ ok: true, data });
}

export function created<T>(res: Response, data: T): Response {
  return ok(res, data, 201);
}

export function paginated<T>(
  res: Response,
  items: T[],
  total: number,
  page: number,
  limit: number
): Response {
  return res.json({
    ok: true,
    data: items,
    meta: { total, page, limit, pages: Math.ceil(total / limit) },
  });
}

export function fail(res: Response, message: string, status = 400, code?: string): Response {
  return res.status(status).json({ ok: false, error: message, code });
}

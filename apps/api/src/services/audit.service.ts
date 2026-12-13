/**
 * Audit log service.
 * Logs critical security/safety events without blocking the request.
 */
import db from '../db/connection';
import { logger } from '../utils/logger';

export type AuditAction =
  | 'auth.register'
  | 'auth.login'
  | 'auth.logout'
  | 'auth.refresh'
  | 'auth.login_failed'
  | 'sos.trigger'
  | 'sos.resolve'
  | 'sos.false_alarm'
  | 'contacts.add'
  | 'contacts.remove'
  | 'report.create'
  | 'data.export'
  | 'data.delete';

interface AuditPayload {
  userId?: string;
  action: AuditAction;
  resource?: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Fire-and-forget audit log write.
 * Never throws — failures are logged but don't affect the caller.
 */
export function audit(payload: AuditPayload): void {
  db('audit_logs').insert({
    user_id:     payload.userId,
    action:      payload.action,
    resource:    payload.resource,
    resource_id: payload.resourceId,
    metadata:    JSON.stringify(payload.metadata ?? {}),
    ip_address:  payload.ipAddress,
    user_agent:  payload.userAgent,
  }).catch((err: Error) => {
    logger.warn('Audit log write failed (non-fatal):', err.message);
  });
}

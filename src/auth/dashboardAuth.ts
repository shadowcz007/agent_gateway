/**
 * Dashboard 管理界面鉴权：校验 X-Admin-Secret 或 Authorization: Bearer
 */

import type { Request, Response, NextFunction } from 'express';

const DASHBOARD_SECRET = process.env.DASHBOARD_SECRET;

function getSecretFromRequest(req: Request): string | undefined {
  const header = req.headers['x-admin-secret'] as string | undefined;
  if (header) return header;
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7);
  return undefined;
}

/**
 * 中间件：仅当请求携带的密钥等于 DASHBOARD_SECRET 时放行；未设置 DASHBOARD_SECRET 时 401
 */
export function requireDashboardSecret(req: Request, res: Response, next: NextFunction): void {
  if (!DASHBOARD_SECRET) {
    res.status(401).json({ error: 'Dashboard not configured' });
    return;
  }
  const secret = getSecretFromRequest(req);
  if (secret !== DASHBOARD_SECRET) {
    res.status(401).json({ error: 'Invalid or missing admin secret' });
    return;
  }
  next();
}

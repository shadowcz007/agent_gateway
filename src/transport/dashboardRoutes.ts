/**
 * Dashboard 管理 API：统计、会话列表、设备列表
 */

import type { Request, Response } from 'express';
import { requireDashboardSecret } from '../auth/dashboardAuth.js';
import { listDevices } from '../auth/deviceAuth.js';
import { listConnections, size as sessionSize } from '../session/router.js';

export function mountDashboardRoutes(app: import('express').Express): void {
  app.get('/api/dashboard/stats', requireDashboardSecret, (_req: Request, res: Response) => {
    res.json({
      sessions: sessionSize(),
      devices: listDevices().length,
      ts: Date.now(),
    });
  });

  app.get('/api/dashboard/sessions', requireDashboardSecret, (_req: Request, res: Response) => {
    res.json(listConnections());
  });

  app.get('/api/dashboard/devices', requireDashboardSecret, (_req: Request, res: Response) => {
    res.json(listDevices());
  });
}

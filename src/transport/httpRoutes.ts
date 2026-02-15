/**
 * Express HTTP 路由：设备注册、健康检查等
 */

import type { Request, Response } from 'express';
import { registerDevice, getCredentialsFromRequest, requireDeviceAuth } from '../auth/deviceAuth.js';
import { find } from '../session/router.js';

/**
 * 挂载到 Express app 的路由
 * - POST /api/devices/register：配对设备
 * - GET /api/health：健康检查（无需鉴权）
 * - GET /api/heartbeat：需鉴权的心跳接口
 * - GET /api/session/:sessionKey：需鉴权，查询会话是否存在
 */
export function mountHttpRoutes(app: import('express').Express): void {

  /** 设备注册：body { deviceId, deviceToken } */
  app.post('/api/devices/register', (req: Request, res: Response) => {
    const creds = getCredentialsFromRequest(req);
    if (!creds) {
      res.status(400).json({ error: 'Missing deviceId or deviceToken' });
      return;
    }
    registerDevice(creds.deviceId, creds.deviceToken);
    res.status(200).json({ ok: true, deviceId: creds.deviceId });
  });

  /** 健康检查 */
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', ts: Date.now() });
  });

  /** 预留：Heartbeat 可由调度器调用，这里仅暴露一个需鉴权的 ping */
  app.get('/api/heartbeat', requireDeviceAuth, (_req: Request, res: Response) => {
    res.json({ heartbeat: true, ts: Date.now() });
  });

  /** 确定性路由示例：根据 sessionKey 查连接并返回是否存在 */
  app.get('/api/session/:sessionKey', requireDeviceAuth, (req: Request, res: Response) => {
    const sessionKey = req.params.sessionKey as string;
    const conn = find(sessionKey);
    res.json({ sessionKey, exists: !!conn });
  });
}

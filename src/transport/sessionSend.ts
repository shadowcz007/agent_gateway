/**
 * 确定性路由：向指定 sessionKey 发送数据（原路返回），并写入会话历史
 */

import type { SessionKey } from '../types/index.js';
import { find } from '../session/router.js';
import { append as appendSessionHistory } from '../storage/sessionHistory.js';

export function sendToSession(sessionKey: SessionKey, data: string | object): boolean {
  const conn = find(sessionKey);
  if (!conn?.ws || conn.ws.readyState !== conn.ws.OPEN) return false;
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  conn.ws.send(payload);
  appendSessionHistory(sessionKey, 'out', typeof data === 'string' ? data : (data as object));
  return true;
}

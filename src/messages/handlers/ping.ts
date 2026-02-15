/**
 * 内置：ping 消息，回复 pong
 */

import type { Connection } from '../../types/index.js';
import { sendToSession } from '../../transport/sessionSend.js';

export function handlePing(connection: Connection, payload: unknown): void {
  const body = payload as { ts?: number; seq?: number };
  sendToSession(connection.sessionKey, {
    type: 'pong',
    ts: Date.now(),
    seq: body.seq,
  });
}

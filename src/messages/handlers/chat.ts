/**
 * 内置：chat 消息，回复 reply（原样回显 content）
 */

import type { Connection } from '../../types/index.js';
import { sendToSession } from '../../transport/sessionSend.js';

export function handleChat(connection: Connection, payload: unknown): void {
  const body = payload as { content?: string };
  const content = typeof body.content === 'string' ? body.content : '';
  sendToSession(connection.sessionKey, {
    type: 'reply',
    content,
  });
}

/**
 * WebSocket 连接处理：connect 握手、角色与能力、会话注册、按 type 分发
 */

import { v4 as uuidv4 } from 'uuid';
import { dispatch } from '../messages/index.js';
import type { WebSocket } from 'ws';
import { validateDevice } from '../auth/deviceAuth.js';
import { find as findSession, register as registerSession, remove as removeSession } from '../session/router.js';
import { append as appendSessionHistory } from '../storage/sessionHistory.js';
import type { Connection, SessionKey } from '../types/index.js';
import type { ConnectMessage, ConnectedMessage, ErrorMessage } from '../types/roles.js';

const WS_PATH = '/ws';

function send(ws: WebSocket, obj: ConnectedMessage | ErrorMessage): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

/**
 * 处理单条 connect 消息：校验设备、角色与 capabilities，生成 sessionKey 并注册
 */
function handleConnectMessage(ws: WebSocket, raw: string): Connection | null {
  let msg: ConnectMessage;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || (parsed as ConnectMessage).type !== 'connect') {
      send(ws, { type: 'error', message: 'First message must be { type: "connect", ... }' });
      return null;
    }
    msg = parsed as ConnectMessage;
  } catch {
    send(ws, { type: 'error', message: 'Invalid JSON' });
    return null;
  }

  const { role, deviceId, deviceToken, capabilities } = msg;
  if (!role || !deviceId || !deviceToken) {
    send(ws, { type: 'error', message: 'Missing role, deviceId or deviceToken' });
    return null;
  }
  if (role !== 'operator' && role !== 'node') {
    send(ws, { type: 'error', message: 'role must be operator or node' });
    return null;
  }
  if (role === 'node') {
    if (!Array.isArray(capabilities)) {
      send(ws, { type: 'error', message: 'node must declare capabilities array' });
      return null;
    }
  }

  if (!validateDevice(deviceId, deviceToken)) {
    send(ws, { type: 'error', message: 'Invalid device credentials' });
    return null;
  }

  const sessionId = uuidv4();
  const sessionKey: SessionKey = `${deviceId}:${sessionId}`;

  const connection: Connection = {
    ws,
    sessionKey,
    role,
    deviceId,
    capabilities: role === 'node' ? (msg.capabilities ?? []) : [],
    connectedAt: Date.now(),
  };

  registerSession(sessionKey, connection);
  send(ws, { type: 'connected', sessionKey });
  return connection;
}

/**
 * 绑定到 WebSocket 服务器：处理 upgrade 后的 connection 事件，首帧握手
 */
export function attachWsHandler(wss: import('ws').WebSocketServer): void {
  wss.on('connection', (ws: WebSocket, _req: import('http').IncomingMessage) => {
    let connection: Connection | null = null;
    let handshakeDone = false;

    const onMessage = (data: Buffer | ArrayBuffer | Buffer[]) => {
      const raw = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
      if (!handshakeDone) {
        connection = handleConnectMessage(ws, raw);
        handshakeDone = true;
        if (!connection) {
          ws.close();
          return;
        }
        return;
      }
      if (connection) {
        appendSessionHistory(connection.sessionKey, 'in', raw);
        dispatch(connection, raw);
      }
    };

    ws.on('message', onMessage);

    ws.on('close', () => {
      if (connection) {
        appendSessionHistory(connection.sessionKey, 'out', { event: 'close' });
        removeSession(connection.sessionKey);
      }
    });

    ws.on('error', () => {
      if (connection) {
        removeSession(connection.sessionKey);
      }
    });
  });
}

/** 供外部与 handlers 调用 */
export { sendToSession } from './sessionSend.js';

/** 供 index 判断 upgrade 路径 */
export { WS_PATH };

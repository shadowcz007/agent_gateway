/**
 * 按消息 type 分发的注册表：registerHandler(type, handler) + dispatch(connection, raw)
 */

import type { Connection } from '../types/index.js';

export type MessageHandler = (connection: Connection, payload: unknown) => void | Promise<void>;

const handlers = new Map<string, MessageHandler>();

/**
 * 注册某类型的处理函数；同 type 多次注册则覆盖
 */
export function registerHandler(type: string, handler: MessageHandler): void {
  handlers.set(type, handler);
}

/**
 * 解析 raw 并按 type 分发；非 JSON 或缺少 type 时忽略
 */
export function dispatch(connection: Connection, raw: string): void {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }
  if (typeof payload !== 'object' || payload === null) return;
  const type = (payload as { type?: string }).type;
  if (typeof type !== 'string') return;
  const handler = handlers.get(type);
  if (handler) {
    Promise.resolve(handler(connection, payload)).catch((err) => {
      console.error('[messages] handler error:', type, err);
    });
  }
}

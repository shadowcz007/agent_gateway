/**
 * 会话路由：Map<sessionKey, Connection>，实现确定性路由
 */

import type { Connection, SessionKey } from '../types/index.js';

const sessionMap = new Map<SessionKey, Connection>();

/**
 * 注册连接，若 sessionKey 已存在则覆盖
 */
export function register(sessionKey: SessionKey, connection: Connection): void {
  sessionMap.set(sessionKey, connection);
}

/**
 * 根据 sessionKey 查找连接
 */
export function find(sessionKey: SessionKey): Connection | undefined {
  return sessionMap.get(sessionKey);
}

/**
 * 连接关闭时从 Map 移除
 */
export function remove(sessionKey: SessionKey): boolean {
  return sessionMap.delete(sessionKey);
}

/**
 * 移除指定连接（通过 sessionKey）；若传入 connection 则校验同一引用后删除
 */
export function removeConnection(connection: Connection): boolean {
  return remove(connection.sessionKey);
}

/**
 * 当前已注册会话数量（便于监控）
 */
export function size(): number {
  return sessionMap.size;
}

/** Dashboard 只读：连接列表（不暴露 ws） */
export interface ConnectionSummary {
  sessionKey: string;
  role: string;
  deviceId: string;
  capabilities: string[];
  connectedAt: number;
}

/**
 * 列出所有连接（仅元数据，供 Dashboard 使用）
 */
export function listConnections(): ConnectionSummary[] {
  return Array.from(sessionMap.entries()).map(([, conn]) => ({
    sessionKey: conn.sessionKey,
    role: conn.role,
    deviceId: conn.deviceId,
    capabilities: conn.capabilities,
    connectedAt: conn.connectedAt,
  }));
}

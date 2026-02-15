/**
 * 网关全局类型与接口
 */

import type { WebSocket } from 'ws';
import type { Role } from './roles.js';

/** 会话唯一键，格式 deviceId:sessionId */
export type SessionKey = string;

/** 设备信息（配对表项） */
export interface DeviceRecord {
  deviceToken: string;
  createdAt?: number;
}

/** 连接元数据（存入 session Map 的 value） */
export interface Connection {
  /** 原始 WebSocket 实例 */
  ws: WebSocket;
  /** 会话键 */
  sessionKey: SessionKey;
  /** 角色 */
  role: Role;
  /** 设备 ID */
  deviceId: string;
  /** 仅 node 有：能力列表 */
  capabilities: string[];
  /** 连接建立时间 */
  connectedAt: number;
}

/** 会话历史单条记录（JSONL 行） */
export interface SessionHistoryEntry {
  sessionKey: string;
  timestamp: number;
  direction: 'in' | 'out';
  payload: unknown;
}

/** 心跳回调 */
export type HeartbeatCallback = () => void | Promise<void>;

/**
 * 心跳调度：每隔 N 分钟执行一次 Agent 逻辑钩子
 */

import type { HeartbeatCallback } from '../types/index.js';

const DEFAULT_INTERVAL_MINUTES = 5;
const INTERVAL_MS = (Number(process.env.HEARTBEAT_INTERVAL_MINUTES) || DEFAULT_INTERVAL_MINUTES) * 60 * 1000;

const callbacks: HeartbeatCallback[] = [];
let timer: ReturnType<typeof setInterval> | null = null;

/**
 * 注册心跳回调（可多次调用，多个回调会依次执行）
 */
export function onHeartbeat(callback: HeartbeatCallback): void {
  callbacks.push(callback);
}

/**
 * 启动心跳定时器
 */
export function startHeartbeat(): void {
  if (timer) return;
  timer = setInterval(async () => {
    for (const cb of callbacks) {
      try {
        await Promise.resolve(cb());
      } catch (err) {
        console.error('[heartbeat] callback error:', err);
      }
    }
  }, INTERVAL_MS);
  console.log(`[heartbeat] started, interval ${INTERVAL_MS / 60000} min`);
}

/**
 * 停止心跳定时器
 */
export function stopHeartbeat(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

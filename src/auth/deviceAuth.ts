/**
 * 设备配对与校验：内存设备表，提供注册与校验接口
 */

import type { Request, Response, NextFunction } from 'express';
import type { DeviceRecord } from '../types/index.js';

/** 设备表：deviceId -> DeviceRecord */
const devices = new Map<string, DeviceRecord>();

/**
 * 注册/配对设备（幂等：同一 deviceId 可覆盖 token）
 */
export function registerDevice(deviceId: string, deviceToken: string): void {
  devices.set(deviceId, {
    deviceToken,
    createdAt: Date.now(),
  });
}

/**
 * 校验设备：deviceId + deviceToken 是否匹配
 */
export function validateDevice(deviceId: string, deviceToken: string): boolean {
  const record = devices.get(deviceId);
  if (!record) return false;
  return record.deviceToken === deviceToken;
}

/**
 * 从请求中提取 deviceId、deviceToken 的辅助类型
 */
export interface DeviceCredentials {
  deviceId: string;
  deviceToken: string;
}

/**
 * 从 Express 请求中提取设备凭证（header 或 body）
 * 优先级：X-Device-Id / X-Device-Token > body.deviceId / body.deviceToken
 */
export function getCredentialsFromRequest(req: { headers: Record<string, string | string[] | undefined>; body?: Record<string, unknown> }): DeviceCredentials | null {
  const deviceId =
    (req.headers['x-device-id'] as string | undefined) ??
    (req.body?.deviceId as string | undefined);
  const deviceToken =
    (req.headers['x-device-token'] as string | undefined) ??
    (req.body?.deviceToken as string | undefined);
  if (typeof deviceId !== 'string' || typeof deviceToken !== 'string') return null;
  return { deviceId, deviceToken };
}

/** Dashboard 只读：设备列表（不暴露 token） */
export interface DeviceSummary {
  deviceId: string;
  createdAt?: number;
}

/**
 * 列出所有已注册设备（供 Dashboard 使用，不返回 token）
 */
export function listDevices(): DeviceSummary[] {
  return Array.from(devices.entries()).map(([deviceId, record]) => ({
    deviceId,
    createdAt: record.createdAt,
  }));
}

/**
 * Express 中间件：校验请求中的 deviceId + deviceToken，未通过则 401
 */
export function requireDeviceAuth(req: Request, res: Response, next: NextFunction): void {
  const creds = getCredentialsFromRequest(req);
  if (!creds || !validateDevice(creds.deviceId, creds.deviceToken)) {
    res.status(401).json({ error: 'Invalid or missing device credentials' });
    return;
  }
  (req as Request & { deviceId?: string; deviceToken?: string }).deviceId = creds.deviceId;
  (req as Request & { deviceId?: string; deviceToken?: string }).deviceToken = creds.deviceToken;
  next();
}

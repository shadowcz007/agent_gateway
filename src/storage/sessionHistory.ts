/**
 * 会话历史持久化：按 sessionKey 追加 JSONL
 */

import fs from 'node:fs';
import path from 'node:path';
import type { SessionHistoryEntry } from '../types/index.js';

const DATA_ROOT = process.env.DATA_ROOT || path.join(process.cwd(), 'data');
const SESSIONS_DIR = path.join(DATA_ROOT, 'sessions');

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * 追加一条会话历史（单文件按 sessionKey 命名，每行一条 JSON）
 */
export function append(sessionKey: string, direction: 'in' | 'out', payload: unknown): void {
  ensureDir(SESSIONS_DIR);
  const safeKey = sessionKey.replace(/[^a-zA-Z0-9:_-]/g, '_');
  const filePath = path.join(SESSIONS_DIR, `${safeKey}.jsonl`);
  const entry: SessionHistoryEntry = {
    sessionKey,
    timestamp: Date.now(),
    direction,
    payload,
  };
  fs.appendFileSync(filePath, JSON.stringify(entry) + '\n');
}

/**
 * 读取指定会话的历史记录（可选）
 */
export function read(sessionKey: string): SessionHistoryEntry[] {
  const safeKey = sessionKey.replace(/[^a-zA-Z0-9:_-]/g, '_');
  const filePath = path.join(SESSIONS_DIR, `${safeKey}.jsonl`);
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, 'utf8');
  return content
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as SessionHistoryEntry);
}

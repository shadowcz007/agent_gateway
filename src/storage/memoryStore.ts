/**
 * 记忆库：以 Markdown 格式按会话或全局存储
 */

import fs from 'node:fs';
import path from 'node:path';

const DATA_ROOT = process.env.DATA_ROOT || path.join(process.cwd(), 'data');
const MEMORIES_DIR = path.join(DATA_ROOT, 'memories');

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * 追加一段 Markdown 到指定会话的记忆文件
 */
export function append(sessionKey: string, markdownContent: string): void {
  ensureDir(MEMORIES_DIR);
  const safeKey = sessionKey.replace(/[^a-zA-Z0-9:_-]/g, '_');
  const filePath = path.join(MEMORIES_DIR, `${safeKey}.md`);
  const separator = '\n\n---\n\n';
  fs.appendFileSync(filePath, (fs.existsSync(filePath) ? separator : '') + markdownContent);
}

/**
 * 读取记忆：若传入 sessionKey 则读该会话，否则读全局 memory.md
 */
export function read(sessionKey?: string): string {
  ensureDir(MEMORIES_DIR);
  const filePath = sessionKey
    ? path.join(MEMORIES_DIR, `${sessionKey.replace(/[^a-zA-Z0-9:_-]/g, '_')}.md`)
    : path.join(MEMORIES_DIR, 'memory.md');
  if (!fs.existsSync(filePath)) return '';
  return fs.readFileSync(filePath, 'utf8');
}

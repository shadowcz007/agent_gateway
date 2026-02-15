/**
 * 消息按 type 分发：注册表 + 内置 ping / chat
 */

import { registerHandler } from './registry.js';
import { handlePing } from './handlers/ping.js';
import { handleChat } from './handlers/chat.js';

registerHandler('ping', handlePing);
registerHandler('chat', handleChat);

export { dispatch, registerHandler } from './registry.js';
export type { MessageHandler } from './registry.js';

/**
 * 可复现的 WebSocket 手动验证脚本
 * 使用方式：先启动网关 (npm run dev)，再执行 node scripts/test-ws.mjs
 * 连接成功后会保持一段时间（默认 30 秒），可 Ctrl+C 提前退出。环境变量 HOLD_SECONDS 可改保持时长。
 */
import WebSocket from 'ws';

const BASE = process.env.GATEWAY_URL || 'http://localhost:3000';
const WS_URL = (BASE.replace(/^http/, 'ws') + '/ws').replace(':/', '://');
const HOLD_SECONDS = Number(process.env.HOLD_SECONDS) || 30;

const deviceId = 'test-device';
const deviceToken = 'test-token';

// 1. 注册设备
const regRes = await fetch(`${BASE}/api/devices/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ deviceId, deviceToken }),
});
if (!regRes.ok) {
  console.error('Register failed:', regRes.status, await regRes.text());
  process.exit(1);
}
console.log('Device registered:', await regRes.json());

// 2. 连接 WebSocket 并发送 connect
const ws = new WebSocket(WS_URL);
let handshakeDone = false;

ws.on('open', () => {
  ws.send(JSON.stringify({
    type: 'connect',
    role: 'node',
    deviceId,
    deviceToken,
    capabilities: ['llm'],
  }));
});

ws.on('message', (data) => {
  console.log('Received:', data.toString());
  if (!handshakeDone) {
    handshakeDone = true;
    console.log(`Connection will stay open for ${HOLD_SECONDS}s (Ctrl+C to exit early).`);
  }
});

ws.on('error', (err) => {
  console.error('WS error:', err.message);
  process.exit(1);
});

ws.on('close', () => process.exit(0));

// 首帧握手超时
setTimeout(() => {
  if (!handshakeDone) {
    console.error('Timeout: no response from server');
    process.exit(1);
  }
}, 5000);

// 保持连接一段时间后关闭
setTimeout(() => {
  console.log('Hold period over, closing.');
  ws.close();
}, HOLD_SECONDS * 1000);

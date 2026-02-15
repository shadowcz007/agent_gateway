/**
 * WebSocket 连接 + 按间隔自动发送消息
 * 使用方式：先启动网关 (npm run dev)，再执行 node scripts/test-ws-send.mjs
 * 连接成功后，每隔 SEND_INTERVAL_MS 毫秒自动发送一条消息；服务端下发的消息会打印到 stdout。Ctrl+C 退出；可设 HOLD_SECONDS 在若干秒后自动关闭。
 * 环境变量：GATEWAY_URL、ROLE（operator|node）、SEND_INTERVAL_MS（默认 2000）、HOLD_SECONDS（可选，不设则一直发直到 Ctrl+C）
 */
import WebSocket from "ws";

const BASE = process.env.GATEWAY_URL || "http://localhost:3000";
const WS_URL = (BASE.replace(/^http/, "ws") + "/ws").replace(":/", "://");
const ROLE = process.env.ROLE === "operator" ? "operator" : "node";
const SEND_INTERVAL_MS = Number(process.env.SEND_INTERVAL_MS) || 2000;
const HOLD_SECONDS = process.env.HOLD_SECONDS ? Number(process.env.HOLD_SECONDS) : null;

const deviceId = "test-device";
const deviceToken = "test-token";

// 1. 注册设备
const regRes = await fetch(`${BASE}/api/devices/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ deviceId, deviceToken }),
});
if (!regRes.ok) {
  console.error("Register failed:", regRes.status, await regRes.text());
  process.exit(1);
}
console.log("Device registered:", await regRes.json());

// 2. 连接 WebSocket 并发送 connect
const ws = new WebSocket(WS_URL);
let handshakeDone = false;
let sendTimer = null;
let seq = 0;

ws.on("open", () => {
  ws.send(
    JSON.stringify({
      type: "connect",
      role: ROLE,
      deviceId,
      deviceToken,
      ...(ROLE === "node" ? { capabilities: ["llm"] } : {}),
    })
  );
});

ws.on("message", (data) => {
  console.log("Received:", data.toString());
  if (!handshakeDone) {
    handshakeDone = true;
    console.log(`Connected. Sending every ${SEND_INTERVAL_MS}ms (Ctrl+C to exit).`);
    sendTimer = setInterval(() => {
      if (ws.readyState !== ws.OPEN) return;
      seq += 1;
      const payload = JSON.stringify({ type: "ping", ts: Date.now(), seq });
      ws.send(payload);
      console.log("Sent:", payload);
    }, SEND_INTERVAL_MS);
    if (HOLD_SECONDS != null) {
      setTimeout(() => {
        if (sendTimer) clearInterval(sendTimer);
        console.log("Hold period over, closing.");
        ws.close();
      }, HOLD_SECONDS * 1000);
    }
  }
});

ws.on("error", (err) => {
  console.error("WS error:", err.message);
  process.exit(1);
});

ws.on("close", () => {
  if (sendTimer) clearInterval(sendTimer);
  process.exit(0);
});

setTimeout(() => {
  if (!handshakeDone) {
    console.error("Timeout: no response from server");
    process.exit(1);
  }
}, 5000);

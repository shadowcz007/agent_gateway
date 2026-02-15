/**
 * 入口：单端口多路复用 HTTP + WebSocket
 * 优先加载 .env，使后续模块能读到 process.env
 */
import 'dotenv/config';

import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer } from 'ws';
import { mountHttpRoutes } from './transport/httpRoutes.js';
import { mountDashboardRoutes } from './transport/dashboardRoutes.js';
import { attachWsHandler, WS_PATH } from './transport/wsHandler.js';
import { onHeartbeat, startHeartbeat } from './scheduler/heartbeat.js';

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json());
mountHttpRoutes(app);
mountDashboardRoutes(app);

const dashboardDist = path.join(process.cwd(), 'dashboard', 'dist');
app.use('/dashboard', express.static(dashboardDist, { index: false }));
app.get(/^\/dashboard(\/.*)?$/, (_req, res) => {
  res.sendFile(path.join(dashboardDist, 'index.html'));
});

const server = http.createServer(app);

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const pathname = request.url?.split('?')[0];
  if (pathname === WS_PATH) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

attachWsHandler(wss);

/** 预留：每 N 分钟执行一次的 AI Agent 处理逻辑，可在此注册 */
onHeartbeat(() => {
  // 示例：可在此调用具体 Agent 逻辑、向 node 广播等
});

startHeartbeat();

server.listen(PORT, () => {
  console.log(`Agent gateway listening on http://localhost:${PORT} (HTTP + WS at ${WS_PATH})`);
});

# Agent Gateway

AI Agent 网关核心框架：单端口 WebSocket + HTTP 多路复用、operator/node 角色、会话确定性路由、设备配对与心跳调度。

## 要求

- Node.js >= 18

## 安装与运行

```bash
npm install
npm run build && npm start
# 或开发模式
npm run dev
```

默认端口 `3000`，可通过环境变量 `PORT` 修改。

## 功能概览

- **多路复用**：同一端口提供 HTTP API 与 WebSocket（路径 `/ws`）
- **角色**：连接首帧发送 `connect`，支持 `operator` 与 `node`；`node` 需声明 `capabilities`
- **会话路由**：`sessionKey = deviceId:sessionId`，响应可经 `sendToSession(sessionKey, data)` 原路返回
- **安全**：所有请求需携带 `deviceId` + `deviceToken`；先 `POST /api/devices/register` 配对，再鉴权
- **心跳**：`HEARTBEAT_INTERVAL_MINUTES` 控制间隔，通过 `onHeartbeat(cb)` 注册 Agent 逻辑
- **存储**：会话历史写入 `data/sessions/*.jsonl`，记忆库为 `data/memories/*.md`（可通过 `DATA_ROOT` 改根目录）

## 适用场景

网关是**连接层**：把「操作端」和「AI 节点」接在一起，做认证、会话与路由，具体业务逻辑由上层实现。

- **多端控制 AI 节点**：多个 operator（Web/桌面/移动）与多个 node（跑 LLM、工具调用的进程）通过网关连接；网关按 `sessionKey` 做确定性路由，请求从哪个 operator 进、结果就经 `sendToSession` 回到该连接。
- **设备安全接入**：`deviceId` + `deviceToken` 做简易设备配对，未注册设备无法连接，适合限定设备、多租户或边缘设备接入。
- **会话与记忆持久化**：会话历史 JSONL 便于回放、审计或作模型上下文；记忆库 Markdown 可存总结、偏好与长期记忆，供后续对话使用。
- **定时/后台任务**：Heartbeat 每 N 分钟触发一次逻辑（如拉取任务、给 node 派活、清理会话），具体行为在 `onHeartbeat` 回调中实现。
- **统一入口**：同一端口提供 HTTP API 与 WebSocket，前端可 REST 调接口、WebSocket 收流式或事件。

可在此基础上搭建：多 Agent 调度中心、带设备鉴权的对话/助手、边缘或内网 Agent 汇聚等。网关负责「谁连谁、话往哪送、结果回哪」，业务形态由你定义。

## API 与 WebSocket

### HTTP

- `POST /api/devices/register` — 配对设备，body: `{ "deviceId", "deviceToken" }`
- `GET /api/health` — 健康检查（无需鉴权）
- `GET /api/heartbeat` — 需鉴权
- `GET /api/session/:sessionKey` — 需鉴权，查询该 sessionKey 是否在线

需鉴权接口请带 header：`X-Device-Id`、`X-Device-Token`（或 body 内同名字段）。

### WebSocket `/ws`

1. 连接后首条消息必须为 JSON：  
   `{ "type": "connect", "role": "operator"|"node", "deviceId", "deviceToken", "capabilities": [] }`  
   `node` 必须带 `capabilities` 数组。
2. 服务端回复 `{ "type": "connected", "sessionKey": "deviceId:uuid" }` 或 `{ "type": "error", "message": "..." }`。
3. 之后可按业务协议收发消息；网关提供 `sendToSession(sessionKey, data)` 做确定性下行。

## 手动验证

服务启动后（`npm run dev` 或 `npm start`），在另一终端按下列步骤可复现验证。

### HTTP

```bash
# 健康检查（无需鉴权）
curl -s http://localhost:3000/api/health

# 注册设备
curl -s -X POST http://localhost:3000/api/devices/register \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"test-device","deviceToken":"test-token"}'

# 需鉴权：心跳（使用上一步的 deviceId / deviceToken）
curl -s http://localhost:3000/api/heartbeat \
  -H "X-Device-Id: test-device" \
  -H "X-Device-Token: test-token"

# 查询某会话是否在线（需先通过 WebSocket 获得 sessionKey，再替换下面的 SESSION_KEY）
curl -s http://localhost:3000/api/session/SESSION_KEY \
  -H "X-Device-Id: test-device" \
  -H "X-Device-Token: test-token"
```

### WebSocket

```bash
# 先注册设备（同上），再执行脚本
node scripts/test-ws.mjs
```

脚本会连接 `ws://localhost:3000/ws`，发送 `connect` 握手（role: node，capabilities: ['llm']），并打印服务端返回的 `connected` 或 `error`。若网关不在本机或端口不同，可设置 `GATEWAY_URL=http://host:port`。

**按间隔自动发消息：**

```bash
node scripts/test-ws-send.mjs
```

连接成功后，每隔一定时间自动发送一条消息（默认每 2 秒一条 `{ type: 'ping', ts, seq }`）；服务端下发的消息会打印到终端。`Ctrl+C` 退出。环境变量：`GATEWAY_URL`、`ROLE=operator|node`（默认 node）、`SEND_INTERVAL_MS`（间隔毫秒，默认 2000）、`HOLD_SECONDS`（可选，若干秒后自动关闭连接）。

## Dashboard 管理界面

管理界面在同一端口提供，使用 Vite + React + Tailwind + shadcn/ui 构建。

- **访问**：启动网关后打开 `http://localhost:3000/dashboard/`
- **鉴权**：需设置环境变量 `DASHBOARD_SECRET`；首次访问在页内输入该密钥登录，之后请求会带 `X-Admin-Secret` 头
- **功能**：查看当前会话连接数、已注册设备数、会话列表（sessionKey / role / deviceId / capabilities）、设备列表

**构建与开发：**

```bash
# 构建 Dashboard（产出在 dashboard/dist，由网关托管）
cd dashboard && npm ci && npm run build

# 或从仓库根目录
npm run build:dashboard

# 前端独立开发（需先启动网关以代理 /api）
cd dashboard && npm run dev
```

未设置 `DASHBOARD_SECRET` 时访问 Dashboard API 会返回 401。

## 环境变量

| 变量 | 说明 |
|------|------|
| `PORT` | HTTP/WS 监听端口，默认 3000 |
| `DATA_ROOT` | 数据根目录，默认 `./data` |
| `HEARTBEAT_INTERVAL_MINUTES` | 心跳间隔（分钟），默认 5 |
| `DASHBOARD_SECRET` | Dashboard 管理界面 Admin 密钥；未设置时 Dashboard API 返回 401 |

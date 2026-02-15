/**
 * 角色与握手相关类型定义
 */

/** 连接角色：操作端 或 节点 */
export type Role = 'operator' | 'node';

/** 客户端 -> 服务端：connect 握手消息 */
export interface ConnectMessage {
  type: 'connect';
  role: Role;
  deviceId: string;
  deviceToken: string;
  /** node 角色必须声明能力列表 */
  capabilities?: string[];
}

/** 服务端 -> 客户端：连接成功 */
export interface ConnectedMessage {
  type: 'connected';
  sessionKey: string;
}

/** 服务端 -> 客户端：错误 */
export interface ErrorMessage {
  type: 'error';
  message: string;
}

export type ServerHandshakeResponse = ConnectedMessage | ErrorMessage;

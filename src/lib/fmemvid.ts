import type { Tool, ToolRequest, ToolResponse, ServerHealth, WSMessage } from '../types';

const FMEMVID_URL = 'http://localhost:8000';
const FMEMVID_WS = 'ws://localhost:8000/ws';

// REST API Client
export const fmemvidApi = {
  async getHealth(): Promise<ServerHealth> {
    const res = await fetch(`${FMEMVID_URL}/health`);
    if (!res.ok) throw new Error('Failed to fetch health');
    return res.json();
  },

  async getTools(category?: string): Promise<Tool[]> {
    const url = category
      ? `${FMEMVID_URL}/tools?category=${encodeURIComponent(category)}`
      : `${FMEMVID_URL}/tools`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch tools');
    return res.json();
  },

  async getTool(toolId: string): Promise<Tool> {
    const res = await fetch(`${FMEMVID_URL}/tools/${toolId}`);
    if (!res.ok) throw new Error(`Failed to fetch tool: ${toolId}`);
    return res.json();
  },

  async executeTool(request: ToolRequest): Promise<ToolResponse> {
    const res = await fetch(`${FMEMVID_URL}/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || 'Failed to execute tool');
    }
    return res.json();
  },

  async getQRCode(toolId: string): Promise<string> {
    const res = await fetch(`${FMEMVID_URL}/qr/${toolId}`);
    if (!res.ok) throw new Error(`Failed to fetch QR code: ${toolId}`);
    return res.text();
  },
};

// WebSocket Client
export class FmemvidWebSocket {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private messageHandlers: Map<string, (data: WSMessage) => void> = new Map();
  private onStatusChange: (connected: boolean) => void;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  constructor(onStatusChange: (connected: boolean) => void) {
    this.onStatusChange = onStatusChange;
  }

  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    this.ws = new WebSocket(FMEMVID_WS);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.onStatusChange(true);
      this.register('web_ui');
      this.startHeartbeat();
    };

    this.ws.onmessage = (event) => {
      try {
        const data: WSMessage = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (e) {
        console.error('Failed to parse WebSocket message:', e);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.stopHeartbeat();
      this.onStatusChange(false);
      this.attemptReconnect();
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  private handleMessage(data: WSMessage): void {
    // Handle specific message types
    if (data.type === 'pong') return;

    if (data.type === 'tool_result' && data.request_id) {
      const handler = this.messageHandlers.get(data.request_id);
      if (handler) {
        handler(data);
        this.messageHandlers.delete(data.request_id);
      }
    }

    // Broadcast to all general handlers
    const generalHandler = this.messageHandlers.get('*');
    if (generalHandler) {
      generalHandler(data);
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
    setTimeout(() => this.connect(), delay);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat(); // Clear any existing
    this.heartbeatInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  register(clientType: string): void {
    this.send({ type: 'register_client', client_type: clientType });
  }

  send(message: WSMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  executeTool(
    tool: string,
    args: Record<string, unknown>,
    callback: (data: WSMessage) => void
  ): string {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.messageHandlers.set(requestId, callback);
    this.send({
      type: 'execute_tool',
      tool,
      arguments: args,
      request_id: requestId,
    });
    return requestId;
  }

  onMessage(handler: (data: WSMessage) => void): void {
    this.messageHandlers.set('*', handler);
  }

  disconnect(): void {
    this.stopHeartbeat();
    this.ws?.close();
    this.ws = null;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

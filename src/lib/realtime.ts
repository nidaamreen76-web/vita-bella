type WsListener = (data: Record<string, unknown>) => void;

class VitaRealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<WsListener>();
  private reconnectTimer: number | null = null;
  private identity: { userId: string; userName: string } | null = null;
  private queue: string[] = [];

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${proto}://${window.location.host}/ws`;
    try {
      this.ws = new WebSocket(url);
    } catch {
      return;
    }

    this.ws.onopen = () => {
      if (this.identity) {
        this.ws?.send(JSON.stringify({ type: 'identity', ...this.identity }));
      }
      while (this.queue.length > 0) {
        const msg = this.queue.shift();
        if (msg) this.ws?.send(msg);
      }
    };

    this.ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(String(ev.data)) as Record<string, unknown>;
        for (const fn of this.listeners) fn(data);
      } catch {
        // ignore malformed packets
      }
    };

    this.ws.onclose = () => {
      if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = window.setTimeout(() => this.connect(), 3000);
    };
  }

  identify(userId: string, userName: string) {
    this.identity = { userId, userName };
    this.send({ type: 'identity', userId, userName });
  }

  send(payload: Record<string, unknown>) {
    const raw = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(raw);
    } else {
      if (this.queue.length < 30) this.queue.push(raw);
      this.connect();
    }
  }

  subscribe(fn: WsListener): () => void {
    this.connect();
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
}

export const realtime = new VitaRealtimeClient();

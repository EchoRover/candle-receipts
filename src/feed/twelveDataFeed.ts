import { FeedStatus, HistoryBar, PriceTick } from "../core/types.js";

export interface FeedEvents {
  price(symbol: string, tick: PriceTick): void;
  status(status: FeedStatus): void;
}

const SOCKET_URL = "wss://ws.twelvedata.com/v1/quotes/price";
const REST_URL = "https://api.twelvedata.com/time_series";
const HEARTBEAT_SECONDS = 10;
const STALE_AFTER_SECONDS = 15;
const MAX_BACKOFF_SECONDS = 30;

export async function fetchHistory(apiKey: string, symbol: string, bars = 1500, endTime?: number): Promise<HistoryBar[]> {
  const params = new URLSearchParams({ symbol, interval: "1min", outputsize: String(bars), timezone: "UTC", apikey: apiKey });
  if (endTime) params.set("end_date", new Date(endTime * 1000).toISOString().slice(0, 19).replace("T", " "));
  const response = await fetch(`${REST_URL}?${params}`);
  const body = await response.json();
  if (body.status !== "ok") throw new Error(body.message ?? "history request failed");
  return (body.values as Array<Record<string, string>>)
    .map((row) => ({
      time: Date.parse(row.datetime.replace(" ", "T") + "Z") / 1000,
      open: Number(row.open),
      high: Number(row.high),
      low: Number(row.low),
      close: Number(row.close),
    }))
    .reverse();
}

export class TwelveDataFeed {
  private socket: WebSocket | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private staleTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private lastMessageAt = 0;
  private stopped = false;

  constructor(private readonly apiKey: string, private readonly symbols: string[], private readonly events: FeedEvents) {}

  start(): void {
    this.stopped = false;
    this.open();
  }

  dropConnectionForDemo(): void {
    this.socket?.close();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimers();
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }
    this.events.status("offline");
  }

  private open(): void {
    this.events.status(this.attempts === 0 ? "connecting" : "reconnecting");
    const socket = new WebSocket(`${SOCKET_URL}?apikey=${encodeURIComponent(this.apiKey)}`);
    this.socket = socket;
    socket.onopen = () => {
      this.attempts = 0;
      socket.send(JSON.stringify({ action: "subscribe", params: { symbols: this.symbols.join(",") } }));
      this.lastMessageAt = Date.now();
      this.heartbeatTimer = setInterval(() => socket.send(JSON.stringify({ action: "heartbeat" })), HEARTBEAT_SECONDS * 1000);
      this.staleTimer = setInterval(() => this.checkStale(), 1000);
    };
    socket.onmessage = (message) => {
      this.lastMessageAt = Date.now();
      const data = JSON.parse(String(message.data));
      if (data.event === "subscribe-status") this.events.status("live");
      if (data.event === "price") {
        this.events.status("live");
        this.events.price(data.symbol, { time: data.timestamp, price: Number(data.price) });
      }
    };
    socket.onclose = () => this.scheduleReconnect();
    socket.onerror = () => socket.close();
  }

  private checkStale(): void {
    if (Date.now() - this.lastMessageAt > STALE_AFTER_SECONDS * 1000) this.events.status("stale");
  }

  private scheduleReconnect(): void {
    this.clearTimers();
    if (this.stopped) return;
    this.events.status("reconnecting");
    const delaySeconds = Math.min(MAX_BACKOFF_SECONDS, 2 ** this.attempts);
    this.attempts += 1;
    this.reconnectTimer = setTimeout(() => this.open(), delaySeconds * 1000);
  }

  private clearTimers(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.staleTimer) clearInterval(this.staleTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.heartbeatTimer = this.staleTimer = this.reconnectTimer = null;
  }
}

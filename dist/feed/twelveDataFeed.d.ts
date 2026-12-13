import { FeedStatus, HistoryBar, PriceTick } from "../core/types.js";
export interface FeedEvents {
    price(symbol: string, tick: PriceTick): void;
    status(status: FeedStatus): void;
}
export declare function fetchHistory(apiKey: string, symbol: string, bars?: number, endTime?: number): Promise<HistoryBar[]>;
export declare class TwelveDataFeed {
    private readonly apiKey;
    private readonly symbols;
    private readonly events;
    private socket;
    private heartbeatTimer;
    private staleTimer;
    private reconnectTimer;
    private attempts;
    private lastMessageAt;
    private stopped;
    constructor(apiKey: string, symbols: string[], events: FeedEvents);
    start(): void;
    dropConnectionForDemo(): void;
    stop(): void;
    private open;
    private checkStale;
    private scheduleReconnect;
    private clearTimers;
}

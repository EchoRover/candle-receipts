export type CandleSource = "history" | "live" | "rebuilt";
export interface Candle {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    source: CandleSource;
    priceCount: number;
    repeatsDropped: number;
    latePrices: number;
    path: number[];
}
export interface PriceTick {
    time: number;
    price: number;
}
export interface HistoryBar {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
}
export type FeedStatus = "connecting" | "live" | "stale" | "reconnecting" | "offline";
export interface TimeRange {
    start: number;
    end: number;
}
export type GapKind = "market" | "feed";
export interface Gap extends TimeRange {
    kind: GapKind;
}
export declare const BASE_SECONDS = 60;
export declare const MAX_PATH_POINTS = 240;

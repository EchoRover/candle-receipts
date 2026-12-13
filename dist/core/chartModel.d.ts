import { AddPriceResult } from "./candleStore.js";
import { PriceRange, TimeViewport } from "./scales.js";
import { Candle, FeedStatus, Gap, HistoryBar, PriceTick, TimeRange } from "./types.js";
export declare const TIMEFRAMES: Record<string, number>;
export interface Crosshair {
    x: number;
    y: number;
}
export interface Frame {
    width: number;
    height: number;
    secondsPerCandle: number;
    viewport: TimeViewport;
    priceRange: PriceRange;
    candles: readonly Candle[];
    gaps: Gap[];
    outages: TimeRange[];
    hovered: Candle | null;
    crosshair: Crosshair | null;
    feedStatus: FeedStatus;
    followingLive: boolean;
    newCandlesWhileAway: number;
    lastPrice: number | null;
}
export declare class ChartModel {
    private readonly store;
    private view;
    private viewport;
    private priceRange;
    private width;
    private height;
    private crosshair;
    private feedStatus;
    private followingLive;
    private newCandlesWhileAway;
    setSize(width: number, height: number): void;
    setHistory(bars: readonly HistoryBar[], source?: "history" | "rebuilt"): void;
    addPrice(tick: PriceTick): AddPriceResult;
    setFeedStatus(status: FeedStatus, now: number): {
        start: number;
        end: number;
    } | null;
    setTimeframe(secondsPerCandle: number): void;
    timeframe(): number;
    panBy(pixels: number): void;
    zoomAt(x: number, factor: number): void;
    resumeLive(): void;
    setCrosshair(point: Crosshair | null): void;
    resetPriceScale(): void;
    frame(): Frame;
    private outagesIncludingCurrent;
    private hoveredCandle;
    private snapToLive;
}

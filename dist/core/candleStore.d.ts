import { Candle, CandleSource, HistoryBar, PriceTick, TimeRange } from "./types.js";
export declare function bucketStart(time: number, secondsPerCandle: number): number;
export declare function findIndexAtOrAfter(candles: readonly Candle[], time: number): number;
export type AddPriceResult = "new-candle" | "updated" | "late" | "repeat" | "too-old";
export declare class CandleStore {
    private readonly candles;
    private lastTick;
    private readonly outages;
    private outageStartedAt;
    all(): readonly Candle[];
    last(): Candle | undefined;
    feedOutages(): readonly TimeRange[];
    setHistory(bars: readonly HistoryBar[], source?: CandleSource): number[];
    addPrice(tick: PriceTick): AddPriceResult;
    markFeedDown(now: number): void;
    markFeedUp(now: number): TimeRange | null;
    currentOutageStart(): number | null;
}

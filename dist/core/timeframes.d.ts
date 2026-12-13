import { Candle, Gap, TimeRange } from "./types.js";
export declare function mergeCandles(time: number, parts: readonly Candle[]): Candle;
export declare class TimeframeView {
    readonly secondsPerCandle: number;
    private candles;
    constructor(secondsPerCandle: number);
    all(): readonly Candle[];
    rebuildAll(base: readonly Candle[]): void;
    refreshBucketOf(base: readonly Candle[], baseTime: number): void;
    gapsBetween(from: number, to: number, outages: readonly TimeRange[]): Gap[];
}

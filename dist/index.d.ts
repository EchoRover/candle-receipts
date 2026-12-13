import { TIMEFRAMES } from "./core/chartModel.js";
import { FeedStatus, HistoryBar, PriceTick, TimeRange } from "./core/types.js";
import { Theme } from "./render/canvasRenderer.js";
export { ChartModel, TIMEFRAMES } from "./core/chartModel.js";
export * from "./core/types.js";
export { TwelveDataFeed, fetchHistory } from "./feed/twelveDataFeed.js";
export { SimulatedFeed } from "./feed/simulatedFeed.js";
export interface ChartOptions {
    theme?: Theme;
    autoResize?: boolean;
    onLiveFollowChange?(following: boolean, newCandles: number): void;
    onFrameDrawn?(milliseconds: number, candlesDrawn: number): void;
}
export interface DestroyReport {
    listenersRemoved: number;
    animationFramesCancelled: number;
    observersDisconnected: number;
    canvasesRemoved: number;
    timersCleared: number;
}
export interface Chart {
    setHistory(bars: readonly HistoryBar[]): void;
    fillGap(bars: readonly HistoryBar[]): void;
    pushPrice(tick: PriceTick): string;
    setFeedStatus(status: FeedStatus): TimeRange | null;
    setTimeframe(name: keyof typeof TIMEFRAMES | number): void;
    backToLive(): void;
    resize(width?: number, height?: number): void;
    destroy(): DestroyReport;
}
export declare function createChart(container: HTMLElement, options?: ChartOptions): Chart;

import { Candle } from "./types.js";
export interface TimeViewport {
    rightEdgeTime: number;
    secondsPerPixel: number;
}
export declare function timeToX(viewport: TimeViewport, width: number, time: number): number;
export declare function xToTime(viewport: TimeViewport, width: number, x: number): number;
export declare function visibleTimeRange(viewport: TimeViewport, width: number): {
    start: number;
    end: number;
};
export declare function zoomAround(viewport: TimeViewport, width: number, anchorX: number, factor: number, limits: {
    min: number;
    max: number;
}): TimeViewport;
export declare function panByPixels(viewport: TimeViewport, pixels: number): TimeViewport;
export interface PriceRange {
    low: number;
    high: number;
}
export declare function priceToY(range: PriceRange, height: number, price: number): number;
export declare function yToPrice(range: PriceRange, height: number, y: number): number;
export declare function visiblePriceExtent(candles: readonly Candle[]): PriceRange | null;
export declare function calmPriceRange(current: PriceRange | null, visible: PriceRange): PriceRange;
export declare function niceStep(span: number, targetTicks: number): number;

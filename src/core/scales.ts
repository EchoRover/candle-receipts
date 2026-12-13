import { Candle } from "./types.js";

export interface TimeViewport {
  rightEdgeTime: number;
  secondsPerPixel: number;
}

export function timeToX(viewport: TimeViewport, width: number, time: number): number {
  return width - (viewport.rightEdgeTime - time) / viewport.secondsPerPixel;
}

export function xToTime(viewport: TimeViewport, width: number, x: number): number {
  return viewport.rightEdgeTime - (width - x) * viewport.secondsPerPixel;
}

export function visibleTimeRange(viewport: TimeViewport, width: number): { start: number; end: number } {
  return { start: xToTime(viewport, width, 0), end: viewport.rightEdgeTime };
}

export function zoomAround(viewport: TimeViewport, width: number, anchorX: number, factor: number, limits: { min: number; max: number }): TimeViewport {
  const anchorTime = xToTime(viewport, width, anchorX);
  const secondsPerPixel = Math.min(limits.max, Math.max(limits.min, viewport.secondsPerPixel * factor));
  return { secondsPerPixel, rightEdgeTime: anchorTime + (width - anchorX) * secondsPerPixel };
}

export function panByPixels(viewport: TimeViewport, pixels: number): TimeViewport {
  return { ...viewport, rightEdgeTime: viewport.rightEdgeTime - pixels * viewport.secondsPerPixel };
}

export interface PriceRange {
  low: number;
  high: number;
}

export function priceToY(range: PriceRange, height: number, price: number): number {
  return height - ((price - range.low) / (range.high - range.low)) * height;
}

export function yToPrice(range: PriceRange, height: number, y: number): number {
  return range.low + ((height - y) / height) * (range.high - range.low);
}

export function visiblePriceExtent(candles: readonly Candle[]): PriceRange | null {
  if (candles.length === 0) return null;
  let low = Infinity;
  let high = -Infinity;
  for (const candle of candles) {
    if (candle.low < low) low = candle.low;
    if (candle.high > high) high = candle.high;
  }
  return { low, high };
}

const PADDING_SHARE = 0.12;
const TOO_LOOSE_RATIO = 2.5;

export function calmPriceRange(current: PriceRange | null, visible: PriceRange): PriceRange {
  const visibleSpan = Math.max(visible.high - visible.low, Math.abs(visible.high) * 1e-6, 1e-9);
  const fitted = { low: visible.low - visibleSpan * PADDING_SHARE, high: visible.high + visibleSpan * PADDING_SHARE };
  if (!current) return fitted;
  const stillContains = visible.low >= current.low && visible.high <= current.high;
  const tooLoose = current.high - current.low > visibleSpan * (1 + 2 * PADDING_SHARE) * TOO_LOOSE_RATIO;
  return stillContains && !tooLoose ? current : fitted;
}

export function niceStep(span: number, targetTicks: number): number {
  const rough = span / targetTicks;
  const power = 10 ** Math.floor(Math.log10(rough));
  const scaled = rough / power;
  const nice = scaled < 1.5 ? 1 : scaled < 3 ? 2 : scaled < 7 ? 5 : 10;
  return nice * power;
}

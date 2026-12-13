import { AddPriceResult, CandleStore, findIndexAtOrAfter } from "./candleStore.js";
import { calmPriceRange, panByPixels, PriceRange, TimeViewport, visiblePriceExtent, visibleTimeRange, xToTime, zoomAround } from "./scales.js";
import { TimeframeView } from "./timeframes.js";
import { BASE_SECONDS, Candle, FeedStatus, Gap, HistoryBar, PriceTick, TimeRange } from "./types.js";

export const TIMEFRAMES: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600 };

const DEFAULT_CANDLE_PIXELS = 9;
const RIGHT_MARGIN_CANDLES = 4;
const MIN_CANDLE_PIXELS = 1.5;
const MAX_CANDLE_PIXELS = 60;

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

export class ChartModel {
  private readonly store = new CandleStore();
  private view: TimeframeView = new TimeframeView(BASE_SECONDS);
  private viewport: TimeViewport = { rightEdgeTime: 0, secondsPerPixel: BASE_SECONDS / DEFAULT_CANDLE_PIXELS };
  private priceRange: PriceRange | null = null;
  private width = 0;
  private height = 0;
  private crosshair: Crosshair | null = null;
  private feedStatus: FeedStatus = "connecting";
  private followingLive = true;
  private newCandlesWhileAway = 0;

  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    if (this.followingLive) this.snapToLive();
  }

  setHistory(bars: readonly HistoryBar[], source: "history" | "rebuilt" = "history"): void {
    this.store.setHistory(bars, source);
    this.view.rebuildAll(this.store.all());
    if (this.followingLive) this.snapToLive();
  }

  addPrice(tick: PriceTick): AddPriceResult {
    const result = this.store.addPrice(tick);
    if (result === "repeat" || result === "too-old") return result;
    this.view.refreshBucketOf(this.store.all(), tick.time);
    if (result === "new-candle" && !this.followingLive) this.newCandlesWhileAway += 1;
    if (this.followingLive) this.snapToLive();
    return result;
  }

  setFeedStatus(status: FeedStatus, now: number): { start: number; end: number } | null {
    this.feedStatus = status;
    if (status === "reconnecting" || status === "offline") this.store.markFeedDown(now);
    if (status === "live") return this.store.markFeedUp(now);
    return null;
  }

  setTimeframe(secondsPerCandle: number): void {
    const centerTime = xToTime(this.viewport, this.width, this.width / 2);
    const candlePixels = this.view.secondsPerCandle / this.viewport.secondsPerPixel;
    this.view = new TimeframeView(secondsPerCandle);
    this.view.rebuildAll(this.store.all());
    const secondsPerPixel = secondsPerCandle / candlePixels;
    this.viewport = { secondsPerPixel, rightEdgeTime: centerTime + (this.width / 2) * secondsPerPixel };
    this.priceRange = null;
    if (this.followingLive) this.snapToLive();
  }

  timeframe(): number {
    return this.view.secondsPerCandle;
  }

  panBy(pixels: number): void {
    this.viewport = panByPixels(this.viewport, pixels);
    const newest = this.view.all()[this.view.all().length - 1];
    const liveEdge = newest ? newest.time + this.view.secondsPerCandle * RIGHT_MARGIN_CANDLES : Infinity;
    if (this.viewport.rightEdgeTime >= liveEdge) this.resumeLive();
    else this.followingLive = false;
  }

  zoomAt(x: number, factor: number): void {
    const perCandle = this.view.secondsPerCandle;
    const limits = { min: perCandle / MAX_CANDLE_PIXELS, max: perCandle / MIN_CANDLE_PIXELS };
    const anchorX = this.followingLive ? this.width - RIGHT_MARGIN_CANDLES * (perCandle / this.viewport.secondsPerPixel) : x;
    this.viewport = zoomAround(this.viewport, this.width, anchorX, factor, limits);
    if (this.followingLive) this.snapToLive();
  }

  resumeLive(): void {
    this.followingLive = true;
    this.newCandlesWhileAway = 0;
    this.snapToLive();
  }

  setCrosshair(point: Crosshair | null): void {
    this.crosshair = point;
  }

  resetPriceScale(): void {
    this.priceRange = null;
  }

  frame(): Frame {
    const range = visibleTimeRange(this.viewport, this.width);
    const all = this.view.all();
    const perCandle = this.view.secondsPerCandle;
    const from = findIndexAtOrAfter(all, range.start - perCandle);
    const to = findIndexAtOrAfter(all, range.end + perCandle);
    const candles = all.slice(from, to);
    const extent = visiblePriceExtent(candles);
    if (extent) this.priceRange = calmPriceRange(this.priceRange, extent);
    const outages = this.outagesIncludingCurrent();
    const gaps = this.view.gapsBetween(range.start, range.end, outages);
    const visibleOutages = outages.filter((outage) => outage.end > range.start && outage.start < range.end);
    return {
      width: this.width,
      height: this.height,
      secondsPerCandle: perCandle,
      viewport: { ...this.viewport },
      priceRange: this.priceRange ?? { low: 0, high: 1 },
      candles,
      gaps,
      outages: visibleOutages,
      hovered: this.hoveredCandle(candles),
      crosshair: this.crosshair,
      feedStatus: this.feedStatus,
      followingLive: this.followingLive,
      newCandlesWhileAway: this.newCandlesWhileAway,
      lastPrice: this.store.last()?.close ?? null,
    };
  }

  private outagesIncludingCurrent(): TimeRange[] {
    const outages = [...this.store.feedOutages()];
    const openStart = this.store.currentOutageStart();
    if (openStart !== null) outages.push({ start: openStart, end: Date.now() / 1000 });
    return outages;
  }

  private hoveredCandle(candles: readonly Candle[]): Candle | null {
    if (!this.crosshair) return null;
    const time = xToTime(this.viewport, this.width, this.crosshair.x);
    const perCandle = this.view.secondsPerCandle;
    return candles.find((candle) => time >= candle.time && time < candle.time + perCandle) ?? null;
  }

  private snapToLive(): void {
    const newest = this.view.all()[this.view.all().length - 1];
    if (!newest) return;
    const perCandle = this.view.secondsPerCandle;
    this.viewport = { ...this.viewport, rightEdgeTime: newest.time + perCandle * RIGHT_MARGIN_CANDLES };
  }
}

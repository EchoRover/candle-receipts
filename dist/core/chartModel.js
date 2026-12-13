import { CandleStore, findIndexAtOrAfter } from "./candleStore.js";
import { calmPriceRange, panByPixels, visiblePriceExtent, visibleTimeRange, xToTime, zoomAround } from "./scales.js";
import { TimeframeView } from "./timeframes.js";
import { BASE_SECONDS } from "./types.js";
export const TIMEFRAMES = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600 };
const DEFAULT_CANDLE_PIXELS = 9;
const RIGHT_MARGIN_CANDLES = 4;
const MIN_CANDLE_PIXELS = 1.5;
const MAX_CANDLE_PIXELS = 60;
export class ChartModel {
    constructor() {
        this.store = new CandleStore();
        this.view = new TimeframeView(BASE_SECONDS);
        this.viewport = { rightEdgeTime: 0, secondsPerPixel: BASE_SECONDS / DEFAULT_CANDLE_PIXELS };
        this.priceRange = null;
        this.width = 0;
        this.height = 0;
        this.crosshair = null;
        this.feedStatus = "connecting";
        this.followingLive = true;
        this.newCandlesWhileAway = 0;
    }
    setSize(width, height) {
        this.width = width;
        this.height = height;
        if (this.followingLive)
            this.snapToLive();
    }
    setHistory(bars, source = "history") {
        this.store.setHistory(bars, source);
        this.view.rebuildAll(this.store.all());
        if (this.followingLive)
            this.snapToLive();
    }
    addPrice(tick) {
        const result = this.store.addPrice(tick);
        if (result === "repeat" || result === "too-old")
            return result;
        this.view.refreshBucketOf(this.store.all(), tick.time);
        if (result === "new-candle" && !this.followingLive)
            this.newCandlesWhileAway += 1;
        if (this.followingLive)
            this.snapToLive();
        return result;
    }
    setFeedStatus(status, now) {
        this.feedStatus = status;
        if (status === "reconnecting" || status === "offline")
            this.store.markFeedDown(now);
        if (status === "live")
            return this.store.markFeedUp(now);
        return null;
    }
    setTimeframe(secondsPerCandle) {
        const centerTime = xToTime(this.viewport, this.width, this.width / 2);
        const candlePixels = this.view.secondsPerCandle / this.viewport.secondsPerPixel;
        this.view = new TimeframeView(secondsPerCandle);
        this.view.rebuildAll(this.store.all());
        const secondsPerPixel = secondsPerCandle / candlePixels;
        this.viewport = { secondsPerPixel, rightEdgeTime: centerTime + (this.width / 2) * secondsPerPixel };
        this.priceRange = null;
        if (this.followingLive)
            this.snapToLive();
    }
    timeframe() {
        return this.view.secondsPerCandle;
    }
    panBy(pixels) {
        this.viewport = panByPixels(this.viewport, pixels);
        const newest = this.view.all()[this.view.all().length - 1];
        const liveEdge = newest ? newest.time + this.view.secondsPerCandle * RIGHT_MARGIN_CANDLES : Infinity;
        if (this.viewport.rightEdgeTime >= liveEdge)
            this.resumeLive();
        else
            this.followingLive = false;
    }
    zoomAt(x, factor) {
        const perCandle = this.view.secondsPerCandle;
        const limits = { min: perCandle / MAX_CANDLE_PIXELS, max: perCandle / MIN_CANDLE_PIXELS };
        const anchorX = this.followingLive ? this.width - RIGHT_MARGIN_CANDLES * (perCandle / this.viewport.secondsPerPixel) : x;
        this.viewport = zoomAround(this.viewport, this.width, anchorX, factor, limits);
        if (this.followingLive)
            this.snapToLive();
    }
    resumeLive() {
        this.followingLive = true;
        this.newCandlesWhileAway = 0;
        this.snapToLive();
    }
    setCrosshair(point) {
        this.crosshair = point;
    }
    resetPriceScale() {
        this.priceRange = null;
    }
    frame() {
        const range = visibleTimeRange(this.viewport, this.width);
        const all = this.view.all();
        const perCandle = this.view.secondsPerCandle;
        const from = findIndexAtOrAfter(all, range.start - perCandle);
        const to = findIndexAtOrAfter(all, range.end + perCandle);
        const candles = all.slice(from, to);
        const extent = visiblePriceExtent(candles);
        if (extent)
            this.priceRange = calmPriceRange(this.priceRange, extent);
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
    outagesIncludingCurrent() {
        const outages = [...this.store.feedOutages()];
        const openStart = this.store.currentOutageStart();
        if (openStart !== null)
            outages.push({ start: openStart, end: Date.now() / 1000 });
        return outages;
    }
    hoveredCandle(candles) {
        if (!this.crosshair)
            return null;
        const time = xToTime(this.viewport, this.width, this.crosshair.x);
        const perCandle = this.view.secondsPerCandle;
        return candles.find((candle) => time >= candle.time && time < candle.time + perCandle) ?? null;
    }
    snapToLive() {
        const newest = this.view.all()[this.view.all().length - 1];
        if (!newest)
            return;
        const perCandle = this.view.secondsPerCandle;
        this.viewport = { ...this.viewport, rightEdgeTime: newest.time + perCandle * RIGHT_MARGIN_CANDLES };
    }
}
//# sourceMappingURL=chartModel.js.map
import { bucketStart, findIndexAtOrAfter } from "./candleStore.js";
import { BASE_SECONDS, MAX_PATH_POINTS } from "./types.js";
function mergedSource(sources) {
    if (sources.includes("rebuilt"))
        return "rebuilt";
    if (sources.every((source) => source === "history"))
        return "history";
    return "live";
}
export function mergeCandles(time, parts) {
    const path = [];
    for (const part of parts) {
        for (const price of part.path)
            if (path.length < MAX_PATH_POINTS)
                path.push(price);
    }
    return {
        time,
        open: parts[0].open,
        high: Math.max(...parts.map((part) => part.high)),
        low: Math.min(...parts.map((part) => part.low)),
        close: parts[parts.length - 1].close,
        source: mergedSource(parts.map((part) => part.source)),
        priceCount: parts.reduce((sum, part) => sum + part.priceCount, 0),
        repeatsDropped: parts.reduce((sum, part) => sum + part.repeatsDropped, 0),
        latePrices: parts.reduce((sum, part) => sum + part.latePrices, 0),
        path,
    };
}
export class TimeframeView {
    constructor(secondsPerCandle) {
        this.secondsPerCandle = secondsPerCandle;
        this.candles = [];
    }
    all() {
        return this.candles;
    }
    rebuildAll(base) {
        this.candles = [];
        let bucket = [];
        let bucketTime = Number.NaN;
        for (const candle of base) {
            const time = bucketStart(candle.time, this.secondsPerCandle);
            if (time !== bucketTime && bucket.length > 0) {
                this.candles.push(this.secondsPerCandle === BASE_SECONDS ? bucket[0] : mergeCandles(bucketTime, bucket));
                bucket = [];
            }
            bucketTime = time;
            bucket.push(candle);
        }
        if (bucket.length > 0)
            this.candles.push(this.secondsPerCandle === BASE_SECONDS ? bucket[0] : mergeCandles(bucketTime, bucket));
    }
    refreshBucketOf(base, baseTime) {
        const time = bucketStart(baseTime, this.secondsPerCandle);
        const from = findIndexAtOrAfter(base, time);
        const to = findIndexAtOrAfter(base, time + this.secondsPerCandle);
        if (from === to)
            return;
        const merged = this.secondsPerCandle === BASE_SECONDS ? base[from] : mergeCandles(time, base.slice(from, to));
        const index = findIndexAtOrAfter(this.candles, time);
        if (this.candles[index]?.time === time)
            this.candles[index] = merged;
        else
            this.candles.splice(index, 0, merged);
    }
    gapsBetween(from, to, outages) {
        const gaps = [];
        const start = Math.max(0, findIndexAtOrAfter(this.candles, from) - 1);
        const end = Math.min(this.candles.length - 1, findIndexAtOrAfter(this.candles, to));
        for (let index = start; index < end; index++) {
            const gapStart = this.candles[index].time + this.secondsPerCandle;
            const gapEnd = this.candles[index + 1].time;
            if (gapEnd <= gapStart)
                continue;
            const touchesOutage = outages.some((outage) => outage.start < gapEnd && outage.end > gapStart);
            gaps.push({ start: gapStart, end: gapEnd, kind: touchesOutage ? "feed" : "market" });
        }
        return gaps;
    }
}
//# sourceMappingURL=timeframes.js.map
import { BASE_SECONDS, Candle, CandleSource, HistoryBar, MAX_PATH_POINTS, PriceTick, TimeRange } from "./types.js";

export function bucketStart(time: number, secondsPerCandle: number): number {
  return Math.floor(time / secondsPerCandle) * secondsPerCandle;
}

export function findIndexAtOrAfter(candles: readonly Candle[], time: number): number {
  let low = 0;
  let high = candles.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (candles[middle].time < time) low = middle + 1;
    else high = middle;
  }
  return low;
}

function candleFromBar(bar: HistoryBar, source: CandleSource): Candle {
  return { ...bar, source, priceCount: 0, repeatsDropped: 0, latePrices: 0, path: [] };
}

export type AddPriceResult = "new-candle" | "updated" | "late" | "repeat" | "too-old";

export class CandleStore {
  private readonly candles: Candle[] = [];
  private lastTick: PriceTick | null = null;
  private readonly outages: TimeRange[] = [];
  private outageStartedAt: number | null = null;

  all(): readonly Candle[] {
    return this.candles;
  }

  last(): Candle | undefined {
    return this.candles[this.candles.length - 1];
  }

  feedOutages(): readonly TimeRange[] {
    return this.outages;
  }

  setHistory(bars: readonly HistoryBar[], source: CandleSource = "history"): number[] {
    const changedTimes: number[] = [];
    for (const bar of bars) {
      const time = bucketStart(bar.time, BASE_SECONDS);
      const index = findIndexAtOrAfter(this.candles, time);
      const existing = this.candles[index];
      if (existing && existing.time === time) {
        if (existing.source === "live") continue;
        this.candles[index] = candleFromBar({ ...bar, time }, source);
      } else {
        this.candles.splice(index, 0, candleFromBar({ ...bar, time }, source));
      }
      changedTimes.push(time);
    }
    return changedTimes;
  }

  addPrice(tick: PriceTick): AddPriceResult {
    const time = bucketStart(tick.time, BASE_SECONDS);
    const isRepeat = this.lastTick !== null && this.lastTick.time === tick.time && this.lastTick.price === tick.price;
    const newest = this.last();
    if (isRepeat && newest && newest.time === time) {
      newest.repeatsDropped += 1;
      return "repeat";
    }
    this.lastTick = tick;

    if (!newest || time > newest.time) {
      this.candles.push({
        time, open: tick.price, high: tick.price, low: tick.price, close: tick.price,
        source: "live", priceCount: 1, repeatsDropped: 0, latePrices: 0, path: [tick.price],
      });
      return "new-candle";
    }

    const index = findIndexAtOrAfter(this.candles, time);
    const candle = this.candles[index];
    if (!candle || candle.time !== time) return "too-old";

    candle.high = Math.max(candle.high, tick.price);
    candle.low = Math.min(candle.low, tick.price);
    candle.priceCount += 1;
    if (candle.path.length < MAX_PATH_POINTS) candle.path.push(tick.price);
    if (candle === newest) {
      candle.close = tick.price;
      return "updated";
    }
    candle.latePrices += 1;
    return "late";
  }

  markFeedDown(now: number): void {
    if (this.outageStartedAt === null) this.outageStartedAt = now;
  }

  markFeedUp(now: number): TimeRange | null {
    if (this.outageStartedAt === null) return null;
    const outage = { start: this.outageStartedAt, end: now };
    this.outages.push(outage);
    this.outageStartedAt = null;
    this.lastTick = null;
    return outage;
  }

  currentOutageStart(): number | null {
    return this.outageStartedAt;
  }
}

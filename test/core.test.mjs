import { test } from "node:test";
import assert from "node:assert/strict";
import { CandleStore } from "../dist/core/candleStore.js";
import { TimeframeView } from "../dist/core/timeframes.js";
import { ChartModel } from "../dist/core/chartModel.js";
import { calmPriceRange } from "../dist/core/scales.js";

const minute = (n) => 1_800_000_000 + n * 60;

test("a repeated price in the same minute is dropped and counted, OHLC unchanged", () => {
  const store = new CandleStore();
  store.addPrice({ time: minute(0), price: 100 });
  assert.equal(store.addPrice({ time: minute(0), price: 100 }), "repeat");
  const candle = store.last();
  assert.deepEqual([candle.open, candle.high, candle.low, candle.close], [100, 100, 100, 100]);
  assert.equal(candle.repeatsDropped, 1);
  assert.equal(candle.priceCount, 1);
});

test("a late price for an older minute widens that candle but never moves its close", () => {
  const store = new CandleStore();
  store.addPrice({ time: minute(0), price: 100 });
  store.addPrice({ time: minute(1), price: 101 });
  assert.equal(store.addPrice({ time: minute(0), price: 95 }), "late");
  const first = store.all()[0];
  assert.equal(first.low, 95);
  assert.equal(first.close, 100);
  assert.equal(first.latePrices, 1);
  assert.equal(store.last().close, 101);
});

test("history never overwrites a candle built live", () => {
  const store = new CandleStore();
  store.addPrice({ time: minute(5), price: 100 });
  store.setHistory([{ time: minute(5), open: 1, high: 1, low: 1, close: 1 }]);
  assert.equal(store.last().close, 100);
  assert.equal(store.last().source, "live");
});

test("history arriving out of order is stored sorted", () => {
  const store = new CandleStore();
  store.setHistory([3, 1, 2].map((n) => ({ time: minute(n), open: n, high: n, low: n, close: n })));
  assert.deepEqual(store.all().map((c) => c.close), [1, 2, 3]);
});

test("5m candles built incrementally equal 5m candles built from scratch", () => {
  const store = new CandleStore();
  const incremental = new TimeframeView(300);
  for (let n = 0; n < 23; n++) {
    for (const price of [100 + n, 103 + n, 98 + n]) {
      store.addPrice({ time: minute(n), price });
      incremental.refreshBucketOf(store.all(), minute(n));
    }
  }
  const fresh = new TimeframeView(300);
  fresh.rebuildAll(store.all());
  assert.deepEqual(incremental.all(), fresh.all());
  assert.equal(fresh.all().length, 5);
});

test("a gap during our outage is a feed gap, one outside it is a market gap", () => {
  const store = new CandleStore();
  store.setHistory([0, 3, 10].map((n) => ({ time: minute(n), open: 1, high: 1, low: 1, close: 1 })));
  store.markFeedDown(minute(5));
  store.markFeedUp(minute(9));
  const view = new TimeframeView(60);
  view.rebuildAll(store.all());
  const gaps = view.gapsBetween(minute(0), minute(11), store.feedOutages());
  assert.deepEqual(gaps.map((g) => g.kind), ["market", "feed"]);
});

test("price axis stays still while price stays inside it, refits when it leaves", () => {
  const current = { low: 90, high: 110 };
  assert.equal(calmPriceRange(current, { low: 95, high: 105 }), current);
  assert.notEqual(calmPriceRange(current, { low: 95, high: 120 }), current);
});

test("switching timeframe keeps the same moment in the middle of the screen", () => {
  const model = new ChartModel();
  model.setSize(800, 400);
  model.setHistory(Array.from({ length: 600 }, (_, n) => ({ time: minute(n), open: 1, high: 2, low: 0.5, close: 1.5 })));
  model.panBy(2000);
  const before = model.frame();
  const middleBefore = before.viewport.rightEdgeTime - 400 * before.viewport.secondsPerPixel;
  model.setTimeframe(300);
  const after = model.frame();
  const middleAfter = after.viewport.rightEdgeTime - 400 * after.viewport.secondsPerPixel;
  assert.ok(Math.abs(middleAfter - middleBefore) < 1);
  assert.equal(after.followingLive, false);
});

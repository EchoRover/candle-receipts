# Candle Receipts

A charting library written from scratch for live market data: canvas, TypeScript, zero runtime dependencies, no framework. Built for the Twelve Data full-stack hackathon (13 Dec 2026).

**Idea in one line:** a candle throws information away and hides where it came from. Ours keeps both, cheaply, and only claims what it actually saw.

## Run it

```
npm install && npm run build && npm test
npm run serve        # open http://localhost:8080
```

With no key it runs on a **simulated feed that behaves like the real one** (minute-stamped prices, ~25% repeats, ~3% late prices, outages on demand), so anyone can try it in one click. Paste a Twelve Data key, or open `#key=<key>`, for live BTC/USD or ETH/USD.

`examples/minimal.html` is the smallest embed (vanilla JS, ~20 lines) and exposes `window.harness.stop()`, which returns the `destroy()` report. The demo shows the draw time of every frame (about 1 ms for a full redraw on a laptop).

The key lives in the tab's sessionStorage (or `#key=` in the URL). It is never in the code. A browser key can't be secret from the person using it; the honest fix is a small server proxy, listed under "left out".

## Use it

```ts
import { createChart, fetchHistory, TwelveDataFeed } from "./dist/index.js";

const chart = createChart(document.getElementById("chart"));
chart.setHistory(await fetchHistory(apiKey, "BTC/USD"));
chart.pushPrice({ time: 1797170040, price: 47941.38 });   // returns "updated" | "new-candle" | "late" | "repeat" | "too-old"
chart.setFeedStatus("reconnecting");                      // returns the outage range when it goes back to "live"
chart.fillGap(barsFromHistory);                           // refill after a reconnect, drawn as "rebuilt"
chart.setTimeframe("5m");
chart.resize();                                           // automatic via ResizeObserver unless autoResize: false
chart.destroy();                                          // returns what it cleaned: listeners, frames, observers, canvases
```

The chart never opens a socket itself. The feed (`TwelveDataFeed`) is a separate adapter, so a test harness can push any prices it likes.

## Architecture

```
src/core/     pure TypeScript, no DOM, no timers. The part you'd port to Flutter.
  candleStore.ts   sorted 1-minute candles; addPrice() is the ONLY place duplicates,
                   late prices and gaps are decided
  timeframes.ts    5m/15m/1h are built from the 1m candles (one source of truth)
  scales.ts        time <-> x, price <-> y, the calm price axis
  chartModel.ts    viewport, crosshair, follow-live, timeframe switch; frame() returns
                   everything a renderer needs, sliced to the visible range
src/render/   canvas only. Two canvases: candles redraw when data or view changes,
              the crosshair layer redraws on mouse move without touching candles.
src/input/    pointer events (mouse, touch, pen the same way), wheel, pinch.
src/feed/     Twelve Data WebSocket + REST: heartbeat every 10 s, backoff reconnect,
              stale detection after 15 s of silence. SimulatedFeed: same events,
              seeded, so a demo or test is repeatable without a key.
src/index.ts  createChart(): wires the layers, one requestAnimationFrame with dirty flags.
```

## Decisions (and what I rejected)

**What the feed really does (tested before building).** Live prices are stamped to the minute: every price inside a minute has the same timestamp. The same price arrives twice in a row often. History has no volume. So the smallest honest candle is 1 minute, and "duplicate" can only mean "same timestamp, same price as the last one".

**Duplicates.** A repeat of the last price can't change open, high, low or close, so dropping it is lossless for the candle. We count it instead of hiding it.

**Out of order.** A late price goes into its own minute's candle by binary search. It can widen high/low but never moves the close, because with minute-stamped prices we can't know it was the last one.

**History vs live.** History never overwrites a candle we built live: we saw those prices ourselves.

**Timeframes from 1m, not separate requests.** Switching 1m to 5m and back gives exactly the same candles; a test checks that the incremental 5m candles equal 5m built from scratch. Rejected: asking the API for each timeframe, because two sources can disagree and the chart would jump.

**Calm price axis.** TradingView users have complained for years that autoscale jumps with every new candle. Ours only refits when price leaves the current range or the range gets 2.5x too loose. Double-click resets.

**Keep your place.** Switching timeframe keeps the same moment in the middle of the screen. TradingView has this as an opt-in setting since Nov 2024; here it's the default. Panning back stops auto-scroll; a "back to live (N new)" button appears.

**Draw only what's visible.** `frame()` slices the visible candles by binary search; the renderer never loops over the whole history.

## The two features TradingView doesn't have

1. **Candle receipts.** Every candle knows its source: from history, built live from N prices, or rebuilt from history after our feed dropped. A gap where our feed was down is hatched red ("our feed was down"); a gap where the market had no trades is a faint grey band. TradingView draws both the same, so you can't tell a quiet market from a broken connection.
2. **Inside the candle.** A 1-minute candle is ~60 prices squashed into four numbers, and it throws away their order: "up then crash" and "crash then recover" can be the same candle. For candles we built live, hover shows the price path in arrival order. History candles say "no inside data" instead of pretending.

Both come from one change in the core: each candle carries its source and (capped at 240 points) its path.

## Left out on purpose

Indicators, drawing tools, multiple panes, volume (the feed has none), a server proxy for the API key. The brief said "reliably, not broadly".

## Tests

`npm test`: repeats, late prices, sorted history, live beats history, 5m incremental == 5m rebuilt, feed gap vs market gap, calm price axis, keep-place on timeframe switch.

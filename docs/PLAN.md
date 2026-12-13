# Twelve Data Sunday: plan (13 Dec, written 17:55)

## Clock
| When | What |
|---|---|
| 17:55-18:25 | Pick your 2 features (below). I start building the engine around them. |
| 18:30-~19:15 | Viva. I keep building. |
| 19:15-19:30 | You read the code, run it, **last commit by 19:30**. |
| 19:30-20:15 | Record the demo video (max 5 min, YouTube unlisted). |
| by 20:30 | Google form: forms.gle/16wB34muQrE2aFa59 (repo, video, AI transcripts: mandatory, not scored). |

## The task in one line
Our own canvas charting library, no chart libs, no framework. History + live feed, pan/zoom/crosshair/timeframes, survives reconnects/duplicates/out-of-order/gaps, separate layers so the core could be ported to Flutter, clean `destroy()`, and **2 features that TradingView lacks or does badly**. Graded on whether you can defend every choice.

## Feed facts (tested 17:54 with your key)
- History: `GET api.twelvedata.com/time_series?symbol=BTC/USD&interval=1min` gives OHLC, **no volume**, UTC datetimes, newest first.
- Live: `wss://ws.twelvedata.com/v1/quotes/price`, subscribe `BTC/USD,ETH/USD`. About 1 price/sec per symbol.
- **The live timestamp is floored to the minute** (every price in a minute had the same `timestamp`). So the feed can't build sub-minute candles from its own time. Smallest honest timeframe = 1 minute.
- **The same price often comes twice in a row** (real duplicates, the spec isn't joking).
- From Thursday's research: max 3 connections, heartbeat every 10 s, prices only (we build the candles).

## Architecture (4 layers, the part they grade hardest)
```
core/        pure TypeScript, no DOM. Could be ported to Dart line by line.
  candles.ts     sorted candle array; addPrice() upserts by bucket time
                 (binary search) -> duplicates and out-of-order handled in ONE place
  timeScale.ts   viewport = {rightEdgeTime, pixelsPerCandle}; timeToX / xToTime
  priceScale.ts  min/max over VISIBLE candles only + padding; priceToY / yToPrice
  chartState.ts  timeframe, viewport, crosshair, feed status
feed/        WebSocket adapter: reconnect with backoff, heartbeat, resubscribe,
             refetch history for the gap after a reconnect
render/      canvas. Two stacked canvases: candles (redrawn when data/view changes)
             and overlay (crosshair, redrawn on mouse move, cheap). One
             requestAnimationFrame with a dirty flag, so 1 price/sec never flickers.
input/       pointer events (mouse + touch the same way), wheel zoom, pinch, drag pan
index.ts     createChart(element, options) -> { setHistory, pushPrice,
             setTimeframe, resize, destroy }
```
`destroy()` = cancel the animation frame, disconnect the ResizeObserver, remove every listener, close the socket. A demo button calls it and shows the count of what got cleaned.

## Research (18:00, round 2) and what it changed

Evidence, in order of how much I trust it:
- **Developers' top asks on Lightweight Charts** (GitHub, by upvotes): multiple panes 52, markers 26, programmatic crosshair (to sync charts) 23, draggable price lines 22, smooth price-jump animation 17, marker tooltips 13, drag the price axis to zoom it 7 (KLineChart's top request too, 13), don't join lines across data gaps (#699), countdown to candle close 5. Issue #1521: adding bars while scrolling makes the time axis jump.
- **TradingView users:** autoscale jumping is a 10-year-old complaint (getsatisfaction thread) and still in 2026 guides ("price axis moves when a new candle forms"). Multi-chart sync annoys people when zooming one chart drags the others. Data-gap complaints exist (missing intraday bars, people can't tell a real no-trade gap from a data problem).
- **Kills one of my earlier picks:** TradingView ALREADY has "keep chart position when switching intervals" (blog, Nov 2024, a setting under Scales and lines). Old option 2 is not "missing in TradingView". We still do it, as the default, but it is NOT one of the two wow features.
- TradingView's library also added an "inactivity gaps" option, so "show gaps" alone isn't new either. What it does NOT do: tell you WHY a candle looks the way it does (market had no trades vs OUR feed dropped vs candle rebuilt after reconnect).
- Couldn't read: Reddit (login wall), TradingView's own idea board. So the user-side evidence is thinner than the developer-side.

### Back-and-forth (my reasoning, check it)
- For "measure by dragging": nice, but nobody in the evidence asked for it, and TradingView has a measure tool (shift-click). Weak to defend. **Drop.**
- For "honest feed": the task literally says "stay honest about what can and can't be protected" and "survive reconnects, duplicates, gaps". Making that visible turns the required plumbing into a feature. But "gaps exist" alone is already in TradingView. Sharpen it to **why** a candle is what it is.
- New idea from the feed test: the live feed gives ~60 prices per 1-minute candle, and a candle throws away their ORDER. Did it go up then crash, or crash then recover? Same candle. TradingView can't show this for live candles either. We have the prices anyway.
- These two share one core change: every candle carries where it came from (history / built live / rebuilt after reconnect) and, if built live, its price path. That's the "features fit together" line in the grading.
- Calm price axis has the strongest user evidence (10 years of complaints) and is cheap. Use it as the quality bar, maybe a third feature.

## Recommended 2 (agent's pick, YOUR call)
1. **Candle receipts.** Every candle knows its source: from history, built live from N prices, or rebuilt after a reconnect. Feed gaps (our side) are drawn differently from market gaps (no trades). A live / stale / reconnecting dot. Hover shows "built from 58 prices, 2 duplicates dropped, 1 late price slotted in".
2. **Inside the candle.** Hover (or long-press) a live-built candle: a small path of the prices inside it, in time order, so you see the sequence OHLC hides. History candles honestly say "no inside data".
3. (Quality, not a headline) **Calm price axis**: rescale only when price leaves a band, plus keep-position on timeframe switch by default.

How to defend it in one breath: "Candles throw information away and hide where they came from. Ours keep both, cheaply, and only for candles where we actually have the data."

Open question for you: is "inside the candle" useful to a trader, or just cool? If you think a trader wouldn't use it, swap in calm price axis as feature 2 (it has the most user evidence).

## Old list (before research): pick 2 "beyond TradingView" features
Ranked by value for the time we have. Each line: the pain, then the fix.

1. **Honest feed** (cheap, the engine does it anyway). TradingView draws a candle the same whether data arrived fine or the feed dropped. Ours shows a gap as a hatched gap, marks candles rebuilt after a reconnect, and shows a live / stale / reconnecting dot. Hits the "edge cases" and "stay honest" judging lines directly.
2. **Keep my place on timeframe switch** (cheap). TradingView jumps you back to the latest candles when you change 1m to 5m. Ours keeps the same moment under your cursor/center.
3. **Measure by dragging** (medium). TradingView needs a tool picked first. Ours: right-drag (or two-finger hold on phone) shows change in price, %, time and candle count instantly.
4. **Don't yank me while I'm reading** (cheap). If you've panned back, live prices don't scroll you. A small "back to live (12 new)" button appears instead.
5. **Calm price axis** (cheap). TradingView's autoscale jumps on every spike; ours only rescales when the price leaves a band (hysteresis).

My lean (agent's opinion, not yours): **1 + 2**. Both are cheap, both fit how the engine works, and 1 matches two judging lines word for word. 3 is the most "wow" but costs the most.

## Leaving out on purpose (say this in the video)
Indicators, drawing tools, multiple panes, volume (the feed has none). Reason: 7 hours, and they said "reliably, not broadly".

## Build order (stop where the clock stops; every step leaves something working)
1. core candles + scales, plus a tiny test: duplicates, out-of-order, gaps
2. canvas candles from history
3. live feed adds to the last candle
4. pan / zoom / crosshair / touch
5. timeframe switch (1m, 5m, 15m, built from 1m candles)
6. your 2 features
7. destroy() + demo page + deploy (static, GitHub Pages)

## Video outline (5 min)
1. 30 s: what it is, live on BTC.
2. 90 s: break it on purpose: kill the socket, send a duplicate, an out-of-order price, show it survives.
3. 90 s: the 2 features, each with the pain it fixes.
4. 60 s: architecture: one slide of the 4 layers, why core has no DOM.
5. 30 s: what you left out and why.

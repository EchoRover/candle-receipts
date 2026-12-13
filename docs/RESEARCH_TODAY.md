# Research and findings, 13 Dec

## From Slack #hackathon-sunday (Twelve Data)
- Task posted 12:30 Dubai time (full text in the organisers' repo: https://github.com/mnvx/hackathon-frontend).
- Personal API keys were emailed to each participant (Yury Sokolov, 12:50).
- Submission form (Anna, 14:19): https://forms.gle/16wB34muQrE2aFa59
- Deadlines (Anna, 15:52): **last GitHub commit 19:30**, form **by 20:30** (Dubai, GMT+4).
- Only GitHub + form are needed (Anna, 16:18: "no, that's it").
- Demo video: a YouTube link is fine, **max 5 minutes** (Anna, 16:29).
- "Transcript AI" field: every AI session used, as is. **Mandatory**, doesn't affect the score (Yury, 14:38).
- Questions go in the main channel, not DMs (Anna, 14:44).

## The feed, tested with a real key (17:54)
- History: `GET https://api.twelvedata.com/time_series?symbol=BTC/USD&interval=1min` gives OHLC, **no volume**, UTC datetimes, newest first.
- Live: `wss://ws.twelvedata.com/v1/quotes/price`, subscribe `{"action":"subscribe","params":{"symbols":"BTC/USD,ETH/USD"}}`. About 1 price/sec per symbol.
- **Every live price in a minute carries the same timestamp** (floored to the minute). So 1 minute is the smallest honest candle, and the order of prices inside a minute is only known by arrival.
- **The same price often arrives twice in a row** (8 of 10 BTC messages in one test window were in the same minute; several were exact repeats).
- From the 11 Dec prep: max 3 connections, heartbeat every 10 s, prices only (build candles yourself).

## What users and developers ask for
Developers, Lightweight Charts GitHub issues by upvotes (counted 18:00 via the GitHub search API):
| Upvotes | Issue |
|---|---|
| 52 | Multiple panes (#50) |
| 26 | Markers series (#127) |
| 23 | Setting the crosshair programmatically, i.e. syncing charts (#438) |
| 22 | Drag a price line to change its price (#1086) |
| 17 | Animate price jumps (#567) |
| 13 | Marker tooltip on hover (#1583, open) |
| 7 | Price scale zoom with the wheel over the axis (#1237, open); KLineChart's top request is the same, 13 (#71) |
| 4 | Don't connect line/area across a data gap (#699, open) |
| 5 | Countdown to candle close (#1345) |

Also: Lightweight Charts #1521, "adding points or bars while scrolling leads to timescale jumps".

TradingView users:
- Autoscale jumping: a 10-year-old support thread (https://getsatisfaction.com/tradingview/topics/autoscale_problems) and still in 2026 guides (https://supa.is/article/tradingview-price-scale-range-limit-axis-settings-2026).
- Keep position when switching timeframe: **TradingView already has it** as a setting since Nov 2024 (https://www.tradingview.com/blog/en/lock-chart-position-switch-intervals-48558). So not a "missing" feature; we make it the default.
- Data gaps: users can't tell a market with no trades from a data problem (https://th.tradingview.com/chart/USDCAD/ni4dBYgx-These-data-issues-are-getting-annoying). TradingView's library added an "inactivity gaps" display option, but doesn't separate the two causes.
- Multi-chart sync: zooming one chart drags the others (https://fto.featurebase.app/p/feedback-on-the-new-chart-synchronization-data-range-feature-from).

Not reachable: Reddit (login wall), TradingView's idea board. The developer evidence is stronger than the user evidence.

## How the 2 features were chosen
Considered, in order: honest feed, keep-place on timeframe switch, measure by dragging, don't yank me while reading, calm price axis.
- Dropped **keep-place** as a headline: TradingView has it since Nov 2024.
- Dropped **measure by dragging**: nobody in the evidence asked for it, and TradingView has a measure tool.
- Sharpened **honest feed** into **candle receipts**: not just "show gaps" (exists) but WHY a candle looks the way it does (history / built live from N prices / rebuilt after our outage; our outage vs no-trade gap).
- Added **inside the candle** from the feed test: ~60 prices per minute, a candle throws away their order, and we have them anyway.
- **Calm price axis** has the most user evidence; kept as a quality feature, not a headline.
- Both headline features come from one core change: each candle carries its source and its price path.

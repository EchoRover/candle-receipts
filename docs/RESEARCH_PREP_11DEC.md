# Twelve Data, Sunday 13 Dec: what to build

Version 2, Fri 11 Dec 2026, by plumb-claude-opus. Nothing is built yet.

## What changed from version 1

Sunday's event page (https://luma.com/5zttjw0j) says more than their website. The key lines:

> "The bar is TradingView, and we want to see you beat it on **speed, clarity, or how it feels to use**. You'll need a backend that serves the data cleanly, but this time **the charts are what we judge**."

So version 1 was wrong on four things:

| Version 1 said | Now |
|---|---|
| The backend is the bigger half | The **chart** is. The backend just has to work |
| Use TradingView's free chart library | **Draw our own**, with theirs as the backup |
| The "break it" button is the big demo moment | The flood test is Saturday's task. Recovering matters, but it isn't the show |
| After price, people complain most about slow charts | It's the **new phone app**. Slowness comes up much less |

## The short version

**A chart that explains itself, to people and to AIs.**

Stop scrolling, and the chart quietly labels what matters in view: the biggest drop, the high, where the price sped up. An AI asking our API gets those same labels as plain data. One set of facts, two readers.

It answers their brief almost word for word: "the same charts and what they show should be easy to read through an API".

## 1. What they asked for

| They said | What we build |
|---|---|
| "look great" | One clean screen, dark, almost no buttons |
| "stay smooth while the data streams in" | Draw once per screen refresh, never once per price |
| "candles updating in real time" | The last candle moves as prices land |
| "fast zoom and scroll through history" | Older candles load before you reach the edge |
| "indicators drawn on the fly" | Two or three, switched on instantly. Not fifty |
| "easy to read through an API" | Section 4 |
| "beat it on speed, clarity, or how it feels" | Aim for **clarity** and **feel** |

## 2. What people say

**App Store:** 350 recent reviews from the US, UK and India. 232 were 1 or 2 stars. I sorted them by keyword, so the counts are rough, and a review can be in more than one group.

| Complaint | Low reviews |
|---|---|
| The redesigned phone app | about 104 |
| Limits and price, like 30 drawings on the free plan | about 88 |
| Slow, freezing or crashing | about 10 |
| Wrong or delayed data | about 6 |

Most are from late November, right after an unpopular update, so this is people at their angriest.

The most useful one: *"I used to be able to navigate between watchlist, charts, between symbols, between time frames, all very quickly with only my left thumb. Now, impossible."* **So make ours work with one thumb.**

**Reddit:**
- A post about an upgrade pop-up every 90 seconds: 123 votes.
- "Built my own free TradingView alternative in about an hour with Claude": 113 votes. You said anyone can do this. Here's the proof.
- One of the replies: *"tradingView alternative using the lightweight chart library from trading view. What a joke!"* **That's why we draw our own.**

**YouTube:** comments on two recent videos about leaving TradingView (309K and 217K views). Nearly all the anger is about the 30-drawing limit and paying. Why people stay: *"Nothing is like Tradingview. It's ease of use and how it works across multiple devices."* And one that fits our plan: *"I don't like a messy chart... just a clean chart."*

**X:** TradingView posted on 3 Dec thanking people for feedback on the phone app and saying it spent several releases on fixes. So the phone complaint is real, but they're already working on it.

**Hacker News:** [OpenChart](https://github.com/longsurf-ai/openchart), an open-source chart with your own AI agent, launched in October. The AI marks charts and wakes up on alerts.

## 3. What's already been done

| Idea | Who has it |
|---|---|
| AI draws on your chart | TradingView Copilot, OpenChart, and LuxAlgo Vela (according to a YouTube commenter) |
| An AI can ask for prices | TradingView, Twelve Data |
| An alert wakes your AI | OpenChart |
| Chart labels itself, and an AI reads the same labels | I didn't find it. Someone may have it |

TradingView's AI connection gives some paying users 10 calls a day, and one called that "an absolute joke". Ours has no daily limit, but that's a bonus and not the pitch.

## 4. The AI's side

Keep it small, so any AI understands it in one read.

| Action | What it does |
|---|---|
| `GET /view` | What's on the chart right now, and what matters in it |
| `POST /marks` | Put a note on the chart |

```json
{
  "symbol": "BTC/USD",
  "candleLength": "1 minute",
  "from": "14:00",
  "to": "15:00",
  "lastPrice": 90120,
  "whatMatters": [
    { "kind": "biggest drop", "from": 90800, "to": 89950, "start": "14:21", "end": "14:26" },
    { "kind": "highest price", "price": 90800, "at": "14:21" }
  ]
}
```

The labels on the chart are drawn from `whatMatters`, so the person and the AI can't disagree.

**Give the AI numbers, not pictures.** One company tested four AI models on chart images and they got the direction right about 51% of the time, a coin flip. It's one small test.

Bonus, if there's time: an MCP version, so Claude plugs straight in.

## 5. How it works

```
Twelve Data feed
      |
   Receiver           the only thing connected to the feed
      |
   Numbered list      every price: 1, 2, 3...
      |
   Candle builder
      |
   What matters       finds the drops and highs
      |
   +--+--------+
   |           |
 Chart       AI API
```

Numbering the prices is how we reconnect without gaps: the browser says "I have up to 5,120" and gets the rest.

**Tools:** TypeScript everywhere, Bun for the server. One machine that stays on for the server, with the page on Vercel.

**The gamble is drawing our own chart.** It's what makes this hard and impressive. The practice build decides it: if ours isn't as smooth as TradingView's library, we use theirs (and credit it, which their licence requires).

### Traps in the feed

1. It sends prices, not candles. We build the candles.
2. Three connections at most, and opening more closes the old ones. Only one program connects.
3. Send a "heartbeat" every 10 seconds.
4. Crypto may come with no volume.
5. Stock markets are closed on Sunday, so expect crypto or a replay.
6. If we use TradingView's library, loading old candles can make the chart jump. It's a [reported bug](https://github.com/tradingview/lightweight-charts/issues/1875).

## 6. The hard parts

| Part | Difficulty | How |
|---|---|---|
| Our own chart | **Very hard** | Draw only the candles on screen, once per refresh |
| Zoom that feels right | **Hard** | Zoom toward your finger, and glide when you let go |
| One-thumb phone use | **Hard** | Everything within reach at the bottom |
| Picking what matters | **Hard** | Too many labels is worse than none. Three at most |
| Reconnecting with no gaps | Medium | The numbered list |
| Indicators on the fly | Medium | Update with each price, don't recalculate everything |
| The AI's side | Easy | Two actions |
| Building candles | Easy | A million prices took 15 ms on your Mac |

## 7. Sunday

| Time | Done means |
|---|---|
| 12:12 to 13:15 | Live candles **online**, however ugly |
| 13:15 to 15:15 | Zoom and scroll feel great. **15:15: our chart or their library?** |
| 15:15 to 16:30 | Labels on the chart, and the AI reading them |
| 16:30 to 17:30 | Indicators, phone, looks |
| 17:30 to 18:30 | Only fixing. Phone, bad wifi, fresh browser. **No new features** |
| 18:30 to 19:12 | Stop. Practice the demo three times |

**If we're behind, cut in this order:** MCP version, AI notes on the chart, extra indicators. Never cut smoothness.

The panel reviews projects afterwards, so a stranger opening the link has to get it without you there.

### The 90-second demo

1. Scroll and zoom hard. Say nothing for five seconds.
2. Stop. The labels appear. "It tells you what matters."
3. Ask Claude the same thing live. It gives the same answer. "Same facts, two readers."
4. Do it all again on your phone, with one thumb.

## 8. Code rules: no comments, the names explain

1. **Full words.** `secondsPerCandle`, not `interval`.
2. **Put the unit in the name.** `timeInSeconds`.
3. **Functions are actions.** `startCandle`, `mergeCandles`.
4. **Yes/no names read like questions.** `isConnected`.
5. **One job per function**, about 15 lines at most.
6. **No mystery numbers.** `const HEARTBEAT_SECONDS = 10`.
7. **Tests are the explanation**, with full sentences for names.
8. **A one-page README** for the *why*, since names can't say why.

Bad:

```ts
// update the candle
function upd(c, p) { c.h = Math.max(c.h, p); c.l = Math.min(c.l, p); c.c = p; }
```

Good (tested):

```ts
export function addTickToCandle(candle: Candle, tick: Tick): Candle {
  return {
    ...candle,
    high: Math.max(candle.high, tick.price),
    low: Math.min(candle.low, tick.price),
    close: tick.price,
  };
}
```

```
server/
  receivePrices.ts
  numberPrices.ts
  buildCandles.ts
  findWhatMatters.ts
  agentApi.ts
page/
  drawCandles.ts
  zoomAndScroll.ts
  drawLabels.ts
  stayConnected.ts
```

## 9. Questions they'll ask you

Try these without help.

1. Why did you draw your own chart?
2. What makes it smooth?
3. How does it decide what matters?
4. My wifi drops for 30 seconds. What happens?
5. Why not just give the AI a screenshot?
6. Which part did you decide, and which did Claude decide?

## 10. What I checked, and what I couldn't

**Checked:** Twelve Data's event pages, LinkedIn post and X profile. Reddit (top posts and searches in r/TradingView and r/Daytrading). App Store reviews, Trustpilot, Hacker News, GitHub, TradingView's AI docs.

Also YouTube comments and TradingView's X profile, through Echo's browser.

**Couldn't:** X search errors even when signed in, so X coverage is thin. **Didn't try:** Google Play, TikTok, Discord.

**Don't know:** how many people are in it, or whether code from before 12:12 is allowed.

## Words

| Word | Meaning |
|---|---|
| Tick | One price at one moment |
| Candle | A stretch of time squashed into four numbers: first, highest, lowest, last |
| Indicator | A line calculated from prices, like an average |
| Volume | How much was traded |
| MCP | The standard plug that lets an AI use an app |

## Sources

- Sunday's task: https://luma.com/5zttjw0j and Saturday's: https://luma.com/xcuv1bwu
- Twelve Data's feed: https://twelvedata.com/docs/websocket
- "About an hour with Claude": https://www.reddit.com/r/Daytrading/comments/1xr9jgy/built_my_own_free_tradingview_alternative_in/
- YouTube: https://www.youtube.com/watch?v=AppES1mDomQ and https://www.youtube.com/watch?v=gKcHmsn0Xyg
- TradingView on its phone app: https://x.com/tradingview/status/2128497734995042365
- OpenChart's launch: https://news.ycombinator.com/item?id=49979793
- TradingView's AI limits: https://www.tradingview.com/blog/en/tradingview-mcp-pine-script-and-daily-limits-62532/ and the reaction: https://www.reddit.com/r/TradingView/comments/1xxtie0/pine_script_in_tradingview_mcp/
- AI reading chart pictures: https://gist.github.com/roman-rr/c1cd675f7c35b68ae5ac281c30080166
- Smooth live charts: https://www.scichart.com/blog/how-to-stream-realtime-data-javascript-chart-60fps/ (they sell a chart library)
- TradingView's free library: https://github.com/tradingview/lightweight-charts

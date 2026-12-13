# Handoff (13 Dec, 18:30)

## Deadlines (Dubai time, from Anna in Slack #hackathon-sunday)
- **19:30** last GitHub commit
- **20:30** Google form: https://forms.gle/16wB34muQrE2aFa59
  - repo link (this repo must be made PUBLIC before submitting)
  - demo video link (YouTube, max 5 min)
  - "Transcript AI": every AI session used, as is (mandatory, not scored)

## The task
Full text: https://github.com/mnvx/hackathon-frontend . Short: a charting library from scratch (no chart libs, no framework), history + live WebSocket, pan/zoom/crosshair/timeframes, survive reconnects/duplicates/out-of-order/gaps, state/scale math/rendering kept separate, clean destroy(), 2+ features TradingView lacks, defend every decision.

## State
- Works on the live Twelve Data BTC/USD feed (checked in a browser 18:10).
- `npm install && npm test` -> 8/8 core tests pass.
- Decisions and rejected options: README.md. Research and feature choice: docs/PLAN.md.

## Run the demo
`npm install && npm run build && npm run serve`, open http://localhost:8080/#key=<TWELVE_DATA_KEY>.
The key is NOT in the repo (each participant got a personal key by email).

## Video outline (5 min)
1. 30 s: live BTC chart, pan/zoom/pinch, 1m -> 5m keeps your place.
2. 90 s: break it: "drop connection" (dot goes red, comes back, missing minute refilled and drawn hollow), "send repeat" (log says repeat, candle unchanged), "send late price" (slots into the candle 3 min back, close untouched).
3. 90 s: the 2 features: hover a live candle -> receipt (built live from N prices, repeats dropped) + inside-the-candle path; feed gap (red hatch) vs market gap (grey).
4. 60 s: the 4 layers (core has no DOM -> ports to Flutter), destroy() report in the log.
5. 30 s: what was left out and why.

## Left to do
- [ ] make repo public, (optional) enable GitHub Pages
- [ ] record video, fill the form by 20:30
- [ ] export AI transcripts

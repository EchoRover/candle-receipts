# How good people plan this kind of project

Fri 11 Dec 2026, plumb-claude-opus. Goes with RESEARCH.md.

This is advice from people who did well. It isn't proof: we don't hear from the ones who did the same and lost.

## The one idea they share

**Always have something working that you can touch, and make it better. Never build the parts separately and hope they fit at the end.**

## Seven habits

| # | Habit | Who | For us |
|---|---|---|---|
| 1 | **Start from the winning demo and work backwards** | A judge quoted by JetBrains | Write the 90-second demo before any code |
| 2 | **One thing done really well beats five half-done.** If the demo is too long, cut features | Same judges | Smooth chart + labels. That's all |
| 3 | **Finish one thin slice first**, all the way from feed to screen | Shape Up (Basecamp) | One live candle online by 13:15 |
| 4 | **Build from demo to demo.** Good enough, then move on | Mitchell Hashimoto (made Ghostty) | Section 2 |
| 5 | **Plan with the AI before it codes, in small pieces, and don't ship code you don't understand** | Hashimoto | Claude writes the plan, you approve it, one piece at a time |
| 6 | **Give the AI a way to check itself** | Boris Cherny (made Claude Code) | A test for every piece, plus a live speed counter on the page |
| 7 | **Hunt small flaws.** It's hard to see them in what you built yourself | Linear | 17:30 to 18:30 on Sunday |

### When the AI gets stuck

Hashimoto's AI failed the same bug again and again. He stopped, thought for himself, and moved the feature somewhere else on the screen. The result shipped.

**Our rule: two failed tries or 20 minutes, then do it a different way.** (The numbers are mine.)

### What makes something feel good

From Rauno Freiberg, who designs interfaces at Vercel:
- **React instantly.** The chart moves the moment your finger does.
- **Keep the momentum.** Let go and it glides.
- **Always interruptible.** Touch it mid-glide and it stops.
- **Don't animate what people do all day.** He removed his animations and it felt faster.

Figma tried the browser's own drawing tools first, and wrote their own only because those weren't good enough. Same order as us: test against the library, then decide.

### Where they disagree with us

- **Zero comments.** Hashimoto adds explanations to his code, and says AIs work better with them. Our answer: no comments in the code, but a short plan file and README that explain why.
- **"Use tools you already know."** Drawing our own chart breaks this. So it's our *only* risky part, and everything else stays boring.
- **Not reading the code.** The lawyer who won Anthropic's Claude hackathon said he never read a line. Our judges are engineers who are hiring, so that won't work here.

## 2. Tonight: a 2-hour practice

Each step ends with something you can touch.

| Time | Demo | You decide |
|---|---|---|
| 10 min | The winning sentence, on paper | "We win because ____" |
| 30 min | One Bitcoin candle moving live, on your phone | Does it feel alive? |
| 50 min | Zoom and scroll through 10,000 candles | **The blind test** |
| 20 min | One label: "biggest drop" | Does it help, or is it in the way? |
| 10 min | Write down what broke | What do we do differently on Sunday? |

**The blind test:** our chart and TradingView's library side by side, marked A and B. I don't tell you which is which, and you pick the nicer one. If you pick theirs, we use theirs.

Then start clean on Sunday and keep only the notes.

## 3. Who does what

| You | Claude |
|---|---|
| The winning sentence | Writing the code |
| What feels good | Tests and speed checks |
| What gets cut | Getting it online |
| The demo, out loud, three times | Asking you the judges' questions |

It's a solo contest, so friends can try the practice version tonight, but not help on Sunday.

## 4. What your own hackathons taught you

- **Saqqa:** the deck and video got re-cut three times each before the team agreed on one story. Story first.
- **Saqqa:** the same live demo took anywhere from 1:52 to 4:00, because of the AI's speed. **Our demo has a live AI too, so record a backup video.**
- **linkCS:** three of four bus-page designs were rejected on sight, though the numbers were right. Look at it on a real phone, early.
- **Club Live:** it worked with 3 people and broke with 150 simulated ones. Test with lots of fake viewers.
- **Free Cloudflare tunnels** keep dropping. Your Oracle server (`mars`, 12 GB, always on) is the first place to try hosting.

## Sources

- Judges: https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/
- Hashimoto, big projects: https://mitchellh.com/writing/building-large-technical-projects
- Hashimoto, working with AI: https://mitchellh.com/writing/non-trivial-vibing
- Shape Up: https://basecamp.com/shapeup/3.2-chapter-11
- Linear: https://linear.app/now/quality-wednesdays
- Rauno Freiberg: https://rauno.me/craft/interaction-design
- Boris Cherny: https://x.com/bcherny/status/2007179861115511237 (read as a search excerpt)
- Figma: https://madebyevan.com/figma/building-a-professional-design-tool-on-the-web/
- Claude hackathon winners: https://claude.com/blog/meet-the-winners-of-our-built-with-opus-4-6-claude-code-hackathon

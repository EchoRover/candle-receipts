function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}
export class SimulatedFeed {
    constructor(events, options = {}) {
        this.events = events;
        this.options = options;
        this.timer = null;
        this.outageTimer = null;
        this.down = false;
        this.history = [];
        this.random = seededRandom(options.seed ?? 42);
        this.price = options.startPrice ?? 48000;
    }
    buildHistory() {
        const minutes = this.options.historyMinutes ?? 1500;
        const nowMinute = Math.floor(Date.now() / 60000) * 60;
        let price = this.price;
        for (let index = minutes; index >= 1; index--) {
            const open = price;
            let high = open;
            let low = open;
            for (let step = 0; step < 12; step++) {
                price = this.nextPrice(price);
                high = Math.max(high, price);
                low = Math.min(low, price);
            }
            this.history.push({ time: nowMinute - index * 60, open, high, low, close: price });
        }
        this.price = price;
        return this.history;
    }
    historyBetween(start, end) {
        const bars = [];
        const firstMinute = Math.floor(start / 60) * 60;
        for (let time = firstMinute; time <= end; time += 60) {
            const open = this.price;
            const close = this.nextPrice(open);
            bars.push({ time, open, high: Math.max(open, close) + 3, low: Math.min(open, close) - 3, close });
        }
        return bars;
    }
    start() {
        this.status("live");
        this.timer = setInterval(() => this.tick(), 1000);
    }
    dropConnectionForDemo(seconds = 75) {
        if (this.down)
            return;
        this.down = true;
        this.status("reconnecting");
        this.outageTimer = setTimeout(() => {
            this.down = false;
            this.status("live");
        }, seconds * 1000);
    }
    stop() {
        if (this.timer)
            clearInterval(this.timer);
        if (this.outageTimer)
            clearTimeout(this.outageTimer);
        this.timer = this.outageTimer = null;
        this.status("offline");
    }
    tick() {
        if (this.down)
            return;
        const minuteStamp = Math.floor(Date.now() / 60000) * 60;
        this.price = this.nextPrice(this.price);
        const tick = { time: minuteStamp, price: Number(this.price.toFixed(2)) };
        this.events.price("SIM/USD", tick);
        if (this.random() < (this.options.repeatChance ?? 0.25))
            this.events.price("SIM/USD", tick);
        if (this.random() < (this.options.lateChance ?? 0.03)) {
            this.events.price("SIM/USD", { time: minuteStamp - 120, price: Number((this.price * (1 + (this.random() - 0.5) * 0.001)).toFixed(2)) });
        }
    }
    nextPrice(price) {
        return price * (1 + (this.random() - 0.5) * 0.0012);
    }
    status(status) {
        this.events.status(status);
    }
}
//# sourceMappingURL=simulatedFeed.js.map
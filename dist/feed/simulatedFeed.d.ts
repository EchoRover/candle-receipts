import { HistoryBar } from "../core/types.js";
import { FeedEvents } from "./twelveDataFeed.js";
export interface SimulationOptions {
    startPrice?: number;
    historyMinutes?: number;
    repeatChance?: number;
    lateChance?: number;
    seed?: number;
}
export declare class SimulatedFeed {
    private readonly events;
    private readonly options;
    private readonly random;
    private price;
    private timer;
    private outageTimer;
    private down;
    private readonly history;
    constructor(events: FeedEvents, options?: SimulationOptions);
    buildHistory(): HistoryBar[];
    historyBetween(start: number, end: number): HistoryBar[];
    start(): void;
    dropConnectionForDemo(seconds?: number): void;
    stop(): void;
    private tick;
    private nextPrice;
    private status;
}

import { Frame } from "../core/chartModel.js";
export interface Theme {
    background: string;
    grid: string;
    text: string;
    up: string;
    down: string;
    crosshair: string;
    feedGap: string;
    marketGap: string;
    panel: string;
}
export declare const DARK_THEME: Theme;
export declare const PRICE_AXIS_WIDTH = 72;
export declare const TIME_AXIS_HEIGHT = 24;
export declare class CanvasRenderer {
    private readonly base;
    private readonly overlay;
    private readonly theme;
    constructor(base: HTMLCanvasElement, overlay: HTMLCanvasElement, theme?: Theme);
    drawBase(frame: Frame): void;
    drawOverlay(frame: Frame): void;
    private drawGrid;
    private drawGaps;
    private drawCandle;
    private drawLastPrice;
    private drawStatus;
    private axisLabel;
    private drawReceipt;
    private drawInsidePath;
}

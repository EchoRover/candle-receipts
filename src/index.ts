import { ChartModel, TIMEFRAMES } from "./core/chartModel.js";
import { FeedStatus, HistoryBar, PriceTick, TimeRange } from "./core/types.js";
import { attachPointerInput } from "./input/pointerInput.js";
import { CanvasRenderer, PRICE_AXIS_WIDTH, TIME_AXIS_HEIGHT, Theme } from "./render/canvasRenderer.js";

export { ChartModel, TIMEFRAMES } from "./core/chartModel.js";
export * from "./core/types.js";
export { TwelveDataFeed, fetchHistory } from "./feed/twelveDataFeed.js";
export { SimulatedFeed } from "./feed/simulatedFeed.js";

export interface ChartOptions {
  theme?: Theme;
  autoResize?: boolean;
  onLiveFollowChange?(following: boolean, newCandles: number): void;
  onFrameDrawn?(milliseconds: number, candlesDrawn: number): void;
}

export interface DestroyReport {
  listenersRemoved: number;
  animationFramesCancelled: number;
  observersDisconnected: number;
  canvasesRemoved: number;
  timersCleared: number;
}

export interface Chart {
  setHistory(bars: readonly HistoryBar[]): void;
  fillGap(bars: readonly HistoryBar[]): void;
  pushPrice(tick: PriceTick): string;
  setFeedStatus(status: FeedStatus): TimeRange | null;
  setTimeframe(name: keyof typeof TIMEFRAMES | number): void;
  backToLive(): void;
  resize(width?: number, height?: number): void;
  destroy(): DestroyReport;
}

export function createChart(container: HTMLElement, options: ChartOptions = {}): Chart {
  const model = new ChartModel();
  const wrapper = document.createElement("div");
  wrapper.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden;user-select:none;";
  const base = document.createElement("canvas");
  const overlay = document.createElement("canvas");
  for (const canvas of [base, overlay]) canvas.style.cssText = "position:absolute;left:0;top:0;display:block;";
  overlay.style.cursor = "crosshair";
  wrapper.append(base, overlay);
  container.append(wrapper);
  const renderer = new CanvasRenderer(base, overlay, options.theme);

  let baseDirty = true;
  let overlayDirty = true;
  let frameRequest = 0;
  let destroyed = false;
  let lastFollowing = true;
  let lastNewCandles = 0;
  let outageRedrawTimer: ReturnType<typeof setInterval> | null = null;

  const scheduleDraw = (redrawBase: boolean) => {
    if (destroyed) return;
    if (redrawBase) baseDirty = true;
    overlayDirty = true;
    if (frameRequest) return;
    frameRequest = requestAnimationFrame(() => {
      frameRequest = 0;
      const startedAt = performance.now();
      const frame = model.frame();
      if (baseDirty) renderer.drawBase(frame);
      if (overlayDirty) renderer.drawOverlay(frame);
      options.onFrameDrawn?.(performance.now() - startedAt, frame.candles.length);
      baseDirty = overlayDirty = false;
      if (frame.followingLive !== lastFollowing || frame.newCandlesWhileAway !== lastNewCandles) {
        lastFollowing = frame.followingLive;
        lastNewCandles = frame.newCandlesWhileAway;
        options.onLiveFollowChange?.(lastFollowing, lastNewCandles);
      }
    });
  };

  const resize = (width = wrapper.clientWidth, height = wrapper.clientHeight) => {
    model.setSize(Math.max(0, width - PRICE_AXIS_WIDTH), Math.max(0, height - TIME_AXIS_HEIGHT));
    scheduleDraw(true);
  };

  const detachInput = attachPointerInput(overlay, {
    pan: (pixels) => { model.panBy(pixels); scheduleDraw(true); },
    zoom: (x, factor) => { model.zoomAt(x, factor); scheduleDraw(true); },
    hover: (point) => { model.setCrosshair(point); scheduleDraw(false); },
    resetPriceScale: () => { model.resetPriceScale(); scheduleDraw(true); },
  });

  const observer = options.autoResize === false ? null : new ResizeObserver(() => resize());
  observer?.observe(wrapper);
  resize();

  return {
    setHistory(bars) { model.setHistory(bars); scheduleDraw(true); },
    fillGap(bars) { model.setHistory(bars, "rebuilt"); scheduleDraw(true); },
    pushPrice(tick) { const result = model.addPrice(tick); scheduleDraw(true); return result; },
    setFeedStatus(status) {
      const outage = model.setFeedStatus(status, Date.now() / 1000);
      const feedIsDown = status === "reconnecting" || status === "offline" || status === "stale";
      if (feedIsDown && !outageRedrawTimer) outageRedrawTimer = setInterval(() => scheduleDraw(true), 1000);
      if (!feedIsDown && outageRedrawTimer) { clearInterval(outageRedrawTimer); outageRedrawTimer = null; }
      scheduleDraw(true);
      return outage;
    },
    setTimeframe(name) { model.setTimeframe(typeof name === "number" ? name : TIMEFRAMES[name]); scheduleDraw(true); },
    backToLive() { model.resumeLive(); scheduleDraw(true); },
    resize,
    destroy() {
      destroyed = true;
      const report: DestroyReport = { listenersRemoved: 0, animationFramesCancelled: 0, observersDisconnected: 0, canvasesRemoved: 0, timersCleared: 0 };
      if (outageRedrawTimer) { clearInterval(outageRedrawTimer); outageRedrawTimer = null; report.timersCleared = 1; }
      if (frameRequest) { cancelAnimationFrame(frameRequest); report.animationFramesCancelled = 1; frameRequest = 0; }
      report.listenersRemoved = detachInput();
      if (observer) { observer.disconnect(); report.observersDisconnected = 1; }
      wrapper.remove();
      report.canvasesRemoved = 2;
      return report;
    },
  };
}

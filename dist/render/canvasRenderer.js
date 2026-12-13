import { niceStep, priceToY, timeToX } from "../core/scales.js";
export const DARK_THEME = {
    background: "#0f1115",
    grid: "#1c2028",
    text: "#8b93a3",
    up: "#26a69a",
    down: "#ef5350",
    crosshair: "#5d6677",
    feedGap: "rgba(239, 83, 80, 0.22)",
    marketGap: "rgba(139, 147, 163, 0.10)",
    panel: "#161920",
};
export const PRICE_AXIS_WIDTH = 72;
export const TIME_AXIS_HEIGHT = 24;
const STATUS_COLORS = {
    connecting: "#e0b84f",
    live: "#26a69a",
    stale: "#e0b84f",
    reconnecting: "#ef5350",
    offline: "#ef5350",
};
function setupCanvas(canvas, width, height) {
    const ratio = globalThis.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
    }
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return context;
}
function formatPrice(price) {
    const digits = price >= 1000 ? 2 : price >= 1 ? 3 : 6;
    return price.toFixed(digits);
}
function formatTime(time, secondsPerCandle) {
    const date = new Date(time * 1000);
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    if (secondsPerCandle >= 3600 && date.getHours() === 0)
        return `${date.getDate()}/${date.getMonth() + 1}`;
    return `${hours}:${minutes}`;
}
function drawHatch(context, x, width, height, color) {
    context.save();
    context.beginPath();
    context.rect(x, 0, width, height);
    context.clip();
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.beginPath();
    for (let offset = -height; offset < width; offset += 8) {
        context.moveTo(x + offset, height);
        context.lineTo(x + offset + height, 0);
    }
    context.stroke();
    context.restore();
}
export class CanvasRenderer {
    constructor(base, overlay, theme = DARK_THEME) {
        this.base = base;
        this.overlay = overlay;
        this.theme = theme;
    }
    drawBase(frame) {
        const plotWidth = frame.width;
        const plotHeight = frame.height;
        const context = setupCanvas(this.base, plotWidth + PRICE_AXIS_WIDTH, plotHeight + TIME_AXIS_HEIGHT);
        context.fillStyle = this.theme.background;
        context.fillRect(0, 0, plotWidth + PRICE_AXIS_WIDTH, plotHeight + TIME_AXIS_HEIGHT);
        if (plotWidth <= 0 || plotHeight <= 0)
            return;
        this.drawGrid(context, frame, plotWidth, plotHeight);
        this.drawGaps(context, frame, plotWidth, plotHeight);
        context.save();
        context.beginPath();
        context.rect(0, 0, plotWidth, plotHeight);
        context.clip();
        const candlePixels = frame.secondsPerCandle / frame.viewport.secondsPerPixel;
        const bodyWidth = Math.max(1, candlePixels * 0.7);
        for (const candle of frame.candles)
            this.drawCandle(context, frame, candle, plotWidth, plotHeight, bodyWidth);
        context.restore();
        this.drawLastPrice(context, frame, plotWidth, plotHeight);
        this.drawStatus(context, frame);
    }
    drawOverlay(frame) {
        const plotWidth = frame.width;
        const plotHeight = frame.height;
        const context = setupCanvas(this.overlay, plotWidth + PRICE_AXIS_WIDTH, plotHeight + TIME_AXIS_HEIGHT);
        context.clearRect(0, 0, plotWidth + PRICE_AXIS_WIDTH, plotHeight + TIME_AXIS_HEIGHT);
        if (!frame.crosshair || frame.crosshair.x > plotWidth || frame.crosshair.y > plotHeight)
            return;
        const { x, y } = frame.crosshair;
        context.strokeStyle = this.theme.crosshair;
        context.setLineDash([4, 4]);
        context.beginPath();
        context.moveTo(x + 0.5, 0);
        context.lineTo(x + 0.5, plotHeight);
        context.moveTo(0, y + 0.5);
        context.lineTo(plotWidth, y + 0.5);
        context.stroke();
        context.setLineDash([]);
        const price = frame.priceRange.low + ((plotHeight - y) / plotHeight) * (frame.priceRange.high - frame.priceRange.low);
        this.axisLabel(context, formatPrice(price), plotWidth, y, this.theme.crosshair);
        if (frame.hovered)
            this.drawReceipt(context, frame, frame.hovered, plotWidth, plotHeight);
    }
    drawGrid(context, frame, plotWidth, plotHeight) {
        const { low, high } = frame.priceRange;
        const step = niceStep(high - low, Math.max(2, Math.floor(plotHeight / 60)));
        context.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
        context.textBaseline = "middle";
        context.strokeStyle = this.theme.grid;
        context.fillStyle = this.theme.text;
        context.lineWidth = 1;
        context.beginPath();
        for (let price = Math.ceil(low / step) * step; price <= high; price += step) {
            const y = Math.round(priceToY(frame.priceRange, plotHeight, price)) + 0.5;
            context.moveTo(0, y);
            context.lineTo(plotWidth, y);
            context.fillText(formatPrice(price), plotWidth + 6, y);
        }
        const timeStep = niceTimeStep(frame.viewport.secondsPerPixel * 110, frame.secondsPerCandle);
        const leftTime = frame.viewport.rightEdgeTime - plotWidth * frame.viewport.secondsPerPixel;
        context.textBaseline = "top";
        context.textAlign = "center";
        for (let time = Math.ceil(leftTime / timeStep) * timeStep; time <= frame.viewport.rightEdgeTime; time += timeStep) {
            const x = Math.round(timeToX(frame.viewport, plotWidth, time)) + 0.5;
            context.moveTo(x, 0);
            context.lineTo(x, plotHeight);
            context.fillText(formatTime(time, frame.secondsPerCandle), x, plotHeight + 6);
        }
        context.stroke();
        context.textAlign = "start";
    }
    drawGaps(context, frame, plotWidth, plotHeight) {
        for (const outage of frame.outages) {
            const left = Math.max(0, timeToX(frame.viewport, plotWidth, outage.start));
            const right = Math.min(plotWidth, Math.max(left + 2, timeToX(frame.viewport, plotWidth, outage.end)));
            if (right <= left)
                continue;
            drawHatch(context, left, right - left, plotHeight, this.theme.feedGap);
            context.fillStyle = this.theme.down;
            context.font = "10px ui-monospace, Menlo, monospace";
            context.textBaseline = "top";
            const seconds = Math.round(outage.end - outage.start);
            context.fillText(`our feed down ${seconds} s`, Math.min(left + 4, plotWidth - 130), plotHeight - 16);
        }
        for (const gap of frame.gaps) {
            const left = Math.max(0, timeToX(frame.viewport, plotWidth, gap.start));
            const right = Math.min(plotWidth, timeToX(frame.viewport, plotWidth, Math.min(gap.end, frame.viewport.rightEdgeTime)));
            if (right <= left)
                continue;
            if (gap.kind === "feed") {
                drawHatch(context, left, right - left, plotHeight, this.theme.feedGap);
            }
            else {
                context.fillStyle = this.theme.marketGap;
                context.fillRect(left, 0, right - left, plotHeight);
            }
        }
    }
    drawCandle(context, frame, candle, plotWidth, plotHeight, bodyWidth) {
        const centerX = timeToX(frame.viewport, plotWidth, candle.time + frame.secondsPerCandle / 2);
        const color = candle.close >= candle.open ? this.theme.up : this.theme.down;
        const openY = priceToY(frame.priceRange, plotHeight, candle.open);
        const closeY = priceToY(frame.priceRange, plotHeight, candle.close);
        const highY = priceToY(frame.priceRange, plotHeight, candle.high);
        const lowY = priceToY(frame.priceRange, plotHeight, candle.low);
        const wickX = Math.round(centerX) + 0.5;
        context.strokeStyle = color;
        context.fillStyle = color;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(wickX, highY);
        context.lineTo(wickX, lowY);
        context.stroke();
        const top = Math.min(openY, closeY);
        const bodyHeight = Math.max(1, Math.abs(closeY - openY));
        const left = Math.round(centerX - bodyWidth / 2);
        if (candle.source === "rebuilt") {
            context.strokeRect(left + 0.5, top + 0.5, Math.max(1, bodyWidth - 1), bodyHeight);
        }
        else {
            context.globalAlpha = candle.source === "history" ? 0.75 : 1;
            context.fillRect(left, top, bodyWidth, bodyHeight);
            context.globalAlpha = 1;
        }
    }
    drawLastPrice(context, frame, plotWidth, plotHeight) {
        if (frame.lastPrice === null)
            return;
        const y = priceToY(frame.priceRange, plotHeight, frame.lastPrice);
        if (y < 0 || y > plotHeight)
            return;
        context.strokeStyle = this.theme.up;
        context.setLineDash([2, 3]);
        context.beginPath();
        context.moveTo(0, Math.round(y) + 0.5);
        context.lineTo(plotWidth, Math.round(y) + 0.5);
        context.stroke();
        context.setLineDash([]);
        this.axisLabel(context, formatPrice(frame.lastPrice), plotWidth, y, this.theme.up);
    }
    drawStatus(context, frame) {
        context.fillStyle = STATUS_COLORS[frame.feedStatus];
        context.beginPath();
        context.arc(14, 14, 5, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = this.theme.text;
        context.font = "11px ui-monospace, Menlo, monospace";
        context.textBaseline = "middle";
        context.fillText(frame.feedStatus, 24, 14);
    }
    axisLabel(context, text, plotWidth, y, color) {
        context.fillStyle = color;
        context.fillRect(plotWidth, y - 9, PRICE_AXIS_WIDTH, 18);
        context.fillStyle = "#0f1115";
        context.font = "11px ui-monospace, Menlo, monospace";
        context.textBaseline = "middle";
        context.fillText(text, plotWidth + 6, y);
    }
    drawReceipt(context, frame, candle, plotWidth, plotHeight) {
        const lines = [
            `${formatTime(candle.time, 60)}  O ${formatPrice(candle.open)}  H ${formatPrice(candle.high)}`,
            `L ${formatPrice(candle.low)}  C ${formatPrice(candle.close)}`,
            receiptLine(candle),
        ];
        if (candle.repeatsDropped > 0 || candle.latePrices > 0)
            lines.push(`${candle.repeatsDropped} repeats dropped, ${candle.latePrices} late slotted in`);
        const hasPath = candle.path.length >= 2;
        if (hasPath)
            lines.push("inside, in arrival order:");
        const boxWidth = 250;
        const boxHeight = 16 * lines.length + 12 + (hasPath ? 64 : 0);
        const anchorX = frame.crosshair.x;
        const boxX = anchorX + boxWidth + 16 < plotWidth ? anchorX + 12 : anchorX - boxWidth - 12;
        const boxY = 30;
        context.fillStyle = this.theme.panel;
        context.fillRect(boxX, boxY, boxWidth, boxHeight);
        context.strokeStyle = this.theme.grid;
        context.strokeRect(boxX + 0.5, boxY + 0.5, boxWidth, boxHeight);
        context.fillStyle = "#d4d8e0";
        context.font = "11px ui-monospace, Menlo, monospace";
        context.textBaseline = "top";
        lines.forEach((line, index) => context.fillText(line, boxX + 8, boxY + 6 + index * 16));
        if (hasPath)
            this.drawInsidePath(context, candle, boxX + 8, boxY + 8 + lines.length * 16, boxWidth - 16, 52);
        void plotHeight;
    }
    drawInsidePath(context, candle, x, y, width, height) {
        const span = candle.high - candle.low || 1;
        context.strokeStyle = this.theme.grid;
        context.strokeRect(x + 0.5, y + 0.5, width, height);
        context.strokeStyle = candle.close >= candle.open ? this.theme.up : this.theme.down;
        context.lineWidth = 1.5;
        context.beginPath();
        candle.path.forEach((price, index) => {
            const pointX = x + (index / (candle.path.length - 1)) * width;
            const pointY = y + height - ((price - candle.low) / span) * height;
            if (index === 0)
                context.moveTo(pointX, pointY);
            else
                context.lineTo(pointX, pointY);
        });
        context.stroke();
        context.lineWidth = 1;
    }
}
function receiptLine(candle) {
    if (candle.source === "history")
        return "source: history (no inside data)";
    if (candle.source === "rebuilt")
        return "source: rebuilt from history after reconnect";
    return `source: built live from ${candle.priceCount} prices`;
}
function niceTimeStep(targetSeconds, secondsPerCandle) {
    const steps = [60, 300, 900, 1800, 3600, 7200, 14400, 21600, 43200, 86400, 172800, 604800];
    return steps.find((step) => step >= targetSeconds && step >= secondsPerCandle) ?? 604800;
}
//# sourceMappingURL=canvasRenderer.js.map
export interface InputHandlers {
    pan(pixels: number): void;
    zoom(x: number, factor: number): void;
    hover(point: {
        x: number;
        y: number;
    } | null): void;
    resetPriceScale(): void;
}
export declare function attachPointerInput(element: HTMLElement, handlers: InputHandlers): () => number;

export interface InputHandlers {
  pan(pixels: number): void;
  zoom(x: number, factor: number): void;
  hover(point: { x: number; y: number } | null): void;
  resetPriceScale(): void;
}

const WHEEL_ZOOM_PER_PIXEL = 0.0015;

export function attachPointerInput(element: HTMLElement, handlers: InputHandlers): () => number {
  const pointers = new Map<number, { x: number; y: number }>();
  let lastPinchDistance = 0;
  let removed = 0;
  const listeners: Array<[string, EventListener, AddEventListenerOptions?]> = [];

  const localPoint = (event: PointerEvent | WheelEvent | MouseEvent) => {
    const box = element.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const listen = <K extends keyof HTMLElementEventMap>(type: K, handler: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
    element.addEventListener(type, handler as EventListener, options);
    listeners.push([type, handler as EventListener, options]);
  };

  listen("pointerdown", (event) => {
    element.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, localPoint(event));
    if (pointers.size === 2) lastPinchDistance = pinchDistance(pointers);
    if (event.pointerType !== "mouse") handlers.hover(localPoint(event));
  });

  listen("pointermove", (event) => {
    const point = localPoint(event);
    const previous = pointers.get(event.pointerId);
    if (pointers.size === 2 && previous) {
      pointers.set(event.pointerId, point);
      const distance = pinchDistance(pointers);
      if (lastPinchDistance > 0) handlers.zoom(pinchCenter(pointers).x, lastPinchDistance / distance);
      lastPinchDistance = distance;
      return;
    }
    if (previous) {
      handlers.pan(point.x - previous.x);
      pointers.set(event.pointerId, point);
    }
    handlers.hover(point);
  });

  const release = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    lastPinchDistance = 0;
    if (event.pointerType !== "mouse") handlers.hover(null);
  };
  listen("pointerup", release);
  listen("pointercancel", release);
  listen("pointerleave", (event) => {
    if (event.pointerType === "mouse") handlers.hover(null);
  });

  listen("wheel", (event) => {
    event.preventDefault();
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) handlers.pan(-event.deltaX);
    else handlers.zoom(localPoint(event).x, Math.exp(event.deltaY * WHEEL_ZOOM_PER_PIXEL));
  }, { passive: false });

  listen("dblclick", () => handlers.resetPriceScale());

  const previousTouchAction = element.style.touchAction;
  element.style.touchAction = "none";

  return () => {
    for (const [type, handler, options] of listeners) {
      element.removeEventListener(type, handler, options);
      removed += 1;
    }
    element.style.touchAction = previousTouchAction;
    return removed;
  };
}

function pinchDistance(pointers: Map<number, { x: number; y: number }>): number {
  const [first, second] = [...pointers.values()];
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function pinchCenter(pointers: Map<number, { x: number; y: number }>): { x: number; y: number } {
  const [first, second] = [...pointers.values()];
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

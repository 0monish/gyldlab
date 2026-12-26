type Cleanup = (() => void) & { setPaused?: (paused: boolean) => void };
export function mount(canvas: HTMLCanvasElement, clock: () => number): Cleanup;

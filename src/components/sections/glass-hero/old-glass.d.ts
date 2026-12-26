type Cleanup = (() => void) & { setPaused?: (paused: boolean) => void };
export function mount(canvas: HTMLCanvasElement): Cleanup;
export function distanceField(): Uint8Array;

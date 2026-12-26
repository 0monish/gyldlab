export function mountStudio(canvas: HTMLCanvasElement): {
  setProgress(value: number): void;
  select(index: number): void;
  dispose(): void;
};

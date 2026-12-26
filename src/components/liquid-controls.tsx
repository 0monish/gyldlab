'use client';

import { useLayoutEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

gsap.registerPlugin(useGSAP);

// A single light moves inside the rim. The button's hit area stays still.
export function GlassSurface() {
  const layer = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const glass = layer.current;
      const control = glass?.closest('button');
      if (!glass || !control) return;
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const events = new AbortController();
        const light = glass.firstElementChild!;
        const x = gsap.quickTo(light, 'x', {
          duration: 0.25,
          ease: 'power3.out',
        });
        const y = gsap.quickTo(light, 'y', {
          duration: 0.25,
          ease: 'power3.out',
        });
        const scale = gsap.quickTo(glass, 'scale', {
          duration: 0.34,
          ease: 'back.out(2)',
        });
        const reset = () => {
          x(0);
          y(0);
          scale(1);
        };
        const track = (e: PointerEvent) => {
          const box = control.getBoundingClientRect();
          x(e.clientX - box.left - box.width * 0.2);
          y(e.clientY - box.top);
        };
        const { signal } = events;
        control.addEventListener('pointermove', track, { signal });
        control.addEventListener(
          'pointerdown',
          (e) => {
            track(e);
            scale(0.91);
          },
          { signal }
        );
        control.addEventListener('pointerup', () => scale(1), { signal });
        control.addEventListener('pointerleave', reset, { signal });
        control.addEventListener('pointercancel', reset, { signal });
        return () => events.abort();
      });
      return () => media.revert();
    },
    { scope: layer }
  );
  return (
    <span
      ref={layer}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-full border border-white/45 bg-linear-to-br from-white/25 via-white/5 to-black/10 shadow-[inset_0_1px_2px_#ffffff99,inset_0_-2px_4px_#0002,0_2px_6px_#0002] backdrop-blur-md backdrop-saturate-150"
    >
      <span className="absolute top-0 left-[20%] size-14 -translate-1/2 rounded-full bg-radial from-white/45 to-transparent to-70%" />
    </span>
  );
}

export function GlassSelector<T extends string>({
  label,
  choices,
  value,
  select,
}: {
  label: string;
  choices: readonly T[];
  value: T;
  select: (value: T) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const ready = useRef(false);
  useLayoutEffect(() => {
    const root = rail.current!;
    const marker = lens.current!;
    const button = root.querySelector<HTMLButtonElement>(
      '[aria-pressed=true]'
    )!;
    const place = (animate: boolean) => {
      const position = { x: button.offsetLeft, width: button.offsetWidth };
      gsap.killTweensOf(marker);
      if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.to(marker, {
          ...position,
          duration: 0.42,
          ease: 'back.out(1.25)',
        });
      } else gsap.set(marker, position);
    };
    place(ready.current);
    ready.current = true;
    let width = root.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== root.clientWidth) {
        width = root.clientWidth;
        place(false);
      }
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      gsap.killTweensOf(marker);
    };
  }, [value]);
  return (
    <div
      role="group"
      aria-label={label}
      ref={rail}
      className="relative isolate flex w-full items-center justify-between rounded-full bg-black/[.065] p-1 shadow-[inset_0_1px_3px_#0002] backdrop-blur-xl"
    >
      <span
        ref={lens}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1 left-0 -z-10 rounded-full bg-white/70"
      >
        <GlassSurface />
      </span>
      {choices.map((choice) => (
        <button
          type="button"
          key={choice}
          aria-pressed={value === choice}
          onClick={() => select(choice)}
          className="min-h-11 grow cursor-pointer rounded-full px-1 text-[clamp(.75rem,1.1vw,1.05rem)] font-semibold tracking-tight text-black/65 hover:text-black focus-visible:outline-2 aria-pressed:text-black"
        >
          {choice}
        </button>
      ))}
    </div>
  );
}

'use client';

import { GlassSurface } from '@/components/liquid-controls';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

import { Arrow, gutter } from '@/components/identity';
import { mountBackdrop } from '@/components/sections/glass-hero/backdrop';
import { Navigation } from '@/components/sections/glass-hero/navigation';

type Renderer = (() => void) & { setPaused?: (value: boolean) => void };

export function GlassHero() {
  const [paused, setPaused] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const pause = useRef(false);
  const renderers = useRef<Renderer[]>([]);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !backdrop.current) return;
    let stopped = false;
    const background = mountBackdrop(backdrop.current);
    renderers.current = [background];
    background.setPaused(pause.current);
    void import('./old-glass-mesh.js')
      .then(({ mount }) => {
        if (stopped) return;
        const render = mount(el, background.clock);
        renderers.current.push(render);
        render.setPaused?.(pause.current);
      })
      .catch(() => {
        if (!stopped) el.dataset.rendered = 'false';
      });
    return () => {
      stopped = true;
      renderers.current.forEach((dispose) => dispose());
      renderers.current = [];
    };
  }, []);
  function toggleMotion() {
    pause.current = !pause.current;
    setPaused(pause.current);
    renderers.current.forEach((render) => render.setPaused?.(pause.current));
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className={`group/hero relative isolate flex h-[max(580px,100svh)] flex-col justify-between overflow-hidden bg-[#07080a] text-[#f9f7f3] sm:h-[max(360px,100svh)] ${gutter}`}
    >
      <Navigation />
      <div data-nav-scene className="absolute inset-0 -z-10">
        <div className="pointer-events-none absolute inset-0 -z-20">
          <Image
            src="/brand/glass/folds.webp"
            unoptimized
            alt=""
            fill
            preload
            className="object-fill"
          />
          <canvas
            ref={backdrop}
            aria-hidden="true"
            className="absolute inset-0 size-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-transparent via-30% to-black/25" />
        <div
          data-nav-mark
          role="img"
          aria-label="GYLDLAB emblem in optical glass"
          className="absolute top-1/2 left-1/2 aspect-[1.595] w-[min(97vw,76svh)] -translate-1/2 touch-pan-y sm:w-[min(68vw,78svh)] lg:w-[min(43vw,78svh)]"
        >
          <div
            data-glass
            className="absolute inset-0 drop-shadow-[0_18px_20px_rgba(0,0,0,.28)]"
          >
            <canvas
              ref={canvas}
              aria-hidden="true"
              className="peer absolute inset-0 size-full"
            />
            <Image
              alt=""
              src="/brand/glass/glass.webp"
              unoptimized
              loading="eager"
              fill
              className="pointer-events-none object-contain peer-data-[rendered=true]:opacity-0"
            />
          </div>
        </div>
      </div>
      <div
        data-nav-hide
        className="relative flex flex-col items-start gap-4 pb-4 sm:flex-row sm:items-end sm:justify-between sm:pb-[2.1vw]"
      >
        <h1
          id="hero-heading"
          aria-label="GYLDLAB"
          className="-ml-[.022em] flex overflow-hidden font-(family-name:--display) text-[min(29.55vw,14svh)] leading-[.97] tracking-[-.026em] sm:text-[min(21vw,21.25svh)]"
        >
          {Array.from('GYLDLAB').map((letter, i) => (
            <span
              key={i}
              data-letter
              className={i === 4 ? 'mr-[.03em]' : undefined}
            >
              {letter}
            </span>
          ))}
        </h1>
        <div
          data-intro
          className="flex w-full items-center justify-between gap-5 sm:w-auto sm:gap-8"
        >
          <button
            type="button"
            onClick={toggleMotion}
            aria-label={paused ? 'Play motion' : 'Pause motion'}
            className="invisible relative isolate grid size-11 cursor-pointer place-items-center rounded-full transition-colors group-has-[canvas[data-rendered=true]]/hero:visible hover:border-white motion-reduce:hidden"
          >
            <GlassSurface />
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="size-3.5"
            >
              <path
                d={
                  paused ? 'M4 2l10 6-10 6z' : 'M4 2h2.5v12H4zm5.5 0H12v12H9.5z'
                }
              />
            </svg>
          </button>
          <a
            href="#work"
            className="group ml-auto inline-flex min-h-11 items-center gap-3 font-medium tracking-tight"
          >
            Selected work{' '}
            <Arrow className="size-4 rotate-135 transition-transform group-hover:translate-y-1" />
          </a>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useRef } from 'react';
import Image from 'next/image';

import type { Project } from '@/components/projects';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(useGSAP, Flip);

export const devices = ['Desktop', 'Laptop', 'Tablet', 'Mobile'] as const;
export type View = 'All' | (typeof devices)[number];

// The positions are measured against the two orthographic sets (2000×940
// and 1000×1240). Each device rests at the depth of its cast shadow.
const geometry = {
  Desktop: {
    case: 'display',
    image: 'desktop',
    shape: 'aspect-[1920/1472]',
    together:
      'left-[26.1%] bottom-[22.02%] w-[43.8%] portrait:left-[7.5%] portrait:bottom-[41.13%] portrait:w-[85%]',
    single: 'left-[24.5%] w-[51%] portrait:left-[3%] portrait:w-[94%]',
    screen: 'inset-x-[2.5%] top-[3.261%] aspect-video',
  },
  Laptop: {
    case: 'laptop',
    image: 'desktop',
    shape: 'aspect-[2600/1437]',
    together:
      'left-[4.15%] bottom-[12.02%] w-[31.8%] portrait:left-[2%] portrait:bottom-[8.06%] portrait:w-[57%]',
    single: 'left-[18%] w-[64%] portrait:left-[1%] portrait:w-[98%]',
    screen: 'inset-x-[6.41%] top-[4.384%] aspect-video',
  },
  Tablet: {
    case: 'tablet',
    image: 'tablet',
    shape: 'aspect-[900/1180]',
    together:
      'left-[72%] bottom-[22.13%] w-[16.75%] portrait:left-[58.2%] portrait:bottom-[12.5%] portrait:w-[35%]',
    single: 'left-[35%] w-[30%] portrait:left-[11.5%] portrait:w-[77%]',
    screen:
      'inset-x-[4.444%] top-[3.39%] aspect-[820/1100] rounded-[3.66%/2.73%]',
  },
  Mobile: {
    case: 'phone',
    image: 'mobile',
    shape: 'aspect-[640/1320]',
    together:
      'left-[87.2%] bottom-[9.15%] w-[8.65%] portrait:left-[80.3%] portrait:bottom-[4.35%] portrait:w-[15.6%]',
    single: 'left-[40.5%] w-[19%] portrait:left-[25.5%] portrait:w-[49%]',
    screen:
      'inset-x-[4.297%] top-[2.045%] aspect-[585/1266] rounded-[14%/6.48%]',
  },
} as const;

export function DeviceStage({
  project,
  view,
  select,
}: {
  project: Project;
  view: View;
  select: (next: View) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const all = view === 'All';
  const previous = useRef<ReturnType<typeof Flip.getState> | null>(null);

  function focus(next: View) {
    if (!stage.current || next === view) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      previous.current = Flip.getState(
        stage.current.querySelectorAll('[data-device]'),
        { props: 'opacity' }
      );
    }
    select(next);
  }
  useGSAP(
    () => {
      if (!previous.current) return;
      Flip.from(previous.current, {
        duration: 0.68,
        scale: true,
        ease: 'power3.inOut',
        prune: true,
      });
      previous.current = null;
    },
    { scope: stage, dependencies: [view] }
  );
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('[data-artwork]', {
        clipPath: 'inset(0 0 100% 0)',
        delay: 0.18,
        stagger: 0.07,
        ease: 'power3.inOut',
        duration: 0.66,
        clearProps: 'clipPath',
      });
    },
    { scope: stage, dependencies: [project.slug], revertOnUpdate: true }
  );

  return (
    <>
      <div className="flex flex-col justify-between gap-1 pt-4 pb-2 lg:flex-row lg:items-center lg:gap-4 lg:py-3">
        <h2
          id="project-title"
          aria-live="polite"
          className="font-(family-name:--display) text-[min(9.1vw,8svh)] leading-none tracking-[-.015em] uppercase sm:text-[min(5.4vw,8.7svh)]"
        >
          {project.name}
        </h2>
        <div
          role="group"
          aria-label="Screen size"
          className="flex w-full justify-between gap-1 text-sm font-semibold tracking-tight sm:text-base lg:w-[min(39vw,38rem)]"
        >
          {(['All', ...devices] as const).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={view === name}
              onClick={() => focus(name)}
              className="min-h-11 cursor-pointer text-black/60 hover:text-black aria-pressed:text-black aria-pressed:underline aria-pressed:decoration-2 aria-pressed:underline-offset-[6px]"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <div
          ref={stage}
          className={`relative isolate aspect-[2000/940] w-full max-w-[clamp(90svh,calc(190svh-345px),152svh)] overflow-hidden bg-[#d4d1cc] portrait:max-w-[55svh] ${view === 'Laptop' || view === 'Desktop' ? 'portrait:aspect-square' : 'portrait:aspect-[1000/1240]'}`}
        >
          <picture>
            <source
              media="(orientation: portrait)"
              srcSet="/devices/portrait.webp"
            />
            <Image
              fill
              unoptimized
              loading="eager"
              alt=""
              src="/devices/wide.webp"
              className="pointer-events-none"
            />
          </picture>
          <Image
            fill
            unoptimized
            loading="eager"
            alt=""
            src="/devices/single.webp"
            className={`pointer-events-none motion-safe:transition-opacity motion-safe:duration-500 ${all ? 'opacity-0' : 'opacity-100'}`}
          />
          {devices.map((device) => {
            const frame = geometry[device];
            const chosen = view === device;
            const hidden = !all && !chosen;
            return (
              <button
                key={device}
                type="button"
                data-device={device}
                onClick={() => focus(chosen ? 'All' : device)}
                aria-label={
                  chosen
                    ? 'Show all devices'
                    : `Enlarge ${device.toLowerCase()} view`
                }
                aria-hidden={hidden}
                tabIndex={hidden ? -1 : 0}
                className={`group absolute origin-center outline-offset-4 focus-visible:outline-2 ${frame.shape} ${chosen ? `${frame.single} bottom-[8.72%] z-10 cursor-zoom-out` : `${frame.together} cursor-zoom-in`} ${hidden ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
              >
                {chosen && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-[8%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/45 blur-md"
                  />
                )}
                <Image
                  unoptimized
                  fill
                  loading="eager"
                  src={`/devices/${frame.case}.webp`}
                  alt=""
                  draggable={false}
                  className="pointer-events-none"
                />
                <span
                  className={`absolute overflow-hidden bg-[#111] ${frame.screen}`}
                >
                  <span data-artwork className="absolute inset-0">
                    <Image
                      unoptimized
                      fill
                      loading="eager"
                      draggable={false}
                      src={`/projects/${project.slug}/${frame.image}.webp`}
                      alt={`${project.name}, ${device.toLowerCase()} layout`}
                      className="pointer-events-none object-contain"
                    />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

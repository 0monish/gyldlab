'use client';

import { GlassSurface } from '@/components/liquid-controls';

import { useRef, useState } from 'react';
import Image from 'next/image';

import { Arrow } from '@/components/identity';
import { number, projects } from '@/components/projects';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const last = projects.length - 1;
const railQuery =
  '(min-width: 900px) and (min-height: 540px) and (prefers-reduced-motion: no-preference)';

// Keep each cover square to the camera through a reading interval.
// Outside it the two neighbours turn on opposite sides of the same arc.
function pose(distance: number) {
  const depth = Math.min(1, Math.abs(distance));
  return {
    transformPerspective: 1750,
    xPercent: distance * 95,
    yPercent: depth * 3,
    rotationY: -Math.sign(distance) * depth * 32,
    scale: 1 - depth * 0.21,
    opacity: 1 - depth * 0.48,
    zIndex: 10 - Math.round(depth * 8),
  };
}

export function Gallery({ open }: { open: (index: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [current, setCurrent] = useState(0);
  const [rail, setRail] = useState(false);
  const target = useRef<number | null>(null);

  useGSAP(
    () => {
      const gallery = root.current;
      if (!gallery) return;
      const media = gsap.matchMedia();
      const cards = Array.from(
        gallery.querySelectorAll<HTMLButtonElement>('[data-project]')
      );
      media.add(railQuery, () => {
        gallery.dataset.rail = 'true';
        setRail(true);
        let selected = -1;
        const flow = { position: 0 };
        const ease = gsap.parseEase('power2.inOut');
        function render() {
          const cursor = flow.position;
          const whole = Math.floor(cursor);
          const local = gsap.utils.clamp(0, 1, (cursor - whole - 0.12) / 0.76);
          const angle = whole + ease(local);
          const next = Math.round(angle);
          if (next !== selected) {
            if (selected >= 0 && document.activeElement === cards[selected]) {
              cards[next].hidden = false;
              cards[next].focus({ preventScroll: true });
            }
            selected = next;
            setCurrent(next);
          }
          cards.forEach((card, index) => {
            const distance = index - angle;
            if (Math.abs(distance) > 2.1) {
              if (!card.hidden) card.hidden = true;
              return;
            }
            card.hidden = false;
            gsap.set(card, pose(distance));
          });
        }
        render();
        // Settle the wheel, never the document. A trackpad can stop at any pixel
        // without leaving two half-readable websites facing the visitor.
        const follow = gsap.quickTo(flow, 'position', {
          duration: 0.36,
          ease: 'power2.out',
          onUpdate: render,
        });
        let nearest = 0;
        const settle = gsap
          .delayedCall(0.14, () => {
            target.current = null;
            follow(nearest);
          })
          .pause();
        function track(scroll: ScrollTrigger) {
          const cursor = scroll.progress * last;
          nearest = Math.round(cursor);
          follow(cursor);
          settle.restart(true);
        }
        trigger.current = ScrollTrigger.create({
          trigger: gallery,
          start: 'top 60px',
          end: 'bottom bottom',
          onUpdate: track,
          onRefresh: track,
        });
        return () => {
          settle.kill();
          follow.tween.kill();
          delete gallery.dataset.rail;
          target.current = null;
          trigger.current = null;
          setRail(false);
          cards.forEach((card) => {
            card.hidden = false;
          });
          gsap.set(cards, { clearProps: 'transform,opacity,zIndex' });
        };
      });
      media.add(
        '(prefers-reduced-motion: no-preference) and (max-width: 899.99px), (prefers-reduced-motion: no-preference) and (max-height: 539.99px)',
        () => {
          cards.forEach((item, i) => {
            const frame = item.querySelector('[data-frame]');
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: item,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.18,
                },
                defaults: { ease: 'none' },
              })
              .fromTo(
                frame,
                {
                  transformPerspective: 900,
                  rotationX: 24,
                  rotationY: i % 2 ? 9 : -9,
                  scale: 0.86,
                },
                { rotationX: 0, rotationY: 0, scale: 1, duration: 0.32 }
              )
              .to(frame, { rotationX: -16, scale: 0.9, duration: 0.25 }, 0.75)
              .from(
                item.querySelector('[data-caption]'),
                { yPercent: 110, duration: 0.18 },
                0.1
              );
          });
        }
      );
      return () => media.revert();
    },
    { scope: root }
  );

  function step(direction: number) {
    const range = trigger.current;
    if (!range) return;
    const start = target.current ?? current;
    const next = gsap.utils.clamp(0, last, start + direction);
    if (next === start) return;
    target.current = next;
    window.scrollTo({
      top: range.start + ((range.end - range.start) * next) / last,
      behavior: 'smooth',
    });
  }

  return (
    <div
      ref={root}
      className="group/rail relative -mx-[4vw] md:-mx-[2.1vw] motion-safe:min-[900px]:[@media(min-height:540px)]:h-[478svh]"
    >
      <div className="group-data-[rail]/rail:sticky group-data-[rail]/rail:top-[60px] group-data-[rail]/rail:flex group-data-[rail]/rail:h-[calc(100svh-60px)] group-data-[rail]/rail:flex-col group-data-[rail]/rail:justify-center group-data-[rail]/rail:overflow-clip">
        <div className="grid grid-cols-1 gap-x-6 gap-y-14 px-[4vw] group-data-[rail]/rail:grid-cols-1 group-data-[rail]/rail:gap-0 group-data-[rail]/rail:px-0 md:grid-cols-2 md:px-[2.1vw]">
          {projects.map((project, i) => (
            <button
              type="button"
              key={project.slug}
              data-project
              aria-haspopup="dialog"
              aria-label={`View ${project.name}`}
              tabIndex={!rail || i === current ? 0 : -1}
              onClick={() => open(i)}
              onKeyDown={(e) => {
                if (!rail || !['ArrowLeft', 'ArrowRight'].includes(e.key))
                  return;
                e.preventDefault();
                step(e.key === 'ArrowLeft' ? -1 : 1);
              }}
              className="group relative w-full min-w-0 cursor-pointer text-left outline-offset-4 group-data-[rail]/rail:col-start-1 group-data-[rail]/rail:row-start-1 group-data-[rail]/rail:w-[min(62vw,115svh)] group-data-[rail]/rail:justify-self-center"
            >
              <span
                data-frame
                className="relative block aspect-video overflow-hidden bg-[#e2dfda] ring-1 ring-black/10 group-data-[rail]/rail:shadow-[0_1.2vw_2.8vw_-1.6vw_rgba(24,20,16,.35)]"
              >
                <Image
                  fill
                  unoptimized
                  loading={i < 2 ? 'eager' : 'lazy'}
                  src={`/projects/${project.slug}/desktop.webp`}
                  alt={`${project.name} desktop website`}
                  className="object-contain"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 grid size-14 translate-y-full place-items-center bg-[#ff361d] text-black transition-transform duration-300 group-focus-visible:translate-y-0 motion-reduce:transition-none [@media(hover:hover)]:group-hover:translate-y-0"
                >
                  <Arrow className="size-7" />
                </span>
              </span>
              <span className="mt-4 block overflow-hidden group-data-[rail]/rail:hidden">
                <span
                  data-caption
                  className="flex items-start gap-3 pb-1 text-xl leading-none font-bold tracking-[-.045em]"
                >
                  <span className="text-xs">{number(i)}</span>
                  {project.name}
                  {project.slug === 'keld' && (
                    <span className="self-center text-sm font-semibold tracking-tight">
                      {project.field}
                    </span>
                  )}
                  <Arrow className="ml-auto size-5" />
                </span>
              </span>
            </button>
          ))}
        </div>
        <div
          data-controls
          className="relative z-20 mx-auto mt-[clamp(1.4rem,4svh,4rem)] hidden w-[min(62vw,115svh)] items-center justify-between gap-5 group-data-[rail]/rail:flex"
        >
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-disabled={current === 0}
              aria-label="Previous website"
              className="relative isolate grid size-12 cursor-pointer place-items-center rounded-full transition-colors hover:bg-black hover:text-white aria-disabled:pointer-events-none aria-disabled:opacity-20"
            >
              <GlassSurface />
              <Arrow className="size-6 -rotate-135" />
            </button>
            <div className="flex gap-1 font-bold tracking-tight tabular-nums">
              <span className="text-[#d62a14]">{number(current)}</span> /{' '}
              {number(last)}
            </div>
          </div>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => open(current)}
            className="group relative min-w-0 grow cursor-pointer overflow-hidden py-1 text-center text-[clamp(1.55rem,2.6vw,3.75rem)] leading-none font-[730] tracking-[-.055em]"
          >
            <span className="sr-only" aria-live="polite">
              Open {projects[current].name}
            </span>
            <span aria-hidden="true" className="grid">
              {projects.map((project, i) => (
                <span
                  key={project.slug}
                  className={`col-start-1 row-start-1 flex items-center justify-center gap-3 transition-transform duration-500 ease-[cubic-bezier(.22,.8,.22,1)] ${i === current ? 'translate-y-0' : i < current ? '-translate-y-[140%]' : 'translate-y-[140%]'}`}
                >
                  {project.name}
                  {project.slug === 'keld' && (
                    <span className="self-center text-sm font-semibold tracking-tight">
                      {project.field}
                    </span>
                  )}
                  <Arrow className="size-[.57em] transition-transform group-hover:rotate-45" />
                </span>
              ))}
            </span>
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-disabled={current === last}
            aria-label="Next website"
            className="relative isolate grid size-12 cursor-pointer place-items-center rounded-full transition-colors hover:bg-black hover:text-white aria-disabled:pointer-events-none aria-disabled:opacity-20"
          >
            <GlassSurface />
            <Arrow className="size-6 rotate-45" />
          </button>
        </div>
      </div>
    </div>
  );
}

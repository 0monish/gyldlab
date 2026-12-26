'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

import { gutter } from '@/components/identity';
import { Boundary } from '@/components/sections/story';
import type { mountStudio } from '@/components/sections/studio-object';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const disciplines = [
  ['Digital design', 'Art direction, websites, storefronts and motion.'],
  [
    'Product engineering',
    'Web and desktop applications, from prototype to release.',
  ],
  [
    'Voice & automation',
    'Voice agents and workflows that connect the tools your team uses.',
  ],
];

export function Studio() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const object = useRef<ReturnType<typeof mountStudio> | null>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let stopped = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void import('@/components/sections/studio-object.js')
          .then(({ mountStudio }) => {
            if (stopped) return;
            const model = mountStudio(target);
            object.current = model;
            model.setProgress(progress.current);
            const current = section.current?.querySelector(
              '[aria-pressed=true]'
            );
            model.select(Number(current?.getAttribute('data-layer') ?? 0));
          })
          .catch(() => {
            /* The poster remains visible if WebGL fails. */
          });
      },
      { rootMargin: '650px' }
    );
    observer.observe(target);
    return () => {
      stopped = true;
      observer.disconnect();
      object.current?.dispose();
      object.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      const element = section.current;
      if (!element) return;
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const travel = { position: 0 };
        let previous = -1;
        const update = () => {
          const p = travel.position;
          progress.current = p;
          object.current?.setProgress(p);
          const index = p < 0.435 ? 0 : p < 0.57 ? 1 : 2;
          if (index !== previous) {
            previous = index;
            setActive(index);
          }
        };
        gsap.to(travel, {
          position: 1,
          ease: 'none',
          onUpdate: update,
          scrollTrigger: {
            trigger: element,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.3,
          },
        });
        const enter = gsap.timeline({
          scrollTrigger: {
            trigger: element,
            invalidateOnRefresh: true,
            start: 'top 82%',
            end: 'top 14%',
            scrub: 0.28,
          },
        });
        enter
          .from('[data-studio-title]', {
            xPercent: () =>
              innerWidth >= 768 && innerWidth > innerHeight ? 63 : 0,
            scale: () =>
              innerWidth >= 768 && innerWidth > innerHeight ? 2.28 : 1.1,
            transformOrigin: '50% 50%',
            duration: 0.88,
            ease: 'power2.inOut',
          })
          .from(
            '[data-studio-intro]',
            { yPercent: 32, opacity: 0, duration: 0.48 },
            0.52
          )
          .from(
            '[data-discipline]',
            {
              scaleX: 0,
              transformOrigin: 'left',
              duration: 0.6,
              stagger: 0.09,
              ease: 'power3.inOut',
            },
            0.32
          );
      });
      return () => media.revert();
    },
    { scope: section }
  );
  useGSAP(
    () => {
      object.current?.select(active);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        gsap.from('[data-detail]', {
          yPercent: 55,
          opacity: 0,
          duration: 0.39,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
    },
    { scope: section, dependencies: [active], revertOnUpdate: true }
  );

  return (
    <section
      ref={section}
      id="about"
      aria-labelledby="about-title"
      className="relative z-10 bg-[#101010] text-[#f7f6f2] motion-safe:md:landscape:[@media(min-height:540px)]:h-[212svh] motion-safe:[@media(min-height:660px)]:h-[212svh]"
    >
      <Boundary />
      <div
        className={`${gutter} sticky top-0 grid min-h-svh content-center gap-y-6 overflow-clip py-10 md:landscape:grid-cols-[46%_54%] md:landscape:grid-rows-[auto_auto] md:landscape:py-[4svh]`}
      >
        <div className="relative z-10">
          <h2
            data-studio-title
            id="about-title"
            className="font-(family-name:--display) text-[min(22vw,12svh)] leading-[.98] tracking-[-.02em] uppercase md:landscape:text-[min(10.6vw,19svh)]"
          >
            The Studio
          </h2>
          <p
            data-studio-intro
            className="mt-5 max-w-[23ch] text-[clamp(1.23rem,min(6.6vw,3.6svh),3rem)] leading-[1.04] font-semibold tracking-[-.045em] text-balance md:landscape:mt-[4svh] md:landscape:text-[min(3.3vw,5.3svh)]"
          >
            We design the interface and build the software behind it.
          </p>
        </div>
        <div className="relative -my-4 h-[34svh] min-h-52 w-full self-center md:portrait:h-[39svh] md:landscape:col-start-2 md:landscape:row-span-2 md:landscape:row-start-1 md:landscape:my-0 md:landscape:h-[min(84svh,55vw)]">
          <canvas
            aria-hidden="true"
            ref={canvas}
            className="peer absolute inset-0 size-full touch-pan-y"
          />
          <Image
            src="/brand/glass/studio.webp"
            alt=""
            unoptimized
            fill
            className="pointer-events-none object-contain peer-data-[rendered=true]:opacity-0"
          />
        </div>
        <div
          role="group"
          aria-label="Services"
          className="relative self-end md:landscape:mt-[5svh] md:landscape:mr-[3vw]"
        >
          {disciplines.map(([name], i) => (
            <button
              key={name}
              type="button"
              data-layer={i}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              onFocus={() => setActive(i)}
              aria-controls="service-detail"
              className="group relative flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 py-[1.5svh] text-left text-[clamp(1.25rem,min(2.35vw,4.3svh),4rem)] leading-none font-semibold tracking-[-.04em] text-white/60 transition-colors hover:text-white aria-pressed:text-white motion-reduce:transition-none"
            >
              <span
                data-discipline
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px bg-white/25"
              />
              <span className="group-hover:translate-x-1 motion-safe:transition-transform">
                {name}
              </span>
              <span aria-hidden="true" className="relative h-[.55em] w-[1.7em]">
                <span className="absolute top-0 right-0 size-[.55em] origin-right scale-50 bg-current transition-transform group-aria-pressed:scale-100 group-aria-pressed:bg-[#ff361d] motion-reduce:transition-none" />
              </span>
            </button>
          ))}
          <div
            id="service-detail"
            className="min-h-[4.8em] overflow-hidden border-t border-white/25 pt-4 text-base leading-snug tracking-tight text-[#cfcdc8] md:landscape:text-[clamp(1rem,1.28vw,1.6rem)]"
          >
            <p data-detail key={active} className="max-w-[38ch]">
              {disciplines[active][1]}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

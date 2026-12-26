'use client';

import { type ReactNode, useRef } from 'react';
import Image from 'next/image';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Positions in each shot are fractions of the scroll from one frame to the next.
// The work title owns the opening handoff. The window never changes layout size.
const OPEN = { pull: 0.04, title: 0.225, split: 0.5, shut: 0.72, read: 0.9 };
const cutEase = 'power2.inOut';

export function Story({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const page = root.current;
      if (!page) return;
      // An initial URL fragment may resolve before fonts and the gallery
      // have settled. Restore only that landing, never a later manual scroll.
      const landing = location.hash;
      let stopped = false;
      if (['#about', '#contact', '#work', '#technology'].includes(landing)) {
        void document.fonts.ready.then(() =>
          requestAnimationFrame(() => {
            if (!stopped && location.hash === landing)
              document
                .getElementById(landing.slice(1))
                ?.scrollIntoView({ behavior: 'instant' });
          })
        );
      }
      const intro = page.querySelector<HTMLElement>('[data-preloader]')!;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let seen = false;
      try {
        seen = sessionStorage.getItem('gyldlab-preview-mono') === '1';
      } catch {
        /* Storage may be disabled. */
      }
      const input = new AbortController();
      if (!landing && window.scrollY < 10 && !seen) {
        const finish = () => {
          input.abort();
          intro.hidden = true;
          try {
            sessionStorage.setItem('gyldlab-preview-mono', '1');
          } catch {
            /* The intro still works without storage. */
          }
        };
        intro.hidden = false;
        const sequence = gsap.timeline({
          onComplete: finish,
          defaults: { ease: 'power3.out' },
        });
        if (reduced.matches) {
          sequence.to(intro, { opacity: 0, duration: 0.16 }, 1.9);
        } else {
          // Assemble the mark, match the live canvas, then open from its centre.
          const mark = page.querySelector<HTMLElement>('[data-nav-mark]')!;
          const proof = intro.querySelector<HTMLElement>('[data-proof]')!;
          const match = () => (mark.clientWidth * 0.85) / proof.clientWidth;
          sequence
            .addLabel('assemble', 0)
            .from(
              '[data-slice]',
              {
                xPercent: (i: number) => (i === 1 ? 125 : -125),
                duration: 0.72,
                stagger: 0.085,
                ease: 'power4.out',
              },
              'assemble'
            )
            .from(
              '[data-note]',
              { opacity: 0, y: 8, duration: 0.35 },
              'assemble+=.2'
            )
            .to(
              proof,
              { scale: 1.08, duration: 1.34, ease: 'power1.out' },
              'assemble'
            )
            .addLabel('align', 1.34)
            .to(
              proof,
              { scale: match, duration: 0.78, ease: 'power3.inOut' },
              'align'
            )
            .to(
              '[data-note]',
              { opacity: 0, y: -8, duration: 0.24 },
              'align+=.18'
            )
            .addLabel('expose', 1.92)
            .fromTo(
              '[data-nav-scene]',
              { filter: 'grayscale(1)' },
              { filter: 'grayscale(0)', duration: 0.95, clearProps: 'filter' },
              'expose+=.17'
            )
            .to(
              '[data-slice]',
              {
                opacity: 0,
                stagger: { each: 0.07, from: 'center' },
                duration: 0.27,
              },
              'expose'
            )
            .to(
              '[data-curtain]',
              {
                yPercent: (i: number) => (i ? 101 : -101),
                duration: 0.8,
                ease: 'power3.inOut',
              },
              'expose'
            )
            .from(
              '[data-letter]',
              {
                yPercent: 107,
                stagger: 0.035,
                duration: 0.54,
                clearProps: 'transform',
              },
              'expose+=.4'
            )
            .from(
              '[data-intro]',
              {
                opacity: 0,
                y: 12,
                duration: 0.45,
                clearProps: 'transform,opacity',
              },
              'expose+=.52'
            );
        }
        const skip = () => {
          sequence.progress(1);
        };
        for (const event of [
          'wheel',
          'scroll',
          'pointerdown',
          'keydown',
          'hashchange',
        ]) {
          window.addEventListener(event, skip, {
            signal: input.signal,
            passive: true,
          });
        }
        reduced.addEventListener('change', skip, { signal: input.signal });
      }
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const opening = page.querySelector<HTMLElement>('[data-window]')!;
        const handoff = gsap.timeline({
          scrollTrigger: {
            trigger: '#work',
            start: 'top bottom',
            end: 'top top',
            scrub: 0.17,
            invalidateOnRefresh: true,
          },
          defaults: { ease: cutEase },
        });
        // Pull the mark through the space between the two words, then let
        // the words close up. Hide the departing controls from keyboard users.
        const lens = { width: 0, height: 0 };
        const setClip = gsap.quickSetter(opening, 'clipPath');
        function crop() {
          setClip(`inset(${lens.height}% ${lens.width}%)`);
        }
        const mark = page.querySelector<HTMLElement>('[data-nav-mark]')!;
        handoff
          .to(
            lens,
            {
              width: () => (innerWidth < 768 ? 40.2 : 38.7),
              height: () =>
                50 - Math.min(22, ((innerWidth * 0.085) / innerHeight) * 100),
              onUpdate: crop,
              duration: OPEN.split - OPEN.pull,
            },
            OPEN.pull
          )
          .to(
            opening,
            {
              xPercent: () => (innerWidth < 768 ? 32 : 6.25),
              y: () => (innerWidth < 768 ? innerWidth * 0.136 : 0),
              duration: OPEN.split - OPEN.pull,
            },
            OPEN.pull
          )
          .to(
            '[data-glass]',
            {
              scale: () =>
                Math.min(0.75, (innerWidth * 0.2) / mark.clientWidth),
              duration: OPEN.split,
            },
            0
          )
          .to('[data-nav-hide]', { autoAlpha: 0, duration: 0.17 }, OPEN.pull)
          .to(
            lens,
            {
              width: 50,
              height: 50,
              onUpdate: crop,
              duration: OPEN.shut - OPEN.split,
            },
            OPEN.split
          )
          .set(opening, { visibility: 'hidden' }, OPEN.shut)
          .fromTo(
            '[data-work-word]',
            {
              xPercent: (i: number) => (i ? 110 : -78),
              scaleX: 0.77,
              transformOrigin: (i: number) =>
                i ? 'right center' : 'left center',
            },
            {
              xPercent: (i: number) => (innerWidth < 768 ? 0 : i ? 17 : 0),
              scaleX: () => (innerWidth < 768 ? 1 : 0.77),
              ease: 'power3.out',
              duration: OPEN.split - OPEN.title,
            },
            OPEN.title
          )
          .to(
            '[data-work-word]',
            { scaleX: 1, xPercent: 0, duration: 0.26 },
            OPEN.split
          )
          .fromTo(
            '#work-title',
            { y: 0 },
            {
              y: () =>
                -page.querySelector('#work-title')!.clientHeight / 2 -
                innerWidth * 0.034,
              duration: OPEN.split,
            },
            0
          )
          .to('#work-title', { y: 0, duration: 0.36 }, OPEN.split)
          .to(
            opening,
            {
              y: () =>
                -innerHeight * 0.148 +
                (innerWidth < 768 ? innerWidth * 0.136 : 0),
              duration: 0.22,
              ease: 'power1.out',
            },
            OPEN.split
          )
          .from(
            '[data-count]',
            { rotation: 28, scale: 0, duration: 0.21, ease: 'back.out(1.35)' },
            0.67
          )
          .from(
            '[data-gallery-head]',
            { yPercent: 80, opacity: 0, duration: 0.28 },
            0.51
          )
          .from(
            '[data-gallery-body]',
            {
              y: () => innerHeight * (innerWidth < 768 ? 0.025 : 0.12),
              duration: 0.42,
            },
            0.44
          )
          .set('[data-gallery-body]', { clearProps: 'transform' }, OPEN.read)
          .to({}, { duration: 1 }, 0);
        // The next chapter crosses the boundary on a stepped cut derived from
        // the G. Both edges are gone when a section reaches its reading position.
        page
          .querySelectorAll<HTMLElement>('[data-boundary]')
          .forEach((boundary) => {
            const incoming = boundary.parentElement!;
            const sheet = gsap.timeline({
              scrollTrigger: {
                trigger: incoming,
                start: 'top bottom',
                end: 'top top',
                scrub: 0.16,
              },
            });
            sheet
              .fromTo(
                boundary.querySelectorAll('path'),
                { scaleY: 0, transformOrigin: 'center bottom' },
                {
                  scaleY: 1,
                  duration: 0.52,
                  stagger: 0.054,
                  ease: 'power2.inOut',
                }
              )
              .to(
                boundary.querySelectorAll('path'),
                { scaleY: 0, duration: 0.4, stagger: 0.04, ease: 'power1.in' },
                0.65
              );
          });
        return () => gsap.set(opening, { clearProps: 'clipPath' });
      });
      return () => {
        stopped = true;
        input.abort();
        intro.hidden = true;
        media.revert();
      };
    },
    { scope: root }
  );
  return (
    <div ref={root} className="overflow-x-clip">
      <div
        hidden
        data-preloader
        className="fixed inset-0 z-50 overflow-hidden text-white"
      >
        <div
          data-curtain
          className="absolute inset-x-0 top-0 h-[50.1%] bg-black"
        />
        <div
          data-curtain
          className="absolute inset-x-0 bottom-0 h-[50.1%] bg-black"
        />
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-1/2"
        >
          <div
            data-proof
            className="relative aspect-[1.595] w-[min(38vw,20svh)] overflow-hidden"
          >
            {[
              '[clip-path:inset(0_0_68.6%_0)]',
              '[clip-path:inset(31.2%_0_36%_0)]',
              '[clip-path:inset(63.8%_0_0_0)]',
            ].map((mask) => (
              <div key={mask} data-slice className={`absolute inset-0 ${mask}`}>
                <Image
                  src="/brand/GYLDLAB-B.svg"
                  unoptimized
                  loading="eager"
                  alt=""
                  fill
                  className="object-contain brightness-0 invert"
                />
              </div>
            ))}
          </div>
        </div>
        <p
          data-note
          className="absolute inset-x-0 bottom-[8svh] text-center text-[clamp(.9rem,1.2vw,1.35rem)] font-medium tracking-[-.025em]"
        >
          Site in development. Enjoy the preview.
        </p>
      </div>
      {children}
    </div>
  );
}

// The upper shoulder and the lower chamfer of the original emblem form
// complementary cuts. The second path closes over the first like a shutter.
export function Boundary({ outro = false }: { outro?: boolean }) {
  const d = outro
    ? 'M0 0 H23 L52 82 H100 V100 H0Z'
    : 'M0 82 H21 Q33 82 33 48 V0 H100 V100 H0Z';
  return (
    <svg
      aria-hidden="true"
      data-boundary
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-3px)] h-[55svh] w-full overflow-visible motion-reduce:hidden"
    >
      <path d={d} fill={outro ? '#f7f6f2' : '#ff361d'} />
      <path d={d} fill={outro ? '#ff361d' : '#101010'} />
    </svg>
  );
}

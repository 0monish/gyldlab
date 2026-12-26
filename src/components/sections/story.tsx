'use client';

import { type ReactNode, useRef } from 'react';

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
        seen = sessionStorage.getItem('gyldlab-preview') === '1';
      } catch {
        /* Storage may be disabled. */
      }
      const input = new AbortController();
      if (!landing && window.scrollY < 10 && !seen) {
        const finish = () => {
          input.abort();
          intro.hidden = true;
          try {
            sessionStorage.setItem('gyldlab-preview', '1');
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
          sequence
            .from(
              '[data-proof]',
              { yPercent: 110, stagger: 0.035, duration: 0.55 },
              0
            )
            .from('[data-note]', { opacity: 0, y: 8, duration: 0.32 }, 0.24)
            .fromTo(
              '[data-rule]',
              { scaleX: 0 },
              { scaleX: 1, duration: 1.52, ease: 'power2.inOut' },
              0.15
            )
            .to('[data-note]', { opacity: 0, duration: 0.18 }, 1.78)
            .to(
              '[data-proof]',
              {
                yPercent: -112,
                stagger: 0.022,
                duration: 0.4,
                ease: 'power3.in',
              },
              1.72
            )
            .to(
              intro,
              {
                clipPath: 'polygon(0 0,100% 0,100% 0,0 0)',
                duration: 0.7,
                ease: 'power3.inOut',
              },
              1.94
            )
            .from(
              '[data-letter]',
              {
                yPercent: 107,
                stagger: 0.038,
                duration: 0.65,
                clearProps: 'transform',
              },
              2.1
            )
            .from(
              '[data-intro]',
              {
                opacity: 0,
                y: 12,
                duration: 0.5,
                clearProps: 'transform,opacity',
              },
              2.21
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
        className="fixed inset-0 z-50 bg-[#ff361d] text-[#101010] [clip-path:polygon(0_0,100%_0,100%_100%,0_100%)]"
      >
        <div className="flex h-full flex-col items-center justify-center gap-6">
          <div
            aria-hidden="true"
            className="flex overflow-hidden font-(family-name:--display) text-[min(28vw,32svh)] leading-[.98] tracking-[-.026em]"
          >
            {Array.from('GYLDLAB').map((letter, i) => (
              <span
                key={i}
                data-proof
                className={i === 4 ? 'mr-[.03em]' : undefined}
              >
                {letter}
              </span>
            ))}
          </div>
          <p
            data-note
            className="text-[clamp(.94rem,1.6vw,2rem)] font-bold tracking-[-.045em]"
          >
            Site in development. Enjoy the preview.
          </p>
        </div>
        <div
          data-rule
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-black motion-reduce:hidden"
        />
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

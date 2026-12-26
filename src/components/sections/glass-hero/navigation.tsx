'use client';

import { type MouseEvent, useRef } from 'react';

import { Arrow, arrowMotion, gutter, links } from '@/components/identity';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

gsap.registerPlugin(useGSAP);

const rollDelays = [
  'delay-0',
  'delay-[15ms]',
  'delay-[30ms]',
  'delay-[45ms]',
  'delay-[60ms]',
  'delay-[75ms]',
  'delay-[90ms]',
  'delay-[105ms]',
  'delay-[120ms]',
  'delay-[135ms]',
];
const destinations = [...links, ['Contact', '#contact']];
const wordmark =
  'text-[clamp(1.32rem,2.2vw,3rem)] leading-none font-[850] tracking-[-.075em]';
const toggle =
  'group inline-flex min-h-12 cursor-pointer items-center gap-3 text-base font-bold tracking-[-.04em] sm:gap-4 sm:text-lg';

// Both ends of the cut arrive together. The centre leads while moving and
// flattens exactly at rest, even when the playhead reverses halfway.
function edge(progress: number) {
  const x = 100 * (1 - progress);
  const bend = Math.sin(progress * Math.PI);
  return `M 101 -1 H ${x} C ${x + 9 * bend} 24 ${x - 30 * bend} 54 ${x - 17 * bend} 76 Q ${x - 11 * bend} 91 ${x} 101 H 101 Z`;
}

export function Navigation() {
  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const transition = useRef<gsap.core.Timeline | null>(null);
  const pending = useRef<string | null>(null);
  const closing = useRef(false);

  function finish() {
    const panel = dialog.current;
    if (!panel?.open) return;
    panel.close();
    panel
      .querySelectorAll('[data-sheet]')
      .forEach((path) => path.setAttribute('d', edge(0)));
    trigger.current?.setAttribute('aria-expanded', 'false');
    const href = pending.current;
    pending.current = null;
    closing.current = false;
    if (href) {
      const destination = document.getElementById(href.slice(1));
      if (!destination) return;
      if (location.hash === href) destination.scrollIntoView();
      else location.hash = href;
      destination.setAttribute('tabindex', '-1');
      destination.focus({ preventScroll: true });
    }
  }

  useGSAP(
    () => {
      const panel = dialog.current;
      const hero = header.current?.parentElement;
      if (!panel || !hero) return;
      const media = gsap.matchMedia();
      media.add(
        {
          wide: '(min-width: 768px)',
          small: '(max-width: 767.99px)',
          desktop: '(min-width: 1024px)',
          reduced: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { wide, desktop } = context.conditions!;
          const timeline = gsap.timeline({
            paused: true,
            onReverseComplete: finish,
          });
          transition.current = timeline;
          panel.querySelectorAll('path[data-sheet]').forEach((path, i) => {
            const shape = { amount: 0 };
            timeline.to(
              shape,
              {
                amount: 1,
                duration: 0.7,
                ease: 'power3.inOut',
                onUpdate: () => {
                  path.setAttribute('d', edge(shape.amount));
                },
              },
              i * 0.065
            );
          });
          timeline
            .to(
              hero.querySelectorAll('[data-nav-hide]'),
              { autoAlpha: 0, duration: 0.21, ease: 'power2.in' },
              0
            )
            .to(
              hero.querySelector('[data-nav-scene]'),
              {
                xPercent: wide ? -31.25 : 0,
                scale: wide ? 1 : 0.84,
                duration: 0.86,
                ease: 'power3.inOut',
              },
              0
            )
            .from(
              '[data-nav-brand]',
              { opacity: 0, y: -8, duration: 0.32 },
              0.46
            )
            .from('[data-nav-toggle]', { opacity: 0, duration: 0.12 }, 0.2)
            .from(
              '[data-cross]',
              { rotation: -90, duration: 0.65, ease: 'power3.inOut' },
              0
            )
            .from(
              '[data-nav-label]',
              {
                yPercent: 110,
                duration: 0.43,
                stagger: 0.048,
                ease: 'power4.out',
              },
              0.57
            )
            .from(
              '[data-nav-foot]',
              {
                y: 16,
                opacity: 0,
                duration: 0.32,
                stagger: 0.048,
                ease: 'power3.out',
              },
              0.68
            );
          if (wide) {
            timeline.to(
              hero.querySelector('[data-nav-mark]'),
              {
                scale: desktop ? 0.74 : 0.48,
                duration: 0.85,
                ease: 'power3.inOut',
              },
              0
            );
          }
          if (panel.open) {
            if (closing.current) finish();
            else timeline.progress(1);
          }

          return () => {
            transition.current = null;
          };
        }
      );
      return () => media.revert();
    },
    { scope: header }
  );

  function openMenu() {
    const panel = dialog.current;
    if (!panel) return;
    closing.current = false;
    pending.current = null;
    if (!panel.open) {
      panel.showModal();
      panel
        .querySelector<HTMLButtonElement>('[data-nav-toggle]')
        ?.focus({ preventScroll: true });
    }
    trigger.current?.setAttribute('aria-expanded', 'true');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      transition.current?.progress(1).pause();
    else transition.current?.timeScale(1).play();
  }
  function closeMenu(href?: string) {
    if (closing.current && !href) {
      openMenu();
      return;
    }
    closing.current = true;
    pending.current = href ?? null;
    const timeline = transition.current;
    if (
      !timeline ||
      !timeline.progress() ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      timeline?.pause(0, true);
      finish();
    } else timeline.timeScale(1.48).reverse();
  }
  function follow(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    closeMenu(href);
  }
  return (
    <header ref={header} className="relative z-10">
      <div data-nav-hide className="flex items-center gap-3 pt-5 sm:pt-[4svh]">
        <a
          href="#top"
          aria-label="GYLDLAB home"
          className="text-[clamp(.94rem,1.52vw,2rem)] leading-[.99] font-[710] tracking-[-.045em]"
        >
          Design &amp; engineering
          <br />
          studio in India
        </a>
        <p className="absolute top-full left-0 mt-2 flex items-center gap-2 text-xs font-medium tracking-tight text-white/80 sm:text-sm">
          <span aria-hidden="true" className="size-1.5 bg-[#ff361d]" />
          Still building the site. Enjoy the sneak peek!
        </p>
        <a
          href="#contact"
          className="group ml-auto hidden min-h-12 items-center gap-2 text-base font-medium tracking-[-.035em] sm:mr-7 sm:flex"
        >
          Get in touch <Arrow className={arrowMotion} />
        </a>
        <button
          ref={trigger}
          type="button"
          onClick={openMenu}
          className={`${toggle} ml-auto sm:ml-0`}
          aria-haspopup="dialog"
          aria-controls="site-navigation"
          aria-expanded="false"
        >
          Menu
          <svg
            viewBox="0 0 36 24"
            className="w-9"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <path d="M0 7H36" />
            <path
              d="M0 17H26"
              className="origin-left transition-transform group-hover:scale-x-[1.38] motion-reduce:transition-none"
            />
          </svg>
        </button>
      </div>
      <dialog
        ref={dialog}
        id="site-navigation"
        aria-label="Navigation"
        onCancel={(event) => {
          event.preventDefault();
          if (!closing.current) closeMenu();
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-[#11100f] backdrop:bg-transparent"
      >
        <button
          type="button"
          aria-label="Dismiss navigation"
          tabIndex={-1}
          className="absolute inset-y-0 left-0 hidden w-[37.5%] cursor-pointer md:block"
          onClick={() => closeMenu()}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[62.5%]">
          <svg
            aria-hidden="true"
            className="size-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path data-sheet d={edge(0)} fill="#f7f6f2" />
            <path data-sheet d={edge(0)} fill="#ff361d" />
          </svg>
        </div>
        <div className="pointer-events-none relative flex h-full flex-col overflow-y-auto overscroll-contain">
          <div
            className={`flex shrink-0 items-center justify-between pt-5 sm:pt-[4svh] ${gutter}`}
          >
            <a
              href="#top"
              data-nav-brand
              onClick={(e) => follow(e, '#top')}
              className={`${wordmark} pointer-events-auto md:text-[#fff9f0]`}
            >
              GYLDLAB
            </a>
            <button
              type="button"
              data-nav-toggle
              aria-label="Close menu"
              className={`${toggle} pointer-events-auto`}
              onClick={() => closeMenu()}
            >
              Close
              <svg
                data-cross
                viewBox="0 0 36 24"
                className="w-9"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              >
                <path d="M8 2L28 22M8 22L28 2" />
              </svg>
            </button>
          </div>
          <nav
            aria-label="Main"
            className="pointer-events-auto my-auto shrink-0 px-[4vw] py-9 md:ml-[37.5%] md:py-[4vh] md:pr-[2.1vw] md:pl-[3.5vw]"
          >
            {destinations.map(([label, href]) => (
              <a
                key={href}
                aria-label={label}
                href={href}
                onClick={(e) => follow(e, href)}
                className="group relative flex items-center gap-[.22em] overflow-hidden py-[.028em] font-(family-name:--display) text-[min(17.8vw,15.4dvh)] leading-[1] tracking-[-.024em] uppercase outline-offset-2 md:text-[min(10.8vw,15.4dvh)]"
              >
                <span
                  data-nav-label
                  className="flex min-w-0 items-center gap-[.22em]"
                >
                  <span className="flex" aria-hidden="true">
                    {Array.from(label).map((letter, i) => (
                      <span
                        key={i}
                        className={`relative block transition-transform duration-500 ease-[cubic-bezier(.25,1,.3,1)] group-hover:-translate-y-full group-focus-visible:-translate-y-full motion-reduce:transition-none ${rollDelays[i]}`}
                      >
                        {letter}
                        <span className="absolute inset-x-0 top-full text-[#fff8ef]">
                          {letter}
                        </span>
                      </span>
                    ))}
                  </span>
                  <Arrow className="size-[.53em] shrink-0 translate-y-1/2 stroke-[2.5] text-[#fff8ef] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none" />
                </span>
              </a>
            ))}
          </nav>
          <div
            className={`pointer-events-auto flex shrink-0 flex-wrap items-center justify-between gap-3 pb-5 text-[clamp(.95rem,1.25vw,1.5rem)] font-semibold tracking-[-.035em] sm:pb-[4svh] ${gutter}`}
          >
            <a
              href="mailto:hello@gyldlab.com"
              data-nav-foot
              className="inline-flex min-h-11 items-center hover:underline md:text-[#fff9f0]"
            >
              hello@gyldlab.com
            </a>
            <div className="flex gap-5 md:gap-8">
              <a
                data-nav-foot
                className="group flex min-h-11 items-center gap-1"
                href="https://github.com/gyldlab"
              >
                GitHub <Arrow className={arrowMotion} />
              </a>
              <a
                data-nav-foot
                className="group flex min-h-11 items-center gap-1"
                href="https://www.linkedin.com/company/gyldlab/"
              >
                LinkedIn <Arrow className={arrowMotion} />
              </a>
            </div>
          </div>
        </div>
      </dialog>
    </header>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

import { Arrow, gutter } from '@/components/identity';
import { number, projects, type Tool, tools } from '@/components/projects';
import { ProjectViewer } from '@/components/sections/project-viewer';
import { Gallery } from '@/components/sections/work-gallery';
import { TechMark } from '@/components/tech-mark';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);
const modes = ['Gallery', 'Index', 'Technology'] as const;
type Mode = (typeof modes)[number];

function ProjectIndex({
  open,
  filter,
}: {
  open: (i: number) => void;
  filter?: Tool;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const rows = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  // CodeGrid's Aardvark list follows the active row. Keep the workstation
  // screenshot upright and retarget one shared preview on rapid changes.
  useGSAP(
    () => {
      const card = preview.current;
      const list = rows.current;
      if (!list || !card || filter) return;
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      const row = hover === null ? null : (list.children[hover] as HTMLElement);
      if (!row) {
        gsap.to(card, {
          autoAlpha: 0,
          scale: 0.92,
          duration: reduced ? 0 : 0.18,
          overwrite: true,
        });
        return;
      }
      gsap.to(card, {
        autoAlpha: 1,
        scale: 1,
        y: row.offsetTop + row.offsetHeight / 2,
        ease: 'power3.out',
        duration: reduced ? 0 : 0.4,
        overwrite: true,
      });
    },
    { scope: rows, dependencies: [hover, filter] }
  );
  return (
    <div
      ref={rows}
      onMouseLeave={() => setHover(null)}
      className="relative border-b border-black/35"
    >
      {projects.map((p, i) => {
        if (filter && !p.tech.some((t) => t === filter)) return null;
        return (
          <button
            type="button"
            key={p.slug}
            data-row
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onClick={() => open(i)}
            aria-haspopup="dialog"
            aria-label={`View ${p.name}`}
            className="group relative flex min-h-16 w-full cursor-pointer items-center gap-4 border-t border-black/35 py-4 text-left hover:text-[#cd240e] focus-visible:text-[#cd240e] md:gap-[3vw] md:py-[1.4vw]"
          >
            <span className="text-sm font-bold tabular-nums">{number(i)}</span>
            <span className="text-[clamp(1.45rem,3.6vw,6rem)] leading-none font-bold tracking-[-.055em] group-hover:translate-x-2 motion-safe:transition-transform">
              {p.name}
            </span>
            <span
              className={
                p.slug === 'keld'
                  ? 'ml-auto text-right text-sm font-semibold lg:text-base'
                  : 'ml-auto hidden text-base font-medium lg:block'
              }
            >
              {p.field}
            </span>
            <Arrow className="ml-auto size-5 shrink-0 group-hover:rotate-45 motion-safe:transition-transform lg:ml-0 lg:size-8" />
          </button>
        );
      })}
      {!filter && (
        <div
          ref={preview}
          aria-hidden="true"
          className="pointer-events-none invisible absolute top-0 right-[23%] z-10 hidden aspect-video w-[20vw] -translate-y-1/2 bg-white shadow-xl lg:block"
        >
          <Image
            src={`/projects/${projects[hover ?? 0].slug}/desktop.webp`}
            alt=""
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      )}
    </div>
  );
}

export function Work() {
  const [mode, setMode] = useState<Mode>('Gallery');
  const [tool, setTool] = useState<Tool>('Next.js');
  const [active, setActive] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const hashNavigation = useRef(false);
  function openProject(i: number) {
    trigger.current = document.activeElement as HTMLElement;
    setActive(i);
  }
  function closeProject() {
    setActive(null);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true })
    );
  }

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-work-progress]',
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section.current,
              start: 'top 20%',
              end: 'bottom bottom',
              scrub: true,
            },
          }
        );
      });
      return () => media.revert();
    },
    { scope: section }
  );
  useEffect(() => {
    const sync = () => {
      if (location.hash !== '#technology' && location.hash !== '#work') return;
      hashNavigation.current = true;
      setMode(location.hash === '#technology' ? 'Technology' : 'Gallery');
    };
    if (location.hash === '#technology') sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useGSAP(
    () => {
      ScrollTrigger.refresh();
      let frame: number | undefined;
      // A layout refresh can interrupt the browser's initial anchor scroll
      // when switching between the technology list and the taller gallery.
      if (hashNavigation.current) {
        hashNavigation.current = false;
        const href = location.hash;
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (location.hash === href)
              section.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                  .matches
                  ? 'instant'
                  : 'smooth',
              });
          });
        });
      }
      if (
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        mode !== 'Gallery'
      ) {
        gsap.from('[data-row]', {
          clipPath: 'inset(0 0 100% 0)',
          xPercent: mode === 'Index' ? -2 : 2,
          duration: 0.38,
          stagger: 0.024,
          ease: 'power3.out',
          clearProps: 'transform,clipPath',
        });
      }
      return () => {
        if (frame !== undefined) cancelAnimationFrame(frame);
      };
    },
    { dependencies: [mode, tool], scope: section, revertOnUpdate: true }
  );
  useGSAP(
    () => {
      if (
        mode !== 'Technology' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return;
      gsap.from('[data-tech-option]', {
        transformPerspective: 600,
        rotationX: -65,
        y: 14,
        opacity: 0,
        duration: 0.46,
        stagger: 0.034,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: section, dependencies: [mode], revertOnUpdate: true }
  );
  function changeMode(value: Mode) {
    hashNavigation.current = false;
    if (value === mode) return;
    if ((section.current?.getBoundingClientRect().top ?? 0) < 0)
      section.current?.scrollIntoView({ behavior: 'instant' });
    setMode(value);
    history.replaceState(
      null,
      '',
      value === 'Technology' ? '#technology' : '#work'
    );
  }
  return (
    <section
      id="work"
      ref={section}
      aria-labelledby="work-title"
      className={`${gutter} relative isolate pt-[3.4vw] pb-[9vw]`}
    >
      <span id="technology" aria-hidden="true" className="absolute top-0" />
      <h2
        id="work-title"
        aria-label="Selected work"
        className="relative flex items-start justify-between"
      >
        <span
          aria-hidden="true"
          className="-ml-[.02em] flex flex-col font-(family-name:--display) text-[26.7vw] leading-[.97] tracking-[-.021em] uppercase md:flex-row md:gap-[.14em] md:text-[16.05vw]"
        >
          {['Selected', 'Work'].map((word) => (
            <span
              key={word}
              data-work-word
              className="block last:max-md:text-[32vw]"
            >
              {word}
            </span>
          ))}
        </span>
        <span
          aria-hidden="true"
          data-count
          className="pt-[.45em] text-[6.5vw] leading-none font-extrabold tracking-[-.06em] max-md:absolute max-md:top-[45%] max-md:right-0 md:text-[2.85vw]"
        >
          ({number(projects.length - 1)})
        </span>
      </h2>
      <div
        data-gallery-head
        className="sticky top-0 z-30 mb-5 flex h-[60px] items-center gap-5 bg-[#f7f6f2]"
      >
        <div className="relative h-[2px] grow bg-black/15" aria-hidden="true">
          <span
            data-work-progress
            className="absolute inset-0 origin-left bg-[#ff361d]"
          />
        </div>
        <div
          role="group"
          aria-label="Browse work"
          className="flex items-center gap-5 text-[clamp(.91rem,1.22vw,1.6rem)] font-bold tracking-tight sm:gap-8"
        >
          {modes.map((item) => (
            <button
              type="button"
              key={item}
              className="group relative min-h-11 cursor-pointer text-black/65 transition-colors hover:text-black aria-pressed:text-black"
              aria-pressed={item === mode}
              onClick={() => changeMode(item)}
            >
              {item}
              <span className="absolute inset-x-0 bottom-1 h-0.5 origin-left scale-x-0 bg-black transition-transform duration-300 group-hover:scale-x-100 group-aria-pressed:scale-x-100 motion-reduce:transition-none" />
            </button>
          ))}
        </div>
      </div>
      <div data-gallery-body>
        {mode === 'Gallery' ? (
          <Gallery open={openProject} />
        ) : mode === 'Index' ? (
          <ProjectIndex open={openProject} />
        ) : (
          <>
            <div
              role="group"
              aria-label="Filter by technology"
              className="mb-10 grid grid-cols-2 gap-y-2 sm:grid-cols-3 md:mb-[4vw] lg:grid-cols-6"
            >
              {tools.map((name) => (
                <button
                  key={name}
                  data-tech-option
                  className="inline-flex min-h-12 w-fit cursor-pointer items-center gap-2 border-b-2 border-transparent text-[clamp(.97rem,1.24vw,1.7rem)] font-semibold tracking-tight hover:border-black/30 aria-pressed:border-[#fa2d15] motion-safe:transition-transform motion-safe:hover:-translate-y-1 motion-safe:active:scale-95"
                  type="button"
                  onClick={() => {
                    hashNavigation.current = false;
                    setTool(name);
                  }}
                  aria-pressed={name === tool}
                >
                  <TechMark tool={name} />
                  {name}
                </button>
              ))}
            </div>
            <ProjectIndex filter={tool} open={openProject} />
          </>
        )}
      </div>
      {active !== null && (
        <ProjectViewer
          index={active}
          onSelect={setActive}
          onClose={closeProject}
        />
      )}
    </section>
  );
}

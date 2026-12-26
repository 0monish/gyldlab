'use client';

import { useEffect, useRef, useState } from 'react';

import { Arrow, gutter } from '@/components/identity';
import { number, projects } from '@/components/projects';
import { DeviceStage, type View } from '@/components/sections/device-stage';
import { TechMark } from '@/components/tech-mark';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

gsap.registerPlugin(useGSAP);
export function ProjectViewer({
  index,
  onSelect,
  onClose,
}: {
  index: number;
  onSelect: (next: number) => void;
  onClose: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<View>('All');
  const project = projects[index];
  function showView(next: View) {
    setView(next);
    if (modal.current) modal.current.scrollTop = 0;
  }
  function move(step: number) {
    onSelect((index + step + projects.length) % projects.length);
    if (modal.current) modal.current.scrollTop = 0;
  }
  useEffect(() => {
    const el = modal.current;
    if (!el) return;
    el.showModal();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Keep the navigation usable throughout the CodeGrid clip-mask reveal.
      el.animate(
        [
          { clipPath: 'inset(100% 0 0)', transform: 'translateY(12%)' },
          { clipPath: 'inset(0 0 0)', transform: 'none' },
        ],
        { duration: 630, easing: 'cubic-bezier(.75,0,.1,1)' }
      );
    }
    return () => el.close();
  }, []);
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const tl = gsap.timeline({
        defaults: {
          ease: 'power3.out',
          clearProps: 'transform,opacity,clipPath',
        },
      });
      if (view === 'All')
        tl.from(
          '[data-tool]',
          { y: 14, opacity: 0, duration: 0.46, stagger: 0.055 },
          0.22
        );
    },
    { scope: modal, dependencies: [index, view], revertOnUpdate: true }
  );
  return (
    <dialog
      ref={modal}
      aria-labelledby="project-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          move(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-[#f7f6f2] text-[#101010] backdrop:bg-black/60"
    >
      <div className={`mx-auto flex min-h-full flex-col ${gutter}`}>
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b-2 bg-[#f7f6f2] py-1 text-sm font-bold sm:py-2 sm:text-base">
          <span className="shrink-0 tabular-nums">
            {number(index)} / {String(projects.length).padStart(2, '0')}
          </span>
          <span className="mr-auto text-sm font-medium tracking-tight max-md:hidden">
            {project.slug === 'loqal' ? 'Storefront preview · ' : ''}
            {project.detail}
          </span>
          <a
            className="group flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline sm:mr-6 sm:text-base"
            href={project.url}
            target="_blank"
            rel="noreferrer"
          >
            {project.slug === 'keld'
              ? 'Explore KELD'
              : project.slug === 'loqal'
                ? 'Visit brand site'
                : 'Visit website'}{' '}
            <Arrow className="size-4 transition-transform group-hover:-translate-y-1" />
          </a>
          <button
            className="flex min-h-11 cursor-pointer items-center gap-2 justify-self-end hover:underline"
            type="button"
            onClick={onClose}
          >
            Close{' '}
            <span aria-hidden="true" className="text-2xl font-normal">
              ×
            </span>
          </button>
        </div>
        <p className="mt-4 text-sm leading-snug font-medium tracking-tight md:hidden">
          {project.slug === 'loqal' ? 'Storefront preview · ' : ''}
          {project.detail}
        </p>
        <DeviceStage project={project} view={view} select={showView} />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 py-2 text-sm font-semibold md:text-base">
          <span className="max-sm:sr-only">
            {project.slug === 'keld' ? 'Website technology' : 'Technology'}
          </span>
          <ul className="flex flex-wrap gap-x-5 gap-y-3">
            {project.tech.map((tool) => (
              <li key={tool} data-tool className="flex items-center gap-2">
                <TechMark tool={tool} />
                {tool}
              </li>
            ))}
          </ul>
          <div className="ml-auto flex items-center gap-4">
            <button
              type="button"
              aria-label="Previous project"
              onClick={() => move(-1)}
              className="grid size-11 cursor-pointer place-items-center hover:bg-black hover:text-white"
            >
              <Arrow className="-rotate-135" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              className="group flex min-h-11 cursor-pointer items-center gap-2"
            >
              Next project{' '}
              <Arrow className="rotate-45 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

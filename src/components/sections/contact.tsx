'use client';

import { type FormEvent, useRef, useState } from 'react';

import {
  Arrow,
  arrowMotion,
  button,
  gutter,
  links,
} from '@/components/identity';
import { Boundary } from '@/components/sections/story';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const email = 'hello@gyldlab.com';
function composeBrief(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  const body = [
    'Hello GYLDLAB,',
    '',
    fields.get('project'),
    '',
    'Timeline: ' + (fields.get('timeline') || 'Open'),
    'Contact: ' + fields.get('email'),
    fields.get('link'),
  ].join('\n');
  window.location.href = `mailto:${email}?subject=Project%20brief&body=${encodeURIComponent(body)}`;
}

export function Contact() {
  const footer = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        // Uncover the red sheet, unfold its type, then complete the diagonal.
        const reveal = gsap.timeline({
          scrollTrigger: {
            trigger: footer.current,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.18,
          },
          defaults: { ease: 'none' },
        });
        reveal
          .from('[data-contact-sheet]', { yPercent: -28, duration: 1 }, 0)
          .from(
            '[data-fold]',
            {
              rotationX: -89,
              transformPerspective: 1100,
              transformOrigin: '50% 0%',
              stagger: 0.074,
              duration: 0.55,
              ease: 'power2.out',
            },
            0.04
          )
          .from(
            '[data-contact-arrow]',
            {
              scale: 0.2,
              rotation: 135,
              transformOrigin: '50% 50%',
              duration: 0.68,
              ease: 'power3.out',
            },
            0.14
          )
          .from(
            '[data-contact-links]',
            { y: 35, opacity: 0.05, duration: 0.33 },
            0.63
          );
      });
      return () => media.revert();
    },
    { scope: footer }
  );
  function openBrief() {
    const dialog = form.current;
    if (!dialog) return;
    dialog.showModal();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.animate(
        [
          { transform: 'translateY(6%)', clipPath: 'inset(0 0 100% 0)' },
          { transform: 'none', clipPath: 'inset(0)' },
        ],
        { duration: 430, easing: 'cubic-bezier(.16,.75,.22,1)' }
      );
    }
  }
  const form = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState('Copy');
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setMessage('Copied');
    } catch {
      setMessage('Select the address to copy');
    }
    window.setTimeout(() => setMessage('Copy'), 2600);
  }
  return (
    <footer
      id="contact"
      ref={footer}
      className="relative z-20 bg-[#ff361d] text-[#0b0b0b]"
    >
      <Boundary outro />
      <div className="overflow-clip">
        <div
          data-contact-sheet
          className={`flex min-h-svh flex-col justify-center py-7 ${gutter}`}
        >
          <h2>
            <button
              className="group flex w-full cursor-pointer flex-wrap items-center justify-between font-(family-name:--display) text-[min(31vw,35svh)] leading-[.98] tracking-[-.02em] uppercase md:grid md:grid-cols-[1fr_auto] md:gap-x-6 md:text-[min(29vw,36svh)]"
              aria-label="Get in touch"
              aria-haspopup="dialog"
              onClick={openBrief}
            >
              {['Get in', 'touch'].map((word, i) => (
                <span
                  key={word}
                  data-fold
                  aria-hidden="true"
                  className={`relative block overflow-hidden text-left ${i === 0 ? 'w-full' : ''}`}
                >
                  <span
                    className={`block transition-transform duration-500 ease-[cubic-bezier(.25,.9,.25,1)] group-hover:-translate-y-full group-focus-visible:-translate-y-full motion-reduce:transition-none ${i === 0 ? '' : 'delay-75'}`}
                  >
                    {word}
                    <span className="absolute top-full left-0 text-[#fff8ec]">
                      {word}
                    </span>
                  </span>
                </span>
              ))}
              <span
                data-contact-arrow
                className="block md:col-start-2 md:row-span-2 md:row-start-1"
              >
                <Arrow className="size-[.68em] stroke-[2.7] group-hover:rotate-45 group-focus-visible:rotate-45 motion-safe:transition-transform motion-safe:duration-500 md:size-[min(25vw,54svh)]" />
              </span>
            </button>
          </h2>
          <div
            data-contact-links
            className="mt-7 flex flex-wrap items-center justify-between gap-6 border-t-2 pt-5 md:mt-[4vw]"
          >
            <div>
              <div className="flex items-baseline gap-4">
                <a
                  className="text-[clamp(1.5rem,2.8vw,4.5rem)] font-bold tracking-[-.055em] hover:underline"
                  href={`mailto:${email}`}
                >
                  {email}
                </a>
                <button
                  type="button"
                  onClick={copy}
                  aria-live="polite"
                  className="min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4"
                >
                  {message}
                </button>
              </div>
              <p className="flex items-center gap-2 text-xs font-medium tracking-tight sm:text-sm">
                <span aria-hidden="true" className="size-1.5 bg-current" />
                Still building the site. Enjoy the sneak peek!
              </p>
            </div>
            <nav
              className="flex flex-wrap gap-x-5 text-base font-semibold tracking-tight"
              aria-label="Footer"
            >
              {[
                ...links,
                ['GitHub', 'https://github.com/gyldlab'],
                ['LinkedIn', 'https://www.linkedin.com/company/gyldlab/'],
              ].map(([label, url]) => (
                <a
                  className="inline-flex min-h-11 items-center hover:underline"
                  href={url}
                  key={url}
                >
                  {label}
                </a>
              ))}
            </nav>
            <a
              href="#top"
              className="inline-flex min-h-11 items-center gap-3 font-semibold tracking-tight"
            >
              Back to top <Arrow className="size-4 -rotate-45" />
            </a>
          </div>
        </div>
      </div>
      <dialog
        ref={form}
        className="fixed inset-0 m-auto max-h-[94dvh] w-[min(92vw,36rem)] overscroll-contain bg-[#f7f2ed] p-6 text-[#191512] backdrop:bg-black/70 sm:p-10"
        aria-labelledby="brief"
      >
        <div className="flex items-center justify-between">
          <h3
            className="font-(family-name:--display) text-4xl tracking-tight uppercase"
            id="brief"
          >
            Project brief
          </h3>
          <button
            className="size-11 cursor-pointer rounded-full border border-black/30 text-2xl"
            onClick={() => form.current?.close()}
            aria-label="Close brief"
          >
            ×
          </button>
        </div>
        <form
          onSubmit={composeBrief}
          className="mt-6 grid gap-5 [&_input]:block [&_input]:h-11 [&_input]:w-full [&_input]:border-b [&_input]:border-black/30"
        >
          <label>
            Work email
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              maxLength={128}
            />
          </label>
          <label>
            What needs to work better?
            <textarea
              required
              rows={3}
              maxLength={800}
              name="project"
              className="block w-full border-b border-black/30 py-2"
            />
          </label>
          <label>
            Timeline (optional)
            <input name="timeline" maxLength={80} />
          </label>
          <label>
            Public link (optional)
            <input
              type="url"
              name="link"
              maxLength={220}
              placeholder="https://"
            />
          </label>
          <p className="text-sm text-black/65">
            Review and send your brief to {email} in your email app.
          </p>
          <button
            className={`${button} bg-[#181513] text-white hover:bg-[#671714]`}
          >
            Open email draft <Arrow className={arrowMotion} />
          </button>
        </form>
      </dialog>
    </footer>
  );
}

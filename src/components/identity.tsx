export const links = [
  ['Work', '#work'],
  ['Technology', '#technology'],
  ['Studio', '#about'],
];

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 20 20 4M5 4h15v15" />
    </svg>
  );
}

export const gutter = 'px-[4vw] md:px-[2.1vw]';
export const button =
  'group inline-flex min-h-12 cursor-pointer items-center justify-center gap-5 rounded-sm px-6 text-[.96rem] font-semibold tracking-[-.02em] transition-colors motion-reduce:transition-none';
export const arrowMotion =
  'size-4 motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5';

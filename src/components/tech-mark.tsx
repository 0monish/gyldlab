import Image from 'next/image';

import { GSAP } from '@/components/logos/GSAP';
import { Nextjs } from '@/components/logos/Nextjs';
import { Reactjs } from '@/components/logos/Reactjs';
import { TailwindCSS } from '@/components/logos/TailwindCSS';
import { TypeScript } from '@/components/logos/TypeScript';
import { Vite } from '@/components/logos/Vite';
import type { Tool } from '@/components/projects';

const marks = {
  React: Reactjs,
  'Next.js': Nextjs,
  TypeScript,
  GSAP,
  'Tailwind CSS': TailwindCSS,
  Vite,
  'Three.js': 'threejs-light',
  'Drizzle ORM': 'drizzle-orm_light',
  Motion: 'motion',
  Supabase: 'supabase',
  Prisma: 'prisma',
} as const;

export function TechMark({ tool }: { tool: Tool }) {
  const Mark = marks[tool];
  const size =
    tool === 'GSAP' || tool === 'Motion' ? 'h-5 w-11' : 'size-[1.5em]';
  return typeof Mark === 'string' ? (
    <Image
      unoptimized
      alt=""
      src={`/technology/${Mark}.svg`}
      className={`${size} object-contain`}
      width={40}
      height={32}
    />
  ) : (
    <Mark className={size} aria-hidden="true" />
  );
}

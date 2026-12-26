export const projects = [
  {
    slug: 'keld',
    detail:
      'KELD is GYLDLAB’s flagship product, an open-source desktop framework for JavaScript and TypeScript.',
    name: 'KELD',
    field: 'GYLDLAB’s flagship product',
    url: 'https://keld.gyldlab.com/',
    tech: ['Next.js', 'React', 'Three.js', 'TypeScript'],
  },
  {
    slug: 'crazy',
    detail: 'Product filters and bundles for a beauty storefront.',
    name: 'Crazy Collection',
    field: 'Beauty commerce',
    url: 'https://www.crazycollection.co.in/',
    tech: ['Next.js', 'TypeScript', 'GSAP', 'Drizzle ORM'],
  },
  {
    slug: 'loqal',
    detail: 'An illustrated storefront with interactive collections.',
    name: 'LOQAL',
    field: 'Storefront preview',
    url: 'https://loqal.shop/',
    tech: ['Next.js', 'GSAP', 'Prisma', 'Supabase'],
  },
  {
    slug: 'complyt',
    detail: 'An interactive preview of a firm’s task dashboard.',
    name: 'Complyt',
    field: 'Practice management',
    url: 'https://complyt.co.in/',
    tech: ['React', 'Vite', 'TypeScript', 'Drizzle ORM'],
  },
  {
    slug: 'aanya',
    detail: 'A portfolio organised around five interactive cards.',
    name: 'Aanya Jain',
    field: 'Personal portfolio',
    url: 'https://aanyajain.co.in/',
    tech: ['Next.js', 'Tailwind CSS', 'GSAP', 'Motion'],
  },
  {
    slug: 'packaging',
    detail: 'A product catalogue for a packaging manufacturer.',
    name: 'Packaging India',
    field: 'Manufacturing',
    url: 'https://www.packagingindia.in/',
    tech: ['Next.js', 'TypeScript', 'GSAP', 'Three.js'],
  },
  {
    slug: 'kairovest',
    detail: 'An animated introduction to investor relations services.',
    name: 'Kairovest Advisors',
    field: 'Investor relations',
    url: 'https://www.kairovestadvisors.com/',
    tech: ['React', 'Vite', 'Tailwind CSS', 'Motion'],
  },
  {
    slug: 'gsv',
    detail: 'An interactive 3D gallery of portfolio companies.',
    name: 'GrowthSphere Ventures',
    field: 'Family office',
    url: 'https://growthsphereventures.com/',
    tech: ['Next.js', 'Three.js', 'GSAP', 'Motion'],
  },
] as const;
export type Project = (typeof projects)[number];
export type Tool = Project['tech'][number];
export const tools: Tool[] = Array.from(
  new Set(projects.flatMap((p) => p.tech))
);
export const number = (i: number) => String(i + 1).padStart(2, '0');

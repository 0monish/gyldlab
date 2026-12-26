import { Contact } from '@/components/sections/contact';
import { GlassHero } from '@/components/sections/glass-hero/glass-hero';
import { Story } from '@/components/sections/story';
import { Studio } from '@/components/sections/studio';
import { Work } from '@/components/sections/work';

export default function Home() {
  return (
    <Story>
      <main>
        <div id="top" className="motion-safe:-mb-[100svh]">
          <div data-window className="sticky top-0 z-[5]">
            <GlassHero />
          </div>
          <div aria-hidden="true" className="motion-safe:h-svh" />
        </div>
        <Work />
        <Studio />
      </main>
      <Contact />
    </Story>
  );
}

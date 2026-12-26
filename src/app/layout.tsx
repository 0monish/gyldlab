import '@/app/globals.css';

import type { Metadata } from 'next';
import localFont from 'next/font/local';

const archivo = localFont({
  src: './fonts/archivo.woff2',
  weight: '100 900',
  display: 'swap',
});

const anton = localFont({
  src: './fonts/anton.woff2',
  variable: '--display',
  weight: '400',
  display: 'swap',
  adjustFontFallback: false,
});
export const metadata: Metadata = {
  metadataBase: new URL('https://gyldlab.com'),
  twitter: { card: 'summary_large_image' },
  title: 'GYLDLAB — Design & engineering studio',
  description:
    'GYLDLAB is a design and engineering studio in India. We build websites, digital products, voice workflows and open-source software.',
  icons: { icon: '/brand/GYLDLAB-B.svg' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className="has-[dialog[open]]:overflow-hidden motion-safe:scroll-smooth"
    >
      <body
        className={`${archivo.className} ${anton.variable} bg-[#f7f6f2] text-[#101010] antialiased selection:bg-[#f32c19] selection:text-white`}
      >
        {children}
      </body>
    </html>
  );
}

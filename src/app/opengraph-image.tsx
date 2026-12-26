import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'GYLDLAB — Guild of Builders';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const root = join(process.cwd(), 'src/app');
  const [font, background, mark] = await Promise.all([
    readFile(join(root, 'fonts/anton.ttf')),
    readFile(join(root, 'share/folds.jpg'), 'base64'),
    readFile(join(root, 'share/mark.png'), 'base64'),
  ]);
  return new ImageResponse(
    <div
      {...{
        tw: 'relative flex w-full h-full flex-col items-center bg-black text-white',
      }}
    >
      {/* ImageResponse embeds local raster assets directly in the PNG. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        src={`data:image/jpeg;base64,${background}`}
        width={1200}
        height={630}
        {...{ tw: 'absolute inset-0' }}
      />
      <div
        {...{
          tw: 'absolute top-[38px] left-[48px] text-[36px] tracking-tight',
        }}
      >
        GYLDLAB
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        src={`data:image/png;base64,${mark}`}
        width={588}
        height={369}
        {...{ tw: 'absolute top-[46px] left-[306px]' }}
      />
      <div
        {...{
          tw: 'absolute bottom-[30px] text-[136px] leading-none tracking-tight',
        }}
      >
        GUILD OF BUILDERS
      </div>
    </div>,
    {
      ...size,
      fonts: [{ name: 'Anton', data: font, weight: 400, style: 'normal' }],
    }
  );
}

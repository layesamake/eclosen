import { imageBase } from '../lib/cms';
import type { Photo } from '../lib/content-types';

export function CatalogueImage({ photo, fallbackAlt, priority = false }: { photo: Photo; fallbackAlt: string; priority?: boolean }) {
  const original = new URL(photo.url, imageBase);
  const cloudinary = original.origin === 'https://res.cloudinary.com' && original.pathname.includes('/image/upload/');
  const widths = [...new Set([320, 480, 640, 800, 960].map((width) => Math.min(width, photo.width)))];
  const variants = cloudinary ? widths.map((width) => ({
    width,
    url: original.href.replace('/image/upload/', `/image/upload/c_fill,w_${width},h_${Math.round(width * 1.25)}/f_auto/q_auto/`),
  })) : [...Object.values(photo.formats ?? {}), photo]
    .filter((format) => format.width >= 300)
    .map(({ url, width }) => ({ url: new URL(url, imageBase).href, width }));
  const sources = [...new Map(variants.map((item) => [item.width, item])).values()].sort((a, b) => a.width - b.width);
  return <img className="catalogue-image" alt={photo.alternativeText || fallbackAlt}
    src={sources.find(({ width }) => width >= 480)?.url ?? sources.at(-1)?.url ?? original.href}
    srcSet={sources.length ? sources.map(({ url, width }) => `${url} ${width}w`).join(', ') : undefined}
    sizes="(min-width: 68rem) 34vw, (min-width: 48rem) 45vw, 95vw"
    width={photo.width} height={photo.height} decoding="async" loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : 'auto'} />;
}

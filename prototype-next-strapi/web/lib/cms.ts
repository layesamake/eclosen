import 'server-only';
import { cache } from 'react';
import { readFileSync } from 'node:fs';
import type { Article, Product, Service } from './content-types';

type StrapiProduct = Omit<Product, 'compatible' | 'price' | 'availability'> & {
  compatible: { slug: string; category: string }[];
  price: number | null;
  availability: Product['availability'] | 'a-confirmer' | null;
};

export const imageBase = process.env.STRAPI_PUBLIC_URL ?? process.env.STRAPI_URL ?? 'http://127.0.0.1:1337';

async function entries<T>(collection: string, populate: string[], sort: string): Promise<T[]> {
  const base = process.env.STRAPI_URL;
  const token = process.env.STRAPI_TOKEN ?? (process.env.STRAPI_TOKEN_FILE
    ? readFileSync(process.env.STRAPI_TOKEN_FILE, 'utf8').trim()
    : undefined);
  if (!base || !token) throw new Error('Renseigner STRAPI_URL et STRAPI_TOKEN pour le prototype ECLOSEN.');

  const url = new URL(`/api/${collection}`, base);
  url.searchParams.set('status', 'published');
  url.searchParams.set('sort', sort);
  url.searchParams.set('pagination[pageSize]', '100');
  populate.forEach((field, index) => url.searchParams.set(`populate[${index}]`, field));

  const results: T[] = [];
  for (let page = 1, totalPages = 1; page <= totalPages; page++) {
    url.searchParams.set('pagination[page]', `${page}`);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Lecture Strapi ${collection} : HTTP ${response.status}`);
    const payload = await response.json() as { data: T[]; meta: { pagination: { pageCount: number } } };
    results.push(...payload.data);
    totalPages = payload.meta.pagination.pageCount;
  }
  return results;
}

export const getProducts = cache(async () => (await entries<StrapiProduct>('products', ['capacity', 'photos', 'compatible'], 'slug:asc'))
  .map(({ price, availability, compatible, ...product }): Product => ({
    ...product,
    price: price ?? undefined,
    availability: availability === 'a-confirmer' ? undefined : availability ?? undefined,
    compatible: (compatible ?? []).filter((item) => item.slug !== product.slug && item.category === 'accessoires').map((item) => item.slug),
  })));
export const getServices = cache(() => entries<Service>('services', [], 'editorialOrder:asc,slug:asc'));
export const getArticles = cache(() => entries<Article>('articles', ['photos', 'sections', 'relatedProducts', 'relatedServices'], 'editorialDate:desc,editorialOrder:asc,slug:asc'));

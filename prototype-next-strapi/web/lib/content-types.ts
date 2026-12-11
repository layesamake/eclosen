export type ImageVariant = { url: string; width: number; height: number };
export type Photo = ImageVariant & {
  alternativeText?: string | null;
  formats?: Record<string, ImageVariant> | null;
};
export type Product = {
  slug: string;
  name: string;
  reference?: string;
  category: 'couveuses' | 'eclosoirs' | 'poussinieres' | 'batteries' | 'accessoires';
  description: string;
  photos?: Photo[];
  species?: string[];
  capacity?: { value: number; unit: 'oeufs' | 'volailles'; pending?: boolean };
  automation?: string;
  features?: string[];
  usages?: string[];
  compatible?: string[];
  price?: number;
  availability?: 'disponible' | 'sur-commande' | 'rupture';
  featured?: boolean;
  publishedAt?: string;
  keywords?: string;
};
export type Service = {
  slug: string; name: string; summary: string; audience: string; steps: string[];
};
export type Article = {
  slug: string; title: string; author: string; category: string; summary: string;
  photos?: Photo[]; editorialDate?: string; sections: { title: string; text: string }[];
  relatedProducts: { slug: string }[]; relatedServices: { slug: string }[];
};

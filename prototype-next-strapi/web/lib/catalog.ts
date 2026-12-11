import type { Product } from './content-types';

import { filterKeys, filterOptions, type FilterKey } from './catalog-fields';
export { filterKeys, filterOptions, filters, type FilterKey } from './catalog-fields';

export const sorts = {
  pertinence: 'Pertinence',
  recommandes: 'Recommandés',
  nouveautes: 'Nouveautés',
  disponibilite: 'Disponibilité',
  'capacite-croissante': 'Capacité croissante',
  'capacite-decroissante': 'Capacité décroissante',
} as const;

type SortKey = keyof typeof sorts;
export type CatalogItem = Omit<Product, 'photos'>;
export type CatalogState = { query: string; sort: SortKey; facets: Partial<Record<FilterKey, string[]>> };
export function accessoryOptions(items: CatalogItem[]): Record<string, string> {
  return Object.fromEntries(items.filter((item) => item.category === 'accessoires')
    .map((item) => [item.slug, item.name]));
}

export function showCapacity(categories: string[] = []) {
  return !categories.length || categories.includes('couveuses') || categories.includes('eclosoirs');
}

export function readCatalogState(params: URLSearchParams, accessories?: Record<string, string>): CatalogState {
  const facets: CatalogState['facets'] = {};
  for (const key of filterKeys) {
    const selected = [...new Set(params.getAll(key).flatMap((value) => value.split(',')))]
      .filter((value) => Object.hasOwn(filterOptions(key, accessories), value));
    if (selected.length) facets[key] = selected;
  }
  if (!showCapacity(facets.categorie)) delete facets.capacite;
  const sort = params.get('tri');
  return {
    query: (params.get('q') ?? '').trim().slice(0, 100),
    sort: sort && Object.hasOwn(sorts, sort) ? sort as SortKey : 'pertinence',
    facets,
  };
}

export function catalogParams(state: CatalogState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.sort !== 'pertinence') params.set('tri', state.sort);
  for (const key of filterKeys) for (const value of state.facets[key] ?? []) params.append(key, value);
  return params;
}

export function normalize(text: string) {
  return text.toLowerCase().replaceAll('œ', 'oe').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function capacityRange(p: CatalogItem) {
  if (p.capacity?.unit !== 'oeufs') return '';
  const n = p.capacity.value;
  if (n < 50) return 'moins-50';
  if (n <= 150) return '50-150';
  if (n <= 300) return '151-300';
  if (n <= 500) return '301-500';
  return 'plus-500';
}

function facetValues(p: CatalogItem): Record<FilterKey, string[]> {
  return {
    categorie: [p.category],
    espece: p.species ?? [],
    capacite: [capacityRange(p)],
    automatisation: p.automation ? [p.automation] : [],
    fonctionnalite: p.features ?? [],
    disponibilite: [p.availability ?? 'a-confirmer'],
    prix: [p.price === undefined ? 'sur-demande' : 'affiche'],
    usage: p.usages ?? [],
    compatibilite: p.compatible ?? [],
  };
}

const availabilityOrder = { disponible: 0, 'sur-commande': 1, 'a-confirmer': 2, rupture: 3 };
const unitOrder = { oeufs: 0, volailles: 1, 'non-renseignee': 2 };
const dateValue = (p: CatalogItem) => p.publishedAt ? Date.parse(p.publishedAt) || 0 : 0;
const reference = (p: CatalogItem) => normalize(p.reference ?? '');

export function filterProducts<T extends CatalogItem>(products: T[], state: CatalogState): T[] {
  const query = normalize(state.query);
  const words = query.split(/\s+/).filter(Boolean);
  const groups = filterKeys.filter((key) => state.facets[key]?.length);
  const accessories = accessoryOptions(products);
  const found = products.filter((p) => {
    const values = facetValues(p);
    if (!groups.every((key) => state.facets[key]!.some((value) => values[key].includes(value)))) return false;
    const labels = filterKeys.flatMap((key) => values[key].map((value) => filterOptions(key, accessories)[value] ?? value));
    const search = normalize([p.name, p.reference, p.description, p.keywords, p.capacity?.value, ...labels].filter(Boolean).join(' '));
    return words.every((word) => search.includes(word));
  });
  return found.sort((a, b) => {
    const nameOrder = a.name.localeCompare(b.name, 'fr');
    const recommended = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (state.sort === 'nouveautes') return dateValue(b) - dateValue(a) || nameOrder;
    if (state.sort === 'disponibilite') {
      return availabilityOrder[a.availability ?? 'a-confirmer'] - availabilityOrder[b.availability ?? 'a-confirmer'] || nameOrder;
    }
    if (state.sort === 'capacite-croissante' || state.sort === 'capacite-decroissante') {
      const groupOrder = unitOrder[a.capacity?.unit ?? 'non-renseignee'] - unitOrder[b.capacity?.unit ?? 'non-renseignee'];
      const direction = state.sort === 'capacite-croissante' ? 1 : -1;
      return groupOrder || ((a.capacity?.value ?? 0) - (b.capacity?.value ?? 0)) * direction || nameOrder;
    }
    if (state.sort === 'pertinence' && query) {
      const relevance = (p: CatalogItem) => reference(p) === query ? 3 : normalize(p.name).startsWith(query) ? 2 : 1;
      return relevance(b) - relevance(a) || recommended || nameOrder;
    }
    return recommended || nameOrder;
  });
}

export function suggestSearch(query: string, items: CatalogItem[]) {
  const words = normalize(query.trim()).split(/\s+/);
  const candidates = [...new Set(items.flatMap((item) => normalize(item.name).split(/[^a-z]+/)))];
  const nearby = (a: string, b: string) => {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    const [short, long] = a.length <= b.length ? [a, b] : [b, a];
    const difference = Array.from({ length: short.length }, (_, index) => index).find((index) => short[index] !== long[index]) ?? short.length;
    if (short.length < long.length) return short.slice(difference) === long.slice(difference + 1);
    return short.slice(difference + 1) === long.slice(difference + 1)
      || (short[difference] === long[difference + 1] && short[difference + 1] === long[difference] && short.slice(difference + 2) === long.slice(difference + 2));
  };
  return words.map((word) => word.length >= 4 && !candidates.includes(word) ? candidates.find((candidate) => nearby(word, candidate)) ?? word : word).join(' ');
}

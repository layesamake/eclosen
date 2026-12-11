import type { Product } from './content-types';

export const menu = [
  ['Accueil', '/'], ['À propos', '/a-propos'], ['Produits', '/produits'],
  ['Services', '/services'], ['Blog', '/blog'], ['Contact', '/contact'],
] as const;

export function whatsapp(message: string) {
  return 'https://wa.me/221768645834?text=' + encodeURIComponent(message);
}

export function orderLink(product: Product, quote = false) {
  const request = quote ? 'un devis pour ' : 'commander ';
  const item = product.name + (product.reference ? ` (${product.reference})` : '');
  return whatsapp(`Bonjour ECLOSEN, je souhaite ${request}${item}. Quantité : [quantité]. Localité : [ville].`);
}

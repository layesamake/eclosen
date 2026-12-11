import Link from 'next/link';
import { accessoryOptions, catalogParams, filterKeys, filterOptions, filterProducts, filters, readCatalogState, showCapacity, sorts, suggestSearch } from '../lib/catalog';
import type { Product } from '../lib/content-types';
import { orderLink } from '../lib/site';
import { CatalogueImage } from './catalogue-image';

export function ProductCard({ product }: { product: Product }) {
  return <article className="card">
    {product.photos?.[0] ? <Link href={`/produits/${product.slug}`} aria-label={`Voir ${product.name}`}>
      <CatalogueImage photo={product.photos[0]} fallbackAlt={product.name} />
    </Link> : null}
    <h2><Link href={`/produits/${product.slug}`}>{product.name}</Link></h2>
    <p>{product.description}</p>
    <p className="price">{product.price === undefined ? 'Prix sur demande' : `${new Intl.NumberFormat('fr-SN').format(product.price)} F CFA`}</p>
    <a className="btn outline" href={orderLink(product)}>Contacter sur WhatsApp</a>
  </article>;
}

export function Catalogue({ products, params }: { products: Product[]; params: URLSearchParams }) {
  const accessories = accessoryOptions(products);
  const state = readCatalogState(params, accessories);
  const results = filterProducts(products, state);
  const suggestion = results.length ? '' : suggestSearch(state.query, products);
  const suggestedState = { ...state, query: suggestion };
  const href = (query: URLSearchParams) => query.size ? `/produits?${query}` : '/produits';

  return <>
    <div className="category-links" aria-label="Familles d’équipements">
      <Link className="btn outline" href="/produits">Tout le catalogue</Link>
      {Object.entries(filters.categorie.options).map(([value, label]) => <Link className="btn outline" key={value}
        href={href(catalogParams({ ...state, facets: { ...state.facets, categorie: [value] } }))}>{label}</Link>)}
    </div>
    <div className="catalog-layout">
      <form className="catalog-form" action="/produits" method="get" aria-label="Recherche et filtres du catalogue">
        <label>Rechercher un produit<input name="q" type="search" maxLength={100} defaultValue={state.query} placeholder="Nom, référence, capacité…" /></label>
        <label>Trier<select name="tri" defaultValue={state.sort}>{Object.entries(sorts).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <details className="facets" open={filterKeys.some((key) => state.facets[key]?.length)}>
          <summary>Filtres avancés</summary>
          {filterKeys.filter((key) => key !== 'capacite' || showCapacity(state.facets.categorie)).map((key) => {
            const options = Object.entries(filterOptions(key, accessories));
            return options.length ? <fieldset key={key}><legend>{filters[key].label}</legend>
              {options.map(([value, label]) => <label className="choice" key={value}>
                <input type="checkbox" name={key} value={value} defaultChecked={state.facets[key]?.includes(value)} />{label}
              </label>)}
            </fieldset> : null;
          })}
        </details>
        <button className="btn primary" type="submit">Afficher les résultats</button>
        <Link className="reset" href="/produits">Réinitialiser</Link>
      </form>
      <section aria-label="Résultats du catalogue">
        <p role="status">{results.length} {results.length === 1 ? 'produit' : 'produits'}</p>
        <div className="category-links">
          {filterKeys.flatMap((key) => (state.facets[key] ?? []).map((value) => {
            const label = filterOptions(key, accessories)[value];
            const next = { ...state, facets: { ...state.facets, [key]: state.facets[key]?.filter((item) => item !== value) } };
            return <Link className="chip" key={`${key}-${value}`} href={href(catalogParams(next))} aria-label={`Retirer le filtre ${label}`}>{label} ×</Link>;
          }))}
        </div>
        {results.length ? <div className="card-grid">{results.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
          : <div className="card"><h2>Aucun équipement ne correspond</h2><p>Essayez une autre recherche ou retirez un filtre.</p>
            {suggestion !== state.query && filterProducts(products, suggestedState).length && suggestion.length
              ? <Link href={href(catalogParams(suggestedState))}>Rechercher plutôt « {suggestion} »</Link> : null}
          </div>}
      </section>
    </div>
  </>;
}

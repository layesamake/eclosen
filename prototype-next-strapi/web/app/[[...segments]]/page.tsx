import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogueImage } from '../../components/catalogue-image';
import { Catalogue, ProductCard } from '../../components/catalogue';
import { getArticles, getProducts, getServices } from '../../lib/cms';
import type { Article, Service } from '../../lib/content-types';
import { filters } from '../../lib/catalog-fields';
import { orderLink, whatsapp } from '../../lib/site';

type Props = {
  params: Promise<{ segments?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const infoLink = whatsapp('Bonjour ECLOSEN, je souhaite des renseignements sur vos équipements et services.');

function Cards({ articles = [], services = [] }: { articles?: Article[]; services?: Service[] }) {
  return <div className="card-grid">
    {articles.map((article) => <article className="card" key={article.slug}>
      {article.photos?.[0] ? <CatalogueImage photo={article.photos[0]} fallbackAlt={article.title} /> : null}
      <p className="eyebrow">{article.category}</p><h2><Link href={`/blog/${article.slug}`}>{article.title}</Link></h2><p>{article.summary}</p>
    </article>)}
    {services.map((service) => <article className="card" key={service.slug}>
      <h2><Link href={`/services/${service.slug}`}>{service.name}</Link></h2><p>{service.summary}</p>
    </article>)}
  </div>;
}

export default async function Page({ params, searchParams }: Props) {
  const { segments = [] } = await params;
  const [section, slug] = segments;
  if (segments.length > 2 || (slug && !['produits', 'services', 'blog'].includes(section))) return notFound();

  if (!section) {
    const [products, articles] = await Promise.all([getProducts(), getArticles()]);
    const featured = products.filter((product) => product.featured);
    const photo = featured.find((product) => product.photos?.length)?.photos?.[0];
    return <div className="wrap page">
      <section className="hero">
        <div><p className="eyebrow">Fabriqué à Thiès, Sénégal</p><h1>Faites éclore votre réussite.</h1>
          <p className="lead">Couveuses, éclosoirs et équipements d’élevage. ECLOSEN vous accompagne du choix du matériel à sa prise en main.</p>
          <div className="actions"><Link className="btn primary" href="/produits">Voir les produits</Link><a className="btn outline" href={infoLink}>Écrire sur WhatsApp</a></div>
        </div>
        {photo ? <CatalogueImage photo={photo} fallbackAlt="Couveuse ECLOSEN" priority /> : null}
      </section>
      <section className="support"><h2>Service après-vente et formation</h2><p>Notre équipe vous aide à démarrer, à utiliser votre équipement et à choisir les pièces adaptées.</p><Link className="btn outline" href="/services">Découvrir nos services</Link></section>
      {featured.length ? <section><h2>Produits à découvrir</h2><div className="card-grid">{featured.map((product) => <ProductCard key={product.slug} product={product} />)}</div></section> : null}
      {articles.length ? <section><h2>Le blog ECLOSEN</h2><Cards articles={articles.slice(0, 3)} /></section> : null}
    </div>;
  }

  if (section === 'a-propos') return <div className="wrap page readable"><h1>À propos d’ECLOSEN</h1>
    <p className="lead">À Thiès, nous fabriquons et commercialisons du matériel pour l’incubation, l’éclosion et l’élevage de volailles.</p>
    <p>Notre équipe accompagne les éleveurs dans le choix d’une couveuse, d’un éclosoir, d’une poussinière ou d’une batterie d’élevage. Nous proposons également des pièces, la mise en service, la formation et le service après-vente.</p>
    <Link className="btn primary" href="/services">Découvrir nos services</Link></div>;

  if (section === 'contact') return <div className="wrap page readable"><h1>Contacter ECLOSEN</h1>
    <p className="lead">Pour commander, demander un devis ou obtenir de l’aide, décrivez votre besoin à l’équipe de Thiès.</p>
    <div className="actions"><a className="btn primary" href={infoLink}>Écrire sur WhatsApp</a><a className="btn outline" href="tel:+221768645834">Appeler le 76 864 58 34</a></div>
    <p><a href="mailto:contact@eclosen.com">contact@eclosen.com</a></p></div>;

  if (section === 'produits') {
    if (!slug) {
      const [products, values] = await Promise.all([getProducts(), searchParams]);
      const query = new URLSearchParams();
      for (const [key, raw] of Object.entries(values)) for (const value of Array.isArray(raw) ? raw : raw ? [raw] : []) query.append(key, value);
      return <div className="wrap page"><h1>Catalogue équipements</h1><Catalogue products={products} params={query} /></div>;
    }
    const products = await getProducts();
    const product = products.find((entry) => entry.slug === slug);
    if (!product) return notFound();
    const related = products.filter((entry) => product.compatible?.includes(entry.slug));
    return <div className="wrap page"><Link href="/produits">← Retour au catalogue</Link>
      <div className="hero"><div><p className="eyebrow">{filters.categorie.options[product.category]}</p><h1>{product.name}</h1><p className="lead">{product.description}</p>
        {product.capacity ? <p>{product.capacity.value} {product.capacity.unit === 'oeufs' ? 'œufs' : 'volailles'}{product.capacity.pending ? ' · Capacité à confirmer' : ''}</p> : null}
        <p className="price">{product.price === undefined ? 'Prix sur demande' : `${new Intl.NumberFormat('fr-SN').format(product.price)} F CFA`}</p>
        <p>{filters.disponibilite.options[product.availability ?? 'a-confirmer']}</p>
        <div className="actions"><a className="btn primary" href={orderLink(product)}>Commander sur WhatsApp</a><a className="btn outline" href={orderLink(product, true)}>Demander un devis</a></div>
      </div>{product.photos?.[0] ? <CatalogueImage photo={product.photos[0]} fallbackAlt={product.name} priority /> : null}</div>
      {(product.photos?.length ?? 0) > 1 ? <div className="card-grid">{product.photos?.slice(1).map((photo) => <CatalogueImage key={photo.url} photo={photo} fallbackAlt={product.name} />)}</div> : null}
      {related.length ? <section><h2>Accessoires compatibles</h2><div className="card-grid">{related.map((entry) => <ProductCard key={entry.slug} product={entry} />)}</div></section> : null}
    </div>;
  }

  if (section === 'services') {
    const services = await getServices();
    if (!slug) return <div className="wrap page"><h1>Services et accompagnement</h1><Cards services={services} /></div>;
    const service = services.find((entry) => entry.slug === slug);
    if (!service) return notFound();
    return <div className="wrap page readable"><Link href="/services">← Tous les services</Link><h1>{service.name}</h1><p className="lead">{service.summary}</p>
      <h2>Pour qui</h2><p>{service.audience}</p><h2>Déroulement</h2><ol>{service.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
      <a className="btn primary" href={whatsapp(`Bonjour ECLOSEN, je souhaite en savoir plus sur ce service : ${service.name}.`)}>Être accompagné sur WhatsApp</a>
    </div>;
  }

  if (section === 'blog') {
    const articles = await getArticles();
    if (!slug) return <div className="wrap page"><h1>Conseils d’élevage et d’incubation</h1><Cards articles={articles} /></div>;
    const article = articles.find((entry) => entry.slug === slug);
    if (!article) return notFound();
    const share = `https://wa.me/?text=${encodeURIComponent(`${article.title} · https://eclosen.com/blog/${slug}/`)}`;
    return <article className="wrap page readable"><Link href="/blog">← Retour au blog</Link><p className="eyebrow">{article.category}</p><h1>{article.title}</h1>
      <p>{article.author}{article.editorialDate ? ` · ${new Intl.DateTimeFormat('fr-SN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(article.editorialDate))}` : ''}</p><p className="lead">{article.summary}</p>
      {article.photos?.[0] ? <CatalogueImage photo={article.photos[0]} fallbackAlt={article.title} /> : null}
      {article.sections.map((part, index) => <section key={index}><h2>{part.title}</h2><p>{part.text}</p></section>)}
      <div className="actions">
        <a className="btn outline" href={share}>Partager sur WhatsApp</a>
        {(article.relatedProducts ?? []).map((entry) => <Link className="btn outline" key={entry.slug} href={`/produits/${entry.slug}`}>Fiche produit associée</Link>)}
        {(article.relatedServices ?? []).map((entry) => <Link className="btn outline" key={entry.slug} href={`/services/${entry.slug}`}>Service associé</Link>)}
      </div>
    </article>;
  }

  return notFound();
}

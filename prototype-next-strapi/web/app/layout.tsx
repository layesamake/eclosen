import type { Metadata } from 'next';
import Link from 'next/link';
import { menu, whatsapp } from '../lib/site';
import './site.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://eclosen.com'),
  title: { default: 'ECLOSEN – Équipements avicoles à Thiès', template: '%s | ECLOSEN' },
  description: 'Couveuses, éclosoirs, équipements d’élevage, pièces et accompagnement depuis Thiès, Sénégal.',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr">
    <body>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <header className="site-header"><div className="wrap header-inner">
        <Link href="/" aria-label="ECLOSEN, accueil"><img className="logo" src="/logo-eclosen.webp" alt="ECLOSEN" width="104" height="78" /></Link>
        <nav aria-label="Navigation principale">{menu.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</nav>
        <a className="btn primary header-contact" href={whatsapp('Bonjour ECLOSEN, je souhaite des renseignements sur vos équipements.')}>WhatsApp</a>
      </div></header>
      <main id="contenu">{children}</main>
      <footer className="site-footer"><div className="wrap footer-inner">
        <strong>ECLOSEN · Thiès, Sénégal</strong>
        <a href="tel:+221768645834">+221 76 864 58 34</a>
        <a href="mailto:contact@eclosen.com">contact@eclosen.com</a>
      </div></footer>
    </body>
  </html>;
}

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const cms = process.env.ECLOSEN_SMOKE_CMS ?? 'http://127.0.0.1:1337';
const web = process.env.ECLOSEN_SMOKE_WEB ?? 'http://127.0.0.1:3000';
const token = process.env.ECLOSEN_SMOKE_TOKEN;
assert.ok(token, 'Jeton de lecture du CMS de test requis.');
const headers = { Authorization: `Bearer ${token}` };

const samples = { products: 11, services: 3, articles: 3 };
await Promise.all(Object.entries(samples).map(async ([model, count]) => {
  const response = await fetch(`${cms}/api/${model}?status=published`, { headers });
  assert.equal(response.status, 200, model);
  assert.equal((await response.json()).meta.pagination.total, count, model);
}));

const anonymous = await fetch(`${cms}/api/products`);
assert.ok([401, 403].includes(anonymous.status), 'L’API doit exiger un jeton.');
const admin = await fetch(`${cms}/admin`);
assert.equal(admin.status, 200);

if (process.env.ECLOSEN_SMOKE_ADMIN === '1') {
  assert.equal(new URL(cms).hostname, '127.0.0.1');
  const init = await fetch(`${cms}/admin/init`);
  assert.equal(init.status, 200);
  assert.equal((await init.json()).data.hasAdmin, false, 'Le test exige une base jetable sans administrateur.');

  const email = 'eclosen-ci@example.invalid';
  const password = process.env.ECLOSEN_SMOKE_ADMIN_PASSWORD ?? randomBytes(18).toString('hex') + 'Aa5!';
  const json = { 'Content-Type': 'application/json' };
  const registration = await fetch(`${cms}/admin/register-admin`, {
    method: 'POST', headers: json,
    body: JSON.stringify({ firstname: 'Recette', lastname: 'ECLOSEN', email, password }),
  });
  assert.equal(registration.status, 200, 'Création de l’administrateur jetable');
  const login = await fetch(`${cms}/admin/login`, { method: 'POST', headers: json, body: JSON.stringify({ email, password }) });
  assert.equal(login.status, 200, 'Connexion avec le formulaire JSON Strapi');
  const { data: { token: adminToken } } = await login.json();
  assert.ok(adminToken);
  const upload = new FormData();
  const bytes = await readFile(new URL('../cms/favicon.webp', import.meta.url));
  upload.append('files', new Blob([bytes], { type: 'image/webp' }), 'test-eclosen.webp');
  const uploaded = await fetch(`${cms}/upload`, {
    method: 'POST', headers: { Authorization: `Bearer ${adminToken}` }, body: upload,
  });
  assert.ok([200, 201].includes(uploaded.status), `Téléversement Strapi multipart : HTTP ${uploaded.status}`);
  assert.equal((await fetch(`${cms}/content-manager/collection-types/api::product.product`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })).status, 200, 'Accès au gestionnaire de contenu');
}

const health = await fetch(`${web}/healthz`);
assert.equal(health.status, 200);
const healthData = await health.json();
assert.equal(healthData.status, 'ok');
if (process.env.ECLOSEN_RELEASE) assert.equal(healthData.release, process.env.ECLOSEN_RELEASE);

const pages = [
  ['/', 'Faites éclore votre réussite'],
  ['/a-propos', 'À propos'],
  ['/produits?categorie=couveuses&automatisation=automatique', '2 produits'],
  ['/produits/couveuse-a-paniers', 'wa.me/221768645834'],
  ['/services', 'Service après-vente'],
  ['/services/formation', 'Formation'],
  ['/blog', 'Préparer sa première incubation'],
  ['/blog/preparer-sa-premiere-incubation', '/produits/couveuse-a-paniers'],
  ['/contact', 'contact@eclosen.com'],
];
await Promise.all(pages.map(async ([route, marker]) => {
  const response = await fetch(web + route);
  assert.equal(response.status, 200, route);
  const html = (await response.text()).replace(/<!--[^]*?-->/g, '');
  assert.ok(html.includes(marker), route);
}));

console.log('API Strapi, accès anonyme, neuf modèles de pages, filtres, WhatsApp et santé Next.js vérifiés.');

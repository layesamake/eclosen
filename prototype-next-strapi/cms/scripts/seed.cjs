const { readFileSync, existsSync } = require('node:fs');
const { stat, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');

const localEnv = resolve(__dirname, '../.env');
if (existsSync(localEnv)) process.loadEnvFile(localEnv);
const mode = process.env.ECLOSEN_SEED_MODE ?? 'local';
const { DATABASE_HOST, DATABASE_NAME, MEDIA_PROVIDER } = process.env;
const targets = {
  local: { hosts: ['127.0.0.1'], database: 'eclosen_poc', media: 'local' },
  ci: { hosts: ['postgres', '127.0.0.1'], database: 'eclosen_ci', media: 'local' },
  production: { hosts: ['postgres'], database: 'eclosen', media: 'cloudinary' },
};
const target = targets[mode];
if (!target || !target.hosts.includes(DATABASE_HOST) || DATABASE_NAME !== target.database || MEDIA_PROVIDER !== target.media) {
  throw new Error('Le mode d’import et la base ou le fournisseur de médias ne correspondent pas.');
}

const { compileStrapi, createStrapi } = require('@strapi/strapi');
const source = JSON.parse(readFileSync(resolve(__dirname, '../data/seed.json'), 'utf8'));
const models = { products: 'api::product.product', services: 'api::service.service', articles: 'api::article.article' };

async function seed() {
  const app = createStrapi(await compileStrapi());
  try {
    await app.load();
    const media = new Map();
    const upload = app.plugin('upload').service('upload');
    for (const entries of Object.values(source)) {
      for (const { photos = [] } of entries) {
        for (const { file, alt } of photos) {
          if (media.has(file)) continue;
          const filepath = resolve(__dirname, '../data/media', file);
          const existing = await app.db.query('plugin::upload.file').findOne({ where: { name: file } });
          if (existing) {
            media.set(file, existing.id);
            continue;
          }
          try {
            const [uploaded] = await upload.upload({
              data: { fileInfo: { alternativeText: alt } },
              files: { filepath, originalFilename: file, mimetype: 'image/png', size: (await stat(filepath)).size },
            });
            media.set(file, uploaded.id);
          } catch (error) {
            console.warn(`Média ignoré (${file}) : ${error.message}`);
            media.set(file, null);
          }
        }
      }
    }

    const ids = new Map();
    await app.db.transaction(async () => {
      const created = [];
      for (const [kind, uid] of Object.entries(models)) {
        for (const { published, photos, compatible, relatedProducts, relatedServices, editorialDate, editorialOrder, ...record } of source[kind]) {
          const documents = app.documents(uid);
          const existing = await documents.findFirst({ filters: { slug: record.slug } });
          if (existing) {
            ids.set(`${kind}/${record.slug}`, existing.documentId);
            continue;
          }
          const data = { ...record };
          if (photos) {
            const photoIds = photos.map(({ file }) => media.get(file)).filter(Boolean);
            if (photoIds.length) data.photos = photoIds;
          }
          if (editorialOrder !== undefined) data.editorialOrder = editorialOrder;
          if (editorialDate !== undefined && kind === 'articles') data.editorialDate = editorialDate;
          const { documentId } = await documents.create({ data });
          ids.set(`${kind}/${record.slug}`, documentId);
          created.push({ documentId, documents, published, compatible, relatedProducts, relatedServices });
        }
      }

      const links = (kind, values) => values.map((slug) => {
        const id = ids.get(`${kind}/${slug}`);
        if (!id) throw new Error(`Référence introuvable : ${kind}/${slug}`);
        return id;
      });
      for (const { documentId, documents, published, compatible, relatedProducts, relatedServices } of created) {
        const data = {};
        if (compatible?.length) data.compatible = links('products', compatible);
        if (relatedProducts?.length) data.relatedProducts = links('products', relatedProducts);
        if (relatedServices?.length) data.relatedServices = links('services', relatedServices);
        if (Object.keys(data).length) await documents.update({ documentId, data });
        if (published) await documents.publish({ documentId });
      }
    });

    const tokenFile = mode === 'local' ? resolve(__dirname, '../../web/.env.local')
      : process.env.ECLOSEN_TOKEN_FILE ?? process.env.ECLOSEN_CI_TOKEN_FILE ?? '/tmp/eclosen-ci-token';
    if (!existsSync(tokenFile)) {
      const token = await app.service('admin::api-token').create({
        kind: 'content-api', type: 'read-only', name: `Next.js ${mode} ECLOSEN`, lifespan: null,
      });
      const value = mode === 'local'
        ? `STRAPI_URL=http://127.0.0.1:1337\nSTRAPI_TOKEN=${token.accessKey}\n`
        : token.accessKey;
      await writeFile(tokenFile, value, { mode: 0o600, flag: 'wx' });
    }
    console.log(`${ids.size} contenus ECLOSEN disponibles dans Strapi.`);
  } finally {
    await app.destroy();
  }
}

seed().catch((error) => { console.error(error.message); process.exitCode = 1; });

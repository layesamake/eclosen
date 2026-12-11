module.exports = ({ env }) => [
  'strapi::logger', 'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'img-src': ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          'media-src': ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: { origin: env.array('CORS_ORIGINS', ['http://127.0.0.1:1337']), credentials: true },
  },
  'strapi::query',
  {
    name: 'strapi::body',
    config: { jsonLimit: '1mb', formLimit: '256kb', textLimit: '256kb', formidable: { maxFileSize: 4 * 1024 * 1024, maxTotalFileSize: 16 * 1024 * 1024 } },
  },
  'strapi::session', { name: 'strapi::favicon', config: { path: 'favicon.webp' } }, 'strapi::public',
];

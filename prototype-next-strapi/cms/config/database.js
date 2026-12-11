module.exports = ({ env }) => ({
  connection: {
    client: 'postgres',
    connection: {
      connectionString: env('DATABASE_URL'),
      host: env('DATABASE_HOST', '127.0.0.1'),
      port: env.int('DATABASE_PORT', 55432),
      database: env('DATABASE_NAME', 'eclosen_poc'),
      user: env('DATABASE_USER', 'eclosen'),
      password: env('DATABASE_PASSWORD'),
      ssl: env.bool('DATABASE_SSL', false) ? { rejectUnauthorized: true } : false,
    },
    pool: { min: 0, max: 8 },
  },
});

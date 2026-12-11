import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const runtime = new URL('../.runtime/', import.meta.url);
const data = new URL('postgres/', runtime);
const config = JSON.parse(await readFile(new URL('database.json', runtime), 'utf8'));
const pg = new EmbeddedPostgres({
  databaseDir: fileURLToPath(data),
  port: 55432,
  user: 'eclosen',
  password: config.password,
  persistent: true,
  postgresFlags: ['-h', '127.0.0.1'],
  onLog: () => {},
});

const initialized = await stat(new URL('PG_VERSION', data)).then(() => true, (error) => {
  if (error.code === 'ENOENT') return false;
  throw error;
});
if (!initialized) await pg.initialise();
await pg.start();

const client = pg.getPgClient();
try {
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', ['eclosen_poc']);
  if (!rowCount) await client.query('CREATE DATABASE eclosen_poc');
  const { rows } = await client.query('SHOW server_version');
  console.log(`PostgreSQL ${rows[0].server_version} prêt sur 127.0.0.1:55432`);
} finally {
  await client.end();
}

process.on('SIGINT', () => void pg.stop());
process.on('SIGTERM', () => void pg.stop());

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

const root = new URL('../', import.meta.url);
const runtime = new URL('.runtime/', root);
await mkdir(runtime, { recursive: true });
const secret = () => randomBytes(32).toString('base64url');

async function createIfMissing(file, value) {
  try {
    await writeFile(file, value, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}

const dbConfig = new URL('database.json', runtime);
await createIfMissing(dbConfig, JSON.stringify({ password: secret() }));
const { password } = JSON.parse(await readFile(dbConfig, 'utf8'));
const variables = {
  HOST: '127.0.0.1', PORT: 1337, PUBLIC_URL: 'http://127.0.0.1:1337',
  APP_KEYS: Array.from({ length: 4 }, secret).join(','),
  API_TOKEN_SALT: secret(), ADMIN_JWT_SECRET: secret(), TRANSFER_TOKEN_SALT: secret(), ENCRYPTION_KEY: secret(),
  DATABASE_HOST: '127.0.0.1', DATABASE_PORT: 55432, DATABASE_NAME: 'eclosen_poc', DATABASE_USER: 'eclosen',
  DATABASE_PASSWORD: password, DATABASE_SSL: false, MEDIA_PROVIDER: 'local', STRAPI_TELEMETRY_DISABLED: true,
};
await createIfMissing(new URL('cms/.env', root), Object.entries(variables).map(([key, value]) => `${key}=${value}`).join('\n') + '\n');
console.log('Configuration locale prête.');

const { readFileSync, writeFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { createRequire } = require('node:module');

// koa-session 7.0.2 uses Zod 3 function schemas for callbacks. Its options
// parser discards wrappers and uses the original callbacks at runtime.
const fromStrapi = createRequire(require.resolve('@strapi/core'));
const manifest = fromStrapi.resolve('koa-session/package.json');
const fromSession = createRequire(manifest);
const version = JSON.parse(readFileSync(manifest, 'utf8')).version;
const zodVersion = fromSession('zod/package.json').version;
if (version !== '7.0.2' || zodVersion !== '4.6.7') {
  throw new Error(`Revalider le correctif koa-session pour les versions ${version} / Zod ${zodVersion}.`);
}

const root = dirname(manifest);
const targets = [
  ['commonjs', 'zod_1.default'],
  ['esm', 'z'],
];
for (const [format, accessor] of targets) {
  const filename = resolve(root, 'dist', format, 'index.js');
  const data = readFileSync(filename, 'utf8');
  const prefix = accessor.replaceAll('.', '\\.');
  const signatures = new RegExp(`${prefix}\\.function\\(\\)\\s*\\.args\\([^\r\n]*\\)\\s*\\.returns\\([^\r\n]*?\\)(?=[,\r\n])`, 'g');
  const replacement = `${accessor}.custom((callback) => typeof callback === 'function')`;
  if (data.split(replacement).length === 11) continue;
  const matches = data.match(signatures) ?? [];
  if (matches.length !== 10) throw new Error(`Schéma de callbacks koa-session inattendu (${format}, ${matches.length}).`);
  writeFileSync(filename, data.replace(signatures, replacement));
}

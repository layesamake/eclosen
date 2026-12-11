import type { NextConfig } from 'next';
import { resolve } from 'node:path';

const config: NextConfig = {
  turbopack: { root: resolve(process.cwd(), '..') },
  output: 'standalone',
  outputFileTracingRoot: resolve(process.cwd(), '..'),
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;

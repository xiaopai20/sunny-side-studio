import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const main = readFileSync('src/main.ts', 'utf8');
const m = main.match(/BUILD_VERSION = '([^']+)'/);
if (!m) throw new Error('BUILD_VERSION not found in src/main.ts');
mkdirSync('public', { recursive: true });
writeFileSync('public/version.json', `${JSON.stringify({ version: m[1] }, null, 2)}\n`);
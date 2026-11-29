#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { evaluate, parseJsonc } from './evaluate.mjs';

if (existsSync('wrangler.toml')) {
  console.error('wrangler.toml is not supported: use wrangler.jsonc.');
  process.exit(1);
}
const path = ['wrangler.jsonc', 'wrangler.json'].find((name) => existsSync(name));
if (path === undefined) {
  console.error('No wrangler.jsonc or wrangler.json in this directory.');
  process.exit(1);
}

const problems = evaluate(parseJsonc(readFileSync(path, 'utf8')));
for (const problem of problems) {
  console.error(`${path}: ${problem}`);
}
if (problems.length > 0) {
  process.exit(1);
}

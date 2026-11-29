#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { scan } from './scan.mjs';

const { author } = JSON.parse(readFileSync('package.json', 'utf8'));
const problems = scan('.', author);
if (problems.length > 0) {
  console.error(`elgavio-leaks: ${problems.length} found in the history`);
  for (const problem of problems.slice(0, 50)) console.error(`  ${problem}`);
  process.exit(1);
}
console.log('elgavio-leaks: the history is clean');

// elgavio-wrangler's parsing and decisions, against made-up configs.
import assert from 'node:assert/strict';
import { evaluate, parseJsonc } from '../wrangler/evaluate.mjs';

assert.deepEqual(
  parseJsonc(`{
    // a comment, "with quotes"
    "name": "site // not a comment", /* block */
    "url": "https://example.com/*", "escaped": "a \\" b,}",
    "env": { "staging": {}, },
    "list": [1, 2, /* trailing */ ],
  }`),
  {
    name: 'site // not a comment',
    url: 'https://example.com/*',
    escaped: 'a " b,}',
    env: { staging: {} },
    list: [1, 2],
  },
);

const off = { workers_dev: false, preview_urls: false };

assert.deepEqual(evaluate(off), []);
assert.deepEqual(evaluate({ ...off, env: { staging: {}, production: off } }), []);

// Left out means on.
assert.equal(evaluate({}).length, 2);
assert.equal(evaluate({ workers_dev: false }).length, 1);
assert.equal(evaluate({ ...off, workers_dev: true }).length, 1);

// Off in every environment still leaves the top-level Worker on.
assert.equal(evaluate({ env: { staging: off } }).length, 2);

// An environment may not turn them back on.
assert.equal(evaluate({ ...off, env: { staging: { preview_urls: true } } }).length, 1);
console.log('elgavio-wrangler: all cases pass');

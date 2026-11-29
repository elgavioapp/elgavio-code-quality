// Calls `visit(char, i)` for each character outside a string literal and copies string literals
// through untouched; `visit` returns what to emit and may move past characters it consumed.
const walk = (text, visit) => {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '"') {
      const start = i;
      for (i += 1; i < text.length && text[i] !== '"'; i += 1) {
        if (text[i] === '\\') i += 1;
      }
      out += text.slice(start, i + 1);
    } else {
      const [emit, next] = visit(text, i);
      out += emit;
      i = next;
    }
  }
  return out;
};

const stripComments = (text) =>
  walk(text, (t, i) => {
    if (t.startsWith('//', i)) {
      const end = t.indexOf('\n', i);
      return ['\n', end === -1 ? t.length : end];
    }
    if (t.startsWith('/*', i)) {
      const end = t.indexOf('*/', i + 2);
      return [' ', end === -1 ? t.length : end + 1];
    }
    return [t[i], i];
  });

const stripTrailingCommas = (text) =>
  walk(text, (t, i) => [t[i] === ',' && /^\s*[}\]]/.test(t.slice(i + 1)) ? ' ' : t[i], i]);

// Wrangler reads `wrangler.jsonc` as JSON with comments and trailing commas.
export const parseJsonc = (text) => JSON.parse(stripTrailingCommas(stripComments(text)));

const KEYS = ['workers_dev', 'preview_urls'];
const shown = (value) => (value === undefined ? 'left out' : `found ${JSON.stringify(value)}`);

// Wrangler turns on a `workers.dev` address and preview URLs unless the config sets them to
// `false`, and turns them back on with every deploy, whatever the dashboard says.
export const evaluate = (config) => {
  const problems = [];
  for (const key of KEYS) {
    if (config[key] !== false) {
      problems.push(`"${key}" must be false at the top level, ${shown(config[key])}`);
    }
  }
  for (const [name, env] of Object.entries(config.env ?? {})) {
    for (const key of KEYS) {
      if (key in env && env[key] !== false) {
        problems.push(`"${key}" in env "${name}" must be false or left out, ${shown(env[key])}`);
      }
    }
  }
  return problems;
};

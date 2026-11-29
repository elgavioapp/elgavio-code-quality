import { execFileSync } from 'node:child_process';

const MACHINE_PATH = /(?:\/Users|\/home)\/[\w.-]+\/|[A-Za-z]:\\Users\\/;
const CO_AUTHOR = /^co-authored-by:/im;
// GitHub's own: its `[bot]` accounts, and the merge commit it builds to test a pull request.
const BOT = /\[bot\] <[^>]*@users\.noreply\.github\.com>$|^GitHub <noreply@github\.com>$/;

const git = (dir, args) =>
  execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

// `author` as package.json holds it: "Name <email>" or { name, email }.
export const identity = (author) =>
  typeof author === 'object' && author !== null ? `${author.name} <${author.email}>` : author;

// Every commit reachable in `dir`: its authors, its message and the lines it adds.
export function scan(dir, author) {
  const expected = identity(author);
  const problems = [];
  if (!expected)
    return ['package.json has no "author": it names the one identity commits may carry'];
  if (git(dir, ['rev-parse', '--is-shallow-repository']).trim() === 'true') {
    return [
      'the clone is shallow: check out the whole history (actions/checkout `fetch-depth: 0`)',
    ];
  }

  const log = git(dir, ['log', '--all', '--format=%x1e%h%x00%an <%ae>%x00%cn <%ce>%x00%B']);
  for (const entry of log.split('\x1e').slice(1)) {
    const [sha, by, committer, message] = entry.split('\0');
    for (const [role, who] of [
      ['author', by],
      ['committer', committer],
    ]) {
      if (who !== expected && !BOT.test(who)) problems.push(`${sha}: ${role} "${who}"`);
    }
    if (CO_AUTHOR.test(message)) problems.push(`${sha}: a Co-Authored-By trailer`);
    if (MACHINE_PATH.test(message)) problems.push(`${sha}: a machine path in the message`);
  }

  const diff = git(dir, [
    'log',
    '--all',
    '-p',
    '-U0',
    '--no-color',
    '--no-ext-diff',
    '--format=%x1e%h',
  ]);
  for (const commit of diff.split('\x1e').slice(1)) {
    const sha = commit.slice(0, commit.indexOf('\n'));
    let file = null;
    for (const line of commit.split('\n')) {
      if (line.startsWith('+++ ')) file = line.slice(6);
      else if (line.startsWith('+') && file) {
        const match = line.match(MACHINE_PATH);
        if (match) problems.push(`${sha}: ${file}: a machine path, "${match[0]}"`);
      }
    }
  }
  return problems;
}

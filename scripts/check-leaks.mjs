// elgavio-leaks against throwaway repositories, each with one thing that must be found.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { identity, scan } from '../leaks/scan.mjs';

const AUTHOR = 'Example <hello@example.com>';
// Built at runtime: written out, they would be in this repository's own history.
const home = (...parts) => parts.join('/');
const USERS = home('', 'Users', 'someone', 'project', 'x');
const HOME = home('', 'home', 'someone', 'x');
const WINDOWS = ['C:', 'Users', 'someone', 'x'].join('\\');
const dirs = [];

const repo = (...commits) => {
  const dir = mkdtempSync(join(tmpdir(), 'leaks-'));
  dirs.push(dir);
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { stdio: 'ignore' });
  git('init', '-q');
  for (const [i, commit] of commits.entries()) {
    const {
      name = 'Example',
      email = 'hello@example.com',
      message = 'Change',
      text = `${i}`,
    } = commit;
    writeFileSync(join(dir, 'file.txt'), `${text}\n`);
    git('add', '.');
    git('-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-qm', message);
  }
  return dir;
};

try {
  assert.deepEqual(scan(repo({}, { text: 'y' }), AUTHOR), []);
  assert.deepEqual(scan(repo({}), { name: 'Example', email: 'hello@example.com' }), []);
  assert.equal(identity({ name: 'A', email: 'a@b' }), 'A <a@b>');

  const bot = {
    name: 'github-actions[bot]',
    email: 'github-actions[bot]@users.noreply.github.com',
  };
  assert.deepEqual(scan(repo({}, bot), AUTHOR), []);

  // Another author is reported as author and as committer, in any commit of the history.
  let found = scan(
    repo({}, { name: 'Someone', email: 'someone@example.org' }, { text: 'z' }),
    AUTHOR,
  );
  assert.equal(found.length, 2);
  assert.match(found[0], /author "Someone <someone@example\.org>"/);

  found = scan(repo({ message: 'Change\n\nCo-authored-by: A <a@b>' }), AUTHOR);
  assert.equal(found.length, 1);
  assert.match(found[0], /Co-Authored-By/);

  for (const path of [USERS, HOME, WINDOWS]) {
    found = scan(repo({ text: `see ${path}` }), AUTHOR);
    assert.equal(found.length, 1, path);
    assert.match(found[0], /file\.txt: a machine path/);
  }
  // A line that was removed again is still in the history.
  assert.equal(scan(repo({ text: HOME }, { text: 'y' }), AUTHOR).length, 1);
  assert.equal(scan(repo({ message: `Move ${USERS}` }), AUTHOR).length, 1);
  assert.deepEqual(scan(repo({ text: '/usr/local/bin and /home/' }), AUTHOR), []);

  assert.match(scan(repo({}), undefined)[0], /no "author"/);

  // The merge commit actions/checkout makes for a pull request.
  assert.deepEqual(scan(repo({}, { name: 'GitHub', email: 'noreply@github.com' }), AUTHOR), []);

  const full = repo({}, { text: 'y' });
  const shallow = mkdtempSync(join(tmpdir(), 'leaks-'));
  dirs.push(shallow);
  execFileSync('git', ['clone', '-q', '--depth', '1', `file://${full}`, shallow], {
    stdio: 'ignore',
  });
  assert.match(scan(shallow, AUTHOR)[0], /shallow/);
} finally {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
}
console.log('elgavio-leaks: all cases pass');

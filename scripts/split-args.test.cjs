'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const split = (s) => {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'split-args.cjs'), s], { encoding: 'utf8' });
  return { code: r.status, args: r.stdout.split('\0').slice(0, -1), err: r.stderr };
};

test('plain words', () => {
  assert.deepStrictEqual(split('--vllm-version 0.34.0').args, ['--vllm-version', '0.34.0']);
});
test('double quotes keep spaces and take escaped quotes', () => {
  assert.deepStrictEqual(split('--eval "pytest tests/model -k \\"not slow\\""').args, ['--eval', 'pytest tests/model -k "not slow"']);
});
test('single quotes are literal', () => {
  assert.deepStrictEqual(split("--eval 'echo $HOME'").args, ['--eval', 'echo $HOME']);
});
test('nothing is expanded or run', () => {
  assert.deepStrictEqual(split('$(touch pwned) ; echo `id` && x').args, ['$(touch', 'pwned)', ';', 'echo', '`id`', '&&', 'x']);
});
test('empty quotes are an argument', () => {
  assert.deepStrictEqual(split('--override ""').args, ['--override', '']);
});
test('an unterminated quote fails loudly instead of dropping the arguments', () => {
  for (const s of ['--eval "pytest', "--eval 'pytest"]) {
    const r = split(s);
    assert.strictEqual(r.code, 2);
    assert.match(r.err, /unterminated/);
  }
});
